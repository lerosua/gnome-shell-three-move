# Implementation Plan: Three-Finger Window Move

## Goal

Convert touchpad three-finger swipe movement into movement of the currently
focused window.

The extension should not try to synthesize libinput or pointer events. In GNOME
Shell, the practical target is to observe Shell-visible `Clutter` touchpad
gesture events and drive `Meta.Window` movement APIs directly.

## Current Platform Assumptions

- Target shells: GNOME Shell 49 / Mutter 17 and GNOME Shell 50 / Mutter 18.
- Gesture event type is expected to be `Clutter.EventType.TOUCHPAD_SWIPE`.
- Gesture phase is expected to use `Clutter.TouchpadGesturePhase`:
  `BEGIN`, `UPDATE`, `END`, `CANCEL`.
- Window movement should use `Meta.Window.move_frame()` first, with
  `move_resize_frame()` reserved for later resize behavior.

These assumptions must be verified inside the Shell extension runtime, not only
from command-line `gjs`, because Shell provides private GI typelibs and globals.

## Phase 1: Runtime Probe

Create a temporary probe module that installs a Clutter event filter on enable:

- Register with `Clutter.event_add_filter()`.
- Log only touchpad gesture events.
- For swipe events, log:
  - event type
  - gesture phase
  - finger count, if exposed
  - delta x/y, if exposed
  - source device name/type, if exposed
- Return `Clutter.EVENT_PROPAGATE` while probing so GNOME's default gestures
  keep working.
- Remove the filter in `disable()` with `Clutter.event_remove_filter()`.

Success criteria:

- Three-finger touchpad movement produces events visible to the extension.
- The event exposes enough data to identify exactly three fingers.
- The event exposes continuous movement deltas or absolute movement that can be
  converted into deltas.

If the extension cannot see usable three-finger deltas, the pure extension
approach is blocked and the implementation must move down to Mutter/libinput or
an external compositor/input layer.

## Phase 2: Gesture Router

Replace the probe with a small router responsible only for interpreting
touchpad swipe events.

Responsibilities:

- Ignore all non-touchpad-swipe events.
- Ignore gestures unless finger count is exactly three. This is intentional:
  GNOME Shell 49 and 50's built-in `SwipeTracker` accepts touchpad swipes with
  three or more fingers, so the extension should consume exact three-finger
  drags and allow four-finger swipes to keep reaching Shell's default
  workspace/overview handlers.
- Ignore gestures while overview, app grid, lock screen, or modal dialogs are
  active.
- Track one active gesture session:
  - `BEGIN`: choose a target window and snapshot its frame rectangle.
  - `UPDATE`: accumulate movement deltas.
  - `END`: finish movement and clear state.
  - `CANCEL`: restore or finish according to the configured policy.
- Return `Clutter.EVENT_STOP` after the extension has accepted an exact
  three-finger gesture for window movement.

This phase must be conservative about event consumption. Stopping every
three-finger event too early would break GNOME's built-in workspace gestures.

## Phase 3: Target Window Selection

Initial rule: move the currently focused normal window.

Selection checks:

- `global.display.focus_window` exists.
- Window type is a normal application window.
- Window is not fullscreen.
- Window allows movement.
- Window is not minimized or unmanaged.

Open decision:

- Maximized windows can either be ignored, unmaximized before move, or moved
  only after crossing a configured threshold. Start by ignoring maximized
  windows to avoid surprising behavior.

## Phase 4: Window Movement

Build a `WindowMover` module that accepts gesture lifecycle calls:

- `begin(window)`
- `update(dx, dy)`
- `end()`
- `cancel()`

Movement behavior:

- On `begin`, store the frame rectangle from `window.get_frame_rect()`.
- On each `update`, compute target `x/y = start + accumulated delta`.
- Use `window.move_frame(true, x, y)` for movement.
- Clamp the target frame to the current monitor work area where practical.
- Apply a small dead zone before the first move to prevent accidental drags.
- Keep movement synchronous and allocation-free in the hot path.

The first implementation should move one window only. Multi-monitor snapping,
edge tiling, and inertia should be explicitly out of scope.

## Phase 5: Optional Settings And Preferences

Add GSettings keys only after the core event path is proven and the extension
has real user-configurable behavior:

- `enabled`: master switch.
- `sensitivity`: multiplier for touchpad delta to window pixels.
- `dead-zone`: minimum accumulated pixels before movement starts.
- `consume-gesture`: whether to stop GNOME's default three-finger gesture after
  accepting a drag.
- `maximized-window-policy`: `ignore`, `unmaximize`, or `threshold`.

Do not ship a preferences window while there are no settings. Add `prefs.js`
with `Adw.PreferencesPage` only when one or more GSettings keys are exposed.

## Phase 6: Validation

Manual validation matrix:

- Wayland session.
- Xorg session, if available.
- Focused movable window.
- No focused window.
- Maximized window.
- Fullscreen window.
- Overview visible.
- Multiple monitors.
- Fast and slow three-finger movement.
- Gesture cancellation by lifting fingers irregularly.

Regression checks:

- Extension enables and disables without leaving event filters installed.
- GNOME default gestures still work when the extension ignores a gesture.
- No Shell errors in `journalctl --user -f`.

## Proposed Module Layout

- `extension.js`: extension lifecycle wiring.
- `src/gestureRouter.js`: Clutter event filtering and gesture session state.
- `src/windowMover.js`: movement calculations and Meta.Window calls.
- `src/settings.js`: typed access to GSettings.
- `src/log.js`: scoped debug logging.

## Main Risks

- GNOME Shell may consume three-finger gestures before an extension filter can
  safely override them.
- Event method names for finger count and deltas may not be stable across Shell
  releases.
- Built-in workspace gestures also use three-or-more-finger swipes in GNOME
  Shell 49 and 50, so conflict handling must be explicit: exact three-finger gestures
  are reserved for window movement, while four-finger gestures are left for the
  built-in workspace/overview behavior.
- Extensions run in the Shell process; high-frequency gesture handling must stay
  small and defensive.
