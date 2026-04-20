#!/bin/bash
# occam — Cursor postToolUse hook (matcher: Read)
# Increments file read counter; emits additional_context when threshold exceeded.
# Output: additional_context (injected into conversation after tool result)

cat > /dev/null  # must consume stdin — tool_output can be huge

READS_FILE="/tmp/.occam-cursor-reads"
READ_THRESHOLD=10

COUNT=0
if [ -f "$READS_FILE" ]; then
  COUNT=$(cat "$READS_FILE" 2>/dev/null)
  COUNT=${COUNT:-0}
fi

NEW_COUNT=$(( COUNT + 1 ))
echo "$NEW_COUNT" > "$READS_FILE" 2>/dev/null

if [ "$NEW_COUNT" -gt "$READ_THRESHOLD" ]; then
  echo "0" > "$READS_FILE" 2>/dev/null
  printf '{"additional_context": "[$] %d files read this session. Use grep instead of Read for remaining lookups."}\n' "$NEW_COUNT"
  exit 0
fi

echo '{}'
exit 0
