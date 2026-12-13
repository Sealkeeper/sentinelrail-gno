#!/usr/bin/env node
/**
 * SentinelRail MCP Server (Zero-Dependency Node.js 22+ ES Module · JSON-RPC 2.0 Stdio)
 *
 * Designed in the spirit of Gno.land's `gnomcp` ecosystem so any MCP-compatible
 * AI agent (Claude Desktop, Cursor, Codex, Antigravity) can inspect live vaults,
 * list pending co-sign proposals, pre-flight DryRunSpend via on-chain `vm/qeval`,
 * and construct signed-ready `gnokey` / Adena Wallet / `txlink` payloads without
 * ever holding Owner treasury keys.
 */

import readline from "node:readline";
import {
  DEPLOYER_ADDR,
  LIVE_REALM_PATH,
  SentinelRailClient,
  V2_REALM_PATH,
  evaluateSpendLocal,
} from "../agent_sdk/sentinel_client.mjs";

const SERVER_INFO = {
  name: "sentinelrail-mcp",
  version: "2.0.0",
};

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "sentinel_get_vault",
    description:
      "Fetch live on-chain SentinelRail vault telemetry (escrow balance, reserved queue, rolling-epoch burn, dual-key isolation posture, and policy caps) from Gno.land Onyx-1 or Mainnet.",
    inputSchema: {
      type: "object",
      properties: {
        vaultId: { type: "integer", minimum: 1, description: "On-chain vault ID (e.g., 2 for Dual-Key Vault #2)" },
        network: { type: "string", enum: ["onyx-1", "gnoland-1"], default: "onyx-1" },
      },
      required: ["vaultId"],
    },
  },
  {
    name: "sentinel_list_proposals",
    description:
      "List recent on-chain SentinelRail spend proposals with status (EXECUTED_INSTANT, PENDING_APPROVAL, APPROVED, VETOED), risk score, and memo.",
    inputSchema: {
      type: "object",
      properties: {
        vaultId: { type: "integer", minimum: 1, description: "Optional vault ID filter" },
        status: {
          type: "string",
          enum: ["EXECUTED_INSTANT", "PENDING_APPROVAL", "APPROVED", "VETOED"],
          description: "Optional proposal status filter",
        },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
        network: { type: "string", enum: ["onyx-1", "gnoland-1"], default: "onyx-1" },
      },
    },
  },
  {
    name: "sentinel_dry_run_spend",
    description:
      "Gas-free on-chain pre-flight simulation (`vm/qeval DryRunSpend`) checking whether an AI agent spend will settle instantly, escalate to Owner Co-Sign, or be rejected (allowlist / cap / epoch / cooldown / frozen).",
    inputSchema: {
      type: "object",
      properties: {
        vaultId: { type: "integer", minimum: 1 },
        recipient: { type: "string", description: "Target Gno.land bech32 address (g1...)" },
        amountUgnot: { type: "integer", minimum: 1, description: "Spend amount in micro-GNOT (1 GNOT = 1,000,000 ugnot)" },
        network: { type: "string", enum: ["onyx-1", "gnoland-1"], default: "onyx-1" },
      },
      required: ["vaultId", "recipient", "amountUgnot"],
    },
  },
  {
    name: "sentinel_build_tx_call",
    description:
      "Generate a ready-to-sign Gno.land transaction payload in three formats: `gnokey maketx call` CLI command, Adena Wallet `window.adena.DoContract` JSON payload, and `gnoweb` `txlink` URL.",
    inputSchema: {
      type: "object",
      properties: {
        funcName: {
          type: "string",
          enum: [
            "CreateVault",
            "FundVault",
            "SetAllowlist",
            "UpdatePolicy",
            "RequestSpend",
            "RequestSplitSpend",
            "ApproveSpend",
            "VetoSpend",
            "FreezeVault",
            "UnfreezeVault",
            "OwnerWithdraw",
          ],
        },
        args: { type: "array", items: { type: "string" }, description: "Ordered Gno realm function arguments" },
        sendUgnot: { type: "integer", minimum: 0, default: 0 },
        keyName: { type: "string", default: "sentinel_agent" },
        caller: { type: "string", default: DEPLOYER_ADDR },
        network: { type: "string", enum: ["onyx-1", "gnoland-1"], default: "onyx-1" },
        targetVersion: { type: "string", enum: ["v2", "live"], default: "v2" },
      },
      required: ["funcName", "args"],
    },
  },
];

function makeClient(network = "onyx-1") {
  const isMainnet = network === "gnoland-1";
  return new SentinelRailClient({
    chainId: isMainnet ? "gnoland-1" : "onyx-1",
    realmPath: V2_REALM_PATH,
    fallbackRealmPath: isMainnet ? null : LIVE_REALM_PATH,
  });
}

function buildTxLink(network, realmPath, funcName, args) {
  const host = network === "gnoland-1" ? "https://gno.land" : "https://onyx.testnets.gno.land";
  const shortPath = realmPath.replace(/^gno\.land/, "");
  const query = new URLSearchParams({ func: funcName });
  args.forEach((v, i) => query.set(`arg${i}`, String(v)));
  return `${host}${shortPath}$help&${query.toString()}`;
}

async function handleToolCall(name, args = {}) {
  const network = args.network === "gnoland-1" ? "gnoland-1" : "onyx-1";
  const client = makeClient(network);

  if (name === "sentinel_get_vault") {
    const vaultId = Number(args.vaultId);
    if (!Number.isInteger(vaultId) || vaultId < 1) {
      throw new Error("vaultId must be a positive integer");
    }
    const state = await client.fetchLiveState();
    const vault = (state.vaults || []).find((v) => Number(v.id) === vaultId);
    if (!vault) {
      return {
        error: "vault_not_found",
        vaultId,
        availableVaultIds: (state.vaults || []).map((v) => v.id),
        network,
        blockHeight: state.blockHeight,
        activeRealmPath: state.activeRealmPath,
      };
    }
    return {
      network,
      blockHeight: state.blockHeight,
      rpcEndpoint: state.rpcEndpoint,
      activeRealmPath: state.activeRealmPath,
      v2RealmPath: V2_REALM_PATH,
      v2PendingGpasOnOnyx: Boolean(state.v2PendingGpasOnOnyx),
      vault: {
        ...vault,
        dualKeyIsolated: vault.owner !== vault.agent,
        balanceGnot: (vault.balanceUgnot / 1_000_000).toFixed(6),
        availableGnot: (vault.availableUgnot / 1_000_000).toFixed(6),
        reservedGnot: (vault.reservedUgnot / 1_000_000).toFixed(6),
      },
    };
  }

  if (name === "sentinel_list_proposals") {
    const state = await client.fetchLiveState();
    let list = Array.isArray(state.recentProposals) ? state.recentProposals : [];
    if (args.vaultId != null) {
      list = list.filter((p) => Number(p.vaultId) === Number(args.vaultId));
    }
    if (args.status) {
      list = list.filter((p) => p.status === args.status);
    }
    const limit = Math.max(1, Math.min(50, Number(args.limit || 10)));
    return {
      network,
      blockHeight: state.blockHeight,
      rpcEndpoint: state.rpcEndpoint,
      activeRealmPath: state.activeRealmPath,
      totalMatched: list.length,
      proposals: list.slice(0, limit),
    };
  }

  if (name === "sentinel_dry_run_spend") {
    const vaultId = Number(args.vaultId);
    const recipient = String(args.recipient || "").trim();
    const amountUgnot = Math.trunc(Number(args.amountUgnot));
    if (!Number.isInteger(vaultId) || vaultId < 1) throw new Error("vaultId must be a positive integer");
    if (!recipient.startsWith("g1") || recipient.length < 30) throw new Error("recipient must be a valid g1 bech32 address");
    if (!Number.isFinite(amountUgnot) || amountUgnot <= 0) throw new Error("amountUgnot must be positive");

    try {
      const onChain = await client.dryRunSpend(vaultId, recipient, amountUgnot);
      return {
        mode: "live_onchain_qeval",
        network,
        ...onChain,
      };
    } catch (rpcErr) {
      // Deterministic offline mirror fallback when RPC is unreachable
      const offline = evaluateSpendLocal(
        {
          maxPerTx: 1_000_000,
          epochLimit: 2_000_000,
          epochBlocks: 50,
          approvalThreshold: 300_000,
          cooldownBlocks: 1,
          strictAllowlist: true,
        },
        {
          paused: false,
          availableBalance: 2_000_000,
          amount: amountUgnot,
          currentHeight: 1,
          epochStartHeight: 1,
          epochSpent: 0,
          lastSpendHeight: 0,
          recipientAllowed: false,
        },
      );
      return {
        mode: "offline_mirror_fallback",
        network,
        rpcError: rpcErr.message,
        ...offline,
      };
    }
  }

  if (name === "sentinel_build_tx_call") {
    const funcName = String(args.funcName || "");
    const fnArgs = Array.isArray(args.args) ? args.args.map((x) => String(x)) : [];
    const sendUgnot = Math.max(0, Math.trunc(Number(args.sendUgnot || 0)));
    const keyName = String(args.keyName || "sentinel_agent");
    const caller = String(args.caller || DEPLOYER_ADDR);
    const realmPath = args.targetVersion === "live" && network === "onyx-1" ? LIVE_REALM_PATH : V2_REALM_PATH;

    const gnokeyCommand = client.buildGnokeyCall(funcName, fnArgs, { sendUgnot, keyName, realmPath });
    const adenaPayload = client.buildAdenaContractCall(funcName, fnArgs, { sendUgnot, caller, realmPath });
    const txlinkUrl = buildTxLink(network, realmPath, funcName, fnArgs);

    return {
      network,
      realmPath,
      funcName,
      args: fnArgs,
      sendUgnot,
      gnokeyCommand,
      adenaPayload,
      txlinkUrl,
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function sendResponse(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

async function handleMessage(msg) {
  if (!msg || msg.jsonrpc !== "2.0") return;
  const { id, method, params } = msg;

  // Notifications have no id and expect no response.
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === "initialize") {
      sendResponse({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === "ping") {
      sendResponse({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      sendResponse({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
      return;
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const data = await handleToolCall(toolName, toolArgs);
      sendResponse({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          structuredContent: data,
          isError: false,
        },
      });
      return;
    }

    sendResponse({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    if (method === "tools/call") {
      sendResponse({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify({ error: err.message }) }],
          isError: true,
        },
      });
    } else {
      sendResponse({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: err.message || "Internal error" },
      });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    handleMessage(parsed);
  } catch (err) {
    sendResponse({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: `Parse error: ${err.message}` },
    });
  }
});
