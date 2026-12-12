#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
for arm in 0 1 2; do
 mkdir -p "$root/build/arm$arm"
 verilator --cc --exe --build --top-module top -Wno-fatal -GVARIANT="$arm" -I"$root/sources/vortex/hw/rtl" -y "$root/sources/vortex/hw/rtl/libs" --Mdir "$root/build/arm$arm" "$root/study/top.sv" "$root/study/runner.cpp"
done
