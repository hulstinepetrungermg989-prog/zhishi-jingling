'use strict';
(()=>{
  const btn=document.getElementById('stash');
  const sw=navigator.serviceWorker;
  const ua=navigator.userAgent;
  const embedded=/MicroMessenger|QQ\/|Weibo|DingTalk/i.test(ua);
  const apple=/iPad|iPhone|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const isApp=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  let prompt, failed=false, label='正在保存', message='正在保存游戏、题目和语音。请保持联网，等到显示“离线就绪”。';
  window.offlineReady=false;
  function render(){
    btn.textContent=embedded?'浏览器打开':label;
    btn.dataset.ready=String(window.offlineReady&&!embedded);
    const link=document.getElementById('stashLink');
    if(link)link.textContent='保存到桌面　'+label;
    const line=document.getElementById('storeStatus');
    if(line)line.textContent=message;
    const retry=document.getElementById('retrySave');
    if(retry)retry.hidden=!failed||!sw;
    const install=document.getElementById('saveApp');
    if(install)install.hidden=!prompt||isApp();
  }
  function show(){
    const tips=embedded?
     '点右上角菜单，选择“在浏览器打开”。苹果设备请选 Safari，安卓设备请选 Chrome 或系统浏览器。':
     isApp()?'下次直接点桌面上的小精灵。':
     apple?'在 Safari 里点“分享”，选择“添加到主屏幕”，再点“添加”。如果有“作为网页 App 打开”，请保持开启。':
     '打开浏览器菜单，选择“安装应用”或“添加到主屏幕”。没有这个选项时可先收藏本页。';
    page('离线玩游戏','<div id="storeStatus" class="section" aria-live="polite"></div>'+
      '<button class="action" id="retrySave" hidden>重新保存</button><p>'+tips+'</p>'+
      '<button class="action" id="saveApp" hidden>安装到桌面</button>'+
      (!isApp()?'<p>第一次从桌面打开时请联网，等到“离线就绪”再断网。建议从桌面开始冒险，进度可能和浏览器分开保存。</p>':'')+
      '<p>清除网站数据或设备空间不足时，可能会丢失离线文件和进度。</p>');
    document.getElementById('retrySave').onclick=start;
    document.getElementById('saveApp').onclick=async()=>{
      if(!prompt)return;
      const evt=prompt;prompt=null;
      try{await evt.prompt();await evt.userChoice}catch{}
      render();
    };
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
    render();
  }
  btn.onclick=show;
  window.attachSaveLink=sheet=>{
    const a=document.createElement('button');
    a.id='stashLink';a.className='tab';a.onclick=show;sheet.append(a);render();
  };
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;render()});
  window.addEventListener('appinstalled',()=>{prompt=null;render()});
  function fail(){
    failed=true;window.offlineReady=false;
    label=sw?'重新保存':'联网游玩';
    message=sw?'还没存好，请检查网络和可用空间，再点“重新保存”。':'此浏览器暂时无法离线保存，请用 Safari 或 Chrome 的普通窗口打开。';
    render();
  }
  function check(){
    if(sw&&sw.controller)sw.controller.postMessage('check');
  }
  if(sw){
    sw.addEventListener('message',e=>{
      const m=e.data;
      if(!m||!e.source||!e.source.scriptURL||e.source.scriptURL!==new URL('sw.js',document.baseURI).href)return;
      if(m.complete&&sw.controller){
        failed=false;window.offlineReady=true;
        label='离线就绪';message='离线就绪！游戏、400 道题和语音都存好了。';
      }else if(m.failed&&!window.offlineReady)return fail();
      else if(typeof m.progress==='number'&&!window.offlineReady)label='保存 '+Math.min(99,m.progress)+'%';
      render();
    });
    sw.addEventListener('controllerchange',check);
  }
  async function start(){
    if(!sw)return fail();
    failed=false;label='正在保存';message='请保持联网，等到显示“离线就绪”。';render();
    try{
      const reg=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
      if(sw.controller)check();
      else {
        const watch=reg.installing||reg.waiting;
        if(watch)watch.addEventListener('statechange',()=>{if(watch.state==='redundant'&&!sw.controller)fail()});
        sw.ready.then(check);
      }
    }catch{if(sw.controller)check();else fail()}
  }
  window.addEventListener('online',()=>{if(failed)start()});
  start();
})();
