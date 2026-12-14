'use strict';
function commands(text){
 const b=Battle.info();question=null;locked=false;
 const adv=Battle.advantageous(b.ally,b.enemy);
 setPanel('commands','<div class="command"><div class="frame cmdMsg"><b>'+(b.gym?TRAINERS[b.zone]+'　第 '+(b.foeIndex+1)+' 只':'野外相遇')+'</b><span></span>'+
  (b.gym?'':'<button id="run">'+ico('boot')+'离开战斗</button>')+'</div><div class="commands">'+
  [['basic','bolt','普通招式'],['skill',subject(b.ally.line),'属性绝招'],['ball','ball','精灵球'],['bag','bag','背包换宠']].map(([key,img,label])=>
   '<button data-cmd="'+key+'" class="cmd '+(key==='skill'&&adv?'super':'')+'" '+(b.gym&&key==='ball'?'disabled':'')+'>'+ico(img)+label+'</button>').join('')+'</div></div>');
 panel.querySelector('.cmdMsg span').textContent=text;
 for(let btn of panel.querySelectorAll('[data-cmd]'))btn.onclick=()=>{
   if(transition||mode!=='battle')return;
   Sound.fx('tap');const a=btn.dataset.cmd;
   if(a==='bag'||a==='ball')pocket(a);
   else Battle.choose(a)
 };
 if($('run'))$('run').onclick=()=>Battle.choose('run')
}
function pocket(type){
 const b=Battle.info();
 let choices=type==='ball'?S.balls.map((n,i)=>'<button class="slot" data-ball="'+i+'" '+(n?'':'disabled')+'>'+ico(['ball','ball1','ball2'][i])+['红白球','超级球','大师球'][i]+' × '+n+'<small>收服率 '+(Battle.catchRate(i)===1?100:Math.min(99,Math.round(Battle.catchRate(i)*100)))+'%</small></button>').join(''):
  S.team.map((p,i)=>'<button class="slot" data-switch="'+i+'" '+(b.active===i||!p.hp?'disabled':'')+'>'+petIcon(p)+NAMES[id(p)]+'<small>'+(b.active===i?'在场':!p.hp?'休息中':Battle.advantageous(p,b.enemy)?'克制':'换上')+'　'+p.hp+'/'+Battle.maxHP(p)+'</small></button>').join('');
 setPanel('pocket','<div class="pocket frame">'+choices+'<div class="buttons">'+(type==='bag'?'<button id="berry" class="tab">'+ico('berry')+'树果 × '+S.berries+'</button>':'')+'<button class="tab" id="backCmd">返回</button></div></div>');
 $('backCmd').onclick=()=>commands('下一招用什么？');
 for(let e of panel.querySelectorAll('[data-ball]'))e.onclick=()=>Battle.choose('ball',+e.dataset.ball);
 for(let e of panel.querySelectorAll('[data-switch]'))e.onclick=()=>Battle.choose('switch',+e.dataset.switch);
 if($('berry'))$('berry').onclick=()=>Battle.choose('berry')
}
function nextQuestion(req){
 const lv=S.level||req.level;
 let filter=req.subject;
 const review=S.review.map(r=>({r,q:bank.find(v=>v.id===r.id)})).filter(a=>a.q&&(!S.level||a.q.level===lv));
 if(req.shield){
   const sorted=review.sort((a,b)=>(+(b.q.subject===filter)- +(a.q.subject===filter))||b.r.at-a.r.at);
   const picked=sorted.find(a=>a.q.id!==lastShield)||sorted[0];
   if(picked){lastShield=picked.q.id;return picked.q}
 }
 if(filter==='mix'){
   if(!mixed.length)mixed=shuffle(TYPES);
   filter=mixed.pop()
 }
 let pool=bank.filter(q=>q.subject===filter&&q.level===lv);
 const due=review.filter(a=>a.r.due<=Date.now()&&a.q.level===lv&&(req.subject==='mix'||a.q.subject===filter)).sort((a,b)=>a.r.due-b.r.due);
 if(due.length)return due[0].q;
 const key=filter+lv;
 if(!decks[key]?.length){
  let fresh=pool.filter(q=>!S.review.some(r=>r.id===q.id)&&lastQ!==q.id);
  decks[key]=shuffle(fresh.length?fresh:pool)
 }
 return decks[key].pop()
}
function record(q,ok){
 const day=today(),a=day[q.subject];a[0]++;if(ok)a[1]++;
 let old=S.review.find(r=>r.id===q.id);
 if(!ok){
   let entry=day.wrong.find(e=>e.id===q.id);
   if(!entry){
    const more=/听音|看图/.test(q.prompt)?'　'+(q.hint||q.speech[0].text):'';
    entry={id:q.id,sub:q.subject,prompt:q.prompt+more,answer:q.options[q.answer],n:0};day.wrong.push(entry)
   }
   entry.n++;
   if(!old){old={id:q.id};S.review.push(old)}
   Object.assign(old,{at:Date.now(),due:Date.now()+180000,good:0});
   const key=q.subject+q.level;if(decks[key])decks[key]=decks[key].filter(v=>v.id!==q.id)
 }else if(old){
   old.good++;old.due=Date.now()+180000;
   if(old.good>=2)S.review=S.review.filter(r=>r.id!==q.id)
 }
 save()
}
function helper(q){
 let v=q.visual;if(!v)return;
 if(v.type==='emoji'){$('emoji').textContent=v.text;return}
 let el=$('aux');el.hidden=false;
 if(v.type==='clock'){
   el.width=el.height=84;let c=P.ctx(el);
   P.ellipse(c,42,42,41,41,'#273856');P.ellipse(c,42,42,37,37,'#ffffea');
   for(let i=1;i<=12;i++){
     const a=i*Math.PI/6;c.fillStyle='#1f2a51';c.textAlign='center';c.textBaseline='middle';c.font='bold 13px Arial';c.fillText(String(i),Math.round(42+Math.sin(a)*29),Math.round(43-Math.cos(a)*29))
   }
   for(let [a,k,f] of [[v.minute*Math.PI/30,25,'#e94a38'],[(v.hour+v.minute/60)*Math.PI/6,17,'#20325f']])P.line(c,40,40,40+Math.sin(a)*k,40-Math.cos(a)*k,f,4);
   P.rect(c,40,40,5,5,'#ffad45')
 }else{
   const n=v.left+(v.op==='+'?v.right:0),groups=(v.op==='+'&&v.right)?[v.left,v.right]:n>5?[Math.ceil(n/2),Math.floor(n/2)]:[n];
   el.width=Math.max(...groups)*17;el.height=groups.length*17;const c=P.ctx(el);
   let count=0;
   groups.forEach((total,r)=>{for(let i=0;i<total;i++){
     let x=Math.floor((el.width-total*17)/2)+i*17+8,y=r*17+8;
     P.icon(c,v.icon==='apple'?'berry':'star',x,y,16);
     if(v.op==='-'&&count>=v.left-v.right){P.line(c,x-6,y-6,x+5,y+6,'#222943',2);P.line(c,x-6,y+6,x+5,y-6,'#222943',2)}
     count++
   }})
 }
}
function fitText(){
 if(!$('prompt'))return;
 for(let b of panel.querySelectorAll('.choice b,.quizText')){
  let area=b.parentElement;
  b.style.fontSize='';
  let size=parseFloat(getComputedStyle(b).fontSize);
  for(let i=0;i<18;i++){
   if(b.scrollHeight<=area.clientHeight*.97+1&&b.scrollWidth<=b.clientWidth+1&&area.scrollWidth<=area.clientWidth+1)break;
   size*=.93;b.style.fontSize=size+'px'
  }
 }
 const labels=Array.from(panel.querySelectorAll('.choice b'));
 if(labels.length){
   const commonSize=Math.min(...labels.map(el=>parseFloat(getComputedStyle(el).fontSize)));
   labels.forEach(el=>el.style.fontSize=commonSize+'px')
 }
}
function readQuestion(){
 const q=question;if(!q||locked)return;
 $('hint').textContent='';
 Sound.say(q,()=>{if(q!==question||!$('hint'))return;$('hint').textContent=q.hint||'';fitText()})
}
function request(req){
 locked=false;
 question=nextQuestion(req);const q=question;lastQ=q.id;
 const b=Battle.info();
 const tip=req.shield?'破盾':({basic:'普通招式',skill:SKILLS[id(b.ally)],ball:'收服',berry:'吃树果',switch:'换宠'})[req.action];
 setPanel('question','<div class="qbox frame"><div class="qhead"><button class="tab" id="repeat">'+ico('speaker')+'再听一遍</button>'+
 '<div class="quizText"><strong id="prompt"></strong><small id="hint"></small></div><canvas hidden class="aux" id="aux"></canvas><span class="emoji" id="emoji"></span>'+
 '<div class="tag">'+ico(req.shield?'shield':q.subject)+tip+'</div></div><div class="answers">'+q.options.map((s,i)=>
 '<button class="choice '+(q.options.some(word=>word.length>8||word.length>=4&&/[\u3400-\u9fff]/.test(word))?'long':'')+'" data-answer="'+i+'"><kbd>'+(i+1)+'</kbd><b></b></button>').join('')+'</div></div>');
 $('prompt').textContent=q.prompt;
 [...panel.querySelectorAll('.choice')].forEach((el,i)=>{el.querySelector('b').textContent=q.options[i];el.onclick=()=>answer(i)});
 $('repeat').onclick=()=>{
  if(!S.sound){S.sound=true;save();header();Sound.setEnabled(true);Sound.unlock()}
  readQuestion()
 };
 if(req.shield)notice('答对这道题，击破错题护盾！',1500);
 else if(S.review.some(r=>r.id===q.id))notice('再试试这道题',1200);
 helper(q);fitText();readQuestion();questionStart=performance.now()
}
let questionStart=0;
function answer(i){
 if(mode!=='battle'||sub!=='question'||!question||locked||!sheet.hidden)return;
 locked=true;
 const q=question,ok=i===q.answer,fast=performance.now()-questionStart<=2000;
 record(q,ok);Sound.stop();
 for(let el of panel.querySelectorAll('button')){
  el.disabled=true;if(+el.dataset.answer===q.answer)el.classList.add('right');else if(+el.dataset.answer===i)el.classList.add('tried')
 }
 Sound.fx(ok?'correct':'wrong');if(!ok)Sound.say({speech:[answerSpeech(q)]});
 setTimeout(()=>{
  if(mode!=='battle'||q!==question)return;
  question=null;locked=false;Battle.answer(ok,fast)
 },ok?340:1300)
}
function giveExp(p,n,sequence){
 let oldLevel=p.lv;p.xp+=n;
 while(p.xp>=Battle.expNeed(p)&&p.lv<50){
  let hp=Battle.maxHP(p),before=id(p);p.xp-=Battle.expNeed(p);p.lv++;
  if(p.hp)p.hp+=Battle.maxHP(p)-hp;
  if(id(p)!==before){collect(p);sequence.push({from:before,to:id(p),shiny:p.shiny})}
 }
 if(p.lv===50)p.xp=0;
 return p.lv>oldLevel
}
function end(result){
 let {zone,gym,exp,active,participants,caught}=result;
 const win=result.result==='win';
 if(result.result==='run'){scene('map');Sound.music(S.zone);field();save();return}
 if(result.result==='lose'){
  healed();let pos=World.points(zone).heal;
  enter(zone,pos.x,3);talk('治疗站','大家都恢复体力啦！伙伴和经验都还在，换个招式再试试吧。',[['继续探索',field]]);return
 }
 const sequence=[];let upgraded=false;
 for(let i of participants??[active]){
   if(giveExp(S.team[i],exp,sequence))upgraded=true
 }
 let who='',text='',thumb='';
 if(caught){
   collect(caught);const space=S.team.length<3;(space?S.team:S.herd).push(caught);
   who='成功收服'+nick(caught)+'！';text='它去了'+(space?'随身小队':'精灵牧场')+'。参战伙伴获得 '+exp+' 经验！';thumb=petIcon(caught)
 }else if(gym&&win){
   const first=!S.badges.includes(zone);
   if(first)S.badges.push(zone);
   S.balls[1]+=5;if(zone>=1&&first)S.balls[2]++;
   who=(first?'获得':'守住')+BADGES[zone]+'！';
   text='经验 +'+exp+'，超级球 +5'+(first&&zone>=1?'，大师球 +1':'')+'。'+(zone===3?'你成为了星辰冠军！':first?'通往'+ZONES[zone+1]+'的路打开了！':'下次再来切磋吧！');
   thumb=medallion(zone)
 }else{
   who='赢得了这场对战！';text='参战伙伴各获得 '+exp+' 经验。';thumb=petIcon(S.team[active]);
   if(S.balls[0]<3||Math.random()<.33){S.balls[0]+=2;text+='捡到 2 颗红白球！'}
   if(Math.random()<.26){S.berries++;text+='捡到甜心树果！'}
 }
 if(upgraded&&!sequence.length){text+='伙伴升级啦！';Sound.fx('level')}
 save();ending={who,text,thumb,sequence};showOutcome()
}
function showOutcome(){
 if(ending.sequence.length){
  evolution={...ending.sequence.shift(),start:time};scene('evolve');Sound.music(-1);Sound.fx('evolve');
  message('什么？！'+NAMES[evolution.from]+'的样子发生了变化！');return
 }
 scene('map');Sound.music(S.zone);
 talk(ending.who,ending.text,[['继续探索',field]],ending.thumb);ending=null
}
function morph(){
 let {from,to,shiny,start}=evolution,t=time-start,c=stage;
 P.rect(c,0,0,480,288,'#151338');
 for(let j=0;j<13;j++){
  let f=(t*.78+j*.081)%1,r=Math.floor(f*157);
  if(!r)continue;
  for(let k=0;k<40;k++){
    const a=k*.15708+j*.01+t*.31,x=240+Math.cos(a)*r*1.48,y=133+Math.sin(a)*r;
    P.rect(c,x,y,2,2,t>3?'#ffd550':j%2?'#627cfb':'#705ab9')
  }
 }
 const swap=t>3||t>1&&Math.floor((t-1)**2*3.1)%2;
 let n=swap?to:from;
 if(t<3.2&&t>2.95){P.rect(c,0,0,480,288,'#fffbd6')}
 Monsters.draw(c,n,240,126,Math.round(145+Math.sin(t*5)*5+(t>3?25:0)),t,{shiny,flash:t<3&&t>1&&!swap,silhouette:t<3&&!!swap});
 if(t>=3.1){
   if(!evolution.revealed){
     evolution.revealed=true;Sound.fx('level');Sound.cry(to);
     talk('进化成'+NAMES[to]+'了！','学会了新绝招「'+SKILLS[to]+'」！',[['太好了',showOutcome]])
   }
   for(let k=0;k<65;k++){
     const a=k*2.4,r=83+((time*51+k*37)%155);
     P.spark(c,240+r*Math.cos(a),128+r*.75*Math.sin(a),1+k%4,'#ffd744')
   }
 }
}
Object.assign(RPG,{commands,message,request,end});
let frameTime=0,lastPaint=0;
function frame(ts){
 const dt=frameTime?Math.min(.1,(ts-frameTime)/1000):0;frameTime=ts;
 if(!document.hidden){
   time+=dt;Sound.play();
   if(mode==='map'&&sub==='field'&&sheet.hidden&&!transition){
     if(keys&&time>=held){World.move(keys);held=time+.056}
     if(mode==='map'&&sub==='field')World.update(dt)
   }else if(mode==='battle'&&sheet.hidden)Battle.update(dt);
   if(ts-lastPaint>=1000/48||mode==='battle'){
    lastPaint=ts;
    if(mode==='start')drawCards(time);
    if(mode==='map')World.draw(stage,time);
    if(mode==='battle')Battle.draw(stage,time);
    if(mode==='evolve')morph()
   }
 }
 requestAnimationFrame(frame)
}
async function startGame(){
 Sound.setEnabled(S.sound);P.background();enableControls();starters();
 requestAnimationFrame(frame);
 try{
  await load();
  if(S.team.length){
    if(S.team.every(p=>p.hp<=0))healed();
    enter(S.zone,S.x,S.y)
  }
 }catch(e){$('warning').hidden=false;$('warning').textContent='无法启动，请检查题库文件。'+(e.message||'')}
}
startGame();
