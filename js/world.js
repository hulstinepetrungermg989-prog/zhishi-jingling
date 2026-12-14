'use strict';
/* 四张原创像素地图。地形、碰撞和点击共用同一份格子定义。 */
window.World=(()=>{
  const W=480,H=288,S=32;
  const point=(x,y)=>({x,y});
  const dirs={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
  const eq=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
  
  const tables=[
    {gym:point(11,2),heal:point(2,2),npc:point(6,3),chest:point(7,6),grass:point(10,5),patch:[[1,6,4,7],[2,5,3,5],[9,5,12,7],[13,6,13,6],[4,2,5,2]],trees:[[0,1],[0,2],[0,3],[4,1],[9,2],[13,1],[0,6],[5,7],[8,7],[14,7]],orn:[7,1]},
    {gym:point(11,2),heal:point(2,2),npc:point(4,3),chest:point(4,6),grass:point(10,5),patch:[[1,5,3,7],[10,5,12,7],[13,6,13,7],[9,6,9,6]],trees:[[0,1],[0,2],[0,3],[4,1],[4,2],[13,1],[14,1],[14,2],[0,6],[14,6]],orn:null},
    {gym:point(11,2),heal:point(2,2),npc:point(7,3),chest:point(5,6),grass:point(10,5),patch:[[1,5,3,7],[4,6,4,7],[9,5,11,7],[12,5,13,6],[8,6,8,6]],trees:[[0,1],[0,2],[0,3],[4,2],[9,1],[14,2],[0,6],[7,7],[13,7]],orn:[7,1]},
    {gym:point(7,2),heal:point(12,2),npc:point(8,5),chest:point(6,6),grass:point(10,5),patch:[[1,5,3,7],[4,6,4,7],[10,5,13,7],[9,6,9,7],[1,2,2,2]],trees:[[0,2],[10,1],[10,2],[14,1],[14,2],[14,3],[0,7],[5,7],[8,7],[14,7]],orn:[3,1]}
  ];
  const messages=[
    ['智慧博士','深色草丛里有小伙伴。看见金星星了吗？点一下，跟上那只闪光精灵吧！'],
    ['修桥师阿圆','湖里的精灵最爱数学。带会语文绝招的伙伴去道馆，试试克制的力量吧！'],
    ['风车邮差','风送来了一个秘密。不急着投球，等精灵的血条变成红色，抓住它就容易多啦！'],
    ['守塔人星野','欢迎来到冠军塔！冠军的伙伴有三种属性。先看对手，再换上最合适的小伙伴。']
  ];
  let zone=0,M=tables[0],player=point(5,4),facing='down',walk=null,route=[],action=null,aim=null,step=0;
  let clock=0,delay=0,cache,streak=0,sway=0,rare;
  const specials=[];
  const center=x=>x*S+16;
  const spawn=(n=zone)=>point(n===1?3:5,4);
  const boxKey=()=>'treasure-'+zone;
  function cell(x,y){
    if(x<0||x>=15||y<0||y>=9)return 'wall';
    if(y===4){
      if(x===0)return zone?'prev':'wall';
      if(x===14)return zone<3?'next':'wall';
      return 'road'
    }
    if(Math.abs(x-M.gym.x)<=(zone===3?2:1)&&y<=2)return 'gym';
    if(Math.abs(x-M.heal.x)<=1&&y<=2)return 'heal';
    if(zone===1&&x>=5&&x<=8)return 'lake';
    if(M.orn&&Math.abs(x-M.orn[0])<=(zone===0?0:1)&&y<=1)return 'orn';
    if(M.trees.some(p=>p[0]===x&&p[1]===y)||y===8||y===0)return 'wall';
    if(M.chest.x===x&&M.chest.y===y)return 'chest';
    if(M.npc.x===x&&M.npc.y===y)return 'npc';
    if(y===3&&x===M.heal.x+1)return 'nurse';
    if(y===3&&x===M.heal.x-1)return 'healSign';
    if(y===3&&x===M.gym.x-1)return 'gymSign';
    if(M.patch.some(([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d))return 'grass';
    if(y===3&&(x===M.gym.x||x===M.heal.x))return 'road';
    if(y===5&&x===M.chest.x)return 'road';
    return 'lawn'
  }
  const passable=p=>p&&['lawn','grass','road'].includes(cell(p.x,p.y));
  const wildLine=()=>zone===3?Math.floor(Math.random()*6):zone*2+Math.floor(Math.random()*2);
  function newVisitor(){
    let start=point(12,6);
    if(eq(start,player))start=point(11,6);
    return {...start,line:wildLine(),step:0,next:clock+3,from:null,arrival:0}
  }
  function enter(n,x,y){
    zone=tables[n]?n:0;M=tables[zone];
    player=Number.isInteger(x)&&Number.isInteger(y)&&passable({x,y})?point(x,y):spawn();
    walk=aim=action=null;route=[];facing='down';step=streak=delay=0;cache=null;
    rare=specials[zone]??(specials[zone]=newVisitor())
  }
  function points(n=zone){
    const m=tables[n],r=specials[n];
    return {gym:{...m.gym},heal:{...m.heal},npc:{...m.npc},chest:{...m.chest},nurse:point(m.heal.x+1,3),grass:{...m.grass},shiny:r?.hidden?null:point(r?.x??12,r?.y??6),prev:n>0?point(0,4):null,next:n<3?point(14,4):null}
  }
  const pos=()=>({...player,zone});
  function send(type,data={}){window.RPG.worldEvent(type,{...pos(),...data})}
  function emit(kind){
    action=aim=null;route=[];delay=.32;
    switch(kind){
      case 'prev':case 'next':send('exit',{to:zone+(kind==='prev'?-1:1)});break;
      case 'npc':send('npc',{name:messages[zone][0],text:messages[zone][1]});break;
      case 'chest':send('chest',{key:boxKey(),renewable:false});break;
      case 'shiny':rare.hidden=true;rare.next=clock+44;send('wild',{line:rare.line,shiny:true});break;
      default:send(kind)
    }
  }
  function kindOf(q){
    if(rare&&!rare.hidden&&eq(q,rare))return 'shiny';
    const type=cell(q.x,q.y);
    return ['prev','next','npc','nurse','healSign','gymSign','chest','gym','heal'].includes(type)?type:null
  }
  function face(q){
    const x=q.x-player.x,y=q.y-player.y;
    if(x||y)facing=Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up'
  }
  function act(){
    if(walk)return;
    const [dx,dy]=dirs[facing],near=point(player.x+dx,player.y+dy);
    const opts=[near,player,...Object.values(dirs).map(([x,y])=>point(player.x+x,player.y+y))];
    for(let p of opts){
      const k=kindOf(p);if(!k)continue;
      if(k==='nurse'||k==='healSign'||k==='gymSign'){face(p);emit(k==='gymSign'?'gym':'heal');return true}
      if((k==='gym'||k==='heal')&&!eq(player,point(M[k].x,3)))continue;
      face(p);emit(k);return true
    }
    return false
  }
  function startStep(target){
    face(target);
    walk={to:target,time:0}
  }
  function move(direction){
    if(!dirs[direction]||delay>0)return;
    route=[];aim=action=null;
    if(walk)return;
    facing=direction;
    const [dx,dy]=dirs[direction],target=point(player.x+dx,player.y+dy);
    const kind=kindOf(target);
    if(kind==='heal'&&target.x===M.heal.x&&target.y===2)return emit(kind);
    if(kind==='prev'||kind==='next')return emit(kind);
    if(passable(target))startStep(target)
  }
  // 让去道馆、宝箱的路线尽可能绕开遇怪区，仍允许直接点进草丛。
  function findPath(from,goals){
    const wave=[{...from,cost:0,path:[]}],costs=new Map([[from.x+from.y*15,0]]);
    while(wave.length){
      wave.sort((a,b)=>a.cost-b.cost);const p=wave.shift();
      if(goals.some(g=>eq(p,g)))return p.path;
      for(let [dx,dy] of Object.values(dirs)){
        const q=point(p.x+dx,p.y+dy),key=q.x+q.y*15;
        if(!passable(q))continue;
        const cost=p.cost+(cell(q.x,q.y)==='grass'?4:1)+(eq(q,rare)&&!rare.hidden?20:0);
        if(cost>=(costs.get(key)??Infinity))continue;
        wave.push({...q,cost,path:[...p.path,q]});costs.set(key,cost)
      }
    }
    return null
  }
  function proceed(){
    if(route.length){startStep(route.shift());return}
    aim=null;
    if(action){face(action.target);emit(action.kind)}
  }
  function visitorPosition(){
    const f=rare.from==null?1:Math.min(1,(clock-rare.arrival)/.52);
    return point(Math.round(center(rare.from??rare.x)*(1-f)+center(rare.x)*f),center(rare.y)-3-Math.round(5*Math.sin(f*Math.PI)))
  }
  function go(px,py){
    let q=point(Math.floor(px/S),Math.floor(py/S));
    const pet=visitorPosition();
    if(!rare.hidden&&Math.abs(px-pet.x)<17&&Math.abs(py-pet.y)<17)q=point(rare.x,rare.y);
    let kind=kindOf(q);
    if(['npc','nurse'].includes(cell(q.x,q.y+1))&&py%32>23){q=point(q.x,q.y+1);kind=cell(q.x,q.y)}
    if(kind==='nurse'||kind==='healSign')kind='heal';
    if(kind==='gymSign')kind='gym';
    if(kind==='gym'||kind==='heal')q={...M[kind]};
    if(!kind&&!passable(q))return false;
    const from=walk?.to||player;
    const goals=kind==='gym'||kind==='heal'?[point(q.x,3)]:kind?Object.values(dirs).map(([dx,dy])=>point(q.x+dx,q.y+dy)):[q];
    let path=findPath(from,goals);
    if(!path)return false;
    action=kind?{kind,target:q}:null;route=path;aim=q;
    if(!walk)proceed();
    return true
  }
  function update(dt){
    clock+=dt;delay=Math.max(0,delay-dt);
    if(!rare)enter(0);
    if(clock>=rare.next&&action?.kind!=='shiny'){
      if(rare.hidden){rare=newVisitor();specials[zone]=rare}
      else{
        let x=[11,10,11,12][rare.step++%4],y=6;
        if(!eq(player,{x,y})&&!eq(walk?.to,{x,y})){
          rare.from=rare.x;rare.arrival=clock;rare.x=x
        }
        rare.next=clock+2.8
      }
    }
    if(!walk)return;
    walk.time+=dt;
    if(walk.time<.153)return;
    player=walk.to;step++;walk=null;sway=clock;
    send('move');
    if(!rare.hidden&&eq(player,rare))return emit('shiny');
    if(!route.length&&action)return proceed();
    if(cell(player.x,player.y)==='grass'&&action?.kind!=='shiny'){
      if(++streak>=4||Math.random()<.30){
        streak=0;route=[];aim=action=null;delay=.32;
        send('wild',{line:wildLine(),shiny:Math.random()<.035});return
      }
    }
    proceed()
  }
  // 逐行栅格化：地图上的每一笔只包含实心、整数像素。
  let c,seed;
  function rng(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  const ink='#27324f',white='#fff9dc',gold='#ffc64b',light='#fff584',stone='#56617d';
  function r(x,y,w,h,f){if(w<=0||h<=0)return;c.fillStyle=f;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function rect(x,y,w,h,f,out=ink,k=1){
    r(x,y,w,h,out);r(x+k,y+k,w-k*2,h-k*2,f)
  }
  function line(x,y,X,Y,f,k=1){
    const n=Math.max(Math.abs(x-X),Math.abs(y-Y),1);
    for(let i=0;i<=n;i++)r(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),k,k,f)
  }
  function disk(x,y,a,b,f){
    for(let j=-b;j<=b;j++){let w=Math.round(Math.sqrt((1-(j/(b+.2))**2))*a);r(x-w,y+j,2*w+1,1,f)}
  }
  function tri(x,y,a,b,f){
    for(let j=0;j<b;j++){const w=Math.floor((j+1)*a/b);r(x-w,y+j,2*w+1,1,f)}
  }
  function spark(x,y,d,f=light){
    r(x-d,y,d*2+1,1,f);r(x,y-d,1,d*2+1,f);if(d>2)r(x-1,y-1,3,3,'#fffde6')
  }
  function mat(x,y,rows,pal,mirror=false){
    for(let j=0;j<rows.length;j++){
      const row=rows[j];for(let i=0;i<row.length;i++)if(pal[row[i]])r(x+(mirror?row.length-1-i:i),y+j,1,1,pal[row[i]])
    }
  }
  const style=[
    ['#83d471','#abec7c','#67c466','#46a95c','#2c8859','#1c5f56','#cfed7e','#fae396','#edc578','#cb9858','#ffd780'],
    ['#6cccb0','#9ce8c3','#54bca5','#329e98','#217d84','#29516c','#b8fae1','#f1d5a0','#d9b681','#aa8265','#ffe4ab'],
    ['#f6d872','#fff094','#e7be53','#c5903c','#a16947','#754e40','#fff8a4','#fff3bf','#f1d293','#bd8955','#fff4ac'],
    ['#6a68af','#9594d7','#575492','#444680','#343761','#272951','#a7a6fa','#b4bddc','#8a94c1','#585e91','#ffe5b8']
  ];
  let P;
  function chip(x,y,color){r(x,y,3,1,color);r(x+1,y-1,2,1,color)}
  function lawn(x,y){
    r(x,y,32,32,P[0]);for(let i=0;i<9;i++)chip(x+rng(29),y+1+rng(30),i%3?P[2]:P[1]);
    for(let j=0;j<3;j++){
      const a=x+rng(25),b=y+5+rng(25);
      line(a,b-2,a+2,b,P[2]);line(a+5,b-3,a+3,b,P[2]);r(a+2,b-3,1,3,P[1])
    }
  }
  function road(x,y){
    let L=x/32,Y=y/32;
    const top=cell(L,Y-1)!=='road',bottom=cell(L,Y+1)!=='road',left=cell(L-1,Y)!=='road'&&L>0,right=cell(L+1,Y)!=='road'&&L<14;
    for(let i=0;i<32;i++){
      const a=left?(i%7?4:5):0,b=right?28:32;
      const p=top?3+(i>>2)%2:0,q=bottom?29-(i>>3)%2:32;
      if(i>=a&&i<b){
        r(x+i,y+p,1,q-p,P[8]);r(x+i,y+p+Number(top)*2,1,q-p-Number(top)*2-Number(bottom)*2,P[7]);
        if(top)r(x+i,y+p-1,1,1,P[9]);
        if(bottom)r(x+i,y+q,1,1,P[9])
      }
    }
    for(let j=0;j<9;j++){
      const a=x+5+rng(21),b=y+6+rng(18);chip(a,b,j%3?P[8]:P[10]);
      if(j%4===0)r(a,b,4,1,zone===3?'#e0e3ff':'#fff5bf')
    }
    if(zone===3||Y===3){
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){
        const a=x+3+i*14,b=y+4+j*13;
        rect(a,b,12,10,P[7],P[8]);r(a+1,b+1,10,1,zone===3?'#d8e2fa':'#fff4c2');r(a+1,b+9,10,1,P[9])
      }
    }
  }
  function lake(x,y){
    const offset=x===160?5:0,end=x===256?6:0;
    r(x+offset,y,32-offset-end,32,'#2e94d3');
    for(let j=0;j<12;j++){
      let a=x+6+rng(17),b=y+rng(31);
      r(a,b,3+rng(5),2,j%2?'#3fb4df':'#2481c4');r(a-2,b+2,4,1,'#4cbbe3')
    }
    for(let i=0;i<32;i++)if(offset||end){
      const side=offset?1:-1,k=offset?x+6:x+25,a=k+side*((i>>3)%2);
      for(let j=-3;j<=5;j++)r(a+side*j,y+i,1,1,[P[0],P[2],P[9],P[9],'#775f5c','#fff2c6','#6de6f8','#55cfdc','#55cfdc'][j+3])
    }
  }
  function flower(x,y,color){
    r(x-2,y+2,5,1,P[4]);r(x,y,1,3,P[4]);r(x-2,y,2,1,P[3]);
    r(x-2,y-2,5,2,color);r(x-1,y-3,3,4,color);r(x-1,y-2,2,2,zone===2?'#b57029':'#ffab31');r(x+1,y-3,1,1,white)
  }
  function crystal(x,y,h,purple=false){
    const k=Math.floor(h/3);
    for(let j=0;j<h;j++){
      const w=Math.min(k,Math.floor(j*.75)+1,Math.floor((h-j)*1.5));
      r(x-w,y-h+j,2*w+1,1,'#253e78');
      if(j>0&&j<h-1){r(x-w+1,y-h+j,w,1,purple?'#c387ff':'#4ce3ff');r(x+1,y-h+j,w-1,1,purple?'#7e55dc':'#268ae4')}
    }
    if(h>14){
      line(x,y-h+2,x-k+2,y-h+k+1,'#faffff',2);line(x+2,y-h+4,x+k-2,y-h+k+1,purple?'#b19eff':'#75dfff');
      line(x-k+1,y-h+k+2,x,y-h+k,purple?'#efcafb':'#f9ffff');
      line(x,y-h+k,x+k-1,y-h+k+2,purple?'#bb6bfc':'#41baf4');
      line(x-k+2,y-h+k+4,x-k+2,y-6,purple?'#ddbbff':'#baffff',2);
      line(x-k+1,y-7,x,y-2,purple?'#9859d8':'#57b5fb');
      line(x+k-1,y-7,x,y-2,purple?'#5141bd':'#215da9')
    }
    line(x,y-h+2,x-k+1,y-h+k+1,'#ecffff');r(x,y-h+1,1,h-3,purple?'#f1b3ff':'#9dffff')
  }
  function weeds(x,y){
    const colors=[
      ['#33864c','#1d684d','#2f9e51','#54c343','#96e856'],
      ['#2d878b','#26536c','#2b947e','#35c594','#70f9b9'],
      ['#b68a43','#835642','#e29839','#ffd455','#ffec87'],
      ['#374583','#292958','#624fa9','#8d67d3','#c78bff']
    ][zone];
    r(x,y,32,32,colors[0]);
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const a=x+4+i*10+rng(4),b=y+8+j*10+rng(5);
      disk(a,b-1,6,3,colors[1]);
      for(let n=0;n<3;n++){
        let d=(n-1)*5+rng(3)-1,h=5+rng(4)+(n===1?3:0);
        line(a-1,b-2,a+d-1,b-h,colors[1],3);
        line(a-1,b-3,a+d-1,b-h,colors[2+n%2],2);
        line(a+d,b-h-1,a+Math.round(d/2),b-h+2,colors[4])
      }
      r(a-2,b-2,3,1,colors[3])
    }
    if(zone===1||zone===3){
      let u=x+6+rng(14),v=y+13+rng(16);
      crystal(u,v,12+rng(3),zone===3);crystal(u+5,v,7+rng(3),zone===3)
    }
    if(zone===2){
      for(let i=0;i<3;i++){const a=x+6+rng(16),b=y+7+rng(22);
        disk(a,b,6,3,'#cc9e70');disk(a,b-2,6,3,'#ffefc5');disk(a,b-4,3,3,white)}
    }
  }

  function tree(x,y,size=1,alt=0){
    const shade=[
      ['#184d48','#226753','#2b9453','#53b54f','#95db50','#d2f77a'],
      ['#224967','#235b73','#287f86','#33b797','#76d999','#a4ffdc'],
      ['#71424c','#a6593f','#ce743b','#eb9944','#ffcf48','#fff49b'],
      ['#211f49','#35316a','#473e93','#7053b7','#a26bd3','#d7a8ff']
    ][zone];
    const a=(u)=>Math.round(u*size);
    disk(x,y,a(17),a(5),P[3]);disk(x,y-1,a(11),a(4),P[4]);
    rect(x-a(6),y-a(15),a(13),a(17),'#75454b',shade[0]);
    r(x-a(4),y-a(6),a(3),a(7),'#b87542');r(x+a(2),y-a(6),a(2),a(8),'#533944');
    r(x-a(9),y+1,a(6),2,shade[0]);r(x+a(4),y,a(6),2,shade[0]);
    const tiers=[[0,-19,19,13],[-11,-23,11,10],[10,-24,12,10],[-5,-34,13,10],[7,-35,10,10],[0,-42,10,8]];
    if(zone===1)tiers.forEach((g,i)=>{g[2]-=3;g[1]-=i});
    for(let [u,v,w,h] of tiers)disk(x+a(u),y+a(v),a(w)+1,a(h)+1,shade[0]);
    for(let [u,v,w,h] of tiers){
      let px=x+a(u),py=y+a(v);
      disk(px,py,a(w),a(h),shade[1]);disk(px,py-a(2),a(w),a(h-2),shade[2]);
      disk(px-a(2),py-a(4),a(w-2),a(h-4),shade[3]);
      for(let i=0;i<6;i++){
        let xx=px+a(-w+3+rng(2*w-5)),yy=py+a(rng(h)-h)+2;
        line(xx-2,yy-1,xx,yy+1,shade[4],2);
        r(xx+2,yy,2,1,shade[4]);if(i%2===0)r(xx-1,yy,2,1,shade[5])
      }
      for(let i=0;i<4;i++){
        let xx=px+a(-w+4+rng(2*w-7)),yy=py+a(rng(4)+1);
        r(xx-1,yy,4,1,shade[1]);r(xx,yy+1,2,1,shade[1])
      }
    }
    if(!alt&&zone===0)for(let [u,v] of [[7,-31],[-11,-19],[3,-13]]){
      disk(x+a(u),y+a(v),3,3,'#814240');disk(x+a(u),y+a(v)-1,2,2,'#fb633d');r(x+a(u)-1,y+a(v)-2,2,1,'#ffda95')
    }
    if(zone===1||zone===3)crystal(x+a(8),y-a(9),a(14),zone===3)
  }
  function flowers(x,y,n,span=25){
    const colors=[['#ff706e','#fffddc','#fff397'],['#b9ebff','#cc9aff','#fff9dc'],['#fff9ce','#ff7d47','#fff56e'],['#e193ff','#ffdc75','#b7f6fa']][zone];
    for(let i=0;i<n;i++)flower(x+rng(span),y+rng(14),colors[i%3])
  }
  function wheel(x,y,R,a,z=false){
    const s=z?'#a274d1':'#ffb639',l=z?'#fff9cd':'#ffeb81';
    for(let i=0;i<8;i++){
      const t=Math.PI*i/4+a,px=x+Math.round(Math.cos(t)*R),py=y+Math.round(Math.sin(t)*R);
      rect(px-2,py-2,5,5,s,ink)
    }
    disk(x,y,R,R,ink);disk(x,y,R-1,R-1,s);disk(x-1,y-1,R-3,R-3,l);disk(x,y,R-4,R-4,ink);
    for(let i=0;i<4;i++){
      const t=a+i*Math.PI/2;line(x,y,x+Math.round((R-4)*Math.cos(t)),y+Math.round((R-4)*Math.sin(t)),s,2)
    }
    disk(x,y,3,3,'#7e472e');disk(x,y,2,2,l)
  }
  function bridge(){
    rect(154,124,108+36,42,'#994938');
    for(let i=0;i<16;i++){
      let a=155+i*9;
      rect(a,125,9,40,'#dc8b4d','#8b4637');
      r(a+1,126,2,38,'#ffc16d');
      for(let n=0;n<4;n++)r(a+3+rng(4),127+rng(28),1,4+rng(6),'#af603d');
      r(a+3,128,2,2,ink);r(a+3,159,2,2,ink)
    }
    for(let yy of [118,158]){
      rect(153,yy,145,7,'#98573a');r(155,yy+1,141,2,gold);
      for(let i=0;i<5;i++){
        const x=153+i*35;
        rect(x-3,yy-5,9,15,'#a25d36');rect(x-4,yy-6,11,5,'#ffbb62');r(x-2,yy-5,5,1,white);r(x-1,yy,2,8,'#d48140')
      }
    }
  }
  function win(x,y){
    rect(x-7,y-10,15,20,'#603947');r(x-5,y-8,11,16,'#2f6c9a');r(x-5,y-7,11,6,'#69cde5');r(x-5,y+1,11,6,'#429bd2');
    for(let n=0;n<2;n++)line(x-5,y-3+n,x-1,y-7+n,'#e2fff2');
    r(x-1,y-9,2,18,'#fff3bf');r(x-6,y-1,13,2,'#ffe4ad');rect(x-9,y+8,19,4,'#d38c59')
  }
  function roof(x,y,w,h,colors,steep){
    const [deep,dark,mid,bright,lit]=colors;
    const inset=steep?w-2:10;
    for(let j=0;j<h;j++){
      const width=w-inset+Math.floor(j*inset/h),a=x-width;
      const col=j===0?ink:j%6===1?bright:j%6===0?dark:mid;
      r(a-1,y+j,width*2+3,1,ink);if(!j)continue;
      r(a+1,y+j,width*2-1,1,col);
      for(let k=a+((Math.floor(j/6)%2)*5)+3;k<x+width-1;k+=10){
        r(k,y+j,1,1,dark);r(k+1,y+j,1,1,j%6===1?lit:bright)
      }
      r(a+1,y+j,2,1,lit);r(x+width-2,y+j,2,1,dark)
    }
    rect(x-w-2,y+h,2*w+5,6,deep);r(x-w-1,y+h+1,2*w+3,2,bright);r(x-w,y+h+2,2*w,1,lit)
  }
  function crest(x,y,n){
    const D='#623952';
    if(n===-1){
      disk(x,y,12,12,ink);disk(x,y,11,11,'#f8cb89');disk(x,y-1,10,10,'#fffce1');
      r(x-3,y-8,7,15,'#bb2b4b');r(x-7,y-4,15,7,'#bb2b4b');r(x-6,y-4,13,5,'#fd4b54');r(x-2,y-7,5,13,'#fd4b54');r(x-2,y-7,2,4,'#ff8d7e')
    }else{
      disk(x,y,12,12,ink);disk(x,y,10,10,'#ffa735');disk(x,y,9,9,'#ffe475');disk(x,y,8,8,['#2a6d50','#2b658f','#923452','#4c3c83'][n]);
      if(n===0){
        for(let side of [-1,1]){
          r(x+(side===1?1:-6),y-4,6,9,'#db9c49');r(x+(side===1?1:-6),y-5,6,8,white);
          r(x+(side===1?2:-5),y-3,4,1,'#719461');r(x+(side===1?2:-5),y-1,3,1,'#719461')
        }
        line(x,y+4,x,y-3,D)
      }
      if(n===1){crystal(x,y+7,14);spark(x-4,y-2,2)}
      if(n===2){
        for(let i=0;i<4;i++){line(x-5+i,y+5,x+i,y-6,white);line(x+i-2,y-6,x+4+i-2,y+5,white)}
        r(x-4,y,10,2,white)
      }
      if(n===3){spark(x,y,7);spark(x,y,4,white);r(x-2,y-2,5,5,'#fff6aa')}
    }
  }
  const roofs=[
    ['#273951','#215462','#167e79','#2bb595','#a5ed8d'],
    ['#24355e','#30518d','#277dbb','#49b2d7','#9ef2ec'],
    ['#4b315c','#713775','#b44778','#ea6593','#ffcd88'],
    ['#201e49','#453075','#6945ae','#a26bfc','#83f7f9'],
    ['#412b41','#972f45','#e74549','#ff7355','#ffd37f']
  ];
  function castle(x){
    const u='#f3e9d2',v='#abb6eb',s='#747ab1';
    disk(x,90,79,7,P[4]);rect(x-69,35,139,55,s,ink,2);r(x-67,44,132,38,v);
    for(let i=0;i<16;i++){
      rect(x-70+9*i,32,7,10,v);r(x-69+i*9,33,5,2,u);
      r(x-68+i*9,54,5,6,s);r(x-68+i*9,69,5,6,s)
    }
    for(let i=0;i<3;i++){
      rect(x-68-i,79+i*4,137+i*2,5,'#59609a');r(x-67-i,80+i*4,135+2*i,1,u)
    }
    for(let d of [-1,1]){
      let a=x+d*60;
      rect(a-12,36,25,52,'#8888c4',ink,2);r(a-10,39,16,44,v);r(a-8,41,4,39,u);
      rect(a-14,77,29,10,'#67699c');r(a-13,78,27,2,gold);r(a-12,81,25,3,'#9683c7');
      rect(a-6,47,13,24,'#343a7b',ink,2);
      r(a-4,49,8,19,'#9269df');r(a-3,49,2,19,'#bdd9ff');
      r(a-4,57,8,1,white);spark(a,57,4);
      roof(a,13,15,24,roofs[3],true);r(a-1,4,3,15,ink);r(a,5,1,13,gold);
      for(let j=0;j<13;j++){
        const o=Math.floor(j/3);r(a+j*d,5+o,1,8-o,'#3c275b');
        if(j>0&&j<12)r(a+j*d,6+o,1,6-o,j>5?'#f3686a':'#ffd188')
      }
      spark(a,5,2)
    }
  }
  function dome(x){
    for(let s of [-1,1]){
      const k=x+35*s;rect(k-8,26,17,19,'#577caa');rect(k-10,22,21,7,'#ce8845');
      r(k-9,23,19,2,'#fbe18e');r(k-6,29,3,11,'#a4cee7');
      for(let i=0;i<3;i++)r(k-6+i*5,31,3,8,ink)
    }
    for(let i=0;i<38;i++){
      const w=Math.round(Math.sqrt(1-((37-i)/38)**2)*34);
      r(x-w,5+i,w*2,1,ink);
      if(i<2)continue;
      r(x-w+2,5+i,w*2-4,1,i%9===0?'#315b93':'#237bb3');
      r(x-w+4,5+i,w*1.42,1,i%9===0?'#447aaf':'#47bced');
      for(let j of [-.55,0,.55]){
        const k=Math.round(x+(w-2)*j);r(k-1,5+i,3,1,'#604455');r(k-1,5+i,1,1,'#ffd876')
      }
    }
    for(let s of [-1,1]){rect(x+31*s-12,41,25,6,'#b56a45');r(x+31*s-11,42,23,2,gold)}
    for(let i=0;i<3;i++)line(x-19+i,21,x-12+i,14,'#ccf6ff');
    spark(x+14,17,3);crystal(x,19,18);rect(x-31,38,62,7,'#ac6e54');r(x-30,39,60,2,gold)
  }
  function roseHall(x){
    for(let u of [-1,1]){
      let a=x+u*28;
      roof(a,12,17,29,roofs[2],true);
      rect(a-6,28,13,11,'#7d5898','#764468');
      rect(a-5,29,11,9,'#8ae2ea','#fff5c2');r(a,29,1,9,white);r(a-4,33,9,1,white)
    }
    roof(x,3,25,38,roofs[2],true);spark(x,6,4);
    for(let d of [-1,1]){
      let u=x+6*d;line(u,22,x+d*16,36,ink,2);line(u,22,x+d*16,36,'#ffde70');
      r(x+d*37,52,2,17,'#8d4c66');r(x+d*37,54,1,12,'#ffc099')
    }
  }
  function waySign(x,med){
    const y=108;disk(x,y+10,10,3,P[3]);rect(x-3,y-1,7,13,'#995333');r(x-2,y,2,10,'#e8ad63');
    rect(x-11,y-10,23,17,'#814134');r(x-10,y-9,21,13,'#ffcf78');r(x-10,y-9,21,1,'#fff5b0');
    r(x-9,y-7,19,10,'#ffeead');
    if(med){r(x-6,y-6,3,8,'#ef3e51');r(x-8,y-3,8,3,'#ef3e51')}
    else{
      const pal={a:ink,b:'#ffca39',d:'#b56b22',w:white};
      mat(x-9,y-7,['aaaaaaaaa','abwwbbbba','aabbbbbaa','aabbbbaaa','.abbbba..','..abbaa..','...ada...','..aaaaa..','..abbba..'],pal)
    }
    for(let j=-3;j<=3;j++)r(x+6-Math.abs(j),y-2+j,3,1,'#693d3d')
  }
  function structure(col,heal){
    const x=center(col),y=90,b=heal?4:zone,colors=roofs[b],w=heal?37:41;
    const wall=['#fbe3a9','#f2d6a6','#ffebb7','#d3d7ef','#ffeed4'][b],shade=['#dd9e63','#c9895a','#e9ab6b','#7a7bb3','#e4a46b'][b];
    disk(x,y,w+4,6,P[3]);
    if(!heal&&zone===3){
      castle(x);
      for(const s of [-1,1]){
        let k=x+34*s;rect(k-10,18,21,73,shade,ink,2);r(k-8,23,12,60,wall);r(k-6,24,3,56,'#edf4ff');
        roof(k,1,12,25,colors,true);r(k-9,34,17,3,colors[0]);rect(k-11,79,23,7,colors[1]);win(k,49)
      }
    }
    rect(x-w,y-49,w*2+1,50,shade,ink,2);r(x-w+3,y-46,w*2-9,37,wall);
    for(let i=0;i<19;i++)r(x-w+4+rng(2*w-13),y-35+rng(25),4,2,i%2?shade:'#fff5d6');
    rect(x-w-1,y-9,w*2+3,10,shade);r(x-w,y-8,w*2+1,2,white);
    for(let u=-w+2;u<w-1;u+=9)r(x+u,y-6,1,5,'#874a4a');
    for(let s of [-1,1]){
      const a=x+(w-4)*s;
      rect(a-3,y-39,7,33,colors[1]);r(a-2,y-37,2,30,colors[3]);rect(a-4,y-12,9,7,shade);r(a-3,y-11,7,2,white);
      if(zone!==3||heal)win(x+s*(w-14),y-22)
    }
    rect(x-12,y-30,25,30,colors[0],ink,2);
    rect(x-9,y-26,19,23,'#4c3246','#42283e');
    r(x-8,y-25,16,21,'#332943');r(x-6,y-23,12,19,'#634654');r(x-6,y-23,12,4,'#49314b');
    r(x-6,y-7,12,3,'#ffbf6b');r(x-5,y-12,2,2,gold);
    for(let i=0;i<3;i++){
      rect(x-13-i*2,y-3+i*4,27+i*4,5,'#b48d78','#5f4d5e');r(x-12-i*2,y-2+i*4,25+i*4,2,white)
    }
    if(heal){
      rect(x+18,16,11,23,'#d87d59');r(x+20,19,4,10,'#ffc995');rect(x+16,14,15,6,'#f29668');
      roof(x,25,w+3,20,colors,false)
    }else{
      if(zone===0){
        roof(x,9,34,17,colors,false);
        for(let side of [-1,1]){
          let a=x+side*36;
          rect(a-2,9,4,24,'#935136');rect(a-6,14,12,13,'#b7413b');r(a-4,15,8,9,'#ff8249');r(a-3,16,2,7,'#ffdc73');r(a-1,27,2,5,gold)
        }
      }else if(zone===1){
        for(let s of [-1,1]){crystal(x+27*s,36,25);crystal(x+35*s,38,16,true)}
      }
      if(zone===0)roof(x,26,w+4,16,colors,false);
      if(zone===1)dome(x);
      if(zone===2)roseHall(x);
      if(zone===1)for(let d of [-1,1])wheel(x+25*d,36,8,.2)
    }
    const ty=heal?13:zone===0?5:2;
    if(heal||zone===3)roof(x,ty,19,heal?31:39,colors,true);
    if(zone===0&&!heal){
      for(let s of [-1,1]){
        for(let h of [27,43])for(let i=0;i<11;i++){
          let k=x+(h===27?26:38)*s+i*s;
          const off=Math.floor((i/5)**2);
          r(k,h-off-1,1,6,ink);r(k,h-off,1,3,gold);
          if(i===10)spark(k,h-off,2)
        }
      }
      rect(x-21,12,43,7,'#33986e');r(x-19,13,39,1,'#d9ffc1');
      rect(x-11,8,23,5,'#f1b347');r(x-8,9,17,1,'#fff99a')
    }
    crest(x,heal?38:33,heal?-1:zone);
    if(zone===3&&!heal){
      for(let d of [-1,1]){
        let k=x+d*35;
        rect(k-10,27,21,62,'#6970ae',ink,2);r(k-8,28,12,57,'#b7c7ea');r(k-7,29,3,55,'#e4f8fa');
        rect(k-11,78,23,8,'#827fbe');r(k-10,79,21,2,'#ffe198');
        rect(k-5,50,11,23,'#315592');r(k-3,51,6,19,'#50dda8');r(k-3,51,2,19,'#a4f3e6');r(k-4,61,9,2,'#53668e');
        for(let j=0;j<3;j++)rect(k-8+j*6,34,5,8,'#8b5bcf');
        roof(k,3,12,26,colors,true);spark(k,6,3);
        r(k-d*12-2,56,6,19,'#66459d');r(k-d*12-2,72,6,2,gold)
      }
      rect(x-13,59,27,4,gold);spark(x,55,5,'#ffd667')
    }
    if(zone===0&&!heal){
      for(let s of [-1,1]){
        let xx=x+s*35;rect(xx-4,55,9,19,'#bd4a44');r(xx-3,56,6,13,'#ff6b46');r(xx-3,60,7,2,'#ffcf5c');r(xx,75,1,4,'#d4493e')
      }
    }
  }
  function fountain(x,y){
    for(let j=0;j<3;j++){
      disk(x,y-j*3,28,10,ink);disk(x,y-1-j*3,26,9,j===1?'#9696a1':'#ffdfae')
    }
    disk(x,y-7,23,7,'#5a9fbe');disk(x,y-6,19,5,'#72e4ef');
    rect(x-5,y-28,11,22,'#ac9e8c');r(x-4,y-27,4,19,'#fff8c9');
    disk(x,y-22,14,6,'#675771');disk(x,y-24,13,5,'#f6da9a');disk(x,y-25,10,3,'#52ceec');
    for(let i=-1;i<=1;i++)r(x+i*8-1,y-24,3,18,'#9af8f8');
    for(let s of [-1,1]){
      line(x,y-38,x+s*9,y-42,'#7adcff',2);line(x+s*9,y-42,x+s*14,y-37,'#edffff',2)
    }
    r(x-1,y-39,3,14,'#b3ffff');r(x,y-40,1,13,'#efffff')
  }
  function mill(x,y){
    rect(x-17,y-44,35,47,'#b87c57');r(x-15,y-41,26,41,'#ffe19c');
    rect(x-19,y-5,39,8,'#ac704e');r(x-17,y-4,34,2,white);
    win(x,y-12);roof(x,y-62,21,20,roofs[1],true);
    rect(x-20,y-31,41,4,'#ab694c')
  }
  function blades(x,y,a){
    for(let i=0;i<4;i++){
      let cos=Math.cos(a+Math.PI/2*i),sin=Math.sin(a+Math.PI/2*i);
      for(let j=0;j<=33;j++){
        for(let k=j>=10?-7:-1;k<=1;k++){
          let u=Math.round(x+j*cos-k*sin),v=Math.round(y+j*sin+k*cos);
          r(u,v,2,2,k>=-1||k===-7||j===10||j===33?ink:(j%7===0?'#c69147':k===-6?'#ffdf8b':white))
        }
      }
    }
    disk(x,y,6,6,ink);disk(x,y,4,4,'#f68c33');disk(x-1,y-1,3,3,'#ffda54');r(x-2,y-2,2,2,white)
  }
  function beacon(x,y){
    for(let i=0;i<3;i++){
      rect(x-20+i*3,y-i*6,41-i*6,7,'#5a5f9d');r(x-19+i*3,y-i*6+1,39-i*6,2,'#b9cbff')
    }
    crystal(x,y-13,33,true);crystal(x-12,y-7,19);crystal(x+9,y-8,23)
  }

  const hero=[
    '......bbbbbbbb......','....bbwwllllllbb....','...bwwllemmeelllb...','..bwlleemmmmmeellb..','..blllemmmmmmeellb..',
    '.bbllleeeeeeeeellbb.','.bwllmmmmmmmmmmlllb.','blbbbbbbbbbbbbbbbblb','bbhiiiiiiiiiiihhhhbb','bhhiilliiihiiiihhhhb',
    '.bhiihihhihhihhihhb.','.bhihhbbshhbbshhihb.','.bhhbsffbssfffbhhhb.','.bhbfbbffffffbbfbhb.',
    '..bbfbbffffffbbfbb..','..bsfbbffffffbbfsb..','...bfpfffssfffpfb...','....bsffffffffsb....','.....bbsffffsbb.....'
  ];
  const doc=[
    '.....bb....bb.......','....bwwb..bwwb......','..bbwwwwbbwwwwbbb...','.bwwwwwwwwwwwwwwwb..',
    '..bwwwwwwwwwwwllb...','.bwwwllllwwwllllwb..','bwwwllllsllsslllwwb.','.bwllfsssssssfslwwb.',
    'bwwbsfffffffffslwwb.','bwlbffffffffffffblb.','.blbfbbbbffbbbbfbwb.','.bbbbtttbbbbtttbbbb.',
    '.bsbbtwibffbtwibbsb.','.bsbbtttbffbtttbbsb.','..bbfbbbffffbbbfbb..','...bfpffssssffpfb...',
    '....bsfwwwwwwfsb....','.....bbfssssfbb.....','.......bbbbbb.......'
  ];
  const nurse=[
    '......bbbbbbbb......','.....bwwweewwwb.....','....bwwweeeewwwb....','....bwwwweewwwwb....',
    '...bllllllllllllb...','..bkkkkkkkkkkkkkkb..','.bkppppkkkkkkkkppkb.','.bpppkkkpppkkkpppkb.',
    '.bppkkkppkkppkkkppb.','bkkkkskpksskkkskkkb.','bkeksssksffsssskekb.',
    '.bkbsfffffffffffbb..','.bkbfbbffffffbbfbb..','.bkbfbbffffffbbfbb..','.bsbfbbffffffbbfbsb.',
    '..bbfppffssffppfbb..','...bsfffffffffsb....','....bbsffffffsbb....','......bbbbbbbb......'
  ];
  const palette={b:'#20233f',w:'#fff9e5',l:'#b3c7db',e:'#de3b38',m:'#ff8741',i:'#375986',h:'#242f59',f:'#ffe3af',s:'#db9168',p:'#fc9391',t:'#83cfe0',k:'#c44d69'};
  function actor(x,y,kind,t,direction='down',walking=false){
    const kid=kind==='hero',med=kind==='nurse',sage=kind==='doctor',al=med||sage;
    let flip=direction==='left',side=flip||direction==='right',back=direction==='up';
    const bop=walking?Math.floor(t*12)%2:Math.floor(t*2)%3===2?1:0;
    const foot=walking?Math.floor(t*6)%2:0;
    x=Math.floor(x);y=Math.floor(y);
    c.save();c.translate(x,y);if(flip)c.scale(-1,1);
    for(let s of [-1,1]){
      let u=s===-1?-5:1,v=14-Number(walking&&(s===1)===!!foot)*2;
      rect(u-1,v-4,6,6,'#4c639a');r(u,v,4,1,'#dbecff');r(u,v-2,4,2,kid?'#d85036':'#6a5a81')
    }
    c.translate(0,-bop);
    const coat=al?'#fff6e0':kind==='pilot'?'#8b4caa':kind==='sailor'?'#285087':'#399eaa',dark=al?'#99afcd':'#285285';
    rect(-6,1,12,10,dark);r(-5,4,9,5,coat);r(-5,6,1,3,white);
    for(let s of [-1,1]){
      let u=s===-1?-8:4,v=4+(walking&&s===1?bop:0);
      rect(u,v,5,6,dark);r(u+1,v+1,3,3,coat);rect(u,v+4,5,4,'#ffc68f')
    }
    if(back||side){
      rect(side?-9:-6,3,side?6:12,10,'#804048');r(side?-8:-5,4,side?4:10,5,'#c7743c');r(side?-8:-5,8,side?4:10,1,'#ffcd55');r(side?-8:-4,5,side?2:8,1,'#ffc072')
    }else{
      r(-2,3,4,6,al?'#228ca4':'#24669b');r(-1,6,2,2,gold)
    }
    if(kid){
      line(-5,3,-10,5,'#912f36',3);line(-6,3,-10,4,'#ff734c',2);
      r(-6,2,12,3,'#ab3033');r(-5,2,11,2,'#ff7442')
    }
    let skin={...palette};
    if(!kid&&!al){skin.l=kind==='pilot'?'#b777df':kind==='sailor'?'#faf0c0':'#8fd79e';skin.e='#41688f';skin.m=kind==='sailor'?'#3b8bd0':'#ffaa45';skin.h='#673d41'}
    mat(-10,-15,sage?doc:med?nurse:hero,skin);
    if(kind==='pilot'){
      rect(-8,-10,16,4,'#7d3f3c');
      for(let u of [-7,1]){rect(u,-11,6,6,'#ffcf45',ink);r(u+1,-10,4,4,'#56bfdd');r(u+1,-10,2,1,white)}
    }
    if(kind==='sailor'){rect(-10,-9,20,3,'#ffefb4');spark(0,-11,3)}
    if(back){
      r(-8,-6,16,7,ink);r(-7,-6,14,6,palette.h);r(-7,-6,14,2,'#35547f');
      for(let i=-6;i<6;i+=3)r(i,-5,2,3,'#365381');
      r(-3,-11,6,3,'#9c3738');r(-2,-10,4,1,white)
    }else if(side){
      r(-8,-6,10,7,ink);r(-7,-6,9,6,palette.h);r(-8,-6,6,3,'#35547f');r(-2,-3,4,4,'#f2b27e');r(-1,-3,3,2,palette.f);
      r(4,-8,8,2,ink);r(4,-9,7,2,'#ec5d38');r(1,-5,3,3,palette.s);r(2,-3,2,3,palette.f)
    }else if(!sage&&Math.floor(t*9)%33===31){
      for(let u of [-5,3]){r(u,-2,2,3,palette.f);r(u,-1,2,1,ink)}
    }
    c.restore()
  }
  const avatarCache=new Map();
  function person(ctx,kind,x,y,size,t=0){
    const key=kind+':'+(Math.floor(t*9)%33===31?'blink':Math.floor(t*2)%3);
    if(!avatarCache.has(key)){
      const tile=document.createElement('canvas');tile.width=tile.height=34;
      let saved=c;c=tile.getContext('2d');c.imageSmoothingEnabled=false;actor(17,17,kind,t);c=saved;
      avatarCache.set(key,tile)
    }
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(avatarCache.get(key),Math.round(x-size/2),Math.round(y-size/2),Math.floor(size),Math.floor(size))
  }
  function chest(x,y,open){
    disk(x,y+10,13,4,P[4]);rect(x-12,y-6,25,16,'#7a3839',ink,2);
    rect(x-11,y-9,23,5,'#f7883b');r(x-10,y-8,21,2,'#ffdf65');
    r(x-10,y-6,20,4,'#e76134');r(x-10,y+1,21,6,'#c84b32');
    if(open){r(x-10,y-7,21,8,'#432942');r(x-9,y-6,19,2,'#6c3646')}
    for(let s of [-1,1]){rect(x+s*8-1,y-8,4,17,'#ffbf3b','#873825');r(x+s*8,y-7,1,15,'#fff195')}
    rect(x-12,y-2,25,4,'#fdbf3e');rect(x-3,y-3,7,8,gold,'#6f3c31');r(x-1,y,3,2,ink);r(x,y+2,1,1,ink);r(x-2,y-2,4,1,white)
  }
  function bubble(x,y,text){
    rect(x-9,y-7,19,13,white,ink);r(x-8,y+5,17,1,'#e2b367');
    tri(x,y+5,3,3,ink);r(x-1,y+5,3,2,white);r(x,y+7,1,1,ink);
    if(text==='talk')for(let i=-1;i<=1;i++)r(x+i*4-1,y-2,2,2,ink);
    if(text==='heal'){r(x-1,y-5,3,9,'#f13544');r(x-4,y-2,9,3,'#f13544')}
  }
  function arrow(x,y,s,t){
    let off=Math.round(Math.sin(t*5)*2)*s;
    c.save();c.translate(x+off,y);c.scale(s,1);
    for(let j=0;j<2;j++)for(let i=-7;i<=7;i++){
      const w=7-Math.abs(i),f=j?'#ffef74':ink;
      r(w-5+j,i-1+j,7-j*2,3-2*j,f)
    }
    r(-7,-3,3,7,ink);r(-6,-2,1,5,white);c.restore()
  }
  function staticMap(){
    cache=document.createElement('canvas');cache.width=W;cache.height=H;
    c=cache.getContext('2d');c.imageSmoothingEnabled=false;seed=56318+zone;P=style[zone];
    for(let j=0;j<9;j++)for(let i=0;i<15;i++){
      const x=i*32,y=j*32,k=cell(i,j);
      lawn(x,y);
      if(k==='road'||k==='prev'||k==='next')road(x,y);
      if(k==='lake')lake(x,y);
      if(k==='lawn'&&rng(10)<6)flowers(x+4,y+9,zone===2?11:3)
    }
    for(let j=0;j<9;j++)for(let i=0;i<15;i++)if(cell(i,j)==='grass')weeds(i*S,j*S);
    for(let i=0;i<15;i++)if(cell(i,0)!=='lake')tree(center(i),17+(i%2)*5,.94,1);
    for(let [x,y] of M.trees)tree(center(x),center(y)+8,.97);
    if(zone===0)fountain(center(7),54);
    if(zone===1){
      bridge();
      for(let x of [5,8])for(let y of [2,6])crystal(center(x),center(y)+6,19+rng(14),!!(y===6));
      for(let [x,y] of [[202,41],[223,31],[216,85],[251,242],[226,259],[193,223]]){
        disk(x,y+2,9,6,'#2d799a');disk(x,y,9,5,'#2f976b');disk(x-1,y-1,7,4,'#88cf69');
        line(x-1,y-2,x+5,y+4,'#3b8857');if(x%2===0)flower(x,y-3,'#ff94aa')
      }
    }
    if(zone===2){
      mill(center(7),62);
      for(let [u,v] of [[171,66],[261,70],[164,211],[300,231],[418,243]])flowers(u,v,29,38)
    }
    if(zone===3)beacon(center(3),52);
    structure(M.heal.x,true);structure(M.gym.x,false);
    waySign(center(M.heal.x-1),true);waySign(center(M.gym.x-1),false);
    if(!zone)tree(4,151,.94,1);
    if(zone===3)tree(478,150,.99,1);
    for(let i=0;i<15;i++){
      if(zone===1&&i>4&&i<9)continue;
      tree(center(i),283+(i%2)*7,.85+rng(12)/100,i%3)
    }
  }
  function ambience(t){
    if(zone===1){
      for(let i=0;i<22;i++){
        const a=176+(i*51+Math.floor(t*9))%93,b=(i*41+Math.floor(t*6))%290;
        if(b>108&&b<176)continue;
        r(a,b,3+i%4,1,'#a1edf4');r(a+4,b-1,4,1,'#85d9ff')
      }
      wheel(173,117,10,t*.75);wheel(276,159,10,-t*.75)
    }
    if(zone===0){
      for(let i=0;i<8;i++){
        const a=i%2===0?-1:1,q=(t*1.25+i*.144)%1;
        r(240+a*(4+11*q),15+24*q*q,2,3,'#e0ffff');
        r(232+(i%3)*8,31+(i+t*30)%16,1,3,'#e8ffff')
      }
    }
    if(zone===2){
      for(let s of [-1,1]){
        const colors=['#e9555e','#ffaa3c','#ffef6e','#7bcd5b','#6ee4f2','#9768cf'];
        const height=i=>16+Math.round(17*Math.sin(i/108*Math.PI));
        for(let i=0;i<=108;i++)r(240+s*i,height(i),1,2,'#774641');
        for(let j=0;j<7;j++){
          const i=7+j*15,k=240+s*i,h=height(i);
          for(let q=0;q<10;q++){
            let w=5-Math.floor(q/2),a=Math.floor(k+Math.sin(t*4+i)*q/5);
            r(a-w,h+q,w*2+1,1,'#724941');
            r(a-w+1,h+q,w*2-1,1,q===0?white:colors[j%6])
          }
        }
      }
      blades(center(7),33,t*.86)
    }
    if(zone===3){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+t*.46;
        spark(112+Math.round(Math.cos(a)*26),25+Math.round(Math.sin(a)*14),i%3+1,'#ffe783')
      }
      for(let i of [-1,1])spark(240+60*i,6,2+Math.floor(t*3)%3)
    }
    for(let i=0;i<24;i++){
      const x=Math.floor((i*139+19*t)%W),y=Math.floor((i*47+t*7+Math.sin(t*3+i)*3)%H);
      if(zone===3||zone===1){if((i+t*2)%3<1)spark(x,y,1+i%2,'#ecffff')}
      else if(i<14){r(x,y,3,1,zone===0?'#fffdb1':'#fff8df');r(x+1,y-1,1,1,zone===0?'#d0ff97':'#ffe8d6')}
    }
    if(zone>0)arrow(15,144,-1,t);
    if(zone<3)arrow(464,144,1,t);
    const x=center(M.gym.x);
    for(let i=0;i<3;i++){let y=89-i*2+Math.round(Math.sin(t*3)*2);r(x-i,y,i*2+1,2,gold)}
  }
  function draw(ctx,t=0){
    if(!rare)enter(0);
    if(!cache)staticMap();
    c=ctx;c.imageSmoothingEnabled=false;c.drawImage(cache,0,0);
    ambience(t);
    const ch=M.chest,opened=window.RPG?.state?.open?.includes(boxKey()),x=center(ch.x),y=center(ch.y);
    chest(x,y,opened);if(!opened)spark(x+9,y-12,Math.floor(t*4)%3+1);
    const nx=center(M.heal.x+1),ny=center(3);
    disk(nx,ny+11,10,4,P[4]);actor(nx,ny-3,'nurse',t);
    const n=M.npc,dx=center(n.x),dy=center(n.y);
    disk(dx,dy+11,10,4,P[4]);actor(dx,dy-3,['doctor','pilot','sailor','pilot'][zone],t);
    bubble(dx,dy-26+Math.round(Math.sin(t*3)), 'talk');
    if(aim){
      for(const q of route)r(center(q.x)-1,center(q.y)-1,3,3,white);
      const a=center(aim.x),b=center(aim.y);
      for(let v of [-1,1])for(let u of [-1,1]){
        line(a+v*13,b+u*12,a+v*6,b+u*12,white,2);line(a+v*13,b+12*u,a+v*13,b+u*6,white,2)
      }
    }
    if(!rare.hidden){
      const {x,y}=visitorPosition();
      disk(x,y+13,12,4,P[4]);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8+t*.6;
        const k=16+Math.floor((i+t*5)%6);
        const px=x+Math.round(Math.cos(a)*k),py=y+Math.round(Math.sin(a)*k);
        if(i%2)r(px,py,2,2,'#ffe954')
      }
      window.Monsters.draw(c,rare.line*3,x,y,31,t,{shiny:true});
      for(let i=0;i<4;i++){
        const a=i*1.57+t*.8,xx=x+Math.round(Math.cos(a)*17),yy=y+Math.round(Math.sin(a)*16);
        const s=Math.floor(t*5+i)%3+1;spark(xx,yy,s+2,'#b7801d');spark(xx,yy,s+1,'#fff472')
      }
    }
    const f=walk?Math.min(1,walk.time/.153):0;
    const px=center(player.x)+Math.round((walk?walk.to.x-player.x:0)*f*32);
    const py=center(player.y)+Math.round((walk?walk.to.y-player.y:0)*f*32);
    disk(px,py+10,11,4,'#3a584c');actor(px,py-3,'hero',t,facing,!!walk);
    if(cell(player.x,player.y)==='grass'&&(!walk||f<.34)){
      for(let a=-9;a<=9;a+=3){
        let q=clock-sway<.3?3:0;
        line(px+a,py+14,px+a-2,py+10-q,P[4],2);line(px+a-2,py+10-q,px+a+1,py+11-q,P[1])
      }
    }
  }
  return {enter,draw,update,go,move,act,pos,points,spawn,person}
})();




