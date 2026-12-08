# Naming and search research — December 8, 2026

## Decision

I chose **MacBridge MCP**, with the repository slug **macbridge-mcp** and the title **MacBridge MCP — macOS computer use and remote control**.

The description is: **macOS MCP server for AI computer use: files, terminal, browser automation, native desktop control and remote Mac access.**

The brand is short enough to remember, while the title and first paragraph explicitly name the tool category. I retained the installed app's old identity to preserve existing macOS permissions.

## Method and limits

I ran two Apify Actors against US English search data on December 8, 2026:

| Actor | Coverage | Result |
| --- | --- | --- |
| [Google Search Results Scraper](https://apify.com/apify/google-search-scraper) | 10 queries, one results page each | 71 organic results; 78 related-query entries before deduplication |
| [Google Autocomplete Scraper](https://apify.com/automation-lab/google-autocomplete-scraper) | 9 seed phrases, depth 1, up to 15 suggestions each | 135 suggestion rows |

The [evidence JSON](research/search-evidence-2026-12-08.json) records queries, titles/URLs, deduplicated related queries, autocomplete rows, timestamps and run/dataset IDs. Search-result snippets and private account links are omitted. The Actors completed successfully.

This is qualitative search-intent research. **No monthly search-volume, keyword-difficulty, CPC or traffic estimates were obtained.** Autocomplete relevance values rank suggestions within a response; they are not search counts and should not be compared as demand measurements across seeds. Search results show competing content, not how often a query is searched. One locale/date snapshot cannot establish a trend. Some result sets were noisy, especially broad “remote desktop” searches.

## Observed phrases and how I used them

| Cluster | Observed evidence | Fit and placement |
| --- | --- | --- |
| macOS MCP server | `macos mcp server` was the first autocomplete result for `macos mcp`; `mcp server macos` was first for `mcp server mac` | Primary category: README title/intro, description and topics |
| Computer use MCP | Suggestions included `computer use mcp server`, `computer use mcp mac`, `computer use mcp macos`, plus Claude, Codex and ChatGPT variants | Primary feature language; explain actual tool capabilities |
| ChatGPT control Mac | `chatgpt control` suggested computer, browser, desktop and Mac variants; People Also Ask included “How do I let ChatGPT control my Mac?” | Dedicated connection section with prerequisites and a truthful availability boundary |
| Remote desktop MCP | `remote desktop mcp server` and related client/configuration phrases appeared in autocomplete | Secondary intent: explain SSH/tunnel routing and distinguish tool access from VNC/RDP video streaming |
| Claude control Mac | Suggestions included macOS, remote control, desktop control and computer control variants | Local MCP connection example; no untested host-wide compatibility promise |
| Self hosted MCP | `self hosted mcp server` and gateway/registry/client variants appeared | Use “self-hosted” to describe ownership; do not claim gateway or registry features |
| Codex remote | Suggestions focused on control, phone access, pairing, sessions and errors | Secondary/FAQ only: much of this intent concerns OpenAI's own remote product |
| Installation and troubleshooting | `install mcp server mac`, `mcp macos server disconnected`, `macOS MCP client` | Installation, permissions, diagnostics and headless-operation docs |

I excluded unrelated suggestions about surnames, Minecraft and electronics. I did not target Windows/Linux support, phone control, gateway/registry features, or native product pairing that this implementation does not provide.

## Naming alternatives

| Candidate | Finding | Decision |
| --- | --- | --- |
| Engage MCP | Exact-phrase SERP returned [Adobe Marketo Engage](https://experienceleague.adobe.com/en/docs/marketo-developer/marketo/mcp-server), [Validity Engage](https://mycommunity.validity.com/s/articles/Connecting-to-the-Validity-Engage-MCP-Connector), Sinch and Umbraco products | Too much unrelated marketing-product ambiguity |
| Mac MCP / macOS MCP | Strong category fit, but existing projects already use these names | Use as descriptive language, not the sole brand |
| MacBridge MCP | Exact-phrase query returned zero organic results in this sample; the GitHub slug was available in my account | Selected; this is a bounded collision check, not trademark clearance |

## Similar projects

These are positioning references, not feature or security benchmarks. I checked the projects' own descriptions; I did not run their code.

- [CursorTouch/MacOS-MCP](https://github.com/CursorTouch/MacOS-MCP): macOS computer-use MCP server. Confirms established category language.
- [bulutarkan/mac-mcp](https://github.com/bulutarkan/mac-mcp): local Mac tools and a menu bar application for AI clients. A close category neighbor; a generic “Mac MCP” name would be confusing.
- [Desktop Commander](https://github.com/wonderwhy-er/DesktopCommanderMCP): terminal, filesystem search and editing through MCP. MacBridge includes native Mac GUI tools and an optional remote connection path in its own implementation.
- [computer-use-bridge](https://github.com/hank-warren/computer-use-bridge): remote agents accessing Mac apps/browser tools over SSH or Tailscale. Another relevant remote-access approach.

The useful positioning is **one owner-operated Mac tool layer combining native desktop control, files, persistent terminals, an isolated browser and explicit remote device selection**. This is a description of the code, not a claim that competitors lack those features.

## Repository discoverability implemented

- Descriptive repository name, About text and focused GitHub topics.
- README opening that states the user outcome, platform and protocol immediately.
- Copyable setup, local client example, remote ChatGPT section and searchable FAQs.
- Architecture diagram, tool catalog, honest limitations, ISC license, contribution instructions and issue templates.
- Automated macOS checks and a verification record to support technical claims.
- Source-backed research with reproducible query inputs rather than invented traffic metrics.

## Reach after launch

Public availability does not establish search indexing, rankings, stars or adoption. Useful next steps are a short demo using synthetic data, a clean-machine setup walkthrough and genuinely helpful answers to relevant community questions. Directory submissions and promotional messages require separate authorization and were not sent as part of repository publication.

For measurement, use GitHub traffic/referrers and clone data at weekly intervals, then compare changes over several weeks. Search Console would require a separately owned website; it cannot be configured for the github.com repository URL as though I own that domain. Choose future documentation topics from real setup issues and user questions.
