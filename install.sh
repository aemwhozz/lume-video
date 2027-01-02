#!/usr/bin/env sh
# One-line installer for Nooncut on macOS (Apple Silicon) and Linux x64.
# Downloads directly from GitHub Releases with SHA-256 verification (no npm account required).
#
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/aemwhozz/lume-video/main/install.sh | sh
#   curl -fsSL https://raw.githubusercontent.com/aemwhozz/lume-video/main/install.sh | sh -s -- --lite
set -eu
umask 077

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 22.19+ is required. Install it from https://nodejs.org/en/download" >&2
  exit 1
fi

NODE_OK=$(node -e "const [maj,min]=process.versions.node.split('.').map(n=>parseInt(n,10));process.stdout.write(maj>22||(maj===22&&min>=19)?'1':'0')")
if [ "$NODE_OK" != "1" ]; then
  echo "Error: Node.js 22.19+ is required (found $(node -v))." >&2
  exit 1
fi

for cmd in curl tar; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: $cmd is required." >&2
    exit 1
  fi
done

TMP_DIR=$(mktemp -d "${TMPDIR:-/tmp}/nooncut-install.XXXXXX")
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT
trap 'cleanup; exit 130' INT
trap 'cleanup; exit 143' TERM

META_JSON="$TMP_DIR/release.json"
curl --disable --fail --location --retry 2 --proto '=https' --proto-redir '=https' \
  -H "User-Agent: Nooncut-Installer" -sS \
  "https://api.github.com/repos/aemwhozz/lume-video/releases/latest" -o "$META_JSON"

ASSET_INFO=$(node -e "
const fs = require('node:fs');
const rel = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
const asset = (rel.assets || []).find(a => a.name === 'nooncut.tgz') || (rel.assets || []).find(a => a.name === 'lume-video.tgz');
if (!asset || !asset.browser_download_url || !/^sha256:[a-f0-9]{64}$/.test(asset.digest || '')) {
  process.exit(1);
}
process.stdout.write(asset.browser_download_url + '\n' + asset.digest.slice(7) + '\n' + (rel.tag_name || ''));
" "$META_JSON") || {
  echo "Error: Could not resolve nooncut.tgz with verified SHA-256 digest from GitHub Releases." >&2
  exit 1
}

TGZ_URL=$(printf '%s\n' "$ASSET_INFO" | sed -n '1p')
EXPECTED_SHA=$(printf '%s\n' "$ASSET_INFO" | sed -n '2p')
RELEASE_TAG=$(printf '%s\n' "$ASSET_INFO" | sed -n '3p')

echo "Downloading Nooncut ${RELEASE_TAG} from GitHub Releases..."
curl --disable --fail --location --retry 2 --proto '=https' --proto-redir '=https' \
  -H "User-Agent: Nooncut-Installer" -sS "$TGZ_URL" -o "$TMP_DIR/nooncut.tgz"

node -e "
const fs = require('node:fs');
const crypto = require('node:crypto');
const actual = crypto.createHash('sha256').update(fs.readFileSync(process.argv[1])).digest('hex');
if (actual !== process.argv[2]) {
  console.error('SHA-256 mismatch: expected ' + process.argv[2] + ', got ' + actual);
  process.exit(1);
}
" "$TMP_DIR/nooncut.tgz" "$EXPECTED_SHA"
echo "SHA-256 verified."

echo "Extracting package..."
if tar --help 2>/dev/null | grep -q -- '--no-same-owner'; then
  tar --no-same-owner -xzf "$TMP_DIR/nooncut.tgz" -C "$TMP_DIR"
else
  tar -xzf "$TMP_DIR/nooncut.tgz" -C "$TMP_DIR"
fi

if [ -f "$TMP_DIR/package/scripts/engine/install.mjs" ]; then
  INSTALL_JS="$TMP_DIR/package/scripts/engine/install.mjs"
elif [ -f "$TMP_DIR/nooncut/scripts/engine/install.mjs" ]; then
  INSTALL_JS="$TMP_DIR/nooncut/scripts/engine/install.mjs"
elif [ -f "$TMP_DIR/lume-video/scripts/engine/install.mjs" ]; then
  INSTALL_JS="$TMP_DIR/lume-video/scripts/engine/install.mjs"
else
  echo "Error: install.mjs not found in downloaded archive." >&2
  exit 1
fi

echo "Running Nooncut setup..."
node "$INSTALL_JS" "$@"

echo ""
echo "Nooncut installed successfully. Reopen your terminal and run: nooncut start --open"
