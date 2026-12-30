'use strict';

(() => {
  const db=window.legendCommunityClient;
  if(!db)return;

  const region=document.querySelector('[data-discussion]');
  const ownerBadge=document.querySelector('[data-owner-badge]');
  if(!region&&!ownerBadge)return;
  const t=(english,turkish)=>document.documentElement.lang==='tr'?turkish:english;
  const localizeNumber=new Intl.NumberFormat(document.documentElement.lang);
  const localizeDate=new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'medium'});
  let user=null, generation=0, initialized=false;

  function create(tag,className='',text=''){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  }

  function action(text,handler,className='comment-action'){
    const button=create('button',className,text);
    button.type='button';
    button.addEventListener('click',handler);
    return button;
  }

  const game=region?.dataset.discussion;
  const list=region?.querySelector('[data-discussion-items]');
  const form=region?.querySelector('[data-discussion-form]');
  const gate=region?.querySelector('[data-discussion-login]');
  const formStatus=region?.querySelector('[data-discussion-status]');
  const loadError=t('Comments could not be loaded. Try again.','Yorumlar yüklenemedi. Tekrar dene.');
  const unavailable=t('This comment is no longer available.','Bu yorum artık erişilebilir değil.');
  const failure=t('Could not save this action. Try again.','İşlem kaydedilemedi. Tekrar dene.');
  const signIn=t('Sign in to like or reply.','Beğenmek veya yanıtlamak için oturum aç.');

  async function request(name,args){
    const {data,error}=await db.rpc(name,args);
    if(error)throw error;
    return data;
  }

  function errorMessage(error){
    switch(error?.message){
      case 'verification_required':
      case 'Verified account required':
        return t('Verify your email before posting or liking.','Yorum yapmak veya beğenmek için e-postanı doğrula.');
      case 'reply_limit':
        return t('Wait before posting another reply.','Yeni bir yanıt göndermeden önce biraz bekle.');
      case 'comment_wait':
        return t('Wait before editing your comment.','Yorumunu güncellemeden önce biraz bekle.');
      case 'Comment limit reached':
        return t('You’ve reached the hourly comment limit.','Saatlik yorum sınırına ulaştın.');
      case 'comment_unavailable':
        return unavailable;
      default:
        return failure;
    }
  }

  function thread(target,topic=null){
    const items=create('div','comment-items');
    const feedback=create('p','comment-feedback');
    feedback.setAttribute('role','status');
    const more=action(t('Load more','Daha fazla yükle'),()=>load(), 'secondary');
    more.hidden=true;
    target.replaceChildren(items,feedback,more);
    let cursor=null, loading=false, version=0;
    const visible=new Set();

    async function load(reset=false){
      if(reset){
        version++;
        cursor=null;
        loading=false;
        items.replaceChildren();
        visible.clear();
      }
      if(loading)return;
      loading=true;
      more.disabled=true;
      feedback.textContent=t('Loading…','Yükleniyor…');
      const current=version, authGeneration=generation;
      try{
        const rows=await request('legend_discussion',{
          p_game:game,p_topic:topic,p_before_time:cursor?.posted||null,p_before_id:cursor?.id||null
        });
        if(current!==version||authGeneration!==generation)return;
        for(const row of rows){
          if(visible.has(row.id))continue;
          visible.add(row.id);
          items.append(comment(row,Boolean(topic)));
        }
        if(rows.length)cursor=rows.at(-1);
        feedback.textContent=visible.size?'':topic?t('No replies yet.','Henüz yanıt yok.'):t('No comments yet.','Henüz yorum yok.');
        more.hidden=rows.length<25;
        more.textContent=t('Load more','Daha fazla yükle');
      }catch{
        if(current!==version||authGeneration!==generation)return;
        feedback.textContent=loadError;
        more.hidden=false;
        more.textContent=t('Retry','Tekrar dene');
      }finally{
        if(current===version&&authGeneration===generation){
          loading=false;
          more.disabled=false;
        }
      }
    }
    return {refresh:()=>load(true)};
  }

  function comment(row,isReply){
    const article=create('article',isReply?'comment-card is-reply':'comment-card');
    const header=create('div','comment-header');
    header.append(create('strong','comment-author',row.author));
    if(row.owner)header.append(create('span','owner-badge','Owner'));
    const timestamp=new Date(row.posted);
    if(!Number.isNaN(timestamp.valueOf())){
      const time=create('time','',localizeDate.format(timestamp));
      time.dateTime=row.posted;header.append(time);
    }
    if(row.stars>=1&&row.stars<=5){
      const rating=create('span','comment-stars','★'.repeat(row.stars)+'☆'.repeat(5-row.stars));
      rating.setAttribute('aria-label',row.stars+' / 5');
      header.append(rating);
    }
    const body=create('p','comment-text',row.body);
    const controls=create('div','comment-actions');
    const feedback=create('p','comment-feedback');
    feedback.setAttribute('role','status');

    const like=action('',async ()=>{
      if(!user){feedback.textContent=signIn;return}
      like.disabled=true;
      feedback.textContent='';
      try{
        const result=await request('legend_discussion_write',{
          p_action:'like',p_topic:row.topic,p_item:row.id,p_enabled:!row.liked
        });
        row.liked=result.liked;row.likes=result.likes;paintLike();
      }catch(error){
        feedback.textContent=errorMessage(error);
      }finally{
        like.disabled=false;
      }
    });

    function paintLike(){
      const label=row.liked?t('Liked','Beğenildi'):t('Like','Beğen');
      like.textContent='♥ '+label+' · '+localizeNumber.format(row.likes);
      like.setAttribute('aria-pressed',String(row.liked));
    }
    paintLike();
    controls.append(like);
    article.append(header,body,controls,feedback);
    if(isReply)return article;

    const replies=create('div','comment-replies');
    replies.hidden=true;
    replies.id='replies-'+row.id;
    const replyList=thread(replies,row.id);

    const replyForm=create('form','comment-reply-form');
    replyForm.hidden=true;
    replyForm.id='reply-'+row.id;
    const label=create('label','sr',t('Write a reply','Yanıt yaz'));
    const input=create('textarea');
    input.id='text-'+row.id;input.required=true;input.maxLength=1000;input.rows=3;
    input.placeholder=t('Write a reply…','Yanıt yaz…');
    label.htmlFor=input.id;
    const send=create('button','primary',t('Post reply','Yanıtı gönder'));
    send.type='submit';
    const reply=action(t('Reply','Yanıtla'),()=>{
      if(!user){feedback.textContent=signIn;return}
      replyForm.hidden=!replyForm.hidden;
      reply.setAttribute('aria-expanded',String(!replyForm.hidden));
      if(!replyForm.hidden)input.focus();
    });
    reply.setAttribute('aria-controls',replyForm.id);reply.setAttribute('aria-expanded','false');
    const show=action('',()=>{
      replies.hidden=!replies.hidden;
      show.setAttribute('aria-expanded',String(!replies.hidden));
      if(!replies.hidden)replyList.refresh();
    });
    show.setAttribute('aria-controls',replies.id);show.setAttribute('aria-expanded','false');
    function paintReplies(){
      show.textContent=t('Replies','Yanıtlar')+' ('+localizeNumber.format(row.replies)+')';
      show.hidden=!row.replies;
    }
    paintReplies();
    const cancel=action(t('Cancel','Vazgeç'),()=>{
      replyForm.hidden=true;reply.setAttribute('aria-expanded','false');reply.focus();
    },'secondary');
    const formActions=create('div','comment-actions');
    formActions.append(send,cancel);
    replyForm.append(label,input,formActions);
    controls.append(reply,show);
    article.append(replyForm,replies);

    replyForm.addEventListener('submit',async event=>{
      event.preventDefault();
      const message=input.value.trim();
      if(!message||send.disabled||!user)return;
      send.disabled=true;feedback.textContent='';
      try{
        await request('legend_discussion_write',{p_action:'reply',p_topic:row.topic,p_body:message});
        replyForm.reset();replyForm.hidden=true;reply.setAttribute('aria-expanded','false');
        replies.hidden=false;show.setAttribute('aria-expanded','true');
        row.replies++;paintReplies();
        feedback.textContent=t('Reply posted.','Yanıt yayımlandı.');
        show.focus();await replyList.refresh();
      }catch(error){
        feedback.textContent=errorMessage(error);
      }finally{
        send.disabled=false;
      }
    });
    return article;
  }

  const mainThread=region?thread(list):null;
  form?.addEventListener('submit',async event=>{
    event.preventDefault();
    const send=form.querySelector('button[type="submit"]');
    const message=form.querySelector('textarea').value.trim();
    if(!user||!message||send.disabled)return;
    const deeper=game==='deeper-than-us';
    const stars=Number(form.querySelector('select')?.value);
    if(deeper&&(!Number.isInteger(stars)||stars<1||stars>5))return;
    send.disabled=true;formStatus.textContent='';
    try{
      if(deeper){
        await request('legend_dtu_account',{p_action:'comment',p_stars:stars,p_body:message});
        formStatus.textContent=t('Comment posted.','Yorum yayımlandı.');
      }else{
        await request('legend_post_comment',{game_slug:game,comment_body:message});
        formStatus.textContent=t('Your comment is awaiting approval.','Yorumun onay bekliyor.');
      }
      form.reset();await mainThread.refresh();
    }catch(error){
      formStatus.textContent=errorMessage(error);
    }finally{
      send.disabled=false;
    }
  });

  db.auth.onAuthStateChange((_,session)=>{
    const id=session?.user.id||null;
    if(initialized&&user===id)return;
    initialized=true;
    user=id;
    const current=++generation;
    if(form){form.hidden=!id;gate.hidden=!!id}
    if(ownerBadge)ownerBadge.hidden=true;
    setTimeout(async ()=>{
      if(current!==generation)return;
      if(mainThread)mainThread.refresh();
      if(ownerBadge&&id){
        try{
          const verified=await request('legend_my_owner_badge');
          if(current===generation)ownerBadge.hidden=verified!==true;
        }catch{}
      }
    },0);
  });
  window.addEventListener('pageshow',event=>{if(event.persisted&&mainThread)mainThread.refresh()});
})();
