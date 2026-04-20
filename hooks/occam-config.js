#!/usr/bin/env node
// occam — shared configuration resolver
//
// Resolution order for default terse mode:
//   1. OCCAM_DEFAULT_MODE environment variable
//   2. Config file defaultMode field:
//      - $XDG_CONFIG_HOME/occam/config.json (any platform, if set)
//      - ~/.config/occam/config.json (macOS / Linux fallback)
//      - %APPDATA%\occam\config.json (Windows fallback)
//   3. 'off' (terse mode disabled by default — opt-in)

const fs = require('fs');
const path = require('path');
const os = require('os');

const VALID_MODES = [
  'off', 'lite', 'full', 'ultra',
  'commit', 'review'
];

function getConfigDir() {
  if (process.env.XDG_CONFIG_HOME) {
    return path.join(process.env.XDG_CONFIG_HOME, 'occam');
  }
  if (process.platform === 'win32') {
    return path.join(
      process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
      'occam'
    );
  }
  return path.join(os.homedir(), '.config', 'occam');
}

function getConfigPath() {
  return path.join(getConfigDir(), 'config.json');
}

function getDefaultMode() {
  const envMode = process.env.OCCAM_DEFAULT_MODE;
  if (envMode && VALID_MODES.includes(envMode.toLowerCase())) {
    return envMode.toLowerCase();
  }

  try {
    const configPath = getConfigPath();
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (config.defaultMode && VALID_MODES.includes(config.defaultMode.toLowerCase())) {
      return config.defaultMode.toLowerCase();
    }
  } catch (e) {}

  return 'off';
}

module.exports = { getDefaultMode, getConfigDir, getConfigPath, VALID_MODES };
