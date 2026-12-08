# Verification and limitations

## Public preparation — December 8, 2026

The source was migrated to the canonical development folder with a SHA-256 comparison of 5,097 files before changes. The old path is retained as a compatibility link. Private runtime state, original operational notes and the old private Git history are excluded from publication.

The initial migrated checkout passed all 14 existing regression tests and the real stdio MCP acceptance test (file write/read, path denial, shell execution and persistent PTY). Public-preparation changes add two regression tests for correctly quoted SSH paths with spaces and rejection of shell metacharacters.

Final local checks completed:

| Check | Result |
| --- | --- |
| Clean export: locked install, PTY preparation and Studio bundle | Passed |
| Regression suite on clean export | 16 passed, 0 failed |
| Real stdio MCP acceptance on clean export | Passed |
| Isolated browser acceptance | Passed |
| Chat Studio browser acceptance | Passed |
| All tracked JavaScript syntax checks and relative Markdown file links | Passed |
| Gitleaks staged-tree scan | No leaks found in approximately 343 KB; not a formal audit |
| Production npm dependency advisory check | Zero known vulnerabilities at check time |
| Migrated native supervisor | Server process uses the canonical checkout |
| Native permission read-back | Accessibility and Screen Recording granted; graphical session active |
| Unauthenticated local HTTP request | Rejected with HTTP 401 |
| Tool catalog | 125 registered tools; registration alone is not functional acceptance |

The native functional GUI suite was not rerun during this migration. CI on GitHub is a separate check from these local results.

## Historical evidence

Private November 29–December 2 records report successful direct tools in a ChatGPT web conversation, native Accessibility/input/capture/OCR, isolated browser operations, SSH routing and an MCP Apps edit/save/refresh loop. These were operator-specific observations, not a public clean-machine compatibility matrix. Private conversations, account identifiers, machine names and customer workflows are intentionally excluded.

## Conditional or unverified

- Each ChatGPT account/workspace and mobile device requires its own connection check.
- Claude and other local MCP clients are protocol targets; no new host-specific end-to-end acceptance is claimed solely from the stdio test.
- Full desktop access requires a logged-in Aqua session, active display and appropriate macOS grants. A healthy SSH service is insufficient.
- Intel installation, virtual display adapters, sleep/wake, reboot recovery and every Automation/Full Disk Access combination are not fully verified.
- Optional Codex turn creation, steering, approval and interruption are not covered by the direct-tool acceptance test.
- Native binaries are locally signed, not Apple Developer ID notarized.
- No formal security audit or exhaustive network-traffic audit has been completed.
- Publication and passing CI do not imply search-engine indexing or reach.
