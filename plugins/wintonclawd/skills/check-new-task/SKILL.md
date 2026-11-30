---
name: check-new-task
description: Fetch unfinished tasks (To Do and In Progress) from the user's WintonClawd board and work through them, reporting progress and completing each. Use on /wintonclawd:check-new-task or when the user asks to pick up tasks from WintonClawd.
disable-model-invocation: true
argument-hint: "[task title or id to do only that one]"
---

# Work through open WintonClawd tasks

The helper script is `${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh`. Call it as `bash "${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh" ...` (written `WC` below).

1. `WC config show`. If no API key is set (`scope: none`), tell the user to run `/wintonclawd:setup` first and stop.
2. `WC status` lists every unfinished task with its id and instructions, plus any workers on them.
3. If `$ARGUMENTS` names a task (by title or id), work only on that one. Otherwise:
   - Show the user the list: in progress first, then to do.
   - Skip tasks that another live worker is on (`stale=False` and a different worker). Mention them as "already being worked on".
   - Tasks that are in progress with no live worker, or with a stale one, were left unfinished. Include them.
   - Tasks whose instructions are too vague, need decisions only the user can make, or would do something risky (deploys, payments, deleting data, messaging people) → ask the user before starting that task.
   - Then work through the rest in board order, one at a time.
4. For each task (reuse one worker id from `WC new-worker` for the whole run):
   1. Read the title and instructions carefully. They are the spec.
   2. `WC checkin <workerId> <taskId> "Starting: <one-line plan>"`
   3. Do the work. After each meaningful step: `WC heartbeat <workerId> "<progress>"`.
   4. Done → `WC complete <workerId> <taskId> "<what was done and where the result is>"`.
      Can't finish → `WC abandon <workerId> <taskId> "<why, and what is needed>"` and move on to the next task.
5. Finish with a short report: completed, abandoned (with reasons), skipped or waiting on the user. Then stop: this is a one-time check. Do not re-check the board, poll or schedule another run unless the user asks.
