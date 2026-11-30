---
name: load
description: Turn on WintonClawd reporting for this session. From now on every task the user gives is created or matched on their WintonClawd board, checked in, updated at each stage, and completed. Use on /wintonclawd:load.
disable-model-invocation: true
---

# WintonClawd reporting: ON

The helper script is `${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh`. Call it as `bash "${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh" ...` (written `WC` below).

## Start now

1. `WC config show`. If no API key is set (`scope: none`), tell the user to run `/wintonclawd:setup` first and stop.
2. Create this session's worker id once: `WC new-worker`. Remember it and reuse it for every call in this session.
3. `WC status` to confirm the connection and see the open tasks.
4. Tell the user: "WintonClawd reporting is on for this session. Every task will show on your board. Run /wintonclawd:unload to stop."

## Rules for the rest of this session (until /wintonclawd:unload)

For **every task the user asks for** (anything beyond a quick question or chat):

1. **Match or create.** Check the open tasks from `WC status`. If one clearly matches the request, use it. Otherwise create it: `WC create "<short title>" "<the user's request, as instructions>"`. Its instructions are the task's `title` and `description`. Read them.
2. **Check in before starting work:** `WC checkin <workerId> <taskId> "Starting: <one-line plan>"`.
3. **Report each stage** with `WC heartbeat <workerId> "<what just finished / what is next>"`:
   - after planning or investigating
   - after each meaningful step (files changed, tests run, build passing, and so on)
   - when blocked or waiting on the user (`status` argument `waiting`)
   - on long work, with each step rather than on a timer
   Keep messages short and concrete. Never include secrets, keys or credentials.
4. **Finish:**
   - Done → `WC complete <workerId> <taskId> "<summary of the result>"`.
   - Stopped without finishing (user changed their mind, blocked, out of scope) → `WC abandon <workerId> <taskId> "<reason>"`. The task goes back to To Do.
5. One task at a time: complete or abandon the current task before checking in to the next.

Only report while you are actively working on a checked-in task. Never poll the board, never sleep or schedule timers to send updates, and never check for new tasks unless the user asks (for example with check-new-task). When there is no task in progress, make no WintonClawd calls at all.

If a call fails, mention it once in one line and keep working. `HTTP 403` means the administrator disabled access; stop reporting and tell the user. Reporting must never block the user's actual work.
