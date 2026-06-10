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

## Privacy

- No network requests are made.
- No analytics or telemetry are collected.
- No user data is stored by the extension.

## Compatibility

The extension currently declares compatibility with GNOME Shell 49.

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
