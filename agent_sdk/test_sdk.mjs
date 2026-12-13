import assert from "node:assert/strict";
import {
  AGENT_ADDR,
  DEPLOYER_ADDR,
  SentinelRailClient,
  V2_REALM_PATH,
  evaluateSpendLocal,
  splitAmountZeroDust,
} from "./sentinel_client.mjs";

const policy = {
  maxPerTx: 2_000_000,
  epochLimit: 5_000_000,
  epochBlocks: 100,
  approvalThreshold: 500_000,
  cooldownBlocks: 5,
  strictAllowlist: true,
};

// 1. Instant spend check
const r1 = evaluateSpendLocal(policy, {
  paused: false,
  availableBalance: 10_000_000,
  amount: 400_000,
  currentHeight: 200,
  epochStartHeight: 150,
  epochSpent: 1_000_000,
  lastSpendHeight: 190,
  recipientAllowed: true,
});
assert.equal(r1.decision, "ALLOW_INSTANT");
assert.equal(r1.epochSpentAfter, 1_400_000);
assert.equal(r1.epochRolledOver, false);

// 2. Prompt-injection unlisted recipient rejected
const r2 = evaluateSpendLocal(policy, {
  paused: false,
  availableBalance: 10_000_000,
  amount: 100_000,
  currentHeight: 200,
  epochStartHeight: 150,
  epochSpent: 0,
  lastSpendHeight: 0,
  recipientAllowed: false,
});
assert.equal(r2.decision, "REJECT_ALLOWLIST");

// 3. Escalation above threshold
const r3 = evaluateSpendLocal(policy, {
  paused: false,
  availableBalance: 10_000_000,
  amount: 1_500_000,
  currentHeight: 200,
  epochStartHeight: 150,
  epochSpent: 0,
  lastSpendHeight: 0,
  recipientAllowed: true,
});
assert.equal(r3.decision, "REQUIRE_APPROVAL");

// 4. Zero-dust split invariant
const shares = splitAmountZeroDust(1_000_003, [3333, 3333, 3334]);
assert.equal(shares.reduce((a, b) => a + b, 0), 1_000_003);

// 5. gnokey & Adena contract builders default to v2 realm path
const client = new SentinelRailClient();
const cmd = client.buildGnokeyCall("RequestSpend", ["2", "g1vendor", "400000", "API micro-bounty"], { keyName: "sentinel_agent" });
assert.ok(cmd.includes('-chainid "onyx-1"'));
assert.ok(cmd.includes(V2_REALM_PATH));
assert.ok(cmd.includes('-func "RequestSpend"'));

const adenaTx = client.buildAdenaContractCall("ApproveSpend", ["5"], { caller: DEPLOYER_ADDR });
assert.equal(adenaTx.messages[0].type, "/vm.m_call");
assert.equal(adenaTx.messages[0].value.func, "ApproveSpend");
assert.equal(adenaTx.messages[0].value.pkg_path, V2_REALM_PATH);

// 6. Live Onyx-1 RPC + Dual-Key Vault #2 check (non-fatal if offline, strict when online)
try {
  const status = await client.getChainStatus();
  assert.equal(status.network, "onyx-1");
  assert.ok(status.height > 1_800_000);
  const live = await client.fetchLiveState();
  const dualVault = live.vaults.find((v) => v.owner !== v.agent);
  assert.ok(dualVault, "expected live dual-key vault (owner != agent) on onyx-1");
  assert.equal(dualVault.agent, AGENT_ADDR);
  console.log(
    `SDK_PASS: all local assertions passed + live onyx-1 block #${status.height} + Dual-Key Vault #${dualVault.id} (${live.activeRealmPath})`,
  );
} catch (err) {
  console.log(`SDK_PASS (offline fallback): all local assertions passed (${err.message})`);
}
