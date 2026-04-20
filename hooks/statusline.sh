#!/bin/bash
# occam — statusline badge for Claude Code
# Shows: terse mode + cache age indicator
#
# Cache age color coding:
#   Green  (< 30 min) — cache hot, safe to continue
#   Yellow (30-50 min) — cache warming, still OK
#   Red    (> 50 min)  — cache about to expire or expired
#
# Examples: [$:5m] [$:TERSE:12m] [$:ULTRA:47m] [$:52m!]

TIMESTAMP_FILE="$HOME/.claude/.occam-last-active"
FLAG_FILE="$HOME/.claude/.occam-active"

# Calculate cache age
AGE_STR=""
if [ -f "$TIMESTAMP_FILE" ]; then
  LAST=$(cat "$TIMESTAMP_FILE" 2>/dev/null)
  if [ -n "$LAST" ]; then
    NOW=$(date +%s000)
    DIFF_MS=$((NOW - LAST))
    DIFF_MIN=$((DIFF_MS / 60000))

    if [ "$DIFF_MIN" -gt 50 ]; then
      # Red — cache about to expire or expired
      AGE_STR="\033[38;5;196m${DIFF_MIN}m!\033[0m"
    elif [ "$DIFF_MIN" -gt 30 ]; then
      # Yellow — warming
      AGE_STR="\033[38;5;220m${DIFF_MIN}m\033[0m"
    else
      # Green — hot
      AGE_STR="\033[38;5;28m${DIFF_MIN}m\033[0m"
    fi
  fi
fi

# Build badge
MODE=""
if [ -f "$FLAG_FILE" ]; then
  MODE=$(cat "$FLAG_FILE" 2>/dev/null)
fi

if [ -n "$MODE" ] && [ "$MODE" != "full" ]; then
  SUFFIX=$(echo "$MODE" | tr '[:lower:]' '[:upper:]')
  if [ -n "$AGE_STR" ]; then
    printf '\033[38;5;28m[$:%s:\033[0m%b\033[38;5;28m]\033[0m' "$SUFFIX" "$AGE_STR"
  else
    printf '\033[38;5;28m[$:%s]\033[0m' "$SUFFIX"
  fi
elif [ -n "$MODE" ]; then
  # full mode
  if [ -n "$AGE_STR" ]; then
    printf '\033[38;5;28m[$:TERSE:\033[0m%b\033[38;5;28m]\033[0m' "$AGE_STR"
  else
    printf '\033[38;5;28m[$:TERSE]\033[0m'
  fi
else
  # No terse mode, just show cache age
  if [ -n "$AGE_STR" ]; then
    printf '\033[38;5;28m[$:\033[0m%b\033[38;5;28m]\033[0m' "$AGE_STR"
  else
    printf '\033[38;5;28m[$]\033[0m'
  fi
fi
