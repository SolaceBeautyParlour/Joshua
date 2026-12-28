/* Lightweight Web Audio integration for the CC0 game sound library.
   Audio is unlocked by the first user gesture; clips are decoded lazily and cached. */
const ROOT = './assets/audio/world-sfx/';
const UI_ROOT = './assets/audio/kenney-ui-audio/';
const CLIPS = {
  'swing': 'combat/sword-swing.ogg',
  'hit': 'combat/armor-hit.ogg',
  'parry': 'combat/parry.ogg',
  'block': 'combat/shield-block.ogg',
  'fall': 'combat/body-fall.ogg',
  'game-over': 'moments/game-over.ogg',
  'jump': 'movement/jump.ogg',
  'land': 'movement/land.ogg',
  'dash': 'movement/dash.ogg',
  'slide': 'movement/slide.ogg',
  'steps-sand': 'movement/steps-sand.ogg',
  'steps-grass': 'movement/steps-grass.ogg',
  'steps-stone': 'movement/steps-stone.ogg',
  'wall': 'explosions/wall-collapse.ogg',
  'thud': 'explosions/heavy-thud.ogg',
  'victory': 'moments/victory.ogg',
  'complete': 'moments/level-complete.ogg',
  'checkpoint': 'moments/checkpoint.ogg',
  'quest': 'moments/quest-complete.ogg',
};
const UI_CLIPS = { 'ui-click': 'click1.wav', 'ui-hover': 'rollover1.wav' };
const ALL_CLIPS = { ...CLIPS, ...UI_CLIPS };
const AMBIENCE = {
  'desert': 'desert-wind.ogg',
  'camp': 'campfire.ogg',
  'forest': 'forest.ogg',
  'river': 'river.ogg',
  'night': 'night.ogg'
};
let context = null, master = null, ambienceGain = null, ambienceSource = null;
let enabled = true, wantedAmbience = null, loading = null, attempted = false;
let ambienceRequest = 0;
const ambienceBuffers = new Map();
const buffers = new Map();
const loadErrors = [];
const pathFor = key => CLIPS[key] || null;
async function decode(url) {
  if (!context) return null;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Audio HTTP ' + response.status + ': ' + url);
  return context.decodeAudioData(await response.arrayBuffer());
}
export function initAssetAudio(ctx) {
  if (!ctx) return;
  context = ctx;
  if (!master) {
    master = context.createGain();
    master.gain.value = enabled ? .82 : 0;
    master.connect(context.destination);
    ambienceGain = context.createGain();
    ambienceGain.gain.value = .16;
    ambienceGain.connect(master);
  }
  if (!attempted) {
    attempted = true;
    loading = (async () => {
      // Decode sequentially: mobile browsers and headless Chromium can reject
      // a large burst of simultaneous OGG decodes.
      for (const [key, path] of Object.entries(ALL_CLIPS)) {
        try { buffers.set(key, await decode((UI_CLIPS[key] ? UI_ROOT : ROOT) + path)); }
        catch (error) { loadErrors.push({ path, message: String(error?.message || error) }); console.warn('[audio] Could not load', path, error); }
      }
    })().finally(() => { loading = null; startAmbience(); });
  }
  return loading;
}
export function setAssetAudioEnabled(value) {
  enabled = !!value;
  if (master && context) {
    const target = enabled ? .82 : 0;
    master.gain.setTargetAtTime(target, context.currentTime, .035);
  }
  if (enabled) startAmbience();
  else stopAmbience();
}
export function playPlayerFootstep(surface='sand',volume=.16){
 if(!enabled||!context||context.state!=='running')return false;
 const duration=.075,frames=Math.max(1,Math.floor(context.sampleRate*duration));
 const buffer=context.createBuffer(1,frames,context.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<frames;i++){const t=i/frames;data[i]=(Math.random()*2-1)*(1-t)*(surface==='stone'?.55:.32)}
 const src=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
 src.buffer=buffer;filter.type='lowpass';filter.frequency.value=surface==='stone'?900:520;
 gain.gain.setValueAtTime(volume,context.currentTime);gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+duration);
 src.connect(filter).connect(gain).connect(master);src.start();return true;
}
export function playAssetSfx(key, volume = .55, rate = 1) {
  if (!enabled || !context || context.state !== 'running') return false;
  const buffer = buffers.get(key);
  if (!buffer) return false;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.value = Math.max(0, Math.min(1, volume));
  source.connect(gain).connect(master);
  source.start();
  return true;
}
export function setAssetAmbience(name) {
  wantedAmbience = AMBIENCE[name] ? name : null;
  startAmbience();
}
async function startAmbience() {
  if (!enabled || !context || context.state !== 'running' || !wantedAmbience) {
    stopAmbience(); return;
  }
  if (ambienceSource && ambienceSource.datasetName === wantedAmbience) return;
  stopAmbience();
  const name = wantedAmbience, request = ++ambienceRequest;
  try {
    if (!ambienceBuffers.has(name)) {
      const pending = decode('./assets/audio/ambience/' + AMBIENCE[name])
        .catch(error => { ambienceBuffers.delete(name); throw error; });
      ambienceBuffers.set(name, pending);
    }
    const buffer = await ambienceBuffers.get(name);
    if (request !== ambienceRequest || !enabled || wantedAmbience !== name || context.state !== 'running') return;
    const source = context.createBufferSource();
    source.buffer = buffer; source.loop = true; source.datasetName = name;
    source.connect(ambienceGain); source.start();
    ambienceSource = source;
  } catch (error) { console.warn('[audio] Ambience unavailable:', name, error); }
}
function stopAmbience() {
  ++ambienceRequest;
  if (!ambienceSource) return;
  try { ambienceSource.stop(); } catch {}
  ambienceSource.disconnect(); ambienceSource = null;
}

export function getAssetAudioStatus() {
  return { loaded: buffers.size, total: Object.keys(ALL_CLIPS).length, ambience: wantedAmbience, ambiencePlaying: !!ambienceSource, enabled, errors: loadErrors };
}
