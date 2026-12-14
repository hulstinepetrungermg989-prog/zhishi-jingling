/* 原生朗读只选本地声音。没有对应的离线声音时按句播放随题库发布的 MP3。
 * 朗读、音效全程互相独立。切题只取消上一题，静音同时停止两路。
 */
(() => {
  'use strict';
  let enabled = true, current = null, audio = null, bus = null, player = null;
  const cache = new Map(), nodes = new Set(), last = new Map(), failedVoices = new Map();
  const system = window.speechSynthesis;
  const silence = 'data:audio/wav;base64,UklGRmQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';

  function voices() {
    try { return system ? system.getVoices() : []; }
    catch (_) { return []; }
  }
  voices(); // 部分浏览器会先返回空列表，播放每句前再取一次。

  // 在点击、触屏或键盘事件中调用。iOS 需在手势期间启动声音。
  function unlock() {
    if (!enabled) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (Context && (!audio || audio.state === 'closed')) {
        audio = new Context();
        bus = audio.createGain();
        bus.connect(audio.destination);
        const warmup = audio.createBufferSource();
        warmup.buffer = audio.createBuffer(1, 1, audio.sampleRate);
        warmup.connect(audio.destination);
        warmup.start();
      }
      if (audio && audio.state !== 'running') {
        const p = audio.resume();
        if (p) p.catch(() => {});
      }
    } catch (_) { /* 无 Web Audio 时仍可以用系统朗读或媒体播放器。 */ }
    if (!player && window.Audio) {
      try {
        player = new Audio(silence);
        player.preload = 'auto';
        const p = player.play();
        if (p) p.catch(() => {});
      } catch (_) { player = null; }
    }
  }

  function duck(reading) {
    if (!audio || !bus) return;
    bus.gain.setTargetAtTime(!enabled ? 0 : reading ? .42 : 1, audio.currentTime, .019);
  }
  function stop() {
    if (!current) return;
    const job = current;
    current = null;
    if (job.cancel) job.cancel();
    duck(false);
  }
  function setEnabled(yes) {
    enabled = !!yes;
    if (!enabled) {
      stop();
      for (const node of nodes) {
        try { node.stop(); } catch (_) {}
      }
      nodes.clear();
      last.clear();
    }
    duck(!!current);
  }

  // 所有异步路径共用同一个取消入口，清理回调后才终止播放。
  // 这样旧题的结束事件和超时不会启动下一句，也不会打断新题。
  function attempt(job, limit, start) {
    return new Promise(resolve => {
      let timer, cleanup, ended = false;
      function finish(ok) {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        job.cancel = null;
        try { if (cleanup) cleanup(ok); } catch (_) {}
        resolve(ok);
      }
      function timeout(ms) {
        clearTimeout(timer);
        timer = setTimeout(() => finish(false), ms);
      }
      job.cancel = () => finish(false);
      timeout(limit);
      try { start(finish, timeout, fn => { cleanup = fn; }, () => !ended); }
      catch (_) { finish(false); }
    });
  }
  function native(job, part, hasClip) {
    if (!system || !window.SpeechSynthesisUtterance) return false;
    const lang = part.lang.toLowerCase();
    const voice = voices().find(v => v.localService === true &&
      v.lang.replace(/_/g, '-').toLowerCase().replace('-hans-', '-') === lang);
    if (!voice || (hasClip && failedVoices.get(lang) > Date.now())) return false;
    return attempt(job, 1600, (finish, timeout, dispose) => {
      const u = new SpeechSynthesisUtterance(part.text);
      u.voice = voice;
      u.lang = part.lang;
      u.volume = 1;
      u.rate = lang === 'en-us' ? .8 : .94;
      u.pitch = 1;
      u.onstart = () => timeout(Math.max(4800, 2600 + part.text.length * (lang === 'en-us' ? 220 : 485)));
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      dispose(ok => {
        u.onstart = u.onend = u.onerror = null;
        if (!ok) {
          if (current === job) failedVoices.set(lang, Date.now() + 30000);
          system.cancel();
        }
      });
      if (system.paused) system.resume();
      system.speak(u);
    });
  }
  function buffer(job, key, clip) {
    if (!audio || audio.state === 'closed') return false;
    return attempt(job, 1600, (finish, timeout, dispose, active) => {
      function play(decoded) {
        if (!active()) return;
        const src = audio.createBufferSource();
        src.buffer = decoded;
        src.connect(audio.destination);
        src.onended = () => finish(true);
        dispose(ok => {
          src.onended = null;
          if (!ok) src.stop();
          src.disconnect();
        });
        // 同一设备重复播放近期错题、听写题不必反复解码。
        if (!cache.has(key)) {
          if (cache.size >= 12) cache.delete(cache.keys().next().value);
          cache.set(key, decoded);
        }
        timeout(1250 + decoded.duration * 1000);
        src.start();
      }
      if (audio.state !== 'running') return finish(false);
      if (cache.has(key)) return play(cache.get(key));
      const bytes = atob(clip);
      const raw = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) raw[i] = bytes.charCodeAt(i);
      const decode = audio.decodeAudioData(raw.buffer, decoded => {
        try { play(decoded); } catch (_) { finish(false); }
      }, () => finish(false));
      if (decode) decode.catch(() => finish(false));
    });
  }
  function media(job, clip) {
    if (!window.Audio) return false;
    return attempt(job, 1800, (finish, timeout, dispose) => {
      if (!player) player = new Audio();
      player.src = 'data:audio/mpeg;base64,' + clip;
      player.onplaying = () => timeout(isFinite(player.duration) ? 1500 + player.duration * 1000 : 20000);
      player.onended = () => finish(true);
      player.onerror = () => finish(false);
      dispose(() => {
        player.onended = player.onerror = player.onplaying = null;
        player.pause();
      });
      const p = player.play();
      if (p) p.catch(() => finish(false));
    });
  }
  async function say(question, onUnavailable) {
    stop();
    let notified = false;
    const unavailable = () => {
      if (!notified && typeof onUnavailable === 'function') onUnavailable();
      notified = true;
    };
    if (!enabled || !question || !Array.isArray(question.speech) || !question.speech.length) {
      unavailable();
      return;
    }
    const job = { cancel: null };
    current = job;
    duck(true);
    try {
      for (const part of question.speech) {
        if (current !== job) break;
        if (!part || typeof part.text !== 'string' || !part.text.trim() ||
            !['en-US', 'zh-CN'].includes(part.lang)) { unavailable(); continue; }
        const key = part.lang + '|' + part.text;
        let clip = window.localClips && window.localClips[key];
        let ok = await native(job, part, !!clip);
        if (!ok && clip && current === job) clip = await window.readClip(clip,key);
        if (!ok && clip && current === job) ok = await buffer(job, key, clip);
        if (!ok && clip && current === job) ok = await media(job, clip);
        if (!ok && current === job) unavailable();
      }
    } finally {
      if (current === job) { current = null; duck(false); }
    }
  }

  // 柔和的短音包络。音高滑动用于落地、发射与命中，连续答对逐步升调。
  function tone(at, from, to, length, gain, type = 'sine') {
    const src = audio.createOscillator(), env = audio.createGain();
    const start = audio.currentTime + at + .004;
    src.type = type;
    src.frequency.setValueAtTime(from, start);
    src.frequency.exponentialRampToValueAtTime(to, start + length * .73);
    env.gain.setValueAtTime(.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + .009);
    env.gain.exponentialRampToValueAtTime(.0001, start + length);
    src.connect(env);
    env.connect(bus);
    nodes.add(src);
    src.onended = () => { nodes.delete(src); src.disconnect(); env.disconnect(); };
    src.start(start);
    src.stop(start + length + .01);
  }
  function bells(notes, interval, length, gain, transpose = 1) {
    notes.forEach((hz, i) => {
      const f = transpose * hz;
      tone(interval * i, f, f, length, gain);
      tone(interval * i, f * 2.01, f * 2, length * .55, gain * .17);
    });
  }
  const modes=[
   [114,60,[0,4,7,12,9,7,4,-99,5,9,12,14,12,-99,7,4,2,5,9,14,16,14,12,9,7,4,2,7,0,-99,4,7],[0,5,2,7]],
   [98,62,[0,7,14,12,-99,9,7,4,0,4,9,16,14,12,-99,7,5,9,16,17,16,12,9,7,2,7,11,14,12,-99,7,2],[0,9,5,7]],
   [130,65,[4,7,12,16,14,-99,12,9,5,9,12,17,16,14,12,7,9,12,19,16,14,12,7,-99,4,2,0,7,4,-99,0,-99],[0,5,9,7]],
   [106,59,[0,3,7,10,15,14,10,-99,8,12,15,20,19,15,12,-99,5,8,12,17,15,12,10,8,7,10,14,19,17,14,10,7],[0,8,5,7]],
   [150,60,[0,0,7,12,10,7,3,7,8,8,12,15,14,12,7,5,3,3,7,10,15,14,12,10,7,8,10,8,7,5,3,2],[0,8,3,7]],
   [162,58,[0,7,0,12,15,14,12,7,5,12,5,17,19,17,15,12,8,15,8,20,19,15,12,8,7,14,7,19,17,14,10,7],[0,5,8,7]]
  ];
  const hz=n=>440*Math.pow(2,(n-69)/12);
  let track=-1,step=0,next=0;
  function music(id){if(track!==id){step=0;track=id;next=0}}
  function play(){
   if(track<0||!audio||!enabled||audio.state!=='running'||document.hidden)return;
   let now=audio.currentTime;if(next<now-.2)next=now;
   const [tempo,key,melody,bass]=modes[track],beat=30/tempo;
   while(next<now+.10){
     let delay=Math.max(0,next-now),n=step%32,m=melody[n],root=key+bass[Math.floor(n/8)]-12;
     const level=track>=4?.022:.018;
     if(m>-60){
       let f=hz(key+m+(step%128>=96&&n%3===0?12:0));tone(delay,f,f,beat*1.66,level,'square');
       tone(delay+.019,f*2,f*2,beat*.9,level*.18,'triangle')
     }
     let low=hz(root+(n%4===2?7:0));
     if(!(n%2))tone(delay,low,low,beat*1.82,.053,'triangle');
     if(n%2)tone(delay,hz(root+19),hz(root+19),beat*.57,.009,'square');
     if(n%4===0)tone(delay,135,45,.13,.05,'triangle');
     if(n%4===2)tone(delay,1000,275,.052,.008,'square');
     if(n%16===15)tone(delay+.06,720,140,.071,.011,'triangle');
     next+=beat;step++
   }
  }
  function cry(id){
    if(!enabled||!audio||!bus)return;
    let base=hz(77-id%3*5-(id%2)*4);
    const notes=[[0,4,9,7],[7,3,12,15],[0,9,4,-2],[-5,2,7,-1],[4,12,7,9],[9,7,14,12]][Math.floor(id/3)];
    notes.forEach((a,i)=>tone(i*(.048+.011*(id%3)),base*2**(a/12),base*2**((a+(i===3?-4:2))/12),.105+i*.014,.054,i%2?'triangle':'square'))
  }
  function fx(name) {
    if(!enabled||!audio||!bus||audio.state!=='running')return;
    if(name==='hit'){tone(0,248,55,.15,.114,'triangle');tone(.015,420,133,.07,.037,'square');return}
    if(name==='throw'||name==='switch'){tone(0,255,1230,.32,.039,'square');return}
    if(name==='miss'||name==='flee'){tone(0,440,202,.26,.048,'triangle');return}
    if(name==='skill'||name==='break'){for(let j=0;j<6;j++)tone(j*.055,225+j*76,623+j*136,.22,.032,'square');return}
    const songs={
     tap:[76,83],correct:[72,79,84],shake:[75,69],wrong:[74,72],heal:[67,71,74,79,83,86],shield:[55,62,67,74],
     chest:[67,71,74,79],level:[72,76,79,84,88],lose:[76,74,72,67],win:[67,72,76,79,84,79,84,88,91],
     catch:[76,79,84,86,88,91,88,84],evolve:[48,52,55,60,55,60,64,67,60,64,67,72,64,67,72,76,67,72,76,79,72,76,79,84,88,91,96]
    };
    const notes=songs[name];if(!notes)return;
    const lag=name==='tap'?.047:name==='shake'?.065:name==='evolve'?.115:.103;
    notes.forEach((v,i)=>{
      let f=hz(v);
      tone(lag*i,f,f,(name==='tap'||name==='shake')?.12:.35,name==='evolve'?.025+i*.001:.044,'square');
      tone(lag*i+.01,f/2,f/2,.32,.05,'triangle')
    })
  }
  window.Sound=Object.freeze({unlock,setEnabled,stop,say,fx,cry,music,play});
})();
