'use strict';
const VERSION='8cea88eafb754447', ASSETS={"voice/00.json":"78c696369f3e5228580ecc06883619b39990a364a5ba5b1c42a32dd4b1dceda9","voice/01.json":"fe243601f39bdbbd0767a297658d6df660b3f5322143c76af26a4930dd25ffa9","voice/02.json":"791268b3a41f3aa6ac9819698b9f5a2d8bb3c51f61b6dd0e5796576f60a643a7","voice/03.json":"7f5493bd3183708b19a542cb9fe1ecf3fe0c948bd0c268aca84594208347fc91","voice/04.json":"958dfd518e0a66b9b5b5577233edb919a4ad387dc8dd784cfaecc219e69c921e","voice/05.json":"687242fa4a9accb1ce91ce804adf440e22a63c3ca6aa6082cabc222110dc8477","voice/06.json":"5f87fdd1398bcf1113105be63044e72080588a4fea1f671195d9cad7788b15a6","voice/07.json":"eade5fb86c5e99d4e4614e11e9cd7edd31ec1e6cc32ef3b37110a61d0631da10","voice/08.json":"fd47d7a7c8928fd466f019ca899102ff363db6f76b250b16eff738c691d020f0","voice/09.json":"884e048ee761058b57a3541dbaaf4d1bfea75516256fb8ba63c6ec99cfe7d2a8","voice/10.json":"35c13f8037ae75e2f8fa3f3093323d5eef6621fb43c673a349a7c610ed1c6cfd","voice/11.json":"0d722fe6e888e0d7714fbe56b3be33483ab9c5c140c4e74e99415dc6fd24d04b","voice/12.json":"e2e5562166c647b61818443b909b4e8af064125e100c097be3557b4a47976f8a","voice/13.json":"aa614c28e7a9ca5c1d7e9e4b23cc88085cd67cf985093cfa938f96c822342ee7","voice/14.json":"eee0ed0788741320ed586065f83aa9bcd2eb0259615d32352ce8a18604792a5c","voice/15.json":"95f52db13b2f1cb25098e40a8640e1b74ad9e5ffcd1b1f9e8925f78197c6400b","js/voices.js":"f389208fe70e334ddef19c4927b60917d20ad19a59e77a2f908dc9254afc5c1d","js/default-bank.js":"8074ce9892cd6285db15a8e634f7f6c4853dd9d21198bdc075589fbb3c986e44","js/offline.js":"28e33275c9c02bca1b7af68a8c5da01f10a043810af5947979e582e065b628fd","js/sound.js":"009f7c6b74cb2515b81e8e905ee55f5bdcd49353fdd8ff9ca28da1429ee37665","js/quiz.js":"d01ee2f0ea7d7b52b464b9b710e146a1e7d87dc049635013b6f356bbe4a29567","js/pixel.js":"3c42582df54407108521626d064646a919b69e9c5e1ac61bb9d98155683bab18","js/monsters.js":"88694a127f62669b2cde9ccb44b5832fd55edbafc5e2522fe78ce0c10584662c","js/world.js":"4f6f2dd9835ecb82da6fae5c52c904d777aaa626c03140b88f2c73c5ceaebd0a","js/battle.js":"f9c9d640fdd4d7d09c1318c1f527681ac9f69ea3f28864bc39d70427827a1785","js/main.js":"2b961c02f2c5c59b32ce9a191cad9fc4b8909afb6209589684b5a3b98263c5b3","js/pages.js":"1b5594502514e804cbe24c0e70de4a68707481f0630271ceacfdbd7956e6b8f1","js/play.js":"aa3acbadf2e5328f0603264f0c4466cfc4f5d228fafc7633ca5182ae8260ed9e","index.html":"128e6eb65c897aafb7cb8739d9d2fe63fa282ef8ed1e08ca06e5e63d9dc7c954","css/game.css":"81b6a97b1a2f6841a84478298f1b9cc1e7935bf74730c82ee3f9b767486b5279","manifest.webmanifest":"d10568a9fbed85c098fff05f58b7d8ca1edefbc9c7c004ed2143898163ec469d","icon-180.png":"c69e3b7a4c53710cea748d6e0a67901882f13798a0cbcae9c6c7c563e80c02ee","icon-192.png":"cef5cd436f0e8b4647d5a1491aba7841865bb1f0e8198c6a7d56da25b8acba32","icon-512.png":"f7fac4b6bc8e2707cbb69b23655e1afde41a5066d9e571e32c1b82497f9cb102"};
'use strict';
// 本文件由 build.cjs 注入当前版本及其仅限本站的清单。
const base = self.registration.scope;
const prefix = 'zhishi-v1:' + base + ':';
const bucket = prefix + VERSION;
const entries = Object.entries(ASSETS).map(([file,hash])=>[new URL(file,base).href,hash]);
const allowed = new Map(entries);
let installing;
async function loadAsset(cache, url, hash) {
  let lastError;
  for(let attempt=0;attempt<3;attempt++) {
    try {
      const res=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
      if(res.status!==200)throw Error('资源下载失败');
      const bytes=await res.clone().arrayBuffer();
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
      if(digest!==hash)throw Error('正在更新，请稍后再试');
      await cache.put(url,res);
      return;
    } catch(err) {
      lastError=err;
      if(attempt<2)await new Promise(r=>setTimeout(r,1000*(attempt+1)));
    }
  }
  throw lastError;
}
async function broadcast(data){
  const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const tab of tabs)if(tab.url.startsWith(base))tab.postMessage({version:VERSION,...data});
}
async function prepare() {
  const cache=await caches.open(bucket);
  const keys=new Set((await cache.keys()).map(r=>r.url));
  const missing=entries.filter(([url])=>!keys.has(url));
  const total=entries.length;
  let done=total-missing.length;
  async function save() {
    while(missing.length) {
      const [url,hash]=missing.shift();
      await loadAsset(cache,url,hash);
      await broadcast({progress:Math.floor(100*(++done)/total)});
    }
  }
  await Promise.all([save(),save(),save(),save()]);
  const verified=new Set((await cache.keys()).map(r=>r.url));
  if(entries.some(([url])=>!verified.has(url)))throw Error('保存未完成');
}
function ensure(){
  if(!installing)installing=prepare().finally(()=>{installing=null});
  return installing;
}
self.addEventListener('install',e=>e.waitUntil(ensure().then(()=>self.skipWaiting()).catch(async err=>{
  await broadcast({failed:true});throw err;
})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim();
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==bucket)await caches.delete(key);
  await broadcast({complete:true});
})()));
self.addEventListener('message',e=>{
  if(e.data!=='check'||!e.source||!e.source.url.startsWith(base))return;
  e.waitUntil(ensure().then(()=>e.source.postMessage({version:VERSION,complete:true})).catch(()=>e.source.postMessage({version:VERSION,failed:true})));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  u.search='';u.hash='';
  const url=u.href===base?new URL('index.html',base).href:u.href;
  if(!allowed.has(url))return;
  e.respondWith((async()=>{
    const cache=await caches.open(bucket);
    const hit=await cache.match(url);
    if(hit)return hit;
    try{
      await loadAsset(cache,url,allowed.get(url));
      return await cache.match(url);
    } catch {
      await broadcast({failed:true});return fetch(e.request);
    }
  })());
});
