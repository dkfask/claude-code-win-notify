# CLAUDE.md — claude-code-win-notify

This repository provides Windows Toast notification hooks for Claude Code.

## Files

- `hooks/notify-task.js` — Handles `TaskCompleted` hook event. Reads stdin JSON, extracts task name/duration, sends notification via `lib/notify.js`.
- `hooks/notify-permission.js` — Handles `PermissionRequest` hook event. Reads stdin JSON, extracts tool/command, truncates long text to 80 chars, sends notification.
- `hooks/lib/notify.js` — Core notification module. Wraps `node-notifier`, provides `show(title, message, opts)` with 5s debounce and click-to-focus via PowerShell `SwitchToThisWindow`.

## Installation

See README.md. User must:
1. `npm install node-notifier` in their `.claude/hooks/` directory
2. Copy the hook scripts
3. Add `TaskCompleted` / `PermissionRequest` entries to `settings.json` hooks config

## Architecture

```
Claude Code Hook Event → notify-*.js → lib/notify.js (node-notifier) → Windows Toast → click → PowerShell user32.dll SwitchToThisWindow → focus terminal
```

## Key Design Decisions

- **Async hooks** (`"async": true`) — never block Claude Code's main flow
- **Silent failure** — all errors caught by try-catch, `console.error` for debug
- **Debounce** — 5s cooldown per notification ID to prevent spam
- **Flexible parsing** — tries multiple JSON field names for forward compatibility
- **SwitchToThisWindow** — chosen over SetForegroundWindow because background processes can't call SetForegroundWindow on modern Windows
