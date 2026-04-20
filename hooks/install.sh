#!/usr/bin/env bash
# occam — install all hooks into Claude Code
set -euo pipefail

CLAUDE_DIR="$HOME/.claude"
HOOKS_DIR="$CLAUDE_DIR/hooks"
SETTINGS="$CLAUDE_DIR/settings.json"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

HOOK_FILES=(
  "occam-activate.js"
  "mode-tracker.js"
  "occam-config.js"
  "statusline.sh"
)

mkdir -p "$HOOKS_DIR"

for f in "${HOOK_FILES[@]}"; do
  cp "$SCRIPT_DIR/$f" "$HOOKS_DIR/$f"
  chmod +x "$HOOKS_DIR/$f"
done

echo "Hook files copied to $HOOKS_DIR"

# Initialize timestamp so statusline works from first session
echo "$(date +%s)000" > "$CLAUDE_DIR/.occam-last-active"

if [ ! -f "$SETTINGS" ]; then
  echo '{}' > "$SETTINGS"
fi

node -e "
const fs = require('fs');
const s = JSON.parse(fs.readFileSync('$SETTINGS', 'utf8'));

if (!s.hooks) s.hooks = {};

// SessionStart hook
if (!s.hooks.SessionStart) s.hooks.SessionStart = [];
if (!s.hooks.SessionStart.some(h => h.command && h.command.includes('occam'))) {
  s.hooks.SessionStart.push({
    type: 'command',
    command: 'node $HOOKS_DIR/occam-activate.js'
  });
  console.log('  + SessionStart hook registered');
}

// UserPromptSubmit hook
if (!s.hooks.UserPromptSubmit) s.hooks.UserPromptSubmit = [];
if (!s.hooks.UserPromptSubmit.some(h => h.command && h.command.includes('mode-tracker'))) {
  s.hooks.UserPromptSubmit.push({
    type: 'command',
    command: 'node $HOOKS_DIR/mode-tracker.js'
  });
  console.log('  + UserPromptSubmit hook registered');
}

// Statusline (don't overwrite existing)
if (!s.statusLine) {
  s.statusLine = {
    type: 'command',
    command: 'bash $HOOKS_DIR/statusline.sh'
  };
  console.log('  + Statusline configured (shows mode + cache age)');
} else {
  console.log('  ~ Statusline already configured (skipped)');
}

fs.writeFileSync('$SETTINGS', JSON.stringify(s, null, 2));
console.log('Done. Restart Claude Code to activate.');
"
