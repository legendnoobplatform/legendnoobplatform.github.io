'use strict';
(() => {
  const el = selector => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const embedded=params.get('panel')==='1'&&window.frameElement?.id==='ln-profile-frame';
  if(embedded){
    document.body.classList.add('profile-embedded');
    const panel=window.frameElement.closest('dialog');
    const main=el('main');
    if(panel&&window.ResizeObserver){
      const fit=new ResizeObserver(()=>{
        if(panel.open)panel.style.height=Math.max(230,Math.ceil(main.getBoundingClientRect().height)+6)+'px';
      });
      fit.observe(main);
    }
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!e.defaultPrevented&&panel?.open){
        e.preventDefault();
        panel.querySelector('.profile-close')?.click();
      }
    });
  }
  const version=document.body.dataset.storeRev;
  const currentPath=path=>version?path+'?v='+version:path;
  const fragment = new URLSearchParams(location.hash.slice(1));
  const returned = params.has('code') || params.has('error') || fragment.has('error');
  let language=params.get('lang');
  try {
    language=language||localStorage.getItem('legend.language');
    localStorage.setItem('legend.language',language==='tr'?'tr':'en');
  } catch {}
  const tr=language==='tr', t=(en,turkish)=>tr?turkish:en;
  document.documentElement.lang=t('en','tr');
  document.title=t('Account','Hesabım')+' | LegendNoob Studios';
  if(tr) for(const node of document.querySelectorAll('[data-tr]')) node.textContent=node.dataset.tr;
  for(const link of document.querySelectorAll('[data-path]')){
    const k=link.dataset.path;
    link.href=currentPath(k==='home'?t('/','/tr.html'):'/'+k+t('','-tr')+'.html');
    if(embedded)link.target='_top';
  }
  const allowed=new Set(['friends','downloads','games','palm-coast','deeper-than-us','library','password-settings']);
  let next=location.hash==='#password-settings'?'password-settings':params.get('next');
  if(returned && !next){try{next=sessionStorage.getItem('ln.destination')}catch{}}
  if(!allowed.has(next)) next=null;
  try{sessionStorage.removeItem('ln.destination')}catch{}
  const languageLink=el('#lang');
  languageLink.href='/account.html?lang='+t('tr','en')+(next?'&next='+next:'')+location.hash;
  languageLink.textContent=t('TR','EN');
  const note=el('#note'),access=el('[data-access]'),fields=el('fieldset');
  const signedIn=el('[data-signed-in]'),recovery=el('[data-recovery]'),reset=el('[data-reset]');
  const submit=el('#submit'),mode=el('#mode'),pass=el('#password'),signout=el('[data-signout]');
  const google=el('[data-google]'),auth=window.legendCommunityClient?.auth;
  const callback='https://legendnoobplatform.github.io/account.html';
  const verify=el('#verify'),otp=el('#otp'),request=el('#request-code'),resend=el('#resend');
  const pwForm=el('#set-password'),pwResult=el('#password-result');
  let pending=null,lockedUntil=0,requestUntil=0,verifyingRecovery=false;
  const pendingKey='legend.pending-code.1';
  const forget=()=>{try{sessionStorage.removeItem(pendingKey)}catch{}};
  function remember(){
    if(!pending)return;
    try{sessionStorage.setItem(pendingKey,JSON.stringify({...pending,lockedUntil,next}))}catch{}
  }
  function restore(){
    try{
      const data=JSON.parse(sessionStorage.getItem(pendingKey));
      if(!data)return;
      if(!['email','signup','recovery'].includes(data.type)||typeof data.email!=='string'||data.email.length>320||
        !Number.isFinite(data.started)||data.started>Date.now()||Date.now()-data.started>900000||
        !Number.isFinite(data.lockedUntil)||data.lockedUntil>Date.now()+120000||data.next!==next){forget();return}
      pending={type:data.type,email:data.email,started:data.started};
      el('#destination').textContent=data.email;
      requestUntil=lockedUntil=data.lockedUntil;
      message(t('Enter the most recent code.','En son gelen kodu gir.'));
    }catch{forget()}
  }
  let signed=false,recovering=false,busy=false,signup=false,initialized=false;
  const message=(text='',error=false)=>{note.textContent=text;note.toggleAttribute('data-error',error)};
  const problem=t('Unable to connect. Please try again.','Bağlantı kurulamadı. Yeniden dene.');
  el('#retry').onclick=()=>location.replace('/account.html?lang='+document.documentElement.lang);
  const fail=()=>{message(problem,true);el('#retry').hidden=false};
  if(!auth){fail();return}
  const wait=setTimeout(()=>{if(!initialized)fail()},14000);
  function render(){
    fields.disabled=!initialized||busy||signed;
    access.hidden=!initialized||signed||Boolean(pending);
    verify.hidden=!initialized||signed||!pending;
    verify.querySelectorAll('button,input').forEach(b=>b.disabled=busy);
    pwForm.querySelectorAll('button,input').forEach(b=>b.disabled=busy||!signed);
    request.hidden=el('#code-help').hidden=signup;
    if(google){
      google.hidden=signup&&!pending;
      if(pending)verify.append(google);
      else if(google.parentElement!==fields)fields.prepend(google);
    }
    if(el('.split'))el('.split').hidden=signup;
    clock();
    signedIn.hidden=!signed||recovering;
    recovery.hidden=!signed||!recovering;
    signout.disabled=busy;
    recovery.querySelector('button').disabled=busy;
    el('h1').textContent=signed?t('Your account','Hesabım'):pending?t('Verify your email','E-postanı doğrula'):signup?t('Create account','Hesap oluştur'):t('Sign in','Oturum aç');
    submit.textContent=signup?t('Create account','Hesap oluştur'):t('Sign in','Oturum aç');
    mode.textContent=signup?t('Back to sign in','Oturum aç'):t('Create account','Hesap oluştur');
    reset.hidden=signup;
    el('#hint').hidden=!signup;
    pass.minLength=signup?12:1;
    pass.autocomplete=signup?'new-password':'current-password';
  }
  function handleError(err){
    const messages={
      invalid_credentials:t('Incorrect email or password.','E-posta veya şifre yanlış.'),
      email_not_confirmed:t('Confirm the account with the latest email code.','Hesabını son gelen e-posta koduyla doğrula.'),
      otp_disabled:t('Use your registered email or create an account first.','Kayıtlı e-posta adresini kullan. Yeniysen önce Hesap oluştur’u seç.'),
      signup_disabled:t('Registration is unavailable. Try your existing account.','Kayıt şu an kapalı. Mevcut hesabınla giriş yap.'),
      otp_expired:t('Code expired or incorrect. Use the latest code.','Kod hatalı veya süresi doldu. Son gönderilen kodu kullan.'),
      validation_failed:t('Check the address and enter all eight digits.','Adresi kontrol et ve kodun sekiz hanesini de gir.'),
      reauthentication_needed:t('Sign out, sign in again and retry.','Oturumu kapatıp yeniden giriş yaptıktan sonra tekrar dene.'),
      over_request_rate_limit:t('Too many requests. Please wait and retry.','Çok fazla istek. Biraz bekle ve yeniden dene.'),
      email_address_not_authorized:t('The mail provider rejected this address. Try another sign-in method.','Gönderici bu adrese e-posta gönderemedi. Diğer giriş seçeneklerini kullan.'),
      weak_password:t('Choose a stronger password with at least 12 characters.','En az 12 karakterli daha güçlü bir şifre seç.'),
      user_already_exists:t('Try signing in or resetting your password.','Oturum açmayı veya şifreni yenilemeyi dene.'),
      over_email_send_rate_limit:t('Wait a few minutes before requesting another email.','Yeni bir e-posta istemeden önce birkaç dakika bekle.'),
      email_address_invalid:t('Enter a valid email address.','Geçerli bir e-posta adresi yaz.'),
      same_password:t('Choose a different password.','Farklı bir şifre seç.')
    };
    if(err?.code==='unexpected_failure'&&/mail/i.test(err?.message||''))return message(t('Email service failed. Use your password or sign in with Google on the website.','E-posta servisi isteği tamamlayamadı. Şifreni kullan veya siteden Google ile giriş yap.'),true);
    if(err?.status>=500)return message(t('The service failed to respond. Your action was not confirmed. Retry later.','Servisten onay alınamadı. Biraz sonra tekrar dene.'),true);
    if(err?.status===422&&!messages[err?.code])return message(t('Check your email address. Use an existing account for code sign-in or create an account.','E-posta adresini kontrol et. Giriş kodu için kayıtlı adresini kullan veya hesap oluştur.'),true);
    message(messages[err?.code] || (err?.status===429?t('Too many attempts. Please try again later.','Çok fazla deneme yapıldı. Biraz sonra tekrar dene.'):problem),true);
  }
  auth.onAuthStateChange((event,session)=>{
    const first=!initialized;
    clearTimeout(wait);
    el('#retry').hidden=true;
    initialized=true;
    signed=Boolean(session?.user);
    if(embedded&&!signed&&event==='INITIAL_SESSION'){
      window.parent.location.replace('/account.html?lang='+document.documentElement.lang+'&v='+version);
      return;
    }
    if(event==='PASSWORD_RECOVERY'||(signed&&verifyingRecovery)) recovering=true;
    el('#account-email').textContent=session?.user?.email||'';
    if(signed&&!recovering&&(first||event==='SIGNED_IN')&&next==='password-settings'){
      el('#password-settings').open=true;next=null;
    }
    if(signed){forget();pending=null;requestUntil=lockedUntil=0;verify.reset();access.reset();signup=false}
    if(event==='SIGNED_OUT'){
      forget();pending=null;verify.reset();pwForm.reset();recovery.querySelector('form').reset();
      el('#password-settings').open=false;pwResult.textContent='';lockedUntil=0;
    }
    if(!signed){recovering=false;if(event==='SIGNED_OUT'){signup=false;access.reset()}}
    if(first||event==='SIGNED_OUT'||event==='SIGNED_IN'){
      if(!signed&&returned&&first) message(t('Sign-in link expired or cancelled. Try again in the same browser.','Giriş iptal edildi veya bağlantı geçersiz. Aynı tarayıcıda yeniden dene.'),true);
      else message();
    }
    if(!signed&&first&&!returned&&!embedded)restore();
    if(signed && !recovering && next && (event==='INITIAL_SESSION'||event==='SIGNED_IN')){
      const target=next;next=null;
      setTimeout(()=>{if(signed&&!recovering)location.replace(currentPath('/'+target+t('','-tr')+'.html'))},200);
    }
    if(first && returned) history.replaceState(null,'','/account.html?lang='+document.documentElement.lang);
    render();
  });
  async function run(action){
    if(busy||!initialized)return;
    busy=true;render();message(t('Please wait…','Biraz bekle…'));
    try{await action()}catch(e){handleError(e)}
    finally{busy=false;render();if(pending&&!signed)otp.focus()}
  }

  function clock(){
    const waiting=Math.max(0,Math.ceil((requestUntil-Date.now())/1000));
    request.disabled=busy||waiting>0;
    request.textContent=t('Send email code','E-posta kodu gönder')+(waiting?' ('+waiting+' s)':'');
    if(!pending)return;
    const seconds=Math.max(0,Math.ceil((lockedUntil-Date.now())/1000));
    resend.disabled=busy||seconds>0;
    resend.textContent=t('Resend code','Tekrar gönder')+(seconds?' ('+seconds+' s)':'');
  }
  setInterval(clock,1000);
  function ask(email,type,submitted=true){
    pending={email,type,started:Date.now()};
    el('#destination').textContent=email;
    lockedUntil=submitted?Date.now()+60000:requestUntil;
    requestUntil=lockedUntil;remember();
    verify.reset();pass.value='';
    message(submitted?t('Request accepted. Check your email for the code.','İstek kabul edildi. Kod için e-postanı kontrol et.'):t('Enter the latest code or request a new one.','Son doğrulama kodunu gir veya yeni bir kod iste.'));
  }
  async function issue(email,type){
    if(!pending && requestUntil>Date.now()){ask(email,type,false);return}
    const {error}=type==='recovery'?await auth.resetPasswordForEmail(email,{redirectTo:callback})
      :type==='signup'?await auth.resend({type:'signup',email,options:{emailRedirectTo:callback}})
      :await auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:callback}});
    if(error){
      if(error.status===429){
        const after=Number(error.message?.match(/(?:after|in)\s+(\d+)\s*second/i)?.[1])||60;
        requestUntil=Date.now()+Math.min(120,Math.max(1,after))*1000;
        if(!pending)ask(email,type,false);
        lockedUntil=requestUntil;remember();
        message(t('Please wait before requesting another code. If you have a recent code, enter it now.','Yeni istek için süre dolana kadar bekle. Elinde son gelen kod varsa şimdi girebilirsin.'),true);
        return;
      }
      throw error;
    }
    requestUntil=Date.now()+60000;
    ask(email,type);
  }
  function start(type){
    const field=el('#email');
    if(!field.reportValidity())return;
    run(()=>issue(field.value.trim(),type));
  }
  request.onclick=()=>{if(Date.now()>=requestUntil)start('email')};
  reset.onclick=()=>start('recovery');
  resend.onclick=()=>{if(pending&&Date.now()>=lockedUntil)run(()=>issue(pending.email,pending.type))};
  el('#change').onclick=()=>{if(busy)return;el('#email').value=pending.email;forget();pending=null;verify.reset();render();message();el('#email').focus()};
  el('#email').addEventListener('input',()=>{requestUntil=0;clock()});
  el('#have-code').onclick=()=>{
    const email=el('#email');
    if(!email.reportValidity()||busy)return;
    ask(email.value.trim(),'email',false);render();otp.focus();
  };
  el('#have-recovery').onclick=()=>{
    const email=el('#email');
    if(!email.reportValidity()||busy)return;
    ask(email.value.trim(),'recovery',false);render();otp.focus();
  };
  verify.onsubmit=e=>{
    e.preventDefault();
    if(busy||signed||!pending)return;
    const token=otp.value.replace(/[\s-]/g,'');
    if(!/^\d{8}$/.test(token)){message(t('Enter the 8-digit code.','8 haneli kodu gir.'),true);otp.focus();return}
    const {email,type}=pending;
    run(async()=>{
      verifyingRecovery=type==='recovery';
      try{
        const {data,error}=await auth.verifyOtp({email,type:type==='signup'?'email':type,token});
        if(error)throw error;
        if(!data?.session)throw Error();
        pending=null;verify.reset();message();
      }finally{verifyingRecovery=false}
    });
  };
  mode.onclick=()=>{signup=!signup;message();pass.value='';render();el('#email').focus()};
  access.addEventListener('submit',event=>{
    event.preventDefault();
    if(signed||pending)return;
    const email=el('#email').value.trim(),password=pass.value;
    run(async()=>{
      const {data,error}=signup
        ?await auth.signUp({email,password,options:{emailRedirectTo:callback}})
        :await auth.signInWithPassword({email,password});
      if(error?.code==='email_not_confirmed'){await issue(email,'signup');return}
      if(error)throw error;
      if(data?.session){access.reset();message(t('Signed in.','Oturum açıldı.'));return}
      signup=false;pass.value='';
      if(data?.user?.identities?.length===0){
        message(t('Try signing in with your password or request a sign-in code below.','Şifrenle giriş yapmayı dene veya aşağıdan oturum açma kodu iste.'),true);
        return;
      }
      ask(email,'signup');
    });
  });
  pwForm.onsubmit=event=>{
    event.preventDefault();if(!signed||busy)return;
    const value=el('#pass-one').value;
    pwResult.textContent='';
    if(value!==el('#pass-two').value){pwResult.textContent=t('The passwords do not match.','Şifreler eşleşmiyor.');return}
    run(async()=>{
      const {error}=await auth.updateUser({password:value});
      if(error){handleError(error);pwResult.textContent=note.textContent;message();return}
      pwForm.reset();message();pwResult.textContent=t('Password saved. Use the same email and password on desktop.','Şifre kaydedildi. Uygulamada aynı e-posta ve şifreyle giriş yapabilirsin.');
    });
  };
  recovery.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!recovering||!signed)return;
    run(async()=>{
      const {error}=await auth.updateUser({password:el('#new-password').value});
      if(error)throw error;
      recovering=false;el('#new-password').value='';
      message(t('Password updated.','Şifre güncellendi.'));
    });
  });
  signout.onclick=()=>run(async()=>{
    const {error}=await auth.signOut({scope:'local'});
    if(error)throw error;
    message(t('Signed out on this device.','Bu cihazdaki oturum kapatıldı.'));
  });
  if(google)google.onclick=()=>run(async()=>{
    const {data,error}=await auth.signInWithOAuth({provider:'google',options:{redirectTo:callback,skipBrowserRedirect:true}});
    if(error)throw error;
    const target=new URL(data.url);
    if(target.origin!=='https://yntpngkwcvvnnrpprwhg.supabase.co')throw Error();
    message(t('Opening Google…','Google açılıyor…'));
    if(next)try{sessionStorage.setItem('ln.destination',next)}catch{}
    location.assign(target.href);
  });
  window.addEventListener('pageshow',event=>{if(event.persisted){message();render()}});
})();
