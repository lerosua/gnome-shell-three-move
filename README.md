# Three Move

GNOME Shell extension for touchpad window gestures: use three fingers to move
the focused window while leaving GNOME Shell's built-in four-finger workspace
gestures untouched.

Maintainer: lerosua <lerosua@gmail.com>

## Features

- Move the focused normal window with exact three-finger touchpad swipes.
- Preserve four-finger swipes for GNOME Shell workspace switching and overview
  gestures.
- Ignore fullscreen, maximized, minimized, non-normal, and non-movable windows.
- Use the Compiz Windows Effect wobbly animation when that extension is already
  installed and enabled.

## Gestures

Three-finger touchpad swipes are handled by this extension. When a normal,
movable window is focused, swipe with three fingers to drag that window across
the current work area. The window keeps its original size, and the extension
does not move fullscreen, maximized, minimized, non-normal, or non-movable
windows.

Four-finger touchpad swipes are left to GNOME Shell. This extension does not
replace or intercept GNOME's built-in four-finger gestures, so workspace
switching, overview navigation, and other Shell-level touchpad behavior continue
to work as they normally do.

## Privacy

- No network requests are made.
- No analytics or telemetry are collected.
- No user data is stored by the extension.

## Compatibility

The extension currently declares compatibility with GNOME Shell 49 and 50.

## Development

Project layout:

- `metadata.json`: extension metadata and GNOME Shell compatibility.
- `extension.js`: shell extension entry point.
- `src/`: extension implementation modules.
- `stylesheet.css`: extension stylesheet.
- `scripts/`: local development helper scripts.
- `docs/`: project notes and design docs.

Install locally:

```sh
scripts/install-local.sh
```

If the extension does not appear in `gnome-extensions list` immediately after
first install, restart the GNOME Shell session so the extension service rescans
the user extension directory.

Package for review/upload:

```sh
scripts/pack.sh
```

The upload artifact is written to:

```text
dist/gnome-shell-three-move@lerosua.github.com.shell-extension.zip
```
