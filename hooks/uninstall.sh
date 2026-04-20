#!/usr/bin/env bash
# occam — uninstall all hooks from Claude Code
set -euo pipefail

CLAUDE_DIR="$HOME/.claude"
HOOKS_DIR="$CLAUDE_DIR/hooks"
SETTINGS="$CLAUDE_DIR/settings.json"

HOOK_FILES=(
  "occam-activate.js"
  "mode-tracker.js"
  "occam-config.js"
  "statusline.sh"
)

for f in "${HOOK_FILES[@]}"; do
  rm -f "$HOOKS_DIR/$f"
done

rm -f "$CLAUDE_DIR/.occam-active"
rm -f "$CLAUDE_DIR/.occam-last-active"

echo "Hook files and state files removed."

if [ ! -f "$SETTINGS" ]; then
  echo "No settings.json found. Done."
  exit 0
fi

node -e "
const fs = require('fs');
const s = JSON.parse(fs.readFileSync('$SETTINGS', 'utf8'));

if (s.hooks) {
  if (s.hooks.SessionStart) {
    s.hooks.SessionStart = s.hooks.SessionStart.filter(
      h => !(h.command && h.command.includes('occam'))
    );
    if (s.hooks.SessionStart.length === 0) delete s.hooks.SessionStart;
  }
  if (s.hooks.UserPromptSubmit) {
    s.hooks.UserPromptSubmit = s.hooks.UserPromptSubmit.filter(
      h => !(h.command && h.command.includes('mode-tracker'))
    );
    if (s.hooks.UserPromptSubmit.length === 0) delete s.hooks.UserPromptSubmit;
  }
  if (Object.keys(s.hooks).length === 0) delete s.hooks;
}

if (s.statusLine && s.statusLine.command && s.statusLine.command.includes('statusline.sh')) {
  delete s.statusLine;
  console.log('  - Statusline removed');
}

fs.writeFileSync('$SETTINGS', JSON.stringify(s, null, 2));
console.log('Done. occam hooks uninstalled.');
"
