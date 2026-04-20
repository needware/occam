#!/usr/bin/env node
/*
 * Frame-perfect recorder for occam-promo.html
 *
 *   npx playwright install chromium      # once
 *   node record.mjs                       # writes frames/ + .gif + .mp4
 *
 *   LANG_CODE=zh node record.mjs          # Chinese variant
 *   FORMAT=gif node record.mjs            # skip MP4
 *   FORMAT=mp4 node record.mjs            # skip GIF
 *   BGM=bgm.mp3 node record.mjs           # mix background music into MP4
 *
 * Strategy: headless Chromium at 1920x1080, pause playback, manually
 * drive currentTime via a hook exposed by the page, screenshot each frame,
 * then ffmpeg the PNG sequence into a palette-optimized GIF and an H.264 MP4.
 */
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LANG = (process.env.LANG_CODE || process.env.LANG || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
const SUFFIX = LANG === 'zh' ? '-zh' : '';
const FORMAT = (process.env.FORMAT || 'both').toLowerCase();   // 'gif' | 'mp4' | 'both'
const BGM = process.env.BGM ? resolve(__dirname, process.env.BGM) : null;

const HTML = resolve(__dirname, 'occam-promo.html');
const FRAMES = resolve(__dirname, `frames${SUFFIX}`);
const OUT_GIF = resolve(__dirname, `occam-promo${SUFFIX}.gif`);
const OUT_MP4 = resolve(__dirname, `occam-promo${SUFFIX}.mp4`);

const DURATION = 40.0;
const FPS = 24;
const WIDTH = 1920;
const HEIGHT = 1080;
const GIF_WIDTH = 1280;   // GIF is downscaled to keep file size sane
const total = Math.round(DURATION * FPS);

const wantGif = FORMAT === 'gif' || FORMAT === 'both';
const wantMp4 = FORMAT === 'mp4' || FORMAT === 'both';

/* -------- 1. Render PNG sequence -------- */

if (existsSync(FRAMES)) rmSync(FRAMES, { recursive: true });
mkdirSync(FRAMES);

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1,
});
const page = await ctx.newPage();
await page.goto('file://' + HTML + (LANG === 'zh' ? '?lang=zh' : ''));

await page.waitForTimeout(1200);
await page.evaluate(() => document.fonts.ready);

await page.evaluate(() => {
  const btns = document.querySelectorAll('.controls button');
  if (btns[0] && btns[0].textContent.includes('❚')) btns[0].click();
  const s = document.createElement('style');
  s.textContent = '.controls{visibility:hidden !important;pointer-events:none}';
  document.head.appendChild(s);
});

const setTime = async t => {
  await page.evaluate((tt) => {
    const r = document.querySelector('.controls input[type=range]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(r, String(tt));
    r.dispatchEvent(new Event('input', { bubbles: true }));
    r.dispatchEvent(new Event('change', { bubbles: true }));
  }, t);
};

const stage = await page.locator('.stage').first();

console.log(`Rendering ${total} frames at ${FPS}fps (${DURATION}s)...`);
for (let i = 0; i < total; i++) {
  const t = i / FPS;
  await setTime(t);
  await page.waitForTimeout(30);
  const n = String(i).padStart(5, '0');
  await stage.screenshot({ path: `${FRAMES}/f${n}.png` });
  if (i % 24 === 0) process.stdout.write(`  ${i}/${total}\r`);
}
console.log('\nframes done.');
await browser.close();

/* -------- 2. Encode GIF (palette-optimized) -------- */

if (wantGif) {
  console.log('encoding GIF...');
  const palette = resolve(__dirname, `palette${SUFFIX}.png`);
  spawnSync('ffmpeg', [
    '-y', '-framerate', String(FPS), '-i', `${FRAMES}/f%05d.png`,
    '-vf', `scale=${GIF_WIDTH}:-1:flags=lanczos,palettegen=stats_mode=diff`,
    palette,
  ], { stdio: 'inherit' });

  spawnSync('ffmpeg', [
    '-y', '-framerate', String(FPS), '-i', `${FRAMES}/f%05d.png`,
    '-i', palette,
    '-lavfi', `scale=${GIF_WIDTH}:-1:flags=lanczos [x];[x][1:v] paletteuse=dither=bayer:bayer_scale=5`,
    '-loop', '0',
    OUT_GIF,
  ], { stdio: 'inherit' });

  rmSync(palette, { force: true });
  console.log('✔', OUT_GIF);
}

/* -------- 3. Encode MP4 (H.264, optional audio) -------- */

if (wantMp4) {
  console.log('encoding MP4...');
  const args = [
    '-y', '-framerate', String(FPS), '-i', `${FRAMES}/f%05d.png`,
  ];

  if (BGM) {
    if (!existsSync(BGM)) {
      console.warn('⚠ BGM file not found:', BGM, '— encoding MP4 without audio');
    } else {
      args.push('-i', BGM);
    }
  }

  args.push(
    '-map', '0:v',
    ...(BGM && existsSync(BGM) ? ['-map', '1:a'] : []),
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '18',
    '-preset', 'slow',
    '-movflags', '+faststart',
  );

  if (BGM && existsSync(BGM)) {
    args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  }

  args.push(OUT_MP4);
  spawnSync('ffmpeg', args, { stdio: 'inherit' });
  console.log('✔', OUT_MP4);
}

console.log('\ndone.');
