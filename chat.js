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
    const {data,error}=await db.rpc('legend_chat',{p_action:action,p_peer:name,p_body:body,p_before:before});
    if(error)throw error;
    return data;
  }
  function showState(el,player){
    el.dataset.state=player?.state||'';
    el.textContent=online[player?.state]||'…';
  }
  function draw(){
    const total=roster.reduce((n,r)=>n+r.new,requests);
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
    if(!me||document.hidden||(!action&&status.disabled))return;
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
    if(peer&&!document.hidden&&document.hasFocus())fetchThread(pane.scrollHeight-pane.scrollTop-pane.clientHeight<74?'read':'thread');
  }
  setInterval(tick,3500);
  setInterval(()=>{if(me)refresh()},$('.identity')?12000:20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();tick()}});
  window.addEventListener('focus',tick);
  window.lnChat={
    reset(){
      refreshID++;me='';ping=requests=0;mode='online';roster=[];status.disabled=false;hint.textContent='';
      if(box.open)box.close();leave();drafts.clear();draw();
    },
    decorate(row,buttons,name){
      row.dataset.player=name;row.append(make('span','presence','…'));
      const btn=make('button','primary chat-open',t('Message','Mesaj'));
      btn.type='button';btn.onclick=()=>open(name);buttons.append(btn);
    },
    bind(handle,count){
      if(!handle)return;
      me=handle;requests=count;draw();refresh();
    }
  };
})();
