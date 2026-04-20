#!/usr/bin/env node
/*
 * Narration track builder for occam-promo.
 *
 *   node narrate.mjs                              # EN narration only
 *   LANG_CODE=zh node narrate.mjs                 # ZH narration
 *   BED=bgm.mp3 node narrate.mjs                  # mix a music bed under narration
 *   BED=bgm.mp3 BED_VOL=0.18 node narrate.mjs     # quieter bed
 *   NARR_VOL=1.1 node narrate.mjs                 # louder narration
 *
 * Inputs:  narration.json (lines with `at` timestamps)
 *          optional music bed via BED env
 * Output:  occam-audio{-zh}.wav  (40s, ready for record.mjs)
 *
 * Then mux into MP4:
 *   BGM=occam-audio.wav node record.mjs
 *   BGM=occam-audio-zh.wav LANG_CODE=zh node record.mjs
 *
 * TTS engine: macOS `say` (zero setup). List voices with `say -v ?`.
 * Swap engines by editing the `tts()` function below.
 */
import { readFileSync, mkdirSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LANG = (process.env.LANG_CODE || process.env.LANG || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
const SUFFIX = LANG === 'zh' ? '-zh' : '';

const DURATION = 40.0;
const NARR_VOL = parseFloat(process.env.NARR_VOL || '1.0');
const BED_VOL  = parseFloat(process.env.BED_VOL  || '0.22');
const BED = process.env.BED ? resolve(__dirname, process.env.BED) : null;

const SCRIPT_PATH = resolve(__dirname, 'narration.json');
const OUT  = resolve(__dirname, `occam-audio${SUFFIX}.wav`);
const WORK = resolve(__dirname, `narration-work${SUFFIX}`);

const script = JSON.parse(readFileSync(SCRIPT_PATH, 'utf8'))[LANG];
if (!script) { console.error(`No narration block for lang=${LANG}`); process.exit(1); }

if (existsSync(WORK)) rmSync(WORK, { recursive: true });
mkdirSync(WORK);

/* ---------- 1. TTS every line ----------
 *
 * Engines (select via `engine` field in narration.json or TTS env):
 *   - say       : macOS built-in (default). Voices: Samantha, Tingting, ...
 *   - edge-tts  : Microsoft Edge neural voices (FREE, much better quality).
 *                 Install: `pip install edge-tts` or `pipx install edge-tts`.
 *                 Voices: zh-CN-XiaoxiaoNeural, zh-CN-YunxiNeural,
 *                         en-US-AriaNeural, en-US-GuyNeural, ...
 *   - openai    : OpenAI tts-1-hd (needs OPENAI_API_KEY). Not wired yet —
 *                 add a branch below if you want it.
 */

const ENGINE = (process.env.TTS || script.engine || 'say').toLowerCase();

function ttsSay(text, outPath /* .aiff */) {
  const args = ['-v', script.voice];
  if (script.rate) args.push('-r', String(script.rate));
  args.push('-o', outPath, text);
  return spawnSync('say', args, { stdio: 'inherit' });
}

function ttsEdge(text, outPath /* .mp3 */) {
  // argparse trips on negative values like "-5%" unless joined with "=".
  const args = ['--voice', script.voice, '--text', text, '--write-media', outPath];
  if (script.rate)   args.push(`--rate=${script.rate}`);     // e.g. "-10%", "+5%"
  if (script.pitch)  args.push(`--pitch=${script.pitch}`);   // e.g. "-2Hz"
  if (script.volume) args.push(`--volume=${script.volume}`); // e.g. "+20%"
  return spawnSync('edge-tts', args, { stdio: 'inherit' });
}

const engines = {
  'say':      { ext: 'aiff', run: ttsSay  },
  'edge':     { ext: 'mp3',  run: ttsEdge },
  'edge-tts': { ext: 'mp3',  run: ttsEdge },
};

const engineSpec = engines[ENGINE];
if (!engineSpec) { console.error(`Unknown TTS engine: ${ENGINE}`); process.exit(1); }

function tts(text, outPath) {
  const r = engineSpec.run(text, outPath);
  if (r.status !== 0) {
    console.error(`${ENGINE} failed for: ${text}`);
    if (ENGINE.startsWith('edge')) console.error('Install: pip install edge-tts  (or: pipx install edge-tts)');
    process.exit(1);
  }
}

function probeDuration(path) {
  const r = spawnSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', path,
  ], { encoding: 'utf8' });
  return parseFloat(r.stdout.trim()) || 0;
}

console.log(`Synthesizing ${script.lines.length} lines via ${ENGINE} (${LANG}, voice=${script.voice})...`);
const clips = [];
for (let i = 0; i < script.lines.length; i++) {
  const ln = script.lines[i];
  const out = `${WORK}/line${String(i).padStart(2, '0')}.${engineSpec.ext}`;
  tts(ln.text, out);
  const dur = probeDuration(out);
  clips.push({ ...ln, path: out, dur });
}

/* ---------- 2. Timing sanity check ---------- */

console.log('\nTiming report:');
console.log('   at      dur   end   | text');
console.log('  ------  -----  -----  ------------------------------------');
for (let i = 0; i < clips.length; i++) {
  const c = clips[i];
  const next = clips[i + 1];
  const end = c.at + c.dur;
  const gap = next ? next.at - end : DURATION - end;
  const warn = gap < 0 ? '  ⚠ overlaps next by ' + (-gap).toFixed(2) + 's' : '';
  console.log(`  ${c.at.toFixed(2).padStart(5)}  ${c.dur.toFixed(2).padStart(5)}  ${end.toFixed(2).padStart(5)}  | ${c.text}${warn}`);
}
console.log('');

/* ---------- 3. Assemble audio track with ffmpeg ---------- */

const inputs = [];
clips.forEach(c => inputs.push('-i', c.path));

const filters = [];
clips.forEach((c, i) => {
  const ms = Math.round(c.at * 1000);
  filters.push(`[${i}:a]adelay=${ms}|${ms},volume=${NARR_VOL}[v${i}]`);
});

const narrMix = clips.map((_, i) => `[v${i}]`).join('') +
  `amix=inputs=${clips.length}:duration=longest:normalize=0,` +
  `apad=whole_dur=${DURATION}[narr]`;
filters.push(narrMix);

let finalLabel = '[narr]';
if (BED) {
  if (!existsSync(BED)) {
    console.warn('⚠ BED file not found:', BED, '— skipping music bed');
  } else {
    const bedIdx = clips.length;
    inputs.push('-i', BED);
    filters.push(`[${bedIdx}:a]volume=${BED_VOL},apad=whole_dur=${DURATION}[bed]`);
    filters.push(`[bed][narr]amix=inputs=2:duration=first:normalize=0[out]`);
    finalLabel = '[out]';
  }
}

const args = [
  '-y', ...inputs,
  '-filter_complex', filters.join(';'),
  '-map', finalLabel,
  '-t', String(DURATION),
  '-ar', '48000', '-ac', '2',
  OUT,
];

console.log('mixing narration track...');
const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
if (r.status !== 0) { console.error('ffmpeg failed'); process.exit(1); }

rmSync(WORK, { recursive: true });

console.log('\n✔', OUT);
console.log('\nNext:');
console.log(`  BGM=${OUT}${LANG === 'zh' ? ' LANG_CODE=zh' : ''} node record.mjs`);
