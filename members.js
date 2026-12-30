'use strict';
(() => {
  const client=window.legendCommunityClient;
  const t=(en,tr)=>document.documentElement.lang==='tr'?tr:en;
  const $=s=>document.querySelector(s);
  const friends=$('#friends-page'),download=$('#download'),gate=$('[data-gate]'),note=$('[data-member-status]');
  const badge=$('[data-inbox]'),join=$('.join'),panel=$('#crew'),refresh=$('#refresh');
  const say=(msg='',error=false)=>{if(!note)return;note.textContent=msg;note.toggleAttribute('data-error',error)};
  const offline=t('Connection failed. Please try again.','Bağlantı kurulamadı. Yeniden dene.');
  if(!client){say(offline,true);return}
  let gen=0,revision=0,owner,model=null,busy=false,selected='friend',currentSearch='';
  function clear(){
    window.lnChat?.reset();
    if(badge)badge.hidden=true;
    if(download){download.disabled=true;download.hidden=true}
    if(friends){
      join.hidden=panel.hidden=refresh.hidden=true;
      $('#found').replaceChildren();$('#people').replaceChildren();
      $('#my-name').textContent='';join.reset();$('#friend-find').reset();
      selected='friend';currentSearch='';
    }
    model=null;busy=false;say();
  }
  client.auth.onAuthStateChange((_,session)=>{
    const id=session?.user?.id||null;
    if(id===owner)return;
    owner=id;const version=++gen;clear();
    if(gate)gate.hidden=Boolean(id);
    if($('[data-set-desktop]'))$('[data-set-desktop]').hidden=!id;
    if(!id)return;
    if(download){download.hidden=false;download.disabled=false}
    if(friends){refresh.hidden=false;say(t('Loading friends…','Arkadaşların yükleniyor…'))}
    setTimeout(()=>{if(owner===id&&gen===version)sync('list','',!friends)},0);
  });
  async function call(action,target=''){
    const {data,error}=await client.rpc('legend_friends',{p_action:action,p_target:target}).abortSignal(AbortSignal.timeout(15000));
    if(error)throw error;return data;
  }
  const words={
    send:t('Add friend','Arkadaş ekle'),accept:t('Accept','Kabul et'),decline:t('Decline','Reddet'),
    cancel:t('Cancel request','İsteği iptal et'),remove:t('Unfriend','Arkadaşlıktan çıkar'),
    block:t('Block','Engelle'),unblock:t('Unblock','Engeli kaldır')
  };
  const done={
    join:t('Player name saved.','Oyuncu adın kaydedildi.'),send:t('Friend request sent.','Arkadaşlık isteği gönderildi.'),
    accept:t('Request accepted.','İstek kabul edildi.'),decline:t('Request declined.','İstek reddedildi.'),
    cancel:t('Request cancelled.','İstek iptal edildi.'),remove:t('Removed from friends.','Arkadaşlıktan çıkarıldı.'),
    block:t('Player blocked.','Oyuncu engellendi.'),unblock:t('Player unblocked.','Engel kaldırıldı.'),
    show:t('Other players can now find you.','Artık aramalarda görünüyorsun.'),hide:t('Hidden from search.','Artık aramalarda görünmüyorsun.')
  };
  const errors={
    invalid_name:t('Use 3–24 letters a–z, numbers or underscores. Start with a letter or number.','3–24 karakter kullan. a–z veya rakamla başla. Alt çizgi de kullanabilirsin.'),
    name_taken:t('That name is taken. Try another.','Bu ad alınmış. Başka bir ad dene.'),
    slow_down:t('Wait before sending more requests. A cancelled or declined request has a one-hour cooldown.','Yeni bir istek göndermeden önce bekle. İptal edilen veya reddedilen istek için bir saat beklemelisin.'),
    not_available:t('This player or request is unavailable. Refresh the list.','Bu oyuncuya veya isteğe şu anda erişilemiyor. Listeyi yenile.'),
    register_first:t('Choose your player name first.','Önce oyuncu adını seç.'),
    login_required:t('Please sign in again.','Lütfen yeniden oturum aç.')
  };
  const empty={
    friend:t('No friends yet. Search for a player above.','Henüz arkadaşın yok. Yukarıdan bir oyuncu ara.'),
    incoming:t('No incoming requests.','Gelen istek yok.'),sent:t('No pending requests.','Bekleyen isteğin yok.'),
    blocked:t('No blocked players.','Engellediğin oyuncu yok.')
  };
  function tag(name,text,cls){
    const n=document.createElement(name);n.textContent=text;if(cls)n.className=cls;return n;
  }
  function row(name,kind){
    const item=tag('div','','person');
    item.append(tag('span',name[0].toUpperCase(),'avatar'),tag('strong','@'+name));
    const buttons=tag('div','','person-actions');
    if(kind==='friend')window.lnChat?.decorate(item,buttons,name);
    const actions={friend:['remove','block'],incoming:['accept','decline','block'],sent:['cancel'],blocked:['unblock'],search:['send','block']};
    for(const a of actions[kind]){
      const btn=tag('button',words[a],['send','accept'].includes(a)?'primary':'secondary');
      btn.type='button';btn.addEventListener('click',()=>{
        if(['remove','block'].includes(a)&&!confirm('@'+name+' · '+words[a]+'?'))return;
        sync(a,name);
      });buttons.append(btn);
    }
    item.append(buttons);
    return item;
  }
  function paint(){
    if(!model)return;
    const people=model.people||[];
    const count=people.filter(x=>x.kind==='incoming').length;
    if(badge){badge.textContent=count||'';badge.hidden=!count}
    window.lnChat?.bind(model.handle,count);
    if(!friends)return;
    join.hidden=Boolean(model.handle);panel.hidden=!model.handle;
    if(!model.handle)return;
    $('#my-name').textContent='@'+model.handle;
    $('#listed').checked=!!model.listed;
    document.querySelectorAll('[data-kind]').forEach(btn=>{
      const kind=btn.dataset.kind;
      btn.setAttribute('aria-pressed',String(kind===selected));btn.querySelector('b').textContent=people.filter(x=>x.kind===kind).length;
    });
    const rows=people.filter(x=>x.kind===selected).map(x=>row(x.name,x.kind));
    $('#people').replaceChildren(...(rows.length?rows:[tag('p',empty[selected])]));
  }
  function lock(value){
    busy=value;
    if(friends)friends.querySelectorAll('button,input').forEach(button=>button.disabled=value);
  }
  async function sync(action,target='',silent=false){
    if(!owner||busy)return;
    const turn=gen,serial=++revision;
    if(!silent){lock(true);say(t('Loading…','Yükleniyor…'))}
    try{
      const result=await call(action,target);
      if(turn!==gen||revision!==serial)return;
      if(action==='search'){
        currentSearch=target;
        const rows=result.map(name=>row(name,'search'));
        $('#found').replaceChildren(...(rows.length?rows:[tag('p',t('No new players found. Check the name or existing requests.','Yeni oyuncu bulunamadı. Adı ve bekleyen istekleri kontrol et.'))]));
      }else{
        const changed=JSON.stringify(model)!==JSON.stringify(result);
        model=result;
        if(action==='send')selected='sent';
        if(action==='accept')selected='friend';
        if(friends&&(!silent||changed)){$('#found').replaceChildren();currentSearch=''}
        if(changed||!silent)paint();
      }
      if(!silent)say(done[action]||'');
    }catch(e){
      if(turn===gen&&!silent){say(errors[e?.message]||offline,true);if(model)paint()}
    }finally{if(!silent&&turn===gen)lock(false)}
  }
  if(friends){
    join.addEventListener('submit',e=>{e.preventDefault();sync('join',$('#my-handle').value.trim().toLowerCase())});
    $('#friend-find').addEventListener('submit',e=>{e.preventDefault();sync('search',$('#query').value.trim().replace(/^@/,'').toLowerCase())});
    $('#query').addEventListener('input',()=>{$('#query').value=$('#query').value.trim().replace(/^@/,'');if(currentSearch)$('#found').replaceChildren()});
    $('#listed').addEventListener('change',e=>sync(e.target.checked?'show':'hide'));
    $('#copy-name').onclick=async()=>{const name=model.handle;try{await navigator.clipboard.writeText(name);say(t('Name copied.','Oyuncu adı kopyalandı.'))}catch{say(name)}};
    refresh.onclick=()=>sync('list');
    document.querySelectorAll('[data-kind]').forEach(btn=>btn.onclick=()=>{selected=btn.dataset.kind;paint()});
    setInterval(()=>{if(!document.hidden&&owner&&!busy)sync('list','',true)},12000);
  }
  if(download)download.onclick=async()=>{
    if(!owner||download.disabled)return;
    const turn=gen;
    download.disabled=true;say(t('Downloading…','İndiriliyor…'));
    try{
      const {data,error}=await client.storage.from('legend-builds').download('LegendNoob-2.6.exe');
      if(error||!data)throw error;
      const digest=await crypto.subtle.digest('SHA-256',await data.arrayBuffer());
      const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      if(hash!=='63fcae20bf8fa906d7b63f9376bae4d8aadffc5738d09acd16b2939586e6dc33')throw new Error('integrity');
      if(turn!==gen||!owner)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download='LegendNoob-2.6.exe';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      say(t('File verified. Check your browser downloads.','Dosya doğrulandı. Tarayıcının indirilenlerine bak.'));
    }catch(e){
      if(turn===gen)say(e?.message==='integrity'?t('The file could not be verified.','Dosya doğrulanamadı.'):t('Unable to download. Check your session and retry.','Dosya indirilemedi. Oturumunu kontrol edip tekrar dene.'),true);
    }finally{if(turn===gen)download.disabled=false}
  };
})();
