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
  if (page === 'home') {
    const oldRoutes = new Set(['palm-coast','deeper-than-us','games','downloads','studio','wishlist']);
    function migrate() {
      const key = location.hash.slice(1);
      if (oldRoutes.has(key)) location.replace('/' + key + (tr ? '-tr' : '') + '.html' + location.search);
    }
    migrate();
    window.addEventListener('hashchange', migrate);
  }
  for(const article of document.querySelectorAll('.slide.palm-coast')){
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
  const thumbs = document.querySelectorAll('.thumbs button');
  for (const thumb of thumbs) {
    thumb.addEventListener('click', () => {
      document.querySelector('.gallery .poster').src = thumb.querySelector('img').src;
      thumbs.forEach(item => item.setAttribute('aria-pressed', String(item === thumb)));
    });
  }
  for (const button of document.querySelectorAll('[data-share]')) {
    button.addEventListener('click', async () => {
      const msg = button.parentElement.querySelector('.toast');
      const link = new URL(button.dataset.link || document.querySelector('link[rel=canonical]').href,location.origin);
      const title = button.dataset.title || document.querySelector('h1').textContent;
      const url = link.href;
      try {
        if (navigator.share) {
          await navigator.share({title, text: title, url});
          return;
        }
        await navigator.clipboard.writeText(url);
        msg.textContent = text('Copied!', 'Kopyalandı!');
        setTimeout(() => { msg.textContent = ''; }, 2400);
      } catch (err) {
        if (err.name !== 'AbortError') window.prompt(text('Copy the link', 'Bağlantıyı kopyala'), url);
      }
    });
  }
})();
