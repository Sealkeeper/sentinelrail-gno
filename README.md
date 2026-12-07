# SentinelRail — On-Chain AI Agent Spending Guardrails on Gno.land

[![GnoVM v1.8.1 & SDK CI](https://github.com/Sealkeeper/sentinelrail-gno/actions/workflows/ci.yml/badge.svg)](https://github.com/Sealkeeper/sentinelrail-gno/actions/workflows/ci.yml)

**SentinelRail** is a composable Gno.land treasury guardrail protocol (pure package `p/` + stateful `ugnot` custody realm `r/` + zero-backend Onyx-1 web companion + AI Agent pre-flight SDK) that lets DAOs, builders, and individuals fund autonomous AI agents with real `ugnot` budgets **without ever risking a prompt-injection wallet drain**.

- **Live Web Companion & Attack Simulator:** https://sealkeeper.github.io/sentinelrail-gno/
- **HD Voiced Demo Video (YouTube):** https://youtu.be/E5AEjVaTkn4 (Self-hosted backup: https://sealkeeper.github.io/sentinelrail-gno/demo.html)
- **Live Onyx-1 Testnet Realm (`gnoweb` · Block `#1,683,824`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail
- **Live Seeded Vault #1 Cockpit (`2.00 GNOT` Escrow · Live Instant Spend + Pending 70/30 Split):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:vault/1
- **Live Onyx-1 Pure Policy Package (`Block #1,683,822`):** https://onyx.testnets.gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail
- **Machine-Readable On-Chain JSON Route:** `gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:api/state`

### Verified Live Onyx-1 Transactions
- Pure Package Deploy (`p/.../sentinelrail`): Block `#1,683,822` · `i0wLnVh9sH3qM4g29T2MQ3HryVzKgPooVKC1fwH01VE=`
- Custody Realm Deploy (`r/.../sentinelrail`): Block `#1,683,824` · `x0vT4JB6jefPv073CVRcXSVsU7aDRPGrihO04F/FkmE=`
- Live Vault #1 Funded (`2.00 GNOT` Escrow): Block `#1,683,837` · `GXHjDEjw4QEFeEAOedmPlFoimCDWoUTvuyy4Bno5+Ak=`
- Live Instant Micro-Spend (`0.20 GNOT` Atomic `SendCoins`): Block `#1,683,842` · `5uk1zuIS7WyST2gDcOCI3xU4RGgPO4rQvemUZqgtTLw=`
- Live Escalated 70/30 Split (`0.60 GNOT` Reserved in Co-Sign Queue): Block `#1,683,846` · `imfZC4nzkw8jZY8vn4PTsG+fgU2aSBprzvzvzqOxLbE=`

![SentinelRail Interactive Guardrail Cockpit](docs/screenshot_desktop.png)

---

## Why SentinelRail?

Giving an LLM or autonomous agent direct custody of a private key is binary all-or-nothing risk: a single prompt injection or tool-loop bug can drain 100% of the wallet in one block.

**SentinelRail moves spending security out of fragile off-chain prompts and into deterministic GnoVM bytecode:**
1. **Six-Axis Deterministic Policy Engine (`p/.../sentinelrail`)**:
   - Single-transaction hard ceiling (`MaxPerTx`)
   - Rolling-epoch budget cap with automatic block-height rollover (`EpochLimit` / `EpochBlocks`)
   - Inter-spend velocity cooldown (`CooldownBlocks`)
   - Owner-managed strict recipient allowlist (`StrictAllowlist`)
   - **Two-Tier Escalation (`ApprovalThreshold`)**: routine micro-spends settle atomically in 1 block; larger payouts automatically lock `Reserved` `ugnot` into an Owner Co-Sign Queue (`ApproveSpend` / `VetoSpend`)
   - **Deterministic Velocity & Concentration Risk Score (`0–100`)**
2. **Zero-Dust Multi-Recipient Atomic Splits (`RequestSplitSpend`)**:
   - Pay multiple contributors/vendors in basis points (`sum == 10,000`) with exact integer invariant (`sum(shares) == totalAmount`) — zero trapped `ugnot` dust.
3. **Real Native `ugnot` Custody & Defense-in-Depth (`r/.../sentinelrail`)**:
   - Enforces `cur.Previous().IsUserCall()` on every state/coin entrypoint to block cross-realm coin redirection attacks.
   - Verifies live `chain/banker` balance before every `SendCoins`.
   - 1-click Owner Emergency Circuit Breaker (`FreezeVault` / `UnfreezeVault` / `OwnerWithdraw`).
4. **Native Multi-Route `gnoweb` UI + Machine JSON API (`Render(path)`)**:
   - `/` — Protocol TVL, Active Vaults, Epoch Burn Meters, Recent Audit Trail
   - `/vault/<id>` — Vault Cockpit with 1-click `txlink` Owner `Approve` / `Veto` / `Freeze` actions
   - `/agent/<g1...>` — AI Agent Compliance & Trust Scorecard
   - `/api/state` — Live JSON state readable directly via `abci_query vm/qrender` with zero backend server

---

## System Architecture

```mermaid
flowchart LR
    Owner["Human Owner / DAO"] -->|"CreateVault + FundVault (ugnot)\nSetAllowlist / Approve / Veto / Freeze"| Realm["r/.../sentinelrail\n(Stateful ugnot Custody Realm)"]
    Agent["Autonomous AI Agent\n(Node SDK / gnokey)"] -->|"1. DryRunSpend (vm/qeval)\n2. RequestSpend / RequestSplitSpend"| Realm
    Realm -->|"Deterministic Guardrails\n& Zero-Dust Split Math"| Pkg["p/.../sentinelrail\n(Pure Composable Package)"]
    Realm -->|"Amount <= Threshold\nInstant Atomic SendCoins"| Vendors["Allowlisted Vendors\n(Single or Split Recipients)"]
    Realm -->|"Threshold < Amount <= MaxPerTx\nLock Reserved Balance"| Queue["Pending Co-Sign Queue\n(1-Click txlink Approve/Veto)"]
    Realm -->|"Render('') / vault/:id / api/state"| Gnoweb["gnoweb Native UI\n& GitHub Pages Cockpit"]
```

---

## Verification & Local Quickstart

### 1. Run all 12 GnoVM `v1.8.1` Package & Realm Security Tests
```bash
GNOROOT=/path/to/gno gno test -v \
  ./examples/gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail \
  ./examples/gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail
```

Covered tests:
- `p/sentinelrail` (6 tests): policy invariant validation, instant vs escalation routing, all 7 rejection paths, epoch height rollover, zero-dust prime-amount splitting, deterministic `FormatGNOT` / `RenderBar` / `RiskBadge` / `EscapeJSON`.
- `r/sentinelrail` (6 integration & security tests): vault creation + `ugnot` top-up + real `chain/banker` balance transfer verification, prompt-injection allowlist & per-tx attacks blocked, cooldown + epoch cap + block-height reset, escalated 70/30 zero-dust split with Owner Approve & Veto unlocking reserved balances, emergency `FreezeVault` circuit breaker + `DryRunSpend` + `OwnerWithdraw` + all 4 `Render()` routes, unauthorized caller & allowlist revocation checks.

### 2. Run the Zero-Dependency Node.js AI Agent SDK Verification
```bash
node agent_sdk/test_sdk.mjs
```

### 3. Deploy to Gno.land Onyx-1 Testnet
```bash
bash deploy_onyx.sh
```
