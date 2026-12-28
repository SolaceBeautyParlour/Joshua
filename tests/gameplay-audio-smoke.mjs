import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.GAME_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ headless: true, args: [
  '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
  '--enable-webgl', '--ignore-gpu-blocklist'
]});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
try {
  const response = await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert.equal(response?.status(), 200, 'game page must load');
  await page.waitForFunction(() => !!window.__game, null, { timeout: 90000 });
  const ready = await page.evaluate(() => ({
    phase: window.__game.phase,
    canvas: !!document.querySelector('canvas'),
    hero: !!window.__game.hero,
    renderer: !!window.__game.renderer
  }));
  assert.equal(ready.canvas, true, 'WebGL canvas should exist');
  assert.equal(ready.hero, true, 'player model should be created');
  assert.equal(ready.renderer, true, 'renderer should be created');

  const assets = [
    'assets/audio/world-sfx/combat/sword-swing.ogg',
    'assets/audio/world-sfx/combat/parry.ogg',
    'assets/audio/world-sfx/movement/jump.ogg',
    'assets/audio/world-sfx/explosions/wall-collapse.ogg',
    'assets/audio/world-sfx/moments/victory.ogg',
    'assets/audio/ambience/desert-wind.ogg'
  ];
  const checks = await Promise.all(assets.map(async path => {
    const r = await page.request.get(new URL(path, base).href);
    return { path, status: r.status(), bytes: (await r.body()).byteLength };
  }));
  for (const c of checks) {
    assert.equal(c.status, 200, c.path + ' must be served');
    assert.ok(c.bytes > 1000, c.path + ' must not be empty');
  }
  const decoded = await page.evaluate(async path => {
    const ctx = new AudioContext();
    const res = await fetch(path);
    const buf = await ctx.decodeAudioData(await res.arrayBuffer());
    await ctx.close();
    return { duration: buf.duration, channels: buf.numberOfChannels, rate: buf.sampleRate };
  }, new URL(assets[0], base).href);
  assert.ok(decoded.duration > 0 && decoded.duration < 15, 'SFX should decode to a short playable clip');

  await page.locator('#menu .m').first().click();
  await page.waitForFunction(() => !!window.chapterRoot?.userData?.biblicalModelsPromise, null, { timeout: 15000 });
  const importedModels = await page.evaluate(() => window.chapterRoot.userData.biblicalModelsPromise);
  assert.equal(importedModels, 2, 'chapter one should load its two imported biblical GLB models');
  await page.waitForFunction(async () => { const a = await import('./audio.js'); const q = a.getAssetAudioStatus(); return q.loaded === q.total; }, null, { timeout: 30000 });
  await page.waitForFunction(async () => { const a = await import('./audio.js'); return a.getAssetAudioStatus().ambiencePlaying; }, null, { timeout: 15000 });
  const audioStatus = await page.evaluate(async () => {
    const audio = await import('./audio.js');
    return audio.getAssetAudioStatus();
  });
  assert.equal(audioStatus.loaded, audioStatus.total, 'all mapped gameplay clips should decode: '+JSON.stringify(audioStatus.errors));
  assert.equal(audioStatus.ambience, 'desert', 'chapter one should select desert ambience');
  const played = await page.evaluate(async () => {
    const audio = await import('./audio.js');
    return audio.playAssetSfx('swing', .1);
  });
  assert.equal(played, true, 'gameplay SFX should be playable after the menu gesture');
  const footstep = await page.evaluate(async () => { const audio = await import('./audio.js'); return audio.playAssetSfx('steps-stone', .1); });
  assert.equal(footstep, true, 'stone footsteps should be mapped and playable');

  await page.evaluate(() => {
    window.__game.startBattle('training');
    window.__game.press('jump');
  });
  await page.waitForTimeout(140);
  const gameplay = await page.evaluate(() => ({
    phase: window.__game.phase,
    y: window.__game.P.y,
    enemies: window.__game.enemies.length
  }));
  assert.equal(gameplay.phase, 'battle', 'battle mode should start');
  assert.ok(gameplay.y > 0, 'jump input should activate player physics');
  assert.deepEqual(errors.filter(x => !/favicon|WebGL.*software/i.test(x)), [], 'no browser runtime errors');
  console.log(JSON.stringify({ ok: true, ready, assetChecks: checks, decoded, audioStatus, importedModels, gameplay, consoleErrors: errors }, null, 2));
} finally {
  await browser.close();
}
