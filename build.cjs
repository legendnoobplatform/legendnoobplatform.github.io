// Run "node build.cjs" to regenerate the static HTML pages and sitemap.
const fs = require('node:fs');
const path = require('node:path');
const root = 'https://legendnoobplatform.github.io';
const write = (name, body) => fs.writeFileSync(path.join(__dirname,name), body.trim().replace(/[ \t]+$/gm, '') + '\n');
const revision='27';
write('store-version.txt',revision);
const sitemap = [], catalog=[];

const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const gameImages = [];
const file = (key, lang) => key === 'home' ? (lang === 'tr' ? '/tr.html' : '/') : '/' + key + (lang === 'tr' ? '-tr' : '') + '.html';
const two = (en,tr) => ({en,tr});
const games = [
  {id:'palm-coast', key:'palm-coast', title:'Palm Coast', cover:'palm-coast.webp',
   type:two('Open world · Driving','Açık dünya · Sürüş'), status:two('Being reworked','Yenileniyor'),
   tags:['open','drive','adventure'],
   about:two('Drive down Royal St through Downtown, cruise along Marina Drive at sunset and cross the Beacon Key bridge. Step out of your car to explore the waterfront on foot. Downloads are paused while we rework Palm Coast.','Downtown’da Royal St boyunca sür, gün batımında Marina Drive’ı keşfet ve Beacon Key Köprüsü’nü geç. Arabadan inip sahili yürüyerek gez. Palm Coast yenilenirken indirmelere ara verdik.')},
  {id:'deeper-than-us', key:'dtu', title:'Deeper Than Us: Chapter 1', cover:'dtu.jpeg',
   type:two('Survival · Windows','Hayatta kalma · Windows'), status:two('Playable build · 0.6.0','Oynanabilir sürüm · 0.6.0'),
   tags:['survival','single','multiplayer','çok oyunculu','hayatta kalma','atmospheric'], platforms:true,
   about:two('Explore a city on the edge of collapse in the first playable Deeper Than Us build. Install for Windows from the LegendNoob Desktop library.','Deeper Than Us’ın ilk oynanabilir sürümünde çöküşün eşiğindeki şehri keşfet. Windows için LegendNoob Desktop kütüphanesinden yükle.')},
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
  const searchLabel=t('Search games','Oyun ara');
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
  <script type="application/ld+json">${JSON.stringify(data)}</script>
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
  const grid = `<div class="grid">${games.map(card).join('\n')}</div>`;
  const heading = (title,copy)=>`<div class="heading"><h1>${title}</h1><p>${copy}</p></div>`;

  const feature = `<section class="hero">
    <h1 class="sr">LegendNoob Studios · Palm Coast &amp; Deeper Than Us</h1>
    <div class="shelf-line"><h2>${t('Featured game','Öne çıkan oyun')}</h2><span></span>
      <a class="more" href="${url('games')}">${t('All games','Tüm oyunlar')}${icon('arrow')}</a></div>
    <article class="slide deep">
      <a class="stage" href="${url(deep.id)}" aria-label="Deeper Than Us"><img src="/dtu.jpeg" alt="" fetchpriority="high"></a>
      <div class="info">
        <p class="eyebrow">${t('Chapter 1 · Windows','Bölüm 1 · Windows')}</p>
        <h2><a href="${url(deep.id)}">Deeper Than Us</a>${newBadge}</h2>
        <p>${t('The city is on the edge of collapse. Explore the first chapter alone or bring your crew.','Şehir çöküşün eşiğinde. İlk bölümü tek başına keşfet veya ekibini yanına al.')}</p>
        <div class="tags"><span>PC</span><span>${t('Single-player','Tek oyunculu')}</span><span>${t('Multiplayer','Çok oyunculu')}</span></div>
        <div class="featured-download-count">${downloadCount(deep)}</div>
        <div class="hero-actions">${gameDownload}${gameLink(deep)}</div>
      </div>
    </article>
  </section>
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
      title:t('Deeper Than Us opens its first chapter','Deeper Than Us ilk bölümünü açıyor'),
      body:t('Explore the city, play solo or join a group. Install the Windows build from LegendNoob Desktop. The library shows installation progress and keeps track of completed downloads and playtime.','Şehri keşfet, tek başına oyna ya da bir gruba katıl. Windows sürümünü LegendNoob Desktop’tan yükle. Kütüphane kurulum ilerlemesini, tamamlanan indirmeleri ve oynama süresini gösterir.'),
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
  const storeDesc=t('Discover Palm Coast and Deeper Than Us. Download LegendNoob for Windows, find players and manage your wishlist.','Palm Coast ve Deeper Than Us’ı keşfet. Windows için LegendNoob’u indir, arkadaşlarını bul ve istek listeni yönet.');
  page('home','LegendNoob Studios | Palm Coast &amp; Deeper Than Us',storeDesc,feature+discoverMore,{cover:deep.cover,schema:{alternateName:['LegendNoob Studios','LegendNoob Platform']}});
  const catalogFilters=`<div class="catalog-tools" data-catalog-filters hidden aria-label="${t('Filter games','Oyunları filtrele')}">
    <button type="button" aria-pressed="true" data-filter="all">${t('All games','Tüm oyunlar')}</button>
    <button type="button" aria-pressed="false" data-filter="playable">${t('Available now','Şimdi oynanabilir')}</button>
    <button type="button" aria-pressed="false" data-filter="development">${t('In development','Geliştiriliyor')}</button>
  </div>`;
  page('games',nav.games+' | LegendNoob Studios',storeDesc,heading(nav.games,storeDesc)+catalogFilters+grid,
    {schema:{'@type':'CollectionPage',mainEntity:{'@type':'ItemList',itemListElement:games.map((g,i)=>({'@type':'ListItem',position:i+1,name:g.title,url:root+url(g.id)}))}}});
  page('studio',t('Studio','Stüdyo')+' | LegendNoob Studios',bio,heading('LegendNoob Studios',bio)+grid,
    {schema:{'@type':'AboutPage',mainEntity:{'@type':'Organization',name:'LegendNoob Studios',url:root,sameAs:['https://www.youtube.com/@LegendNoobreall']}}});
  page('updates',t('Studio Updates | LegendNoob','Stüdyo Güncellemeleri | LegendNoob'),updatesDesc,heading(t('Studio updates','Stüdyo güncellemeleri'),updatesDesc)+updateCards,{section:'home',cover:deep.cover});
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
  const downloads=t('Get the LegendNoob desktop app for Windows. Sign in to download the app.','Windows için LegendNoob masaüstü uygulamasını indir. İndirme için oturum açman gerekir.');
  const gate=(dest,copy)=>`<div class="gate" data-gate hidden><p>${copy}</p><a class="primary" href="${account}&amp;next=${dest}">${icon('account')}${login}</a></div>`;
  const status=`<p class="member-note" data-member-status role="status" aria-live="polite">${t('Checking your session…','Oturum kontrol ediliyor…')}</p>`;
  const desktop=`<section id="desktop">
    <div class="desktop-art"><img src="/logo.webp" alt="LegendNoob Studios"></div>
    <div class="product">
      <p class="eyebrow">Windows x64 · 2.4 · WebView2</p>
      <h1>LegendNoob Desktop</h1>
      <p>${t('Install Deeper Than Us, manage your library and stay in touch with friends.','Deeper Than Us’ı kur, kütüphaneni yönet ve arkadaşlarınla iletişimde kal.')}</p>
      ${gate('downloads',t('Sign in to download the Windows app.','Uygulamayı indirmek için oturum aç.'))}
      <button id="download" class="primary" disabled hidden>${icon('download')}${t('Download for Windows','Windows için indir')}</button>
      ${status}
      <small>${t('Portable EXE · No installer · Not digitally signed','Taşınabilir EXE · Kurulum gerekmez · Dijital imzası yok')}</small>
    </div>
  </section>
  <div class="heading"><h2>${nav.games}</h2><p>${t('Install Deeper Than Us from the desktop library. Palm Coast downloads are paused.','Deeper Than Us’ı masaüstü kütüphanesinden kur. Palm Coast indirmelerine ara verdik.')}</p></div>`;
  page('downloads',t('Download LegendNoob Desktop for Windows','Windows için LegendNoob Desktop indir'),downloads,desktop+
    `<div class="download-list">${games.map(g=>`<a href="${url(g.id)}"><b>${g.title}</b><span class="release-list-meta">${g.status[lang]}${downloadCount(g)}</span>${icon('arrow')}</a>`).join('')}</div>`);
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
  for(const g of games){
    gameImages.push({url:root+url(g.id),images:[g.cover]});
    const media = `<img class="poster art-only" src="/${g.cover}" alt="${g.title}" width="1280" height="720">`;

    const specs=g===deep?t('Windows x64. Allow at least 1.2 GB of free disk space for installation.','Windows x64. Kurulum için en az 1,2 GB boş disk alanı ayır.'):t('Minimum · GTX 1030 or better, 4 GB RAM, 4 GB VRAM, 2 GB SSD','Minimum · GTX 1030 veya üstü, 4 GB RAM, 4 GB VRAM, 2 GB SSD');
    const otherGame=g===deep?coast:deep;
    page(g.id,g.title+' | LegendNoob Studios',g.about[lang],`${back('games')}
      <section id="v-${g.id}">
        <div class="row"><h1>${g.title}${g===deep?newBadge:''}</h1><div class="actions">${share}</div></div>
        <div class="detail">
          <div>${media}</div>
          <aside><p class="eyebrow">${g.type[lang]}</p><h2>${g.status[lang]}</h2>
          <p>${g.about[lang]}</p>
          ${g===deep?`${gameDownload}<p>Windows x64 · 454 MiB</p>
            <p class="game-license">© 2026 LegendNoob Studios. All rights reserved.</p>`:''}
          <p>${downloadCount(g)}</p>
          <a class="secondary room-link" href="${url('friends')}?game=${g.id}">${t('Invite a friend','Arkadaşını davet et')}</a>
          <button class="primary" data-wl="${g.key}" disabled>${t('Add to wishlist','İstek listesine ekle')}</button>
          <div id="wishlist-sync-status" role="status"></div></aside>
        </div>
        <details><summary>${t('System requirements','Sistem gereksinimleri')}</summary><p>${specs}</p></details>
      </section>${discussion(g)}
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
  const g=games.find(g=>g.id===key);
  return `  <url>
    <loc>${xml(canonical)}</loc>
${['tr','en','x-default'].map(lang=>`    <xhtml:link rel="alternate" hreflang="${lang}" href="${xml(root+file(key,lang))}"/>`).join('\n')}${g?`
    <image:image><image:loc>${root}/${g.cover}</image:loc></image:image>`:''}
  </url>`;
}).join('\n')}
</urlset>`);
