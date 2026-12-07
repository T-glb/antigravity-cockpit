# Antigravity Cockpit

[![CI](https://github.com/T-glb/antigravity-cockpit/actions/workflows/ci.yml/badge.svg)](https://github.com/T-glb/antigravity-cockpit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **The missing Command Center for Antigravity & Google AI Pro.**
> Live 5h/weekly quota gauges (**Gemini** vs **Claude & GPT**), Smart Quota Coach, parallel background subagents, Git diff + safety checkpoints, and hook telemetry in one native sidebar.

![Antigravity Cockpit Demo](assets/demo.gif)

---

## Why Cockpit?

If you use **Antigravity** on **Google AI Pro** (especially coming from **Claude Code**), you know the pain of hitting a 5-hour quota wall mid-session without warning. **Cockpit** gives you full visibility and control without leaving your chat:

- **Dual Quota Gauges + Smart Coach**: tracks both **Gemini** and **Claude & GPT** pools (5h & Weekly via `agy usage --json`) and advises you when to switch pools before getting rate-limited.
- **1-Click Parallel Subagents**: launch tasks from your shared checklist into independent background conversations (`target: "new"`) with live status tracking (`⏳ tool · 8s`).
- **Vibe-Coding Git Shield**: inspect inline diffs, see `+lines / -lines` stats, create a quick `📸 Checkpoint` before an AI refactor, or `↩ Undo` a single broken file.
- **Quick Actions & Student Pack**: customizable prompt pills, a contextual `🩺 Fix last error` button when a hook catches an error, and a 1-click Student preset pack (*Explain for defense*, *Tests & edge cases*, *Submission README*).
- **100% Local & Bilingual (EN / FR)**: zero external servers, single-file MCP App UI styled after Apple HIG, instant `EN / FR` toggle.

---

## Quick Install (30 seconds)

```bash
git clone https://github.com/T-glb/antigravity-cockpit.git ~/.gemini/config/plugins/cockpit
npm --prefix ~/.gemini/config/plugins/cockpit install --omit=dev
```

Restart Antigravity (or reload plugins), then open **Cockpit** from the `+` button in the right pane (`aux_pane`) or ask the agent:

> *"Open the Cockpit panel"*

---

## Architecture

```text
cockpit/
├── plugin.json              # Antigravity plugin manifest
├── mcp_config.json          # MCP server definition (cockpit_cockpit)
├── hooks.json               # Telemetry hooks (SessionStart, PreInvocation, PostToolUse, Stop)
├── hooks/record.mjs         # Hook recorder with secret redaction & log rotation
├── server/
│   ├── index.mjs            # MCP server (registerAppResource / registerAppTool)
│   └── store.mjs            # State lock, async Git, quota advisor, subagent tracker
├── ui/
│   ├── app.js               # Single-file MCP App UI (@modelcontextprotocol/ext-apps)
│   └── styles.css           # Adaptive host theme + Apple HIG Inspector styling
├── scripts/build-ui.mjs     # esbuild bundler -> dist/app.html
├── dist/app.html            # Pre-built UI bundle
└── tests/cockpit.test.mjs   # Security, Git, quota & hook unit tests
```

---

## Development

```bash
npm install
npm run build:ui
npm test
```

## License

[MIT](LICENSE)
