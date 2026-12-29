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
const arcade = [
  {
    id:'sunset-rush', title:'Sunset Rush', type:two('Racing','Yarış'),
    tagline:two('Weave through traffic and chase the sunset along the coast.','Sahil yolunda makas at, gün batımına doğru hızlan.'),
    about:two('Race down a three-lane coastal highway in a red sports car. Collect gold tokens for 100 extra points each. Traffic gets faster as you go, and your third crash ends the run.','Kırmızı spor arabanla üç şeritli sahil yolunda yarış. Her altın jeton sana 100 puan kazandırır. İlerledikçe trafik hızlanır, üçüncü çarpışmada yarış biter.'),
    controls:two('Use ← and → or A and D to change lanes. On a touchscreen, tap the left or right side of the road.','Şerit değiştirmek için ← ve → veya A ve D tuşlarını kullan. Dokunmatik ekranda yolun soluna veya sağına dokun.'),
    extra:two('Collect five coins in a row for a 200-point bonus. A blue bolt gives you three seconds of turbo and protects you from crashes.','Beş jetonu arka arkaya toplayarak 200 bonus puan kazan. Mavi şimşek üç saniyeliğine turbo ve çarpışma koruması verir.'),
    cue:two('Change lanes with ← → or tap either side.','← → ile şerit değiştir ya da ekranın iki yanına dokun.')
  },
  {
    id:'orbit-break', title:'Orbit Break', type:two('Space combat','Uzay savaşı'),
    tagline:two('Thread your ship through asteroid fields and collect stardust.','Asteroitlerin arasından süzül, yıldız tozlarını topla.'),
    about:two('Pilot a starfighter through a shifting asteroid belt. Each gap has a golden star worth 100 points. Keep the ship between the boundaries and clear as many gates as you can.','Bir savaş gemisiyle asteroit kuşağını geç. Her aralıktaki altın yıldız 100 puan değerinde. Gemiyi ekranın içinde tut ve olabildiğince çok geçidi aş.'),
    controls:two('Hold Space, the up arrow or the game screen to climb. Release to drift down. Use short bursts to line up with the stars.','Yükselmek için boşluk tuşunu, yukarı oku veya oyun ekranını basılı tut. Alçalmak için bırak. Yıldızları yakalamak için kısa dokunuşlar yap.'),
    extra:two('Each gate is worth 50 points. Your shield absorbs one miss. Catch three stars in a row to recharge it or earn a bonus if it’s full.','Her geçit 50 puan kazandırır. Kalkanın bir çarpışmayı engeller. Arka arkaya üç yıldız topla, kalkanın yenilensin. Doluysa bonus puan alırsın.'),
    cue:two('Hold Space or touch to rise. Release to fall.','Yükselmek için ekranı ya da boşluk tuşunu basılı tut, alçalmak için bırak.')
  },
  {
    id:'gem-shift', title:'Gem Shift', type:two('Puzzle','Bulmaca'),
    tagline:two('Clear clusters of crystals in 20 moves on a new board every day.','Her gün yenilenen tahtada 20 hamlede en büyük kristal gruplarını kır.'),
    about:two('Every player starts with the same daily layout. Clear a group for 10 times the square of its size. Two gems score 40, but six score 360. Make room for bigger clusters as new crystals fall. The board changes at midnight UTC.','Herkes güne aynı tahta ile başlar. Kırdığın kristal sayısının karesinin 10 katı kadar puan alırsın. İki kristal 40, altı kristal 360 puan eder. Yeni kristaller düşerken büyük gruplar oluştur. Tahta her gün TSİ 03.00’te yenilenir.'),
    controls:two('Tap two or more matching gems connected horizontally or vertically. On a keyboard, use the arrow keys and Space. You have 20 moves.','Yatay ya da dikey olarak birbirine değen en az iki aynı kristale dokun. Klavyede ok tuşlarını ve boşluğu kullan. 20 hamlen var.'),
    extra:two('Use S or the shuffle button once per round for free. Aim for 1,000, 2,000 and 3,000 points to earn three stars.','Tur başına bir kez S tuşuyla veya karıştır düğmesiyle ücretsiz karıştır. 1.000, 2.000 ve 3.000 puanda birer yıldız kazan.'),
    cue:two('Tap matching groups of 2 or more. You have 20 moves.','En az iki aynı kristalden oluşan gruplara dokun. 20 hamlen var.')
  }
];
const campaigns = {
  'sunset-rush': {
    count:3, mode:two('Time trial','Zamana karşı'), extra:two('Endless','Sonsuz'),
    names:two(['Sunset Bay','Neon Mile','Sky Bridge'],['Günbatımı Koyu','Neon Caddesi','Gök Köprüsü']),
    tagline:two('Race the clock on three coastal routes. Thread through traffic and cross the line in one piece.','Üç sahil rotasında zamana karşı yarış. Trafiği aş, süre dolmadan finişe ulaş.'),
    controls:two('Use A/D or ← → to steer, W or ↑ for gas, S or ↓ to brake. On touch, hold to accelerate, drag sideways to steer and down to brake.','A/D veya ← → ile yön ver. W veya ↑ ile gaz ver, S veya ↓ ile fren yap. Dokunmatik ekranda gaz için basılı tut. Yön vermek için yana, fren için aşağı sürükle.'),
    cue:two('W to accelerate · A/D to steer · S to brake. On touch, hold and drag.','W gaz · A/D direksiyon · S fren. Telefonda basılı tut ve sürükle.')
  },
  'orbit-break': {
    count:4, mode:two('Missions','Görevler'), extra:two('Gates','Geçitler'),
    names:two(['First Contact','Ice Run','Blackout','Dreadnought'],['İlk Temas','Buz Geçidi','Karartma','Dev Savaş Gemisi']),
    tagline:two('Hunt drones, intercept missiles and take down a flagship across four combat missions.','Dört savaş görevinde dronları avla, füzeleri durdur ve düşman filosunun sancak gemisini düşür.'),
    controls:two('Use WASD or the arrows to steer and aim. Hold Space to fire. With mouse or touch, hold and drag to steer and fire. Dodge red warnings.','WASD veya ok tuşlarıyla yön ver ve nişan al. Ateş etmek için boşluğu basılı tut. Fareyle veya parmağınla sürükleyerek de nişan alıp ateş edebilirsin. Kırmızı uyarılardan kaç.'),
    cue:two('Move with WASD. Hold Space to fire, or drag to aim and fire.','WASD ile uç, boşlukla ateş et. Sürükleyerek de nişan alıp ateş edebilirsin.')
  },
  'gem-shift': {
    count:12, mode:two('Expedition','Keşif'), extra:two('Daily board','Günlük'),
    names:two([],[]),
    tagline:two('Break through ice and use lightning gems to solve twelve crystal puzzles.','Buzları kır, şimşekli kristallerle satırları temizle ve 12 bulmacayı çöz.'),
    controls:two('Match two or more touching gems. Tap or use arrows and Space. S shuffles once. Match on ice to break it. Thick ice takes two hits. From level 4, match five or more to make a lightning gem that clears a row.','Bitişik en az iki aynı kristale dokun veya ok tuşları ve boşlukla seç. S ile bir kez karıştır. Buzu üstünde eşleştirerek kır. Kalın buz iki vuruş ister. 4. bölümden itibaren en az beş kristal eşleştirip satırı temizleyen bir şimşek oluştur.'),
    cue:two('Match groups of two or more to complete the goals before moves run out.','En az iki aynı kristali eşleştir. Hamlelerin bitmeden üstteki hedefleri tamamla.')
  }
};
const shots = g => [1,2,3,4].map(n=>g.id+'-view'+n+'.webp');
const announced = two('Announced','Duyuruldu');
const games = [
  {id:'palm-coast', key:'palm-coast', title:'Palm Coast', cover:'palm-coast.webp',
   type:two('Open world · Driving','Açık dünya · Sürüş'), status:two('Being reworked','Yenileniyor'),
   tags:['open','drive','adventure'], pictures:['pc1.webp','pc2.webp','pc3.webp','pc4.webp'],
   about:two('Drive down Royal St through Downtown, cruise along Marina Drive at sunset and cross the Beacon Key bridge. Step out of your car to explore the waterfront on foot. Downloads are paused while we rework Palm Coast.','Downtown’da Royal St boyunca sür, gün batımında Marina Drive’ı keşfet ve Beacon Key Köprüsü’nü geç. Arabadan inip sahili yürüyerek gez. Palm Coast yenilenirken indirmelere ara verdik.')},
  {id:'gold-hunt', key:'gh', title:'Gold Hunt', cover:'ghlogo.webp',
   type:two('Mining · Adventure','Madencilik · Macera'), status:two('January 15, 2027','15 Ocak 2027'),
   tags:['mining','adventure'], platforms:true,
   about:two('Pick up your pickaxe and dig for gold in this mining adventure from LegendNoob Studios. Gold Hunt is scheduled for January 15, 2027 on desktop and mobile.','Kazmanı al ve LegendNoob Studios’un madencilik macerasında altın ara. Gold Hunt’ın bilgisayar ve mobil cihazlar için 15 Ocak 2027’de çıkması planlanıyor.')},
  {id:'deeper-than-us', key:'dtu', title:'Deeper Than Us: Chapter 1', cover:'dtu.jpeg',
   type:two('Survival · Single player','Hayatta kalma · Tek oyunculu'), status:two('In development · 2027','Geliştiriliyor · 2027'),
   tags:['survival','single','atmospheric'], platforms:true,
   about:two('Stay deep. Stay alive. Watch the trailer for the first chapter of our atmospheric single-player survival game. Deeper Than Us is in development for desktop and mobile, with a 2027 release window.','Derinlerde kal, hayatta kal. Atmosferik, tek oyunculu hayatta kalma oyunumuzun ilk bölümünün fragmanını izle. Bilgisayar ve mobil cihazlar için geliştirilen Deeper Than Us’ın 2027’de çıkması planlanıyor.')},
  {id:'war-of-legacy', key:'war-of-legacy', title:'War of Legacy', cover:'war-of-legacy.webp',type:announced,
   status:two('Coming in 2027','2027’de geliyor'),tags:['upcoming'],
   about:two('War of Legacy is scheduled for 2027. The first announcement poster shows troops and helicopters against a burning skyline. Save the game to your wishlist to find it again at launch.','2027 için duyurulan War of Legacy’nin ilk afişinde alevler içindeki şehir, askerler ve helikopterler var. Oyunu çıkışında kolayca bulmak için istek listene ekle.')},
  {id:'deeper-than-us-chapter-2',key:'chapter-two',title:'Deeper Than Us: Chapter 2',cover:'deeper-than-us-chapter-2.webp',type:announced,
   status:two('Coming in 2028','2028’de geliyor'),tags:['upcoming'],
   about:two('The second chapter of Deeper Than Us is planned for 2028. Its first poster takes you inside a deserted corridor. Watch the Chapter 1 trailer for a first look at the series.','Deeper Than Us’ın ikinci bölümü 2028 için planlanıyor. İlk afişte terk edilmiş bir koridor görülüyor. Seriyi tanımak için ilk bölümün fragmanını izleyebilirsin.')},
  {id:'broken-time',key:'broken-time',title:'Broken Time',cover:'broken-time.webp',type:announced,
   status:two('Coming in 2028','2028’de geliyor'),tags:['upcoming'],
   about:two('A shattered clock towers over a ruined city in the first artwork for Broken Time. LegendNoob Studios has announced the game for 2028.','Broken Time’ın ilk görselinde yıkılmış bir şehrin üzerinde parçalanmış bir saat yükseliyor. LegendNoob Studios oyunu 2028 için duyurdu.')}
];
const filters = {open:two('Open world','Açık dünya'),drive:two('Driving','Sürüş'),adventure:two('Adventure','Macera'),mining:two('Mining','Madencilik'),survival:two('Survival','Hayatta kalma'),single:two('Single player','Tek oyunculu'),atmospheric:two('Atmospheric','Atmosferik'),upcoming:two('Newly announced','Yeni duyurular')};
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
  const nav = {home:t('Discover','Keşfet'),arcade:t('Browser games','Mini oyunlar'),games:t('Studio games','Büyük oyunlar'),downloads:t('Downloads','İndir')};
  const wish = t('Wishlist','İstek listesi');
  const play = t('Play now','Hemen oyna');

  const icons={home:'compass',arcade:'gamepad',games:'monitor',downloads:'download'};
  const featured = [...arcade, {...games[0],tagline:two('Cruise the waterfront from Downtown to Beacon Key.','Downtown’dan Beacon Key’e uzanan sahil yolunu keşfet.')}];
  const searchLabel=t('Search games','Oyun ara');
  const header = (key,section) => `<header>
    <div class="wrap nav">
      <a class="brand" href="${url('home')}"><img src="/logo.webp" alt="LegendNoob Studios" width="152" height="45"></a>
      <div class="sections">
        <a ${!['studio','downloads','wishlist'].includes(section)?'class="here"':''} href="${url('home')}">${t('Store','Mağaza')}</a>
        <a href="${url('arcade')}#library">${t('Library','Kütüphane')}</a>
        <a ${section==='studio'?'class="here"':''} href="${url('studio')}">${t('Studio','Stüdyo')}</a>
        <a ${section==='downloads'?'class="here"':''} href="${url('downloads')}">${nav.downloads}</a>
      </div>
      <div class="tools">
        <a href="${file(key,other)}" lang="${other}" hreflang="${other}" aria-label="${t('Türkçe','English')}" title="${t('Türkçe','English')}">${icon('globe')}${other.toUpperCase()}</a>
        <a href="${url('wishlist')}" class="wish" aria-label="${wish}" title="${wish}">${icon('heart')}<span class="wish-text">${wish}</span><span id="wlc" hidden>0</span></a>
        <a class="account" href="/account.html" aria-label="${t('Account','Hesabım')}">${icon('account')}<span>${t('Account','Hesabım')}</span></a>
      </div>
    </div>
    <div class="wrap subnav"><nav aria-label="${t('Main','Menü')}">${Object.entries(nav).slice(0,3).map(([id,title])=>`<a href="${url(id)}"${section===id?' aria-current="page"':''}>${icon(icons[id])}${title}</a>`).join('')}
      <a class="daily" href="${url('arcade')}#challenge">${icon('trophy')}${t('Daily challenge','Günün görevi')}</a>
    </nav>      <div class="finder" role="search">
        ${icon('search')}<input type="search" id="search" aria-label="${searchLabel}" placeholder="${searchLabel}" autocomplete="off" aria-controls="hits">
        <kbd>/</kbd>
        <div id="hits" hidden>
          ${[...arcade,...games].map(g=>`<a href="${url(g.id)}" data-terms="${[g.type.en,g.type.tr,g.cue?'arcade 3d ücretsiz free web':g.tags.map(id=>filters[id][lang]).join(' ')].join(' ')}"><img loading="lazy" src="/${g.cover || g.id+'-small.webp'}" alt=""><span>${g.title}<small>${g.type[lang]}</small></span>${icon(g.cue?'play':'arrow')}</a>`).join('')}
          <p hidden role="status">${t('No matching games. Try a title or genre.','Eşleşme yok. Oyun adı veya türüyle aramayı dene.')}</p>
        </div>
      </div>
</div>
  </header>`;
  const footer = `<footer><div class="wrap"><span>© 2026 LegendNoob Studios</span><a href="${url('studio')}">${t('About the studio','Stüdyo hakkında')}</a><a href="/privacy.html">${t('Privacy policy','Gizlilik politikası')}</a></div></footer>`;

  function page(key,title,description,content,{section=key,cover='sunset-rush.webp',schema={},game=''}={}) {
    const canonical = root + url(key);
    const film = key === 'trailer';
    if(film) films.set(canonical,schema);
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
  <meta property="og:video" content="${schema.contentUrl}">
  <meta property="og:video:type" content="video/mp4">
  <meta property="og:video:width" content="720">
  <meta property="og:video:height" content="1280">
  <link rel="stylesheet" href="/cinema.css">`:''}
  <meta property="og:locale" content="${t('en_US','tr_TR')}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${root}/${cover}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(data)}</script>
  <link rel="stylesheet" href="/community.css">
  <link rel="stylesheet" href="/platform.css?v=4">
  <script defer src="/platform.js?v=4"></script>
  <script defer src="/community.bundle.js?v=2"></script>
  <script defer src="/profile.js?v=2"></script>
  ${game?'<script type="module" src="/arcade.js?v=4"></script>':''}
</head>
<body data-page="${key}"${game?' data-game="'+game+'"':''}>
  ${header(key,section)}
  <main class="wrap">${content}</main>
  ${footer}
</body>
</html>`);
  }

  const share = `<button class="square" data-share title="${t('Share','Paylaş')}" aria-label="${t('Share','Paylaş')}">${icon('share')}</button><span class="toast" role="status"></span>`;
  const coverImage = g => `<img loading="lazy" src="/${g.cover}" alt="">`;
  function card(g) {
    const mini = Boolean(g.cue);
    return `<a class="card ${g.id}" href="${url(g.id)}" ${mini?'':'data-tags="'+g.tags.join(' ')+'"'}>
      <div class="art">${mini?`<img src="/${g.id}-small.webp" alt="">`:coverImage(g)}${mini?`<span class="badge">${icon("cube")}3D</span>`:""}</div>
      <div class="summary"><div><h3>${g.title}</h3><span>${mini?g.type[lang]+" · "+t("Free","Ücretsiz"):`<i></i>${g.status[lang]}`}</span></div>${mini?`<span class="round">${icon('play')}</span>`:icon('arrow')}</div>
    </a>`;
  }
  const grid = list=>`<div class="grid">${list.map(card).join('\n')}</div>`;
  const shelf = (name,link,title,list) => `<section class="shelf">
    <div class="row"><h2>${icon(name)}${title}</h2><a class="more" href="${url(link)}">${t('View all','Tümünü gör')}${icon('arrow')}</a></div>
    ${grid(list)}
  </section>`;

  const view=t('View screenshot','Ekran görüntüsünü aç');
  function pictureStrip(g) {
    return (g.pictures || shots(g)).map((img,n)=>`<button class="peek" aria-label="${view} · ${g.title} · ${n+1}" aria-pressed="false"><img src="/${img}" alt="" loading="lazy"></button>`).join('');
  }
  const watch = t('Watch trailer','Fragmanı izle');
  const screening = `<a class="more" href="${url('trailer')}">${icon('play')}${watch} · 0:12</a>`;
  const hero = `<section class="hero" aria-label="${t('Featured games','Öne çıkan oyunlar')}">
    <h1 class="sr">${t('LegendNoob Platform — Free browser games and studio games','LegendNoob Platform — Ücretsiz tarayıcı oyunları ve büyük oyunlar')}</h1>
    <div class="shelf-line"><h2>${t('Featured games','Öne çıkan oyunlar')}</h2><span></span>
    <a class="more" href="${url('trailer')}" aria-label="${watch} · LegendNoob Arcade 2.1">${icon('play')}${t('Trailer','Fragman')}</a>
    <button data-shift="-1" aria-label="${t('Previous game','Önceki oyun')}">${icon('left')}</button>
    <button data-shift="1" aria-label="${t('Next game','Sonraki oyun')}">${icon('right')}</button></div>
    ${featured.map((g,i)=>`<article class="slide ${g.id}" ${i?'hidden':''}>
      <a href="${url(g.id)}" class="stage" aria-label="${g.title}">
        <img class="backdrop" src="/${g.cover || g.id+'.webp'}" ${i?'loading="lazy"':'fetchpriority="high"'} alt="">
        ${g.cue?`<strong lang="en">${g.title.split(' ')[0]}<em>${g.title.split(' ')[1]}</em></strong>`:''}
        <img class="preview" alt="" hidden>
      </a>
      <div class="info">
        <h2><a href="${url(g.id)}">${g.title}</a></h2>
        <div class="filmstrip">${pictureStrip(g)}</div>
        <p>${g.cue?campaigns[g.id].tagline[lang]:g.tagline[lang]}</p>
        <div class="tags"><span>${g.type[lang]}</span><span>${g.cue?campaigns[g.id].mode[lang]:g.status[lang]}</span>${g.cue?'<span>3D</span>':''}</div>
        <div class="hero-actions">${g.cue?`<b>${t('Free','Ücretsiz')}</b>`:''}
          <a class="primary" href="${url(g.id)}">${g.cue?icon('play')+play:t('View game','Oyunu incele')+icon('arrow')}</a>
        </div>
      </div>
    </article>`).join('\n')}
    <div class="selector">${featured.map((g,i)=>`<button class="select" aria-pressed="${i===0}" aria-label="${g.title}"></button>`).join('')}</div>
  </section>`;
  const catalog = `<section class="catalog">
    <div class="row"><h2>${t('Game catalog','Oyun kataloğu')}</h2>
      <div class="switchers">
      ${[t('Play now','Hemen oyna'),t('In development','Geliştiriliyor'),t('Announced','Duyurulanlar')].map((label,i)=>`<button data-group="${i}" aria-pressed="${i===0}">${label}</button>`).join('')}
      </div>
    </div>
    <div class="catalog-body"><div class="games-list">
    ${[...arcade,...games].map((g,i)=>`<a href="${url(g.id)}" data-item="${i}" class="${g.id}" ${i>=3?'hidden':''}>
       <div class="art"><img loading="lazy" src="/${g.cover || g.id+'-small.webp'}" alt=""></div>
       <div><h3>${g.title}</h3><span>${g.type[lang]}${g.cue?' · '+campaigns[g.id].mode[lang]:''}</span></div>
       <b>${g.cue?t('Free','Ücretsiz'):g.status[lang]}</b>${icon(g.cue?'play':'arrow')}
    </a>`).join('')}</div><div class="catalog-view">
      ${[...arcade,...games].map((g,i)=>`<a class="inspect ${g.id}" href="${url(g.id)}" ${i?'hidden':''}><div class="art"><img src="/${g.cue?shots(g)[2]:g.pictures?g.pictures[1]:g.cover}" loading="lazy" alt=""></div><h3>${g.title}</h3><p>${g.cue?campaigns[g.id].tagline[lang]:g.about[lang]}</p></a>`).join('')}
    </div></div>
  </section>`;
  const library = `<section id="library" class="library"><h2>${t('My library','Kütüphanem')}</h2>
    ${arcade.map(g=>`<div class="save" data-save="${g.id}" data-total="${campaigns[g.id].count}">
      <a href="${url(g.id)}"><img src="/${g.id}-small.webp" alt=""><b>${g.title}</b></a>
      <div class="completion"><span></span><progress max="${campaigns[g.id].count}" value="0"></progress></div>
      <small>${campaigns[g.id].extra[lang]} · ${t('Best','Rekor')} <b data-best="${g.id}">—</b></small>
      <a class="more" href="${url(g.id)}">${play}${icon('arrow')}</a>
    </div>`).join('')}
  </section>`;
  const trailer = `<video class="trailer" src="/trailer.mp4" controls playsinline preload="none" poster="/dtu.jpeg" aria-label="Deeper Than Us: Chapter 1"></video>`;
  const countdown = `<span data-countdown></span>`;
  const picks = `<section class="news"><div>${trailer}</div><div><p class="eyebrow">${t('Studio trailer','Oyun fragmanı')}</p><h2>Deeper Than Us: Chapter 1</h2><p>${games[2].about[lang]}</p><a class="more" href="${url(games[2].id)}">${t('Game details','Oyunu incele')}${icon('arrow')}</a></div></section>`;
  const studioGames = t('Studio games','Büyük oyunlar');
  const browserGames = t('3D browser games','3D mini oyunlar');
  const homeTitle = t('LegendNoob Platform | Free Browser Games & Studio Games','LegendNoob Platform | Ücretsiz Tarayıcı Oyunları ve Büyük Oyunlar');
  const homeDesc = t('Play Sunset Rush, Orbit Break and Gem Shift in 3D, free in your browser. Explore Palm Coast, Gold Hunt and Deeper Than Us from LegendNoob Studios.','Sunset Rush, Orbit Break ve Gem Shift’i tarayıcında ücretsiz 3D oyna. LegendNoob Studios’un Palm Coast, Gold Hunt ve Deeper Than Us oyunlarını keşfet.');
  const milestone = `<section class="launch"><img src="/ghicon.webp" loading="lazy" alt=""><div><h2>Gold Hunt</h2><p>${t('Planned release','Planlanan çıkış')} · ${games[1].status[lang]}</p></div>${countdown}<a class="secondary" href="${url('gold-hunt')}">${t('Game details','Oyunu incele')}${icon('arrow')}</a></section>`;

  const challenge = `<section class="mission" id="challenge" hidden>
    <img alt="" class="mission-art"><div><p class="eyebrow">${icon('trophy')}${t('Daily challenge','Günün görevi')}</p>
    <h2></h2><p class="hint"></p></div>
    <a class="primary">${icon('play')}${t('Play','Oyna')}</a>
  </section>`;
  page('home', homeTitle, homeDesc, hero + shelf('monitor','games',studioGames,games.slice(0,3)) + catalog + challenge + milestone + picks, {schema:{alternateName:['LegendNoobPlatform','LegendNoob Studios']}});
  function heading(title,copy) {
    return `<div class="heading"><h1>${title}</h1><p>${copy}</p></div>`;
  }
  const arcadeDesc = t('Play 3 races, 4 space missions and 12 puzzles for free. Your progress stays in this browser.','3 yarış, 4 uzay görevi ve 12 bulmacayı ücretsiz oyna. İlerlemen bu tarayıcıya kaydedilir.');
  page('arcade',t('Free 3D Browser Games | LegendNoob Arcade','Ücretsiz 3D Mini Oyunlar Oyna | LegendNoob Arcade'),arcadeDesc,
    heading(browserGames,arcadeDesc) + screening + '<br>' + grid(arcade) + library + challenge);
  const filmName=t('LegendNoob Arcade 2.1 trailer','LegendNoob Arcade 2.1 fragmanı');
  const filmDesc=t('Watch the coastal race in Sunset Rush, the flagship battle in Orbit Break and the ice puzzles in Gem Shift. Play all 19 stages free in your browser.','Sunset Rush’ın sahil yarışını, Orbit Break’in uzay savaşını ve Gem Shift’in buzlu bulmacalarını izle. 19 bölümü tarayıcında ücretsiz oyna.');
  const filmPoster='arcade-19-poster.jpg';
  const filmFile='arcade-19.mp4';
  const kitUrl='https://github.com/legendnoobplatform/legendnoobplatform.github.io/releases/download/arcade-v2.1.0/LegendNoob-2.1-Tanitim.zip';
  const filmInfo={'@type':'VideoObject',name:filmName,description:filmDesc,
    thumbnailUrl:[root+'/'+filmPoster],contentUrl:root+'/'+filmFile,uploadDate:'2026-12-29T11:35:11Z',
    duration:'PT12S',inLanguage:'tr',subtitleLanguage:'en',isAccessibleForFree:true};
  const filmGames = [t('3 coastal races','3 sahil yarışı'),t('4 space missions','4 uzay görevi'),t('12 crystal puzzles','12 kristal bulmacası')];
  page('trailer', filmName+' | LegendNoob Studios', filmDesc, `
    <div class="cinema">
      <div class="reel">
        <video controls playsinline muted preload="metadata" width="720" height="1280" aria-label="${filmName}" poster="/${filmPoster}" src="/${filmFile}">
          <track kind="subtitles" src="/arcade-en.vtt" srclang="en" label="English"${t(' default','')}>
          <a href="/${filmFile}">${watch}</a>
        </video>
      </div>
      <section class="feature">
        <div class="row"><a class="more" href="${url('arcade')}">${icon('left')}${browserGames}</a><div class="actions">${share}</div></div>
        <p class="eyebrow">${t('Trailer','Fragman')} &nbsp; / &nbsp; 00:12</p>
        <h1>LegendNoob Arcade <span>2.1</span></h1>
        <p>${filmDesc}</p>
        <div class="lineup">${arcade.map((g,i)=>`
          <a href="${url(g.id)}">
            <img src="/${shots(g)[i===0?0:3]}" width="128" height="72" alt="">
            <span><b>${g.title}</b><small>${filmGames[i]}</small></span>
            <span class="go">${icon('play')}<span>${t('Play','Oyna')}</span></span>
          </a>`).join('')}
        </div>
        <div class="press-links">
          <a href="https://youtube.com/shorts/NdqsWg9_5js">${icon('play')}YouTube Shorts</a>
          <a href="/${filmFile}" download="LegendNoob-19.mp4">${icon('download')}MP4</a>
          <a href="${kitUrl}">${icon('download')}${t('Press kit','Tanıtım paketi')} (ZIP)</a>
        </div>
      </section>
    </div>`,{section:'arcade',cover:filmPoster,schema:filmInfo});
  const studioDesc = t('Follow upcoming releases, watch trailers and add games to your wishlist.','Yeni oyunları takip et, fragmanları izle ve beğendiklerini istek listene ekle.');
  const filterForm = `<div class="filters">${Object.entries(filters).map(([id,name])=>`<label><input value="${id}" type="checkbox"><span>${name[lang]}</span></label>`).join('')}<button id="clear" hidden>${t('Clear filters','Temizle')}</button></div>
    <p id="matches" role="status"></p>`;
  page('games',studioGames+' | LegendNoob Studios',studioDesc,heading(studioGames,studioDesc) + filterForm + grid(games) + milestone + picks,{cover:'palm-coast.webp'});
  const downloads = t('Studio builds will appear here as they become available. You can play the arcade games in your browser now.','Büyük oyunların indirme bağlantıları hazır olduğunda burada görünecek. Mini oyunları hemen tarayıcında oynayabilirsin.');
  page('downloads',nav.downloads+' | LegendNoob Studios',downloads,heading(nav.downloads,downloads)+
    `<a class="primary" href="${url('arcade')}">${icon('gamepad')}${browserGames}</a><div class="download-list">${games.map(g=>`<a href="${url(g.id)}"><b>${g.title}</b><span>${g.status[lang]}</span>${icon('arrow')}</a>`).join('')}</div>`);
  const bio=t('LegendNoob Studios is an independent studio building games for browsers, desktop and mobile. We make quick arcade challenges and larger games like Palm Coast, Gold Hunt and Deeper Than Us.','LegendNoob Studios, tarayıcı, bilgisayar ve mobil cihazlar için oyun geliştiren bağımsız bir stüdyo. Kısa mini oyunların yanı sıra Palm Coast, Gold Hunt ve Deeper Than Us gibi büyük projeler üzerinde çalışıyoruz.');
  page('studio',t('About LegendNoob Studios','LegendNoob Studios hakkında'),bio,heading('LegendNoob Studios',bio)+screening+shelf('gamepad','arcade',browserGames,arcade)+shelf('monitor','games',studioGames,games));
  page('wishlist',wish+' | LegendNoob Platform',wish,heading(wish,t('Sign in to sync your wishlist across devices.','İstek listeni diğer cihazlarında da görmek için giriş yap.'))+`
    <p id="wishlist-sync-status" role="status"></p>
    <button id="merge-local-wishlist" class="secondary" hidden>${t('Import this browser’s wishlist','Tarayıcıdaki listeyi içe aktar')}</button>
    <div id="wlist" class="grid">${games.map(g=>`<div class="hide" data-wr="${g.key}">${card(g)}<button class="secondary" data-wl="${g.key}">${t('Remove','Kaldır')}</button></div>`).join('')}</div>
    <div id="wempty" hidden>${t('Your wishlist is empty.','İstek listen boş.')} <a class="more" href="${url('games')}">${studioGames}${icon('arrow')}</a></div>`);
  const comments = `<template id="community-template">
    <section class="community-panel">
      <h2>${t('Comments','Yorumlar')}</h2><div data-comments></div>
      <p data-comment-tip><a href="/account.html">${t('Sign in to leave a comment','Yorum yazmak için giriş yap')}</a></p>
      <form method="post" hidden><label>${t('Your comment','Yorumun')}</label><textarea rows="4" maxlength="1000" required></textarea>
      <button class="primary">${t('Submit for review','İncelemeye gönder')}</button></form>
      <p role="status" aria-live="polite"></p>
    </section></template>`;
  const back = section=>`<a class="back" href="${url(section)}">${icon('left')}${nav[section]}</a>`;
  const studioCover = g=>`<img class="poster" src="/${g.cover}" alt="${g.title}">`;
  function media(g) {
    if(g.pictures) return `<div class="gallery">${studioCover(g)}<div class="thumbs">${[g.cover,...g.pictures].map((image,i)=>`<button aria-label="${t('View image','Görseli aç')} ${i+1}" aria-pressed="${i===0}"><img src="/${image}" alt=""></button>`).join('')}</div></div>`;
    if(g.id==='deeper-than-us') return trailer;
    return `<div class="poster-box ${g.id}">${studioCover(g)}</div>`;
  }
  for(const g of games) {
    gameImages.push({url:root + url(g.id), images:[g.cover, ...(g.pictures || [])]});
    const specs = g.id==='palm-coast'?t('Minimum · GTX 1030 or better, 4 GB RAM, 4 GB VRAM, 2 GB SSD','Minimum · GTX 1030 veya üstü, 4 GB RAM, 4 GB VRAM, 2 GB SSD'):t('To be announced','Duyurulacak');
    page(g.id,g.title+' | LegendNoob Studios',g.about[lang],`${back('games')}
      <section id="v-${g.id}">
        <div class="row"><h1>${g.title}</h1><div class="actions">${share}</div></div>
        <div class="detail">
          <div>${media(g)}</div>
          <aside><p class="eyebrow">${g.type[lang]}</p><h2>${g.status[lang]}</h2>
          ${g.key==='gh'?countdown:''}
          <p>${g.about[lang]}</p>
          ${g.platforms?'<p>Windows · macOS · Linux · Android · iOS</p>':''}
          ${g.key==='chapter-two'?`<a class="more" href="${url('deeper-than-us')}">${t('Watch Chapter 1 trailer','İlk bölümün fragmanını izle')}${icon('arrow')}</a>`:''}
          <button class="primary" data-wl="${g.key}" disabled>${t('Add to wishlist','İstek listesine ekle')}</button>
          <div id="wishlist-sync-status" role="status"></div></aside>
        </div>
        ${g.tags.includes('upcoming')?'':`<details><summary>${t('System requirements','Sistem gereksinimleri')}</summary><p>${specs}</p></details>`}
      </section>${comments}${shelf('gamepad','arcade',browserGames,arcade)}`,
      {section:'games',cover:g.cover,schema:{'@type':'VideoGame',name:g.title,genre:g.type[lang],...(g.platforms?{gamePlatform:['Windows','macOS','Linux','Android','iOS']}:{} )}});
  }
  for(const g of arcade) {
    const tour=campaigns[g.id];
    gameImages.push({url:root + url(g.id), images:[g.id + '.webp', ...shots(g)]});
    const title = t('Play '+g.title+' 3D Online Free | LegendNoob Arcade',g.title+' 3D Ücretsiz Oyna | LegendNoob Arcade');
    const best = t('Best','Rekor');
    const sound = t('Sound effects','Ses efektleri');
    const pause = t('Pause','Duraklat');
    const expand = t('Fullscreen','Tam ekran');
    const metric = g.id==='gem-shift'?t('Moves','Hamle'):g.id==='sunset-rush'?t('Lives','Can'):t('Gates','Geçit');
    page(g.id,title,tour.tagline[lang]+' '+t('Free on mobile and desktop.','Telefon ve bilgisayarda ücretsiz oyna.'),`
      ${back('arcade')}
      <div class="row"><h1>${g.title}</h1><div class="actions">${share}</div></div>
      <div class="play-layout">

        <div class="station">
        <div class="modes" role="group" aria-label="${t('Game mode','Oyun modu')}">
         <button data-render="tour" aria-pressed="true">${icon('cube')}${tour.mode[lang]}</button>
         <button data-render="endless" aria-pressed="false">${tour.extra[lang]}</button>
         <button data-render="classic" aria-pressed="false">${t('Classic','Klasik')}</button>
        </div>
        <div class="machine" tabindex="-1">
          <div class="hud">
            <span>${t('Score','Puan')} <b id="score">0</b></span><span><i id="counter">${metric}</i> <b id="metric">—</b></span><span>${best} <b data-best="${g.id}">0</b></span>
            <button id="sound" aria-label="${sound}" title="${sound}" aria-pressed="true">${icon('speaker')}${icon('muted')}</button>
            <button id="pause" aria-label="${pause}" title="${pause}" disabled>${icon('pause')}</button>
            <button id="expand" aria-label="${expand}" title="${expand}">${icon('expand')}</button>
          </div>
          <div class="screen">
            <canvas id="surface" width="800" height="480" tabindex="0" aria-label="${g.title} · ${g.controls[lang]}"></canvas>
            <div class="overlay ready" style="--cover:url('/${g.id}.webp')">
              <h2 id="result" aria-live="polite">${g.title}</h2>
              <p id="message">${g.cue[lang]}</p>
              <div class="actions"><button class="primary" id="start">${icon('play')}<span>${t('Start game','Başla')}</span></button>
              <button class="secondary" id="restart" hidden>${t("Restart","Baştan başla")}</button><button class="secondary" data-share hidden>${icon('share')}${t('Share result','Sonucu paylaş')}</button><span class="toast" role="status"></span></div>
            </div>
          </div>
          <div class="game-notice" role="status" hidden></div>
        </div>

        </div>
        <aside><div class="route" data-count="${tour.count}">
          <p class="eyebrow">${tour.mode[lang]}</p>
          <h2 id="stage-name"></h2><p id="objective"></p>${g.id==='sunset-rush'?'<p id="medal-clock"></p>':''}
          <div class="levels">${Array.from({length:tour.count},(_,n)=>`<button data-level="${n}" data-name="${tour.names[lang][n]||t('Level ','Bölüm ')+(n+1)}">${n+1}</button>`).join('')}</div>
          <p class="tour-controls" data-cue="${tour.cue[lang]}">${tour.controls[lang]}</p>
        </div>
        <div class="survival" hidden><div class="target" hidden>${icon('trophy')}<span></span></div><p class="eyebrow">${g.type[lang]}</p><h2>${t('How to play','Nasıl oynanır?')}</h2><p>${g.controls[lang]}</p><p id="rules">${g.about[lang]}</p><p class="extras">${g.extra[lang]}</p></div></aside>
      </div>
      <section class="gallery-shots"><h2>${t('Screenshots','Ekran görüntüleri')}</h2><div class="filmstrip">${pictureStrip(g)}</div>
       <dialog class="viewer"><button aria-label="${t('Close','Kapat')}">×</button><img alt="${g.title}"></dialog>
      </section>
      ${shelf('gamepad','arcade',t('More browser games','Diğer mini oyunlar'),arcade.filter(otherGame=>otherGame!==g))}`,
      {section:'arcade',game:g.id,cover:g.id+'.webp',schema:{'@type':'VideoGame',name:g.title,genre:g.type[lang],gamePlatform:'Web browser',isAccessibleForFree:true,playMode:'SinglePlayer'}});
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
      <video:duration>12</video:duration>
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
