# In-chat previews and application Studio

MacBridge includes an MCP Apps interface for reviewing workspace artifacts inside a compatible chat host. Hosts without MCP Apps rendering receive text results.

- `studio_visual` displays a self-contained HTML file from the authorized workspace. Use it for diagrams, calculators, dashboards or prototypes.
- `studio_open` lists saved application packages or opens one for review.
- `studio_read` refreshes package data from disk.

## HTML previews

Create an HTML file in the workspace, then call `studio_visual` with its relative path and title. CSS and JavaScript must be inline. The preview is an offline sandboxed copy with no external network access. Interacting with it does not modify the source file or deploy a site.

## Saved application packages

The existing Studio convention is `upwork-deliverables/<project-id>/`. It can show `index.html`, `PROPOSAL.md`, `SCREENING-ANSWERS.md`, `QA.md`, `RESEARCH.md`, `STATUS.md` and `README.md`. Optional `brief.json` metadata supplies a title and summary. Package IDs use letters, digits, underscores and hyphens.

Proposal edits and requests are sent back to the current conversation. The assistant must make any authorized file changes, then refresh the view. A submitted chat request is not proof the file was saved. This UI does not submit job applications or spend platform credits.

## Build and verify

```sh
npm run build:studio
npm test
npm run test:studio
```

The browser test requires an installed compatible browser. It exercises initialization, package selection, preview interactions, messages and mobile layout. Core tests cover MCP resource delivery, metadata, path/scope checks and reading current files.

Previous private acceptance records documented a successful rendered component and edit/save/refresh loop. They are historical evidence, not a guarantee of current support in every account or host. No private conversation links or screenshots are published here.
