#!/bin/bash
# occam — Cursor sessionStart hook
# Checks idle time + rules bloat on every new session.
# Outputs JSON with agent_message for context injection.

STATE_DIR="/tmp"
TIMESTAMP_FILE="$STATE_DIR/.occam-cursor-last-active"
READS_FILE="$STATE_DIR/.occam-cursor-reads"
RULES_DIR=".cursor/rules"

cat > /dev/null  # consume stdin

messages=()

# --- Idle detection ---
if [ -f "$TIMESTAMP_FILE" ]; then
  LAST=$(cat "$TIMESTAMP_FILE" 2>/dev/null)
  NOW=$(date +%s)
  if [ -n "$LAST" ]; then
    DIFF=$(( NOW - LAST ))
    IDLE_MIN=$(( DIFF / 60 ))

    if [ "$IDLE_MIN" -gt 60 ]; then
      HOURS=$(( IDLE_MIN / 60 ))
      MINS=$(( IDLE_MIN % 60 ))
      if [ "$HOURS" -gt 0 ]; then
        ELAPSED="${HOURS}h${MINS}m"
      else
        ELAPSED="${MINS}m"
      fi
      messages+=("OCCAM: Last activity was ${ELAPSED} ago. Context is stale. If your task changed, start a NEW session for a clean context.")
    elif [ "$IDLE_MIN" -gt 45 ]; then
      messages+=("OCCAM: Idle ${IDLE_MIN}min. Context aging — wrap up current task or continue to keep it fresh.")
    fi
  fi
fi

# Write fresh timestamp
date +%s > "$TIMESTAMP_FILE" 2>/dev/null

# Reset read counter
echo "0" > "$READS_FILE" 2>/dev/null

# --- Rules bloat check ---
if [ -d "$RULES_DIR" ]; then
  TOTAL_LINES=0
  for f in "$RULES_DIR"/*.mdc; do
    [ -f "$f" ] || continue
    LINES=$(wc -l < "$f" 2>/dev/null)
    TOTAL_LINES=$(( TOTAL_LINES + LINES ))
  done

  if [ "$TOTAL_LINES" -gt 200 ]; then
    messages+=("OCCAM: .cursor/rules/ total ${TOTAL_LINES} lines (recommended ≤200). Rules load every request — move rare content to skills.")
  fi
fi

# --- Output ---
if [ ${#messages[@]} -eq 0 ]; then
  echo '{}'
  exit 0
fi

COMBINED=""
for msg in "${messages[@]}"; do
  if [ -n "$COMBINED" ]; then
    COMBINED="$COMBINED\n$msg"
  else
    COMBINED="$msg"
  fi
done

printf '{"additional_context": "%s"}' "$COMBINED"
exit 0
