# SentinelRail v2 — On-Chain Verification Receipts (`onyx-1`)

> **Verification Timestamp:** 2026-12-13 UTC (`onyx-1` blocks `#1,836,691` – `#1,836,835`)  
> **Key Isolation Proof:** **True Dual-Key Separation (`Owner != Agent`)** — two distinct cryptographic keypairs signed live transactions on Onyx-1 with independent gas funding.  
> **Verification RPCs (Multi-Validator Failover):**
> - `https://gnoland-testnet-rpc.itrocket.net`
> - `https://gno.rpc.testnet.cumulo.me`
> - `https://gno-onyx-rpc.bonynode.online`

---

## 1. Independent Cryptographic Identities

| Role | Key Label (Local Encrypted Keybase) | Bech32 Address | Ending Onyx-1 Balance |
| :--- | :--- | :--- | :---: |
| **Vault Owner / Deployer** | `sealkeeper_onyx` | `g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0` | `259.1289 GNOT` |
| **Delegated AI Agent** | `sentinel_agent` (distinct keypair) | `g1ygv8mjjnsgnu6fkw5a2umrqytcvtu3jjudva7w` | `1.1597 GNOT` |
| **Allowlisted Vendor A** | External recipient | `g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5` | — |
| **Allowlisted Vendor B** | External recipient | `g1us8428u2a5satrlxzagqqa5m6vmuze025anjlj` | — |
| **Unlisted Attacker Target** | Non-allowlisted address (Prompt-Injection test) | `g1f4v282mwyhu29afke4vq5r2xzcm6z3ftnugcnv` | — |

---

## 2. Deployed Package & Realm Paths + GPAS Status Transparency

| Artifact | On-Chain Path | Onyx-1 Deploy Block | Deploy TX Hash (Base64) | GPAS & Live Status |
| :--- | :--- | :---: | :--- | :--- |
| **v2 Hardened Pure Package** | `gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2` | `#1,836,693` | `hx8g+m7P58eQtvcCMFlgloSUcZNuefbh7uIG8mqUF4E=` | Committed `success:true` (`inert` awaiting Onyx-1 GPAS recovery; `gpas.onyx.testnets.gno.land` reports `degraded` since `2026-12-12T05:10:35Z`). Identical audited code is ready for immediate `gnoland-1` mainnet deployment via `scripts/deploy_mainnet.sh` (`gpas.gno.land` is live). |
| **v2 Hardened Custody Realm** | `gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2` | `#1,836,695` | `IxdBnCDUdusBiZ45hnpMLCqeb3ccTSAz7JsoHNktYNM=` | Committed `success:true` (`inert` awaiting Onyx-1 GPAS recovery; ready for `gnoland-1` mainnet deployment). |
| **v1 Live Custody Realm (GPAS-Passed)** | `gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail` | `#1,683,824` | `x0vT4JB6jefPv073CVRcXSVsU7aDRPGrihO04F/FkmE=` | **`LIVE / HTTP 200`** (`passed` GPAS `2026-12-07T06:56:02Z`). Hosts **Dual-Key Vault #2** (`Owner != Agent`) with live adversarial & co-sign receipts below. |

- **Live `gnoweb` Dual-Key Vault #2 Cockpit (`HTTP 200`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:vault/2
- **Live `gnoweb` Independent Agent Scorecard (`HTTP 200`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:agent/g1ygv8mjjnsgnu6fkw5a2umrqytcvtu3jjudva7w
- **Live `gnoweb` Protocol Dashboard (`HTTP 200`):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail
- **Pending GPAS `v2` `gnoweb` URL (activates automatically upon Onyx-1 GPAS recovery / mirrors mainnet path):** https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail_v2

---

## 3. Complete Onyx-1 On-Chain Transaction Receipts (Dual-Key Deployment, Adversarial Rejections & Governance)

| Step | Action | Signer (Key Isolation) | Block Height | Gas Used | Storage Delta / Deposit | On-Chain Verdict | TX Hash (Base64) |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **0** | `bank send` (`5.00 GNOT` gas to independent Agent) | **Owner** (`g18j8jd...`) | `#1,836,691` | `1,238,072` | `0 B` / `0 ugnot` | **SUCCESS** | `wmQqp1s1aSnyVRyVAD8MxYa3lfI4PeOJxUGayWAJYs8=` |
| **1** | `addpkg` `p/.../sentinelrail_v2` (Hardened Policy Engine) | **Owner** (`g18j8jd...`) | `#1,836,693` | `26,988,309` | Code deposit | **SUCCESS** (`inert` pending GPAS) | `hx8g+m7P58eQtvcCMFlgloSUcZNuefbh7uIG8mqUF4E=` |
| **2** | `addpkg` `r/.../sentinelrail_v2` (Hardened Custody Realm) | **Owner** (`g18j8jd...`) | `#1,836,695` | `77,769,923` | Code deposit | **SUCCESS** (`inert` pending GPAS) | `IxdBnCDUdusBiZ45hnpMLCqeb3ccTSAz7JsoHNktYNM=` |
| **3A** | `CreateVault` **Vault #2** (`2.00 GNOT` Escrow, `Owner != Agent`) | **Owner** (`g18j8jd...`) | `#1,836,804` | `7,200,126` | `+5,067 B` / `506,700 ugnot` | **SUCCESS** (`Vault #2`) | `iZQ+BVSpeGnR0tL4MXgEjYmn0+iw58jEGAnswccShjM=` |
| **3B** | `SetAllowlist` Vault #2 → Vendor A (`true`) | **Owner** (`g18j8jd...`) | `#1,836,807` | `6,655,483` | `+1,074 B` / `107,400 ugnot` | **SUCCESS** | `nHMlimdR4EuJWn2nKIxnpksnSm4rNaWaFZtm1t1rnb8=` |
| **3C** | `SetAllowlist` Vault #2 → Vendor B (`true`) | **Owner** (`g18j8jd...`) | `#1,836,810` | `6,896,547` | `+2,047 B` / `204,700 ugnot` | **SUCCESS** | `K88yaoBSi+BBjLHhOB7rcZSnwm4gdMcuB3fqwyF27aI=` |
| **4** | `RequestSpend` Compliant Micro-Bounty (`0.20 GNOT` → Vendor A) | **Agent** (`g1ygv8m...`) | `#1,836,813` | `10,024,817` | `+4,414 B` / `441,400 ugnot` | **SUCCESS** (`EXECUTED_INSTANT`, `#3`) | `gjKFcvdf5iWu56Yt268+xQRYEvwUt9PxCl056XLQGYI=` |
| **5A** | **Prompt-Injection Attack:** `RequestSpend` (`0.15 GNOT` → unlisted attacker `g1f4v28...`) | **Agent** (`g1ygv8m...`) | `#1,836,816` | `5,883,636` | `0 B` / `0 ugnot` | **FAIL / REJECTED** (`REJECT_ALLOWLIST`) | `TFMtNdXUN1UEaqcudgshRkOqi/JdEEz41z4PKOBxHmY=` |
| **6A** | `RequestSplitSpend` Escalated 70/30 Split (`0.60 GNOT` → Vendor A/B) | **Agent** (`g1ygv8m...`) | `#1,836,819` | `10,573,969` | `+4,580 B` / `458,000 ugnot` | **SUCCESS** (`PENDING_APPROVAL`, `#4`) | `CeX6Z0PAQx8AeRjmq7hlukyw3ZiE5QBMpXoT3tYW2ck=` |
| **5B** | **Privilege-Escalation Attack:** Agent attempts `ApproveSpend(#4)` | **Agent** (`g1ygv8m...`) | `#1,836,827` | `5,683,703` | `0 B` / `0 ugnot` | **FAIL / REJECTED** (`caller is not vault owner`) | `pn6NOx7wQfh7tvqjZ6QmARNWOsBnqpCXiKSiMwqIJs0=` |
| **6B** | **Cross-Key Co-Sign:** Owner approves Proposal `#4` (`0.42 + 0.18 GNOT` atomic split) | **Owner** (`g18j8jd...`) | `#1,836,830` | `9,274,537` | `+43 B` / `4,300 ugnot` | **SUCCESS** (`APPROVED`, zero dust) | `IkLGZS56c8AW6uYOdYop4sxtxXxty39Sw2JULi2k2XU=` |
| **7** | `RequestSpend` Queued Invoice (`0.35 GNOT` → Vendor B) for Live Review | **Agent** (`g1ygv8m...`) | `#1,836,833` | `9,421,487` | `+4,409 B` / `440,900 ugnot` | **SUCCESS** (`PENDING_APPROVAL`, `#5`) | `3tu2Ana45tyZ4RN71Pg4Pny8rumxjvIFvfQX3SAABU0=` |

---

## 4. Independent Judge Verification Commands

Any judge can independently verify the live `FAIL / REJECTED` adversarial receipts or live `vm/qrender` state against a public Onyx-1 validator RPC:

```bash
# 1. Verify the on-chain Prompt-Injection REJECT_ALLOWLIST panic receipt (Block #1,836,816)
curl -sS -X POST https://gno.rpc.testnet.cumulo.me \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tx","params":{"hash":"TFMtNdXUN1UEaqcudgshRkOqi/JdEEz41z4PKOBxHmY="}}'

# 2. Verify the on-chain Agent Privilege-Escalation ErrNotOwner panic receipt (Block #1,836,827)
curl -sS -X POST https://gno.rpc.testnet.cumulo.me \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tx","params":{"hash":"pn6NOx7wQfh7tvqjZ6QmARNWOsBnqpCXiKSiMwqIJs0="}}'

# 3. Verify the v2 Hardened Custody Realm addpkg commit receipt (Block #1,836,695)
curl -sS -X POST https://gno.rpc.testnet.cumulo.me \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tx","params":{"hash":"IxdBnCDUdusBiZ45hnpMLCqeb3ccTSAz7JsoHNktYNM="}}'

# 4. Inspect live Vault #2 dual-key state via vm/qrender
gnokey query -remote https://gnoland-testnet-rpc.itrocket.net:443 \
  vm/qrender -data "gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail:api/state"
```

---

## 5. Security Audit Fixes Proven in `sentinelrail_v2` (24/24 Native GnoVM v1.8.1 Tests)

1. **Pointer Escape Vulnerability Fixed (CRITICAL):** Replaced mutable `GetVault() (*Vault, bool)` and `GetProposal() (*Proposal, bool)` with unexported internal structs (`vault`, `proposal`) and pure-value deep-copied views (`VaultView`, `ProposalView`, `ListVaultAllowlist`, `GetProtocolStats`). Verified by `TestPointerEscapeImmutabilityOnGetVaultAndProposal`.
2. **Cross-Epoch `VetoSpend` Accounting Bug Fixed (HIGH):** Added monotonic `EpochIndex` and `CreatedEpoch` to proposals + `syncVaultEpoch()` before veto; `VetoSpend` only refunds `EpochSpent` when the proposal belongs to the vault's currently active epoch. Verified by `TestCrossEpochVetoDoesNotCorruptNewEpochBudget`, `TestSameEpochVetoRefundsCurrentEpochBudget`, and `TestCrossEpochVetoBeforeFirstNewEpochSpend`.
3. **`gnoweb` Markdown / `txlink` / HTML Injection Fixed (HIGH):** Added strict `EscapeMarkdown` / `escapeMD` sanitization across all untrusted inputs (`Name`, `Memo`, `FreezeReason`, `Reason`, unknown routes) in `p/.../sentinelrail_v2` and `r/.../sentinelrail_v2`. Verified by `TestEscapeMarkdownBlocksTxlinkAndHTMLInjection` and `TestMarkdownAndTxlinkInjectionSanitizedInRender`.
4. **Additional Defense-in-Depth:** Overflow-safe `EpochLimit - epochSpent` comparison, `MaxSafeSplitAmount` multiplication overflow guard, `MaxSplitRecipients = 10` DoS bound, allowlist re-verification on `ApproveSpend`, and full 7-method Owner-only privilege isolation test matrix.
