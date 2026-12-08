#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
/usr/bin/python3 scripts/store-tunnel-key.py
/opt/homebrew/bin/node scripts/install.mjs
printf '\nKey saved and tunnel service restarted. You may close this window.\n'
