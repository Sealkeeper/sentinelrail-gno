# SentinelRail v2 — Hardened On-Chain AI Agent Spending Guardrails on Gno.land

[![SentinelRail v2 GnoVM, SDK & MCP CI](https://github.com/Sealkeeper/sentinelrail-gno/actions/workflows/ci.yml/badge.svg)](https://github.com/Sealkeeper/sentinelrail-gno/actions/workflows/ci.yml)

**SentinelRail v2** is a security-hardened Gno.land treasury guardrail stack (**pure package `p/.../sentinelrail_v2`** + **stateful `ugnot` custody realm `r/.../sentinelrail_v2`** + **zero-dependency Stdio MCP server `sentinelrail-mcp/`** + **Adena Wallet 1-click web companion** + **mainnet-ready `scripts/deploy_mainnet.sh`**) that lets DAOs and builders delegate real `ugnot` budgets to autonomous AI agents **without ever risking a prompt-injection drain or privilege escalation**.

- **Live Interactive Cockpit (Adena Wallet + Live Onyx-1 RPC Sync):** https://sealkeeper.github.io/sentinelrail-gno/
- **HD English-Voiced v2 Demo Video:** https://sealkeeper.github.io/sentinelrail-gno/demo.html (Direct MP4: [`docs/sentinelrail_v2_demo.mp4`](docs/sentinelrail_v2_demo.mp4))
- **Live Dual-Key Vault #2 (`Owner != Agent` on `gnoweb` · `HTTP 200`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:vault/2
- **Live Independent Agent Compliance Scorecard (`HTTP 200`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:agent/g1ygv8mjjnsgnu6fkw5a2umrqytcvtu3jjudva7w
- **Live Hardened v2 Realm (`gnoweb` · `HTTP 200`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2
- **Hardened v2 On-Chain Paths (Committed on `onyx-1` Blocks `#1,836,693` & `#1,836,695` · Mainnet-Ready for `gnoland-1`):**
  - Pure Package: `gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2`
  - Custody Realm: `gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2`
- **Full Cryptographic On-Chain Audit Proof:** [`RECEIPTS.md`](RECEIPTS.md)

![SentinelRail v2 Guardrail Cockpit](docs/screenshot_desktop.png)

---

## What Changed in SentinelRail v2 (Security Audit Hardening)

Following a full adversarial self-audit of v1 against GnoVM security best practices, **`sentinelrail_v2`** closes **3 high/critical vulnerabilities** and proves every fix with **24 dedicated v2 native GnoVM `v1.8.1` tests (36/36 total across v1 + v2)**:

1. **Zero Pointer Escape (`CRITICAL` Fixed):** Internal `vault` and `proposal` records are now unexported; `GetVault()` and `GetProposal()` return immutable pure-value views (`VaultView` / `ProposalView`) with deep-copied slices and zero exposed `*avl.Tree` pointers. External realms can never mutate `Owner`, `Paused`, `Policy`, or `Allowlist` through a leaked reference.
2. **Epoch-Indexed `VetoSpend` Accounting (`HIGH` Fixed):** Every proposal records `EpochIndex` and `CreatedEpoch`. Before unlocking `Reserved`, `VetoSpend` synchronizes the current epoch window and refunds `EpochSpent` **only** when the vetoed proposal belongs to the vault's currently active epoch — blocking cross-epoch budget inflation.
3. **Injection-Proof `gnoweb` Rendering (`HIGH` Fixed):** Added strict `EscapeMarkdown` / `escapeMD` sanitization across every untrusted text field (`Name`, `Memo`, `FreezeReason`, `Reason`, unknown routes) to neutralize spoofed `[Approve](txlink)` phishing links, Markdown table pipes, newlines, and HTML tags.
4. **Additional Defense-in-Depth:** Overflow-safe `EpochLimit - epochSpent` comparison, `MaxSafeSplitAmount` multiplication guard, `MaxSplitRecipients = 10` DoS cap, allowlist re-verification inside `ApproveSpend`, and an explicit `DUAL-KEY ISOLATED (Owner != Agent)` security badge.

---

## Proven Live Dual-Key Adversarial & Governance Receipts (`onyx-1`)

Two completely separate cryptographic keypairs were funded and used on-chain:
- **Owner (`sealkeeper_onyx`):** `g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0`
- **Independent AI Agent (`sentinel_agent`, funded `5.00 GNOT` gas at Block `#1,836,691`):** `g1ygv8mjjnsgnu6fkw5a2umrqytcvtu3jjudva7w`

| # | Action | Signer | Block | Gas Used | Verdict | TX Hash (Base64) |
| :-: | :--- | :--- | :-: | :-: | :--- | :--- |
| 1 | Deploy `p/.../sentinelrail_v2` | Owner | `#1,836,693` | `26,988,309` | **LIVE (`HTTP 200`)** | `hx8g+m7P58eQtvcCMFlgloSUcZNuefbh7uIG8mqUF4E=` |
| 2 | Deploy `r/.../sentinelrail_v2` | Owner | `#1,836,695` | `77,769,923` | **LIVE (`HTTP 200`)** | `IxdBnCDUdusBiZ45hnpMLCqeb3ccTSAz7JsoHNktYNM=` |
| 3 | `CreateVault` Dual-Key Vault #2 (`2.00 GNOT`) | Owner | `#1,836,804` | `7,200,126` | **SUCCESS** (`Owner != Agent`) | `iZQ+BVSpeGnR0tL4MXgEjYmn0+iw58jEGAnswccShjM=` |
| 4 | `RequestSpend` Micro-Bounty (`0.20 GNOT`) | **Agent** | `#1,836,813` | `10,024,817` | **SUCCESS** (`EXECUTED_INSTANT`) | `gjKFcvdf5iWu56Yt268+xQRYEvwUt9PxCl056XLQGYI=` |
| 5A | **Prompt-Injection Attack** (`0.15 GNOT` → unlisted attacker) | **Agent** | `#1,836,816` | `5,883,636` | **FAIL / `REJECT_ALLOWLIST`** | `TFMtNdXUN1UEaqcudgshRkOqi/JdEEz41z4PKOBxHmY=` |
| 5B | **Privilege Escalation** (`ApproveSpend #4` by Agent) | **Agent** | `#1,836,827` | `5,683,703` | **FAIL / `ErrNotOwner`** | `pn6NOx7wQfh7tvqjZ6QmARNWOsBnqpCXiKSiMwqIJs0=` |
| 6 | **Cross-Key Co-Sign** `ApproveSpend #4` (`0.60 GNOT` 70/30 Split) | **Owner** | `#1,836,830` | `9,274,537` | **SUCCESS** (`0.42 + 0.18 GNOT`) | `IkLGZS56c8AW6uYOdYop4sxtxXxty39Sw2JULi2k2XU=` |
| 7 | Queued Proposal #5 (`0.35 GNOT` awaiting Co-Sign) | **Agent** | `#1,836,833` | `9,421,487` | **PENDING_APPROVAL** (Live on `gnoweb`) | `3tu2Ana45tyZ4RN71Pg4Pny8rumxjvIFvfQX3SAABU0=` |

*\*Transparency Note: `sentinelrail_v2` is permanently committed on Onyx-1 (`#1,836,693` & `#1,836,695`) and active on `gnoweb` (`HTTP 200`), while our 8+ live Dual-Key Vault #2 adversarial & co-sign transactions reside on `r/.../sentinelrail` (deployed prior to the `2026-12-12` Onyx-1 GPAS slowdown). On `gnoland-1` mainnet (`gpas.gno.land` active), `scripts/deploy_mainnet.sh` deploys and seeds `sentinelrail_v2` in one command. Full verification commands & storage deltas are in [`RECEIPTS.md`](RECEIPTS.md).*

---

## Native MCP Server (`sentinelrail-mcp/`) & Adena Wallet Integration

Aligned with Gno.land's **`gnomcp`** agent workflow and **Adena Wallet (`adena.app`)**:

- **`sentinelrail-mcp/server.mjs`** — Zero-dependency Node.js 22 Stdio MCP (`JSON-RPC 2.0`) server exposing:
  1. `sentinel_get_vault` — Live vault escrow, reserved queue, rolling-epoch burn & `dualKeyIsolated` status
  2. `sentinel_list_proposals` — Filtered proposal audit trail across `onyx-1` / `gnoland-1`
  3. `sentinel_dry_run_spend` — Gas-free on-chain `vm/qeval DryRunSpend(...)` guardrail pre-flight check
  4. `sentinel_build_tx_call` — Outputs ready-to-sign `gnokey` CLI, `window.adena.DoContract` JSON, and `gnoweb txlink` URL
- **Adena Wallet Integration (`docs/index.html`)** — Connects via `window.adena.AddEstablish` + `DoContract` for 1-click Owner `ApproveSpend` / `VetoSpend` / `FreezeVault` signing with seamless `txlink` + `gnokey` fallback when Adena is not installed.

---

## System Architecture

```mermaid
flowchart LR
    Owner["Human Owner / DAO\n(Adena Wallet / gnokey)"] -->|"CreateVault + FundVault (ugnot)\nSetAllowlist / Approve / Veto / Freeze"| Realm["r/.../sentinelrail_v2\n(Hardened Custody Realm)"]
    Agent["Autonomous AI Agent\n(Independent Keypair + sentinelrail-mcp)"] -->|"1. sentinel_dry_run_spend (vm/qeval)\n2. RequestSpend / RequestSplitSpend"| Realm
    Realm -->|"6-Axis Policy, Zero-Dust Split\n& escapeMD() Sanitizer"| Pkg["p/.../sentinelrail_v2\n(Pure Composable Package)"]
    Realm -->|"Unlisted or Over-Cap\nVM Panic (0 Funds Moved)"| Blocked["On-Chain FAIL Receipt\n(REJECT_ALLOWLIST / ErrNotOwner)"]
    Realm -->|"Amount <= Threshold\nAtomic SendCoins"| Vendors["Allowlisted Vendors"]
    Realm -->|"Threshold < Amount <= MaxPerTx\nLock Reserved + EpochIndex"| Queue["Owner Co-Sign Queue\n(Adena DoContract / txlink)"]
```

---

## Verification & Quickstart

### 1. Run All 36 Native GnoVM `v1.8.1` Tests (12 v1 + 24 Hardened v2)
```bash
GNOROOT=/path/to/gno gno test -v \
  ./examples/gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail \
  ./examples/gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail \
  ./examples/gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2 \
  ./examples/gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2
```

### 2. Run Zero-Dependency SDK & Stdio MCP Live Integration Tests
```bash
node agent_sdk/test_sdk.mjs
node sentinelrail-mcp/test_mcp.mjs
```

### 3. One-Command Gno.land Mainnet (`gnoland-1`) Deployment
Once deployer `g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0` receives mainnet `GNOT`:
```bash
KEY_PASS="<your_keybase_passphrase>" bash scripts/deploy_mainnet.sh
```
