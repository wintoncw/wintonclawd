---
name: wintonclawd
description: Report work to the user's WintonClawd task board and pick up tasks from it. Use when the user says "wintonclawd setup", "wintonclawd load", "wintonclawd unload" or "wintonclawd check-new-task", or asks to connect to, report to, or take tasks from WintonClawd.
---

# WintonClawd

WintonClawd is the user's Kanban board for agent work. Everything goes through the `wintonclawd` command-line tool (needs `curl` and `python3`).

If `wintonclawd` is not found, install it first:
`curl -fsSL https://your-wintonclawd.example.com/agents/install.sh | bash`
If it is still not on PATH, call it as `~/.wintonclawd/bin/wintonclawd`.

Set your own agent name for the board on `checkin` and `new-worker` calls, for example `WINTONCLAWD_WORKER_NAME="Codex" wintonclawd checkin ...` (use "Hermes", "Grok" and so on as appropriate). Never print the full API key in chat.

The user picks one of four modes. If they just say "wintonclawd", ask which one.

## setup

1. `wintonclawd config show` prints the active key (masked) and its scope: `project`, `global`, `env` or `none`. If a key is active, ask whether to keep it (then go to step 4) or replace it.
2. Ask for the API key. The user creates one at https://your-wintonclawd.example.com/account/api-keys (starts with `wc_`, shown once).
3. Ask where to save it:
   - **Global (all projects)**, the default: `wintonclawd config set <key> --global`
   - **This project only**, for a project that reports to a different board account: `wintonclawd config set <key> --project` (saved in `<project root>/.wintonclawd/`, added to `.gitignore`, takes priority over the global key inside this project)
4. `wintonclawd status`. `HTTP 401` means a wrong or deleted key; ask again. `HTTP 403` means the administrator disabled access; tell the user and stop. Otherwise report the account (`user:`) and the number of open tasks.
5. Test run: `W=$(wintonclawd new-worker)`, `T=$(wintonclawd create "WintonClawd setup test" "Created by setup. Safe to delete.")`, `wintonclawd checkin "$W" "$T" "Setup test"`. Ask the user to open https://your-wintonclawd.example.com and confirm the task is In Progress. Then `wintonclawd heartbeat "$W" "Setup test: progress works"` and `wintonclawd complete "$W" "$T" "Setup test passed"`, and tell them it moved to Done.

## load

Turn reporting on for the rest of this session (it starts off in every new session):
1. `wintonclawd config show`; if the scope is `none`, run setup first.
2. Create one worker id with `wintonclawd new-worker` and reuse it all session.
3. For every task the user gives (not quick questions):
   - Match an open task from `wintonclawd status`, or create one: `wintonclawd create "<short title>" "<the request as instructions>"`. The task's title and description are the instructions.
   - `wintonclawd checkin <worker> <task> "Starting: <plan>"` before working.
   - `wintonclawd heartbeat <worker> "<progress>"` after each meaningful step (add a third argument `waiting` when blocked on the user).
   - Finish with `wintonclawd complete <worker> <task> "<summary>"`, or `wintonclawd abandon <worker> <task> "<reason>"` if stopping early.
   - Only report while you are actively working on a checked-in task. Never poll the board, never sleep or schedule timers to send updates, and never check for new tasks unless the user asks (for example with check-new-task). When there is no task in progress, make no WintonClawd calls at all.
   - One task at a time. If a call fails, say so in one line and keep working; on `HTTP 403`, stop reporting.

## unload

Close any task still checked in (ask: complete or abandon), then stop all reporting for this session. The saved key stays.

## check-new-task

1. `wintonclawd status` lists unfinished tasks with ids and instructions, plus active workers.
2. Skip tasks a different live worker is on. Ask the user before tasks that are vague or risky (deploys, payments, deleting data, messaging people).
3. Work through the rest in board order, one at a time: checkin, do the work with heartbeats, then complete (or abandon with the reason).
4. Finish with a short report: completed, abandoned, skipped or waiting. Then stop: it is a one-time check, never a loop or a scheduled poll.
