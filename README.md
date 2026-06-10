# Three Move

GNOME Shell extension scaffold for focused window movement workflows.

## Structure

- `metadata.json`: extension metadata and GNOME Shell compatibility.
- `extension.js`: shell extension entry point.
- `src/`: extension implementation modules.
- `prefs.js`: preferences window entry point.
- `stylesheet.css`: extension stylesheet.
- `schemas/`: GSettings schemas.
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

## Three-finger move

The extension intercepts exact three-finger touchpad swipe gestures and moves
the currently focused normal window. Four-finger swipes are left for GNOME
Shell's built-in workspace and overview gestures.

After installing and enabling the extension, watch Shell logs with:

```sh
journalctl --user -f -o cat | rg three-move
```
