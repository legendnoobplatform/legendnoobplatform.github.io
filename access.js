'use strict';
(() => {
  const el = selector => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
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
    link.href=k==='home'?t('/','/tr.html'):'/'+k+t('','-tr')+'.html';
  }
  const allowed=new Set(['friends','downloads']);
  let next=params.get('next');
  if(returned && !next){try{next=sessionStorage.getItem('ln.destination')}catch{}}
  if(!allowed.has(next)) next=null;
  try{sessionStorage.removeItem('ln.destination')}catch{}
  const languageLink=el('#lang');
  languageLink.href='/account.html?lang='+t('tr','en')+(next?'&next='+next:'');
  languageLink.textContent=t('TR','EN');
  const note=el('#note'),access=el('[data-access]'),fields=el('fieldset');
  const signedIn=el('[data-signed-in]'),recovery=el('[data-recovery]'),reset=el('[data-reset]');
  const submit=el('#submit'),mode=el('#mode'),pass=el('#password'),signout=el('[data-signout]');
  const google=el('[data-google]'),auth=window.legendCommunityClient?.auth;
  const callback='https://legendnoobplatform.github.io/account.html';
  let signed=false,recovering=false,busy=false,signup=false,initialized=false;
  const message=(text='',error=false)=>{note.textContent=text;note.toggleAttribute('data-error',error)};
  const problem=t('Unable to connect. Please try again.','Bağlantı kurulamadı. Yeniden dene.');
  el('#retry').onclick=()=>location.replace('/account.html?lang='+document.documentElement.lang);
  const fail=()=>{message(problem,true);el('#retry').hidden=false};
  if(!auth){fail();return}
  const wait=setTimeout(()=>{if(!initialized)fail()},14000);
  function render(){
    fields.disabled=!initialized||busy||signed;
    access.hidden=!initialized||signed;
    signedIn.hidden=!signed||recovering;
    recovery.hidden=!signed||!recovering;
    signout.disabled=busy;
    recovery.querySelector('button').disabled=busy;
    el('h1').textContent=signed?t('Your account','Hesabım'):signup?t('Create account','Hesap oluştur'):t('Sign in','Oturum aç');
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
      email_not_confirmed:t('Open the confirmation link in your email first.','Önce e-postandaki doğrulama bağlantısını aç.'),
      weak_password:t('Choose a stronger password with at least 12 characters.','En az 12 karakterli daha güçlü bir şifre seç.'),
      user_already_exists:t('Try signing in or resetting your password.','Oturum açmayı veya şifreni yenilemeyi dene.'),
      over_email_send_rate_limit:t('Wait a few minutes before requesting another email.','Yeni bir e-posta istemeden önce birkaç dakika bekle.'),
      email_address_invalid:t('Enter a valid email address.','Geçerli bir e-posta adresi yaz.'),
      same_password:t('Choose a different password.','Farklı bir şifre seç.')
    };
    message(messages[err?.code] || (err?.status===429?t('Too many attempts. Please try again later.','Çok fazla deneme yapıldı. Biraz sonra tekrar dene.'):problem),true);
  }
  auth.onAuthStateChange((event,session)=>{
    const first=!initialized;
    clearTimeout(wait);
    el('#retry').hidden=true;
    initialized=true;
    signed=Boolean(session?.user);
    if(event==='PASSWORD_RECOVERY') recovering=true;
    if(!signed){recovering=false;if(event==='SIGNED_OUT'){signup=false;access.reset()}}
    if(first||event==='SIGNED_OUT'||event==='SIGNED_IN'){
      if(!signed&&returned&&first) message(t('Sign-in link expired or cancelled. Try again in the same browser.','Giriş iptal edildi veya bağlantı geçersiz. Aynı tarayıcıda yeniden dene.'),true);
      else message();
    }
    if(signed && !recovering && next && (event==='INITIAL_SESSION'||event==='SIGNED_IN')){
      const target=next;next=null;
      setTimeout(()=>{if(signed&&!recovering)location.replace('/'+target+t('','-tr')+'.html')},200);
    }
    if(first && returned) history.replaceState(null,'','/account.html?lang='+document.documentElement.lang);
    render();
  });
  async function run(action){
    if(busy||!initialized)return;
    busy=true;render();message(t('Please wait…','Biraz bekle…'));
    try{await action()}catch(e){handleError(e)}
    finally{busy=false;render()}
  }
  mode.onclick=()=>{signup=!signup;message();pass.value='';render();el('#email').focus()};
  access.addEventListener('submit',event=>{
    event.preventDefault();
    if(signed)return;
    const email=el('#email').value.trim();
    const password=pass.value;
    run(async()=>{
      const {data,error}=signup
        ?await auth.signUp({email,password,options:{emailRedirectTo:callback}})
        :await auth.signInWithPassword({email,password});
      if(error)throw error;
      access.reset();signup=false;
      message(data?.session?t('Signed in.','Oturum açıldı.'):t('Check your inbox for a confirmation link. Open it in this browser.','Doğrulama bağlantısı için gelen kutuna bak. Bağlantıyı bu tarayıcıda aç.'));
    });
  });
  reset.onclick=()=>{
    const field=el('#email');
    if(!field.reportValidity())return;
    run(async()=>{
      const {error}=await auth.resetPasswordForEmail(field.value.trim(),{redirectTo:callback});
      if(error)throw error;
      message(t('If this address has an account, open the reset email in this browser.','Bu adres kayıtlıysa gönderilen şifre sıfırlama bağlantısını bu tarayıcıda aç.'));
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
  google.onclick=()=>run(async()=>{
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
