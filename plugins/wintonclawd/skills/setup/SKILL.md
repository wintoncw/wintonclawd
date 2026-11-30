---
name: setup
description: Connect this agent to WintonClawd. Asks for the user's API key, saves it, and runs a test task the user can watch move across their board. Use on /wintonclawd:setup or when the user asks to connect or configure WintonClawd.
disable-model-invocation: true
---

# WintonClawd setup

The helper script is `${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh`. Call it as `bash "${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh" ...` (written `WC` below).

1. Run `WC config show`. It prints the active key (masked) and its `scope`: `project` (a key saved for the current project), `global` (one key for every project), `env`, or `none`. If a key is already active, tell the user which scope it comes from and ask whether to keep it or set up a new one. If they keep it, skip to step 4.
2. Ask the user for their API key. They create one at **https://your-wintonclawd.example.com/account/api-keys** (it starts with `wc_` and is shown only once). If they also mention a different server URL, pass it with `--url`.
3. Ask where to save it. Use AskUserQuestion when it is available, with these two options:
   - **Global (all projects)**, the default: one WintonClawd account for everything. Saved in `~/.wintonclawd/config.json`.
   - **This project only**: this project reports to a different board account. Saved in `<project root>/.wintonclawd/config.json` and added to the project's `.gitignore` automatically. Inside this project it takes priority over the global key; other projects keep using the global key.
   Then save it: `WC config set <apiKey> --global` or `WC config set <apiKey> --project` (add `--url <url>` if needed). The file is readable only by the user. Never repeat the full key in chat after this.
4. Test the connection: `WC status`.
   - `HTTP 401` → the key is wrong or was deleted; ask for it again.
   - `HTTP 403` → the account, the key, or bot access was disabled by the administrator; tell the user and stop.
   - Otherwise show the user which account (`user:`) and scope the key belongs to, and how many open tasks they have.
5. Test run, so the user sees it work end to end:
   1. `WORKER=$(WC new-worker)`
   2. `TASK=$(WC create "WintonClawd setup test" "Created by /wintonclawd:setup to check the connection. Safe to delete.")`
   3. `WC checkin "$WORKER" "$TASK" "Setup test: checking in"`
   4. Tell the user: **open https://your-wintonclawd.example.com now — "WintonClawd setup test" is in In Progress with your agent on it.** Ask them to confirm they can see it (wait for their reply).
   5. `WC heartbeat "$WORKER" "Setup test: progress update works"`
   6. `WC complete "$WORKER" "$TASK" "Setup test passed: create, check-in, progress and complete all work."`
   7. Tell them the task has moved to Done and the activity log shows check-in, progress and completion. They can delete or archive the test task.
6. Finish with the next steps:
   - `/wintonclawd:load` — report every task in this session to WintonClawd
   - `/wintonclawd:unload` — stop reporting
   - `/wintonclawd:check-new-task` — pick up open tasks from the board and work through them
