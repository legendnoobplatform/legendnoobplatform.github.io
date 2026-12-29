'use strict';

(() => {
  const tr = document.documentElement.lang === 'tr';
  const text = (en, turkish) => tr ? turkish : en;
  const page = document.body.dataset.page;
  const input = document.querySelector('#search');
  const finder = document.querySelector('.finder');
  const hits = document.querySelector('#hits');
  const results = Array.from(hits.querySelectorAll('a'));
  const normalize = title => title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
  function search() {
    const query = normalize(input.value.trim()).split(/\s+/);
    let any = false;
    for(const result of results) {
      const haystack = normalize(result.textContent+' '+result.dataset.terms);
      result.hidden = !query.every(word => haystack.includes(word));
      if(!result.hidden) any = true;
    }
    hits.querySelector('p').hidden = any;
    hits.hidden = false;
  }
  input.addEventListener('input', search);
  input.addEventListener('focus', search);
  input.addEventListener('click', search);
  finder.addEventListener('focusout', e => {
    if (!finder.contains(e.relatedTarget)) hits.hidden = true;
  });
  document.addEventListener('pointerdown',e => {
    if (!finder.contains(e.target)) hits.hidden=true;
  });
  document.addEventListener('keydown', e => {
    if(e.ctrlKey || e.metaKey || e.altKey || e.target.closest('textarea,[contenteditable]')) return;
    if(e.key==='/' && !e.target.closest('input') && !document.body.dataset.game) {
      e.preventDefault();
      input.focus();
    }
    if(!finder.contains(e.target)) return;
    if(e.key==='Escape') {
      e.preventDefault();
      input.focus();
      hits.hidden = true;
      return;
    }
    const visible=results.filter(r=>!r.hidden);
    if(e.key==='Enter' && e.target===input && !hits.hidden) {
      e.preventDefault();
      visible[0]?.click();
    }
    if(e.key==='ArrowDown' || e.key==='ArrowUp') {
      e.preventDefault();
      hits.hidden=false;
      const step=e.key==='ArrowDown'?1:-1;
      const index=visible.indexOf(document.activeElement);
      (visible[index<0 && step<0?visible.length-1:index+step] || input).focus();
    }
  });
  const tasks = [
    ['sunset-rush','Sunset Rush',1200],
    ['orbit-break','Orbit Break',550],
    ['gem-shift','Gem Shift',1650]
  ];
  window.arcadeDaily = () => {
    const day=Math.floor(Date.now()/86400000);
    const [id,title,score]=tasks[day % tasks.length];
    return {id,title,score,day};
  };
  const mission = document.getElementById('challenge');
  function renderDaily() {
    if(!mission) return;
    const {id,title,score,day}=window.arcadeDaily();
    let completed=false;
    try {completed = Number(localStorage.getItem('ln.challenge'))===day;} catch {}
    mission.querySelector('h2').textContent = title+' · '+score+text(' points',' puan');
    mission.querySelector('.hint').textContent = completed
      ? text('Complete! Come back tomorrow for a new goal.','Tamamlandı! Yarın yeni bir hedef seni bekliyor.')
      : text('Reach the target in one run before 00:00 UTC.','TSİ 03.00’e kadar tek turda hedef puana ulaş.');
    mission.querySelector('a').href = '/'+id+(tr?'-tr':'')+'.html?mode=endless';
    mission.querySelector('img').src = '/'+id+'-small.webp';
    mission.hidden=false;
  }
  renderDaily();
  window.addEventListener('pageshow',renderDaily);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) renderDaily()});
  if (page === 'home') {
    const oldRoutes = new Set(['palm-coast', 'gold-hunt', 'deeper-than-us', 'games', 'downloads',
      'studio', 'wishlist', 'war-of-legacy', 'broken-time', 'deeper-than-us-chapter-2']);
    function migrate() {
      const key = location.hash.slice(1);
      if (oldRoutes.has(key)) location.replace('/' + key + (tr ? '-tr' : '') + '.html' + location.search);
    }
    migrate();
    window.addEventListener('hashchange', migrate);
    const slides = [...document.querySelectorAll('.slide')];
    const dots = [...document.querySelectorAll('.select')];
    let current = 0;
    function selectSlide(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = current !== i;
        dots[i].setAttribute('aria-pressed', String(current === i));
      });
    }
    dots.forEach((dot, index) => dot.addEventListener('click', () => selectSlide(index)));
    for (const button of document.querySelectorAll('[data-shift]')) {
      button.addEventListener('click', () => selectSlide(current + Number(button.dataset.shift)));
    }
    let touch;
    const hero = document.querySelector('.hero');
    hero.addEventListener('touchstart', e => { touch = e.touches[0]; }, {passive: true});
    hero.addEventListener('touchend', e => {
      if (!touch) return;
      const dx = touch.clientX - e.changedTouches[0].clientX;
      const dy = touch.clientY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > Math.max(54, Math.abs(dy))) selectSlide(current + Math.sign(dx));
    });
  }


  for(const article of document.querySelectorAll('.slide')){
    const preview = article.querySelector('.preview');
    const buttons = [...article.querySelectorAll('.peek')];
    let pinned;
    function selectImage(button){
      preview.hidden=!button;
      if(button)preview.src=button.querySelector('img').src;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
    }
    for(const button of buttons){
      button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')selectImage(button);});
      button.addEventListener('pointerleave',()=>selectImage(pinned));
      button.addEventListener('click',()=>{
        pinned = pinned===button ? null : button;
        selectImage(pinned);
      });
    }
  }
  const groups = [...document.querySelectorAll('[data-group]')];
  const entries = [...document.querySelectorAll('[data-item]')];
  const items = [...document.querySelectorAll('.inspect')];
  function highlight(index){
    entries.forEach((a,i)=>a.classList.toggle('chosen',i===index));
    items.forEach((a,i)=>a.hidden=i!==index);
  }
  groups.forEach((button,i)=>{
    button.addEventListener('click',()=>{
      groups.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      entries.forEach((link,n)=>link.hidden=Math.floor(n/3)!==i);
      highlight(i*3);
    });
  });
  entries.forEach((link,i)=>{
    link.addEventListener('pointerenter',()=>highlight(i));
    link.addEventListener('focus',()=>highlight(i));
  });
  highlight(0);
  const viewer=document.querySelector('.viewer');
  if(viewer){
    for(const button of document.querySelectorAll('.gallery-shots .peek')){
      button.addEventListener('click',()=>{
        viewer.querySelector('img').src=button.querySelector('img').src;
        viewer.showModal();
      });
    }
    viewer.addEventListener('click',()=>viewer.close());
  }
  function refreshLibrary(){
    for(const row of document.querySelectorAll('[data-save]')){
      let progress=0;
      try {progress=Number(localStorage.getItem('ln.tour.'+row.dataset.save))||0;} catch {}
      const total=Number(row.dataset.total);
      const done=Math.max(0,Math.min(total,Math.floor(progress)));
      row.querySelector('progress').value=done;
      row.querySelector('.completion span').textContent=done+' / '+total+text(' stages complete',' bölüm tamamlandı');
      row.querySelector('.more').firstChild.textContent=done ? done===total ? text('Replay','Tekrar oyna') : text('Continue','Devam et') : text('Play now','Hemen oyna');
    }
  }
  refreshLibrary();
  window.addEventListener('storage',refreshLibrary);
  window.addEventListener('pageshow',refreshLibrary);

  const countdown = document.querySelector('[data-countdown]');
  if (countdown) {
    const release = new Date(2027, 0, 15).getTime();
    function tick() {
      const left = Math.floor((release - Date.now()) / 1000);
      if (left <= 0) {
        countdown.hidden = true;
        return;
      }
      const clock = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
      countdown.textContent = Math.floor(left / 86400) + text('d ', ' gün ') + clock.map(n => String(n).padStart(2, '0')).join(':');
      setTimeout(tick, 1000);
    }
    tick();
  }

  const thumbs = document.querySelectorAll('.thumbs button');
  for (const thumb of thumbs) {
    thumb.addEventListener('click', () => {
      document.querySelector('.gallery .poster').src = thumb.querySelector('img').src;
      thumbs.forEach(item => item.setAttribute('aria-pressed', String(item === thumb)));
    });
  }
  if (page === 'games') {
    const filters = [...document.querySelectorAll('.filters input')];
    const clear = document.getElementById('clear');
    const cards = [...document.querySelectorAll('[data-tags]')];
    const status = document.getElementById('matches');
    function filter() {
      const selected = filters.filter(input => input.checked).map(input => input.value);
      let count = 0;
      for (const card of cards) {
        const tags = card.dataset.tags.split(' ');
        card.hidden = !selected.every(tag => tags.includes(tag));
        if (!card.hidden) count++;
      }
      status.textContent = count ? count + text(count === 1 ? ' game' : ' games', ' oyun') : text('No matching games.', 'Eşleşen oyun yok.');
      clear.hidden = selected.length === 0;
    }
    clear.addEventListener('click', () => {
      filters.forEach(input => { input.checked = false; });
      filter();
    });
    filters.forEach(input => input.addEventListener('change', filter));
    filter();
  }

  function refreshScores(){
    for (const label of document.querySelectorAll('[data-best]')) {
    try {
      const score = Number(localStorage.getItem('ln.best.' + label.dataset.best));
      label.textContent = score > 0 ? String(score) : page === 'arcade' ? '—' : '0';
    } catch {}
    }
  }
  refreshScores();
  window.addEventListener('pageshow', refreshScores);
  window.addEventListener('storage', () => {refreshScores();renderDaily()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) refreshScores()});
  function renewDay(){
    setTimeout(() => {
      renderDaily();
      document.dispatchEvent(new Event('daychange'));
      renewDay();
    },86400000 - Date.now()%86400000 + 50);
  }
  renewDay();

  for (const button of document.querySelectorAll('[data-share]')) {
    button.addEventListener('click', async () => {
      const msg = button.parentElement.querySelector('.toast');
      const link = new URL(button.dataset.link || document.querySelector('link[rel=canonical]').href,location.origin);
      const title = button.dataset.title || document.querySelector('h1').textContent;
      const score = button.dataset.score;
      if (score) {
        link.searchParams.set('beat',score);
        if(button.dataset.mode === 'classic') link.searchParams.set('mode','classic');
      }
      const url = link.href;
      const stage=button.dataset.stage;
      const line = stage ? text('I cleared '+stage+' in '+title+'! Can you finish the campaign?',title+' oyununda '+stage+' bölümünü geçtim! Tüm bölümleri bitirebilir misin?') : score ? text('I scored ' + score + ' in ' + title + '. Can you beat me?', title + ' oyununda ' + score + ' puan aldım. Beni geçebilir misin?') : title;
      try {
        if (navigator.share) {
          await navigator.share({title, text: line, url});
          return;
        }
        await navigator.clipboard.writeText(score || stage ? line + ' ' + url : url);
        msg.textContent = text('Copied!', 'Kopyalandı!');
        setTimeout(() => { msg.textContent = ''; }, 2400);
      } catch (err) {
        if (err.name !== 'AbortError') window.prompt(text('Copy the link', 'Bağlantıyı kopyala'), line + ' ' + url);
      }
    });
  }
})();
