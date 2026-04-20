#!/usr/bin/env bash
# occam installer — installs hooks + rules that `npx skills` cannot handle.
# Skills are installed separately via:  npx skills add <repo>/occam -a <agent>
#
# Usage:
#   ./install.sh                       # interactive: pick targets
#   ./install.sh claude                # Claude Code hooks only
#   ./install.sh cursor [project-dir]  # Cursor rule + hooks (default: $PWD)
#   ./install.sh all [project-dir]     # both
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

install_claude() {
  echo ">> Claude Code: installing hooks..."
  bash "$SCRIPT_DIR/hooks/install.sh"
  echo
  echo "   Skills not installed. Run:"
  echo "     npx skills add <repo>/occam -a claude-code"
  echo
}

install_cursor() {
  local dst="$1"
  if [ ! -d "$dst" ]; then
    echo "Error: project dir not found: $dst" >&2
    exit 1
  fi
  echo ">> Cursor: installing rule + hooks to $dst"

  mkdir -p "$dst/.cursor/rules" "$dst/.cursor/hooks"

  cp "$SCRIPT_DIR/.cursor/rules/occam.mdc" "$dst/.cursor/rules/occam.mdc"
  echo "   + rule:  .cursor/rules/occam.mdc"

  cp "$SCRIPT_DIR/.cursor/hooks/"occam-*.sh "$dst/.cursor/hooks/"
  chmod +x "$dst/.cursor/hooks/"occam-*.sh
  echo "   + hooks: .cursor/hooks/occam-*.sh"

  if [ -f "$dst/.cursor/hooks.json" ]; then
    node -e "
      const fs = require('fs');
      const src = JSON.parse(fs.readFileSync('$SCRIPT_DIR/.cursor/hooks.json', 'utf8'));
      const dst = JSON.parse(fs.readFileSync('$dst/.cursor/hooks.json', 'utf8'));
      dst.hooks = dst.hooks || {};
      for (const [event, entries] of Object.entries(src.hooks || {})) {
        dst.hooks[event] = dst.hooks[event] || [];
        for (const e of entries) {
          const key = JSON.stringify(e);
          if (!dst.hooks[event].some(x => JSON.stringify(x) === key)) {
            dst.hooks[event].push(e);
          }
        }
      }
      fs.writeFileSync('$dst/.cursor/hooks.json', JSON.stringify(dst, null, 2));
    "
    echo "   ~ merged into existing .cursor/hooks.json"
  else
    cp "$SCRIPT_DIR/.cursor/hooks.json" "$dst/.cursor/hooks.json"
    echo "   + .cursor/hooks.json"
  fi
  echo
  echo "   Skills not installed. Run:"
  echo "     npx skills add <repo>/occam -a cursor"
  echo
}

TARGET="${1:-}"
if [ -z "$TARGET" ]; then
  echo "Target? [1] claude  [2] cursor  [3] both"
  read -rp "> " choice
  case "$choice" in
    1) TARGET=claude ;;
    2) TARGET=cursor ;;
    3) TARGET=all ;;
    *) echo "Abort."; exit 1 ;;
  esac
fi

PROJECT="${2:-$PWD}"

case "$TARGET" in
  claude|claude-code) install_claude ;;
  cursor)             install_cursor "$PROJECT" ;;
  all|both)           install_claude; install_cursor "$PROJECT" ;;
  *) echo "Unknown target: $TARGET" >&2; exit 1 ;;
esac

echo "Done."
