#!/bin/bash
# occam — Cursor afterAgentResponse hook
# Only updates activity timestamp. This hook has NO supported output fields.

input=$(cat)  # must consume stdin

TIMESTAMP_FILE="/tmp/.occam-cursor-last-active"
date +%s > "$TIMESTAMP_FILE" 2>/dev/null

echo '{}'
exit 0
