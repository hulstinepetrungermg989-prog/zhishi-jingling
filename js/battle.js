/* 知识精灵大冒险 — 逐回合结算与 480 × 288 像素舞台。
 * 选择指令只提交答题请求，直到答题回调才扣道具、交换伙伴或决定伤害。
 * 每段动画的命中点只结算一次，低帧率也不会漏判反击、护盾和投球摇动。
 */
(() => {
  'use strict';
  const W=480, H=288, PI=Math.PI, round=Math.round, min=Math.min, max=Math.max;
  const clamp=(n,a=0,b=1)=>max(a,min(b,n));
  const stage=lv=>lv>=10?2:lv>=5?1:0;
  const maxHP=p=>40+p.lv*4+stage(p.lv)*4+[1,0,3,1,0,2][p.line];
  const expNeed=p=>18+p.lv*4;
  function make(line,lv=1,shiny=false){
    const p={line,lv,hp:1,xp:0,shiny:!!shiny};
    p.hp=maxHP(p);
    return p
  }
  const lineup=[
    [[1,3],[0,5]], [[3,4],[2,7]], [[5,4],[4,7],[5,10]], [[1,8],[3,10],[4,12]]
  ];
  const regions=['cn','math','en','mix'];
  const trainer=['竹林夫子','齿轮博士','星光船长','星辰冠军'];
  const ballNames=['红白球','超级球','大师球'];
  const advantageous=(a,b)=>(Math.floor(a.line/2)+1)%3===Math.floor(b.line/2);
  const id=p=>RPG.id(p), petName=p=>RPG.names[id(p)], moveName=p=>RPG.skills[id(p)];
  const team=()=>RPG.state.team;
  let state=null;
  const ally=()=>team()[state.active], foe=()=>state.foes[state.foeIndex];
  function info(){
    if(!state)return null;
    const {zone,gym,active,foeIndex,shield,busy,turn}=state;
    return {ally:ally(),enemy:foe(),active,gym,zone,shield,busy,turn,foeIndex,foeCount:state.foes.length}
  }
  function start({zone=0,gym=false,line,shiny=false}={}){
    const pool=lineup[zone];
    const wildLine=Number.isInteger(line)?line:Math.floor(Math.random()*2)+(zone===3?Math.floor(Math.random()*3):zone)*2;
    const wildLevel=[1,3,5,7][zone]+Math.floor(Math.random()*[3,4,4,5][zone]);
    const foes=gym?pool.map(([n,lv])=>make(n,lv)): [make(wildLine,wildLevel,shiny)];
    const active=team().findIndex(p=>p.hp>0);
    state={zone,gym:!!gym,foes,active:max(0,active),foeIndex:0,turn:1,busy:false,
      shield:false,shieldUsed:false,misses:0,guard:false,participants:new Set([max(0,active)]),
      foeTurn:0,action:null,animation:null,health:[0,foes[0].hp],intro:.25,ended:false};
    if(active<0)return finish('lose');
    state.health[0]=ally().hp;
    RPG.seen(foe());RPG.cry(id(foe()));
    const intro=gym?trainer[zone]+'派出了'+petName(foe())+'！':(foe().shiny?'闪光':'野生')+petName(foe())+'出现了！';
    RPG.commands(intro)
  }
  function finish(result){
    if(state.ended)return;
    const {foes,gym,zone,active,participants}=state;
    state.ended=true;state.busy=true;state.action=null;state.animation=null;
    const caught=result==='caught'?make(foe().line,foe().lv,foe().shiny):null;
    const exp=result==='win'?foes.reduce((sum,p)=>sum+12+2*p.lv,0):caught?9+2*caught.lv:0;
    if(result==='win')RPG.sfx('win');
    if(result==='lose')RPG.sfx('lose');
    RPG.end({result,caught,exp,zone,gym,active,participants:[...participants]})
  }
  function ask(action,index=0){
    state.busy=true;state.action={action,index};
    const special=action==='skill',shield=action==='shield';
    const subject=special?RPG.subject(ally().line):regions[state.zone];
    const level=special?(state.zone>=2?3:2):action==='basic'?1:min(3,state.zone+1);
    RPG.request({subject,level,shield,action});
    return true
  }
  function reject(text){RPG.commands(text);return false}
  function choose(action,index=0){
    if(!state||state.busy||state.ended)return false;
    if(state.shield)return ask('shield');
    if(action==='run'){
      if(state.gym)return reject('道馆切磋要坚持到最后哦');
      RPG.sfx('flee');animate('escape',.38,'暂时离开草丛。',{},()=>finish('run'));return true
    }
    if(action==='ball'){
      if(state.gym)return reject('馆主的精灵已经有伙伴啦');
      if(![0,1,2].includes(index)||!(RPG.state.balls[index]>0))return reject('这颗球用完了，找找宝箱吧');
    }else if(action==='berry'){
      if(!(RPG.state.berries>0))return reject('没有树果了，找找宝箱吧');
      if(ally().hp>=maxHP(ally()))return reject('体力满满，树果留着下次用吧');
    }else if(action==='switch'){
      if(index===state.active)return reject('它已经在场上啦');
      if(!Number.isInteger(index)||!team()[index]||team()[index].hp<=0)return reject('这位伙伴要先去治疗站休息');
    }else if(action!=='basic'&&action!=='skill')return false;
    return ask(action,index)
  }
  function animate(kind,length,text,details,done){
    state.busy=true;
    state.animation={kind,length,age:0,...details,done};
    RPG.message(text)
  }
  function nextTurn(){
    state.turn++;state.busy=false;state.animation=null;
    RPG.save();
    if(state.shield)return ask('shield');
    let line=petName(ally())+'，下一招用什么？';
    if(foe().hp/maxHP(foe())<=.24&&!state.gym)line='体力不多了，快投球！';
    else if(ally().hp<maxHP(ally())*.3)line='体力不多了，试试树果或换伙伴吧';
    else if(state.guard)line='勇气护盾帮你减轻伤害！';
    else if(advantageous(ally(),foe()))line='属性有利，试试'+moveName(ally())+'！';
    else if(nextSpecial())line=petName(foe())+'准备使出'+moveName(foe())+'！';
    RPG.commands(line)
  }
  const nextSpecial=()=>state.foeTurn%2===1 || (state.zone===3&&state.foeTurn%3===2);
  function afterCounter(){
    if(ally().hp>0)return nextTurn();
    animate('allyDown',.42,petName(ally())+'累了，先休息一下。',{},()=>{
      const next=team().findIndex(p=>p.hp>0);
      if(next<0)return finish('lose');
      swap(next,true)
    })
  }
  function counter(gentle=false,guarded=false){
    const special=!gentle&&nextSpecial(),src=foe(),dst=ally();
    state.foeTurn++;
    let dmg=gentle?5:3+Math.ceil(src.lv*.46)+(special?2:0);
    if(special&&advantageous(src,dst))dmg=round(dmg*1.3);
    if(!gentle&&src.line===3&&special)dmg+=1;
    if(guarded)dmg=round(dmg*.4);
    if(state.guard)dmg=round(dmg*.4);
    if(gentle)dmg=min(dmg,max(0,dst.hp-1));
    const label=gentle?'轻碰':special?moveName(src):'轻撞';
    const text=state.guard?'勇气护盾抵挡了六成伤害！':petName(src)+'使出'+label+'！';
    const action={defender:0,element:special?src.line:-1,impact:special?.47:.29,
      feedback:state.guard||guarded?'护盾减伤':'',amount:dmg,
      onImpact:()=>{
        dst.hp=max(0,dst.hp-dmg);
        if(special&&src.line===0)src.hp=min(maxHP(src),src.hp+2);
        RPG.sfx('hit')
      }};
    if(special)RPG.sfx('skill');
    animate('attack',special?.96:.72,text,action,()=>{
      if(!gentle)state.guard=false;
      afterCounter()
    })
  }
  function defeated(){
    animate('enemyDown',.43,petName(foe())+'退场了！',{},()=>{
      if(state.foeIndex+1===state.foes.length)return finish('win');
      state.foeIndex++;state.foeTurn=0;state.health[1]=foe().hp;
      RPG.cry(id(foe()));RPG.seen(foe());
      animate('arrive',.6,trainer[state.zone]+'派出'+petName(foe())+'！',{},nextTurn)
    })
  }
  function attack(action,fast){
    const src=ally(),dst=foe(),bond=action==='shield',special=action==='skill';
    const crit=action==='basic'&&fast,strong=special&&advantageous(src,dst);
    const damage=bond?Math.ceil(maxHP(dst)*.41+src.lv*.5):
      special?round((19+2*src.lv+stage(src.lv)*2)*(strong?1.6:1)):
      round((12+2*src.lv)*(crit?1.4:1));
    const title=bond?'羁绊必杀技':special?moveName(src):'勇气冲撞';
    const feedback=bond?'羁绊破盾！':strong?'效果拔群！':crit?'会心一击！':'';
    const ace=state.gym&&state.foeIndex===state.foes.length-1;
    let left=max(0,dst.hp-damage);
    // 馆主的第一轮必有还手空间，王牌进入护盾前至少经历两次攻击。
    if(state.gym&&dst.hp===maxHP(dst))left=max(left,Math.ceil(maxHP(dst)*(ace?.54:.21)));
    const trigger=ace&&!state.shieldUsed&&!bond&&left*2<maxHP(dst);
    if(trigger)left=max(left,Math.ceil(maxHP(dst)*.18));
    if(bond)RPG.sfx('break');else if(special)RPG.sfx('skill');
    const details={defender:1,element:bond?6:special?src.line:-1,impact:bond?.68:special?.49:.29,
      feedback,amount:dst.hp-left,onImpact:()=>{
        dst.hp=left;
        if(bond)state.shield=false;
        if(special&&src.line===0)src.hp=min(maxHP(src),src.hp+3);
        RPG.sfx('hit')
      }};
    animate('attack',bond?1.36:special?1.07:.81,petName(src)+'使出'+title+'！',details,()=>{
      if(dst.hp<=0)return defeated();
      if(trigger){
        state.shieldUsed=true;state.shield=true;
        RPG.sfx('shield');
        animate('shield',.88,'错题护盾出现了，答对就能破盾！',{},nextTurn)
      }else counter(false,special&&(src.line===2||src.line===5))
    })
  }
  function catchRate(index,p=foe()){
    if(index===2)return 1;
    const ratio=p.hp/maxHP(p);
    if(ratio<=.24)return index===1?.999:.985;
    return min(index===1?.994:.963,.41+.72*Math.pow(1-ratio,.78)+(index?.235:0)-(p.shiny?.07:0))
  }
  function capture(index){
    RPG.state.balls[index]--;RPG.save();
    const success=Math.random()<catchRate(index);
    RPG.sfx('throw');
    animate('ball',success?3.42:2.98,ballNames[index]+'，去吧！',{index,success},()=>{
      if(success)return finish('caught');
      counter()
    })
  }
  function swap(index,forced=false){
    const name=petName(team()[index]);
    RPG.sfx('switch');
    animate('swap',.7,'上吧，'+name+'！',{impact:.31,onImpact:()=>{
      state.active=index;state.participants.add(index);
      state.health[0]=ally().hp;RPG.cry(id(ally()))
    }},forced?nextTurn:()=>counter(false,true))
  }
  function heal(){
    RPG.state.berries--;RPG.save();
    const p=ally(),gain=min(maxHP(p)-p.hp,Math.ceil(maxHP(p)*.58));
    RPG.sfx('heal');
    animate('berry',.88,'甜心树果恢复了 '+gain+' 点体力！',{impact:.31,gain,onImpact:()=>{
      p.hp+=gain;RPG.save()
    }},()=>counter())
  }
  function answer(ok,fast=false){
    if(!state?.action||state.ended||state.animation)return false;
    const {action,index}=state.action;
    state.action=null;
    if(!ok){
      state.misses++;
      if(state.misses>=2)state.guard=true;
      RPG.sfx('miss');
      animate('miss',.45,state.guard?'勇气护盾亮起来了！':'差一点，再来试试！',{},()=>counter(true));
      return true
    }
    state.misses=0;
    if(action==='berry')heal();
    else if(action==='ball')capture(index);
    else if(action==='switch')swap(index);
    else attack(action,fast);
    return true
  }
  function tick(a,from,to){
    if(a.onImpact&&from<a.impact&&to>=a.impact)a.onImpact();
    if(a.kind==='ball'){
      for(const beat of [1.16,1.55,1.94]){
        if(from<beat&&to>=beat)RPG.sfx('shake')
      }
      if(from<2.35&&to>=2.35){
        RPG.sfx(a.success?'catch':'miss');
        RPG.message(a.success?'收服成功！欢迎你，'+petName(foe())+'！':petName(foe())+'蹦出来了，稍后再试！')
      }
    }
  }
  function update(dt){
    if(!state||state.ended||dt<=0)return;
    state.intro=max(0,state.intro-dt);
    while(dt>0&&!state.ended){
      const a=state.animation,step=a?min(dt,max(0,a.length-a.age)):dt;
      if(a){const from=a.age;a.age+=step;tick(a,from,a.age)}
      for(let j=0;j<2;j++){
        const target=j?foe().hp:ally().hp;
        state.health[j]+=clamp(target-state.health[j],-step*210,step*210)
      }
      dt-=step;
      if(!a||a.age<a.length-.000001)break;
      state.animation=null;
      a.done()
    }
  }

  // 点阵画布。坐标在写入前对齐物理像素，背景按区域预绘一次。
  const ink='#1c2745',cream='#fffaca';
  function rect(c,x,y,w,h,col){
    if(w<=0||h<=0)return;
    c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(c,x1,y1,x2,y2,col,w=1){
    const n=max(1,Math.ceil(max(Math.abs(x2-x1),Math.abs(y2-y1))));
    c.fillStyle=col;
    for(let i=0;i<=n;i++)c.fillRect(round(x1+(x2-x1)*i/n),round(y1+(y2-y1)*i/n),w,w)
  }
  function oval(c,x,y,rx,ry,col){
    rx=round(rx);ry=round(ry);if(rx<=0||ry<=0)return;
    c.fillStyle=col;
    for(let j=-ry;j<=ry;j++){
      const r=round(rx*Math.sqrt(1-j*j/((ry+.3)*(ry+.3))));
      c.fillRect(round(x-r),round(y+j),r*2+1,1)
    }
  }
  function poly(c,pts,col){
    let y1=1000,y2=-1000;
    for(let i=1;i<pts.length;i+=2){y1=min(y1,pts[i]);y2=max(y2,pts[i])}
    c.fillStyle=col;
    for(let y=Math.ceil(y1);y<y2;y++){
      const hits=[];
      for(let i=0;i<pts.length;i+=2){
        const j=(i+2)%pts.length;
        if((pts[i+1]>y)===(pts[j+1]>y))continue;
        hits.push(round(pts[i]+(pts[j]-pts[i])*(y-pts[i+1])/(pts[j+1]-pts[i+1])))
      }
      hits.sort((a,b)=>a-b);
      for(let j=1;j<hits.length;j+=2)c.fillRect(hits[j-1],y,hits[j]-hits[j-1],1)
    }
  }
  function sprite(c,matrix,palette,x,y,s=1){
    const left=round(x-matrix[0].length*s/2),top=round(y-matrix.length*s/2);
    for(let j=0;j<matrix.length;j++)for(let i=0;i<matrix[j].length;i++){
      const col=palette[matrix[j][i]];if(col)rect(c,left+i*s,top+j*s,s,s,col)
    }
  }
  const petal=['..11..','.1211.','113311','132231','.1111.','..4...','..44..'];
  const gleam=['...1...','...2...','..121..','1223221','..121..','...2...','...1...'];
  const leaves=['.11.....','1221.11.','.1221221','..12221.','...11...'];
  const plant=['1......1','21.11.12','12122121','.122221.','..1111..'];
  const shard=['....1....','...131...','..13321..','.133221..','.132241..','.132241..','.122241..','..1241...','...11....'];
  const stars=(c,x,y,s=1,col='#ffd038')=>sprite(c,gleam,['',col,'#fffb94','#fff'],x,y,s);
  const paths=[
    ['#51b6eb','#88dff2','#daf6ee','#87d5be','#5ab999','#308878','#277461','#42a759','#8ad657','#c8f577','#fff3a0'],
    ['#478dd6','#7fd2f0','#d1f8fe','#859fd2','#5476af','#2e6497','#266393','#309ecb','#64d5df','#a5fff1','#edffff'],
    ['#6bb0e7','#b2e8f3','#fff6cd','#dfbd88','#b2af6e','#798d54','#727144','#adac3e','#f2d45d','#ffec7b','#fff3b0'],
    ['#222150','#44327e','#ff99c5','#8667aa','#614e91','#3e3471','#36255e','#514181','#7562a5','#a89ad9','#efd5ff']
  ];
  const platforms=[
    ['#27664f','#43834b','#75b635','#c5f365','#f7ffaf','#a1d943'],
    ['#194974','#3367b1','#5384ed','#aaeeff','#ffffff','#71cde9'],
    ['#7e4d30','#b37539','#e5a94a','#fff083','#fff9bd','#ffd653'],
    ['#302050','#583d8d','#9a66d0','#d6a2e4','#faf9ff','#ae83d8']
  ];
  const sceneries=new Map();
  function sky(c,z,rng,p){
    // 细分色阶与两层远山，留出中央技能动线。
    for(let i=0;i<12;i++){
      const a=i<6?p[0]:p[1],b=i<6?p[1]:p[2],q=i%6/6;
      const rgb=[1,3,5].map(j=>round(parseInt(a.slice(j,j+2),16)*(1-q)+parseInt(b.slice(j,j+2),16)*q));
      rect(c,0,i*8,W,9,'rgb('+rgb.join(',')+')')
    }
    if(z===3){
      for(let i=0;i<86;i++){
        const x=rng(W),y=rng(70);
        if(i%11===0)stars(c,x,y,1,'#a597ff');else rect(c,x,y,1+rng(2),1,'#f5f4ff')
      }
      oval(c,257,34,22,22,'#fffbc5');oval(c,267,25,21,20,'#383071');
      line(c,315,17,287,26,'#e3e7ff');line(c,312,17,294,23,'#fbf6ff',2)
    }else{
      const meteor=(x,y,r)=>{oval(c,x,y,r,r,'#c7ecfa');oval(c,x,y-2,r,r,'#fffef3')};
      for(let i=0;i<8;i++){
        const x=i*69+rng(17)-23,y=10+rng(46);
        meteor(x,y,6);meteor(x+17,y-5,11);meteor(x+9,y-2,7);meteor(x+28,y-1,7);meteor(x+37,y+1,4);
        rect(c,x-17,y+2,68,4,'#fffef3');rect(c,x-6,y+6,52,2,'#d0f4ff')
      }
    }
    for(let i=0;i<2;i++){
      for(let x=-40;x<W+32;x+=34+rng(62)){
        const h=18+rng(i?26:38),r=30+rng(55),y=94-h+i*10;
        if(z===0||z===2){
          oval(c,x,99+i*15,r,h+(i?14:3),p[3+i]);
          for(let k=0;k<7;k++)rect(c,x-r/3+rng(16),y+8+rng(7),4+rng(8),2,i?'#83c884':p[2])
        }else{
          poly(c,[x-r,106,x,y,x+r*.74,99,x+r,112],p[3+i]);
          poly(c,[x,y,x+r*.74,99,x-r*.1,101,x+r*.03,79],p[4+i]);
          if(z===1)poly(c,[x-r*.38,y+(106-y)*.38,x,y,x+r*.23,y+(99-y)*.31,x+6,y+9,x-1,y+16,x-6,y+10],'#c2edff')
        }
      }
    }
  }
  function tree(c,x,y,r,z,rng){
    const p=z===2?['#7a5f3d','#9b8f3e','#b2bf44','#d6e251','#ffe171']:['#285357','#347c4d','#55ac4c','#91db4b','#d6ed70'];
    rect(c,x-4,y-r,8,r+1,'#5b5141');rect(c,x-2,y-r,4,r,'#a77340');
    const k=y-round(r*1.6);
    for(let [u,v,f] of [[0,.14,1],[-.55,.22,.59],[.55,.21,.54],[.08,-.44,.74]]){
      let cx=x+round(u*r),cy=k+round(v*r),rr=round(f*r);
      oval(c,cx,cy,rr+1,rr,p[0]);oval(c,cx,cy-1,rr-1,rr-2,p[1]);
      oval(c,cx-1,cy-.24*rr,rr-2,rr*.64,p[2]);
      oval(c,cx-rr*.14,cy-.5*rr,rr*.73,rr*.37,p[3]);
      for(let i=0;i<10;i++){
        const u=cx+rng(rr)-rr*.65,v=cy+rng(rr)-rr*.6;
        rect(c,u,v,3+rng(5),2,i%2?p[3]:p[4]);rect(c,u+1,v+2,2+rng(3),1,p[2])
      }
    }
  }
  function platform(c,x,y,rx,ry,z,rng){
    const [outline,shadow,side,top,rim,grit]=platforms[z];
    oval(c,x,y+9,rx+5,ry,paths[z][7]);oval(c,x,y+7,rx+2,ry+1,outline);
    oval(c,x,y+6,rx+1,ry,shadow);oval(c,x,y+4,rx,ry,side);
    for(let j=-rx+2;j<rx;j+=5+rng(10)){
      const d=ry*Math.sqrt(1-j*j/(rx*rx));
      rect(c,x+j,y+d+3,4+rng(4),2,shadow)
    }
    oval(c,x,y,rx+1,ry+1,outline);oval(c,x,y,rx,ry,rim);
    oval(c,x,y,rx-4,ry-2,grit);oval(c,x,y+1,rx-12,ry-5,top);
    for(let i=0;i<88;i++){
      const a=rng(628)/100,r=.55+rng(34)*.01;
      rect(c,x+Math.cos(a)*r*(rx-4),y+Math.sin(a)*r*(ry-2),2+rng(5),1+rng(2),i%3?grit:rim)
    }
    for(let j of [-1,1]){
      for(let i=0;i<5;i++){
        const px=x+j*(rx-9-rng(17)),py=y+rng(11)-5;
        if(z===0||z===2){
          sprite(c,i%2?plant:leaves,['',outline,side],px,py);
          if(i===3)sprite(c,petal,['','#fffce2','#ffe031','#e68b27',shadow],px,py-3)
        }else if(i%3===0)sprite(c,shard,['',outline,side,rim,shadow],px,py-4)
      }
    }
  }
  function scenery(z,gym){
    const key=z+(gym?4:0);
    if(sceneries.has(key))return sceneries.get(key);
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    let n=156+z*2483;
    const rng=m=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296*m)|0;
    const p=paths[z];sky(c,z,rng,p);
    for(let i=0;i<2;i++){
      for(let x=-18;x<W+14;x+=6+rng(7)){
        const r=6+rng(11),y=97+i*8;
        if(z===0||z===2){
          oval(c,x,y,r,r,p[5+i]);oval(c,x-1,y-3,r-2,r-3,p[4+i]);oval(c,x-2,y-r+2,r*.46,2,p[3+i])
        }else if(z===1){
          poly(c,[x-7,y+5,x,y-r-3,x+8,y+5],p[5+i]);
          poly(c,[x-5,y,x,y-r,x+1,y],p[4+i])
        }else{
          rect(c,x,y-r*2,8,r*2,p[5+i]);rect(c,x+2,y-r*2+2,4,r*2-2,p[4+i]);
          poly(c,[x-2,y-r*2,x+4,y-r*2-11,x+10,y-r*2],p[5+i])
        }
      }
    }
    rect(c,0,101,480,190,p[8]);rect(c,0,101,480,8,p[7]);rect(c,0,109,480,2,p[9]);
    for(let i=0;i<760;i++){
      const x=rng(W),y=103+rng(184);
      if(z===3||z===1)rect(c,x,y,3+rng(23),1+rng(2),p[rng(3)+7]);
      else if(i%11===0)sprite(c,leaves,['',p[7],p[9]],x,y);
      else rect(c,x,y,2+rng(7),1+rng(2),p[rng(3)===2?7:9])
    }
    if(z===1){
      for(let i=0;i<75;i++){
        let x=rng(480),y=113+rng(173);
        rect(c,x,y,3+rng(17),1,'#d1f9ff');rect(c,x+4,y-1,5,1,'#a7ebff')
      }
      for(let j=0;j<11;j++)sprite(c,shard,['','#3257a0','#3fb6e4','#bffeff','#726ecc'],rng(W),92+rng(11),1+rng(3))
    }
    if(z===2){
      for(let j=0;j<125;j++)sprite(c,petal,['',j%2?'#fffcba':'#ff9749','#fed138','#d88e27','#849736'],rng(W),103+rng(80),1);
      // 半透明分色彩虹的每条弧线都落在同一像素网格。
      c.globalAlpha=.66;
      const colors=['#fa7688','#ffa548','#ffee75','#8beb8a','#61ceea','#917eea'];
      for(let i=0;i<6;i++)for(let x=0;x<146;x++){
        const y=75-round(Math.sqrt(max(0,78*78-(x-73)**2))*.82)+i*3;
        rect(c,175+x,y,1,4,colors[i])
      }
      c.globalAlpha=1
    }
    if(z===3){
      for(let i=-8;i<9;i++)line(c,240+i*29,104,240+i*78,287,p[7],1);
      for(const y of [111,124,143,171,215,278]){
        rect(c,0,y,480,1,p[6]);rect(c,0,y+1,480,1,p[9])
      }
      for(let j=0;j<32;j++)stars(c,rng(W),109+rng(172),1,'#b8c7fb')
    }
    for(let j of [-1,1]){
      const x=j<0?12:468;
      if(z===0||z===2){
        tree(c,x,107,32,z,rng);
        if(j<0)tree(c,x+25,113,17,z,rng)
      }
      if(z===1||z===3){
        const colors=z===1?['','#304679','#488bdb','#b5fffe','#7045bc']:['','#47327f','#b69bea','#fffde3','#8053bd'];
        sprite(c,shard,colors,x,82,6);sprite(c,shard,colors,x-j*21,97,3);
        for(let i=0;i<5;i++)sprite(c,shard,colors,x-j*rng(28),103+rng(7),1+rng(2))
      }
      if(gym){
        const cx=j<0?38:452,yy=105;
        rect(c,cx-2,yy-79,5,80,'#513b53');rect(c,cx-1,yy-79,2,79,'#edb659');
        const color=['#218057','#355fc1','#ae4a90','#603295'][z];
        poly(c,[cx-13,yy-77,cx+13,yy-77,cx+13,yy-35,cx,yy-26,cx-13,yy-35],ink);
        poly(c,[cx-11,yy-75,cx+11,yy-75,cx+11,yy-36,cx,yy-29,cx-11,yy-36],'#ffdd79');
        poly(c,[cx-9,yy-74,cx+9,yy-74,cx+9,yy-38,cx,yy-32,cx-9,yy-38],color);
        rect(c,cx-16,yy-79,32,4,ink);rect(c,cx-15,yy-78,30,2,'#ffdf89');
        stars(c,cx,yy-55,2)
      }
    }
    for(let i=0;i<46;i++){
      const x=rng(W),y=274+rng(21);
      if(z===0||z===2){
        sprite(c,plant,['',p[6],p[7]],x,y,2+rng(2));
        if(i%4===0)sprite(c,petal,['','#fff7b2','#feb529','#ce651e',p[7]],x,y-7,2)
      }else sprite(c,shard,['',p[6],p[9],p[10],p[7]],x,y,1+rng(3))
    }
    platform(c,358,139,98,16,z,rng);
    platform(c,118,241,118,23,z,rng);
    sceneries.set(key,canvas);
    return canvas
  }

  // 5×7 点阵数字，不依赖外部字体。
  const bitmap={
    '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],
    '3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,17,14],
    '6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],
    '9':[14,17,17,15,1,2,12],'/':[1,1,2,4,8,16,16],'.':[0,0,0,0,0,12,12],
    'L':[16,16,16,16,16,16,31],'v':[0,0,17,17,17,10,4],'H':[17,17,17,31,17,17,17],
    'P':[30,17,17,30,16,16,16],'E':[31,16,16,30,16,16,31],'X':[17,17,10,4,10,17,17]
  };
  function small(c,t,x,y,s,color){
    for(const v of String(t)){
      (bitmap[v]||[]).forEach((bits,i)=>{
        for(let j=0;j<5;j++)if(bits&(16>>j))rect(c,x+j*s,y+i*s,s,s,color)
      });
      x+=6*s
    }
  }
  function label(c,t,x,y,size,color,stroke=false,align='center'){
    c.save();c.font='900 '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
    c.textAlign=align;c.textBaseline='middle';
    if(stroke){
      c.fillStyle=ink;
      for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)if(Math.abs(u)+Math.abs(v)<4)c.fillText(t,round(x)+u,round(y)+v)
    }
    c.fillStyle=color;c.fillText(t,round(x),round(y));c.restore()
  }
  function windowFrame(c,x,y,w,h,side){
    // 双层嵌边和切角，生命槽与等级保持独立对齐。
    function layer(x,y,w,h,col,cut){
      const d=side?3:cut,e=side?cut:3;
      poly(c,[x+d,y,x+w-e,y,x+w,y+e,x+w,y+h-d,x+w-d,y+h,x+e,y+h,x,y+h-e,x,y+d],col)
    }
    layer(x+2,y+4,w,h,'#20345181',13);
    layer(x,y,w,h,ink,13);
    layer(x+2,y+2,w-4,h-4,'#597082',11);
    layer(x+3,y+3,w-6,h-6,'#f7ffdf',10);
    layer(x+5,y+5,w-10,h-10,'#fcf8dc',8);
    rect(c,x+12,y+h-6,w-24,3,'#decc9d');
    rect(c,x+13,y+3,w-27,2,'#fffef7')
  }
  function status(c,p,side){
    const x=side?9:244,y=side?10:196,w=222,h=side?58:81;
    windowFrame(c,x,y,w,h,side);
    const value=clamp(state.health[side],0,maxHP(p)),hp=round(value),ratio=value/maxHP(p);
    RPG.icon(c,RPG.subject(p.line),x+21,y+18,23);
    label(c,petName(p),x+35,y+19,18,ink,false,'left');
    if(p.shiny)stars(c,x+35+petName(p).length*18+8,y+17,2);
    const str='Lv.'+p.lv;
    small(c,str,x+w-13-str.length*12,y+12,2,'#354258');
    const hpCols=ratio>.5?['#319f69','#65e88f','#c8ffac']:ratio>.24?['#e08b19','#ffc331','#fff28a']:['#bf2945','#f65258','#ffa975'];
    const bx=x+12,by=y+31,bw=w-26,cap=bw-34,span=hp?max(1,round(cap*ratio)):0;
    rect(c,bx,by+2,bw,13,ink);rect(c,bx+2,by,bw-4,17,ink);
    small(c,'HP',bx+5,by+5,1,'#ffdf74');
    poly(c,[bx+18,by+5,bx+22,by+8,bx+18,by+12],'#ffdf74');
    rect(c,bx+26,by+3,cap+4,11,'#f2fbed');rect(c,bx+27,by+4,cap+2,9,'#485369');
    if(span){rect(c,bx+28,by+5,span,7,hpCols[0]);rect(c,bx+28,by+5,span,5,hpCols[1]);rect(c,bx+28,by+5,span,2,hpCols[2])}
    if(!side){
      const val=hp+'/'+maxHP(p);
      small(c,val,x+w-13-val.length*12,y+54,2,ink);
      rect(c,x+12,y+54,96,13,ink);small(c,'EXP',x+16,y+57,1,'#ceeaff');
      rect(c,x+36,y+57,68,7,'#45576f');
      const total=round(68*clamp(p.xp/expNeed(p)));
      rect(c,x+36,y+57,total,7,'#248afa');rect(c,x+36,y+57,total,3,'#85faff')
    }
    if(side&&state.gym){
      const count=state.foes.length;
      rect(c,x+9,y+h-1,22*count+16,21,ink);rect(c,x+12,y+h+2,22*count+10,15,'#435675');
      for(let i=0;i<count;i++){
        if(i===state.foeIndex)rect(c,x+14+i*22,y+h+16,16,2,'#ffdc53');
        c.save();c.globalAlpha=i<state.foeIndex?.24:1;
        RPG.icon(c,'ball',x+22+i*22,y+h+7,17);c.restore()
      }
    }
    if(side&&state.gym&&!state.shield){
      rect(c,x+97,y+h-1,113,21,ink);rect(c,x+99,y+h+1,109,17,'#435675');
      label(c,trainer[state.zone],x+154,y+h+10,14,'#ffefbd')
    }
    const activeGuard=side?state.shield:state.guard;
    if(activeGuard){
      const xx=side?x+153:x+76,yy=side?y+h+10:y-13;
      rect(c,xx-58,yy-10,116,22,ink);rect(c,xx-56,yy-8,112,18,side?'#853f99':'#256c9e');
      RPG.icon(c,'shield',xx-44,yy+1,18);
      label(c,side?'错题护盾':'勇气护盾',xx+9,yy+1,15,'#ffffba')
    }
  }

  const effectPalettes=[
    ['','#236344','#46db63','#cfff62','#ffffd9'],
    ['','#c12a35','#ff7126','#ffd037','#fffcca'],
    ['','#236ec9','#55d6fc','#adefff','#fff'],
    ['','#b84b1d','#ffbe19','#fff646','#fff'],
    ['','#b93b83','#ff909c','#ffda4e','#fffbcc'],
    ['','#6b39ab','#bb8eed','#88fff6','#fff'],
    ['','#723ca4','#ff8271','#ffd657','#fffed3']
  ];
  const effects=[
   ['...........11','.......111321','....111333221','..1123333221.','.12333342221.','12333442221..','1233422221...','123422111....','.14111.......','11...........'],
   ['.....1.....','....131....','....1321...','...13321...','.11233211..','.122342121.','1223443221.','12344443221','12334433221','.123333221.','.112222211.','...11111...'],
   ['...11111...','..1223321..','.124433221.','12443222221','12432222221','12322222221','12222222231','12222222331','.122222331.','..1333331..','...11111...'],
   ['.....111111','....133321.','...133321..','..134321...','.13433211..','1343333321.','111133321..','...13321...','..13321....','.1331......','..11.......'],
   ['.....1.....','....131....','....141....','11114441111','12344444321','.123444321.','..1344431..','..1331331..','.1321.1231.','.111...111.'],
   ['....111111.','....144431.','....131111.','....131....','....131....','..11131....','.133331....','1344331....','123331.....','.1111......'],
   ['.....1.....','....121....','...12321...','...13431...','..1344431..','12344444321','..1344431..','...13431...','...12321...','....121....','.....1.....']
  ];
  function ray(c,x,y,x2,y2,color,w=1){line(c,x,y,x2,y2,color,w)}
  function explode(c,x,y,elapsed,palette,intense=1){
    const f=clamp(elapsed/.47);if(f<=0||f>=1)return;
    c.save();c.globalAlpha=clamp((1-f)*2.8);
    for(let i=0;i<24;i++){
      const a=i*PI/12+.4,r=(.46+i%4*.24)*Math.sqrt(f)*53*intense;
      const ax=x+Math.cos(a)*r,ay=y+Math.sin(a)*r;
      const d=(1-f)*21*intense;
      if(i%3===0)stars(c,ax,ay,1+Number(f<.45),palette[2]);
      else ray(c,ax,ay,ax+d*Math.cos(a),ay+d*Math.sin(a),i%2?palette[4]:palette[3],i%4===0?3:2)
    }
    if(f<.34){
      const pts=[];
      for(let i=0;i<24;i++){
        const a=i*PI/12,r=(i%2?39:12)*(1-f*2)*intense;
        pts.push(x+Math.cos(a)*r,y+Math.sin(a)*r)
      }
      poly(c,pts,palette[4])
    }
    c.restore()
  }
  const origin=[[118,181],[358,88]];
  function projectiles(c,a){
    const {age,defender,element,impact}=a;if(element<0)return;
    const [x,y]=origin[1-defender],[dx,dy]=origin[defender],f=age/impact;
    const palette=effectPalettes[element];
    if(f<1.3){
      c.save();c.globalAlpha=.27*clamp(Math.sin(f*2.38));rect(c,0,0,W,H,palette[2]);c.restore();
      for(let j=0;j<24;j++){
        const u=(j*137+age*460*(defender?1:-1)+W*3)%W,v=(j*63)%H;
        ray(c,u,v,u+(defender?-1:1)*(16+j%5*6),v+(defender?1:-1)*6,palette[j%2?3:4],1+j%2)
      }
    }
    if(f<=1.14){
      if(element===3&&f>.42){
        for(let i=0;i<3;i++){
          let ux=dx-39+i*39,uy=0;
          for(let j=1;j<=7;j++){
            let q=dx+Math.sin(i*12+j*84+Math.floor(f*20))*21*(7-j)/6,v=dy*j/7;
            ray(c,ux,uy,q,v,'#faae1f',5);ray(c,ux,uy,q,v,'#fffef1',3);ux=q;uy=v
          }
        }
      }
      for(let j=0;j<8;j++){
        const p=clamp((f-.18-j*.033)/.62),r=24*Math.sin(p*PI),phase=j*1.42+p*8;
        const px=x+(dx-x)*p+Math.cos(phase)*r,py=y+(dy-y)*p+Math.sin(phase)*r*1.6;
        if(p>0&&p<1){
          ray(c,px,py,px-(dx-x)*.056,py-(dy-y)*.06,palette[3],3);
          sprite(c,effects[element],palette,px,py,j?1:3)
        }
      }
    }
  }

  // 投球先在 16×16 采样，再量化为三档左右倾角，保持离散像素。
  const spinFrames=new Map();
  function swingBall(c,kind,x,y,amount){
    const angle=round(amount*3),key=kind+'-'+angle;
    if(!angle)return RPG.icon(c,kind,round(x),round(y),35);
    if(!spinFrames.has(key)){
      const mat=document.createElement('canvas');mat.width=mat.height=16;
      const g=mat.getContext('2d');g.imageSmoothingEnabled=false;
      RPG.icon(g,kind,8,8,16);
      const src=g.getImageData(0,0,16,16).data;
      const dest=document.createElement('canvas');dest.width=dest.height=40;
      const d=dest.getContext('2d'),img=d.createImageData(40,40);
      const a=angle*.145,co=Math.cos(a),si=Math.sin(a);
      for(let j=0;j<40;j++)for(let i=0;i<40;i++){
        const px=(i-19.5)/2.18,py=(j-19.5)/2.18;
        const u=Math.floor(px*co+py*si+8),v=Math.floor(py*co-px*si+8);
        if(u<0||v<0||u>=16||v>=16)continue;
        const p=(u+v*16)*4;
        img.data.set(src.subarray(p,p+4),(i+j*40)*4)
      }
      d.putImageData(img,0,0);spinFrames.set(key,dest)
    }
    c.drawImage(spinFrames.get(key),round(x)-20,round(y)-20)
  }
  function ballFx(c,a,t){
    const f=a.age,kind=['ball','ball1','ball2'][a.index];
    let x=358,y=127,angle=0;
    if(f<.48){
      let k=f/.48;x=104+254*k;y=204-116*k-91*Math.sin(k*PI);
      for(let j=1;j<7;j++){
        const q=k-j*.035;
        if(q>=0)rect(c,104+254*q,204-116*q-91*Math.sin(q*PI),7-j,7-j,j%2?'#ffeb7c':'#fff')
      }
    }else if(f<.92){
      let k=(f-.48)/.44;
      y=88-round(Math.sin(k*PI)*13);
      c.save();c.globalAlpha=.94;
      for(let j=0;j<17;j++){
        let phase=j*3.57+k*3,r=66*(1-k);
        let a=x+Math.cos(phase)*r,b=y+Math.sin(phase)*r;
        ray(c,a,b,x,y,'#ff4066',4);ray(c,a+1,b+1,x,y,'#ffe7c4',1)
      }
      c.restore();explode(c,x,y,f-.48,effectPalettes[1],1.1)
    }else if(f<1.13){
      let q=(f-.92)/.21;y=88+39*q-17*Math.sin(q*PI)
    }else if(f<2.35){
      const elapsed=f-1.13,beat=Math.floor(elapsed/.39);
      const swing=beat>=3?0:Math.sin((elapsed%.39)/.39*2*PI);
      angle=swing;x+=swing*8;y-=Math.abs(swing)*3;
      if(Math.abs(swing)>.55)stars(c,x+Math.sign(swing)*20,y-11,1);
    }else if(a.success){
      const u=(f-2.35)/1.07;
      for(let i=0;i<13;i++){
        const phase=i*PI*2/13-PI*.5,r=20+Math.sqrt(u)*(42+i%3*16);
        const px=x+Math.cos(phase)*r,py=y+Math.sin(phase)*r*.66-14*u;
        if(i%3===0)sprite(c,effects[4],effectPalettes[4],px,py,u>.76?1:2);
        else stars(c,px,py,u>.6?1:2)
      }
      explode(c,x,y,f-2.35,effectPalettes[6],1.6);
      label(c,'收服成功！',250,140-round(6*u),23,'#fff979',true)
    }else{explode(c,x,94,f-2.35,effectPalettes[1],1.3);return}
    if(f>=.92)oval(c,358,141,18,3,'#28224568');
    swingBall(c,kind,x,y,angle)
  }
  function glints(c,x,y,size,t){
    for(let i=0;i<6;i++){
      const a=t*1.3+i*PI/3,r=size*(.46+.09*Math.sin(i+t*5));
      stars(c,x+r*Math.cos(a),y+r*.86*Math.sin(a),1+Number(Math.sin(i*1.6+t*4)>.42))
    }
  }
  function portrait(c,side,t,a){
    const p=side?foe():ally();
    const [x0,y0]=origin[side];
    let x=x0,y=y0,size=side?104:129,flash=false;
    const base=side?138:239;
    if(state.intro>0)x+=(side?1:-1)*(state.intro/.25)**2*82;
    if(a){
      const {kind,age,length}=a,q=clamp(age/length);
      if(kind==='attack'){
        const k=age/a.impact;
        if(side!==a.defender){
          const motion=k<.4?-10*Math.sin(k/.4*PI):k<1.6?Math.sin((k-.4)/1.2*PI)*(a.element<0?161:41):0;
          x+=(side?-1:1)*motion;y+=(side?1:-1)*motion*.42;
        }else if(k>=1){
          const h=age-a.impact;
          x+=(side?1:-1)*max(0,1-h*3.1)*14;
          if(h<.3){x+=Math.sin(h*170)*4;flash=Math.floor(h*19)%2===0}
        }
      }else if(kind==='berry'&&!side)y-=Math.sin(q*PI)*9;
      else if(kind==='swap'&&!side){
        size*=q<.443?1-q/.443:(q-.443)/.557;
        flash=size<65
      }else if(kind===(side?'enemyDown':'allyDown')){
        size*=1-q;y+=(side?55:64)*q;flash=q<.34
      }else if(kind==='arrive'&&side)x+=(1-q)**3*164;
      else if(kind==='escape'&&!side)x-=q*q*215;
      else if(kind==='miss'&&side)x+=Math.sin(q*PI)*40;
      else if(kind==='ball'&&side){
        if(age>.48&&age<.92){size*=1-(age-.48)/.44;flash=true}
        else if(age>=.92&&(age<2.35||a.success))size=0;
        else if(age>=2.35&&!a.success){size*=clamp((age-2.35)/.24);flash=age<2.5}
      }
    }
    if(size<2)return;
    oval(c,x,base,size*.39,side?6:9,'#1f285657');
    oval(c,x,base-1,size*.27,side?4:6,'#1e284840');
    if(side?state.shield:state.guard){
      const color=side?'#ca61fe':'#75e8ff';
      const sx=round(x),sy=round(y),amp=side?65:72;
      c.save();c.globalAlpha=.26+.08*Math.sin(t*7);
      poly(c,[sx,sy-amp,sx+amp,sy-amp*.6,sx+amp*.8,sy+amp*.46,sx,sy+amp,sx-amp*.8,sy+amp*.46,sx-amp,sy-amp*.6],color);
      c.restore();
      for(let i=0;i<8;i++){
        const u=t*1.65+i*PI/4;
        stars(c,x+Math.cos(u)*amp,y+Math.sin(u)*amp*.92,1,color)
      }
    }
    Monsters.draw(c,id(p),round(x),round(y),round(size),t,{shiny:p.shiny,back:!side,flash});
    if(p.shiny)glints(c,x,y,size,t);
    if(side?state.shield:state.guard){
      RPG.icon(c,'shield',round(x+(side?-39:42)),round(y+21+Math.sin(t*5)*2),34)
    }
  }
  function draw(c,t){
    if(!state)return;
    const a=state.animation;
    c.save();c.imageSmoothingEnabled=false;
    if(a?.kind==='attack'&&a.age>=a.impact&&a.age<a.impact+.22){
      const elapsed=a.age-a.impact,amp=(1-elapsed/.22)*(a.element<0?3:5);
      rect(c,0,0,W,H,ink);
      c.translate(round(amp*Math.sin(elapsed*139)),round(amp*Math.cos(elapsed*141)))
    }
    c.drawImage(scenery(state.zone,state.gym),0,0);
    if(state.zone===3||state.zone===1){
      for(let j=0;j<12;j++){
        const v=t*2+j*1.4;
        if(Math.sin(v)>.36)stars(c,(j*59+37)%460,114+(j*61)%164,1,'#fff')
      }
    }
    portrait(c,1,t,a);portrait(c,0,t,a);
    if(a){
      const f=a.age;
      if(a.kind==='attack'){
        projectiles(c,a);
        const h=f-a.impact;
        if(h>=0){
          const [x,y]=origin[a.defender];
          explode(c,x,y,h,effectPalettes[a.element<0?6:a.element],a.element<0?1:1.45);
          const n=round(16*clamp(h*3));
          if(a.feedback)label(c,a.feedback,a.defender?262:204,a.defender?144-n:138-n,19,'#fff577',true);
          if(a.amount>0)label(c,'−'+a.amount,x+40,y-16-n,21,'#fffbe5',true)
        }
      }else if(a.kind==='ball')ballFx(c,a,t);
      else if(a.kind==='shield'){
        explode(c,358,88,f,effectPalettes[5],1.7);
        label(c,'错题护盾！',245,150,22,'#fff0ff',true)
      }else if(a.kind==='berry'){
        RPG.icon(c,'berry',175,178-round(41*f),31);
        for(let i=0;i<7;i++){
          RPG.icon(c,'heart',65+i*18,213-round(91*f)-i%3*21,13)
        }
        if(f>.3)label(c,'+'+a.gain,162,157-round(24*f),24,'#adff9a',true)
      }else if(a.kind==='miss')label(c,'再试试！',260,127,19,cream,true);
      else if(a.kind==='arrive')explode(c,358,88,f-.14,effectPalettes[6]);
      else if(a.kind==='swap')explode(c,118,181,f-.15,effectPalettes[5])
    }
    c.restore();
    c.save();c.imageSmoothingEnabled=false;
    status(c,foe(),1);status(c,ally(),0);
    c.restore()
  }
  window.Battle=Object.freeze({start,choose,answer,update,info,draw,maxHP,make,expNeed,catchRate,advantageous})
})();
