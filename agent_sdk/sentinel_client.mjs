/**
 * SentinelRail v2 AI Agent SDK (Zero-Dependency Node.js 22+)
 * Queries live Gno.land Onyx-1 & Mainnet (gnoland-1) state via Tendermint/TM2
 * ABCI JSON-RPC (`vm/qrender` and `vm/qeval`) with multi-validator failover
 * and automatic v2 -> live GPAS-approved fallback.
 */

export const DEPLOYER_ADDR = "g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0";
export const AGENT_ADDR = "g1ygv8mjjnsgnu6fkw5a2umrqytcvtu3jjudva7w";

export const ONYX_FALLBACK_RPCS = [
  "https://gnoland-testnet-rpc.itrocket.net",
  "https://gno.rpc.testnet.cumulo.me",
  "https://gno-onyx-rpc.bonynode.online",
];

export const MAINNET_RPCS = [
  "https://rpc.gno.land",
];

export const DEFAULT_RPC = ONYX_FALLBACK_RPCS[0];
export const DEFAULT_CHAIN_ID = "onyx-1";

export const V2_PKG_PATH = `gno.land/p/${DEPLOYER_ADDR}/sentinelrail_v2`;
export const V2_REALM_PATH = `gno.land/r/${DEPLOYER_ADDR}/sentinelrail_v2`;
export const LIVE_PKG_PATH = `gno.land/p/${DEPLOYER_ADDR}/sentinelrail`;
export const LIVE_REALM_PATH = `gno.land/r/${DEPLOYER_ADDR}/sentinelrail`;

export const PKG_PATH = V2_PKG_PATH;
export const REALM_PATH = V2_REALM_PATH;
export const GNOWEB_V2_URL = `https://onyx.testnets.gno.land/r/${DEPLOYER_ADDR}/sentinelrail_v2`;
export const GNOWEB_LIVE_URL = `https://onyx.testnets.gno.land/r/${DEPLOYER_ADDR}/sentinelrail`;
export const GNOWEB_URL = GNOWEB_LIVE_URL;

function toBase64(str) {
  return Buffer.from(str, "utf8").toString("base64");
}

function decodeBase64(b64) {
  if (!b64) return "";
  return Buffer.from(b64, "base64").toString("utf8");
}

export class SentinelRailClient {
  constructor({
    rpcUrl,
    rpcUrls,
    realmPath = V2_REALM_PATH,
    fallbackRealmPath = LIVE_REALM_PATH,
    chainId = DEFAULT_CHAIN_ID,
  } = {}) {
    const defaultList = chainId === "gnoland-1" ? MAINNET_RPCS : ONYX_FALLBACK_RPCS;
    const list = rpcUrls?.length ? rpcUrls : rpcUrl ? [rpcUrl] : defaultList;
    this.rpcUrls = list.map((u) => u.replace(/\/$/, ""));
    this.rpcUrl = this.rpcUrls[0];
    this.realmPath = realmPath;
    this.fallbackRealmPath = fallbackRealmPath;
    this.activeRealmPath = realmPath;
    this.chainId = chainId;
  }

  async _rpc(method, params = {}) {
    let lastErr = new Error("No Gno.land RPC endpoints configured");
    for (const endpoint of this.rpcUrls) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) throw new Error(`Gno RPC HTTP ${res.status} (${endpoint})`);
        const json = await res.json();
        if (json.error) throw new Error(`Gno RPC Error: ${json.error.message || JSON.stringify(json.error)}`);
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
      rpcEndpoint: this.rpcUrl,
    };
  }

  async _queryRenderPath(realmPath, subPath = "") {
    const data = `${realmPath}:${subPath}`;
    const r = await this._rpc("abci_query", { path: "vm/qrender", data: toBase64(data) });
    const resp = r?.response?.ResponseBase || r?.response || {};
    if (resp.Error) throw new Error(`vm/qrender error (${realmPath}): ${resp.Log || JSON.stringify(resp.Error)}`);
    return decodeBase64(resp.Data);
  }

  async queryRender(subPath = "") {
    try {
      const out = await this._queryRenderPath(this.realmPath, subPath);
      this.activeRealmPath = this.realmPath;
      return out;
    } catch (primaryErr) {
      if (this.fallbackRealmPath && this.fallbackRealmPath !== this.realmPath) {
        const out = await this._queryRenderPath(this.fallbackRealmPath, subPath);
        this.activeRealmPath = this.fallbackRealmPath;
        return out;
      }
      throw primaryErr;
    }
  }

  async fetchLiveState() {
    let parsed = null;
    let v2LiveOnOnyx = false;
    try {
      const rawPrimary = await this._queryRenderPath(this.realmPath, "api/state");
      parsed = JSON.parse(rawPrimary);
      this.activeRealmPath = this.realmPath;
      if (this.chainId === "onyx-1" && this.realmPath === V2_REALM_PATH) {
        v2LiveOnOnyx = true;
      }
      // If v2 realm is live on Onyx-1 but has 0 vaults seeded yet, fall back to the active dual-key realm
      if (
        (!Array.isArray(parsed?.vaults) || parsed.vaults.length === 0) &&
        this.fallbackRealmPath &&
        this.fallbackRealmPath !== this.realmPath
      ) {
        const rawFallback = await this._queryRenderPath(this.fallbackRealmPath, "api/state");
        const fallbackParsed = JSON.parse(rawFallback);
        if (Array.isArray(fallbackParsed?.vaults) && fallbackParsed.vaults.length > 0) {
          parsed = fallbackParsed;
          this.activeRealmPath = this.fallbackRealmPath;
        }
      }
    } catch (primaryErr) {
      if (this.fallbackRealmPath && this.fallbackRealmPath !== this.realmPath) {
        const rawFallback = await this._queryRenderPath(this.fallbackRealmPath, "api/state");
        parsed = JSON.parse(rawFallback);
        this.activeRealmPath = this.fallbackRealmPath;
      } else {
        throw primaryErr;
      }
    }
    return {
      ...parsed,
      activeRealmPath: this.activeRealmPath,
      targetV2RealmPath: V2_REALM_PATH,
      v2LiveOnOnyx,
      v2PendingGpasOnOnyx: this.chainId === "onyx-1" && !v2LiveOnOnyx,
      rpcEndpoint: this.rpcUrl,
    };
  }

  async _dryRunOnRealm(realmPath, vaultId, recipient, amountUgnot) {
    const expr = `${realmPath}.DryRunSpend(${Number(vaultId)}, address("${recipient}"), ${Math.trunc(amountUgnot)})`;
    const r = await this._rpc("abci_query", { path: "vm/qeval", data: toBase64(expr) });
    const resp = r?.response?.ResponseBase || r?.response || {};
    if (resp.Error) throw new Error(`vm/qeval error (${realmPath}): ${resp.Log || JSON.stringify(resp.Error)}`);
    const raw = decodeBase64(resp.Data);
    const match = raw.match(/\("((?:\\.|[^"\\])*)"\s+string\)/);
    if (!match) return { raw };
    const unescaped = JSON.parse(`"${match[1]}"`);
    return JSON.parse(unescaped);
  }

  async dryRunSpend(vaultId, recipient, amountUgnot) {
    try {
      const res = await this._dryRunOnRealm(this.realmPath, vaultId, recipient, amountUgnot);
      if (res?.error === "vault_not_found" && this.fallbackRealmPath && this.fallbackRealmPath !== this.realmPath) {
        const fb = await this._dryRunOnRealm(this.fallbackRealmPath, vaultId, recipient, amountUgnot);
        this.activeRealmPath = this.fallbackRealmPath;
        return { ...fb, realmPath: this.fallbackRealmPath, rpcEndpoint: this.rpcUrl };
      }
      this.activeRealmPath = this.realmPath;
      return { ...res, realmPath: this.realmPath, rpcEndpoint: this.rpcUrl };
    } catch (primaryErr) {
      if (this.fallbackRealmPath && this.fallbackRealmPath !== this.realmPath) {
        const res = await this._dryRunOnRealm(this.fallbackRealmPath, vaultId, recipient, amountUgnot);
        this.activeRealmPath = this.fallbackRealmPath;
        return { ...res, realmPath: this.fallbackRealmPath, rpcEndpoint: this.rpcUrl };
      }
      throw primaryErr;
    }
  }

  buildGnokeyCall(funcName, args = [], { sendUgnot = 0, keyName = "sentinel_agent", realmPath } = {}) {
    const target = realmPath || this.realmPath;
    const parts = [
      "gnokey maketx call",
      `-pkgpath "${target}"`,
      `-func "${funcName}"`,
      ...args.map((a) => `-args "${String(a).replace(/"/g, '\\"')}"`),
      `-gas-fee "500000ugnot"`,
      `-gas-wanted "20000000"`,
      `-chainid "${this.chainId}"`,
      `-remote "${this.rpcUrl}:443"`,
    ];
    if (sendUgnot > 0) parts.push(`-send "${Math.trunc(sendUgnot)}ugnot"`);
    parts.push("-broadcast", keyName);
    return parts.join(" ");
  }

  buildAdenaContractCall(funcName, args = [], { sendUgnot = 0, caller = DEPLOYER_ADDR, realmPath, memo = "" } = {}) {
    const target = realmPath || this.realmPath;
    return {
      messages: [
        {
          type: "/vm.m_call",
          value: {
            caller,
            send: sendUgnot > 0 ? `${Math.trunc(sendUgnot)}ugnot` : "",
            pkg_path: target,
            func: funcName,
            args: args.map((a) => String(a)),
          },
        },
      ],
      gasFee: 500000,
      gasWanted: 20000000,
      memo: memo || `SentinelRail ${funcName}`,
    };
  }
}

/**
 * Pure deterministic local mirror of SentinelRail v2's Gno policy engine (`p/.../sentinelrail_v2`)
 * for instant offline pre-flight simulation and zero-dust split verification.
 */
export function evaluateSpendLocal(policy, input) {
  let epochStart = input.epochStartHeight;
  let epochSpent = input.epochSpent;
  let epochRolledOver = false;
  if (epochStart <= 0 || (policy.epochBlocks > 0 && input.currentHeight >= epochStart + policy.epochBlocks)) {
    epochStart = input.currentHeight;
    epochSpent = 0;
    epochRolledOver = true;
  }
  const base = { epochRolledOver, nextEpochStart: epochStart, epochSpentAfter: epochSpent, utilizationBps: 0 };
  if (input.paused) return { ...base, decision: "REJECT_PAUSED", riskScore: 100, reason: "vault circuit breaker is frozen by owner" };
  if (input.amount <= 0) return { ...base, decision: "REJECT_INVALID_AMOUNT", riskScore: 100, reason: "spend amount must be greater than zero" };
  if (input.amount > input.availableBalance) return { ...base, decision: "REJECT_INSUFFICIENT_BALANCE", riskScore: 95, reason: "amount exceeds unreserved vault balance" };
  if (policy.strictAllowlist && !input.recipientAllowed) return { ...base, decision: "REJECT_ALLOWLIST", riskScore: 95, reason: "recipient is not on the owner allowlist" };
  if (input.amount > policy.maxPerTx) return { ...base, decision: "REJECT_PER_TX_CAP", riskScore: 95, reason: "amount exceeds single-transaction cap" };
  if (policy.cooldownBlocks > 0 && input.lastSpendHeight > 0 && (input.currentHeight - input.lastSpendHeight) < policy.cooldownBlocks) {
    return { ...base, decision: "REJECT_COOLDOWN", riskScore: 85, reason: "spend cooldown window has not elapsed" };
  }
  if (epochSpent < 0 || epochSpent > policy.epochLimit || input.amount > policy.epochLimit - epochSpent) {
    return { ...base, decision: "REJECT_EPOCH_CAP", riskScore: 90, reason: "amount exceeds remaining rolling-epoch budget" };
  }

  const after = epochSpent + input.amount;
  const utilizationBps = Math.floor((after * 10000) / policy.epochLimit);
  let score = Math.min(35, Math.floor((input.amount * 35) / policy.maxPerTx)) +
    Math.min(35, Math.floor((after * 35) / policy.epochLimit));
  if (input.amount > policy.approvalThreshold) score += 15;
  if (!input.recipientAllowed) score += 15;
  score = Math.max(0, Math.min(100, score));

  if (input.amount > policy.approvalThreshold) {
    return {
      epochRolledOver,
      nextEpochStart: epochStart,
      epochSpentAfter: after,
      utilizationBps,
      riskScore: score,
      decision: "REQUIRE_APPROVAL",
      reason: "amount exceeds instant threshold; escalated to owner co-sign queue",
    };
  }
  return {
    epochRolledOver,
    nextEpochStart: epochStart,
    epochSpentAfter: after,
    utilizationBps,
    riskScore: score,
    decision: "ALLOW_INSTANT",
    reason: "cleared all guardrails for instant execution",
  };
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
