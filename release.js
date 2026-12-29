'use strict';
(() => {
  const db=window.legendCommunityClient;
  if(!db)return;
  const $=selector=>document.querySelector(selector);
  const t=(en,tr)=>document.documentElement.lang==='tr'?tr:en;
  const bridge=window.chrome?.webview;
  const comments=$('[data-release-comments]');
  const account=$('[data-library-account]');
  const deeperCounts=document.querySelectorAll('[data-dtu-total]');
  const palmCounts=document.querySelectorAll('[data-palm-total]');
  function showCount(elements,total){
    const count=total==null?NaN:Number(total);
    const label=Number.isSafeInteger(count)&&count>=0?count.toLocaleString(document.documentElement.lang):'—';
    for(const element of elements)element.textContent=label;
  }
  async function updatePalmCount(){
    if(!palmCounts.length)return;
    try{
      const {data,error}=await db.rpc('legend_download_total');
      showCount(palmCounts,error?null:data);
    }catch{
      showCount(palmCounts,null);
    }
  }
  const form=$('[data-rating-form]');
  let signed=null,ready=false,view=null,busy=false,current=null,committing=false,saveTime=false,lastSaved=0,lastSession='';
  const gameTitle='Deeper Than Us';
  const playerStats=p=>{
    const seconds=Number(p?.seconds||0),hours=Math.floor(seconds/3600),mins=Math.floor(seconds/60)%60;
    return (p?.downloaded?t('Downloaded','İndirildi'):t('Not downloaded','İndirilmedi'))+' · '+hours+' h '+mins+' min';
  };
  async function myActivity(){
    if(!account||!signed)return;
    const id=signed.user.id;
    const {data,error}=await db.rpc('legend_dtu_account');
    if(signed?.user.id!==id)return;
    account.textContent=error?t('Activity unavailable.','Oyun geçmişi yüklenemedi.'):gameTitle+' · '+playerStats(data);
  }
  function mergeOldComments(){
    const old=$('#v-deeper-than-us .community-panel');
    const list=old?.querySelector('[data-comments]');
    if(!list)return;
    const legacy=document.createElement('div');
    comments.append(legacy);
    const sync=()=>{
      legacy.replaceChildren(...[...list.querySelectorAll('article')].map(article=>article.cloneNode(true)));
    };
    old.hidden=true;sync();
    new MutationObserver(sync).observe(list,{childList:true,subtree:true});
  }
  async function updateSummary(){
    if(!deeperCounts.length&&!comments)return;
    let data,error;
    try{
      ({data,error}=await db.rpc('legend_dtu_summary'));
    }catch(networkError){
      error=networkError;
    }
    showCount(deeperCounts,error?null:data?.downloads);
    if(error||!data){
      if(comments)$('[data-rate-status]').textContent=t('Comments unavailable.','Yorumlar yüklenemedi.');
      return;
    }
    if(comments){
      const list=$('[data-rated-comments]');
      const cards=data.comments.map(comment=>{
        const card=document.createElement('article');
        const author=document.createElement('strong'),stars=document.createElement('span'),body=document.createElement('p');
        author.textContent=comment.author;
        stars.className='stars';stars.textContent='★'.repeat(comment.stars)+'☆'.repeat(5-comment.stars);
        stars.setAttribute('aria-label',comment.stars+' / 5');
        body.textContent=comment.body;card.append(author,stars,body);return card;
      });
      if(!cards.length){
        const empty=document.createElement('p');empty.textContent=t('No new comments yet.','Henüz yeni yorum yok.');cards.push(empty);
      }
      list.replaceChildren(...cards);
    }
  }
  if(comments)mergeOldComments();
  updateSummary();
  updatePalmCount();
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    updateSummary();
    updatePalmCount();
  });
  if(form)form.addEventListener('submit',async event=>{
    event.preventDefault();if(!signed||busy)return;
    const body=$('#dtu-comment').value.trim(), stars=Number($('#rating').value);
    if(!body||stars<1||stars>5)return;
    busy=true;form.querySelector('button').disabled=true;
    const note=$('[data-rate-status]');
    try{
      const {error}=await db.rpc('legend_dtu_account',{p_action:'comment',p_stars:stars,p_body:body});
      if(error)throw error;
      form.reset();note.textContent=t('Comment posted.','Yorum yayınlandı.');await updateSummary();
    }catch(error){
      note.textContent=error?.message==='comment_wait'?t('Wait before updating your comment.','Yorumunu güncellemeden önce biraz bekle.'):t('Comment could not be posted.','Yorum yayınlanamadı.');
    }finally{busy=false;form.querySelector('button').disabled=false}
  });
  const send=(action,token)=>bridge.postMessage({action,user:signed?.user.id,token,tr:document.documentElement.lang==='tr'});
  function render(){
    if(form){form.hidden=!signed;$('[data-rate-gate]').hidden=!!signed}
    if(!view)return;
    const progress=view.querySelector('progress'),status=view.querySelector('[data-platform-status]');
    const button=view.querySelector('button'), login=view.querySelector('a');
    login.hidden=!!signed||!ready;button.hidden=!signed||!ready;
    progress.hidden=!current?.working;progress.value=current?.phase==='install'?100:current?.progress||0;
    button.disabled=!current||!!current.working||!!current.playing;
    button.textContent=current?.installed?t('Play','Oyna'):t('Download and install','İndir ve kur');
    let label=t('About 454 MiB · Windows x64','Yaklaşık 454 MiB · Windows x64');
    if(!ready)label=t('Checking sign-in…','Oturum kontrol ediliyor…');
    if(current?.phase==='download')label=t('Downloading','İndiriliyor')+' · '+current.progress+'%';
    if(current?.phase==='install')label=t('Verifying and installing…','Doğrulanıyor ve kuruluyor…');
    if(current?.phase==='playing')label=t('Playing','Oynanıyor');
    if(current?.installed&&!current?.playing)label=t('Installed','Kurulu');
    status.textContent=current?.error||label;
  }
  if(bridge){
    const library=document.body.dataset.page==='games';
    const target=library?$('main'):$('#v-deeper-than-us aside');
    const original=[...document.querySelectorAll('[data-dtu-download]')];
    if(target){
      view=document.createElement('section');view.className='library-download';
      const title=document.createElement('h2');title.textContent=gameTitle;
      const status=document.createElement('p');status.dataset.platformStatus='';status.setAttribute('aria-live','polite');
      const progress=document.createElement('progress');progress.max=100;progress.hidden=true;progress.setAttribute('aria-label',t('Game download progress','Oyun indirme ilerlemesi'));
      const btn=document.createElement('button');btn.type='button';btn.className='primary';btn.hidden=true;
      const log=document.createElement('a');log.className='primary';log.href='/account.html?lang='+document.documentElement.lang+'&next=games';log.hidden=true;log.textContent=t('Sign in to install','Kurmak için oturum aç');
      btn.onclick=async()=>{
        if(!signed||!current)return;
        if(current.installed){send('play');return}
        btn.disabled=true;
        const {data,error}=await db.auth.getSession();
        if(error||!data.session){render();return;}
        send('download',data.session.access_token);render();
      };
      view.append(title,status,progress,btn,log);
      if(library){const heading=target.querySelector('.heading');if(heading)heading.after(view);else target.prepend(view)}
      else target.prepend(view);
    }
    for(const link of original){
      link.href=document.documentElement.lang==='tr'?'/games-tr.html#deeper-than-us':'/games.html#deeper-than-us';
      if(target&&!library)link.hidden=true;
    }
    if(view)view.id='deeper-than-us';
    bridge.addEventListener('message',async event=>{
      const data=event.data;
      if(!signed||data?.type!=='library'||data.user!==signed.user.id.replaceAll('-',''))return;
      current=data;render();
      if(data.pending&&!committing){
        committing=true;
        try{
          const result=await db.rpc('legend_dtu_account',{p_action:'complete'});
          if(result.error)return;
          send('complete');await updateSummary();await myActivity();
        }finally{committing=false;}
      }
      if(data.session&&data.seconds&&!saveTime&&(data.session!==lastSession||data.seconds-lastSaved>=30||!data.playing&&data.seconds!==lastSaved)){
        saveTime=true;
        try{
          const {error}=await db.rpc('legend_dtu_account',{p_action:'time',p_session:data.session,p_seconds:data.seconds});
          if(!error){lastSession=data.session;lastSaved=data.seconds;await myActivity();}
        }finally{saveTime=false;}
      }
    });
    window.addEventListener('focus',()=>{if(ready)send('status')});
    setInterval(()=>{if(ready&&signed&&(current?.pending||current?.playing||current?.session))send('status')},15000);
  }
  db.auth.onAuthStateChange((_,session)=>{
    if(signed?.user.id!==session?.user.id){current=null;lastSaved=0;lastSession='';if(account)account.textContent='';}
    signed=session;ready=true;render();
    setTimeout(()=>{if(bridge)send('status');myActivity()},0);
  });
})();
