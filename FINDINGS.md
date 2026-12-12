# Backpressure atlas

All three configurations delivered 40,448 tokens during the measured windows across the same 316 ready-mask patterns. The difference was who received service.

| Configuration | Patterns with an eligible input receiving zero tokens | Affected input/pattern pairs | Delivered tokens |
|---|---:|---:|---:|
| Grouped round-robin | 84/316 | 104 | 40,448 |
| Grouped + two-slot output buffers | 84/316 | 104 | 40,448 |
| Independent per-lane round-robin | 0/316 | 0 | 40,448 |

Each input was continuously backlogged. Eligibility means its fixed output had at least one ready opportunity during the 128-cycle measurement window. This is observed nonservice within a bounded window, not a proof of infinite starvation. Every pattern tied in total transfers between every pair of configurations. Output buffering was a conventional stronger control and did not eliminate the observed asymmetry. Independent per-lane arbitration is also a conventional control, not a new algorithm.

The upstream grouped arbiter makes a shared group choice for both lanes and advances when any lane can accept. Periodic readiness can therefore align a lane's available slots with one group. Looking only at total traffic conceals this distribution. A regression planner can retain these short ready-mask patterns alongside full-ready throughput controls.

## Relation to the paper

Shin and Tine's 2025 *Multiport Support for Vortex OpenGPU Memory Hierarchy* compares arbitration over five GPU workloads and explicitly proposes broader traffic/access-pattern work. Our diagnostic adds systematically enumerated asymmetric backpressure at one component. It uses current Vortex commit aeb3e323e43b152e2d4a0bb490568bb2495be55e, not an asserted paper revision. The independent-lane wrapper is not asserted to implement the paper's ArbC. The paper's speedups, GPU IPC, HBM behavior, area and power results have not been reproduced here.

## Evidence and limits

The protocol was committed at 8d20ce6 before measurements; the aggregation and independent checker were additionally frozen at b75790f. The first build failed because its output directory did not exist. That failure is retained; only directory creation was fixed. There were no measured-case exclusions or outcome-driven changes.

Three native Verilator executables ran 948 arm/case conditions, each with two reset clocks, 32 warmup cycles, 128 measured cycles and 16 drain cycles. The independent checker reconstructed all 166,848 recorded cycles, per-source queues, lane affinity, sequence order, duplicate/loss checks and every published trace/count. All full-ready controls delivered 64 tokens per source. A fresh unchanged execution produced byte-identical raw CSVs in all three arms. Upstream RTL files remain unchanged.

The suite is finite and authored. Inputs are always valid; affinities are fixed; periods stop at four cycles; reset phase matters and rotations remain separate cases. Bursty requests, finite queues before the arbiter, larger fan-in, physical timing, synthesis cost and full-GPU integration remain untested. We make no AXI stalled-output-stability or general hardware defect claim. The interface is a saved-trace replay, not a browser simulator or live GPU benchmark.
