/**
 * SentinelRail AI Agent SDK (Zero-Dependency Node.js 22+)
 * Queries live Gno.land Onyx-1 testnet state via Tendermint/TM2 ABCI JSON-RPC
 * (`vm/qrender` and `vm/qeval`) so autonomous AI agents can pre-flight verify
 * on-chain spending guardrails before broadcasting transactions.
 */

export const ONYX_FALLBACK_RPCS = [
  "https://gnoland-testnet-rpc.itrocket.net",
  "https://gno.rpc.testnet.cumulo.me",
  "https://gno-onyx-rpc.bonynode.online",
  "https://rpc.onyx.testnets.gno.land",
];
export const DEFAULT_RPC = ONYX_FALLBACK_RPCS[0];
export const DEFAULT_CHAIN_ID = "onyx-1";
export const REALM_PATH = "gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail";
export const PKG_PATH = "gno.land/p/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail";
export const GNOWEB_URL = `https://onyx.testnets.gno.land/r/g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0/sentinelrail`;

function toBase64(str) {
  return Buffer.from(str, "utf8").toString("base64");
}

function decodeBase64(b64) {
  if (!b64) return "";
  return Buffer.from(b64, "base64").toString("utf8");
}

export class SentinelRailClient {
  constructor({ rpcUrl, rpcUrls, realmPath = REALM_PATH, chainId = DEFAULT_CHAIN_ID } = {}) {
    const list = rpcUrls?.length
      ? rpcUrls
      : rpcUrl
        ? [rpcUrl]
        : ONYX_FALLBACK_RPCS;
    this.rpcUrls = list.map((u) => u.replace(/\/$/, ""));
    this.rpcUrl = this.rpcUrls[0];
    this.realmPath = realmPath;
    this.chainId = chainId;
  }

  async _rpc(method, params = {}) {
    let lastErr = new Error("No Onyx RPC endpoints configured");
    for (const endpoint of this.rpcUrls) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) throw new Error(`Onyx RPC HTTP ${res.status} (${endpoint})`);
        const json = await res.json();
        if (json.error) throw new Error(`Onyx RPC Error: ${json.error.message || JSON.stringify(json.error)}`);
        this.rpcUrl = endpoint;
        return json.result;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr;
  }

  async getChainStatus() {
    const r = await this._rpc("status");
    return {
      network: r?.node_info?.network,
      height: Number(r?.sync_info?.latest_block_height || 0),
      time: r?.sync_info?.latest_block_time,
    };
  }

  async queryRender(subPath = "") {
    const data = subPath ? `${this.realmPath}:${subPath}` : this.realmPath;
    const r = await this._rpc("abci_query", { path: "vm/qrender", data: toBase64(data) });
    const resp = r?.response?.ResponseBase || r?.response || {};
    if (resp.Error) throw new Error(`vm/qrender error: ${resp.Log || JSON.stringify(resp.Error)}`);
    return decodeBase64(resp.Data);
  }

  async fetchLiveState() {
    const raw = await this.queryRender("api/state");
    return JSON.parse(raw);
  }

  async dryRunSpend(vaultId, recipient, amountUgnot) {
    const expr = `${this.realmPath}.DryRunSpend(${Number(vaultId)}, address("${recipient}"), ${Math.trunc(amountUgnot)})`;
    const r = await this._rpc("abci_query", { path: "vm/qeval", data: toBase64(expr) });
    const resp = r?.response?.ResponseBase || r?.response || {};
    if (resp.Error) throw new Error(`vm/qeval error: ${resp.Log || JSON.stringify(resp.Error)}`);
    const raw = decodeBase64(resp.Data);
    // qeval returns ("{...}" string) -> extract inner JSON string
    const match = raw.match(/\("((?:\\.|[^"\\])*)"\s+string\)/);
    if (!match) return { raw };
    const unescaped = JSON.parse(`"${match[1]}"`);
    return JSON.parse(unescaped);
  }

  buildGnokeyCall(funcName, args = [], { sendUgnot = 0, keyName = "my_key" } = {}) {
    const parts = [
      "gnokey maketx call",
      `-pkgpath "${this.realmPath}"`,
      `-func "${funcName}"`,
      ...args.map((a) => `-args "${String(a).replace(/"/g, '\\"')}"`),
      `-gas-fee "1000000ugnot"`,
      `-gas-wanted "10000000"`,
      `-chainid "${this.chainId}"`,
      `-remote "${this.rpcUrl}"`,
    ];
    if (sendUgnot > 0) parts.push(`-send "${Math.trunc(sendUgnot)}ugnot"`);
    parts.push("-broadcast", keyName);
    return parts.join(" ");
  }
}

/**
 * Pure deterministic local mirror of SentinelRail's Gno policy engine (p/sentinelrail)
 * for instant offline pre-flight simulation and zero-dust split verification.
 */
export function evaluateSpendLocal(policy, input) {
  let epochStart = input.epochStartHeight;
  let epochSpent = input.epochSpent;
  if (epochStart <= 0 || (policy.epochBlocks > 0 && input.currentHeight >= epochStart + policy.epochBlocks)) {
    epochStart = input.currentHeight;
    epochSpent = 0;
  }
  const base = { nextEpochStart: epochStart, epochSpentAfter: epochSpent, utilizationBps: 0 };
  if (input.paused) return { ...base, decision: "REJECT_PAUSED", riskScore: 100, reason: "vault circuit breaker is frozen by owner" };
  if (input.amount <= 0) return { ...base, decision: "REJECT_INVALID_AMOUNT", riskScore: 100, reason: "spend amount must be greater than zero" };
  if (input.amount > input.availableBalance) return { ...base, decision: "REJECT_INSUFFICIENT_BALANCE", riskScore: 95, reason: "amount exceeds unreserved vault balance" };
  if (policy.strictAllowlist && !input.recipientAllowed) return { ...base, decision: "REJECT_ALLOWLIST", riskScore: 95, reason: "recipient is not on the owner allowlist" };
  if (input.amount > policy.maxPerTx) return { ...base, decision: "REJECT_PER_TX_CAP", riskScore: 95, reason: "amount exceeds single-transaction cap" };
  if (policy.cooldownBlocks > 0 && input.lastSpendHeight > 0 && (input.currentHeight - input.lastSpendHeight) < policy.cooldownBlocks) {
    return { ...base, decision: "REJECT_COOLDOWN", riskScore: 85, reason: "spend cooldown window has not elapsed" };
  }
  if (epochSpent + input.amount > policy.epochLimit) return { ...base, decision: "REJECT_EPOCH_CAP", riskScore: 90, reason: "amount exceeds remaining rolling-epoch budget" };

  const after = epochSpent + input.amount;
  const utilizationBps = Math.floor((after * 10000) / policy.epochLimit);
  let score = Math.min(35, Math.floor((input.amount * 35) / policy.maxPerTx)) +
    Math.min(35, Math.floor((after * 35) / policy.epochLimit));
  if (input.amount > policy.approvalThreshold) score += 15;
  if (!input.recipientAllowed) score += 15;
  score = Math.max(0, Math.min(100, score));

  if (input.amount > policy.approvalThreshold) {
    return { nextEpochStart: epochStart, epochSpentAfter: after, utilizationBps, riskScore: score, decision: "REQUIRE_APPROVAL", reason: "amount exceeds instant threshold; escalated to owner co-sign queue" };
  }
  return { nextEpochStart: epochStart, epochSpentAfter: after, utilizationBps, riskScore: score, decision: "ALLOW_INSTANT", reason: "cleared all guardrails for instant execution" };
}

export function splitAmountZeroDust(total, bpsList) {
  if (total <= 0) throw new Error("total must be positive");
  const sum = bpsList.reduce((a, b) => a + b, 0);
  if (sum !== 10000 || bpsList.some((b) => b <= 0)) throw new Error("bps must be positive and sum to 10000");
  const shares = bpsList.map((b) => Math.floor((total * b) / 10000));
  const rem = total - shares.reduce((a, b) => a + b, 0);
  shares[0] += rem;
  return shares;
}
