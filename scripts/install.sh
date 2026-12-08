#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export HOMEBREW_NO_ANALYTICS=1
export HOMEBREW_NO_AUTO_UPDATE=1
command -v /opt/homebrew/bin/node >/dev/null
command -v /opt/homebrew/bin/rg >/dev/null || /opt/homebrew/bin/brew install ripgrep
npm ci --ignore-scripts --no-fund --no-audit
node scripts/prepare-dependencies.mjs
npm run build:studio
if [ -z "${ENGAGE_SIGN_IDENTITY:-}" ]; then
 scripts/create-signing-identity.sh
 export ENGAGE_SIGN_IDENTITY='MCP Engage Remote Local Signing'
fi
scripts/build-native.sh
node scripts/install.mjs
printf '\nUse the Engage menu to request macOS permissions.\n'
