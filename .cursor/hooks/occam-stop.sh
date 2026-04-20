#!/bin/bash
# occam — Cursor stop hook
# Warns when context is large. If cache is still hot (active recently),
# only flags size — does NOT suggest new session (continuing is cheaper).
# Output: followup_message (auto-submits as next user message)

input=$(cat)

input_tokens=$(echo "$input" | grep -o '"input_tokens":[0-9]*' | grep -o '[0-9]*$')
input_tokens=${input_tokens:-0}
loop_count=$(echo "$input" | grep -o '"loop_count":[0-9]*' | grep -o '[0-9]*$')
loop_count=${loop_count:-0}

if [ "$loop_count" -ne 0 ] || [ "$input_tokens" -le 1000000 ]; then
  echo '{}'
  exit 0
fi

TIMESTAMP_FILE="/tmp/.occam-cursor-last-active"
IDLE_MIN=0
if [ -f "$TIMESTAMP_FILE" ]; then
  LAST=$(cat "$TIMESTAMP_FILE" 2>/dev/null)
  NOW=$(date +%s)
  [ -n "$LAST" ] && IDLE_MIN=$(( (NOW - LAST) / 60 ))
fi

if [ "$IDLE_MIN" -gt 30 ]; then
  printf '{"followup_message": "Context is %d tokens and cache is cold (%dmin idle). Start a new session to avoid full-price re-read."}\n' "$input_tokens" "$IDLE_MIN"
else
  printf '{"followup_message": "[$] Context is %d tokens. Cache is still hot — continuing is cheaper than a new session. Consider /compact if available."}\n' "$input_tokens"
fi
exit 0
