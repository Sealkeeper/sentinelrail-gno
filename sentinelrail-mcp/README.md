# `sentinelrail-mcp` — Native Stdio MCP Server for Gno.land AI Agents

Zero-dependency **Node.js 22+ ES Module** Model Context Protocol (`JSON-RPC 2.0` over `stdio`) server aligned with Gno.land's `gnomcp` ecosystem. Connects directly to live `onyx-1` (multi-validator failover) and `gnoland-1` Mainnet RPCs with zero backend server.

## Exposed Tools

| Tool | Purpose |
| :--- | :--- |
| `sentinel_get_vault` | Reads live on-chain vault escrow, reserved co-sign funds, rolling-epoch usage, policy bounds, and `dualKeyIsolated` (`Owner != Agent`) posture. |
| `sentinel_list_proposals` | Lists recent `EXECUTED_INSTANT`, `PENDING_APPROVAL`, `APPROVED`, and `VETOED` spend proposals filtered by `vaultId` and `status`. |
| `sentinel_dry_run_spend` | Runs gas-free on-chain `vm/qeval DryRunSpend(...)` so an AI agent knows before broadcasting whether a payment settles instantly, escalates, or is rejected (`REJECT_ALLOWLIST`, `REJECT_PER_TX_CAP`, etc.). |
| `sentinel_build_tx_call` | Returns ready-to-sign payloads in all 3 Gno.land formats: `gnokey maketx call` CLI command, Adena Wallet `window.adena.DoContract` JSON, and `gnoweb` `txlink` URL. |

## Quickstart Configuration (Claude Desktop / Cursor / Codex / Antigravity)

```json
{
  "mcpServers": {
    "sentinelrail": {
      "command": "node",
      "args": ["/absolute/path/to/sentinelrail/sentinelrail-mcp/server.mjs"]
    }
  }
}
```

## Live End-to-End Verification

```bash
node sentinelrail-mcp/test_mcp.mjs
```
