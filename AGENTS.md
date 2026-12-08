# MacBridge MCP workspace

- This repository is the canonical development checkout. Make project changes here, not in old deployment paths or installed app bundles.
- Explicit user instructions and these workspace instructions take precedence over supplemental recall. Codex native memory and skills remain authoritative; Signet is read-only supplemental recall.
- Preserve the existing native app identity, Keychain services, bundle identifiers and launchd labels unless a migration is explicitly requested. Public branding is MacBridge MCP; runtime identifiers remain compatible with MCP Engage Remote.
- Never commit `.local/`, `.state/`, runtime configuration, credentials, signing keys, audit logs, private conversations or customer artifacts. `.local/` holds operator-only migration notes and historical material.
- Use `npm ci --ignore-scripts`, `npm run prepare:dependencies`, and `npm run build:studio` on a clean checkout. Run `npm test` and `npm run test:direct` for code changes. Browser/GUI tests need the documented local prerequisites.
- Inspect permission errors; do not bypass macOS permissions, reset TCC, unlock a computer, or expose the loopback HTTP service publicly.
- Keep claims specific: a registered tool, passed unit test, healthy process, and successful end-to-end client call are different evidence.
- Write drafts and reports on the owner's behalf in first person. Do not send promotional messages or submit directory listings without authorization.
