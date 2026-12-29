'use strict';

(() => {
  const tr = document.documentElement.lang === 'tr';
  const text = (en, turkish) => tr ? turkish : en;
  const page = document.body.dataset.page;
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

  for (const label of document.querySelectorAll('[data-best]')) {
    try {
      const score = Number(localStorage.getItem('ln.best.' + label.dataset.best));
      if (score > 0) label.textContent = String(score);
    } catch {}
  }

  for (const button of document.querySelectorAll('[data-share]')) {
    button.addEventListener('click', async () => {
      const msg = button.parentElement.querySelector('.toast');
      const url = document.querySelector('link[rel=canonical]').href;
      const title = document.querySelector('h1').textContent;
      const score = button.dataset.score;
      const line = score ? text('I scored ' + score + ' in ' + title + '. Can you beat me?', title + ' oyununda ' + score + ' puan aldım. Beni geçebilir misin?') : title;
      try {
        if (navigator.share) {
          await navigator.share({title, text: line, url});
          return;
        }
        await navigator.clipboard.writeText(score ? line + ' ' + url : url);
        msg.textContent = text('Copied!', 'Kopyalandı!');
        setTimeout(() => { msg.textContent = ''; }, 2400);
      } catch (err) {
        if (err.name !== 'AbortError') window.prompt(text('Copy the link', 'Bağlantıyı kopyala'), line + ' ' + url);
      }
    });
  }
})();
