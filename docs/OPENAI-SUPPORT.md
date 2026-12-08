# OpenAI connection notes

MacBridge provides a local stdio MCP server and an authenticated loopback HTTP endpoint. The optional OpenAI Secure MCP Tunnel adapter forwards remote calls to that endpoint using an outbound connection.

Primary documentation, checked on December 8, 2026:

- [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)
- [Official tunnel client](https://github.com/openai/tunnel-client)
- [Custom MCP servers](https://developers.openai.com/api/docs/guides/custom-mcp-server)
- [Codex App Server](https://developers.openai.com/codex/app-server)

Follow the current provider documentation for account eligibility and workspace association. Confirm that the tunnel and its restricted runtime key belong to the intended organization. Use the required tunnel permissions rather than a general-purpose admin key.

The setup scripts store secrets in macOS Keychain. Neither a live process nor `/readyz` establishes remote acceptance: check successful authenticated polling and perform a harmless tool call from the intended ChatGPT workspace.

Local Codex configuration does not automatically configure ordinary ChatGPT. Optional Codex App Server tools and direct MCP computer tools are separate paths. Mobile access must be verified on the actual device and account; local or web success is insufficient.

See [operations](OPERATIONS.md#secure-openai-connection) for the repository's setup steps and [verification](VERIFICATION.md) for tested versus conditional behavior.
