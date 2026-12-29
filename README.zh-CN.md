# raft

[English](README.md) | 简体中文

纯 Lin、零依赖的 **Sans-IO Raft 共识状态机引擎**（遵循 Ongaro & Ousterhout Raft 论文）。

## 安装

```toml
[dependencies]
"lin-community/raft" = "0.1.0"
```

要求 Lin `>=0.22.0`。

## 核心特性

- **Sans-IO 状态机**（`RaftNode`）：与网络/磁盘/运行时完全解耦，通过 `Tick`/`Step`/`Propose`/`Ready`/`Advance` 驱动共识。
- **PreVote 与随机选举超时**：防止分区节点无谓推高 term 扰乱健康 Leader；内置可注入种子的确定性 `SplitMix64` PRNG。
- **日志复制与快速冲突回退**：实现 `ConflictTerm`/`ConflictIndex` 按任期快速回退（§5.3）及当前任期提交规则（§5.4.2）。
- **日志压缩与快照安装（`InstallSnapshot`）**：支持压缩已应用日志保留成员列表，并自动向落后 Follower 补发快照。
- **单节点成员变更**：支持 `ProposeAddNode` / `ProposeRemoveNode`（单变更在途保护，Leader 被移除时自动退位）。
- **线性一致 `ReadIndex`**：通过多数派心跳确认返回安全读屏障（`Ready.readStates`）。
- **CRC32C 二进制 RPC 编解码器**：使用 `core.mem.ReadUnaligned`/`WriteUnaligned` + 无溢出减法边界校验 + Castagnoli CRC32C 完整性校验 + 可配置 `RaftLimits` 防 DoS 上限。

## 测试与基准

- 确定性离散事件网络模拟器（`src/raft_test.lin`）：覆盖 3/5 节点选举、Leader 崩溃恢复、脑裂分区与愈合、丢包/乱序/重复、快照追赶、成员变更、`ReadIndex` 及三大安全不变量校验。
- 编解码对抗边界单测（`0/1/7/8/15/16/17B`、CRC32C 翻转、截断、非法 magic、防 DoS 超限）。
- 性能基准（`src/raft_bench_test.lin`）：心跳/追加/快照编解码、日志追加与匹配、5 节点心跳广播。

## 许可证

Apache-2.0
