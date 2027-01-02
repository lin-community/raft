(() => {
  "use strict";

  const THEME_KEY = "lin-doc-theme";
  const root = document.documentElement;
  const isZh = root.dataset.defaultLang === "zh" || root.lang.toLowerCase().startsWith("zh");

  // Theme toggle
  const themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch {}
    });
  }

  // Mobile nav toggle
  const menuBtn = document.getElementById("menuBtn");
  const mainNav = document.getElementById("mainNav");
  if (menuBtn && mainNav) {
    menuBtn.addEventListener("click", () => {
      const open = !mainNav.classList.contains("open");
      mainNav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Copy helper
  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    if (btn) {
      const label = btn.querySelector("[data-copy-label]");
      const orig = label ? label.textContent : null;
      if (label) {
        label.textContent = isZh ? "已复制" : "Copied";
        setTimeout(() => { label.textContent = orig; }, 1400);
      }
    }
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-copy") || "";
      if (text) copyText(text, btn);
    });
  });

  // Protocol Interactive Proof Block: Raft Quorum, Partition & Snapshot Simulator
  const simCodeOut = document.getElementById("raftSimCode");
  const simBenchOut = document.getElementById("raftSimBench");
  const simRing = document.getElementById("raftNodeRing");
  const simBadges = document.getElementById("raftSimBadges");
  const simSafety = document.getElementById("raftSimSafety");
  const simQuorumVal = document.getElementById("simQuorumVal");
  const simFaultVal = document.getElementById("simFaultVal");
  const simStateVal = document.getElementById("simStateVal");
  const copySimBtn = document.getElementById("copyRaftSim");

  if (simCodeOut && simRing && simBadges) {
    let clusterSize = 5;
    const sizeBtns = document.querySelectorAll("[data-cluster-size]");
    const opts = {
      preVote: document.getElementById("optPreVote"),
      readIndex: document.getElementById("optReadIndex"),
      partition: document.getElementById("optPartition"),
      snapshot: document.getElementById("optSnapshot")
    };

    function renderSim() {
      const n = clusterSize;
      const quorum = Math.floor(n / 2) + 1;
      const maxFaults = Math.floor((n - 1) / 2);
      const preVote = !!(opts.preVote && opts.preVote.checked);
      const readIndex = !!(opts.readIndex && opts.readIndex.checked);
      const partition = !!(opts.partition && opts.partition.checked);
      const snapshot = !!(opts.snapshot && opts.snapshot.checked);

      const majorityCount = partition ? n - 1 : n;
      const leaderId = partition ? 2 : 1;
      const term = partition ? 4 : 3;
      const snapNode = n;

      if (simQuorumVal) simQuorumVal.textContent = `${quorum} / ${n}`;
      if (simFaultVal) simFaultVal.textContent = isZh ? `容忍 ${maxFaults} 节点故障` : `${maxFaults} node${maxFaults > 1 ? "s" : ""}`;
      if (simStateVal) {
        if (partition) {
          simStateVal.textContent = isZh ? `多数派 ${majorityCount}/${n} 可提交` : `Majority ${majorityCount}/${n}`;
        } else {
          simStateVal.textContent = isZh ? `全员健康 · Term ${term}` : `Healthy · Term ${term}`;
        }
      }

      // Render cluster nodes
      simRing.innerHTML = "";
      for (let id = 1; id <= n; id++) {
        const chip = document.createElement("div");
        chip.className = "node-chip";
        let roleText = isZh ? `Follower · Term ${term}` : `Follower · T${term}`;

        if (partition && id === 1) {
          chip.classList.add("is-isolated");
          roleText = preVote
            ? (isZh ? "隔离旧 Leader · PreVote 冻结任期" : "Isolated · PreVote holds T3")
            : (isZh ? "隔离旧 Leader · 任期空转推高" : "Isolated · Term bump risk");
        } else if (id === leaderId) {
          chip.classList.add("is-leader");
          roleText = isZh ? `Leader · Term ${term}` : `Leader · T${term}`;
        } else if (snapshot && id === snapNode) {
          chip.classList.add("is-snap");
          roleText = isZh ? "InstallSnapshot 追赶" : "InstallSnapshot catch-up";
        }

        const title = document.createElement("strong");
        title.textContent = isZh ? `节点 ${id}` : `Node ${id}`;
        const sub = document.createElement("span");
        sub.textContent = roleText;
        chip.appendChild(title);
        chip.appendChild(sub);
        simRing.appendChild(chip);
      }

      // Render badges
      simBadges.innerHTML = "";
      const badges = [
        { text: `CalcQuorum(${n}) == ${quorum}`, warn: false },
        { text: isZh ? "TryCommit 栈上多数派 (<=64)" : "TryCommit Stack Sort (<=64)", warn: false },
        { text: isZh ? "§5.4.2 当前任期提交" : "§5.4.2 Current-Term Commit", warn: false }
      ];
      if (preVote) {
        badges.push({ text: "PreVote ON", warn: false });
      } else if (partition) {
        badges.push({ text: isZh ? "PreVote OFF (愈合时触发重选)" : "PreVote OFF (re-election on heal)", warn: true });
      }
      if (readIndex) {
        badges.push({
          text: partition
            ? (isZh ? "旧 Leader ReadIndex 已拦截" : "Stale ReadIndex Blocked")
            : (isZh ? "ReadIndex 多数派心跳确认" : "ReadIndex Quorum Heartbeat"),
          warn: false
        });
      }
      if (snapshot) {
        badges.push({ text: "Compact() + InstallSnapshot", warn: false });
      }

      badges.forEach((b) => {
        const el = document.createElement("span");
        el.className = b.warn ? "posture-badge warn" : "posture-badge";
        el.textContent = b.text;
        simBadges.appendChild(el);
      });

      // Render safety explanation
      if (simSafety) {
        if (partition) {
          simSafety.textContent = isZh
            ? `模拟场景：原 Leader 节点 1 被分区隔离（少数派 1/${n} < 法定人数 ${quorum}），无法提交新日志${readIndex ? "且 ReadIndex 心跳达不到多数派被拦截" : ""}。多数派（${majorityCount}/${n}）在 Term ${term} 选举节点 2 为新 Leader 并追加 Noop 条目（§5.4.2）。${preVote ? "开启 PreVote 后，节点 1 探测不到多数派不会推高任期，网络愈合后直接平滑退位。" : "关闭 PreVote 时，节点 1 会持续推高本地 Term，网络愈合后迫使健康 Leader 退位重选。"}${snapshot ? ` 同时节点 ${snapNode} 落后于压缩前缀，Leader 自动下发 InstallSnapshot 追齐。` : ""}`
            : `Scenario: Former Leader Node 1 is partitioned into a minority (1/${n} < quorum ${quorum}) and cannot commit entries${readIndex ? " or satisfy ReadIndex heartbeats" : ""}. Majority (${majorityCount}/${n}) elects Node 2 at Term ${term} and appends a §5.4.2 noop. ${preVote ? "With PreVote enabled, Node 1 never increments its term while isolated and steps down cleanly upon heal." : "With PreVote disabled, Node 1 increments its term while isolated and forces a disruption on heal."}${snapshot ? ` Node ${snapNode} lags behind snapshotMeta.index, so Leader dispatches InstallSnapshot automatically.` : ""}`;
        } else {
          simSafety.textContent = isZh
            ? `健康 ${n} 节点集群：多数派门槛 ${quorum}，可容忍 ${maxFaults} 节点同时故障不丢已提交数据。Leader 节点 1 以 heartbeatTick=2 维持心跳${readIndex ? "，RequestReadIndex 通过多数派 HeartbeatResp 返回 Ready.readStates 安全读屏障" : ""}${snapshot ? `；Compact() 压缩已应用日志后，落后节点 ${snapNode} 自动走 InstallSnapshot 追赶` : ""}。`
            : `Healthy ${n}-node cluster: quorum ${quorum} tolerates up to ${maxFaults} simultaneous node failure${maxFaults > 1 ? "s" : ""}. Leader Node 1 drives heartbeats every 2 ticks${readIndex ? ", confirming linearizable RequestReadIndex barriers via quorum HeartbeatResp" : ""}${snapshot ? `; after Compact(), lagging Node ${snapNode} catches up via InstallSnapshot` : ""}.`;
        }
      }

      // Build copyable Lin code matching real raft 0.1.5 APIs
      const peers = Array.from({ length: n }, (_, i) => `${i + 1}u64`).join(", ");
      const lines = [
        "import raft",
        "",
        "let cfg = raft.RaftConfig{",
        `    id: ${leaderId}u64`,
        `    peers: [${peers}]`,
        "    electionTick: 10",
        "    heartbeatTick: 2",
        `    preVote: ${preVote ? "true" : "false"}`,
        "    maxEntriesPerAppend: 64",
        "    limits: raft.RaftLimits.Default()",
        "}",
        "var node = try raft.RaftNode.New(cfg)",
        ""
      ];
      if (readIndex) {
        lines.push("// Linearizable ReadIndex (quorum heartbeat confirmed)");
        lines.push("try node.RequestReadIndex([1u8, 2u8, 3u8])");
      }
      if (snapshot) {
        lines.push("// Compact applied prefix; lagging peers auto-receive InstallSnapshot");
        lines.push("try node.Compact(node.AppliedIndex(), snapshotBytes)");
      }
      if (partition) {
        lines.push("// Deliver inbound frames decoded with CRC32C verification");
        lines.push("let msg = try raft.DecodeMessage(wireFrame, cfg.limits)");
        lines.push("try node.Step(msg)");
      }
      lines.push("if node.HasReady() {");
      lines.push("    let rd = node.Ready()");
      lines.push("    // 1. fsync rd.hardState, rd.entries, rd.snapshot");
      lines.push("    // 2. EncodeMessageInto(...) & send rd.messages");
      lines.push("    // 3. Apply rd.committedEntries & release rd.readStates");
      lines.push("    node.Advance(rd)");
      lines.push("}");

      const codeText = lines.join("\n");
      simCodeOut.textContent = codeText;
      if (copySimBtn) copySimBtn.setAttribute("data-copy", codeText);

      if (simBenchOut) {
        const bLines = [
          "BenchCrc32c64KB (Slicing-by-8)      :  49.0 us | 1.25 GB/s | 0 B / 0 allocs (@NoGC)",
          "BenchCodecDecodeFrameHeader         : 353.2 ns | 237.6 MB/s | 0 B / 0 allocs",
          "BenchCodecEncodeIntoHeartbeat       : 407.2 ns | 206.1 MB/s | 0 B / 0 allocs",
          "BenchLeaderHeartbeatBroadcast5Nodes :   2.4 us | stack quorum (<=64 voters)"
        ];
        if (snapshot) {
          bLines.push("BenchSnapshotCodec64KB              : 135.4 us | 462.6 MB/s | 4.44x vs 0.1.1");
        } else {
          bLines.push("BenchCodecEncodeDecodeAppend16x256B :  15.8 us | 273.3 MB/s | 3.15x vs 0.1.1");
        }
        simBenchOut.textContent = bLines.join("\n");
      }
    }

    sizeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSize = parseInt(btn.getAttribute("data-cluster-size") || "5", 10);
        if (![3, 5, 7].includes(nextSize)) return;
        clusterSize = nextSize;
        sizeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        renderSim();
      });
    });

    Object.values(opts).forEach((cb) => {
      if (!cb) return;
      cb.addEventListener("change", renderSim);
    });

    renderSim();
  }
})();
