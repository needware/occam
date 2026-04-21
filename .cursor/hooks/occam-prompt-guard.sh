#!/bin/bash
# occam — Cursor beforeSubmitPrompt hook
# When prompt is too long (likely pasted content), save it to a workspace temp
# file and ask the user to @-reference that file instead, keeping context lean.
#
# Schema: beforeSubmitPrompt only supports {continue: bool, user_message}.
# "ask" is NOT supported here — we hard-block and offer bypass options.

set -u

input=$(cat)

# --- Parse prompt (prefer jq, fallback to python3, then naive grep) ---
extract_prompt() {
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$input" | jq -r '.prompt // empty' 2>/dev/null
  elif command -v python3 >/dev/null 2>&1; then
    printf '%s' "$input" | python3 -c 'import json,sys
try: print(json.load(sys.stdin).get("prompt",""), end="")
except: pass' 2>/dev/null
  else
    printf '%s' "$input" | grep -o '"prompt":"[^"]*"' | head -1
  fi
}

prompt=$(extract_prompt)
char_count=${#prompt}

# --- Bypass options ---
THRESHOLD="${OCCAM_PROMPT_THRESHOLD:-3000}"
BYPASS_MARKER="[occam:allow-long]"
BYPASS_FILE="$HOME/.occam-allow-long"

if [ "${OCCAM_PROMPT_GUARD:-}" = "off" ] \
   || [ -f "$BYPASS_FILE" ] \
   || printf '%s' "$prompt" | grep -qF "$BYPASS_MARKER"; then
  echo '{"continue": true}'
  exit 0
fi

if [ "$char_count" -le "$THRESHOLD" ]; then
  echo '{"continue": true}'
  exit 0
fi

# --- Over threshold: dump prompt to workspace temp file ---
# Hook runs with cwd = workspace root. Save under .occam/pasted/ so user can
# @-reference it directly.
dump_dir=".occam/pasted"
mkdir -p "$dump_dir" 2>/dev/null || true

ts=$(date +%Y%m%d-%H%M%S)
file_path="$dump_dir/prompt-$ts.md"

printf '%s' "$prompt" > "$file_path" 2>/dev/null

# Ensure .occam/ is gitignored (add once, idempotent)
gi=".gitignore"
if [ -f "$gi" ] && ! grep -qxF ".occam/" "$gi" 2>/dev/null; then
  printf '\n.occam/\n' >> "$gi"
fi

# JSON-escape the file path for user_message (handles spaces etc.)
escape_json() {
  python3 -c 'import json,sys; print(json.dumps(sys.argv[1])[1:-1], end="")' "$1" 2>/dev/null \
    || printf '%s' "$1"
}
esc_path=$(escape_json "$file_path")

msg="[occam] Prompt is ${char_count} chars (threshold ${THRESHOLD}). Content saved to:\\n\\n  ${esc_path}\\n\\nRewrite your prompt and reference it with @${esc_path}, e.g.:\\n\\n  Please review @${esc_path} and summarize.\\n\\nBypass options:\\n  • append ${BYPASS_MARKER} to this prompt (single use)\\n  • touch ~/.occam-allow-long (persistent)\\n  • OCCAM_PROMPT_GUARD=off (session-wide)\\n  • OCCAM_PROMPT_THRESHOLD=N (raise limit)"

printf '{"continue": false, "user_message": "%s"}\n' "$msg"
exit 0
