# raft

[English](README.md) | 简体中文

纯 Lin、零依赖的 **Sans-IO Raft 共识状态机引擎**（遵循 Ongaro & Ousterhout Raft 论文）。

## 安装

```toml
[dependencies]
"lin-community/raft" = "0.1.2"
```

要求 Lin `>=0.22.0-rc.1`。

## 核心特性

- **Sans-IO 状态机**（`RaftNode`）：与网络/磁盘/运行时完全解耦，通过 `Tick`/`Step`/`Propose`/`Ready`/`Advance` 驱动共识。
- **PreVote 与随机选举超时**：防止分区节点无谓推高 term 扰乱健康 Leader；内置可注入种子的确定性 `SplitMix64` PRNG。
- **日志复制与快速冲突回退**：实现 `ConflictTerm`/`ConflictIndex` 按任期快速回退（§5.3）及当前任期提交规则（§5.4.2），提供 `@NoGC` `MatchTerm`/`FindConflict`/`FindConflictByTerm`/`FindLastIndexOfTerm` 以及 `TryCommit` 栈上多数派排序。
- **日志压缩与快照安装（`InstallSnapshot`）**：支持压缩已应用日志保留成员列表，并自动向落后 Follower 补发快照。
- **单节点成员变更**：支持 `ProposeAddNode` / `ProposeRemoveNode`（单变更在途保护，Leader 被移除时自动退位）。
- **线性一致 `ReadIndex`**：通过多数派心跳确认返回安全读屏障（`Ready.readStates`）。
- **Slicing-by-8 CRC32C 二进制 RPC 编解码器**：单次预分配与编码 `EncodeMessageInto`、零钉住 `DecodeMessage`、零分配 `DecodeFrameHeader` / `VerifyFrameCrc32c`、纯 Lin Slicing-by-8 Castagnoli `RaftCrc32c`（`1.25 GB/s`）、无溢出减法边界校验及可配置 `RaftLimits` 防 DoS 上限。

## 基准测试（`0.1.1` → `0.1.2`，Apple M6 `aarch64-macos`，`Lin 0.22.0-rc.1`）

测试命令：`lin bench . --samples 5 --time 200ms`：

| 基准项 | `0.1.1` 基线 | `0.1.2` | 吞吐（`0.1.2`） | 分配（`0.1.2`） | 加速比 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `BenchSnapshotCodec64KB` | 601.6 us（10 allocs） | **101.7 us** | **615.6 MB/s** | 128.4 KB / 8 | **5.92×** |
| `BenchCodecEncodeDecodeAppend16x256B` | 49.8 us（40 allocs） | **16.4 us** | **262.3 MB/s** | 9.8 KB / 37 | **3.04×** |
| `BenchCodecEncodeDecodeHeartbeat` | 2.2 us（5 allocs） | **1.5 us** | **55.2 MB/s** | 240 B / 4 | **1.47×** |
| `BenchCrc32c64KB`（Slicing-by-8） | — | **48.7 us** | **1.25 GB/s** | **0 B / 0** | 纯 `@NoGC` |
| `BenchCodecDecodeFrameHeader` | — | **348.9 ns** | **240.6 MB/s** | **0 B / 0** | 零分配 |
| `BenchCodecEncodeIntoHeartbeat` | — | **366.1 ns** | **229.2 MB/s** | **0 B / 0** | 零分配 |

## 测试与基准

- 确定性离散事件网络模拟器（`src/raft_test.lin`）：覆盖 3/5 节点选举、Leader 崩溃恢复、脑裂分区与愈合、丢包/乱序/重复、快照追赶、成员变更、`ReadIndex` 及三大安全不变量校验。
- 编解码对抗边界单测（`0/1/7/8/15/16/17B`、CRC32C 翻转、截断、非法 magic、防 DoS 超限）。
- 性能基准（`src/raft_bench_test.lin`）：心跳/追加/快照编解码、日志追加与匹配、5 节点心跳广播。

## 许可证

Apache-2.0
