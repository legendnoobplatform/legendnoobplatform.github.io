import {createRace} from './sunset-rush.js';
import {createFlight} from './orbit-break.js';
import {createPuzzle} from './gem-shift.js';

const get = selector => document.querySelector(selector);
const machine = get('.machine');
const canvas = get('canvas');
const ctx = canvas.getContext('2d', {alpha: false});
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

function stop(next) {
  cancelAnimationFrame(frameId);
  state = next;
  keys.clear();
  pointer = null;
  const over = state === 'over';
  const high = score > best;
  saveBest();
  pause.disabled = true;
  overlay.hidden = false;
  overlay.classList.remove('ready');
  get('#result').textContent = over ? high ? t('New personal best!', 'Yeni rekor!') : t('Game over', 'Oyun bitti') : t('Paused', 'Duraklatıldı');
  message.textContent = over ? t('Score ', 'Puan ') + score + t(' · Best ', ' · Rekor ') + best : cue;
  share.hidden = !over;
  share.dataset.score = String(score);
  start.querySelector('span').textContent = over ? t('Play again', 'Yeniden oyna') : t('Resume', 'Devam et');
  start.focus({preventScroll:true});
}

const factories = {'sunset-rush':createRace,'orbit-break':createFlight,'gem-shift':createPuzzle};
const game = factories[id]({
  ctx, effect, updateHud, t,
  thrust: () => keys.size > 0 || pointer !== null,
  finish: () => stop('over')
});

function frame(now) {
  if (state !== 'playing') return;
  const elapsed = Math.min(.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  game.update(elapsed);
  game.draw();
  if (state === 'playing') frameId = requestAnimationFrame(frame);
}

start.addEventListener('click', () => {
  initAudio();
  if (state !== 'paused') game.reset();
  state = 'playing';
  pause.disabled = false;
  overlay.hidden = true;
  canvas.focus({preventScroll:true});
  lastFrame = performance.now();
  frameId = requestAnimationFrame(frame);
});
function suspend() {
  if (state === 'playing') stop('paused');
}
pause.addEventListener('click', suspend);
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

canvas.addEventListener('pointerdown', event => {
  if (state !== 'playing' || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(event.pointerId);
  pointer = event.pointerId;
  const bounds = canvas.getBoundingClientRect();
  game.tap((event.clientX - bounds.left) * canvas.width / bounds.width,
           (event.clientY - bounds.top) * canvas.height / bounds.height);
});
for (const event of ['pointercancel','pointerup','lostpointercapture']) {
  canvas.addEventListener(event, e => { if (pointer === e.pointerId) pointer = null; });
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === 'Escape') machine.classList.remove('fullscreen');
  if (state !== 'playing') return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    suspend();
    return;
  }
  if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','Space','Enter'].includes(e.code)) return;
  if (e.target.closest('button, a') && ['Space','Enter'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (['Space','ArrowUp'].includes(e.code)) keys.add(e.code);
  game.key(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
