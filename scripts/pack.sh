#!/usr/bin/env bash
set -euo pipefail

out_dir="${1:-/tmp}"

gnome-extensions pack \
    --force \
    --out-dir "${out_dir}" \
    --extra-source src \
    .

echo "Packed to ${out_dir}/three-move@local.shell-extension.zip"
