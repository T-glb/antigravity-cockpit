---
name: cockpit
description: Opens the Antigravity Cockpit side panel (open_cockpit) or manages shared human/agent tasks (manage_tasks).
---

# Antigravity Cockpit

The **Cockpit** plugin provides an interactive MCP App in the right side pane (`aux_pane`) and full-screen sidebar (`global`) with 5 sections:

1. **Quota**: live 5h & weekly gauges for **Gemini** and **Claude & GPT** via `agy usage --json` (with Smart Quota Coach & local hook fallback).
2. **Quick Actions**: customizable prompt buttons, `Fix last error` contextual pill, and Student/Dev preset packs.
3. **Git**: active branch, modified files with `+added/-deleted` stats, inline diff viewer, `Checkpoint` WIP snapshot, and `Undo` file revert.
4. **Tasks**: shared checklist (`manage_tasks`) with 1-click parallel subagent execution (`target: "new"`) and live subagent status tracking.
5. **Hook Logs**: collapsible real-time stream of `SessionStart`, `PreInvocation`, `PostToolUse`, and `Stop` events.

## Available MCP Tools (`cockpit_cockpit`)

- `open_cockpit({ tab?, workspacePath? })`: opens Cockpit and scrolls to the requested section (`quota`, `git`, `actions`, `tasks`, `activity`).
- `manage_tasks({ action, id?, title?, status?, priority? })`: `list`, `add`, `toggle`, `update`, `delete`, or `clear_done` on shared tasks.
