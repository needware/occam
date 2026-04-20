#!/bin/bash
# occam — Cursor preCompact hook
# Notifies user when context window is being compacted.
# Input fields: trigger, context_usage_percent, context_tokens, context_window_size,
#               message_count, messages_to_compact, is_first_compaction

input=$(cat)  # consumes stdin

usage=$(echo "$input" | grep -o '"context_usage_percent":[0-9.]*' | grep -o '[0-9.]*$')
tokens=$(echo "$input" | grep -o '"context_tokens":[0-9]*' | grep -o '[0-9]*$')
trigger=$(echo "$input" | grep -o '"trigger":"[^"]*"' | grep -o '[^"]*"$' | tr -d '"')
is_first=$(echo "$input" | grep -o '"is_first_compaction":[a-z]*' | grep -o '[a-z]*$')

if [ "$is_first" = "true" ]; then
  first_note=" (首次压缩)"
else
  first_note=""
fi

msg="[\$] Context 已使用 ${usage}% (${tokens} tokens)，正在自动压缩${first_note}。压缩后建议评估是否开启新 session。"

printf '{"user_message": "%s"}' "$msg"
exit 0
