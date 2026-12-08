# MacBridge MCP — macOS computer use and remote control

[![CI](https://github.com/BusyBee3333/macbridge-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/BusyBee3333/macbridge-mcp/actions/workflows/ci.yml)
[![macOS 14+](https://img.shields.io/badge/macOS-14%2B-black)](docs/OPERATIONS.md)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

**Give your AI assistant tools to work on your Mac: files, terminal, browser and native desktop control.**

MacBridge MCP is a self-hosted **macOS MCP server** for computer use and remote Mac automation. It connects an MCP client to an owner-managed Mac, with 125 tools for filesystem access, persistent terminals, browser automation, screenshots, OCR, Accessibility and device routing over SSH. An optional OpenAI Secure MCP Tunnel adapter supports remote ChatGPT connections where available.

I built MacBridge to keep direct computer tools in one place, with explicit access scopes, recoverable file edits and a local emergency disconnect. Direct execution does not require a second AI agent. The optional Codex integration is disabled by default.

> **Early public release.** Apple Silicon is the supported installer target. Desktop control requires an unlocked graphical login and macOS permissions. The current automated tests cover core behavior; see [verification and limitations](docs/VERIFICATION.md) for the distinction between local tests and client acceptance.

## What you can do

| Area | Capabilities |
| --- | --- |
| Files | Read, search, write, edit, watch, transfer binary files, and restore overwritten or trashed files |
| Terminal | Run commands, manage processes, and keep interactive PTY sessions alive between calls |
| Browser | Use an isolated Brave/Chrome profile, fill forms, inspect page structure, capture screenshots, and test viewport sizes |
| Mac apps | Inspect Accessibility trees, interact with UI elements, type, click, launch apps and manage windows |
| Screen | Capture desktop/windows/regions, inspect displays, and run local OCR |
| Remote Macs | Select explicitly enrolled SSH devices and transfer files between their authorized workspaces |
| In-chat previews | Render self-contained HTML with MCP Apps; an optional Studio reviews saved application packages |
| Optional coding agent | Access Codex App Server tools when explicitly enabled |

Examples to try after setup:

- “List the files in my authorized workspace and summarize the README.”
- “Start my development server in a persistent terminal and show its output.”
- “Open my local preview in the isolated browser and check the mobile layout.”
- “Inspect Calculator’s Accessibility tree before interacting with it.”
- “List my enrolled Macs, verify the target, then read its workspace.”

See the [complete tool catalog](docs/TOOLS.md).

## Quick start on macOS

Prerequisites: **Apple Silicon, macOS 14+, Xcode Command Line Tools, Homebrew, and Node 24+** at `/opt/homebrew/bin/node`. Install Brave or Chrome for browser tools. Review the [security model](docs/SECURITY.md) before granting execution access.

```sh
git clone https://github.com/BusyBee3333/macbridge-mcp.git
cd macbridge-mcp
./scripts/install.sh
```

The installer installs locked dependencies without lifecycle scripts, prepares the PTY helper, builds the chat UI, compiles/signs the native app and registers a per-user LaunchAgent. The first run can ask to use a local signing identity. This is a local signature, not Apple notarization.

Open the **Engage** menu and choose **Request permissions**. Grant Accessibility and Screen Recording to **MCP Engage Remote.app** for the features you need. These existing app, Keychain and service names are retained for permission continuity; MacBridge MCP is the public project name.

```sh
node scripts/doctor.mjs
npm test
npm run test:direct
```

The default installed workspace is `~/MCP Engage Workspace`. Configuration and credentials stay outside the checkout. [Full installation and permissions guide →](docs/OPERATIONS.md)

## Connect Claude, Codex or another local MCP client

The stdio server speaks standard MCP. Add a server entry using absolute paths; this JSON follows the `mcpServers` format used by clients such as Claude Desktop:

```json
{
  "mcpServers": {
    "macbridge": {
      "command": "/opt/homebrew/bin/node",
      "args": ["/absolute/path/to/macbridge-mcp/server.mjs"],
      "env": {
        "MCP_WORKSPACE": "/absolute/path/to/authorized-workspace",
        "MCP_WRITE": "0",
        "MCP_SHELL": "0",
        "MCP_GUI": "0",
        "MCP_CLIPBOARD": "0",
        "MCP_BROWSER": "0",
        "MCP_BROWSER_JS": "0",
        "MCP_CODEX": "0"
      }
    }
  }
}
```

Create the workspace directory first. This example starts with read access; set only the capability flags you intend to authorize to `"1"`. Explicit environment settings override the installed local configuration. Each client has its own configuration format and approval UI. The stdio transport is tested here; a configuration example does not imply every named host was acceptance-tested.

## Connect ChatGPT to your Mac remotely

The optional adapter connects outbound through [OpenAI Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels). Follow the [remote setup guide](docs/OPERATIONS.md#secure-openai-connection) for tunnel creation, workspace association and restricted credentials. Product/account availability must be checked in your own account.

The HTTP MCP endpoint binds to `127.0.0.1:48765` and requires a scoped bearer credential. **Do not port-forward it or expose it directly to the internet.** A tunnel process being alive does not prove ChatGPT can call a tool: verify a harmless read and its result in the intended client.

## How it works

```mermaid
flowchart LR
    Local[Local MCP client] -->|stdio| Tools[Node MCP tools]
    Chat[ChatGPT] --> Tunnel[Optional outbound OpenAI tunnel]
    Tunnel --> HTTP[Authenticated loopback HTTP]
    HTTP --> Tools
    Tools --> Files[Authorized workspace]
    Tools --> Shell[Terminal and PTYs]
    Tools --> Browser[Isolated browser]
    Tools --> Native[Signed Swift app]
    Native --> Mac[macOS Accessibility and screen APIs]
    Tools -->|Verified SSH host keys| Remote[Enrolled Mac]
```

## Security boundaries

- File tools enforce a configured workspace and retain recoverable edits.
- HTTP credentials have scopes, revocation and session ownership checks; secrets are stored in Keychain.
- Shell commands, AppleScript, browser actions and desktop input can act with the logged-in user's authority. **This is not an OS sandbox or a multi-tenant service.**
- Browser JavaScript and Codex are separate opt-in capabilities. The installer enables files/write, shell, GUI, clipboard and browser access for the owner.
- Emergency disconnect stops supervised services and managed work. It cannot promise to stop deliberately detached processes.
- The app has no analytics SDK or automatic updater. Remote tool results still pass through the selected AI provider and any services you intentionally use.

[Security details](docs/SECURITY.md) · [Report a vulnerability privately](SECURITY.md)

## Frequently asked questions

**Is this a remote desktop app?**
It exposes computer tools to AI clients through MCP. It is not a VNC/RDP video-streaming client.

**Can it control a headless Mac mini?**
Files and terminal operations can work without a display. GUI capture/control needs a usable graphical session and display. Virtual-display support is optional and conditional; see [headless operation](docs/OPERATIONS.md#headless-operation). It does not bypass FileVault, login or screen locks.

**Does it work on Intel Macs, Windows or Linux?**
The supplied installer targets Apple Silicon macOS. Intel requires path/build adaptation and is not verified. Native desktop control does not support Windows or Linux.

**Does it need a paid inference API or Codex?**
Direct tools do not call a model API themselves. Your AI client and any optional tunnel/provider services have their own requirements. Codex delegation is optional.

**Why does the installed app still say MCP Engage Remote?**
That is the existing native identity. Retaining it preserves signing, Keychain and permission continuity during the public rename.

## Development and contributing

Install the search dependency with `brew install ripgrep` first (the full installer does this automatically).

```sh
npm ci --ignore-scripts
npm run prepare:dependencies
npm run build:studio
npm test
npm run test:direct
```

Optional local acceptance: `npm run test:browser`, `npm run test:studio`, and `npm run test:gui` (requires the installed app and permissions). Native rebuilds should use the same signing identity.

[Contributing](CONTRIBUTING.md) · [Operations](docs/OPERATIONS.md) · [Chat UI](docs/CHAT-STUDIO.md) · [Verification](docs/VERIFICATION.md) · [Search research](docs/SEO-RESEARCH.md)

If MacBridge helps your workflow, star the repository and share a reproducible use case through an issue. Please keep credentials, screenshots of private work and customer data out of public issues.

## License

[ISC](LICENSE). Third-party dependencies retain their own licenses. MacBridge MCP is an independent project and is not affiliated with Apple, OpenAI or Anthropic.
