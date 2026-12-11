'use strict';

const prefix = 'daily-ledger-shell-';
const version=new URL(self.location.href).searchParams.get('v') || '0'
const cacheName=prefix+version
const base = new URL(self.registration.scope);
const assets = [
  ['./','text/html'], ['./style.css','text/css'], ['./app.js','javascript'],
  ['./catalog.js','javascript'], ['./store.js','javascript'], ['./schedule.js','javascript'],
  ['./files.js','javascript'], ['./views.js','javascript'], ['./releases.js','javascript'], ['./manifest.webmanifest','json'],
  ['./attachments.js','javascript'], ['./note.js','javascript'], ['./native.js','javascript'],
  ['./archive.js','javascript'], ['./crypto-backup.js','javascript'], ['./statements.js','javascript'], ['./vendor/zip.min.js','javascript'],
  ['./apple-touch-icon.png','image/png'], ['./icon-192.png','image/png'], ['./icon-512.png','image/png'],
  ['./guide/','text/html'], ['./guide/iphone-widget.js','javascript'],
].map(([path,type]) => [new URL(path,base).href,type]);
const known = new Set(assets.map(([url])=>url));
const required=new Set(['./','./style.css','./app.js','./manifest.webmanifest'].map(path=>new URL(path,base).href))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const failures=await Promise.all(assets.map(async ([url,type])=>{
      try {
        const response = await fetch(url,{cache:'no-cache',credentials:'same-origin',redirect:'error'})
        const mime = response.headers.get('content-type') ?? '';
        if (!response.ok || !mime.includes(type)) throw new Error('Offline asset unavailable: ' + url);
        await cache.put(url,response);
      } catch (error) {
        if (required.has(url)) return error
        console.warn('离线资源暂不可用',url,error)
      }
    }))
    const failure=failures.find(Boolean)
    if (failure) {
      await caches.delete(cacheName)
      throw failure
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name!==cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method!=='GET') return;
  const asset = new URL(event.request.url);
  asset.hash='';
  const navigation=event.request.mode==='navigate'
  if (navigation) {
    asset.search=''
    if (asset.href===new URL('./index.html',base).href) asset.href=base.href
  } else if (!known.has(asset.href)) return
  event.respondWith((async()=>{
    if (known.has(asset.href)) {
      const cached=await caches.match(asset.href,{cacheName,ignoreVary:true}).catch(()=>null)
      if (cached) return cached
    }
    try { return await fetch(event.request) }
    catch (error) {
      if (!navigation) throw error
      return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>暂时离线</title><h1>暂时无法打开页面</h1><p>账目还在这台设备上，别清浏览器数据。请联网后重试。</p></html>',{headers:{'Content-Type':'text/html; charset=utf-8'}})
    }
  })())
});

self.addEventListener('message',event=>{
  if (event.data==='ledger-activate') event.waitUntil(self.skipWaiting())
  if (event.data==='ledger-version') event.ports[0]?.postMessage({version:cacheName.slice(prefix.length)});
});
