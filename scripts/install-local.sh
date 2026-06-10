#!/usr/bin/env bash
set -euo pipefail

extension_dir="${HOME}/.local/share/gnome-shell/extensions/three-move@local"

mkdir -p "${extension_dir}"
cp -r extension.js metadata.json prefs.js stylesheet.css schemas icons locale src "${extension_dir}/"
glib-compile-schemas "${extension_dir}/schemas"

echo "Installed to ${extension_dir}"
