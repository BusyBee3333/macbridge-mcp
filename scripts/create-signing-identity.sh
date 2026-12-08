#!/bin/bash
# Creates a local signing identity, never changes system-wide trust settings.
set -euo pipefail
umask 077
NAME='MCP Engage Remote Local Signing'
if security find-certificate -c "$NAME" >/dev/null 2>&1; then echo 'Signing certificate already exists'; exit 0; fi
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
OPENSSL=/opt/homebrew/opt/openssl@3/bin/openssl
"$OPENSSL" req -x509 -newkey rsa:3072 -nodes -keyout "$D/key.pem" -out "$D/cert.pem" -days 3650 -subj "/CN=$NAME" -addext 'basicConstraints=critical,CA:FALSE' -addext 'keyUsage=critical,digitalSignature' -addext 'extendedKeyUsage=critical,codeSigning' 2>/dev/null
security import "$D/key.pem" -k "$HOME/Library/Keychains/login.keychain-db" -T /usr/bin/codesign
security import "$D/cert.pem" -k "$HOME/Library/Keychains/login.keychain-db"
printf 'Imported local identity. No Apple Developer ID or notarization is implied.\n'
