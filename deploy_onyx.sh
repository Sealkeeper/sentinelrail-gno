#!/usr/bin/env bash
set -euo pipefail

# Turnkey Onyx-1 deployment + live demo vault seeding script for SentinelRail
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
GNOKEY="${GNOKEY:-$ROOT_DIR/../bin/gnokey_linux_amd64}"
KEY_HOME="${KEY_HOME:-$ROOT_DIR/../keys}"
KEY_NAME="${KEY_NAME:-sealkeeper_onyx}"
KEY_PASS="${KEY_PASS:-SealkeeperOnyx2026!}"
REMOTE="${REMOTE:-https://rpc.latest.testnets.gno.land:443}"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
ADDR="g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0"
PKG_PATH="gno.land/p/$ADDR/sentinelrail"
REALM_PATH="gno.land/r/$ADDR/sentinelrail"

echo "=== 1. Checking Onyx-1 balance for $ADDR ==="
"$GNOKEY" query -remote "$REMOTE" "bank/balances/$ADDR"

echo "=== 2. Deploying pure package $PKG_PATH ==="
printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx addpkg \
  -pkgpath "$PKG_PATH" \
  -pkgdir "$ROOT_DIR/examples/$PKG_PATH" \
  -deposit "100000000ugnot" \
  -max-deposit "100000000ugnot" \
  -gas-fee "1000000ugnot" \
  -gas-wanted "10000000" \
  -chainid "$CHAIN_ID" \
  -remote "$REMOTE" \
  -home "$KEY_HOME" \
  -insecure-password-stdin \
  -broadcast "$KEY_NAME"

echo "=== 3. Deploying stateful realm $REALM_PATH ==="
printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx addpkg \
  -pkgpath "$REALM_PATH" \
  -pkgdir "$ROOT_DIR/examples/$REALM_PATH" \
  -deposit "100000000ugnot" \
  -max-deposit "100000000ugnot" \
  -gas-fee "1000000ugnot" \
  -gas-wanted "12000000" \
  -chainid "$CHAIN_ID" \
  -remote "$REMOTE" \
  -home "$KEY_HOME" \
  -insecure-password-stdin \
  -broadcast "$KEY_NAME"

echo "=== 4. Seeding live demo Vault #1 with 2 GNOT escrow ==="
printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
  -pkgpath "$REALM_PATH" \
  -func "CreateVault" \
  -args "Autonomous Ops Agent #1" \
  -args "$ADDR" \
  -args "1000000" \
  -args "2000000" \
  -args "50" \
  -args "300000" \
  -args "2" \
  -args "true" \
  -send "2000000ugnot" \
  -gas-fee "1000000ugnot" \
  -gas-wanted "8000000" \
  -chainid "$CHAIN_ID" \
  -remote "$REMOTE" \
  -home "$KEY_HOME" \
  -insecure-password-stdin \
  -broadcast "$KEY_NAME"

echo "=== 5. Allowlisting demo vendors & executing live instant + escalated demo spends ==="
VENDOR_A="g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5"
VENDOR_B="g1us8428u2a5satrlxzagqqa5m6vmuze025anjlj"

for V in "$VENDOR_A" "$VENDOR_B"; do
  printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
    -pkgpath "$REALM_PATH" -func "SetAllowlist" \
    -args "1" -args "$V" -args "true" \
    -gas-fee "1000000ugnot" -gas-wanted "5000000" \
    -chainid "$CHAIN_ID" -remote "$REMOTE" -home "$KEY_HOME" \
    -insecure-password-stdin -broadcast "$KEY_NAME"
done

printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
  -pkgpath "$REALM_PATH" -func "RequestSpend" \
  -args "1" -args "$VENDOR_A" -args "200000" -args "Live Onyx API indexing micro-bounty" \
  -gas-fee "1000000ugnot" -gas-wanted "8000000" \
  -chainid "$CHAIN_ID" -remote "$REMOTE" -home "$KEY_HOME" \
  -insecure-password-stdin -broadcast "$KEY_NAME"

sleep 8

printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
  -pkgpath "$REALM_PATH" -func "RequestSplitSpend" \
  -args "1" -args "$VENDOR_A,$VENDOR_B" -args "7000,3000" -args "600000" -args "Escalated 70/30 contributor split awaiting owner co-sign" \
  -gas-fee "1000000ugnot" -gas-wanted "8000000" \
  -chainid "$CHAIN_ID" -remote "$REMOTE" -home "$KEY_HOME" \
  -insecure-password-stdin -broadcast "$KEY_NAME"

echo "=== DONE! Live gnoweb URL: https://onyx.testnets.gno.land/r/$ADDR/sentinelrail ==="
