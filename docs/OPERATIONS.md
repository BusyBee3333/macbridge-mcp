# MacBridge MCP operations

## Architecture and trust

The owner-operated Swift application `MCP Engage Remote.app` owns the native GUI APIs and supervises Node execution children. The application is compiled from this repository and signed with a persistent local Keychain identity. Its designated requirement pins the bundle identifier and signing certificate. This is a local signature, not Apple Developer ID notarization. Never reset TCC or alter its databases to fix permissions.

The only launchd job is the per-user Aqua LaunchAgent `us.mcpengage.remote.native`. It launches the signed application after graphical login. The application starts an authenticated HTTP MCP service on **127.0.0.1:48765** and, when configured and enabled, the official OpenAI tunnel client. It does not listen on a LAN or public interface. The tunnel connects outbound to OpenAI over HTTPS and forwards requests to the authenticated local service. A successful `/readyz` alone is insufficient: verify successful tunnel polls and actual ChatGPT calls.

An optional local stdio entry point is `node server.mjs`. Direct tools do not invoke Codex or Desktop Commander. Optional `codex_*` tools use the official native App Server protocol. No Codex account or API model is needed for filesystem, process, browser, or native desktop execution.

## Install on another Apple Silicon Mac

Prerequisites: macOS 14+, Xcode Command Line Tools, Homebrew, Node 24+ at `/opt/homebrew/bin/node`, and an unlocked GUI login for desktop operations. Intel installation requires adapting the Node/Homebrew paths. Chromium-based browser automation uses an installed Brave or Chrome executable and a separate agent-owned profile.

```sh
git clone https://github.com/BusyBee3333/macbridge-mcp.git
cd macbridge-mcp
./scripts/install.sh
```

The installer preserves existing `config.json` and user data. It installs pinned dependencies without lifecycle scripts, repairs the executable bit on node-pty's prebuilt helper, builds/signs the native application, and installs the LaunchAgent. First signing can require approval to use the local signing key. An existing Developer ID or other suitable identity can be supplied through `ENGAGE_SIGN_IDENTITY`. Keep this identity stable across updates.

When installing a release built on another owner-controlled Mac, copy the signed app bundle without changing it. Keep the private signing key in its original Keychain. New installations default to a hostname-derived device ID. Supply `ENGAGE_DEVICE_ID=studio-mac ENGAGE_DEVICE_NAME=Studio ./scripts/install.sh` to choose one explicitly, or edit existing config.json; existing configurations are preserved. Do not register two devices with the same ID.

For storage-constrained Macs, keep source, dependencies, npm cache, temporary build files, browser profile and workspace on an external APFS volume. Leave enough internal space for macOS and login services. A missing external volume makes that device unavailable; it must not silently fall back to another root.

## Local configuration

Private state is stored under `~/Library/Application Support/MCP Engage Remote/` (700 directory, private credential/config files). Never commit this directory.

- `config.json`: `env` object. Existing operator environment overrides file values.
- `runtime.json`: absolute repository and Node executable paths used by the signed supervisor.
- `credentials.json`: SHA-256 token hashes, IDs, scopes and revocation flags; no bearer tokens.
- `devices.json`: operator-enrolled SSH routes, scopes and revocation flags.
- `tunnel.json`: tunnel ID, organization/workspace associations, `enabled` flag and optional `localCredential` ID (default owner); no secret.
- `tunnel.yaml`: official tunnel-client configuration using environment references for secrets.
- `DISCONNECTED`: emergency-stop latch. Only the local operator should remove it.
- `audit.jsonl`: tool name, device, principal, timestamp, result status and duration; never arguments or results. Rotates to one bounded previous file.
- `trash/`: restorable deleted or overwritten files; private user data, not audit output.

Capabilities are disabled unless opted in: `MCP_WRITE`, `MCP_SHELL`, `MCP_GUI`, `MCP_CLIPBOARD`, `MCP_BROWSER`, `MCP_BROWSER_JS`, `MCP_CODEX`. The supplied installed configuration enables direct files/shell/GUI/browser, keeps browser JavaScript and Codex separately disabled, and uses a dedicated workspace. Set `MCP_WORKSPACE` to another explicitly authorized real directory when needed.

Scopes are a policy boundary for credentials and device routes, **not an operating-system sandbox**. Shell, AppleScript, browser actions and desktop input can exercise the logged-in user's authority. A shell-authorized caller can modify same-user files and policy; do not give shell scope to untrusted people. The native IPC socket checks the Unix peer UID and has mode 600. The same macOS user is trusted. Neither root nor other processes running as that user are isolated from each other.

HTTP credentials: `node scripts/credentials.mjs create NAME files.read files.write shell gui clipboard browser`. Secrets go directly into Keychain through a signed helper. Revoke with `node scripts/credentials.mjs revoke NAME`; every HTTP request rechecks the current credential record. The server rejects browser Origins, unexpected Host headers, unauthenticated requests, mismatched session owners, oversized bodies, and excessive concurrency. Local bearer tokens are appropriate only on loopback; never expose this HTTP port directly.

## macOS permissions

Use the Engage menu's **Request permissions** item. Approve **MCP Engage Remote**, not Homebrew Node:

1. Privacy & Security → Accessibility: native input and AX inspection/actions.
2. Privacy & Security → Screen & System Audio Recording: desktop/window/region captures. Audio is not collected by this agent.
3. Automation: macOS asks per target when an AppleScript command first reaches that app. For a harmless test, call `macos_applescript` with `tell application "Finder" to get name`.
4. Full Disk Access: only if your selected work needs protected Mail/Safari/other files. Add the signed app manually; FDA has no general programmatic consent dialog. This grant is unnecessary for the default workspace. The installed supervisor makes the app responsible for its Node children; verify the actual protected operation after any FDA grant. Stdio processes launched by another host app inherit that host's permission context instead.
5. Input Monitoring is not required: the implementation posts synthetic events and does not tap or record global keyboard events.

If permission changes require relaunch, use `node scripts/install.mjs`. Rebuild with the same signing identity. An ad-hoc signature is development-only and can invalidate permission continuity when the binary changes.

## Headless operation

A running SSH service does not imply an unlocked Aqua session. Native diagnostics report login state and active display bounds. Screen capture needs a logged-in graphical session and a usable display; FileVault login and the macOS lock screen are not bypassed.

For a permanently headless Mac mini, an HDMI/DisplayPort EDID adapter is a simple hardware option. macOS Screen Sharing can provide a virtual display on supported combinations. The optional `computer_virtual_display` adapter supports the owner-installed BetterDisplay CLI for creating/connecting/disconnecting a specifically named virtual screen. BetterDisplay is not bundled, installed automatically, or included in the agent's dependency-telemetry assurances; review its license and privacy settings first. Its adapter is unverified until the external application is installed and display read-back succeeds. Regular capture, mode selection and OCR work against any active display returned by macOS.

## Secure OpenAI connection

1. In the intended account's Platform organization, create a tunnel and associate the intended ChatGPT workspace. Verify the account email and plan first; browser profiles can be logged into different accounts.
2. Install the official client with `HOMEBREW_NO_ANALYTICS=1 brew install openai/tools/tunnel-client`. Prepare the local profile using `node scripts/configure-tunnel.mjs TUNNEL_ID ORGANIZATION_ID WORKSPACE_UUID`; these identifiers are not secrets. This also creates a dedicated local bearer credential in Keychain. Create a dedicated runtime key with **Tunnels Read + Use**, no model, file or billing permissions. Never use an admin key for the running client.
3. Save it with `scripts/Configure-Remote.command`. The hidden prompt passes the secret directly to Keychain. Do not paste it into ChatGPT or put it in shell arguments/config files.
4. The profile must include the tunnel's `control_plane.organization_id`. `mismatched_organization` means the runtime key belongs to a different organization. A valid generic API key does not prove tunnel access.
5. Keep the native app/tunnel healthy. In ChatGPT Plugins → Add → Add custom MCP server, choose Tunnel and enter the tunnel ID. The app-layer authentication option can be No authentication when access is already restricted by OpenAI's authenticated tunnel and workspace associations; this is not an unauthenticated public endpoint. Internally the tunnel still uses a scoped bearer token to the local agent.
6. Install the private plugin and refresh its tools after a release. Execution and write tools carry `readOnlyHint: false`; do not relabel them to evade platform controls.
7. Verify in a normal Chat conversation at GPT-6.2 Instant, then separately from iPhone. Web creation support does not prove mobile invocation support. Never substitute a Work/Codex run or API call for the requested ordinary Chat acceptance test.

For device revocation, disable/revoke the tunnel in Platform and revoke the local bearer credential. To stop locally, choose **Emergency disconnect** in the Engage menu. It releases held keys, terminates supervised network services and their managed work, and latches `DISCONNECTED`. Reconnect only from the local menu. Removing/restarting a process alone is insufficient because launchd deliberately restarts the native supervisor.

## Multi-device enrollment

The router uses persistent MCP clients over SSH. OpenSSH must already have a verified host key and an authorized user key, preferably managed by macOS Keychain/SSH agent. It uses `StrictHostKeyChecking=yes`, noninteractive authentication, keepalives and timeouts; it does not accept unknown host keys or store passwords.

```sh
node scripts/enroll-device.mjs register studio-mac user@studio-mac.local "/Users/user/MacBridge MCP/device.mjs"
node scripts/enroll-device.mjs revoke studio-mac
```

Each route has explicit scopes. Registration/revocation are local operator actions; no remotely callable arbitrary-device registration tool exists. `device_list` returns registered devices and heartbeat observations. `device_select` verifies a target and returns the exact `device_id` to pass on subsequent calls. Selection is explicit per call so concurrent conversations cannot silently redirect one another. Binary file transfer uses these authenticated encrypted routes and respects each endpoint's own workspace. Chunked file tools support larger transfers with final length/SHA-256 checks.

## Recovery and removal

Run `node scripts/doctor.mjs`, `npm test`, `npm run test:browser`, and (with permissions) `npm run test:gui`. GUI tests only interact with a disposable test window and Calculator. They never save screenshots. Inspect service status with `launchctl print gui/$(id -u)/us.mcpengage.remote.native`.

To uninstall: `npm run uninstall:agent`. It latches disconnect, unloads Engage jobs and moves only the Engage app to Trash. It retains private state, workspace, credential records and Keychain items for recovery. Revoke the external tunnel and keys separately for permanent retirement. A source reinstall preserves your configuration and data. Desktop Commander is never removed by these scripts.

No automatic update, dependency fetch, public relay, analytics SDK, or crash uploader is part of agent runtime. npm/Homebrew contacts during installation are separate from runtime. macOS, browsers, SSH, OpenAI products and websites have their own networking and logging behavior. Optional Codex retains its own provider settings. See SECURITY.md for audit scope and limits.
