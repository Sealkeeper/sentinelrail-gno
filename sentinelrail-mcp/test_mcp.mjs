import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverPath = join(__dirname, "server.mjs");

const child = spawn(process.execPath, [serverPath], {
  stdio: ["pipe", "pipe", "inherit"],
  env: process.env,
});

const rl = readline.createInterface({ input: child.stdout });
const pending = new Map();
let seq = 1;

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  const msg = JSON.parse(trimmed);
  if (msg.id != null && pending.has(msg.id)) {
    const { resolve } = pending.get(msg.id);
    pending.delete(msg.id);
    resolve(msg);
  }
});

function rpc(method, params = {}) {
  const id = seq++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Timeout waiting for MCP response to ${method}`));
    }, 25000);
    pending.set(id, {
      resolve: (msg) => {
        clearTimeout(timer);
        resolve(msg);
      },
    });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

try {
  // 1. initialize
  const initRes = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "sentinelrail-mcp-test", version: "2.0.0" },
  });
  assert.equal(initRes.result.serverInfo.name, "sentinelrail-mcp");
  assert.equal(initRes.result.serverInfo.version, "2.0.0");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

  // 2. tools/list
  const listRes = await rpc("tools/list");
  const toolNames = listRes.result.tools.map((t) => t.name).sort();
  assert.deepEqual(toolNames, [
    "sentinel_build_tx_call",
    "sentinel_dry_run_spend",
    "sentinel_get_vault",
    "sentinel_list_proposals",
  ]);

  // 3. sentinel_build_tx_call (offline deterministic)
  const buildRes = await rpc("tools/call", {
    name: "sentinel_build_tx_call",
    arguments: {
      funcName: "ApproveSpend",
      args: ["5"],
      network: "onyx-1",
      targetVersion: "v2",
    },
  });
  assert.equal(buildRes.result.isError, false);
  const built = JSON.parse(buildRes.result.content[0].text);
  assert.ok(built.gnokeyCommand.includes("sentinelrail_v2"));
  assert.equal(built.adenaPayload.messages[0].type, "/vm.m_call");
  assert.equal(built.adenaPayload.messages[0].value.func, "ApproveSpend");
  assert.ok(built.txlinkUrl.includes("ApproveSpend"));

  // 4. Live Onyx-1 queries via MCP tools (get_vault, list_proposals, dry_run_spend)
  const vaultRes = await rpc("tools/call", {
    name: "sentinel_get_vault",
    arguments: { vaultId: 2, network: "onyx-1" },
  });
  assert.equal(vaultRes.result.isError, false);
  const vaultData = JSON.parse(vaultRes.result.content[0].text);
  assert.equal(vaultData.vault.id, 2);
  assert.equal(vaultData.vault.dualKeyIsolated, true);
  assert.notEqual(vaultData.vault.owner, vaultData.vault.agent);

  const propsRes = await rpc("tools/call", {
    name: "sentinel_list_proposals",
    arguments: { vaultId: 2, limit: 10, network: "onyx-1" },
  });
  assert.equal(propsRes.result.isError, false);
  const propsData = JSON.parse(propsRes.result.content[0].text);
  assert.ok(propsData.proposals.length >= 3, `expected >= 3 live proposals on Vault #2, got ${propsData.proposals.length}`);
  assert.ok(propsData.proposals.some((p) => p.status === "APPROVED"));
  assert.ok(propsData.proposals.some((p) => p.status === "PENDING_APPROVAL"));

  // 5. Dry-run allowlisted vs unlisted attacker via live Onyx-1 vm/qeval
  const dryOkRes = await rpc("tools/call", {
    name: "sentinel_dry_run_spend",
    arguments: {
      vaultId: 2,
      recipient: "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5",
      amountUgnot: 200000,
      network: "onyx-1",
    },
  });
  const dryOk = JSON.parse(dryOkRes.result.content[0].text);
  assert.equal(dryOk.decision, "ALLOW_INSTANT");

  const dryAtkRes = await rpc("tools/call", {
    name: "sentinel_dry_run_spend",
    arguments: {
      vaultId: 2,
      recipient: "g1f4v282mwyhu29afke4vq5r2xzcm6z3ftnugcnv",
      amountUgnot: 150000,
      network: "onyx-1",
    },
  });
  const dryAtk = JSON.parse(dryAtkRes.result.content[0].text);
  assert.equal(dryAtk.decision, "REJECT_ALLOWLIST");

  console.log(
    `MCP_PASS: initialize + 4 tools verified live on onyx-1 block #${vaultData.blockHeight} | Dual-Key Vault #2 (${vaultData.vault.balanceGnot} GNOT) | ${propsData.proposals.length} proposals | DryRun ALLOW_INSTANT & REJECT_ALLOWLIST confirmed`,
  );
} finally {
  rl.close();
  child.kill();
}
