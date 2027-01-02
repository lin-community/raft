# raft

English | [简体中文](README.zh-CN.md)

Pure-Lin, zero-dependency **Sans-IO Raft consensus state machine engine** implementing the Ongaro & Ousterhout Raft protocol.

## Installation

```toml
[dependencies]
"lin-community/raft" = "0.1.4"
```

Requires Lin `>=0.22.0`.

## Features

- **Sans-IO state machine** (`RaftNode`): drives ticks, incoming RPC messages, proposals, snapshots, and `Ready`/`Advance` persistence batches without coupling to any transport or runtime.
- **PreVote & randomized election timeouts**: prevents partitioned nodes from disrupting healthy leaders; deterministic injectable `SplitMix64` PRNG.
- **Log replication & fast conflict backtracking**: `ConflictTerm`/`ConflictIndex` jumps back whole terms on log divergence (§5.3) and enforces the current-term commit rule (§5.4.2), with `@NoGC` `MatchTerm`/`FindConflict`/`FindConflictByTerm`/`FindLastIndexOfTerm` and stack-allocated quorum sort in `TryCommit`.
- **Log compaction & `InstallSnapshot`**: compacts applied entries into snapshots preserving voter sets and catches up lagging followers automatically.
- **Single-server membership changes**: `ProposeAddNode` / `ProposeRemoveNode` with one-in-flight guard and automatic leader step-down when removed.
- **Linearizable `ReadIndex`**: quorum heartbeat confirmation returning a safe read barrier in `Ready.readStates`.
- **Slicing-by-8 CRC32C binary RPC wire codec**: single-pass reserve+encode `EncodeMessageInto`, zero-pin `DecodeMessage`, zero-alloc `DecodeFrameHeader` & `VerifyFrameCrc32c`, Castagnoli Slicing-by-8 `RaftCrc32c` (`1.25 GB/s` pure Lin), overflow-safe subtraction bounds, and configurable `RaftLimits` anti-DoS caps.

## Benchmarks (`0.1.1` → `0.1.4`, Apple Silicon `aarch64-macos`, `Lin 0.22.0`)

Measured with `lin bench --opt speed --time 100ms --samples 3 .`:

| Benchmark | `0.1.1` Baseline | `0.1.4` | Throughput (`0.1.4`) | Allocs (`0.1.4`) | Speedup |
| --- | ---: | ---: | ---: | ---: | ---: |
| `BenchSnapshotCodec64KB` | 601.6 us (10 allocs) | **80.3 us** | **779.5 MB/s** | 128.4 KB / 8 | **7.49×** |
| `BenchCodecEncodeDecodeAppend16x256B` | 49.8 us (40 allocs) | **12.9 us** | **334.9 MB/s** | 9.8 KB / 37 | **3.86×** |
| `BenchCodecEncodeDecodeHeartbeat` | 2.2 us (5 allocs) | **1.3 us** | **64.1 MB/s** | 241 B / 4 | **1.69×** |
| `BenchCrc32c64KB` (Slicing-by-8) | — | **36.7 us** | **1.66 GB/s** | **0 B / 0** | pure `@NoGC` |
| `BenchCodecDecodeFrameHeader` | — | **303.1 ns** | **276.9 MB/s** | **0 B / 0** | zero-alloc |
| `BenchCodecEncodeIntoHeartbeat` | — | **341.0 ns** | **246.1 MB/s** | **0 B / 0** | zero-alloc |

## Verification

- Deterministic discrete-event network simulator (`src/raft_test.lin`, `src/raft_hardening_test.lin`, `src/raft_partition_test.lin`) covering 3/5-node elections, leader crashes, split-brain & asymmetric partitions, stale-leader `ReadIndex` rejection, packet drops/reordering/duplication, snapshots, membership changes, and Election Safety / Log Matching / Committed Entry Agreement invariants.
- RPC codec adversarial boundary tests (`0/1/7/8/15/16/17B`, bit-flip CRC32C, truncation, bad magic, oversized DoS caps).
- Benchmarks (`src/raft_bench_test.lin`): heartbeat/append/snapshot wire codec, log append/match, 5-node heartbeat broadcast.

## License

Apache-2.0
