# Security and privacy

## Access boundaries

The HTTP service binds only to 127.0.0.1. Every request needs an unrevoked, unexpired hashed bearer credential with explicit scopes. Sessions are bound to their credential identity. Unexpected Host and browser Origin headers are rejected. The official OpenAI Secure MCP Tunnel uses outbound HTTPS, an organization-bound key restricted to Tunnels Read + Use, and explicit ChatGPT workspace association. No unrestricted public terminal endpoint or third-party relay is deployed.

Actual secrets live in macOS Keychain. The dedicated signed helper takes secrets on stdin and returns them only to its parent process. Neither command arguments nor repository files contain keys. Tunnel credentials exist briefly in the tunnel process environment; processes with the same macOS user identity or root are trusted and can inspect that process. This is not isolation against a compromised local account.

The native socket is mode 600 and verifies the connecting UID. Native permissions belong to the consistently signed Engage application. No TCC database edits, permission bypasses, automatic unlocking, or broad Node grants are used. Application Automation is separately controlled by macOS for each target.

## Destructive operations and revocation

Writes are constrained to the configured workspace; existing text files receive restorable backups. Trash and restore replace permanent deletion. New binary files and transfers refuse to overwrite. Chunk uploads enforce ordering, one active operation per upload, final size and SHA-256. Paths escaping the workspace, including existing symlinks, are rejected. These checks do not isolate against another trusted same-user process racing filesystem changes.

Shell, GUI input, AppleScript and browser interactions inherently exercise the logged-in user's authority. Shell scope is unsandboxed and can execute destructive commands; it is not made safe by trying to classify arbitrary shell strings. Grant it only to the owner and require the invoking assistant to obtain task authorization. Tool annotations label execution and writes accurately. Browser JavaScript and Codex are separate disabled-by-default capabilities. Service control requires a local allowlist; process termination checks owner and executable; sleep requires a literal confirmation.

Emergency disconnect latches a private marker, denies subsequent tool execution, releases held input and stops supervised HTTP/tunnel processes and managed work. Execution groups are killed on registry shutdown. Deliberately detached work launched by an authorized shell can escape ordinary process supervision, so emergency disconnect is a connection and managed-work stop, not an OS-wide process killer. Reconnect is a local action. Revoke HTTP credentials in the local record and tunnel/key access in OpenAI Platform when retiring a connection. Device routes check revocation and scope on each call and use strict SSH host-key validation.

Rate limits allow a burst of 120 tool calls, replenish at 10/second, and limit active calls to eight. HTTP connections, sessions, request sizes, retained output and audit storage are bounded. SSH and MCP connections remain persistent for performance. PTY output supports incremental offsets and bounded long polling. These are owner-service controls, not a promise to withstand arbitrary local denial-of-service attacks.

## Privacy audit

The agent contains no analytics SDK, third-party telemetry client, automatic crash reporter, or automatic updater. Native screenshots/OCR are processed locally and returned only when called. No screenshot files are written by the GUI tests. The audit records tool name, credential ID, device ID, time, status and duration; it omits arguments, results, command text, URLs, filenames, clipboard contents and images. Tool results necessarily pass through OpenAI when the official tunnel is used. Provider-side retention and security logging are governed by the account's OpenAI settings and terms, not this repository.

Runtime network use is limited by feature behavior: the official tunnel to OpenAI, enrolled SSH devices, optional authorized downloads, isolated browser navigation, and optional Codex. Browser request inspection records bounded metadata without request/response headers, bodies or query strings. Browser sync, background networking, component updates and crash reporting are disabled through launch flags and the Chromium sandbox is retained. Installed browsers, macOS, visited websites and optional external display software have their own behavior; this project cannot certify zero telemetry for the entire computer.

Dependencies are pinned in package-lock.json. Install uses npm ci --ignore-scripts, then narrowly repairs the node-pty helper executable bit. The production npm audit on 2026-11-29 reported zero known vulnerabilities. This is a point-in-time registry advisory check, not a formal supply-chain audit. Static source review found no analytics endpoints or analytics packages in this agent. Installation itself contacts npm/Homebrew/GitHub; keep that distinct from runtime traffic. Do not infer a complete traffic audit from a snapshot of established connections.

## Limits of current verification

See VERIFICATION.md for executed tests and external blockers. Uninstall retains credentials and private state for recovery; it does not revoke external credentials by itself. Local signatures are not Developer ID notarization. A full disk, locked login, missing display or denied TCC permission can prevent native operations. No security control is bypassed to work around those failures.
