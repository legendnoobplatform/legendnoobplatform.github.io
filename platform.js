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
  const filters=document.querySelector('[data-catalog-filters]');
  if(filters){
    filters.hidden=false;
    filters.addEventListener('click',event=>{
      const button=event.target.closest('button[data-filter]');
      if(!button)return;
      const selected=button.dataset.filter;
      for(const control of filters.querySelectorAll('button'))control.setAttribute('aria-pressed',String(control===button));
      for(const game of document.querySelectorAll('[data-release-state]'))game.hidden=selected!=='all'&&game.dataset.releaseState!==selected;
    });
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
  for(const gallery of document.querySelectorAll('[data-gallery]')){
    const strip=gallery.querySelector('.stills'),preview=gallery.querySelector('.stage img,.poster');
    const frames=Array.from(strip.querySelectorAll('button'));
    const show=button=>{
      preview.src=button.querySelector('img').getAttribute('src');
      preview.alt='Deeper Than Us · '+button.getAttribute('aria-label');
      for(const frame of frames)frame.setAttribute('aria-pressed',String(frame===button));
    };
    strip.hidden=false;
    frames.forEach((button,i)=>{
      button.onclick=()=>show(button);
      button.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const target=frames[(i+frames.length+(e.key==='ArrowLeft'?-1:1))%frames.length];
        target.focus();show(target);
      };
    });
  }
  if(page==='kiyikent-map'){
    const $=s=>document.querySelector(s);
    const items=new Map([...document.querySelectorAll('[data-spot]')].map(b=>[b.dataset.spot,b]));
    const pins=[...document.querySelectorAll('[data-pin]')];
    const share=$('[data-route-share]'),clear=$('[data-clear]'),list=$('.itinerary ol'),lang=$('.tools a[hreflang]');
    let stops=[];
    function render(rewrite=true){
      const hash=stops.length?'#route='+stops.join('.'):'';
      if(rewrite)history.replaceState(history.state,'',location.pathname+location.search+hash);
      if(lang)lang.hash=hash;
      share.dataset.link=location.pathname+hash;
      share.disabled=clear.disabled=stops.length===0;
      $('.itinerary .toast').textContent='';
      $('[data-no-stops]').hidden=!!stops.length;
      $('[data-total]').textContent=stops.length+' / '+items.size;
      list.replaceChildren();
      for(const [id,b] of items)b.setAttribute('aria-pressed',String(stops.includes(id)));
      for(const pin of pins){
        const index=stops.indexOf(pin.dataset.pin);
        pin.setAttribute('aria-pressed',String(index>=0));
        pin.querySelector('text').textContent=index>=0?index+1:'+';
      }
      for(const id of stops){
        const li=document.createElement('li'),remove=document.createElement('button');
        li.textContent=items.get(id).querySelector('b').textContent;
        remove.textContent='×';remove.setAttribute('aria-label',text('Remove ','Kaldır · ')+li.textContent);
        remove.onclick=()=>{toggle(id);items.get(id).focus({preventScroll:true})};
        li.append(remove);list.append(li);
      }
    }
    function toggle(id){stops=stops.includes(id)?stops.filter(s=>s!==id):[...stops,id];render()}
    function load(){
      if(location.hash==='#profile')return;
      const value=new URLSearchParams(location.hash.slice(1)).get('route')||'';
      stops=[...new Set(value.slice(0,120).split('.').filter(id=>items.has(id)))];
      render(false);
    }
    for(const [id,b] of items)b.onclick=()=>toggle(id);
    for(const pin of pins){
      pin.addEventListener('click',()=>toggle(pin.dataset.pin));
      pin.addEventListener('keydown',e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(pin.dataset.pin)}
      });
    }
    clear.onclick=()=>{stops=[];render()};
    $('[data-example]').onclick=()=>{stops=['yakamoz','market','metro'];render()};
    window.addEventListener('hashchange',load);
    load();
  }
  for (const button of document.querySelectorAll('[data-share],[data-route-share]')) {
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
