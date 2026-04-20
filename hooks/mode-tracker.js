#!/usr/bin/env node
// occam — UserPromptSubmit hook
//
// Runs on every user message:
//   1. Updates last-active timestamp (for cache staleness tracking)
//   2. Tracks /oc commands and writes mode to flag file

const fs = require('fs');
const path = require('path');
const os = require('os');
const { getDefaultMode } = require('./occam-config');

const claudeDir = path.join(os.homedir(), '.claude');
const flagPath = path.join(claudeDir, '.occam-active');
const timestampPath = path.join(claudeDir, '.occam-last-active');

let input = '';
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  // Always update timestamp — every user message is activity
  try {
    fs.mkdirSync(claudeDir, { recursive: true });
    fs.writeFileSync(timestampPath, String(Date.now()));
  } catch (e) {}

  try {
    const data = JSON.parse(input);
    const prompt = (data.prompt || '').trim().toLowerCase();

    // --- /oc command handling ---
    if (prompt.startsWith('/oc')) {
      const parts = prompt.split(/\s+/);
      const cmd = parts[1] || '';
      const arg = parts[2] || '';

      let mode = null;

      if (cmd === 'commit') {
        mode = 'commit';
      } else if (cmd === 'review') {
        mode = 'review';
      } else if (cmd === 'terse') {
        if (arg === 'lite') mode = 'lite';
        else if (arg === 'ultra') mode = 'ultra';
        else mode = 'full';
      } else if (cmd === 'off') {
        mode = 'off';
      } else if (cmd === '' || cmd === 'help' || cmd === 'audit' || cmd === 'discipline') {
        mode = null;
      } else {
        mode = getDefaultMode();
      }

      if (mode && mode !== 'off') {
        fs.mkdirSync(path.dirname(flagPath), { recursive: true });
        fs.writeFileSync(flagPath, mode);
      } else if (mode === 'off') {
        try { fs.unlinkSync(flagPath); } catch (e) {}
      }
    }

    // --- Deactivation detection ---
    if (/\b(stop terse|normal mode|oc off)\b/i.test(prompt)) {
      try { fs.unlinkSync(flagPath); } catch (e) {}
    }
  } catch (e) {}
});
