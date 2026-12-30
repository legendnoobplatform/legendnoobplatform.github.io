// Run "node build.cjs" to regenerate the static HTML pages and sitemap.
const fs = require('node:fs');
const path = require('node:path');
const root = 'https://legendnoobplatform.github.io';
const write = (name, body) => fs.writeFileSync(path.join(__dirname,name), body.trim().replace(/[ \t]+$/gm, '') + '\n');
const revision='30';
const updatedPages=new Set(['home','games','downloads','updates','deeper-than-us','palm-coast','deeper-than-us-guide','kiyikent-map']);
const updatedOn='2026-12-30';
const deeperScreens=['dtu-kiyikent.jpg','dtu-exploration-map.jpg','dtu-coop-menu.jpg'];
write('store-version.txt',revision);
const sitemap = [], catalog=[];

const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const gameImages = [];
const file = (key, lang) => key === 'home' ? (lang === 'tr' ? '/tr.html' : '/') : '/' + key + (lang === 'tr' ? '-tr' : '') + '.html';
const two = (en,tr) => ({en,tr});
const games = [
  {id:'palm-coast', key:'palm-coast', title:'Palm Coast', cover:'palm-coast.webp',
   type:two('Open world · Driving','Açık dünya · Sürüş'), status:two('Being reworked','Yenileniyor'),
   tags:['open','drive','adventure','araba','otomobil','sahil','coast','açık dünya','şehir','car'],
   about:two('Drive down Royal St through Downtown, cruise along Marina Drive at sunset and cross the Beacon Key bridge. Step out of your car to explore the waterfront on foot. Downloads are paused while we rework Palm Coast.','Downtown’da Royal St boyunca sür, gün batımında Marina Drive’ı keşfet ve Beacon Key Köprüsü’nü geç. Arabadan inip sahili yürüyerek gez. Palm Coast yenilenirken indirmelere ara verdik.')},
  {id:'deeper-than-us', key:'dtu', title:'Deeper Than Us: Chapter 1', cover:'dtu.jpeg',
   type:two('Survival · Windows','Hayatta kalma · Windows'), status:two('Pier update · 0.6.0','İskele güncellemesi · 0.6.0'),
   tags:['survival','single','multiplayer','çok oyunculu','hayatta kalma','atmospheric','dtu','co-op','coop','co op','lan','4 kişilik','tek oyunculu','kiyikent','pc','fps'], platforms:true,
   about:two('Follow the yellow arrows from the pier to the hospital roof. Run along walls, jump the gaps and listen for hunters after dark. Play solo or over LAN with up to four players.','İskeleden hastane çatısına kadar sarı okları takip et. Duvarlarda koş, boşlukları aş ve hava kararınca avcıların sesine kulak ver. Tek başına ya da yerel ağda dört kişiye kadar oyna.')},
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
  return `<svg class="icon ${name==='account'?'account-glyph':name}" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" fill="${fill}" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

for(const lang of ['en','tr']) {
  const t = (en,tr) => lang === 'tr' ? tr : en;
  const url = key => file(key,lang);
  const other = t('tr','en');
  const nav = {home:t('Discover','Keşfet'),games:t('Games','Oyunlar'),library:t('Library','Kütüphane'),friends:t('Community','Topluluk'),downloads:t('Desktop','Masaüstü')};
  const wish = t('Wishlist','İstek listesi');
  const account = '/account.html?lang='+lang+'&amp;v='+revision;
  const login=t('Sign in','Oturum aç');
  const searchLabel=t('Search games and guides','Oyun ve rehber ara');
  const mapKey='kiyikent-map';
  const mapLabel=t('Kıyıkent map','Kıyıkent haritası');
  const header = (key,section) => `<header>
    <div class="wrap nav">
      <a class="brand" href="${url('home')}"><img src="/logo.webp" alt="LegendNoob Studios" width="152" height="45"></a>
      <nav class="sections" aria-label="${t('Main navigation','Ana menü')}">
        ${Object.entries(nav).map(([id,label])=>`<a ${section===id?'class="here" aria-current="page"':''} href="${url(id)}">${id==='home'?t('Store','Mağaza'):label}${id==='friends'?'<span data-inbox hidden></span>':''}</a>`).join('')}
      </nav>
      <div class="tools">
        <a href="${file(key,other)}" lang="${other}" hreflang="${other}" aria-label="${t('Türkçe','English')}" title="${t('Türkçe','English')}">${icon('globe')}${other.toUpperCase()}</a>
        <a href="${url('wishlist')}" class="wish" aria-label="${wish}" title="${wish}">${icon('heart')}<span class="wish-text">${wish}</span><span id="wlc" hidden>0</span></a>
        <a class="account" href="${account}" aria-label="${login}" title="${login}">${icon('account')}<span>${login}</span></a>
      </div>
    </div>
    <div class="wrap subnav"><nav aria-label="${t('Game shortcuts','Oyun kısayolları')}">
      <a href="${url('games')}"${key==='games'?' aria-current="page"':''}>${icon('compass')}${t('Browse','Keşfet')}</a>
      <a href="${url('updates')}"${key==='updates'?' aria-current="page"':''}>${t('Updates','Güncellemeler')}</a>
      ${games.map(g=>`<a href="${url(g.id)}"${key===g.id?' aria-current="page"':''}>${g.id==='palm-coast'?'Palm Coast':'Deeper Than Us'}</a>`).join('')}
    </nav>
    <div class="finder" role="search">
      ${icon('search')}<input type="search" id="search" aria-label="${searchLabel}" placeholder="${searchLabel}" autocomplete="off" aria-controls="hits">
      <kbd>/</kbd>
      <div id="hits" hidden>
        ${games.map(g=>`<a href="${url(g.id)}" data-terms="${[g.type.en,g.type.tr,...g.tags].join(' ')}"><img loading="lazy" src="/${g.cover}" alt="">${g.title}</a>`).join('')}
        <a href="${url(mapKey)}" data-terms="dtu deeper than us rota route map harita kıyıkent sığınak metro atlas yelken yakamoz liman"><img loading="lazy" src="/dtu-exploration-map.jpg" alt="">${mapLabel}</a>
        <a href="${url('deeper-than-us-guide')}" data-terms="dtu deeper than us co-op lan controls how to play kurulum rehber nasıl oynanır tuşlar"><img loading="lazy" src="/dtu-kiyikent.jpg" alt="">${t('Player guide','Oyuncu rehberi')}</a>
        <p hidden role="status">${t('No matches. Try a game title.','Eşleşme yok. Oyun adıyla ara.')}</p>
      </div>
    </div></div>
  </header>`;
  const footer = `<footer><div class="wrap"><span>© 2026 LegendNoob Studios</span><a href="${url('updates')}">${t('Updates','Güncellemeler')}</a><a href="${url('studio')}">${t('About the studio','Stüdyo hakkında')}</a><a href="/privacy.html">${t('Privacy policy','Gizlilik politikası')}</a></div></footer>`;

  function page(key,title,description,content,{section=key,cover='logo.webp',schema={}}={}) {
    const canonical = root + url(key);

    const hidden = ['wishlist','friends','library'].includes(key);
    if(!hidden){sitemap.push(canonical);catalog.push({key,canonical})}
    const data = {'@context':'https://schema.org','@type':key==='home'?'WebSite':'WebPage',name:key==='home'?'LegendNoob Platform':title,
      description, url:canonical, inLanguage:lang,image:root+'/'+cover,publisher:{'@type':'Organization',name:'LegendNoob Studios',url:root+url('studio')},...schema};
    const related=key==='deeper-than-us-guide'||key===mapKey;
    const breadcrumb = games.some(game=>game.id===key)||related;
    const altLinks = ['en','tr','x-default'].map(language=>`<link rel="alternate" hreflang="${language}" href="${root+file(key,language)}">`).join('\n  ');
    write(url(key)==='/'?'index.html':url(key).slice(1),`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#0b141d">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://yntpngkwcvvnnrpprwhg.supabase.co; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
  ${hidden?'<meta name="robots" content="noindex">':'<meta name="robots" content="max-image-preview:large">'}
  <link rel="canonical" href="${canonical}">
  ${altLinks}
  <link rel="icon" href="/icon.png">
  <meta property="og:site_name" content="LegendNoob Platform">
  <meta property="og:type" content="website">

  <meta property="og:locale" content="${t('en_US','tr_TR')}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${root}/${cover}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${root}/${cover}">
  <script type="application/ld+json">${JSON.stringify(data)}</script>
  ${breadcrumb?`<script type="application/ld+json">${JSON.stringify({
    '@context':'https://schema.org','@type':'BreadcrumbList',
    itemListElement:[
      {name:nav.games,item:root+url('games')},
      ...(related?[{name:'Deeper Than Us',item:root+url('deeper-than-us')}]:[]),
      {name:key===mapKey?mapLabel:related?t('Player guide','Oyuncu rehberi'):games.find(g=>g.id===key).title,item:canonical}
    ].map(({name,item},index)=>({'@type':'ListItem',position:index+1,name,item}))
  })}</script>`:''}
  <link rel="stylesheet" href="/community.css">
  <link rel="stylesheet" href="/platform.css?v=${revision}">
  <link rel="stylesheet" href="/storefront.css?v=${revision}">
  <script defer src="/platform.js?v=${revision}"></script>
  <script defer src="/community.bundle.js?v=${revision}"></script>
  <script defer src="/profile.js?v=${revision}"></script>
  <script defer src="/chat.js?v=${revision}"></script>
  <script defer src="/members.js?v=${revision}"></script>
  <script defer src="/release.js?v=${revision}"></script>
  ${games.some(g=>g.id===key)?`<script defer src="/discussion.js?v=${revision}"></script>`:''}
</head>
<body data-surface="web" data-page="${key}" data-store-rev="${revision}">
  <a href="#content" class="skip-link">${t('Skip to content','İçeriğe geç')}</a>
  ${header(key,section)}
  <main id="content" class="wrap">${content}</main>
  ${footer}
</body>
</html>`);
  }

  const share = `<button class="square" data-share title="${t('Share','Paylaş')}" aria-label="${t('Share','Paylaş')}">${icon('share')}</button><span class="toast" role="status"></span>`;
  const [coast,deep]=games;
  const downloadCount=g=>{
    const deeper=g===deep;
    const field=deeper?'data-dtu-total':'data-palm-total';
    const label=deeper?t('completed downloads','tamamlanan indirme'):t('recorded download requests','kayıtlı indirme isteği');
    return `<span class="download-metric"><strong ${field}>…</strong> ${label}</span>`;
  };
  const newBadge='<span class="new-release">NEW!</span>';
  const desktopLink=url('downloads')+'#desktop';
  const gameDownload=`<a class="primary game-release-link" data-dtu-download href="${desktopLink}">${icon('download')}${t('Get for Windows','Windows için al')}</a>`;
  const gameLink=g=>`<a class="primary" href="${url(g.id)}">${t('Game page','Oyunu incele')}${icon('arrow')}</a>`;
  const card = g => `<a class="card ${g.id}" data-release-state="${g===deep?'playable':'development'}" href="${url(g.id)}">
    <div class="art"><img src="/${g.cover}" width="640" height="360" alt=""></div>
    <div class="summary"><div><h3>${g.title}${g.id==='deeper-than-us'?newBadge:''}</h3><span>${g.type[lang]} · ${g.status[lang]}</span>${downloadCount(g)}</div>${icon('arrow')}</div>
  </a>`;
  const grid = `<div class="grid">${[deep,coast].map(card).join('\n')}</div>`;
  const heading = (title,copy)=>`<div class="heading"><h1>${title}</h1><p>${copy}</p></div>`;

  const frameNames=[t('Cover','Kapak'),t('Kordon at night','Gece Kordon'),mapLabel,t('Co-op lobby','Co-op odası')];
  const strip=`<div class="stills" hidden aria-label="${t('Game images','Oyun görselleri')}">${[deep.cover,...deeperScreens].map((src,i)=>`<button type="button" aria-label="${frameNames[i]}" aria-pressed="${i===0}"><img loading="lazy" alt="" src="/${src}" width="128" height="72"></button>`).join('')}</div>`;
  const mapLink=`<a class="more atlas-link" href="${url(mapKey)}">${icon('compass')} ${mapLabel} ${icon('arrow')}</a>`;
  const feature = `<section class="hero">
    <h1 class="sr">LegendNoob Studios · Palm Coast &amp; Deeper Than Us</h1>
    <div class="shelf-line"><h2>${t('Featured game','Öne çıkan oyun')}</h2><span></span>
      <a class="more" href="${url('games')}">${t('All games','Tüm oyunlar')}${icon('arrow')}</a></div>
    <article class="slide deep" data-gallery>
      <a class="stage" href="${url(deep.id)}" aria-label="Deeper Than Us"><img src="/dtu.jpeg" alt="" fetchpriority="high"></a>
      <div class="info">
        <p class="eyebrow">${newBadge} ${t('Chapter 1 · Windows','Bölüm 1 · Windows')}</p>
        <h2><a href="${url(deep.id)}">Deeper Than Us</a></h2>
        <p>${t('The pier route is open. Follow the yellow arrows across Kıyıkent’s rooftops before the night hunt begins.','İskele parkuru açıldı. Gece avı başlamadan sarı okları takip ederek Kıyıkent’in çatılarına çık.')}</p>
        ${strip}
        <div class="tags"><span>${t('Survival','Hayatta kalma')}</span><span>${t('Solo','Tek oyunculu')}</span><span>Co-op · 2–4</span></div>
        <div class="featured-download-count">${downloadCount(deep)}</div>
        <div class="hero-actions">${gameDownload}${gameLink(deep)}</div>
      </div>
    </article>
  </section>
  <nav class="play-tools" aria-label="Deeper Than Us">
    ${mapLink}
    <a href="${url('deeper-than-us-guide')}">${icon('gamepad')}${t('Controls & survival','Kontroller ve hayatta kalma')}</a>
    <a href="${url('deeper-than-us-guide')}#coop">${icon('monitor')}${t('Host a co-op game','Co-op odası kur')}</a>
  </nav>
  <section class="shelf second-game">

    <article class="slide palm-coast">
      <a class="stage" href="${url(coast.id)}" aria-label="Palm Coast">
        <img class="backdrop" src="/palm-coast.webp" alt="" loading="lazy">
      </a>
      <div class="info"><p class="eyebrow">${t('Coastal open world','Açık dünya')}</p>
        <h2><a href="${url(coast.id)}">Palm Coast</a></h2>

        <p>${coast.about[lang]}</p>
        <div class="tags">${coast.type[lang].split(' · ').map(k=>`<span>${k}</span>`).join('')}</div>
        <div class="featured-download-count">${downloadCount(coast)}</div>
        <div class="hero-actions"><b>${coast.status[lang]}</b>${gameLink(coast)}</div>
      </div>
    </article>
  </section>`;
  const updatesDesc=t('Release notes and development updates from LegendNoob Studios.','LegendNoob Studios’tan sürüm notları ve geliştirme haberleri.');
  const releaseNotes=[
    {game:deep,label:t('Windows build · 0.6.0','Windows sürümü · 0.6.0'),
      title:t('Deeper Than Us · The Pier','Deeper Than Us · İskele'),
      body:t('Turn left at the first junction and look for the blue double arrow on your map. Press F1, then Q to learn wall runs and sliding jumps. For LAN play, everyone needs the Pier update.','İlk kavşaktan sola dön ve haritadaki açık mavi çift oku bul. Duvar koşusu ve kayarak sıçrama için F1’e, ardından Q’ya bas. Yerel ağda herkes İskele güncellemesini kurmalı.'),
      target:url(deep.id)},
    {game:coast,label:t('In development','Geliştirme aşamasında'),
      title:t('Palm Coast is being rebuilt','Palm Coast yeniden geliştiriliyor'),
      body:t('The city and driving experience are being reworked. Downloads remain paused during development. Follow the game page for its next release.','Şehir ve sürüş deneyimi yenileniyor. Geliştirme süresince indirmelere ara verildi. Bir sonraki sürüm için oyun sayfasını takip et.'),
      target:url(coast.id)}
  ];
  const updateCards=`<div class="release-notes">${releaseNotes.map(note=>`<article class="release-note">
    <a class="release-note-art" href="${note.target}" aria-label="${note.game.title}"><img src="/${note.game.cover}" loading="lazy" alt="" width="640" height="360"></a>
    <div><p class="eyebrow">${note.label}</p><h3><a href="${note.target}">${note.title}</a></h3>
      <p>${note.body}</p><a class="more" href="${note.target}">${t('Game page','Oyun sayfası')} ${icon('arrow')}</a></div>
  </article>`).join('')}</div>`;
  const discoverMore=`<section class="store-lower">
     <div class="store-section-head"><h2>${t('From the studio','Stüdyodan')} </h2><a class="more" href="${url('updates')}">${t('All updates','Tüm güncellemeler')} ${icon('arrow')}</a></div>
     ${updateCards}
  </section>`;
  const bio=t('We’re an independent studio working on Palm Coast, an open-world driving game, and Deeper Than Us, a survival game for solo and multiplayer sessions.','Bağımsız oyun stüdyomuzda iki oyun geliştiriyoruz. Palm Coast’ta sahil yollarında sürüşe, Deeper Than Us’ta tek başına veya diğer oyuncularla hayatta kalmaya odaklanıyoruz.');
  const storeDesc=t('Explore indie PC games from LegendNoob Studios. Play Deeper Than Us, a co-op survival game for Windows, and follow Palm Coast, an open-world driving game.','LegendNoob Studios’un bağımsız PC oyunlarını keşfet. Windows için co-op hayatta kalma oyunu Deeper Than Us’ı oyna, açık dünya sürüş oyunu Palm Coast’u takip et.');
  const catalogDesc=t('Browse the LegendNoob PC games catalog. See which games are playable, compare genres, and follow release updates for Deeper Than Us and Palm Coast.','LegendNoob PC oyunları kataloğuna göz at. Oynanabilir oyunları, türleri ve Palm Coast ile Deeper Than Us sürüm durumlarını incele.');
  const guideKey='deeper-than-us-guide';
  const guideLink=(label=t('Install and play guide','Kurulum ve oynama rehberi'))=>`<a class="more" href="${url(guideKey)}">${label} ${icon('arrow')}</a>`;
  const guideOnHome=`<div class="quick-guide"><div><p class="eyebrow">Deeper Than Us</p><h2>${t('Your first run in Kıyıkent','Kıyıkent’te ilk oyun')}</h2><p>${t('Install the Windows build, find supplies and start a co-op room with up to four players.','Windows sürümünü kur, erzak topla veya dört kişiye kadar bir co-op odası aç.')}</p></div>${guideLink()}</div>`;
  page('home',t('LegendNoob Studios | Indie PC Games','LegendNoob Studios | Bağımsız PC Oyunları'),storeDesc,feature,{cover:deep.cover,schema:{alternateName:['LegendNoob Studios','LegendNoob Platform']}});
  const catalogFilters=`<div class="catalog-tools" data-catalog-filters hidden aria-label="${t('Filter games','Oyunları filtrele')}">
    <button type="button" aria-pressed="true" data-filter="all">${t('All games','Tüm oyunlar')}</button>
    <button type="button" aria-pressed="false" data-filter="playable">${t('Available now','Şimdi oynanabilir')}</button>
    <button type="button" aria-pressed="false" data-filter="development">${t('In development','Geliştiriliyor')}</button>
  </div>`;
  page('games',t('PC Game Catalog | LegendNoob Studios','PC Oyunları Kataloğu | LegendNoob Studios'),catalogDesc,heading(nav.games,catalogDesc)+catalogFilters+grid,
    {schema:{'@type':'CollectionPage',mainEntity:{'@type':'ItemList',itemListElement:games.map((g,i)=>({'@type':'ListItem',position:i+1,name:g.title,url:root+url(g.id)}))}}});
  page('studio',t('Studio','Stüdyo')+' | LegendNoob Studios',bio,heading('LegendNoob Studios',bio)+grid,
    {schema:{'@type':'AboutPage',mainEntity:{'@type':'Organization',name:'LegendNoob Studios',url:root,sameAs:['https://www.youtube.com/@LegendNoobreall']}}});
  page('updates',t('Studio Updates | LegendNoob','Stüdyo Güncellemeleri | LegendNoob'),updatesDesc,heading(t('Studio updates','Stüdyo güncellemeleri'),updatesDesc)+updateCards+guideOnHome,{section:'home',cover:deep.cover});
  const libraryDesc=t('See your installed games and playtime.','Oyun indirmelerini ve oynama süreni gör.');
  page('library',t('Your Library | LegendNoob','Kütüphanen | LegendNoob'),libraryDesc,
    heading(t('Your library','Kütüphanen'),libraryDesc)+`<div class="owned-library">
      <img src="/${deep.cover}" width="640" height="360" alt="">
      <div>
        <p class="eyebrow">Windows</p><h2><a href="${url(deep.id)}">Deeper Than Us</a></h2>
        <p data-library-account aria-live="polite">${t('Sign in to see your game activity.','Oyun geçmişini görmek için oturum aç.')}</p>
        <div class="library-actions"><a data-library-login class="primary" href="${account}&amp;next=library">${login}</a>
        <a class="secondary" href="${desktopLink}">${t('LegendNoob Desktop','LegendNoob Desktop')}</a>
        <a class="more" href="${url('wishlist')}">${wish} ${icon('arrow')}</a></div>
      </div>
    </div>`);
  const downloads=t('Download LegendNoob Desktop for Windows x64. Sign in, install Deeper Than Us, choose a drive, and launch the game from your library.','Windows x64 için LegendNoob Desktop’ı indir. Oturum aç, Deeper Than Us için bir disk seç, oyunu yükle ve kütüphanenden başlat.');
  const gate=(dest,copy)=>`<div class="gate" data-gate hidden><p>${copy}</p><a class="primary" href="${account}&amp;next=${dest}">${icon('account')}${login}</a></div>`;
  const status=`<p class="member-note" data-member-status role="status" aria-live="polite">${t('Checking your session…','Oturum kontrol ediliyor…')}</p>`;
  const desktop=`<section id="desktop">
    <div class="desktop-art"><img src="/logo.webp" alt="LegendNoob Studios"></div>
    <div class="product">
      <p class="eyebrow">Windows x64 · 2.6 · WebView2</p>
      <h1>LegendNoob Desktop</h1>
      <p>${t('Open Desktop 2.6 and select Deeper Than Us in Library. Choose Update if the game is already installed, or Download and install for your first game.','Desktop 2.6’da Kütüphane’den Deeper Than Us’ı seç. Oyun kuruluysa Güncelle’ye, ilk kez kuruyorsan İndir ve kur’a bas.')}</p>
      ${gate('downloads',t('Sign in to download the Windows app.','Uygulamayı indirmek için oturum aç.'))}
      <button id="download" class="primary" disabled hidden>${icon('download')}${t('Download for Windows','Windows için indir')}</button>
      <div data-set-desktop hidden><p>${t('Signed in with Google? Set a password for Desktop so you can sign in without waiting for email.','Google ile mi girdin? E-posta beklemeden uygulamaya girmek için bir şifre belirle.')}</p><a class="more" href="${account}#password-settings">${t('Set desktop password','Masaüstü şifresi belirle')} ${icon('arrow')}</a></div>
      ${status}
      <small>${t('Portable EXE · No installer · Not digitally signed','Taşınabilir EXE · Kurulum gerekmez · Dijital imzası yok')}</small>
    </div>
  </section>
  <div class="heading"><h2>${nav.games}</h2><p>${t('Install Deeper Than Us from the desktop library. Palm Coast downloads are paused.','Deeper Than Us’ı masaüstü kütüphanesinden kur. Palm Coast indirmelerine ara verdik.')}</p></div>`;
  page('downloads',t('Download LegendNoob Desktop for Windows','Windows için LegendNoob Desktop indir'),downloads,desktop+
    `<div class="download-list">${games.map(g=>`<a href="${url(g.id)}"><b>${g.title}</b><span class="release-list-meta">${g.status[lang]}${downloadCount(g)}</span>${icon('arrow')}</a>`).join('')}</div>`+guideOnHome);
  const socialDesc=t('Add friends, send messages and plan your games together.','Arkadaş ekle, mesaj gönder ve oyun için buluşma odası oluştur.');
  const handleInput=(id,label)=>`<label for="${id}">${label}</label><input type="text" id="${id}" placeholder="${t('Player name','Oyuncu adı')}" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="24" minlength="3" required pattern="[a-zA-Z0-9][a-zA-Z0-9_]{2,23}">`;
  const social=`<section id="friends-page">
    <div class="row"><h1>${nav.friends}</h1><button id="refresh" class="secondary" hidden>${t('Refresh','Yenile')}</button></div>
    ${status}
    ${gate('friends',socialDesc)}
    <form class="join" hidden>
      <h2>${t('Choose a player name','Oyuncu adını seç')}</h2>
      <p>${t('Other members can find you by this permanent name. You can hide it from search later. Your email and profile picture stay private.','Diğer üyeler seni bu kalıcı adla bulabilir. Daha sonra aramalarda görünmeyi kapatabilirsin. E-postan ve profil resmin gizli kalır.')}</p>
      <div class="find-row">${handleInput('my-handle',t('Your player name','Oyuncu adın'))}<button class="primary">${t('Save name','Adı kaydet')}</button></div>
      <small>${t('3–24 characters · a–z, 0–9 and _ · Start with a letter or digit','3–24 karakter · a–z, 0–9 ve _ · Harf veya rakamla başla')}</small>
    </form>
    <div id="crew" hidden>
      <aside class="identity">
        <p class="eyebrow">${t('Your player name','Oyuncu adın')}</p>
        <h2 id="my-name"></h2>
        <button type="button" class="more" id="copy-name">${icon('share')}${t('Copy name','Adı kopyala')}</button>
        <label><input type="checkbox" id="listed"> ${t('Show me in search','Aramalarda görün')}</label>
      </aside>
      <div class="friend-body">
        <form id="friend-find">
          <div class="find-row">${handleInput('query',t('Search by player name','Oyuncu adına göre ara'))}<button class="primary">${icon('search')}${t('Search','Ara')}</button></div>
        </form>
        <div id="found" aria-live="polite"></div>
        <div class="segments">${[['friend',nav.friends],['incoming',t('Requests','İstekler')],['sent',t('Sent','Gönderilen')],['blocked',t('Blocked','Engellenen')]].map(([k,name])=>`<button type="button" data-kind="${k}" aria-pressed="${k==='friend'}">${name} <b>0</b></button>`).join('')}</div>
        <div id="people" aria-live="polite"></div>
      </div>
    </div>
  </section>`;
  page('friends',nav.friends+' | LegendNoob Studios',socialDesc,social);
  page('wishlist',wish+' | LegendNoob Platform',wish,heading(wish,t('Sign in to sync your wishlist across devices.','İstek listeni diğer cihazlarında da görmek için giriş yap.'))+`
    <p id="wishlist-sync-status" role="status"></p>
    <button id="merge-local-wishlist" class="secondary" hidden>${t('Import this browser’s wishlist','Tarayıcıdaki listeyi içe aktar')}</button>
    <div id="wlist" class="grid">${games.map(g=>`<div class="hide" data-wr="${g.key}">${card(g)}<button class="secondary" data-wl="${g.key}">${t('Remove','Kaldır')}</button></div>`).join('')}</div>
    <div id="wempty" hidden>${t('Your wishlist is empty.','İstek listen boş.')} <a class="more" href="${url('games')}">${nav.games}${icon('arrow')}</a></div>`);
  const discussion = g=>`<section id="comments" class="discussion" data-discussion="${g.id}" aria-labelledby="comments-heading">
      <h2 id="comments-heading">${t('Comments','Yorumlar')}</h2>
      <div data-discussion-items></div>
      <p data-discussion-login hidden><a class="more" href="${account}&amp;next=${g.id}">${t('Sign in to comment, like or reply','Yorum yazmak, beğenmek veya yanıtlamak için oturum aç')}</a></p>
      <form data-discussion-form hidden>
        ${g===deep?`<label for="comment-stars">${t('Your stars','Yıldızın')}</label>
          <select id="comment-stars" required><option value="">—</option><option value="5">★★★★★</option><option value="4">★★★★☆</option><option value="3">★★★☆☆</option><option value="2">★★☆☆☆</option><option value="1">★☆☆☆☆</option></select>`:''}
        <label for="comment-text">${t('Your comment','Yorumun')}</label>
        <textarea id="comment-text" rows="4" maxlength="1000" required></textarea>
        <button class="primary" type="submit">${t('Post comment','Yorum gönder')}</button>
      </form>
      <p data-discussion-status class="comment-feedback" role="status"></p>
    </section>`;
  const back = section=>`<a class="back" href="${url(section)}">${icon('left')}${nav[section]}</a>`;
  const gamePhoto = (src,alt,caption)=>`<figure>
    <img src="/${src}" alt="${alt}" loading="lazy" width="1120" height="630" decoding="async">
    <figcaption>${caption}</figcaption>
  </figure>`;
  const kiyikentPhoto=gamePhoto(deeperScreens[0],
    t('First-person view of Kıyıkent at night in Deeper Than Us','Deeper Than Us oyununda gece Kıyıkent sokaklarının birinci şahıs görünümü'),
    t('Kıyıkent waterfront at night. In-game screenshot.','Kıyıkent sahil yolu, gece. Oyun içi görüntü.'));
  const mapPhoto=gamePhoto(deeperScreens[1],
    t('Kıyıkent district map showing the metro, hospital, harbor and market','Metro, hastane, liman ve marketi gösteren Kıyıkent bölge haritası'),
    t('Open the district map with M and use Q or E to change layers.','M ile bölge haritasını aç, Q veya E ile katman değiştir.'));
  const coopPhoto=gamePhoto(deeperScreens[2],
    t('Deeper Than Us multiplayer menu with host and local network options','Deeper Than Us çok oyunculu menüsünde oda kurma ve yerel ağ seçenekleri'),
    t('The multiplayer menu supports rooms for two to four players.','Çok oyunculu menüsü iki ila dört kişilik odaları destekler.'));
  const guideTitle=t('How to Play Deeper Than Us | Install, Controls & Co-op','Deeper Than Us Nasıl Oynanır? | Kurulum ve Co-op');
  const guideDesc=t(
    'Install Deeper Than Us on Windows, learn the survival controls and host a local network co-op room for up to four players.',
    'Deeper Than Us’ı Windows’a kur, hayatta kalma kontrollerini öğren ve yerel ağda dört kişiye kadar co-op odası aç.');
  const guideSteps=`<article class="player-guide">
    <header class="guide-intro">
      <a class="back" href="${url(deep.id)}">${icon('left')}Deeper Than Us</a>
      <h1>${t('How to play Deeper Than Us','Deeper Than Us nasıl oynanır?')}</h1>
      <p>${guideDesc}</p>
      <nav class="guide-jumps" aria-label="${t('Guide sections','Rehber bölümleri')}">
        <a href="#install">${t('Install','Kurulum')}</a><a href="#survive">${t('First run','İlk oyun')}</a>
        <a href="#controls">${t('Controls','Kontroller')}</a><a href="#coop">${t('Play with friends','Arkadaşlarla oyna')}</a>
      </nav>
    </header>
    <section class="guide-block" id="install">
      <div>
        <h2>${t('Install on Windows','Windows’a kur')}</h2>
        <ol>
          <li>${t('Sign in on the desktop download page and get LegendNoob Desktop for Windows x64.','Masaüstü indirme sayfasında oturum aç ve Windows x64 için LegendNoob Desktop’ı indir.')}</li>
          <li>${t('Open the app, sign in, then choose Deeper Than Us in Library.','Uygulamayı açıp oturum aç. Kütüphane’den Deeper Than Us’ı seç.')}</li>
          <li>${t('Choose Update or Download and install in Desktop 2.6. Select a drive and folder with at least 1.2 GB free.','Desktop 2.6’da Güncelle veya İndir ve kur’a bas. En az 1,2 GB boş alanı olan bir disk ve klasör seç.')}</li>
          <li>${t('Wait for the files to be verified, then select Play in your library.','Dosyaların doğrulanması tamamlanınca kütüphaneden Oyna’yı seç.')}</li>
        </ol>
        ${gameDownload}
      </div>
      ${kiyikentPhoto}
    </section>
    <section class="guide-block" id="survive">
      <div>
        <h2>${t('Survive your first night in Kıyıkent','Kıyıkent’te ilk geceni atlat')}</h2>
        <p>${t('New Game starts a free survival run with a pipe, water, canned food and a bandage. The school, island and metro are open from the start. Pick a route and mark a shelter on your map.','Yeni Oyun, bir boru, su, konserve ve sargıyla serbest hayatta kalma modunu başlatır. Okul, ada ve metro baştan erişilebilir. Rotanı seç ve haritanda bir sığınağı işaretle.')}</p>
        <p>${t('Crouch and stay still to hear nearby footsteps more clearly. In a shelter, press E to rest until morning or Q to rest until evening. Supplies replenish in the morning.','Ayak seslerini daha net duymak için çömel ve hareketsiz kal. Sığınakta E ile sabaha, Q ile akşama kadar dinlen. Toplanabilir malzemeler sabah yenilenir.')}</p>
      </div>
      <div>${mapPhoto} ${mapLink}</div>
    </section>
    <section class="guide-block" id="controls">
      <div>
        <h2>${t('Keyboard controls and saving','Klavye kontrolleri ve kayıt')}</h2>
        <dl class="guide-controls">
          <dt><kbd>F1</kbd> → <kbd>Q</kbd></dt><dd>${t('Watch the pier parkour guide','İskele parkuru rehberini izle')}</dd>
          <dt><kbd>V</kbd> / <kbd>H</kbd></dt><dd>${t('Listen for hunters / use first aid','Avcıları dinle / ilk yardım kullan')}</dd>
          <dt><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></dt><dd>${t('Move','Hareket et')}</dd>
          <dt><kbd>Shift</kbd> / <kbd>Ctrl</kbd></dt><dd>${t('Sprint / crouch','Koş / çömel')}</dd>
          <dt><kbd>M</kbd> / <kbd>Tab</kbd></dt><dd>${t('Open the map / inventory','Haritayı / çantayı aç')}</dd>
          <dt><kbd>E</kbd> / <kbd>F</kbd></dt><dd>${t('Interact / toggle the flashlight','Etkileşim / feneri aç veya kapat')}</dd>
          <dt><kbd>F1</kbd> / <kbd>F5</kbd></dt><dd>${t('Show controls / save','Tuşları göster / kaydet')}</dd>
        </dl>
        <p>${t('Continue opens your last solo save. In co-op, the host saves the shared world. Solo and co-op have separate saves.','Devam Et son tek oyunculu kaydını açar. Co-op’ta ortak dünyayı oda sahibi kaydeder. Tek oyunculu ve co-op kayıtları ayrı tutulur.')}</p>
      </div>
    </section>
    <section class="guide-block" id="coop">
      <div>
        <h2>${t('Start a co-op room for up to four players','Dört kişiye kadar co-op odası aç')}</h2>
        <ol>
          <li>${t('Make sure everyone is on the same game version.','Herkesin aynı oyun sürümünü kullandığından emin olun.')}</li>
          <li>${t('The host selects Multiplayer (Çok Oyunculu) → Host New Room (Yeni Oda Kur).','Oda sahibi Çok Oyunculu → Yeni Oda Kur’u seçer.')}</li>
          <li>${t('Players on the same local network select Find LAN Room (Yerel Ağda Oda Bul) and choose the host’s room.','Aynı yerel ağdaki oyuncular Yerel Ağda Oda Bul’u seçip oda sahibinin odasına katılır.')}</li>
        </ol>
        <p>${t('The Windows build also supports direct IPv4 invitations when the host is reachable. Use the in-game invite option for this connection.','Windows sürümü, oda sahibine erişilebiliyorsa doğrudan IPv4 davetini de destekler. Bu bağlantı için oyun içindeki davet seçeneğini kullan.')}</p>
      </div>
      ${coopPhoto}
    </section>
    <p class="guide-footer">${t('Some in-game menu labels appear in Turkish in this build.','Bu sürümde bazı oyun içi menü seçenekleri Türkçe görünür.')}</p>
  </article>`;
  page(guideKey,guideTitle,guideDesc,guideSteps,{section:'games',cover:deeperScreens[0],
    schema:{'@type':'Article',headline:guideTitle,author:{'@type':'Organization',name:'LegendNoob Studios',url:root+url('studio')},dateModified:updatedOn}});
  gameImages.push({url:root+url(guideKey),images:deeperScreens});
  // Coordinates refer to the original map capture at 1120 × 630.
  const spots=[
    ['yakamoz',355,301,'Yakamoz',t('Shelter','Sığınak')],
    ['atlas',255,554,t('Atlas Hotel','Atlas Oteli'),t('Shelter','Sığınak')],
    ['school',844,353,t('Palm Coast School','Palm Coast Okulu'),t('Shelter','Sığınak')],
    ['metro',605,210,t('Metro station','Metro istasyonu'),'M2'],
    ['market',469,404,t('Market','Market'),t('Central','Merkez')],
    ['er',469,272,t('Emergency ward','Acil servis'),t('Central','Merkez')],
    ['mall',675,404,t('Yelken Mall','Yelken AVM'),t('East','Doğu')],
    ['harbour',570,482,t('South Harbour','Güney Limanı'),t('South','Güney')],
    ['imbat',651,532,t('İmbat ferry','İmbat vapuru'),t('Pier','İskele')]
  ];
  const mapTitle=t('Deeper Than Us | Interactive Kıyıkent Map','Deeper Than Us | İnteraktif Kıyıkent Haritası');
  const mapDesc=t('Plan a route through Kıyıkent in Deeper Than Us. Locate three shelters, the metro and the harbour, then share the order of your stops with your co-op team.','Deeper Than Us’ta Kıyıkent rotanı planla. Üç sığınağı, metroyu ve limanı bul. Durak sırasını bir bağlantıyla co-op ekibine gönder.');
  page(mapKey,mapTitle,mapDesc,`<article class="atlas">
    <a class="more" href="${url(deep.id)}">${icon('left')} Deeper Than Us</a>
    <h1>${mapLabel}</h1>
    <p>${t('Choose stops on the city map in the order you want to visit them. Share the link to give everyone the same meeting points.','Şehir haritasında uğrayacağın yerleri sırasıyla seç. Buluşma noktalarını ekibine göndermek için rotanın bağlantısını paylaş.')}</p>
    <div class="route-layout">
      <div class="route-chart">
        <svg viewBox="163 98 795 478" aria-label="${mapLabel}" role="group">
          <image href="/dtu-exploration-map.jpg" x="0" y="0" width="1120" height="630"></image>
          ${spots.map(([id,x,y,name],i)=>`<g transform="translate(${x} ${y})" role="button" tabindex="0" data-pin="${id}" aria-label="${name}" aria-pressed="false" class="${i<3?'rest':'point'}"><circle r="20" fill="transparent"/><circle class="spot" r="14"/><text y="5" text-anchor="middle">+</text></g>`).join('')}
        </svg>
        <div class="legend"><span>${t('Shelter','Sığınak')}</span><span>${t('Landmark','Buluşma noktası')}</span><small>${t('City • 0.6.0','Şehir • 0.6.0')}</small></div>
      </div>
      <section class="itinerary"><h2>${t('Your route','Rotan')} <span data-total></span></h2>
        <p data-no-stops>${t('Choose a starting point below, or load a sample route.','Aşağıdan bir başlangıç seç veya örnek rotayı aç.')}</p>
        <ol aria-live="polite"></ol>
        <button class="primary" data-route-share disabled>${icon('share')} ${t('Share route','Rotayı paylaş')}</button>
        <span role="status" class="toast"></span>
        <div><button data-example>${t('Sample route','Örnek rota')}</button><button data-clear disabled>${t('Clear','Temizle')}</button></div>
      </section>
    </div>
    <div class="spot-list">${spots.map(([id,x,y,name,kind])=>`<button data-spot="${id}" aria-pressed="false"><b>${name}</b><small>${kind}</small></button>`).join('')}</div>
    <section class="route-notes">
      <div><h2>${t('From Yakamoz to the metro','Yakamoz’dan metroya')}</h2><p>${t('Start at the bed in Yakamoz. Meet across the street at the market, then regroup by the M2 lift north of the garrison. Open the in-game map with M and left-click to mark the next stop. Right-click to clear the marker.','Yakamoz’daki yataktan başla. Caddenin karşısındaki markette buluşun, ardından garnizonun kuzeyindeki M2 asansöründe toplanın. Oyunda M ile haritayı aç. Sol tıklayarak bir sonraki durağı işaretle, sağ tıklayarak işareti sil.')}</p></div>
      <div><h2>${t('Resting as a team','Birlikte dinlenme')}</h2><p>${t('Meet at the same shelter. Everyone must be standing, fed and hydrated. Check for nearby enemies, then vote within ten seconds for the same wake-up time. Choose E for 07:00 or Q for 20:00.','Aynı sığınakta toplanın. Herkes ayakta, tok ve su içmiş olmalı. Yakında düşman kalmadığından emin olun. On saniye içinde aynı saate oy verin. 07.00 için E, 20.00 için Q tuşuna basın.')}</p></div>
    </section>
    ${guideLink()}
  </article>`,{section:'games',cover:deeperScreens[1]});
  gameImages.push({url:root+url(mapKey),images:[deeperScreens[1]]});
  const deeperOverview=`<section class="game-overview" aria-labelledby="overview-heading">
    <div>
      <h2 id="overview-heading">${t('First-person survival in Kıyıkent','Kıyıkent’te birinci şahıs hayatta kalma')}</h2>
      <p>${t('Deeper Than Us is an indie survival game set in the coastal city of Kıyıkent. In Chapter 1, explore streets, shelters and metro tunnels, pick up supplies and listen for movement after dark. The open survival mode lets you choose where to start exploring.','Deeper Than Us, sahil kenti Kıyıkent’te geçen bağımsız bir hayatta kalma oyunu. Birinci bölümde sokakları, sığınakları ve metro tünellerini keşfet, erzak topla ve hava karardığında çevrendeki sesleri takip et. Serbest hayatta kalma modunda rotanı sen seçersin.')}</p>
      <p>${t('Play solo or host a co-op session for up to four players. The Windows build is available through LegendNoob Desktop.','Tek başına oyna veya dört kişiye kadar bir co-op oturumu aç. Windows sürümünü LegendNoob Desktop üzerinden edinebilirsin.')}</p>
      ${guideLink()} ${mapLink}
    </div>
    ${kiyikentPhoto}
  </section>`;
  const palmOverview=`<section class="game-overview game-overview-text" aria-labelledby="overview-heading">
    <div>
      <h2 id="overview-heading">${t('Coastal open-world driving','Sahil kentinde açık dünya sürüşü')}</h2>
      <p>${t('Palm Coast centers on exploring by car and on foot. Royal St runs through Downtown and leads toward the waterfront. Follow Marina Drive for the coastal route or take the Beacon Key bridge to leave the city center.','Palm Coast’ta şehri arabayla ve yürüyerek keşfedersin. Royal St, Downtown’dan sahile uzanır. Sahil rotası için Marina Drive’ı takip et veya şehir merkezinden çıkmak için Beacon Key Köprüsü’nden geç.')}</p>
      <p>${t('The game is being reworked. The previous build is paused and a new release date has yet to be announced.','Oyun yeniden geliştiriliyor. Önceki sürümün indirmelerine ara verildi ve yeni yayın tarihi henüz açıklanmadı.')}</p>
      <a class="more" href="${url('updates')}">${t('Development updates','Geliştirme güncellemeleri')} ${icon('arrow')}</a>
    </div>
  </section>`;
  for(const g of games){
    const isDeep=g===deep;
    const gameTitle=isDeep?t('Deeper Than Us | Co-op Survival Game for Windows','Deeper Than Us | Windows Hayatta Kalma ve Co-op Oyunu'):
      t('Palm Coast | Open-World Driving Game','Palm Coast | Açık Dünya Sürüş Oyunu');
    const meta=isDeep?t('Play Deeper Than Us, an indie survival game set in Kıyıkent. Explore solo or with up to four players and download the Windows build through LegendNoob Desktop.','Kıyıkent’te geçen bağımsız hayatta kalma oyunu Deeper Than Us’ı tek başına veya dört kişiye kadar oyna. Windows sürümü LegendNoob Desktop’ta.'):
      t('Explore Palm Coast, an independent open-world driving game with coastal roads and on-foot exploration. See the current development and download status.','Sahil yollarında sürüş ve yürüyerek keşif sunan bağımsız açık dünya oyunu Palm Coast’u keşfet. Geliştirme ve indirme durumunu gör.');
    gameImages.push({url:root+url(g.id),images:isDeep?[g.cover,deeperScreens[0]]:[g.cover]});
    const coverImage = `<img class="poster art-only" src="/${g.cover}" alt="${g.title}" width="1280" height="720">`;
    const media=isDeep?`<div data-gallery>${coverImage}${strip}${mapLink}</div>`:coverImage;

    const specs=g===deep?t('Windows x64. Allow at least 1.2 GB of free disk space for installation.','Windows x64. Kurulum için en az 1,2 GB boş disk alanı ayır.'):t('Minimum · GTX 1030 or better, 4 GB RAM, 4 GB VRAM, 2 GB SSD','Minimum · GTX 1030 veya üstü, 4 GB RAM, 4 GB VRAM, 2 GB SSD');
    const otherGame=g===deep?coast:deep;
    page(g.id,gameTitle,meta,`${back('games')}
      <section id="v-${g.id}">
        <div class="row"><h1>${g.title}${g===deep?newBadge:''}</h1><div class="actions">${share}</div></div>
        <div class="detail">
          <div>${media}</div>
          <aside><p class="eyebrow">${g.type[lang]}</p><h2>${g.status[lang]}</h2>
          <p>${g.about[lang]}</p>
          ${g===deep?`${gameDownload}<p>Windows x64 · 460 MiB · Desktop 2.6</p>
            <p class="game-license">© 2026 LegendNoob Studios. All rights reserved.</p>`:''}
          <p>${downloadCount(g)}</p>
          <a class="secondary room-link" href="${url('friends')}?game=${g.id}">${t('Invite a friend','Arkadaşını davet et')}</a>
          <button class="primary" data-wl="${g.key}" disabled>${t('Add to wishlist','İstek listesine ekle')}</button>
          <div id="wishlist-sync-status" role="status"></div></aside>
        </div>
        <details><summary>${t('System requirements','Sistem gereksinimleri')}</summary><p>${specs}</p></details>
      </section>${isDeep?deeperOverview:palmOverview}${discussion(g)}
      <div class="download-list"><a href="${url(otherGame.id)}"><b>${otherGame.title}</b><span>${otherGame.type[lang]}</span>${icon('arrow')}</a></div>`,
      {section:'games',cover:g.cover,schema:{'@type':'VideoGame',name:g.title,genre:g===deep?t('Survival','Hayatta kalma'):g.type[lang],...(g===deep?{gamePlatform:['Windows'],playMode:['https://schema.org/SinglePlayer','https://schema.org/MultiPlayer']}:{})}});
  }
}
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map(url=>`  <url><loc>${xml(url)}</loc></url>`).join('\n')}

</urlset>`);
write('game-images.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${gameImages.map(({url,images})=>`  <url>
    <loc>${url}</loc>
${images.map(name=>`    <image:image><image:loc>${root}/${name}</image:loc></image:image>`).join('\n')}
  </url>`).join('\n')}
</urlset>`);
write('sitemap.txt',sitemap.join('\n'));

write('catalog.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${catalog.map(({key,canonical})=>{
  const images=gameImages.find(page=>page.url===canonical)?.images||[];
  return `  <url>
    <loc>${xml(canonical)}</loc>${updatedPages.has(key)?`
    <lastmod>${updatedOn}</lastmod>`:''}
${['tr','en','x-default'].map(lang=>`    <xhtml:link rel="alternate" hreflang="${lang}" href="${xml(root+file(key,lang))}"/>`).join('\n')}${images.map(name=>`
    <image:image><image:loc>${root}/${name}</image:loc></image:image>`).join('')}
  </url>`;
}).join('\n')}
</urlset>`);
