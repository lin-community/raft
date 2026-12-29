# raft

English | [简体中文](README.zh-CN.md)

Pure-Lin, zero-dependency **Sans-IO Raft consensus state machine engine** implementing the Ongaro & Ousterhout Raft protocol.

## Installation

```toml
[dependencies]
"lin-community/raft" = "0.1.0"
```

Requires Lin `>=0.22.0`.

## Features

- **Sans-IO state machine** (`RaftNode`): drives ticks, incoming RPC messages, proposals, snapshots, and `Ready`/`Advance` persistence batches without coupling to any transport or runtime.
- **PreVote & randomized election timeouts**: prevents partitioned nodes from disrupting healthy leaders; deterministic injectable `SplitMix64` PRNG.
- **Log replication & fast conflict backtracking**: `ConflictTerm`/`ConflictIndex` jumps back whole terms on log divergence (§5.3) and enforces the current-term commit rule (§5.4.2).
- **Log compaction & `InstallSnapshot`**: compacts applied entries into snapshots preserving voter sets and catches up lagging followers automatically.
- **Single-server membership changes**: `ProposeAddNode` / `ProposeRemoveNode` with one-in-flight guard and automatic leader step-down when removed.
- **Linearizable `ReadIndex`**: quorum heartbeat confirmation returning a safe read barrier in `Ready.readStates`.
- **CRC32C binary RPC wire codec**: bounds-checked (`end - pos < N` overflow-safe subtraction checks) `core.mem.ReadUnaligned`/`WriteUnaligned` encoder/decoder with Castagnoli CRC32C frame integrity and configurable `RaftLimits` anti-DoS caps.

## Verification

- Deterministic discrete-event network simulator (`src/raft_test.lin`) covering 3/5-node elections, leader crashes, split-brain partitions & healing, packet drops/reordering/duplication, snapshots, membership changes, `ReadIndex`, and Election Safety / Log Matching / Committed Entry Agreement invariants.
- RPC codec adversarial boundary tests (`0/1/7/8/15/16/17B`, bit-flip CRC32C, truncation, bad magic, oversized DoS caps).
- Benchmarks (`src/raft_bench_test.lin`): heartbeat/append/snapshot wire codec, log append/match, 5-node heartbeat broadcast.

## License

Apache-2.0
