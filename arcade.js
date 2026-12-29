const get = selector => document.querySelector(selector);
const machine = get('.machine');
let canvas = get('#surface');
const id = document.body.dataset.game;
const overlay = get('.overlay');
const start = get('#start');
const sound = get('#sound');
const pause = get('#pause');
const expand = get('#expand');
const scoreLabel = get('#score');
const metricLabel = get('#metric');
const record = get('[data-best]');
const share = get('.overlay [data-share]');
const message = get('#message');
const cue = message.textContent;
const t = (en, tr) => document.documentElement.lang === 'tr' ? tr : en;
let state = 'ready';
let audio;
let enabled = true;
let score = 0;
let lastFrame;
let frameId;
let pointer = null;
let best = Number(record.textContent) || 0;
const challenge = new URLSearchParams(location.search);
const requested = challenge.get('beat');
const goal = /^\d{1,9}$/.test(requested || '') ? Number(requested)+1 : 0;
const target = get('.target');
const modes = get('.modes');
const status = get('.game-notice');
let game, activeMode;
let mode = challenge.get('mode') === 'classic' ? 'classic' : '3d';
function targetLabel() {
  const daily = window.arcadeDaily?.();
  if (goal) return t('Beat ', 'Geçmen gereken puan · ') + (goal-1);
  if (daily?.id !== id) return '';
  return t('Daily goal · ', 'Günün hedefi · ') + daily.score;
}
function describeTarget() {
  const label = targetLabel();
  target.hidden = !label;
  target.querySelector('span').textContent = label;
  if (state === 'ready') message.textContent = label ? label+' · '+cue : cue;
}
describeTarget();
const localeLink = get('.tools [hreflang]');
function refreshState(){
  try {best=Number(localStorage.getItem('ln.best.' + id)) || 0;} catch {}
  describeTarget();
}
document.addEventListener('daychange',describeTarget);
window.addEventListener('pageshow',refreshState);
window.addEventListener('storage',refreshState);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refreshState();});
function chooseMode(value) {
  mode = value;
  const params = new URLSearchParams();
  if (goal) params.set('beat',String(goal-1));
  if (mode === 'classic') params.set('mode','classic');
  localeLink.search = params.toString();
  for (const b of modes.children) b.setAttribute('aria-pressed', String(b.dataset.render === mode));
  get('.extras').hidden = mode === 'classic';
}
for(const b of modes.children) b.addEventListener('click', () => chooseMode(b.dataset.render));
chooseMode(mode);
const keys = new Set();

try { enabled = localStorage.getItem('ln.sound') !== 'off'; } catch {}
sound.setAttribute('aria-pressed', String(enabled));
function initAudio() {
  if (!enabled || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {}
}

function effect(type) {
  if (!enabled || !audio) return;
  const burst = audio.createOscillator();
  const gain = audio.createGain();
  const time = audio.currentTime;
  const crash = type === 'crash';
  const duration = crash ? .25 : .105;
  burst.type = crash ? 'sawtooth' : 'sine';
  burst.frequency.setValueAtTime(crash ? 125 : type === 'collect' ? 610 : 280, time);
  burst.frequency.exponentialRampToValueAtTime(crash ? 25 : type === 'collect' ? 1300 : 100, time + duration);
  gain.gain.setValueAtTime(.06, time);
  gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  burst.connect(gain).connect(audio.destination);
  burst.start();
  burst.stop(time + duration);
}

function updateHud(points, metric) {
  score = Math.floor(points);
  if (scoreLabel.textContent !== String(score)) scoreLabel.textContent = String(score);
  if (metricLabel.textContent !== String(metric)) metricLabel.textContent = String(metric);
}

function saveBest() {
  if (score <= best) return;
  best = score;
  record.textContent = String(best);
  try {
    const key = 'ln.best.' + id;
    localStorage.setItem(key, String(Math.max(Number(localStorage.getItem(key)) || 0, score)));
  } catch {}
}

function stop(next, focus=true) {
  cancelAnimationFrame(frameId);
  state = next;
  keys.clear();
  pointer = null;
  const over = state === 'over';
  const high = score > best;
  const daily = window.arcadeDaily?.();
  const won = goal ? score >= goal : daily?.id === id && score >= daily.score;
  if(over && daily?.id === id && score >= daily.score) {
    try { localStorage.setItem('ln.challenge', String(daily.day)); } catch {}
  }
  modes.hidden = !over;
  saveBest();
  pause.disabled = true;
  overlay.hidden = false;
  overlay.classList.remove('ready');
  get('#result').textContent = over ? won ? t('Challenge complete!', 'Hedefi geçtin!') : high ? t('New personal best!', 'Yeni rekor!') : t('Game over', 'Oyun bitti') : t('Paused', 'Duraklatıldı');
  message.textContent = over ? t('Score ', 'Puan ') + score + t(' · Best ', ' · Rekor ') + best : cue;
  share.hidden = !over;
  share.dataset.score = String(score);
  share.dataset.mode = activeMode;
  if(!over && targetLabel()) message.textContent = targetLabel()+' · '+cue;
  start.querySelector('span').textContent = over ? t('Play again', 'Yeniden oyna') : t('Resume', 'Devam et');
  if(focus) start.focus({preventScroll:true});
}

const factories = {'sunset-rush':'createRace','orbit-break':'createFlight','gem-shift':'createPuzzle'};
const options = {
  effect, updateHud, t,
  thrust: () => keys.size > 0 || pointer !== null,
  finish: () => stop('over')
};

function notice(text) {
  status.textContent = text;
  status.hidden = !text;
}

function replaceCanvas() {
  try { game?.dispose?.(); } catch {}
  game = activeMode = null;
  const fresh = canvas.cloneNode(false);
  fresh.width = 800;
  fresh.height = 480;
  fresh.removeAttribute('style');
  canvas.replaceWith(fresh);
  canvas = fresh;
  for (const layer of get('.screen').querySelectorAll('canvas:not(#surface)')) layer.remove();
}

async function loadGame() {
  if(game && activeMode === mode) return;
  replaceCanvas();
  if (mode === '3d') {
    try {
      const [module, THREE] = await Promise.all([import('./'+id+'.js?v=3'), import('./three.module.min.js')]);
      game = module[factories[id]]({...options, canvas, THREE});
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        if(event.target === canvas) recover();
      });
      activeMode = '3d';
      notice('');
      return;
    } catch (error) {
      console.warn('3D unavailable',error);
      replaceCanvas();
      chooseMode('classic');
      notice(t('3D could not load on this device. Classic mode is ready.', 'Bu cihazda 3D yüklenemedi. Klasik mod hazır.'));
    }
  } else notice('');
  const module = await import('./'+id+'-classic.js');
  game = module[factories[id]]({...options, ctx:canvas.getContext('2d',{alpha:false})});
  activeMode = 'classic';
}
function recover() {
  cancelAnimationFrame(frameId);
  saveBest();
  keys.clear();
  pointer = null;
  state = 'ready';
  replaceCanvas();
  pause.disabled = true;
  overlay.hidden = modes.hidden = start.disabled = false;
  share.hidden = true;
  overlay.classList.add('ready');
  chooseMode('classic');
  get('#result').textContent = get('h1').textContent;
  start.querySelector('span').textContent = t('Start game','Başla');
  message.textContent = t('Graphics interrupted. Try Classic or retry 3D.','Görüntü kesildi. Klasik modu seç veya 3D’yi yeniden dene.');
}
function frame(now) {
  if (state !== 'playing') return;
  const elapsed = Math.min(.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  try {
    game.update(elapsed);
    game.draw();
  } catch (error) {
    console.error(error);
    recover();
    return;
  }
  if (state === 'playing') frameId = requestAnimationFrame(frame);
}

start.addEventListener('click', async () => {
  if(state === 'loading' || state === 'playing') return;
  initAudio();
  if (state !== 'paused') {
    refreshState();
    state = 'loading';
    start.disabled = true;
    modes.hidden = share.hidden = true;
    message.textContent = t('Loading game…','Oyun yükleniyor…');
    try {
      await loadGame();
      game.reset();
      game.draw();
    } catch(error) {
      console.warn(error);
      recover();
      return;
    }
    start.disabled = false;
  }
  state = 'playing';
  pause.disabled = false;
  overlay.hidden = true;
  canvas.focus({preventScroll:true});
  if (document.hidden) return suspend();
  lastFrame = performance.now();
  frameId = requestAnimationFrame(frame);
});
function suspend() {
  if (state === 'playing') stop('paused');
}
pause.addEventListener('click', suspend);
get('#search').addEventListener('focus', () => {
  if(state === 'playing') stop('paused',false);
});
window.addEventListener('blur', suspend);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
window.addEventListener('pagehide', suspend);
sound.addEventListener('click', () => {
  enabled = !enabled;
  sound.setAttribute('aria-pressed', String(enabled));
  initAudio();
  effect('button');
  try { localStorage.setItem('ln.sound', enabled ? 'on' : 'off'); } catch {}
  if (state === 'playing') canvas.focus({preventScroll:true});
});
expand.addEventListener('click', async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (machine.classList.contains('fullscreen')) machine.classList.remove('fullscreen');
  else {
    try { await machine.requestFullscreen(); }
    catch { machine.classList.add('fullscreen'); }
  }
  if (state === 'playing') canvas.focus({preventScroll:true});
});

const screenArea = get('.screen');
function point(event) {
  const rect = canvas.getBoundingClientRect();
  return [(event.clientX-rect.left)*800/rect.width,(event.clientY-rect.top)*480/rect.height];
}
screenArea.addEventListener('pointermove',event=>{
  if (state === 'playing' && event.pointerType !== 'touch') game.hover?.(...point(event));
});
screenArea.addEventListener('pointerleave',()=>game?.hover?.(-1,-1));
screenArea.addEventListener('pointerdown', event => {
  if (state !== 'playing' || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(event.pointerId);
  pointer = event.pointerId;
  game.tap?.(...point(event));
});
for (const event of ['pointercancel','pointerup','lostpointercapture']) {
  screenArea.addEventListener(event, e => { if (pointer === e.pointerId) pointer = null; });
}
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('.finder,input,textarea,[contenteditable]')) return;
  if (e.code === 'Escape') machine.classList.remove('fullscreen');
  if (state !== 'playing') return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    suspend();
    return;
  }
  if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyS','Space','Enter'].includes(e.code)) return;
  if (e.target.closest('button, a') && ['Space','Enter'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (['Space','ArrowUp'].includes(e.code)) keys.add(e.code);
  game.key?.(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
