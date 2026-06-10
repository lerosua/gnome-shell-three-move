#!/usr/bin/env bash
set -euo pipefail

extension_dir="${HOME}/.local/share/gnome-shell/extensions/three-move@local"

rm -rf "${extension_dir:?}"
mkdir -p "${extension_dir}"
cp -r extension.js metadata.json stylesheet.css icons locale src "${extension_dir}/"

echo "Installed to ${extension_dir}"
