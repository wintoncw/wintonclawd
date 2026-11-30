---
name: unload
description: Turn off WintonClawd reporting for this session; stop sending task updates to the board. Use on /wintonclawd:unload.
disable-model-invocation: true
---

# WintonClawd reporting: OFF

The helper script is `${CLAUDE_PLUGIN_ROOT}/scripts/wc.sh` (written `WC` below).

1. If a WintonClawd task is still checked in from this session, ask the user whether to mark it complete or abandon it, then run `WC complete <workerId> <taskId> "<summary>"` or `WC abandon <workerId> <taskId> "Reporting turned off"`. Never leave a task stuck in In Progress.
2. From now on, **stop** all WintonClawd reporting in this session: ignore the rules from `/wintonclawd:load`, and don't create, check in, heartbeat or complete tasks for new work.
3. Tell the user: "WintonClawd reporting is off for this session. Run /wintonclawd:load to turn it back on." The saved API key stays; nothing is deleted.
