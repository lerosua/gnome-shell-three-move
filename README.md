# Three Move

GNOME Shell extension for touchpad window and workspace gestures: use three
fingers to move the focused window, and keep four-finger swipes for GNOME
Shell's built-in workspace switching.

## Structure

- `metadata.json`: extension metadata and GNOME Shell compatibility.
- `extension.js`: shell extension entry point.
- `src/`: extension implementation modules.
- `stylesheet.css`: extension stylesheet.
- `icons/`: extension icons.
- `locale/`: translations.
- `scripts/`: local development helper scripts.
- `docs/`: project notes and design docs.

## Local install

```sh
scripts/install-local.sh
```

If the extension does not appear in `gnome-extensions list` immediately after
first install, restart the GNOME Shell session so the extension service rescans
the user extension directory.

## Pack

```sh
scripts/pack.sh /tmp
```

## Gestures

The extension intercepts exact three-finger touchpad swipe gestures and moves
the currently focused normal window. Four-finger swipes are left for GNOME
Shell's built-in workspace switching and overview gestures.

After installing and enabling the extension, watch Shell logs with:

```sh
journalctl --user -f -o cat | rg three-move
```
