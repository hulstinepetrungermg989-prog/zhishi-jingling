'use strict';
const $=id=>document.getElementById(id);
const P=Pixel,stage=P.ctx($('stage')),panel=$('panel'),sheet=$('sheet');
const NAMES=['小墨芽','诗韵狐','翰林青龙','小笔雀','妙语莺','锦绣凤凰','泡泡算','菱晶龟','星轨玄武','电火花','魔方狮','量子雷狼','字母喵','彩虹翼猫','星辰天马','小云朵','音符兔','极光独角兽'];
const SKILLS=['墨叶飞舞','诗风落叶','青龙卷轴','笔尖火星','金羽回旋','凤凰焰歌','泡泡连击','棱镜浪花','星轨潮汐','火花跳跳','魔方闪电','量子雷鸣','星星弹','彩虹风刃','天马流星','软云轻风','音符风暴','极光旋律'];
const ZONES=['绿茵书香村','晶石算术湖','彩虹风车镇','星辰冠军塔'],TRAINERS=['竹林夫子','齿轮博士','星光船长','星辰冠军'];
const BADGES=['书香徽章','晶石徽章','风车徽章','冠军勋章'],TYPES=['cn','math','en'],SUB={cn:'语文',math:'数学',en:'英语',mix:'综合'};
const subject=line=>TYPES[Math.floor(line/2)],id=p=>p.line*3+(p.lv>=10?2:p.lv>=5?1:0),nick=p=>(p.shiny?'闪光':'')+NAMES[id(p)];
const DB='study-spirits-v1',ADD=DB+'-questions';
function read(k,def){try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{$('warning').hidden=false;$('warning').textContent='浏览器没能保存，请检查存储空间或无痕模式。';return false}}
const S=Object.assign({zone:0,x:5,y:4,team:[],herd:[],dex:[],spark:[],seen:[],badges:[],visited:[0],open:[],berries:5,balls:[10,0,0],review:[],stats:null,limit:0,level:0,sound:true},read(DB,{}));
const save=()=>put(DB,S);
function today(){
 const d=new Date(),date=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
 if(S.stats?.date!==date){S.stats={date,cn:[0,0],math:[0,0],en:[0,0],fights:0,wrong:[]};save()}
 return S.stats
}
const seen=p=>{if(!S.seen.includes(id(p)))S.seen.push(id(p))};
function collect(p){
 seen(p);if(!S.dex.includes(id(p)))S.dex.push(id(p));
 if(p.shiny&&!S.spark.includes(id(p)))S.spark.push(id(p))
}
let mode='start',sub='',time=0,timer,dialogNext=null,locked=false,keys='',held=0,question=null,transition=0,evolution=null,ending=null,ready=false;
let bank=[],base=[],extras=[],decks={},lastQ='',mixed=[],lastShield='';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function setBank(list){
 extras=list;bank=[...new Map([...base,...list].map(q=>[q.id,q])).values()];decks={};mixed=[];
 S.review=S.review.filter(v=>bank.some(q=>q.id===v.id));save()
}
async function load(){
 let a;
 if(window.defaultBank)a=window.defaultBank;
 else if(location.protocol==='file:'){
  await new Promise((yes,no)=>{const el=document.createElement('script');el.src='js/default-bank.js';el.onload=yes;el.onerror=no;document.head.append(el)});a=window.defaultBank
 }else{const response=await fetch('data/questions.json',{cache:'no-store'});if(!response.ok)throw Error('没有读到题库');a=await response.json()}
 base=validateBank(a);
 for(const sub of TYPES)for(const lv of [1,2,3])if(!base.some(q=>q.subject===sub&&q.level===lv))throw Error(SUB[sub]+'第'+lv+'阶缺少题目');
 const own=read(ADD,[]);setBank(own.length?validateBank(own):[]);today();ready=true
}
function notice(text='',ms=1900){
 clearTimeout(timer);$('toast').textContent=text;if(text)timer=setTimeout(()=>$('toast').textContent='',ms)
}
function ico(name){return '<canvas aria-hidden="true" data-icon="'+name+'"></canvas>'}
function petIcon(p,mask=false){return '<canvas width="48" height="48" class="pet" data-id="'+id(p)+'" data-shiny="'+!!p.shiny+'" data-mask="'+!!mask+'"></canvas>'}
function decorate(root=document){
 P.symbols(root);
 for(let el of root.querySelectorAll('.pet')){const c=P.ctx(el);c.clearRect(0,0,48,48);Monsters.draw(c,+el.dataset.id,24,24,46,.3,{shiny:el.dataset.shiny==='true',silhouette:el.dataset.mask==='true'})}
 for(let el of root.querySelectorAll('canvas[data-badge]')){const c=P.ctx(el),k=+el.dataset.badge;P.badge(c,k,12,12,24,S.badges.includes(k))}
}
const medallion=k=>'<canvas width="24" height="24" data-badge="'+k+'"></canvas>';
function header(){
 $('location').innerHTML=ico('map')+ZONES[S.zone]+' <span class="tip">▼</span>';
 $('location').disabled=mode!=='map'||sub!=='field';
 $('medals').innerHTML=ZONES.map((_,i)=>medallion(i)).join('');
 $('medals').disabled=mode!=='map'||sub!=='field';
 $('parent').innerHTML=ico('gear');$('speaker').innerHTML=ico(S.sound?'speaker':'mute');
 $('speaker').setAttribute('aria-pressed',String(S.sound));decorate(document.querySelector('header'))
}
function scene(name){
 mode=name;$('game').dataset.screen=name;sub='';keys='';locked=false;notice();dialogNext=null;question=null;
 sheet.hidden=true;panel.textContent='';Sound.stop();header()
}
function setPanel(kind,html){
 sub=kind;keys='';panel.innerHTML=html;decorate(panel);
 for(let el of [$('location'),$('medals')])el.disabled=mode!=='map'||kind!=='field'
}
function message(text){
 setPanel('message','<div class="sceneMessage frame"></div>');panel.firstChild.textContent=text
}
function talk(who,text,buttons,thumb=''){
 setPanel('dialog','<div class="talk frame">'+thumb+'<div class="msg"><b></b><span></span></div><div class="line"></div></div>');
 panel.querySelector('.msg b').textContent=who;panel.querySelector('.msg span').textContent=text;
 const row=panel.querySelector('.line');
 dialogNext=buttons[0][1];
 buttons.forEach(([title,cb],i)=>{const btn=document.createElement('button');btn.className=i?'tab':'action';btn.textContent=title;btn.dataset.act=i;btn.onclick=()=>{Sound.fx('tap');cb()};row.append(btn)})
}
function starters(){
 scene('start');Sound.music(-1);
 $('cards').innerHTML=[0,2,4].map(line=>'<button class="card" data-line="'+line+'"><canvas class="art" width="120" height="96"></canvas><span class="type">'+ico(subject(line))+SUB[subject(line)]+'系</span><span class="label">'+NAMES[line*3]+'</span><span class="pick">'+ico('arrow')+'选它出发</span></button>').join('');
 decorate($('cards'));P.logo();P.ctx($('mobileLogo')).drawImage($('logo'),0,0);
 for(let btn of $('cards').children){
  btn.onclick=()=>{
   if(!ready)return notice('题库正在准备，请稍等');
   if(S.team.length)return;
   const p=Battle.make(+btn.dataset.line,1,false);S.team.push(p);collect(p);save();
   Sound.unlock();enter(0);Sound.cry(id(p));notice(nick(p)+'加入了小队！')
  }
 }
}
function drawCards(t){
 const doc=P.ctx($('doctor'));doc.clearRect(0,0,58,58);World.person(doc,'doctor',29,29,55,t);
 for(let el of $('cards').children){
  let k=+el.dataset.line/2,c=P.ctx(el.querySelector('.art'));
  const cols=[['#f3ffab','#b9f588','#80d780','#4db66a','#306f55','#84ca52'],['#d7faff','#92e9fd','#5bc9f4','#3a95de','#315d9f','#6dcaff'],['#fff1be','#ffde8a','#ffbc79','#f28a6f','#90455c','#ffae54']][k];
  const r=P.rand(k*83+75);
  for(let i=0;i<6;i++)P.rect(c,0,i*17,120,17,cols[Math.min(2,Math.floor(i*.55))]);
  for(let i=0;i<16;i++){
    let x=r()*116,h=10+r()*28;
    for(let j=0;j<h;j++){
      let w=Math.floor(j*(k===1?.35:.85));P.rect(c,x-w,83-h+j,w*2+1,2,cols[3]);P.rect(c,x-w,83-h+j,w,1,cols[2])
    }
  }
  for(let x=0;x<120;x+=4){let h=6+Math.floor(r()*15);P.rect(c,x,95-h,5,h+1,cols[4]);P.rect(c,x+1,95-h,2,7,cols[3])}
  for(let i=0;i<21;i++){let a=r()*120,h=95-r()*15;P.rect(c,a,h,3,1,cols[5]);if(i%4===0)P.spark(c,a,h-3,1,'#fff9d2')}
  P.ellipse(c,60,82,39,10,cols[4]);P.ellipse(c,60,79,39,10,cols[5]);P.ellipse(c,60,77,39,9,cols[0]);P.ellipse(c,60,77,33,7,cols[1]);P.ellipse(c,60,77,21,4,cols[3]);
  for(let [x,y,i] of [[101,17,0],[88,34,1],[19,50,2],[100,61,3]])P.spark(c,x,y,2+Math.round(Math.sin(t*3+i)),'#ffffdc');
  Monsters.draw(c,k*6,60,49+Math.round(Math.sin(t*2+k)*1.1),64,t+k)
 }
}
function healed(){
 for(let p of [...S.team,...S.herd])p.hp=Battle.maxHP(p);
 save()
}
function enter(zone,x,y){
 if(zone<0||zone>3)return;
 if(zone>0&&!Array.from({length:zone},(_,i)=>i).every(i=>S.badges.includes(i)))return notice('先赢得'+BADGES[zone-1]+'吧');
 if(!S.visited.includes(zone))S.visited.push(zone);
 S.zone=zone;World.enter(zone,x,y);Object.assign(S,World.pos());save();
 scene('map');Sound.music(zone);field()
}
function field(){
 sub='field';dialogNext=null;
 const goal=S.badges.includes(S.zone)?S.zone===3?'星辰冠军，继续收集精灵吧':'沿右边的箭头去'+ZONES[S.zone+1]:'去草丛找精灵，或挑战'+TRAINERS[S.zone];
 const p=S.team.find(p=>p.hp>0)||S.team[0];
 setPanel('field','<div class="mapPanel frame"><div id="mapHint"><b>'+nick(p)+'　Lv.'+p.lv+'</b>'+goal+'</div>'+
 '<div class="dpad"><span></span><button aria-label="上" data-dir="up" class="key">▲</button><span></span><button aria-label="左" data-dir="left" class="key">◀</button><span class="key mid"></span><button aria-label="右" data-dir="right" class="key">▶</button><span></span><button aria-label="下" data-dir="down" class="key">▼</button></div>'+
 '<div class="navMenu">'+[['team','ball','小队'],['dex','dex','图鉴'],['bag','bag','背包'],['card','shield','徽章']].map(a=>'<button class="tab" data-page="'+a[0]+'">'+ico(a[1])+a[2]+'</button>').join('')+'</div><button class="actkey" aria-label="互动">A</button></div>');
 for(let b of panel.querySelectorAll('[data-page]'))b.onclick=()=>openPage(b.dataset.page);
 for(let b of panel.querySelectorAll('[data-dir]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.dir)};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys=''}
 }
 panel.querySelector('.actkey').onclick=act
}
function worldEvent(type,d){
 if(type==='move'){Object.assign(S,World.pos());save();return}
 keys='';Object.assign(S,World.pos());save();
 if(type==='exit'){
  if(d.to>S.zone&&!S.badges.includes(S.zone))return notice('先去道馆赢得'+BADGES[S.zone]);
  enter(d.to,d.to>S.zone?1:13,4);Sound.fx('switch');notice('到达'+ZONES[d.to])
 }else if(type==='npc'){
  Sound.fx('tap');talk(d.name,d.text,[['知道了',field]])
 }else if(type==='heal'){
  healed();Sound.fx('heal');talk('治疗站','伙伴们的体力都恢复啦！',[['出发',field]],ico('heart'))
 }else if(type==='chest'){
  if(S.open.includes(d.key))return notice('这个宝箱已经打开啦');
  S.open.push(d.key);S.balls[0]+=5;S.berries+=3;if(S.zone>1)S.balls[2]++;save();Sound.fx('chest');
  talk('发现宝箱','拿到 5 颗红白球、3 颗甜心树果'+(S.zone>1?'和 1 颗大师球':'')+'！',[['收好',field]],ico('chest'))
 }else if(type==='gym'){
   const n=S.zone,subject=n===3?'三科综合':SUB[TYPES[n]]+'道馆';
   talk(TRAINERS[n],subject+'挑战！我有 '+(n<2?2:3)+' 只精灵，最后一只会用错题护盾。',[['挑战',()=>startFight({zone:n,gym:true})],['先练练',field]],medallion(n))
 }else if(type==='wild')startFight({zone:S.zone,gym:false,line:d.line,shiny:d.shiny})
}
function startFight(args){
 if(transition>0)return;
 if(S.limit&&today().fights>=S.limit){talk('护眼时间','今天已经挑战了 '+S.limit+' 场。让眼睛休息一下，明天再来吧！',[['回地图',field]]);return}
 today().fights++;save();keys='';transition=.64;locked=true;
 $('curtain').classList.add('wipe');Sound.fx('switch');
 setTimeout(()=>{
   scene('battle');Sound.music(args.gym?5:4);Battle.start(args)
 },305);
 setTimeout(()=>{$('curtain').classList.remove('wipe');transition=0},660)
}
function act(){if(mode==='map'&&sub==='field'&&sheet.hidden&&!transition){if(World.act()===false)notice('靠近伙伴、宝箱或门口再按 A')}} 
function press(dir){
 if(mode!=='map'||sub!=='field'||!sheet.hidden||transition)return;
 keys=dir;held=time+.19;World.move(dir)
}
function cry(id){Sound.cry(id)}
window.RPG={state:S,names:NAMES,skills:SKILLS,id,subject,save,worldEvent,seen,icon:P.icon,cry,sfx:Sound.fx};
