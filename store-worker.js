'use strict';

self.addEventListener('install',event=>{
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate',event=>{
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.mode!=='navigate')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||url.pathname==='/account.html')return;

  // Revalidate HTML before rendering it. Never keep an offline copy of a
  // catalog or removed game, and let the host's 404 response pass through.
  event.respondWith(fetch(request,{cache:'no-cache'}));
});
