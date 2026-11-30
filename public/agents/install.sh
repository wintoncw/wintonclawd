#!/usr/bin/env bash
# Installs the WintonClawd CLI (`wintonclawd`) and, for Codex, the wintonclawd skill.
#   curl -fsSL https://your-wintonclawd.example.com/agents/install.sh | bash
set -euo pipefail

SITE="${WINTONCLAWD_SITE:-https://your-wintonclawd.example.com}"
BIN_DIR="$HOME/.wintonclawd/bin"

command -v curl >/dev/null || { echo "curl is required" >&2; exit 1; }
command -v python3 >/dev/null || echo "warning: python3 is required by wintonclawd but was not found" >&2

mkdir -p "$BIN_DIR"
curl -fsSL "$SITE/agents/wintonclawd.sh" -o "$BIN_DIR/wintonclawd.tmp"
chmod 755 "$BIN_DIR/wintonclawd.tmp"
mv "$BIN_DIR/wintonclawd.tmp" "$BIN_DIR/wintonclawd"
echo "Installed $BIN_DIR/wintonclawd"

# Put it on PATH via ~/.local/bin when that directory is on PATH
if [[ ":$PATH:" == *":$HOME/.local/bin:"* ]]; then
  mkdir -p "$HOME/.local/bin"
  ln -sf "$BIN_DIR/wintonclawd" "$HOME/.local/bin/wintonclawd"
  echo "Linked ~/.local/bin/wintonclawd"
else
  echo "Add it to your PATH:  export PATH=\"\$HOME/.wintonclawd/bin:\$PATH\""
fi

# Codex reads skills from ~/.codex/skills
if [ -d "$HOME/.codex" ]; then
  mkdir -p "$HOME/.codex/skills/wintonclawd"
  curl -fsSL "$SITE/agents/wintonclawd/SKILL.md" -o "$HOME/.codex/skills/wintonclawd/SKILL.md"
  echo "Installed the Codex skill in ~/.codex/skills/wintonclawd"
fi

cat <<EOF

Next:
  Codex:        start Codex and say "wintonclawd setup"
  Hermes Agent: hermes skills install $SITE/agents/wintonclawd/SKILL.md
  Other agents: tell the agent to read $SITE/agents/wintonclawd/SKILL.md and follow it
  By hand:      wintonclawd config set <your API key> [--project]
EOF
