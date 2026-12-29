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
record.removeAttribute('data-best');
const share = get('.overlay [data-share]');
const message = get('#message');
let cue = message.textContent;
const standardCue = cue;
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
let game, activeMode, activeLevel;
const keys = new Set();
const read = key => {try {return Number(localStorage.getItem(key)) || 0;} catch {return 0;}};
const save = (key,value) => {try {localStorage.setItem(key,String(value));} catch {}};
const levels = [...get('.levels').children];
const count = levels.length;
const stageKey = 'ln.tour.' + id;
let completed = Math.max(0, Math.min(count, Math.floor(read(stageKey))));
let level = Math.min(completed,count-1);
let mode = challenge.get('mode') === 'classic' ? 'classic' : goal || challenge.get('mode') === 'endless' ? 'endless' : 'tour';
const localeLink = get('.tools [hreflang]');
const initialCounter = get('#counter').textContent;
const restart = get('#restart');
const normalStart = start.querySelector('span').textContent;
let nextLevel = false;
function highKey(){
  return mode === 'tour' ? 'ln.stageScore.'+id+'.'+level : 'ln.best.'+id;
}
function targetLabel() {
  if (mode==='tour') return '';
  const daily = window.arcadeDaily?.();
  if (goal) return t('Beat ', 'Geçmen gereken puan · ') + (goal-1);
  if (daily?.id !== id) return '';
  return t('Daily goal · ', 'Günün hedefi · ') + daily.score;
}
function describeTarget(){
  const label = targetLabel();
  target.hidden = !label;
  target.querySelector('span').textContent = label;
  if (state === 'ready') message.textContent = label ? label+' · '+cue : cue;
}
function objective(){
  if(id==='sunset-rush') return [1350,1800,2250][level]+' m  /  '+[39,45,51][level]+t(' s · Finish before the clock runs out.',' sn · Süre dolmadan bitir.');
  if(id==='orbit-break') return t(['Destroy 6 drones.','Intercept 10 missiles.','Destroy 3 shield generators.','Disable both turrets, then hit the reactor.'],['6 dronu yok et.','10 füzeyi durdur.','3 kalkan jeneratörünü yok et.','İki tareti indir, sonra reaktörü vur.'])[level];
  return t('Meet the goals within the move limit.','Hamle sınırı içinde hedefleri tamamla.');
}
function raceTime(){
  const seconds=read('ln.time.'+id+'.'+level);
  const gold=[27,34,42][level];
  const bestTime=seconds>0?t('Best time · ','En iyi süre · ')+seconds.toFixed(2).replace('.',t('.',','))+t(' s',' sn')+' / ':'';
  return bestTime+t('Gold · ','Altın · ')+gold+t(' s',' sn');
}
function refreshState(){
  if(id==='sunset-rush')get('#medal-clock').textContent=raceTime();
  completed = Math.max(completed,Math.min(count,Math.floor(read(stageKey))));
  levels.forEach((b,i)=>{
    b.disabled = i>completed || state==='playing' || state==='loading';
    b.classList.toggle('done',i<completed);
    b.setAttribute('aria-pressed',String(i===level));
    b.title = b.dataset.name;
    b.setAttribute('aria-label', b.dataset.name+(i<completed?t(' completed',' tamamlandı'):i>completed?t(' locked',' kilitli'):''));
  });
  for(const b of modes.children)b.disabled=state==='playing'||state==='loading';
  best = Math.max(best,read(highKey()));
  record.textContent = String(best);
  describeTarget();
}
function chooseMode(value) {
  mode = value;
  const tour = mode==='tour';
  const params = new URLSearchParams();
  if(goal && !tour)params.set('beat',String(goal-1));
  if(!tour)params.set('mode',mode);
  localeLink.search=params.toString();
  for (const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.render===mode));
  get('#counter').textContent = id==='orbit-break' && tour ? t('Hull','Gövde') : initialCounter;
  get('.route').hidden = !tour;
  get('.survival').hidden = tour;
  get('.extras').hidden = mode === 'classic';
  get('#stage-name').textContent = levels[level].dataset.name;
  get('#objective').textContent=objective();
  cue = tour ? get('.tour-controls').dataset.cue : standardCue;
  canvas.setAttribute('aria-label',get('h1').textContent+' · '+cue);
  best=read(highKey());
  refreshState();
}
function ready(value,index=level) {
  if(state==='playing'||state==='loading')return;
  state='ready';
  nextLevel=false;
  level=index;
  share.hidden = restart.hidden = true;
  overlay.classList.add('ready');
  notice('');
  chooseMode(value);
  get('#result').textContent = mode==='tour'?levels[level].dataset.name:get('h1').textContent;
  start.querySelector('span').textContent=normalStart;
  updateHud(0,'—');
}
for (const b of modes.children)b.addEventListener('click',()=>ready(b.dataset.render));
levels.forEach((b,i)=>b.addEventListener('click',()=>ready('tour',i)));
restart.addEventListener('click',()=>{ready(mode);start.click();});
ready(mode);
document.addEventListener('daychange',describeTarget);
window.addEventListener('pageshow',refreshState);
window.addEventListener('storage',refreshState);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) refreshState();});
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
  const shot=type==='shot';
  const duration = crash ? .25 : shot ? .062 : .105;
  burst.type = crash ? 'sawtooth' : 'sine';
  burst.frequency.setValueAtTime(crash ? 125 : shot ? 920 : type === 'collect' ? 610 : 280, time);
  burst.frequency.exponentialRampToValueAtTime(crash ? 25 : shot ? 132 : type === 'collect' ? 1300 : 100, time + duration);
  gain.gain.setValueAtTime(shot ? .026 : .06, time);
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
    const key = highKey();
    localStorage.setItem(key, String(Math.max(Number(localStorage.getItem(key)) || 0, score)));
  } catch {}
}

// Engine speed follows the driving simulation, with a drop at each upshift.
let engine, engineGain, filter;
function motor(){
  if (!audio || id!=='sunset-rush') return;
  const live=enabled && state==='playing' && activeMode!=='classic' && game?.speed;
  if(!live && !engine) return;
  if(!engine){
    engine = audio.createOscillator();
    engine.type='sawtooth';
    filter=audio.createBiquadFilter();
    filter.type='lowpass';
    engineGain=audio.createGain();
    engineGain.gain.value=0;
    engine.connect(filter).connect(engineGain).connect(audio.destination);
    engine.start();
  }
  const time=audio.currentTime;
  if(!live){engineGain.gain.setTargetAtTime(0,time,.025);return;}
  const v=game.speed(),gear=game.gear?.() || 1;
  const pitch=43+Math.max(0,v-([0,0,12,23,34,44,53][gear]||0))*3;
  engine.frequency.setTargetAtTime(pitch,time,.07);
  filter.frequency.setTargetAtTime(pitch*3.5,time,.08);
  engineGain.gain.setTargetAtTime(.024,time,.04);
}
function stop(next, focus=true, result={}) {
  cancelAnimationFrame(frameId);
  state = next;
  keys.clear();
  pointer = null;
  game?.release?.();
  motor();
  const over = state === 'over';
  const tour = mode === 'tour';
  const high = score > best;
  const daily = window.arcadeDaily?.();
  const won = goal ? score >= goal : daily?.id === id && score >= daily.score;
  if(!tour && over && daily?.id === id && score >= daily.score) {
    try { localStorage.setItem('ln.challenge', String(daily.day)); } catch {}
  }
  if (tour && over && result.won) {
    completed = Math.max(completed,level+1);
    save(stageKey,completed);
    if(id==='sunset-rush' && result.time>0){
      const key='ln.time.'+id+'.'+level;
      save(key,Math.min(result.time,read(key)||Infinity));
    }
  }
  nextLevel=!!(tour && over && result.won && level+1<count);
  saveBest();
  pause.disabled = true;
  overlay.hidden = false;
  overlay.classList.remove('ready');
  get('#result').textContent = over ? won ? t('Challenge complete!', 'Hedefi geçtin!') : high ? t('New personal best!', 'Yeni rekor!') : t('Game over', 'Oyun bitti') : t('Paused', 'Duraklatıldı');
  message.textContent = over ? t('Score ', 'Puan ') + score + t(' · Best ', ' · Rekor ') + best : cue;
  share.hidden = !over || (tour && !result.won);
  share.dataset.stage = tour ? levels[level].dataset.name : '';
  restart.hidden = over && !nextLevel;
  refreshState();
  share.dataset.score = tour?'':String(score);
  share.dataset.mode = activeMode;
  if(!over && targetLabel()) message.textContent = targetLabel()+' · '+cue;
  start.querySelector('span').textContent = over ? t('Play again', 'Yeniden oyna') : t('Resume', 'Devam et');
  if(over && tour){
    get('#result').textContent = result.won ? nextLevel ? t('Stage clear!','Bölüm tamam!') : t('Campaign complete!','Tüm bölümler tamam!') : t('Try again','Tekrar dene');
    message.textContent = (result.summary || t('Score ','Puan ')+score);
    start.querySelector('span').textContent = nextLevel ? t('Next stage','Sonraki bölüm') : t('Play again','Yeniden oyna');
  }
  if(tour && result.won) restart.hidden=true;
  if(focus) start.focus({preventScroll:true});
}

const factories = {'sunset-rush':'createRace','orbit-break':'createFlight','gem-shift':'createPuzzle'};
const options = {
  effect, updateHud, t,
  held: code => keys.has(code),
  thrust: () => keys.has('Space') || keys.has('ArrowUp') || pointer !== null,
  finish: result => stop('over',true,result || {})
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
  if(game && activeMode === mode && activeLevel===level) return;
  replaceCanvas();
  activeLevel=level;
  if (mode !== 'classic') {
    try {
      const [module, THREE] = await Promise.all([import('./'+id+'.js?v=4'), import('./three.module.min.js')]);
      game = module[factories[id]]({...options, canvas, THREE,variant:mode,level});
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        if(event.target === canvas) recover();
      });
      activeMode = mode;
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
  motor();
  overlay.hidden = start.disabled = false;
  restart.hidden=true;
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
    motor();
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
    if(nextLevel)ready('tour',level+1);
    state = 'loading';
    refreshState();
    start.disabled = true;
    restart.hidden = share.hidden = true;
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
  refreshState();
  pause.disabled = false;
  overlay.hidden = true;
  canvas.focus({preventScroll:true});
  const rect = machine.getBoundingClientRect();
  if(rect.top < 0 || rect.bottom>window.innerHeight) machine.scrollIntoView({block:'center',behavior:'instant'});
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
  if (state !== 'playing')return;
  if (event.pointerId === pointer) game.drag?.(...point(event));
  if (event.pointerType !== 'touch') game.hover?.(...point(event));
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
  screenArea.addEventListener(event, e => { if (pointer === e.pointerId) {pointer = null;game?.release?.();} });
}
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('.finder,input,textarea,[contenteditable]')) return;
  if (e.code === 'Escape') machine.classList.remove('fullscreen');
  if (state !== 'playing') return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    suspend();
    return;
  }
  if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyS','KeyW','ShiftLeft','Space','Enter'].includes(e.code)) return;
  if (e.target.closest('button, a') && ['Space','Enter'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  game.key?.(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
