#!/usr/bin/env bash
set -euo pipefail

uuid="gnome-shell-three-move@lerosua.github.com"
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
project_dir="$(cd -- "${script_dir}/.." && pwd)"
out_dir="${1:-${project_dir}/dist}"
stage_dir="$(mktemp -d)"

mkdir -p "${out_dir}"
trap 'rm -rf "${stage_dir}"' EXIT

cp "${project_dir}/extension.js" \
    "${project_dir}/metadata.json" \
    "${project_dir}/stylesheet.css" \
    "${stage_dir}/"

mkdir -p "${stage_dir}/src"
cp "${project_dir}/src/compizWindowsEffectCompat.js" \
    "${project_dir}/src/gestureRouter.js" \
    "${project_dir}/src/windowMover.js" \
    "${stage_dir}/src/"

gnome-extensions pack \
    --force \
    --out-dir "${out_dir}" \
    --extra-source src \
    "${stage_dir}"

echo "Packed to ${out_dir}/${uuid}.shell-extension.zip"
