#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
APP="${ENGAGE_APP_PATH:-$HOME/Applications/MCP Engage Remote.app}"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
xcrun swiftc -target "$(uname -m)-apple-macos14.0" -parse-as-library -swift-version 5 -O native/Engage.swift -o "$APP/Contents/MacOS/Engage" -framework Cocoa -framework ApplicationServices -framework ScreenCaptureKit -framework Vision -framework CryptoKit
xcrun swiftc -target "$(uname -m)-apple-macos14.0" -O native/Keychain.swift -o "$APP/Contents/MacOS/EngageKeychain" -framework Security
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>us.mcpengage.remote</string><key>CFBundleName</key><string>MCP Engage Remote</string><key>CFBundleExecutable</key><string>Engage</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>2.0.0</string><key>CFBundleVersion</key><string>2</string><key>LSUIElement</key><true/><key>LSMinimumSystemVersion</key><string>14.0</string><key>NSAppleEventsUsageDescription</key><string>Operate applications you authorize through your private MCP Engage tools.</string><key>NSScreenCaptureUsageDescription</key><string>Capture the desktop only when you request computer-use tools.</string></dict></plist>
PLIST
if [ -n "${ENGAGE_SIGN_IDENTITY:-}" ]; then
 codesign --force --sign "$ENGAGE_SIGN_IDENTITY" --identifier us.mcpengage.remote.keychain "$APP/Contents/MacOS/EngageKeychain"
 codesign --force --sign "$ENGAGE_SIGN_IDENTITY" --identifier us.mcpengage.remote "$APP"
else
 codesign --force --sign - --identifier us.mcpengage.remote.keychain "$APP/Contents/MacOS/EngageKeychain"
 codesign --force --sign - --identifier us.mcpengage.remote "$APP"
 echo 'Ad-hoc development signature. Configure a stable signing identity before relying on permissions across updates.' >&2
fi
codesign --verify --strict "$APP"
echo "$APP"
