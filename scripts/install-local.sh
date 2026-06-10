#!/usr/bin/env bash
set -euo pipefail

uuid="gnome-shell-three-move@lerosua.github.com"
extension_dir="${HOME}/.local/share/gnome-shell/extensions/${uuid}"

rm -rf "${extension_dir:?}"
mkdir -p "${extension_dir}"
cp -r extension.js metadata.json stylesheet.css src "${extension_dir}/"

for optional_dir in icons locale schemas; do
    if [[ -d "${optional_dir}" ]]; then
        cp -r "${optional_dir}" "${extension_dir}/"
    fi
done

echo "Installed to ${extension_dir}"
