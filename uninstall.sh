#!/usr/bin/env bash
# occam uninstaller — removes hooks + rules. Skills removed via:
#   npx skills remove --agent <agent> --skill '*'
#
# Usage:
#   ./uninstall.sh                       # interactive
#   ./uninstall.sh claude
#   ./uninstall.sh cursor [project-dir]
#   ./uninstall.sh all [project-dir]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

uninstall_claude() {
  echo ">> Claude Code: removing hooks..."
  bash "$SCRIPT_DIR/hooks/uninstall.sh"
  echo
}

uninstall_cursor() {
  local dst="$1"
  echo ">> Cursor: removing rule + hooks from $dst"

  rm -f "$dst/.cursor/rules/occam.mdc"
  rm -f "$dst/.cursor/hooks/"occam-*.sh

  if [ -f "$dst/.cursor/hooks.json" ]; then
    node -e "
      const fs = require('fs');
      const p = '$dst/.cursor/hooks.json';
      const s = JSON.parse(fs.readFileSync(p, 'utf8'));
      if (s.hooks) {
        for (const event of Object.keys(s.hooks)) {
          s.hooks[event] = s.hooks[event].filter(
            h => !(h.command && h.command.includes('occam-'))
          );
          if (s.hooks[event].length === 0) delete s.hooks[event];
        }
        if (Object.keys(s.hooks).length === 0) delete s.hooks;
      }
      fs.writeFileSync(p, JSON.stringify(s, null, 2));
    "
    echo "   - occam entries removed from .cursor/hooks.json"
  fi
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
  claude|claude-code) uninstall_claude ;;
  cursor)             uninstall_cursor "$PROJECT" ;;
  all|both)           uninstall_claude; uninstall_cursor "$PROJECT" ;;
  *) echo "Unknown target: $TARGET" >&2; exit 1 ;;
esac

echo "Skills (if any) removed with: npx skills remove --agent <agent> --skill '*'"
echo "Done."
