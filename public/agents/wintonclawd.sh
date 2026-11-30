#!/usr/bin/env bash
# WintonClawd CLI: used by the wintonclawd Claude Code plugin and installed as
# `wintonclawd` for other agents (Codex, Hermes, ...). Requires curl and python3.
#
# API key lookup, first match wins:
#   1. $WINTONCLAWD_API_KEY
#   2. project config: .wintonclawd/config.json in the current dir or a parent (below $HOME)
#   3. global config:  ~/.wintonclawd/config.json
set -euo pipefail

GLOBAL_DIR="${WINTONCLAWD_HOME:-$HOME/.wintonclawd}"
GLOBAL_FILE="$GLOBAL_DIR/config.json"
DEFAULT_URL="https://your-wintonclawd.example.com"

die() { echo "wintonclawd: $*" >&2; exit 1; }
command -v curl >/dev/null || die "curl is required"
command -v python3 >/dev/null || die "python3 is required"

find_project_file() {  # nearest .wintonclawd/config.json walking up from $PWD, stopping below $HOME
  local d="$PWD"
  while [ -n "$d" ] && [ "$d" != "/" ] && [ "$d" != "$HOME" ]; do
    [ -f "$d/.wintonclawd/config.json" ] && [ "$d/.wintonclawd/config.json" != "$GLOBAL_FILE" ] \
      && { echo "$d/.wintonclawd/config.json"; return; }
    d="$(dirname "$d")"
  done
}

PROJECT_FILE="$(find_project_file)"
if [ -n "$PROJECT_FILE" ]; then CONFIG_FILE="$PROJECT_FILE"; SCOPE="project"
elif [ -f "$GLOBAL_FILE" ]; then CONFIG_FILE="$GLOBAL_FILE"; SCOPE="global"
else CONFIG_FILE=""; SCOPE="none"; fi

cfg() {  # cfg <field>
  [ -n "$CONFIG_FILE" ] || { echo ""; return; }
  python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2],""))' "$CONFIG_FILE" "$1"
}

[ -n "${WINTONCLAWD_API_KEY:-}" ] && SCOPE="env"
API_KEY="${WINTONCLAWD_API_KEY:-$(cfg apiKey)}"
BASE_URL="${WINTONCLAWD_URL:-$(cfg baseUrl)}"; BASE_URL="${BASE_URL:-$DEFAULT_URL}"; BASE_URL="${BASE_URL%/}"
WORKER_NAME="${WINTONCLAWD_WORKER_NAME:-$(cfg workerName)}"
WORKER_NAME="${WORKER_NAME:-Claude Code ($(hostname -s 2>/dev/null || echo local))}"

json() {  # json key1 val1 key2 val2 ... (empty values are omitted)
  python3 -c '
import json,sys
a=sys.argv[1:]; print(json.dumps({a[i]:a[i+1] for i in range(0,len(a),2) if a[i+1]!=""}))' "$@"
}

api() {  # api METHOD PATH [JSON_BODY]
  [ -n "$API_KEY" ] || die "no API key. Run setup first (Claude Code: /wintonclawd:setup)."
  local out code
  out=$(mktemp)
  if [ $# -ge 3 ]; then
    code=$(curl -sS -o "$out" -w '%{http_code}' -X "$1" -H "X-API-Key: $API_KEY" \
      -H "Content-Type: application/json" --data "$3" "$BASE_URL$2") || { rm -f "$out"; die "cannot reach $BASE_URL"; }
  else
    code=$(curl -sS -o "$out" -w '%{http_code}' -X "$1" -H "X-API-Key: $API_KEY" "$BASE_URL$2") \
      || { rm -f "$out"; die "cannot reach $BASE_URL"; }
  fi
  if [ "$code" -ge 400 ]; then
    echo "HTTP $code: $(cat "$out")" >&2; rm -f "$out"; exit 2
  fi
  cat "$out"; rm -f "$out"
}

cmd="${1:-help}"; shift || true
case "$cmd" in
  config)
    sub="${1:-show}"; shift || true
    case "$sub" in
      set)  # config set <apiKey> [--project|--global] [--url URL] [--name "Agent name"]
        key=""; scope="global"; url="$DEFAULT_URL"; name=""
        while [ $# -gt 0 ]; do
          case "$1" in
            --project) scope="project" ;;
            --global) scope="global" ;;
            --url) url="${2:?--url needs a value}"; shift ;;
            --name) name="${2:?--name needs a value}"; shift ;;
            -*) die "unknown option $1" ;;
            *) [ -z "$key" ] && key="$1" || die "unexpected argument $1" ;;
          esac
          shift
        done
        [ -n "$key" ] || die "usage: config set <apiKey> [--project|--global] [--url URL] [--name NAME]"
        if [ "$scope" = "project" ]; then
          root="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
          [ "$root" != "$HOME" ] || die "run --project inside a project folder, not your home folder"
          dir="$root/.wintonclawd"
          # keep the key out of git
          if git -C "$root" rev-parse >/dev/null 2>&1 && ! git -C "$root" check-ignore -q "$dir/config.json"; then
            printf '\n# WintonClawd API key (project scope)\n.wintonclawd/\n' >> "$root/.gitignore"
            echo "Added .wintonclawd/ to $root/.gitignore"
          fi
        else
          dir="$GLOBAL_DIR"
        fi
        mkdir -p "$dir"; chmod 700 "$dir"
        ( umask 077; json apiKey "$key" baseUrl "$url" workerName "$name" > "$dir/config.json" )
        echo "Saved ($scope) to $dir/config.json" ;;
      show)
        [ -n "$API_KEY" ] && echo "apiKey: ${API_KEY:0:10}..." || echo "apiKey: (not set)"
        echo "scope: $SCOPE"; echo "config: ${CONFIG_FILE:-(none)}"
        echo "baseUrl: $BASE_URL"; echo "workerName: $WORKER_NAME"
        [ "$SCOPE" = "project" ] && [ -f "$GLOBAL_FILE" ] && echo "note: a global key also exists; this project's key takes priority here"
        true ;;
      clear)  # config clear [--project|--global]
        if [ "${1:-}" = "--global" ]; then f="$GLOBAL_FILE"; else f="${PROJECT_FILE:-}"; fi
        [ -n "$f" ] && [ -f "$f" ] || die "no ${1#--} config to clear"
        rm -f "$f"; echo "Removed $f" ;;
      *) die "usage: config set|show|clear" ;;
    esac ;;

  new-worker)  # print a fresh worker id for this agent session
    slug="$(printf '%s' "${WORKER_NAME%% (*}" | tr 'A-Z ' 'a-z-' | tr -cd 'a-z0-9-' | head -c 20)"
    echo "${slug:-agent}-$(hostname -s 2>/dev/null | tr -cd 'a-zA-Z0-9-' | head -c 20)-$(od -An -N3 -tx1 /dev/urandom | tr -d ' \n')" ;;

  status)  # open tasks (todo + in-progress) with their instructions
    body=$(api GET /api/tasks/status)
    printf '%s' "$body" | python3 -c '
import json,sys
d=json.load(sys.stdin)
t=[x for x in d.get("tasks",[]) if x.get("status")!="done"]
print("user: %s  open tasks: %d  active workers: %d" % (d.get("userId"), len(t), len(d.get("workers",[]))))
for x in sorted(t, key=lambda x: (x.get("status")!="in-progress", x.get("order",0))):
    print("\n[%s] %s\n  id: %s" % (x["status"], x["title"], x["id"]))
    if x.get("description"):
        print("  instructions: " + x["description"].replace("\n", "\n    "))
for w in d.get("workers",[]):
    print("\nworker %s (%s) on %s  status=%s stale=%s" % (w.get("worker_name"), w.get("worker_id"), w.get("task_ids"), w.get("current_status"), w.get("is_stale")))' ;;

  status-json) api GET /api/tasks/status ;;

  create)  # create "<title>" ["<description>"] [priority] -> prints task id
    [ -n "${1:-}" ] || die "usage: wc.sh create <title> [description] [priority]"
    body=$(api POST /api/tasks "$(json title "$1" description "${2:-}" priority "${3:-}")")
    printf '%s' "$body" | python3 -c 'import json,sys; print(json.load(sys.stdin)["task"]["id"])' ;;

  checkin)  # checkin <workerId> <taskId> [message]
    [ -n "${2:-}" ] || die "usage: wc.sh checkin <workerId> <taskId> [message]"
    api POST /api/tasks/checkin "$(json workerId "$1" workerName "$WORKER_NAME" taskId "$2" message "${3:-}")" >/dev/null
    echo "checked in to $2" ;;

  heartbeat)  # heartbeat <workerId> <message> [status]
    [ -n "${2:-}" ] || die "usage: wc.sh heartbeat <workerId> <message> [status]"
    api POST /api/tasks/heartbeat "$(json workerId "$1" message "$2" status "${3:-working}")" >/dev/null
    echo "progress sent" ;;

  complete)  # complete <workerId> <taskId> <summary>
    [ -n "${3:-}" ] || die "usage: wc.sh complete <workerId> <taskId> <summary>"
    api POST /api/tasks/complete "$(json workerId "$1" taskId "$2" message "$3")" >/dev/null
    echo "completed $2" ;;

  abandon)  # abandon <workerId> [taskId] [reason]
    [ -n "${1:-}" ] || die "usage: wc.sh abandon <workerId> [taskId] [reason]"
    api POST /api/tasks/abandon "$(json workerId "$1" taskId "${2:-}" message "${3:-}")" >/dev/null
    echo "abandoned ${2:-all tasks}" ;;

  *)
    cat <<'EOF'
usage: wintonclawd <command>
  config set <apiKey> [--project|--global] [--url URL] [--name NAME]
  config show | config clear [--project|--global]
  new-worker                         print a worker id for this session
  status                             open tasks with instructions
  create <title> [description] [priority]   prints the new task id
  checkin <workerId> <taskId> [message]
  heartbeat <workerId> <message> [status]
  complete <workerId> <taskId> <summary>
  abandon <workerId> [taskId] [reason]
EOF
    ;;
esac
