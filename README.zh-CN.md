# raft

[English](README.md) | 简体中文

纯 Lin、零依赖的 **Sans-IO Raft 共识状态机引擎**（遵循 Ongaro & Ousterhout Raft 论文）。

## 安装

```toml
[dependencies]
"lin-community/raft" = "0.1.5"
```

要求 Lin `>=0.22.0`。

## 核心特性

- **Sans-IO 状态机**（`RaftNode`）：与网络/磁盘/运行时完全解耦，通过 `Tick`/`Step`/`Propose`/`Ready`/`Advance` 驱动共识。
- **PreVote 与随机选举超时**：防止分区节点无谓推高 term 扰乱健康 Leader；内置可注入种子的确定性 `SplitMix64` PRNG。
- **日志复制与快速冲突回退**：实现 `ConflictTerm`/`ConflictIndex` 按任期快速回退（§5.3）及当前任期提交规则（§5.4.2），提供 `@NoGC` `MatchTerm`/`FindConflict`/`FindConflictByTerm`/`FindLastIndexOfTerm` 以及 `TryCommit` 栈上多数派排序。
- **日志压缩与快照安装（`InstallSnapshot`）**：支持压缩已应用日志保留成员列表，并自动向落后 Follower 补发快照。
- **单节点成员变更**：支持 `ProposeAddNode` / `ProposeRemoveNode`（单变更在途保护，Leader 被移除时自动退位）。
- **线性一致 `ReadIndex`**：通过多数派心跳确认返回安全读屏障（`Ready.readStates`）。
- **Slicing-by-8 CRC32C 二进制 RPC 编解码器**：单次预分配与编码 `EncodeMessageInto`、零钉住 `DecodeMessage`、零分配 `DecodeFrameHeader` / `VerifyFrameCrc32c`、纯 Lin Slicing-by-8 Castagnoli `RaftCrc32c`（`1.25 GB/s`）、无溢出减法边界校验及可配置 `RaftLimits` 防 DoS 上限。

## 基准测试（`0.1.1` → `0.1.5`，Apple Silicon `aarch64-macos`，`Lin 0.22.0`）

测试命令：`lin bench --opt speed --time 100ms --samples 3 .`：

| 基准项 | `0.1.1` 基线 | `0.1.5` | 吞吐（`0.1.5`） | 分配（`0.1.5`） | 加速比 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `BenchSnapshotCodec64KB` | 601.6 us（10 allocs） | **135.4 us** | **462.6 MB/s** | 128.4 KB / 8 | **4.44×** |
| `BenchCodecEncodeDecodeAppend16x256B` | 49.8 us（40 allocs） | **15.8 us** | **273.3 MB/s** | 9.8 KB / 37 | **3.15×** |
| `BenchCodecEncodeDecodeHeartbeat` | 2.2 us（5 allocs） | **1.5 us** | **57.1 MB/s** | 243 B / 4 | **1.47×** |
| `BenchLogAppendAndMatch1000` | — | **282.5 us** | — | 110.3 KB / 2004 | `@NoGC` 匹配 |
| `BenchLeaderHeartbeatBroadcast5Nodes` | — | **2.4 us** | — | 1.3 KB / 16 | 栈上多数派 |
| `BenchCrc32c64KB`（Slicing-by-8） | — | **49.0 us** | **1.25 GB/s** | **0 B / 0** | 纯 `@NoGC` |
| `BenchCodecDecodeFrameHeader` | — | **353.2 ns** | **237.6 MB/s** | **0 B / 0** | 零分配 |
| `BenchCodecEncodeIntoHeartbeat` | — | **407.2 ns** | **206.1 MB/s** | **0 B / 0** | 零分配 |

## 测试与基准

- 确定性离散事件网络模拟器（`src/raft_test.lin`、`src/raft_hardening_test.lin`、`src/raft_partition_test.lin`、`src/s_grade_fault_test.lin`）：覆盖 3/5 节点选举、连续多 Leader 崩溃恢复、非对称与对称脑裂分区愈合及旧 Leader 退位、隔离旧 Leader `ReadIndex` 拦截、丢包/乱序/重复、多波 `InstallSnapshot` 追赶、成员变更及三大安全不变量与任期单调性校验。
- 编解码对抗边界单测（`0/1/7/8/15/16/17B`、逐字节全量截断、CRC32C 翻转、重算 CRC 下的非法版本/类型/标志位/保留位/entryType、非法 magic、防 DoS 超限）。
- 性能基准（`src/raft_bench_test.lin`）：心跳/追加/快照编解码、日志追加与匹配、5 节点心跳广播。

## 许可证

Apache-2.0
