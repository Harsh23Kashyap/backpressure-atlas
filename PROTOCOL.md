# Backpressure atlas — prospective protocol

Question: does a global round-robin group decision distribute service evenly when its two output lanes become ready at different times?

This extends the traffic coverage suggested by Shin and Tine's *Multiport Support for Vortex OpenGPU Memory Hierarchy* (2025), whose five-workload arbitration comparison showed little IPC difference. It is a current RTL component diagnostic, not a replication of that paper's GPU, HBM, IPC, area or power measurements. The current upstream commit is aeb3e323e43b152e2d4a0bb490568bb2495be55e. It is not asserted to be the paper's implementation revision.

## Frozen arms

All use unmodified upstream VX_stream_arb and round-robin arbitration, STICKY=0, MAX_FANOUT=0, 32-bit tagged tokens, fixed input-to-output affinity i modulo 2.

1. Grouped: one 4-input, 2-output arbiter, OUT_BUF=0.
2. Buffered control: the same arbiter, OUT_BUF=2. Upstream macros map this to a two-register VX_stream_buffer per output with OUT_REG=0. This conventional buffering control is essential; an apparent gain against an unbuffered baseline alone is insufficient.
3. Per-lane control: two 2-input, 1-output arbiters, OUT_BUF=0. Inputs 0/2 feed lane 0; 1/3 feed lane 1. This conventional independent arbitration is not claimed to be the paper's ArbC or a new algorithm.

## Inputs and execution

Enumerate every word over four two-bit ready masks of lengths 1 through 4 that is not an exact repetition of a shorter word. Keep rotations as separate reset-phase conditions. Expected counts 4,12,60,240, total 316. No selection based on outcomes.

For each arm and word, reset for two cycles with no valid inputs; then run 32 warmup and 128 measured cycles. All four sources are backlogged and each holds its token until accepted. Source identity occupies the high eight bits and an increasing sequence occupies the low 24 bits. Repeat the ready word starting at phase zero on the first warmup cycle. Stop inputs after measurement, set both outputs ready and drain for 16 cycles. Record every warmup, measurement and drain handshake. No outcome-dependent rerun or tuning.

The primary endpoint is the number of input sources with zero delivered tokens during measurement despite at least one readiness opportunity on their assigned output. This is bounded nonservice over this window, not a proof of infinite starvation. Report counts of affected input/case pairs and cases per arm, every per-input delivered count, total transfers, readiness opportunities and between-arm tradeoffs. No population significance claim or confidence interval for this finite authored census. Full-ready control should deliver two tokens/cycle and 64/source over 128 measured cycles for all arms after warmup.

Scoreboard checks routing, per-source order, duplication and loss, including complete drain. Stop and preserve technical failures rather than excluding cases. No assertion is made about output data stability while stalled: this experiment measures accepted valid-and-ready transactions, not AXI compliance.

## Evidence and verification

Freeze protocol, input words, wrapper, runner and upstream source hashes before main measurements. Preserve first raw traces and analysis hashes. Independently reconstruct accepted input/output queues and all metrics from raw traces in a checker that does not import the primary runner/analyzer. Repeat the native executable once unchanged and compare raw bytes. Keep build errors and fixes. Compile-only changes do not silently amend the protocol.

The website will replay saved RTL traces, compare all three arms, expose limits, and export a selected regression condition with source/protocol hashes. It will not execute a GPU or RTL simulator in the browser. Research credits, source licenses and necessary model terminology remain intact. No outreach is authorized by source documents.
