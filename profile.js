'use strict';

(() => {
  const client = window.legendCommunityClient;
  if (!client) return;
  const tr=document.documentElement.lang==='tr';
  const say=(en,turkish)=>tr?turkish:en;
  const accountLink=document.querySelector('.tools a.account');
  if(accountLink) watchUser(id=>{
    const label=id?say('My profile','Profilim'):say('Sign in','Oturum aç');
    accountLink.classList.toggle('logged-in',Boolean(id));
    accountLink.querySelector('span').textContent=label;
    accountLink.title=label;
    accountLink.setAttribute('aria-label',label);
  });
  const form = document.getElementById('profile-settings');
  if (form) startProfile(form);
  const list = document.getElementById('wlist');
  if (list || document.getElementById('wlc')) startWishlist(list);

  function watchUser(callback) {
    let previous;
    client.auth.onAuthStateChange((_, session) => {
      const id = session?.user.id ?? null;
      if (previous === id) return;
      previous = id;
      setTimeout(() => { if (previous === id) callback(id); }, 0);
    });
  }

  async function avatarData(file) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
      throw new Error(say('Choose a PNG, JPEG or WebP image under 5 MB.','5 MB altı PNG, JPEG veya WebP dosyası seç.'));
    }
    const bitmap = await createImageBitmap(file);
    try {
      if (bitmap.width > 6000 || bitmap.height > 6000) throw new Error(say('Choose an image under 6000 pixels on each side.','Görselin eni ve boyu 6000 pikseli geçemez.'));
      const size = Math.min(bitmap.width, bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      canvas.getContext('2d').drawImage(bitmap, (bitmap.width-size)/2, (bitmap.height-size)/2, size, size, 0, 0, 192, 192);
      const image = canvas.toDataURL('image/webp', .84);
      if (!image.startsWith('data:image/webp;base64,') || image.length > 100_000) throw new Error(say('This image could not be compressed. Choose another picture.','Bu görsel sıkıştırılamadı. Başka bir görsel seç.'));
      return image;
    } finally {
      bitmap.close();
    }
  }

  function startProfile(form) {
    const image = document.getElementById('profile-picture');
    const status = document.getElementById('profile-status');
    const name = form.elements.displayName;
    const file = document.getElementById('avatar-file');
    let user = null;
    let avatar = null;
    const button = form.querySelector('button');
    function showAvatar(value) {
      avatar = value;
      image.hidden = !value;
      if (value) image.src = value;
      else image.removeAttribute('src');
    }
    button.disabled = true;
    watchUser(async id => {
      user = id;
      form.reset();
      showAvatar(null);
      button.disabled = true;
      status.textContent = '';
      if (!id) return;
      const { data, error } = await client.from('legend_profiles').select('display_name, avatar').eq('user_id', id).maybeSingle();
      if (user !== id) return;
      if (error) {
        status.textContent = say('Could not load your profile. Reload to retry.','Profil yüklenemedi. Sayfayı yenileyerek tekrar dene.');
        return;
      }
      name.value = data?.display_name || '';
      showAvatar(data?.avatar ?? null);
      button.disabled = false;
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!user || button.disabled) return;
      const owner = user;
      button.disabled = true;
      try {
        const displayName = name.value.trim();
        if (displayName.length < 2) throw new Error(say('Enter at least two characters for your display name.','Görünen adın en az iki karakter olmalı.'));
        const nextAvatar = file.files[0] ? await avatarData(file.files[0]) : form.elements.removeAvatar.checked ? null : avatar;
        if (owner !== user) return;
        const { error } = await client.from('legend_profiles').upsert({ user_id: owner, display_name: displayName, avatar: nextAvatar });
        if (owner !== user) return;
        if (error) throw new Error(say('Could not save your profile. Try again.','Profil kaydedilemedi. Yeniden dene.'));
        showAvatar(nextAvatar);
        file.value = '';
        form.elements.removeAvatar.checked = false;
        status.textContent = say('Profile saved.','Profil kaydedildi.');
      } catch (error) {
        if (owner === user) status.textContent = error.message;
      } finally {
        if (owner === user) button.disabled = false;
      }
    });
  }

  function startWishlist(list) {
    const rows = [...document.querySelectorAll('[data-wr]')];
    const games = new Set(['palm-coast','dtu']);
    const localize = (english, turkish) => document.documentElement.lang === 'tr' ? turkish : english;
    const buttons = [...document.querySelectorAll('[data-wl]')];
    const empty = document.getElementById('wempty');
    const badge = document.getElementById('wlc');
    const status = document.getElementById('wishlist-sync-status') || document.createElement('span');
    const importButton = document.getElementById('merge-local-wishlist');
    let guest = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem('wl') || '{}');
      guest = new Set([...games].filter(key => saved?.[key] === true));
    } catch {}
    let owned = new Set();
    let user = null;
    let waiting = true;
    let loadFailed = false;
    const pending = new Set();
    function render() {
      const items = user ? owned : guest;
      for (const row of rows) row.classList.toggle('hide', !items.has(row.dataset.wr));
      for (const button of buttons) {
        const key = button.dataset.wl;
        button.disabled = waiting || loadFailed || pending.has(key);
        if (!list?.contains(button)) {
          const active = items.has(key);
          button.textContent = active ? localize('✓ On your wishlist','✓ İstek listende') : localize('+ Add to wishlist','+ İstek listesine ekle');
          button.classList.toggle('on', active);
          button.setAttribute('aria-pressed', String(active));
        }
      }
      badge.textContent = String(items.size);
      badge.hidden = !items.size;
      if (!list) return;
      const hint = document.querySelector('.heading p');
      if(hint) hint.hidden = Boolean(user);
      empty.hidden = waiting || loadFailed || items.size > 0;
      importButton.hidden = !user || [...guest].every(key => owned.has(key));
      importButton.disabled = waiting || loadFailed || pending.size > 0;
    }
    render();
    watchUser(async id => {
      user = id;
      owned = new Set();
      pending.clear();
      waiting = Boolean(id);
      loadFailed = false;
      status.textContent = id ? localize('Loading your saved wishlist…','İstek listen yükleniyor…') : localize('Saved on this browser while signed out.','Oturum kapalıyken bu tarayıcıya kaydedilir.');
      render();
      if (!id) return;
      const { data, error } = await client.from('legend_wishlist').select('game').eq('user_id', id);
      if (user !== id) return;
      waiting = false;
      loadFailed = Boolean(error);
      if (!error) owned = new Set(data.map(row => row.game).filter(game => games.has(game)));
      status.textContent = error ? localize('Could not load your wishlist. Reload to retry.','Liste yüklenemedi. Sayfayı yenile.') : localize('Saved to your account.','Hesabına kaydedildi.');
      render();
    });
    for (const button of buttons) button.addEventListener('click', async () => {
      const key = button.dataset.wl;
      if (!games.has(key) || waiting || pending.has(key)) return;
      if (!user) {
        if (!guest.delete(key)) guest.add(key);
        try { localStorage.setItem('wl', JSON.stringify(Object.fromEntries([...guest].map(game => [game, true])))); } catch {}
        render();
        return;
      }
      const owner = user;
      const remove = owned.has(key);
      pending.add(key);
      render();
      const table = client.from('legend_wishlist');
      const { error } = remove
        ? await table.delete().eq('user_id', owner).eq('game', key)
        : await table.upsert({ user_id: owner, game: key }, { ignoreDuplicates: true });
      if (user !== owner) return;
      pending.delete(key);
      if (error) status.textContent = localize('Could not save the change. Try again.','Değişiklik kaydedilemedi. Yeniden dene.');
      else {
        if (remove) owned.delete(key);
        else owned.add(key);
        status.textContent = localize('Saved to your account.','Hesabına kaydedildi.');
      }
      render();
    });
    importButton?.addEventListener('click', async () => {
      if (!user || waiting || pending.size) return;
      const owner = user;
      const newGames = [...guest].filter(key => !owned.has(key));
      if (!newGames.length) return;
      waiting = true;
      render();
      const { error } = await client.from('legend_wishlist').upsert(newGames.map(game => ({ user_id: owner, game })), { ignoreDuplicates: true });
      if (user !== owner) return;
      waiting = false;
      if (!error) for (const game of newGames) owned.add(game);
      status.textContent = error ? localize('Could not import the wishlist. Try again.','Liste içe aktarılamadı. Yeniden dene.') : localize('Browser wishlist imported.','Liste içe aktarıldı.');
      render();
    });
  }
})();
