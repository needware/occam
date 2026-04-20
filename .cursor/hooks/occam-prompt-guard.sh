#!/bin/bash
# occam — Cursor beforeSubmitPrompt hook
# Warns when user prompt is too long (likely pasted content instead of file path).
# Threshold: 3000 chars (~60 lines). Normal detailed prompts rarely exceed this.
# Output: permission + user_message (asks user to confirm)

input=$(cat)

prompt=$(echo "$input" | grep -o '"prompt":"[^"]*"' | head -1)
char_count=${#prompt}

if [ "$char_count" -eq 0 ]; then
  content_len=$(echo "$input" | wc -c | tr -d ' ')
  char_count=$content_len
fi

THRESHOLD=3000

if [ "$char_count" -gt "$THRESHOLD" ]; then
  printf '{"permission": "ask", "user_message": "[$] Prompt is %d chars. If you pasted file content, consider giving a file path instead — AI can grep what it needs, keeping context lean."}\n' "$char_count"
  exit 0
fi

echo '{"permission": "allow"}'
exit 0
