'use strict';
(() => {
  const db=window.legendCommunityClient;
  if(!db)return;
  const tr=document.documentElement.lang==='tr', t=(en,tu)=>tr?tu:en;
  const $=s=>document.querySelector(s);
  const make=(kind,css,label='')=>{
    const n=document.createElement(kind);n.className=css;n.textContent=label;return n;
  };
  let me='',peer='',ping=0,thread=0,requests=0,roster=[],mode='online',refreshID=0;
  const online={online:t('Online','Çevrimiçi'),offline:t('Offline','Çevrimdışı'),away:t('Away','Uzakta'),hidden:t('Invisible','Görünmez')};
  const problem=t('Could not connect. Retrying…','Bağlantı kurulamadı. Yeniden deneniyor…');
  const status=make('select','availability'),hint=make('small','presence-note');
  for(const id of ['online','away','hidden'])status.add(new Option(online[id],id));
  status.setAttribute('aria-label',t('My status','Durumum'));
  hint.setAttribute('role','status');
  $('.identity')?.append(status,hint);
  const box=make('dialog','messenger'),bar=make('div','chat-bar'),pane=make('div','thread'),note=make('div','chat-feedback');
  const title=make('strong',''),state=make('span','presence'),close=make('button','dismiss','×');
  close.setAttribute('aria-label',t('Close','Kapat'));close.onclick=()=>box.close();
  title.id='chat-title';box.setAttribute('aria-labelledby',title.id);
  bar.append(title,state,close);
  const older=make('button','older',t('Show earlier messages','Önceki mesajları göster')),feed=make('div','messages');
  feed.setAttribute('role','log');feed.setAttribute('aria-live','polite');
  note.setAttribute('role','status');pane.append(older,feed);
  const form=make('form','composer'),field=make('textarea','draft'),send=make('button','primary',t('Send','Gönder'));
  field.rows=2;field.maxLength=1000;field.placeholder=t('Message · Shift + Enter for a new line','Mesaj yaz · Yeni satır için Shift + Enter');
  field.setAttribute('aria-label',t('Message','Mesaj'));form.append(field,send);
  box.append(bar,pane,note,form);document.body.append(box);
  const drafts=new Map(),items=new Map();
  const clock=new Intl.DateTimeFormat(tr?'tr-TR':'en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  let loading=false,sending=false,latest=0;
  function leave(){
    if(peer)drafts.set(peer,field.value);
    thread++;peer='';items.clear();feed.replaceChildren();field.value='';title.textContent='';
    note.textContent='';loading=sending=send.disabled=field.disabled=older.disabled=false;
  }
  box.onclose=leave;
  async function call(action,name='',body='',before=0){
    const {data,error}=await db.rpc('legend_chat',{p_action:action,p_peer:name,p_body:body,p_before:before}).abortSignal(AbortSignal.timeout(15000));
    if(error)throw error;
    return data;
  }
  function showState(el,player){
    el.dataset.state=player?.state||'';
    el.textContent=online[player?.state]||'…';
  }
  const games={'deeper-than-us':'Deeper Than Us','palm-coast':'Palm Coast'};
  const covers={'deeper-than-us':'/dtu.jpeg','palm-coast':'/palm-coast.webp'};
  const chosen=new URLSearchParams(location.search).get('game');
  const panel=make('section','party-list'),alert=make('p','party-alert');
  alert.setAttribute('role','status');
  $('#friend-find')?.before(panel,alert);
  const invites=make('dialog','invite-picker'),inviteHeading=make('h2',''),inviteNote=make('p','');
  const actions={invite:t('Invite','Davet et'),accept:t('Accept','Kabul et'),decline:t('Decline','Reddet'),cancel:t('Cancel invite','Daveti geri çek'),leave:t('Leave room','Odadan ayrıl'),ready:t('Ready','Hazırım'),unready:t('Not ready','Hazır değilim')};
  function button(label,fn,primary=false){
    const b=make('button',primary?'primary':'secondary',label);b.type='button';b.onclick=fn;return b;
  }
  let rooms=[],partyBusy=false,partyID=0,roomHash='',partyError=false;
  const inviteStatus=make('p','party-alert');inviteStatus.setAttribute('role','status');
  invites.setAttribute('aria-labelledby','invite-title');inviteHeading.id='invite-title';
  document.body.append(invites);
  const roomText={
    accepted:t('Room open','Oda açık'),pending:t('Waiting for reply','Yanıt bekleniyor'),
    cancelled:t('Invite cancelled','Davet geri çekildi'),declined:t('Invite declined','Davet reddedildi'),ended:t('Room closed','Oda kapandı')
  };
  function roomFor(name){return rooms.find(r=>r.peer===name&&['pending','accepted'].includes(r.state))}
  function drawRooms(){
    for(const btn of document.querySelectorAll('[data-invite]')){
      const room=roomFor(btn.dataset.invite);
      btn.textContent=room?room.state==='accepted'?t('Room','Oda'):t('Invitation','Davet'):t('Invite to game','Oyuna davet et');
    }
    const key=JSON.stringify(rooms);
    if(roomHash===key)return;
    roomHash=key;panel.replaceChildren();
    for(const r of rooms){
      const card=make('article','party-room');card.dataset.room=r.id;
      const cover=make('img','');cover.src=covers[r.game];cover.alt='';
      const content=make('div','party-content'),row=make('div','party-buttons');
      const buttonFor=(a,yes=false)=>button(actions[a],()=>party(a,r.peer,'',r.id),yes);
      const headline=make('b','',games[r.game]+' · @'+r.peer);
      let stateText=roomText[r.state];
      if(r.state==='pending'){
        if(r.mine)row.append(buttonFor('cancel'));
        else{stateText=t('Game invitation','Oyun daveti');row.append(buttonFor('accept',true),buttonFor('decline'))}
        stateText+=' · '+t('Until ','Son saat ')+new Date(r.expires).toLocaleTimeString(tr?'tr-TR':'en-GB',{hour:'2-digit',minute:'2-digit'});
      }
      if(r.state==='accepted'){
        stateText+=' · '+(r.ready&&r.other?t('Both ready','İkiniz de hazırsınız'):
          r.ready?t('Waiting for your friend','Arkadaşın bekleniyor'):r.other?t('Your friend is ready','Arkadaşın hazır'):t('Waiting for players','Oyuncular bekleniyor'));
        row.append(buttonFor(r.ready?'unready':'ready',!r.ready),buttonFor('leave'));
      }
      if(r.state==='accepted'||r.state==='pending')row.append(button(t('Chat','Sohbet'),()=>open(r.peer)));
      content.append(headline,make('small','',stateText));
      if(r.state==='accepted')content.append(make('small','',t('Planning room only. Multiplayer builds are not available yet.','Buluşma odası. Çok oyunculu sürüm henüz yayımlanmadı.')));
      content.append(row);card.append(cover,content);panel.append(card);
    }
  }
  async function party(action='list',name='',game='',room=null){
    if(!me||partyBusy||document.hidden&&action==='list')return;
    const commit=action!=='list',id=++partyID;
    if(commit){partyBusy=true;inviteStatus.textContent='';alert.textContent=''}
    try{
      const {data,error}=await db.rpc('legend_party',{p_action:action,p_peer:name,p_title:game,p_room:room}).abortSignal(AbortSignal.timeout(15000));
      if(id!==partyID)return;
      if(error)throw error;
      if(partyError||commit)alert.textContent='';
      partyError=false;rooms=data;drawRooms();draw();
      if(commit&&invites.open)invites.close();
    }catch(e){
      if(id!==partyID)return;
      const errors={
        invite_limit:t('Wait 30 seconds before inviting again.','Yeni bir davet için en az 30 saniye bekle.'),
        already_invited:t('You already have an active invitation or room.','Bu arkadaşınla açık davetin veya odan var.'),
        friends_only:t('Only friends can join. Refresh your list.','Sadece arkadaşların katılabilir. Listeyi yenile.'),
        expired:t('Invitation expired.','Davetin süresi doldu.'),
        invalid_transition:t('The invitation changed. Refresh your list.','Davet değişti. Listeyi yenile.')
      };
      const msg=errors[e?.message]||t('Invitations unavailable. Check your connection.','Davetlere erişilemedi. Bağlantını kontrol et.');
      if(invites.open&&commit)inviteStatus.textContent=msg;
      else{partyError=true;alert.textContent=msg}
    }finally{if(id===partyID)partyBusy=false}
  }
  function invite(name){
    const current=roomFor(name);
    if(current){panel.querySelector('[data-room="'+current.id+'"]')?.scrollIntoView({block:'center'});return}
    inviteHeading.textContent=t('Invite ','Oyuna davet et · ')+'@'+name;
    inviteNote.textContent=t('Select a game to open a planning room. The invitation expires after 15 minutes. Game builds are not available yet.','Buluşma odası için oyun seç. Davet 15 dakika geçerli. Oyunların çok oyunculu sürümleri henüz yayımlanmadı.');
    inviteStatus.textContent='';invites.replaceChildren(inviteHeading,inviteNote);
    for(const k of Object.keys(games).sort((a,b)=>Number(b===chosen)-Number(a===chosen))){
      const sendInvite=button('',()=>party('invite',name,k));
      sendInvite.className='invite-game';const art=make('img','');art.src=covers[k];art.alt='';
      sendInvite.append(art,make('b','',games[k]),make('span','',actions.invite));invites.append(sendInvite);
    }
    invites.append(inviteStatus,button(t('Close','Kapat'),()=>invites.close()));invites.showModal();
  }
  setInterval(()=>{if(me)party()},$('.identity')?6000:26000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)party()});

  function draw(){
    const total=roster.reduce((n,r)=>n+r.new,requests+rooms.filter(r=>!r.mine&&r.state==='pending').length);
    for(const badge of document.querySelectorAll('[data-inbox]')){
      badge.textContent=total>99?'99+':String(total);badge.hidden=!total;
    }
    if(!status.disabled)status.value=mode;
    for(const row of document.querySelectorAll('[data-player]')){
      const p=roster.find(x=>x.name===row.dataset.player);
      showState(row.querySelector('.presence'),p);
      row.querySelector('.chat-open').textContent=t('Message','Mesaj')+(p?.new?' ('+p.new+')':'');
    }
    if(peer)showState(state,roster.find(p=>p.name===peer));
  }
  async function refresh(action){
    if(!me||(!action&&(document.hidden||status.disabled)))return;
    const id=++refreshID;
    const choice=action||(Date.now()-ping>33000?'touch':'inbox');
    try{
      const result=await call(choice);
      if(id!==refreshID)return;
      if(choice!=='inbox')ping=Date.now();
      roster=result.players;mode=result.mode||'online';hint.textContent='';
      if(peer&&!roster.some(p=>p.name===peer))box.close();
      draw();
    }catch{
      if(id!==refreshID)return;
      hint.textContent=problem;roster=[];draw();
    }finally{
      if(action&&id===refreshID){status.disabled=false;status.value=mode}
    }
  }
  status.onchange=()=>{status.disabled=true;refresh(status.value)};
  function render(rows,method){
    const back=method==='history', prev=pane.scrollHeight;
    const bottom=prev-pane.scrollTop-pane.clientHeight<74;
    if(!items.size||back)older.hidden=rows.length<60;
    if(!items.size)feed.replaceChildren();
    if(!rows.length&&!items.size)feed.append(make('p','start-chat',t('Start a conversation with ','İlk mesajını gönder · ')+'@'+peer));
    const batch=document.createDocumentFragment();
    for(const m of rows){
      const time=clock.format(new Date(m.time))+(m.mine?' · '+(m.read?t('Read','Okundu'):t('Sent','Gönderildi')):'');
      if(items.has(m.id)){
        const stamp=items.get(m.id);
        if(stamp.textContent!==time)stamp.textContent=time;
        continue;
      }
      const bubble=make('div',m.mine?'bubble mine':'bubble');
      const body=make('div','chat-text',m.text);body.dir='auto';
      const stamp=make('time','',time);stamp.dateTime=m.time;items.set(m.id,stamp);
      bubble.dataset.seq=m.id;bubble.append(body,stamp);batch.append(bubble);
    }
    if(back){feed.prepend(batch);pane.scrollTop+=pane.scrollHeight-prev}
    else{feed.append(batch);if(bottom||method==='send'||!prev)pane.scrollTop=pane.scrollHeight}
  }
  async function fetchThread(method){
    if(!peer||!box.open||sending||(loading&&method!=='send'))return;
    const target=peer,key=thread,body=field.value.trim();
    if(method==='send'){
      if(!body){field.focus();return}
      sending=field.disabled=send.disabled=true;
    }else loading=true;
    older.disabled=true;
    const order=++latest;
    const start=method==='history'?feed.firstElementChild?.dataset.seq:0;
    try{
      const rows=await call(method,target,method==='send'?body:'',start);
      if(key!==thread||!box.open)return;
      if(order!==latest&&method!=='history')return;
      if(method==='send'){field.value='';drafts.delete(target)}
      render(rows,method);
      if(method==='send'||note.textContent===problem)note.textContent='';
      const p=roster.find(r=>r.name===target);
      if(p&&['read','send'].includes(method)){p.new=0;draw()}
    }catch(e){
      if(key!==thread)return;
      if(e?.message==='friends_only'){box.close();refresh();return}
      note.textContent=e?.message==='wait_a_second'?t('Wait a moment, then send again.','Biraz bekleyip tekrar gönder.'):
        method==='send'?t('Sending failed. Check the chat before retrying.','Gönderim doğrulanamadı. Tekrar denemeden önce sohbeti kontrol et.'):problem;
    }finally{
      if(key===thread){
        if(method==='send'){sending=field.disabled=send.disabled=false;field.focus()}else loading=false;
        older.disabled=loading||sending;
      }
    }
  }
  function open(name){
    if(!me||box.open)return;
    leave();peer=name;title.textContent='@'+name;draw();older.hidden=true;
    field.value=drafts.get(name)||'';box.showModal();field.focus();fetchThread('read');
  }
  older.onclick=()=>fetchThread('history');
  form.onsubmit=e=>{e.preventDefault();fetchThread('send')};
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();fetchThread('send')}};
  function tick(){
    if(peer&&!document.hidden)fetchThread(document.hasFocus()&&pane.scrollHeight-pane.scrollTop-pane.clientHeight<74?'read':'thread');
  }
  setInterval(tick,2500);
  setInterval(()=>{if(me)refresh()},$('.identity')?9000:20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();tick()}});
  window.addEventListener('focus',tick);
  window.lnChat={
    reset(){
      partyID++;partyBusy=false;rooms=[];roomHash='';panel.replaceChildren();alert.textContent='';if(invites.open)invites.close();
      refreshID++;me='';ping=requests=0;mode='online';roster=[];status.disabled=false;hint.textContent='';
      if(box.open)box.close();leave();drafts.clear();draw();
    },
    decorate(row,buttons,name){
      row.dataset.player=name;row.append(make('span','presence','…'));
      const btn=make('button','primary chat-open',t('Message','Mesaj'));
      btn.type='button';btn.onclick=()=>open(name);
      const inv=button(t('Invite to game','Oyuna davet et'),()=>invite(name));inv.dataset.invite=name;
      buttons.append(btn,inv);
    },
    bind(handle,count){
      if(!handle)return;
      me=handle;requests=count;draw();drawRooms();refresh();party();
    }
  };
})();
