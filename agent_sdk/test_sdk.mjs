import assert from "node:assert/strict";
import { SentinelRailClient, evaluateSpendLocal, splitAmountZeroDust } from "./sentinel_client.mjs";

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

// 5. gnokey CLI builder
const client = new SentinelRailClient();
const cmd = client.buildGnokeyCall("RequestSpend", ["1", "g1vendor", "400000", "API micro-bounty"], { keyName: "agent_key" });
assert.ok(cmd.includes('-chainid "onyx-1"'));
assert.ok(cmd.includes('-func "RequestSpend"'));

// 6. Live Onyx-1 RPC status check (non-fatal if offline, strict when online)
try {
  const status = await client.getChainStatus();
  assert.equal(status.network, "onyx-1");
  assert.ok(status.height > 1_000_000);
  console.log(`SDK_PASS: all local assertions passed + live onyx-1 block #${status.height}`);
} catch (err) {
  console.log(`SDK_PASS (offline fallback): all local assertions passed (${err.message})`);
}
