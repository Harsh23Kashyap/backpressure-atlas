# Backpressure atlas

[Study website](https://harsh23kashyap.github.io/backpressure-atlas/)

A short-pattern regression desk for Vortex stream arbitration. Three native RTL configurations deliver equal total traffic while distributing service differently under periodic output backpressure.

Read [FINDINGS.md](FINDINGS.md) for the measured result and limits; [PROTOCOL.md](PROTOCOL.md) for the prospective design. The interactive website replays all 316 patterns and lets a reviewer export a selected regression condition with source and evidence references.

## Reproduce

Install Verilator 5.054, a C++ toolchain and Python 3. Clone Vortex into `sources/vortex` and check out `aeb3e323e43b152e2d4a0bb490568bb2495be55e`. Its `hw/rtl` tree is sufficient. Then run:

```sh
sh study/build.sh
for arm in 0 1 2; do
  build/arm$arm/Vtop data/words.txt results/arm$arm.csv
done
python3 study/analyze.py
python3 study/check_results.py
```

Do fresh work in a separate checkout to preserve the saved first evidence. The first build log and exact source hashes are under `environment/`. Raw first traces are under `results/`; website data contains only their checked projection. The original paper PDF is not redistributed.

Paper: [Shin and Tine, 2025](https://arxiv.org/abs/2503.17602). Upstream RTL: [Vortex](https://github.com/vortexgpgpu/vortex), Apache 2.0; its notice is retained in LICENSE-VORTEX.txt. This project is an independent component diagnostic and does not imply author endorsement.
