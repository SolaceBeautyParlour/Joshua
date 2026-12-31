import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.GAME_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ headless: true, args: [
  '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
  '--enable-webgl', '--ignore-gpu-blocklist'
]});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await page.addInitScript(() => localStorage.setItem('joshua.cfg', JSON.stringify({quality:'high'})));
const errors = [], failedRequests = [];
page.on('pageerror', e => errors.push('pageerror: '+e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: '+m.text()); });
page.on('requestfailed', r => failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
page.on('response', r => { if(r.status()>=400) failedRequests.push({url:r.url(),status:r.status()}); });
try {
  const response = await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert.equal(response?.status(), 200, 'game page must load');
  try {
    await page.waitForFunction(() => !!window.__game, null, { timeout: 45000 });
  } catch (error) {
    const diagnostic = await page.evaluate(() => ({
      title: document.title,
      loadingText: document.querySelector('#panel')?.innerText || '',
      characterStatusAvailable: typeof window.__characterStatus,
      characterStatus: window.__characterStatus?.() || null,
      moduleState: [...document.scripts].filter(s=>s.type==='module').map(s=>({src:s.src,inline:!s.src})),
      readyState: document.readyState
    })).catch(e=>({evaluateError:e.message}));
    throw new Error('Game startup did not expose window.__game. Diagnostics: '+JSON.stringify({diagnostic,errors,failedRequests})+'; Original: '+error.message);
  }
  await page.waitForFunction(() => { const s=window.__characterStatus?.(); return !!s && (s.ready || s.error); }, null, { timeout: 60000 });
  const characterStatus = await page.evaluate(() => window.__characterStatus());
  assert.equal(characterStatus.ready, true, 'Imported character library should load: ' + (characterStatus.error || 'unknown loader failure'));
  assert.equal(characterStatus.modelLoaded, true, 'Quaternius base model should load');
  assert.ok(characterStatus.skinnedCullMeshes>=4,'imported skinned meshes should receive conservative frustum bounds');
  assert.equal(characterStatus.recoveryPelvisTranslation, true, 'get-up animation should retain its pelvis translation track');
  assert.ok(characterStatus.outfitMeshes >= 6, 'all peasant outfit mesh parts should be attached to the shared rig');
  for (const clip of ['idle','walk','run','attack','block','dodge','death','recover','hurt','talk']) {
    assert.ok(characterStatus.clips.includes(clip), 'combat animation should load: ' + clip);
  }

  const ready = await page.evaluate(() => ({
    phase: window.__game.phase,
    canvas: !!document.querySelector('canvas'),
    hero: !!window.__game.hero,
    renderer: !!window.__game.renderer
  }));
  assert.equal(ready.canvas, true, 'WebGL canvas should exist');
  assert.equal(ready.hero, true, 'player model should be created');
  assert.equal(ready.renderer, true, 'renderer should be created');
  const performanceStatus = await page.evaluate(() => window.__performanceStatus());
  assert.ok(['low','medium','high'].includes(performanceStatus.quality), 'valid rendering quality');
  assert.ok(performanceStatus.renderScale >= .55 && performanceStatus.renderScale <= 1, 'bounded adaptive resolution');
  assert.ok(performanceStatus.pixelRatio > 0, 'valid renderer pixel ratio');
  assert.equal(performanceStatus.mobile, true, 'browser smoke should exercise the touch-device rendering profile');
  assert.equal(performanceStatus.targetFps, 30, 'touch devices should use the stable 30 FPS target');
  assert.ok(performanceStatus.pixelRatio <= 1.0, 'mobile pixel ratio should respect the GPU-friendly cap');
  assert.ok(performanceStatus.targetFps >= 25 && performanceStatus.targetFps <= 60, 'adaptive controller exposes a sensible FPS target');
  assert.ok(performanceStatus.cpuFrameMs >= 0, 'CPU frame submission time is reported');
  assert.equal(performanceStatus.waterReflections, false, 'extra planar water render is opt-in by default');

  const assets = [
    'assets/audio/world-sfx/combat/sword-swing.ogg',
    'assets/audio/world-sfx/combat/parry.ogg',
    'assets/audio/world-sfx/movement/jump.ogg',
    'assets/audio/world-sfx/explosions/wall-collapse.ogg',
    'assets/audio/world-sfx/moments/victory.ogg',
    'assets/audio/ambience/desert-wind.ogg',
    'assets/environment-lighting/kloppenheim_03_puresky.hdr',
    'assets/environment-lighting/kloppenheim_05_puresky.hdr',
    'assets/environment-lighting/kloppenheim_07_puresky.hdr',
    'assets/environment-lighting/mud_road_puresky.hdr',
    'assets/environment-lighting/qwantani_dusk_1_puresky.hdr',
    'assets/environment-lighting/qwantani_dusk_2_puresky.hdr',
    'assets/researched-village/courtyard-house.glb',
    'assets/researched-village/mudbrick-house.glb',
    'assets/researched-village/mudbrick-granary.glb',
    'assets/audio/kenney-ui-audio/click1.wav',
    'assets/audio/kenney-ui-audio/rollover1.wav',
    'assets/vfx/kenney-particle-pack/fire_01.png',
    'assets/vfx/kenney-particle-pack/magic_01.png',
    'assets/vfx/kenney-particle-pack/dirt_01.png',
    'chars.json',
    'chars.bin',
    'assets/characters/quaternius/characters/man.glb',
    'assets/characters/quaternius/wear/man/peasant.glb',
    'assets/characters/quaternius/wear/man/ranger.glb',
    'assets/final-animations/GLB/Idle_relaxed.glb',
    'assets/final-animations/GLB/Walk_forwards.glb',
    'assets/final-animations/GLB/Run_jog_forwards.glb',
    'assets/final-animations/GLB/Sword_slash.glb',
    'assets/final-animations/GLB/Block_with_the_sword.glb',
    'assets/final-animations/GLB/Dodge_roll.glb',
    'assets/final-animations/GLB/Death_fall_backwards.glb',
    'assets/final-animations/GLB/Hit_knockback.glb',
    'assets/final-animations/GLB/Idle_talking.glb'
  ];
  const checks = await Promise.all(assets.map(async path => {
    const r = await page.request.get(new URL(path, base).href);
    return { path, status: r.status(), bytes: (await r.body()).byteLength };
  }));
  for (const c of checks) {
    assert.equal(c.status, 200, c.path + ' must be served');
    assert.ok(c.bytes > 1000, c.path + ' must not be empty');
  }
  const characterPayload=checks.filter(c=>c.path==='chars.json'||c.path==='chars.bin');
  assert.equal(characterPayload.length,2,'character metadata and binary data should both be served');
  assert.ok(characterPayload.find(c=>c.path==='chars.bin').bytes>100000,'raw character vertex data should be present');
  const decoded = await page.evaluate(async path => {
    const ctx = new AudioContext();
    const res = await fetch(path);
    const buf = await ctx.decodeAudioData(await res.arrayBuffer());
    await ctx.close();
    return { duration: buf.duration, channels: buf.numberOfChannels, rate: buf.sampleRate };
  }, new URL(assets[0], base).href);
  assert.ok(decoded.duration > 0 && decoded.duration < 15, 'SFX should decode to a short playable clip');

  await page.locator('#menu .m').filter({hasText:'New game'}).click();
  await page.waitForFunction(() => !!window.chapterRoot?.userData?.biblicalModelsPromise, null, { timeout: 15000 });
  const importedModels = await page.evaluate(() => window.chapterRoot.userData.biblicalModelsPromise);
  assert.ok(importedModels >= 5, 'chapter one should load its primary and secondary imported models');
  const dressing = await page.evaluate(() => { const g=window.chapterRoot.userData.biblicalModelGroup,w=window.__game.worldStatus; return {expected:g.userData.expectedCount, paths:g.userData.loadedPaths,batchMeshes:w.batchMeshes,batchChunks:w.batchChunks}; });
  assert.equal(importedModels, dressing.expected, 'all chapter one dressing must load');
  assert.ok(dressing.paths.includes('clay-jar'), 'chapter one should include the imported jar');
  assert.ok(dressing.batchChunks>1,'procedural scenery should be split into spatial chunks for frustum culling');
  assert.ok(dressing.batchMeshes>1,'spatial chunks should produce independently cullable render meshes');
  await page.waitForFunction(() => { const s=window.__environmentStatus?.(); return s && !s.pending; }, null, { timeout: 45000 });
  const initialEnvironment = await page.evaluate(() => window.__environmentStatus());
  assert.equal(initialEnvironment.loaded, true, 'chapter one should load its HDR environment map');
  await page.waitForFunction(() => { const q = window.__audioStatus?.(); return q && q.loaded + q.errors.length === q.total; }, null, { timeout: 30000 });
  await page.waitForFunction(() => window.__audioStatus?.().ambiencePlaying, null, { timeout: 15000 });
  await page.waitForFunction(() => window.__fxTextures?.fire && window.__fxTextures?.magic && window.__fxTextures?.dirt, null, { timeout: 15000 });
  const fxStatus = await page.evaluate(() => Object.keys(window.__fxTextures).filter(k => !!window.__fxTextures[k]));
  assert.deepEqual(fxStatus.sort(), ['dirt','fire','magic'], 'three VFX textures should load');
  const audioStatus = await page.evaluate(() => window.__audioStatus());
  assert.equal(audioStatus.loaded, audioStatus.total, 'all mapped gameplay clips should decode: '+JSON.stringify(audioStatus.errors));
  assert.equal(audioStatus.ambience, 'desert', 'chapter one should select desert ambience');
  const played = await page.evaluate(() => window.__audioPlay('swing', .1));
  assert.equal(played, true, 'gameplay SFX should be playable after the menu gesture');
  const uiClick = await page.evaluate(() => window.__audioPlay('ui-click', .1));
  const uiHover = await page.evaluate(() => window.__audioPlay('ui-hover', .1));

  assert.equal(uiClick, true, 'menu click sound should be playable');
  assert.equal(uiHover, true, 'menu hover sound should be playable');

  const chapterWorlds = [];
  for (let id=1; id<=14; id++) {
    if (id===6) {
      await page.evaluate(() => window.__game.startOpening());
      await page.waitForFunction(() => { const s=window.__game.legacyWorldStatus; return s && s.expectedModels>0 && s.loadedModels===s.expectedModels; }, null, { timeout: 45000 });
      const world = await page.evaluate(() => window.__game.legacyWorldStatus);
      chapterWorlds.push({ id, ...world });
    } else {
      await page.evaluate(id => window.__game.startChapter(id), id);
      await page.waitForFunction(() => { const s=window.__game.worldStatus; return s && s.expectedModels>0 && s.loadedModels===s.expectedModels; }, null, { timeout: 45000 });
      const world = await page.evaluate(() => window.__game.worldStatus);
      assert.equal(world.chapter, id, 'chapter scenery profile should match chapter ' + id);
      assert.equal(world.loadedModels, world.expectedModels, 'all imported environment models should load in chapter ' + id);
      chapterWorlds.push({ id, ...world });
    }
    await page.waitForFunction(id => { const s=window.__environmentStatus?.(); return s && s.chapter===id && !s.pending; }, id, { timeout: 45000 });
    const env = await page.evaluate(() => window.__environmentStatus());
    assert.equal(env.loaded, true, 'chapter ' + id + ' should load its HDR environment');
  }
  assert.ok(chapterWorlds.find(x=>x.id===4)?.loadedPaths.includes('mudbrick-house'), 'Jericho should use the researched mudbrick house');
  assert.ok(chapterWorlds.find(x=>x.id===9)?.loadedPaths.includes('mudbrick-granary'), 'Gibeon should use the researched granary');
  // Warm chapter-local one-time resources before measuring repeated reloads.
  await page.evaluate(() => window.__game.startChapter(1));
  await page.waitForFunction(() => { const s=window.__game.worldStatus; return s && s.chapter===1 && s.loadedModels===s.expectedModels; }, null, { timeout: 45000 });
  await page.waitForTimeout(250);
  const firstReload = await page.evaluate(() => ({graphics:window.__graphicsStatus(),geometries:window.__performanceStatus().geometries}));
  await page.evaluate(() => window.__game.startChapter(1));
  await page.waitForFunction(() => { const s=window.__game.worldStatus; return s && s.chapter===1 && s.loadedModels===s.expectedModels; }, null, { timeout: 45000 });
  await page.waitForTimeout(250);
  const secondReload = await page.evaluate(() => ({graphics:window.__graphicsStatus(),geometries:window.__performanceStatus().geometries}));
  await page.evaluate(() => window.__game.startChapter(1));
  await page.waitForFunction(() => { const s=window.__game.worldStatus; return s && s.chapter===1 && s.loadedModels===s.expectedModels; }, null, { timeout: 45000 });
  await page.waitForTimeout(250);
  const thirdReload = await page.evaluate(() => ({graphics:window.__graphicsStatus(),geometries:window.__performanceStatus().geometries}));
  console.log('CHAPTER_RELOAD_GEOMETRY', JSON.stringify({first:firstReload.geometries,second:secondReload.geometries,third:thirdReload.geometries,delta:thirdReload.geometries-secondReload.geometries}));
  assert.ok(thirdReload.geometries <= secondReload.geometries + 8, 'repeated chapter reloads should not accumulate geometry after warm-up');
  assert.equal(secondReload.graphics.sceneryAnimators, firstReload.graphics.sceneryAnimators, 'reloading a chapter must not accumulate scenery animation callbacks');
  assert.equal(thirdReload.graphics.cachedModels, secondReload.graphics.cachedModels, 'reloading a chapter must keep the landmark asset cache bounded');
  assert.equal(thirdReload.graphics.cachedModelRoots, secondReload.graphics.cachedModelRoots, 'reloading a chapter must not leave stale roots holding cached assets');
  
  
  const campaignAudit = await page.evaluate(() => window.__game.getCampaignAudit());
  assert.equal(campaignAudit.length, 14, 'campaign audit should include all fourteen chapters');
  const byChapter = Object.fromEntries(campaignAudit.map(c => [c.id, c]));
  assert.equal(byChapter[6].system, 'legacy', 'Jericho should be checked as its separate legacy sequence');
  for (const id of [1,2,3,4,5,7,8,9,10,11,12,13,14]) {
    const c = byChapter[id];
    assert.ok(c.stages >= 7, 'chapter ' + id + ' should have a substantial authored stage sequence');
    assert.deepEqual(c.missingDialogue, [], 'chapter ' + id + ' should have story dialogue for every stage');
  }
  for (const id of [10,11,12,13,14]) {
    assert.equal(byChapter[id].dialogueStages, byChapter[id].stages, 'chapter ' + id + ' dialogue should cover every mission stage');
  }
  for (const id of [13,14]) {
    assert.equal(byChapter[id].routeStages, byChapter[id].stages, 'chapter ' + id + ' must have a route for every mission stage');
    assert.deepEqual(byChapter[id].missingRoute, [], 'chapter ' + id + ' should not contain missing route stages');
  }
  for (const id of [9,13,14]) {
    const stage = byChapter[id].stages - 1;
    await page.evaluate(({id,stage}) => window.__game.startChapter(id,stage), {id,stage});
    const routeCount = await page.evaluate(() => window.__game.beginCurrentRoute());
    assert.ok(routeCount > 0, 'final stage route should be available for chapter ' + id);
  }
  for (const id of [10,11,12,13,14]) {
    const stage = byChapter[id].stages - 1;
    await page.evaluate(({id,stage}) => window.__game.startChapter(id,stage), {id,stage});
    const status = await page.evaluate(() => window.__game.campaignStatus);
    assert.equal(status.id, id, 'final stage should start for chapter ' + id);
    assert.equal(status.stage, stage, 'final stage index should be valid for chapter ' + id);
    assert.ok(status.mission, 'final stage should have a mission title for chapter ' + id);
    await page.waitForTimeout(120);
  }
  const campaignStatus = await page.evaluate(() => window.__game.campaignStatus);
  assert.equal(campaignStatus.id, 14, 'campaign should remain on the final chapter after its final stage check');
  await page.evaluate(() => { window.__game.startChapter(10,2); window.__game.clearEnemies(); [[-5,8],[5,8],[-3,12],[3,12]].forEach(([x,z]) => window.__game.spawn(x,z,false)); });
  const combat = await page.evaluate(() => window.__game.combatStatus);
  assert.equal(combat.active.length, 4, 'campaign combat should spawn the authored encounter group');
  assert.deepEqual([...new Set(combat.active.map(e=>e.role))].sort(), ['flanker','spearman','vanguard'], 'campaign encounters should mix three tactical enemy roles');
  assert.ok(combat.active.every(e=>e.hp===e.max && e.damage>0 && e.reach>0), 'each enemy role should expose valid health, damage and reach values');
  assert.ok(combat.active.find(e=>e.role==='flanker').speed > combat.active.find(e=>e.role==='spearman').speed, 'flankers should move faster than spearmen');
  assert.ok(combat.active.find(e=>e.role==='spearman').reach > combat.active.find(e=>e.role==='flanker').reach, 'spearmen should attack from farther away');
  assert.ok(combat.difficulty > 1 && combat.difficulty <= 1.32, 'later campaign chapters should apply capped difficulty scaling');
  assert.deepEqual(combat.bossStyles, [1,4,7,10,11,12], 'all six authored commander patterns should remain registered');
  await page.evaluate(() => window.__game.startTraining());
  await page.waitForTimeout(120);
  const importedEnemy = await page.evaluate(() => {
    const h = window.__game.enemies[0]?.h,skinMeshes=[];
    h?.model?.traverse(n=>{if(n.isSkinnedMesh)skinMeshes.push({culled:n.frustumCulled,bounds:!!n.boundingSphere,radius:n.boundingSphere?.radius||0});});
    return { imported:!!h?.imported, active:h?.active, bones:!!(h?.model?.getObjectByName('pelvis')||h?.model?.getObjectByName('hips')), actions:Object.keys(h?.actions||{}), skinMeshes };
  });
  assert.equal(importedEnemy.imported, true, 'training enemy should use the imported animated character');
  assert.equal(importedEnemy.bones, true, 'imported soldier should expose its compatible skeleton');
  assert.equal(importedEnemy.actions.length, 10, 'all ten selected combat animation actions should be available');
  assert.ok(importedEnemy.skinMeshes.length>=4 && importedEnemy.skinMeshes.every(m=>m.culled&&m.bounds&&m.radius>=2.4),'cloned imported soldier meshes should use conservative frustum bounds');
  const attackClip = await page.evaluate(() => {
    const h = window.__game.enemies[0].h;
    window.__game.animateEnemyModel(h,.016,0,{name:'strike'},false);
    return h.active;
  });
  assert.equal(attackClip, 'attack', 'imported sword attack clip should play on the soldier');
  const recoveryClip = await page.evaluate(() => {
    const h = window.__game.enemies[0].h;
    window.__game.animateEnemyModel(h,.016,0,{name:'recover'},false);
    return h.active;
  });
  assert.equal(recoveryClip, 'recover', 'imported get-up recovery clip should play on the soldier');
  const runClip = await page.evaluate(() => {
    const h = window.__game.enemies[0].h;
    window.__game.animateEnemyModel(h,.016,3.5,null,false);
    return h.active;
  });
  assert.equal(runClip, 'run', 'imported run cycle should play on the soldier');


  // Stage 1: every segmented biblical asset must have an articulated rig and playable clips.
  const prototypes = await page.evaluate(async () => {
    const mod = await import('./prototype-rig.js');
    await mod.loadPrototypes();
    const status = mod.prototypeStatus();
    const actors = status.loaded.map(name => {
      const h = mod.createPrototype(name);
      const bones = ['hips','chest','head','armL','armR','foreL','foreR','handL','handR','legL','legR','footL','footR'];
      const valid = bones.every(b => !!h.model.getObjectByName(b));
      h.play('attack', 0); h.mixer.update(.2);
      const attack = h.active === 'attack';
      h.play('walk', 0); h.mixer.update(.2);
      return {name, valid, attack, walk:h.active==='walk', clips:Object.keys(h.actions).length};
    });
    return {status,actors};
  });
  assert.equal(prototypes.status.errors.length, 0, 'prototype loading should have no errors');
  assert.equal(prototypes.actors.length, 7, 'all seven biblical prototypes should load');
  assert.ok(prototypes.actors.every(a=>a.valid && a.attack && a.walk && a.clips===10), 'all prototype rigs should animate');

  // Stage 5 acceptance: settings persist, story can be skipped, and camp NPCs wander.
  await page.evaluate(() => window.__game.mainMenu());
  await page.locator('#menu .m').filter({ hasText: 'Settings' }).click();
  const motionToggle = page.locator('#s_reducedMotion');
  await motionToggle.check();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('joshua.cfg')).reducedMotion), true, 'reduced motion should persist');
  await motionToggle.uncheck();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('joshua.cfg')).reducedMotion), false, 'reduced motion can be disabled');
  const releaseToggle = page.locator('#s_doubleTapRelease');
  assert.equal(await releaseToggle.isChecked(), true, 'double-tap release should default to enabled');
  await releaseToggle.uncheck();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('joshua.cfg')).doubleTapRelease), false, 'double-tap release OFF should persist');
  await releaseToggle.check();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('joshua.cfg')).doubleTapRelease), true, 'double-tap release ON should persist');
  await page.locator('#menu .m').filter({ hasText: 'Done' }).click();
  await page.evaluate(() => window.__game.startChapter(1));
  await page.waitForFunction(() => document.querySelector('#chapterCard')?.textContent.includes('CHAPTER 1'), null, { timeout: 10000 });
  await page.waitForFunction(() => document.querySelector('#big')?.textContent.includes('Skip story'), null, { timeout: 10000 });
  await page.locator('#big').click();
  await page.waitForFunction(() => !window.__game.campaignStatus.scene, null, { timeout: 5000 });
  await page.evaluate(() => window.__game.startChapter(8, 0));
  await page.waitForTimeout(5500);
  const ambientNPCs = await page.evaluate(() => window.__ambientNPCStatus());
  assert.ok(ambientNPCs.length >= 18, 'Ebal camp should register its ambient civilians');
  assert.ok(ambientNPCs.some((p,i) => Math.hypot(p.x-ambientNPCs[0].x,p.z-ambientNPCs[0].z)>.15), 'ambient NPCs should spread and move around their camp positions');
  const lodStatus=await page.evaluate(()=>window.__lodStatus());
  assert.equal(lodStatus.ambient.total,ambientNPCs.length,'every camp civilian should be assigned a distance-based animation tier');
  assert.ok(lodStatus.ambient.medium+lodStatus.ambient.far>0,'distant camp civilians should use reduced animation update rates');
  assert.ok(lodStatus.ambient.skipped>0,'distant civilian skeletal updates should be skipped between LOD ticks');

  const gameplay = await page.evaluate(() => {
    window.__game.startBattle('training');
    window.__game.press('jump');
    window.__game.step(1/60);
    return {
      phase: window.__game.phase,
      y: window.__game.P.y,
      enemies: window.__game.enemies.length
    };
  });
  assert.equal(gameplay.phase, 'battle', 'battle mode should start');
  assert.ok(gameplay.y > 0, 'jump input should activate player physics');

  // Stage 8 regression: rapid chapter ambience changes must settle on the latest request.
  await page.evaluate(async () => {
    const audio = await import('./audio.js');
    audio.setAssetAmbience('forest');
    audio.setAssetAmbience('river');
    audio.setAssetAmbience('night');
  });
  await page.waitForFunction(() => {
    const s = window.__audioStatus?.();
    return s && s.ambience === 'night' && s.ambiencePlaying;
  }, null, { timeout: 20000 });
  await page.waitForTimeout(500);
  assert.equal((await page.evaluate(() => window.__audioStatus())).ambience, 'night', 'latest ambience selection should remain active');
  await page.evaluate(async () => (await import('./audio.js')).setAssetAudioEnabled(false));
  assert.equal((await page.evaluate(() => window.__audioStatus())).ambiencePlaying, false, 'muting should stop ambience');
  await page.evaluate(async () => (await import('./audio.js')).setAssetAudioEnabled(true));
  await page.waitForFunction(() => window.__audioStatus?.().ambiencePlaying, null, { timeout: 15000 });

  // Chapter 6 uses the legacy director. Continuing into its opening must not
  // replace the checkpoint with a campaign save for a nonexistent mission table.
  await page.evaluate(() => localStorage.setItem('joshua.save', JSON.stringify({
    version:4, phase:'campaign', chapter:6, stage:0, stats:{time:0,taken:0,combo:0,kills:0,falls:0}
  })));
  await page.reload({waitUntil:'domcontentloaded', timeout:60000});
  await page.waitForFunction(() => !!window.__game, null, {timeout:60000});
  await page.locator('#menu .m').filter({hasText:'Continue: Chapter 6'}).click();
  const jerichoSave = await page.evaluate(() => JSON.parse(localStorage.getItem('joshua.save')));
  assert.equal(jerichoSave.phase, 'campaign', 'opening should retain the chapter checkpoint');
  assert.equal(jerichoSave.chapter, 6, 'resuming Jericho must not overwrite its checkpoint');
  assert.equal(jerichoSave.stage, 0);

  assert.deepEqual(errors.filter(x => !/favicon|WebGL.*software/i.test(x)), [], 'no browser runtime errors');
  console.log(JSON.stringify({ ok: true, ready, characterStatus, importedEnemy, attackClip, recoveryClip, runClip, assetChecks: checks, decoded, audioStatus, fxStatus, importedModels, initialEnvironment, chapterWorlds, gameplay, consoleErrors: errors }, null, 2));
} finally {
  await browser.close();
}
