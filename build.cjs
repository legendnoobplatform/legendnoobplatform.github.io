// Run "node build.cjs" to regenerate the static HTML pages and sitemap.
const fs = require('node:fs');
const path = require('node:path');
const root = 'https://legendnoobplatform.github.io';
const write = (name, body) => fs.writeFileSync(path.join(__dirname,name), body.trim().replace(/[ \t]+$/gm, '') + '\n');
const sitemap = [];
const films = new Map();
const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const gameImages = [];
const file = (key, lang) => key === 'home' ? (lang === 'tr' ? '/tr.html' : '/') : '/' + key + (lang === 'tr' ? '-tr' : '') + '.html';
const two = (en,tr) => ({en,tr});
const games = [
  {id:'palm-coast', key:'palm-coast', title:'Palm Coast', cover:'palm-coast.webp',
   type:two('Open world · Driving','Açık dünya · Sürüş'), status:two('Being reworked','Yenileniyor'),
   tags:['open','drive','adventure'], pictures:['pc1.webp','pc2.webp','pc3.webp','pc4.webp'],
   about:two('Drive down Royal St through Downtown, cruise along Marina Drive at sunset and cross the Beacon Key bridge. Step out of your car to explore the waterfront on foot. Downloads are paused while we rework Palm Coast.','Downtown’da Royal St boyunca sür, gün batımında Marina Drive’ı keşfet ve Beacon Key Köprüsü’nü geç. Arabadan inip sahili yürüyerek gez. Palm Coast yenilenirken indirmelere ara verdik.')},
  {id:'deeper-than-us', key:'dtu', title:'Deeper Than Us: Chapter 1', cover:'dtu.jpeg',
   type:two('Survival · Single player','Hayatta kalma · Tek oyunculu'), status:two('In development · 2027','Geliştiriliyor · 2027'),
   tags:['survival','single','atmospheric'], platforms:true,
   about:two('Stay deep. Stay alive. Watch the trailer for the first chapter of our atmospheric single-player survival game. Deeper Than Us is in development for desktop and mobile, with a 2027 release window.','Derinlerde kal, hayatta kal. Atmosferik, tek oyunculu hayatta kalma oyunumuzun ilk bölümünün fragmanını izle. Bilgisayar ve mobil cihazlar için geliştirilen Deeper Than Us’ın 2027’de çıkması planlanıyor.')},
];
const paths = {
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6', compass:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0Zm-6-4-3 6-6 3 3-6Z', download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  cube:'M12 2 2.8 7v10L12 22l9.2-5V7ZM3 7l9 5 9-5M12 12v10',
  heart:'M20.8 4.7a5.6 5.6 0 0 0-7.9 0L12 5.6l-.9-.9a5.6 5.6 0 0 0-7.9 7.9L12 21l8.8-8.4a5.6 5.6 0 0 0 0-7.9Z',
  account:'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  globe:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  play:'M6 4 20 12 6 20Z', left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',arrow:'M3 12h17m-6-6 6 6-6 6',
  gamepad:'M8 5h8q4 0 5 6l1 6q-1 5-5 1l-2-2H9l-2 2q-4 4-5-1l1-6q1-6 5-6ZM6 10.5h4M8 8.5v4m7-1h.1m2.4-2h.1',
  monitor:'M3 4h18v13H3zM12 17v4m-4 0h8',bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',
  share:'M8 12h-1Q4 12 4 15v5h16v-5q0-3-3-3h-1M12 15V2M7 7l5-5 5 5',
  pause:'M8 5v14m8-14v14', expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  speaker:'M3 9v6h4l5 4V5L7 9ZM16 8q4 4 0 8m3-11q7 7 0 14',
  muted:'M3 9v6h4l5 4V5L7 9ZM16 9l6 6m0-6-6 6',
  trophy:'M7 4h10v5a5 5 0 0 1-10 0ZM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 2v6m-4 0h8'
};
function icon(name) {
  const fill = ['play','bolt'].includes(name)?'currentColor':'none';
  return `<svg class="icon ${name}" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" fill="${fill}" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

for(const lang of ['en','tr']) {
  const t = (en,tr) => lang === 'tr' ? tr : en;
  const url = key => file(key,lang);
  const other = t('tr','en');
  const nav = {home:t('Discover','Keşfet'),games:t('Games','Oyunlar'),studio:t('Studio','Stüdyo'),downloads:t('Downloads','İndir')};
  const wish = t('Wishlist','İstek listesi');
  const account = '/account.html?lang='+lang;
  const login=t('Sign in','Oturum aç');
  const searchLabel=t('Search games','Oyun ara');
  const header = (key,section) => `<header>
    <div class="wrap nav">
      <a class="brand" href="${url('home')}"><img src="/logo.webp" alt="LegendNoob Studios" width="152" height="45"></a>
      <div class="sections">
        ${Object.entries(nav).map(([id,label])=>`<a ${section===id?'class="here" aria-current="page"':''} href="${url(id)}">${id==='home'?t('Store','Mağaza'):label}</a>`).join('')}
      </div>
      <div class="tools">
        <a href="${file(key,other)}" lang="${other}" hreflang="${other}" aria-label="${t('Türkçe','English')}" title="${t('Türkçe','English')}">${icon('globe')}${other.toUpperCase()}</a>
        <a href="${url('wishlist')}" class="wish" aria-label="${wish}" title="${wish}">${icon('heart')}<span class="wish-text">${wish}</span><span id="wlc" hidden>0</span></a>
        <a class="account" href="${account}" aria-label="${login}" title="${login}">${icon('account')}<span>${login}</span></a>
      </div>
    </div>
    <div class="wrap subnav"><nav aria-label="${t('Game shortcuts','Oyun kısayolları')}">
      <a href="${url('home')}"${key==='home'?' aria-current="page"':''}>${icon('compass')}${nav.home}</a>
      ${games.map(g=>`<a href="${url(g.id)}"${key===g.id?' aria-current="page"':''}>${g.id==='palm-coast'?'Palm Coast':'Deeper Than Us'}</a>`).join('')}
    </nav>
    <div class="finder" role="search">
      ${icon('search')}<input type="search" id="search" aria-label="${searchLabel}" placeholder="${searchLabel}" autocomplete="off" aria-controls="hits">
      <kbd>/</kbd>
      <div id="hits" hidden>
        ${games.map(g=>`<a href="${url(g.id)}" data-terms="${[g.type.en,g.type.tr,...g.tags].join(' ')}"><img loading="lazy" src="/${g.cover}" alt="">${g.title}</a>`).join('')}
        <p hidden role="status">${t('No matches. Try a game title.','Eşleşme yok. Oyun adıyla ara.')}</p>
      </div>
    </div></div>
  </header>`;
  const footer = `<footer><div class="wrap"><span>© 2026 LegendNoob Studios</span><a href="${url('studio')}">${t('About the studio','Stüdyo hakkında')}</a><a href="/privacy.html">${t('Privacy policy','Gizlilik politikası')}</a></div></footer>`;

  function page(key,title,description,content,{section=key,cover='palm-coast.webp',schema={}}={}) {
    const canonical = root + url(key);
    const film = Boolean(schema.video);
    if(film) films.set(canonical,schema.video);
    const hidden = key==='wishlist';
    if(!hidden) sitemap.push(canonical);
    const data = {'@context':'https://schema.org','@type':key==='home'?'WebSite':'WebPage',name:key==='home'?'LegendNoob Platform':title,
      description, url:canonical, inLanguage:lang,image:root+'/'+cover,publisher:{'@type':'Organization',name:'LegendNoob Studios',url:root+url('studio')},...schema};
    const altLinks = ['en','tr','x-default'].map(language=>`<link rel="alternate" hreflang="${language}" href="${root+file(key,language)}">`).join('\n  ');
    write(url(key)==='/'?'index.html':url(key).slice(1),`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#0a1220">
  ${hidden?'<meta name="robots" content="noindex">':'<meta name="robots" content="max-image-preview:large">'}
  <link rel="canonical" href="${canonical}">
  ${altLinks}
  <link rel="icon" href="/icon.png">
  <meta property="og:site_name" content="LegendNoob Platform">
  <meta property="og:type" content="${film?'video.other':'website'}">${film?`
  <meta property="og:video" content="${schema.video.contentUrl}">
  <meta property="og:video:type" content="video/mp4">
  <meta property="og:video:width" content="1280">
  <meta property="og:video:height" content="720">`:''}
  <meta property="og:locale" content="${t('en_US','tr_TR')}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${root}/${cover}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data)}</script>
  <link rel="stylesheet" href="/community.css">
  <link rel="stylesheet" href="/platform.css?v=6">
  <script defer src="/platform.js?v=6"></script>
  <script defer src="/community.bundle.js?v=6"></script>
  <script defer src="/profile.js?v=6"></script>

</head>
<body data-page="${key}">
  ${header(key,section)}
  <main class="wrap">${content}</main>
  ${footer}
</body>
</html>`);
  }

  const share = `<button class="square" data-share title="${t('Share','Paylaş')}" aria-label="${t('Share','Paylaş')}">${icon('share')}</button><span class="toast" role="status"></span>`;
  const [coast,deep]=games;
  const gameLink=g=>`<a class="primary" href="${url(g.id)}">${t('Game page','Oyunu incele')}${icon('arrow')}</a>`;
  const card = g => `<a class="card ${g.id}" href="${url(g.id)}">
    <div class="art"><img src="/${g.cover}" width="640" height="360" alt=""></div>
    <div class="summary"><div><h3>${g.title}</h3><span>${g.type[lang]} · ${g.status[lang]}</span></div>${icon('arrow')}</div>
  </a>`;
  const grid = `<div class="grid">${games.map(card).join('\n')}</div>`;
  const heading = (title,copy)=>`<div class="heading"><h1>${title}</h1><p>${copy}</p></div>`;
  const trailer = `<video id="film" class="trailer" src="/trailer.mp4" controls playsinline preload="none" poster="/dtu.jpeg" aria-label="${t('Deeper Than Us trailer','Deeper Than Us fragmanı')}"></video>`;
  const film = {'@type':'VideoObject',name:t('Deeper Than Us Chapter 1 trailer','Deeper Than Us Bölüm 1 fragmanı'),
    description:deep.about[lang],thumbnailUrl:[root+'/dtu.jpeg'],contentUrl:root+'/trailer.mp4',
    uploadDate:'2026-12-29T13:33:55+03:00',duration:'PT25.4S'};
  const feature = `<section class="hero">
    <h1 class="sr">LegendNoob Studios · Palm Coast &amp; Deeper Than Us</h1>
    <div class="shelf-line"><h2>${t('Featured game','Öne çıkan oyun')}</h2><span></span>
      <a class="more" href="${url('games')}">${t('All games','Tüm oyunlar')}${icon('arrow')}</a></div>
    <article class="slide palm-coast">
      <a class="stage" href="${url(coast.id)}" aria-label="Palm Coast">
        <img class="backdrop" src="/palm-coast.webp" alt="" fetchpriority="high"><img class="preview" alt="" hidden>
      </a>
      <div class="info">
        <h2><a href="${url(coast.id)}">Palm Coast</a></h2>
        <div class="filmstrip">${coast.pictures.map((img,n)=>`<button class="peek" aria-label="${t('Preview screenshot','Görüntüyü önizle')} ${n+1}" aria-pressed="false"><img src="/${img}" alt=""></button>`).join('')}</div>
        <p>${t('Drive from Downtown to the Beacon Key bridge, then leave your car and explore the waterfront on foot.','Downtown’dan Beacon Key Köprüsü’ne kadar sür. Arabayı park edip sahili yürüyerek keşfet.')}</p>
        <div class="tags">${coast.type[lang].split(' · ').map(k=>`<span>${k}</span>`).join('')}</div>
        <div class="hero-actions"><b>${coast.status[lang]}</b>${gameLink(coast)}</div>
      </div>
    </article>
  </section>
  <section class="shelf second-game">
    <div class="shelf-line"><h2>${t('Trailer','Oyun fragmanı')}</h2><span></span><a class="more" href="${url(deep.id)}">Deeper Than Us ${icon('arrow')}</a></div>
    <article class="slide deep">
      <div class="film-frame">${trailer}</div>
      <div class="info">
        <p class="eyebrow">${deep.type[lang]}</p>
        <h2><a href="${url(deep.id)}">Deeper Than Us</a></h2>
        <p>${deep.about[lang]}</p>
        <div class="tags"><span>PC</span><span>${t('Mobile','Mobil')}</span></div>
        <div class="hero-actions"><b>2027</b>${gameLink(deep)}</div>
      </div>
    </article>
  </section>`;
  const bio=t('LegendNoob Studios is developing two games. Explore the coast by car in Palm Coast or watch the first chapter of the single-player survival game Deeper Than Us.','LegendNoob Studios iki oyun geliştiriyor. Palm Coast’un sahil yollarına göz at veya tek oyunculu hayatta kalma oyunu Deeper Than Us’ın ilk bölüm fragmanını izle.');
  const storeDesc=t('See Palm Coast screenshots and watch the Deeper Than Us trailer. Follow development and release news from LegendNoob Studios.','Palm Coast ekran görüntülerini incele, Deeper Than Us fragmanını izle. LegendNoob Studios oyunlarının geliştirme ve çıkış haberlerini takip et.');
  page('home','LegendNoob Studios | Palm Coast &amp; Deeper Than Us',storeDesc,feature,{schema:{alternateName:['LegendNoob Studios','LegendNoob Platform']}});
  page('games',nav.games+' | LegendNoob Studios',storeDesc,heading(nav.games,storeDesc)+grid,
    {schema:{'@type':'CollectionPage',mainEntity:{'@type':'ItemList',itemListElement:games.map((g,i)=>({'@type':'ListItem',position:i+1,name:g.title,url:root+url(g.id)}))}}});
  page('studio',nav.studio+' | LegendNoob Studios',bio,heading('LegendNoob Studios',bio)+grid,
    {schema:{'@type':'AboutPage',mainEntity:{'@type':'Organization',name:'LegendNoob Studios',url:root,sameAs:['https://www.youtube.com/@LegendNoobreall']}}});
  const downloads = t('Palm Coast downloads are paused during development. Deeper Than Us is not available for download yet.','Palm Coast yenilenirken indirmelere ara verdik. Deeper Than Us henüz indirilemiyor.');
  page('downloads',nav.downloads+' | LegendNoob Studios',downloads,heading(nav.downloads,downloads)+
    `<div class="download-list">${games.map(g=>`<a href="${url(g.id)}"><b>${g.title}</b><span>${g.status[lang]}</span>${icon('arrow')}</a>`).join('')}</div>`);
  page('wishlist',wish+' | LegendNoob Platform',wish,heading(wish,t('Sign in to sync your wishlist across devices.','İstek listeni diğer cihazlarında da görmek için giriş yap.'))+`
    <p id="wishlist-sync-status" role="status"></p>
    <button id="merge-local-wishlist" class="secondary" hidden>${t('Import this browser’s wishlist','Tarayıcıdaki listeyi içe aktar')}</button>
    <div id="wlist" class="grid">${games.map(g=>`<div class="hide" data-wr="${g.key}">${card(g)}<button class="secondary" data-wl="${g.key}">${t('Remove','Kaldır')}</button></div>`).join('')}</div>
    <div id="wempty" hidden>${t('Your wishlist is empty.','İstek listen boş.')} <a class="more" href="${url('games')}">${nav.games}${icon('arrow')}</a></div>`);
  const comments = `<template id="community-template">
    <section class="community-panel">
      <h2>${t('Comments','Yorumlar')}</h2><div data-comments></div>
      <p data-comment-tip><a href="${account}">${t('Sign in to leave a comment','Yorum yazmak için giriş yap')}</a></p>
      <form method="post" hidden><label>${t('Your comment','Yorumun')}</label><textarea rows="4" maxlength="1000" required></textarea>
      <button class="primary">${t('Submit for review','İncelemeye gönder')}</button></form>
      <p role="status" aria-live="polite"></p>
    </section></template>`;
  const back = section=>`<a class="back" href="${url(section)}">${icon('left')}${nav[section]}</a>`;
  for(const g of games){
    gameImages.push({url:root+url(g.id),images:[g.cover,...(g.pictures||[])]});
    const media = g===deep?trailer:`<div class="gallery">
      <img class="poster" src="/${g.cover}" alt="${g.title}">
      <div class="thumbs">${[g.cover,...g.pictures].map((img,i)=>`<button aria-label="${t('Show image','Görüntüyü göster')} ${i+1}" aria-pressed="${i===0}"><img src="/${img}" alt=""></button>`).join('')}</div>
    </div>`;
    const specs=g===deep?t('To be announced','Daha sonra duyurulacak'):t('Minimum · GTX 1030 or better, 4 GB RAM, 4 GB VRAM, 2 GB SSD','Minimum · GTX 1030 veya üstü, 4 GB RAM, 4 GB VRAM, 2 GB SSD');
    const otherGame=g===deep?coast:deep;
    page(g.id,g.title+' | LegendNoob Studios',g.about[lang],`${back('games')}
      <section id="v-${g.id}">
        <div class="row"><h1>${g.title}</h1><div class="actions">${share}</div></div>
        <div class="detail">
          <div>${media}</div>
          <aside><p class="eyebrow">${g.type[lang]}</p><h2>${g.status[lang]}</h2>
          <p>${g.about[lang]}</p>
          ${g.platforms?'<p>Windows · macOS · Linux · Android · iOS</p>':''}
          <button class="primary" data-wl="${g.key}" disabled>${t('Add to wishlist','İstek listesine ekle')}</button>
          <div id="wishlist-sync-status" role="status"></div></aside>
        </div>
        <details><summary>${t('System requirements','Sistem gereksinimleri')}</summary><p>${specs}</p></details>
      </section>${comments}
      <div class="download-list"><a href="${url(otherGame.id)}"><b>${otherGame.title}</b><span>${otherGame.type[lang]}</span>${icon('arrow')}</a></div>`,
      {section:'games',cover:g.cover,schema:{'@type':'VideoGame',name:g.title,genre:g.type[lang],...(g===deep?{gamePlatform:['Windows','macOS','Linux','Android','iOS'],video:film}:{})}});
  }
}
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${sitemap.map(url=>{
  const f=films.get(url);
  if(!f) return `  <url><loc>${xml(url)}</loc></url>`;
  return `  <url>
    <loc>${xml(url)}</loc>
    <video:video>
      <video:thumbnail_loc>${xml(f.thumbnailUrl[0])}</video:thumbnail_loc>
      <video:title>${xml(f.name)}</video:title>
      <video:description>${xml(f.description)}</video:description>
      <video:content_loc>${xml(f.contentUrl)}</video:content_loc>
      <video:duration>25</video:duration>
      <video:publication_date>${f.uploadDate}</video:publication_date>
    </video:video>
  </url>`;
}).join('\n')}
</urlset>`);
write('game-images.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${gameImages.map(({url,images})=>`  <url>
    <loc>${url}</loc>
${images.map(name=>`    <image:image><image:loc>${root}/${name}</image:loc></image:image>`).join('\n')}
  </url>`).join('\n')}
</urlset>`);
write('sitemap.txt',sitemap.join('\n'));
