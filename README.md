# Three Move

GNOME Shell extension scaffold for focused window movement workflows.

## Structure

- `metadata.json`: extension metadata and GNOME Shell compatibility.
- `extension.js`: shell extension entry point.
- `prefs.js`: preferences window entry point.
- `stylesheet.css`: extension stylesheet.
- `schemas/`: GSettings schemas.
- `icons/`: extension icons.
- `locale/`: translations.
- `scripts/`: local development helper scripts.
- `docs/`: project notes and design docs.

## Local install

```sh
mkdir -p ~/.local/share/gnome-shell/extensions/three-move@local
cp -r ./* ~/.local/share/gnome-shell/extensions/three-move@local/
glib-compile-schemas ~/.local/share/gnome-shell/extensions/three-move@local/schemas
```
