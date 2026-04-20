#!/usr/bin/env node
// occam — Claude Code SessionStart hook
//
// Runs on every session start:
//   1. Checks last activity timestamp — warns if cache likely expired (idle > 1h)
//   2. Checks settings.json for missing cost optimizations
//   3. Activates terse mode if configured
//   4. Detects missing statusline config
//
// Silent-fails on all errors — never blocks session start.

const fs = require('fs');
const path = require('path');
const os = require('os');
const { getDefaultMode } = require('./occam-config');

const claudeDir = path.join(os.homedir(), '.claude');
const flagPath = path.join(claudeDir, '.occam-active');
const settingsPath = path.join(claudeDir, 'settings.json');
const timestampPath = path.join(claudeDir, '.occam-last-active');

let output = '';

// --- Part 1: Cache staleness detection ---

try {
  if (fs.existsSync(timestampPath)) {
    const lastActive = parseInt(fs.readFileSync(timestampPath, 'utf8'), 10);
    const now = Date.now();
    const idleMinutes = Math.round((now - lastActive) / 60000);

    if (idleMinutes > 60) {
      const hours = Math.floor(idleMinutes / 60);
      const mins = idleMinutes % 60;
      const elapsed = hours > 0 ? hours + 'h' + (mins > 0 ? mins + 'm' : '') : mins + 'm';
      output += 'OCCAM SESSION WARNING: Last activity was ' + elapsed + ' ago. ' +
        'Prompt cache (TTL=1h) is almost certainly expired. ' +
        'Continuing this session will trigger a full-price context rebuild. ' +
        'If your task has changed, start a NEW session instead — it costs the same and gives you a clean context. ' +
        'If same task, continue — the rebuild is unavoidable either way.\n\n';
    } else if (idleMinutes > 45) {
      output += 'OCCAM: Idle ' + idleMinutes + 'min. Cache expires at 60min. ' +
        'This message refreshed the timer. Keep working or wrap up soon.\n\n';
    }
  }
} catch (e) {}

// Write fresh timestamp — session start counts as activity
try {
  fs.mkdirSync(claudeDir, { recursive: true });
  fs.writeFileSync(timestampPath, String(Date.now()));
} catch (e) {}

// --- Part 2: Config audit ---

let settings = {};
try {
  settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
} catch (e) {}

const issues = [];
const env = settings.env || {};

if (!env.CLAUDE_CODE_AUTO_COMPACT_WINDOW) {
  issues.push('AUTO_COMPACT_WINDOW not set — context can grow unbounded. Recommend: "200000"');
}
const compactVal = parseInt(env.CLAUDE_CODE_AUTO_COMPACT_WINDOW, 10);
if (compactVal && compactVal > 400000) {
  issues.push('AUTO_COMPACT_WINDOW=' + compactVal + ' is high — cache misses at this size are expensive');
}
if (env.CLAUDE_CODE_DISABLE_1M_CONTEXT !== '1') {
  issues.push('1M context enabled — most tasks fit in 80-120K. Disable to avoid catastrophic cache misses');
}
const deny = (settings.permissions && settings.permissions.deny) || [];
if (deny.length === 0) {
  issues.push('No permissions.deny — model may scan node_modules/build artifacts, wasting tokens');
}

if (issues.length > 0) {
  output += 'OCCAM CONFIG: ' + issues.length + ' optimization' + (issues.length > 1 ? 's' : '') + ' available.\n';
  issues.forEach((issue, i) => {
    output += '  ' + (i + 1) + '. ' + issue + '\n';
  });
  output += 'Run /oc audit for full report + auto-fix.\n\n';
}

// --- Part 3: Terse mode activation ---

const mode = getDefaultMode();

if (mode === 'off') {
  try { fs.unlinkSync(flagPath); } catch (e) {}
  if (output) {
    process.stdout.write(output.trim());
  } else {
    process.stdout.write('OK');
  }
  process.exit(0);
}

try {
  fs.mkdirSync(path.dirname(flagPath), { recursive: true });
  fs.writeFileSync(flagPath, mode);
} catch (e) {}

const INDEPENDENT_MODES = new Set(['commit', 'review']);
if (INDEPENDENT_MODES.has(mode)) {
  output += 'WS TERSE MODE: ' + mode + '. Behavior defined by /oc ' + mode + ' skill.';
  process.stdout.write(output);
  process.exit(0);
}

const modeLabel = mode;

let skillContent = '';
try {
  skillContent = fs.readFileSync(
    path.join(__dirname, '..', 'skills', 'terse', 'SKILL.md'), 'utf8'
  );
} catch (e) {}

if (skillContent) {
  const body = skillContent.replace(/^---[\s\S]*?---\s*/, '');
  const filtered = body.split('\n').reduce((acc, line) => {
    const tableRowMatch = line.match(/^\|\s*\*\*(\S+?)\*\*\s*\|/);
    if (tableRowMatch) {
      if (tableRowMatch[1] === modeLabel) acc.push(line);
      return acc;
    }
    const exampleMatch = line.match(/^- (\S+?):\s/);
    if (exampleMatch) {
      if (exampleMatch[1] === modeLabel) acc.push(line);
      return acc;
    }
    acc.push(line);
    return acc;
  }, []);
  output += 'WS TERSE MODE ACTIVE — level: ' + modeLabel + '\n\n' + filtered.join('\n');
} else {
  output +=
    'WS TERSE MODE ACTIVE — level: ' + modeLabel + '\n\n' +
    'Respond terse. All technical substance stay. Only fluff die.\n\n' +
    '## Persistence\n\n' +
    'ACTIVE EVERY RESPONSE. No revert after many turns. Off only: "stop terse" / "normal mode" / /oc off.\n\n' +
    'Current level: **' + modeLabel + '**. Switch: /oc terse lite|full|ultra.\n\n' +
    '## Rules\n\n' +
    'Drop: articles (a/an/the), filler (just/really/basically/actually/simply), pleasantries, hedging. ' +
    'Fragments OK. Short synonyms. Technical terms exact. Code blocks unchanged.\n\n' +
    'Pattern: [thing] [action] [reason]. [next step].\n\n' +
    '## Auto-Clarity\n\n' +
    'Drop terse for: security warnings, irreversible actions, user confused. Resume after.\n\n' +
    '## Boundaries\n\n' +
    'Code/commits/PRs: write normal. "stop terse" or "normal mode": revert.';
}

// --- Part 4: Statusline nudge ---

try {
  if (!settings.statusLine) {
    const scriptPath = path.join(__dirname, 'statusline.sh');
    const command = 'bash "' + scriptPath + '"';
    const snippet = '"statusLine": { "type": "command", "command": ' + JSON.stringify(command) + ' }';
    output += '\n\nSTATUSLINE SETUP AVAILABLE: Shows mode + cache age (e.g. [$:32m], [$:TERSE:5m]). ' +
      'Add to ~/.claude/settings.json: ' + snippet;
  }
} catch (e) {}

process.stdout.write(output);
