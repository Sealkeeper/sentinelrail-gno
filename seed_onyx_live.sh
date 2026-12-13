#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
GNOKEY="$ROOT_DIR/../bin/gnokey_linux_amd64"
KEY_HOME="$ROOT_DIR/../keys"
KEY_NAME="sealkeeper_onyx"
KEY_PASS="${KEY_PASS:?Export KEY_PASS in your shell environment}"
REMOTE="${REMOTE:-https://gnoland-testnet-rpc.itrocket.net:443}"
CHAIN_ID="onyx-1"
ADDR="g18j8jdtxchxy6jzxpar9me0gepz5fv7mzj8j0h0"
REALM_PATH="gno.land/r/$ADDR/sentinelrail"
VENDOR_A="g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5"
VENDOR_B="g1us8428u2a5satrlxzagqqa5m6vmuze025anjlj"

echo "=== 1. Creating Live Demo Vault #1 (2 GNOT escrow) ==="
printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
  -pkgpath "$REALM_PATH" \
  -func "CreateVault" \
  -args "Autonomous Ops Agent #1" \
  -args "$ADDR" \
  -args "1000000" \
  -args "2000000" \
  -args "50" \
  -args "300000" \
  -args "1" \
  -args "true" \
  -send "2000000ugnot" \
  -max-deposit "10000000ugnot" \
  -gas-fee "2000000ugnot" \
  -gas-wanted "20000000" \
  -chainid "$CHAIN_ID" \
  -remote "$REMOTE" \
  -home "$KEY_HOME" \
  -insecure-password-stdin \
  -broadcast "$KEY_NAME"

echo "=== 2. Allowlisting Vendor A & Vendor B ==="
for V in "$VENDOR_A" "$VENDOR_B"; do
  printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
    -pkgpath "$REALM_PATH" -func "SetAllowlist" \
    -args "1" -args "$V" -args "true" \
    -max-deposit "5000000ugnot" \
    -gas-fee "1000000ugnot" -gas-wanted "15000000" \
    -chainid "$CHAIN_ID" -remote "$REMOTE" -home "$KEY_HOME" \
    -insecure-password-stdin -broadcast "$KEY_NAME"
done

echo "=== 3. Live Instant Micro-Spend (0.20 GNOT -> Vendor A) ==="
printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
  -pkgpath "$REALM_PATH" -func "RequestSpend" \
  -args "1" -args "$VENDOR_A" -args "200000" -args "Live Onyx API indexing micro-bounty" \
  -max-deposit "5000000ugnot" \
  -gas-fee "2000000ugnot" -gas-wanted "20000000" \
  -chainid "$CHAIN_ID" -remote "$REMOTE" -home "$KEY_HOME" \
  -insecure-password-stdin -broadcast "$KEY_NAME"

sleep 6

echo "=== 4. Live Escalated 70/30 Split (0.60 GNOT -> Owner Co-Sign Queue) ==="
printf '%s\n' "$KEY_PASS" | "$GNOKEY" maketx call \
  -pkgpath "$REALM_PATH" -func "RequestSplitSpend" \
  -args "1" -args "$VENDOR_A,$VENDOR_B" -args "7000,3000" -args "600000" -args "Escalated 70/30 contributor split awaiting owner co-sign" \
  -max-deposit "5000000ugnot" \
  -gas-fee "2000000ugnot" -gas-wanted "20000000" \
  -chainid "$CHAIN_ID" -remote "$REMOTE" -home "$KEY_HOME" \
  -insecure-password-stdin -broadcast "$KEY_NAME"

echo "=== 5. Verify live vm/qrender api/state ==="
"$GNOKEY" query -remote "$REMOTE" vm/qrender -data "$REALM_PATH:api/state"
