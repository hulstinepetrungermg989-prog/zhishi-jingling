/* 48×48 索引精灵图集。角色各有前、侧背两套构图。填充、勾边和高光均在原生像素格内完成。 */
(()=>{
'use strict';
const size=48,cache=new Map(),ink='#241f43',milk='#fff5d9',white='#fffef4',shadow='#d29b91',shell='#ffd8af',cool='#9cb5de',warm='#ff8b77';
const ramp=s=>s.split(' ').map(c=>'#'+c);
const jade=ramp('142f45 106165 129176 24c98a 8dee9c e8ffa1');
const herb=ramp('18444b 218655 47ae45 96d73a d4f549 feffb3');
const sky=ramp('1c245a 304491 3068cb 2bb5f5 72eafa d4ffff');
const violet=ramp('331854 492985 7d51cd af72eb e4aeff fff3ff');
const ember=ramp('62213f a83346 e84739 ff862e ffc84b fff27b');
const gold=ramp('6e342c ac4d23 e88423 fcb836 ffe852 ffffc3');
const rose=ramp('5b1c52 9d2864 e74277 ff7595 ffc0ac fff5d6');
const mist=ramp('25254a 515d95 859cd3 bbdcfa f1fcff ffffff');
const dusk=ramp('201c3a 33315d 424984 5e6eae 84a5e7 bbebfa');
const cream=ramp('772a44 b44945 f47632 ffaf48 ffdb87 fff3bf');
const mint=ramp('103056 0a5d78 118994 20cdda 66eff3 c8ffee');
const colors=[
  [jade,herb,ember],[jade,herb,ember],[jade,herb,gold],
  [cream,dusk,rose],[gold,jade,rose],[ember,jade,gold],
  [sky,mint,gold],[sky,mint,violet],[dusk,sky,gold],
  [ember,gold,sky],[gold,ember,sky],[dusk,sky,gold],
  [cream,violet,gold],[cream,violet,sky],[cream,rose,violet],
  [mist,mint,rose],[mist,violet,rose],[mist,violet,mint]
];
const rare=[
  [violet,rose,gold],[violet,rose,gold],[rose,violet,gold],
  [mint,violet,gold],[violet,sky,gold],[sky,violet,mint],
  [jade,herb,gold],[rose,gold,sky],[violet,rose,mint],
  [sky,mint,rose],[mint,violet,gold],[dusk,rose,mint],
  [sky,rose,gold],[jade,rose,mint],[sky,violet,herb],
  [cream,rose,gold],[cream,rose,sky],[dusk,rose,gold]
];
function raster(id,phase,back,shiny){
 const grid=Array.from({length:size},()=>new Array(size));
 const [a,b,d]=(shiny?rare:colors)[id];
 const up=[0,1,2,1,0][phase],blink=phase===4,flick=[0,-1,0,1,0][phase];
 let sx=0,sy=0,flip=1;
 const point=(x,y,c)=>{x=sx+x*flip;y+=sy;if(x>=0&&x<=47&&y>=0&&y<=47)grid[y][x]=c};
 function at(x,y,fn,mirror=1){
   const X=sx,Y=sy,S=flip;sx+=x*flip;sy+=y;flip*=mirror;fn();sx=X;sy=Y;flip=S
 }
 function box(c,x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)point(i,j,c)}
 function line(c,...p){
   for(let k=2;k<p.length;k+=2){
     let x=p[k-2],y=p[k-1],dx=p[k]-x,dy=p[k+1]-y,n=Math.max(1,Math.abs(dx),Math.abs(dy));
     for(let j=0;j<=n;j++)point(x+Math.round(dx*j/n),y+Math.round(dy*j/n),c)
   }
 }
 function poly(c,...p){
   let y1=99,y2=-99;
   for(let j=1;j<p.length;j+=2){y1=Math.min(y1,p[j]);y2=Math.max(y2,p[j])}
   for(let y=y1;y<=y2;y++){
     const q=[];
     for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
       const h=p[i+1],g=p[j+1];
       if((h<=y&&g>y)||(g<=y&&h>y))q.push(p[i]+(y-h)*(p[j]-p[i])/(g-h))
     }
     q.sort((i,j)=>i-j);
     for(let j=0;j<q.length;j+=2)for(let x=Math.ceil(q[j]);x<=q[j+1];x++)point(x,y,c)
   }
   line(c,...p,p[0],p[1])
 }
 function o(c,...p){poly(c,...p);line(ink,...p,p[0],p[1])}
 function dot(c,x,y,rx,ry=rx){
   for(let j=-ry;j<=ry;j++){
     const span=Math.floor((rx+.42)*Math.sqrt(1-(j/(ry+.38))**2));
     box(c,x-span,y+j,span*2+1,1)
   }
 }
 function pearl(x,y,r,p){
   dot(ink,x,y,r);dot(p[1],x,y,r-1);dot(p[3],x,y-1,r-2);
   box(p[5],x-1,y-r+1,2,1);point(x-1,y-r+2,white)
 }
 function gem(x,y,w,h,p){
   o(p[2],x-w,y,x,y-h,x+w,y,x,y+h);
   poly(p[4],x-w+1,y,x,y-h+1,x+w-1,y);
   line(p[5],x-w+1,y,x,y-h+1);line(p[1],x,y+h-1,x+w-1,y);
   line(p[3],x,y,x,y+h-2);point(x-1,y,white)
 }
 function star(x,y,p=gold){
   at(x,y,()=>{
     o(p[3],0,-5,2,-2,5,-2,3,1,3,4,0,3,-3,4,-3,1,-5,-2,-2,-2);
     line(p[5],-3,-1,-1,-1,0,-3);line(p[2],-2,2,0,1,2,2);
     point(-1,0,white)
   })
 }
 function eye(x,y,p,wide=1,mean=false){
   if(blink){line(ink,x-2,y,x-1,y+1,x+1,y+1,x+2,y);return}
   if(wide){
     box(ink,x-1,y-3,3,7);box(ink,x-2,y-2,5,5);
     box(p[0],x-1,y,3,2);box(p[2],x-1,y+1,3,1);box(p[4],x-1,y+2,2,1);
     box(white,x-1,y-2,2,2);point(x+1,y+1,white)
   }else{
     box(ink,x-1,y-2,3,5);point(x,y-3,ink);point(x,y+3,ink);
     box(p[2],x-1,y+1,2,1);point(x,y+2,p[4]);point(x-1,y-2,white);point(x-1,y-1,white)
   }
   if(mean)line(ink,x-3,y-1,x+1,y-4,x+3,y-4)
 }
 function tick(x,y,p){
    line(p[0],x-2,y,x+2,y);line(p[2],x,y-2,x,y+2);point(x,y,white)
 }
 function paw(x,y,p,k=1){
   at(x,y,()=>{
     o(p[1],-4,0,-2,-5,3,-6,5,-3,5,1,3,3,-3,3);
     poly(p[3],-3,0,-2,-3,2,-4,4,-2,3,1,1,2,-2,2);
     box(p[4],-2,-2,3,2);point(-2,2,p[1]);point(1,2,p[1])
   },k)
 }
 function body(x,y,p,rr=0){
   at(x,y,()=>{
     const w=rr+9;
     o(p[1],-w,-1,-w+3,-8,-2,-11,w-4,-10,w+1,-6,w+2,-2,w,4,4,7,-4,7,-w,4);
     poly(p[2],-w+1,-1,-w+5,-9,1,-8,w,-5,w+1,0,w-3,4,2,6,-4,5,-w+1,3);
     poly(p[3],-w+1,0,-w+4,-7,1,-7,w-3,-4,w-4,1,w-7,4,-5,4);
     if(!back){
       poly(shell,-6,4,-8,0,-6,-5,2,-5,4,0,2,5,-2,6);
       poly(milk,-6,3,-7,-1,-5,-5,1,-4,2,1,0,4,-4,4)
     }else line(p[4],-6,1,-4,-3,0,-4,2,-3)
   })
 }
 function scarf(x,y,p){
   at(x,y,()=>{
     o(p[2],-10,-2,8,-5,11,-2,8,1,1,4,-7,3,-10,1);
     line(p[4],-8,0,-3,1,2,1,8,-2);
     line(p[1],-3,2,2,2,6,0);
     if(back){
       o(p[3],2,0,5,-3,13,-2,17,-5,16,0,12,3,8,2,11,4,13,8,8,7,4,4);
       line(p[5],5,-2,11,-1,14,-2);line(p[2],6,2,10,6)
     }else pearl(-3,2,3,gold)
   })
 }
 // 侧背头部单独绘出近侧眼睛、颊部与脑后花纹。
 function head(x,y,p,style='cub'){
   at(x,y,()=>{
     o(p[1],-14,0,-12,-6,-8,-10,-3,-12,5,-12,10,-9,13,-4,14,3,12,7,7,10,1,11,-7,10,-12,7,-14,4);
     poly(p[2],-13,2,-11,-6,-6,-10,0,-11,7,-10,11,-6,13,-2,12,4,8,8,2,9,-7,9,-12,6);
     poly(p[3],-13,1,-11,-6,-6,-10,1,-11,7,-9,10,-5,10,2,5,6,-6,7,-12,4);
     poly(p[4],-11,-4,-8,-8,-3,-10,2,-10,7,-8,9,-5,5,-6,0,-4,-5,-6,-8,-4);
     box(p[5],-6,-8,4,1);box(p[5],-8,-7,2,1);point(3,-8,p[5]);
     const animal=['cub','fox','cat','wolf','bunny','flame'].includes(style);
     if(animal){
       poly(shell,-13,3,-8,3,-5,4,-2,3,4,4,10,2,12,3,10,7,5,9,0,10,-7,9,-12,6);
       poly(milk,-13,3,-8,3,-5,4,-1,3,3,5,8,4,10,3,9,6,4,8,-5,9,-11,6);
       if(back){poly(p[2],-2,4,4,0,12,1,11,5,6,9,1,10,-4,9,-8,7);
         poly(p[3],0,0,8,-2,8,4,3,7,-4,6)}
     }
     if(back){
       eye(-10,0,d,1);box(warm,-10,4,3,1);
       if(animal)line(ink,-14,3,-13,4,-12,3);
       if(style==='cat'||style==='fox')for(let i=0;i<3;i++)line(p[1],9+i,1+i*2,5+i,2+i*2);
       return
     }
     eye(-10,0,d,1);eye(3,0,d,1,style==='wolf');
     line(warm,-12,4,-10,4);line(warm,6,4,9,4);point(7,5,rose[3]);
     if(animal){
       box(ink,-7,3,3,1);point(-6,4,ink);
       if(style==='cat'||style==='bunny')line(ink,-9,5,-8,6,-6,5,-4,6,-3,5);
       else {line(ink,-8,5,-7,6,-5,6,-3,5);box(rose[2],-6,7,2,1)}
     }
   })
 }
 function sprout(x,y,p){
   at(x,y,()=>{
     o(p[1],0,3,-3,0,-9,0,-13,-3,-15,-8,-8,-8,-4,-6,0,-2,4,-7,10,-10,16,-10,14,-5,10,-1,4,0,2,3);
     poly(p[3],-13,-7,-8,-7,-4,-5,-1,-1,-8,-1,-12,-3);
     poly(p[3],2,-2,6,-7,11,-9,14,-9,12,-5,8,-3);
     line(p[4],-13,-7,-9,-7,-5,-5);line(p[4],5,-6,9,-8,14,-9);
     line(p[2],-11,-5,-8,-5,-4,-2);line(p[1],3,-1,7,-5,11,-6);
     box(p[5],8,-8,3,1);point(-10,-6,p[5]);point(-4,-4,p[5])
   })
 }
 function ear(x,y,p,s,mark,high=0){
   at(x,y,()=>{
     o(p[1],-5,2,-3,-5,3,-10-high,7,-12-high,8,-4,6,3,1,6,-3,4);
     poly(p[3],-4,1,-1,-5,6,-10-high,7,-4,6,1,1,5);
     line(p[4],-3,0,0,-5,5,-9-high);
     if(!back||s===-1){
       poly(p[0],-2,1,5,-7-high,5,-1,2,4);
       poly(mark,-1,2,4,-4-high,3,1,1,3)
     }else{line(p[2],1,3,5,0,6,-4);line(p[5],1,-5,4,-7-high)}
     line(p[0],3,-9-high,6,-11-high,7,-7-high)
   },s)
 }
 function brush(x,y,p){
  at(x,y,()=>{
    o(p[1],-6,3,0,-3,0,-9,2,-14,6,-16,7,-22,9,-20,12,-14,12,-7,10,-2,5,3,-1,5);
    poly(p[3],-4,3,2,-3,1,-11,5,-14,10,-12,11,-8,8,-2,3,2);
    line(p[4],2,-4,2,-10,5,-13);
    poly(milk,1,-10,2,-13,6,-15,10,-13,11,-9,8,-10,7,-7,5,-10,3,-8);
    poly(dusk[1],3,-13,7,-16,7,-20,10,-15,11,-12,8,-13,7,-11,5,-13);
    box(dusk[4],6,-15,2,1);point(8,-16,white)
  })
 }
 function seed(){
   const x=back?18:21,y=24-up;
   brush(32,38+flick,a);
   paw(17,40,a);paw(30,41,a,-1);body(23,36,a);
   scarf(23,33-up,d);
   // 两片弯曲的芽叶下藏着小小的狐耳。
   for(let s of [-1,1])at(x+s*9,y-7,()=>{
    o(a[1],-4,1,-2,-4,5,-8,6,-2,4,4,-1,4);
    poly(a[4],-2,0,-1,-4,4,-6,3,-1);poly(a[0],1,-4,4,-6,4,-3,2,0)
   },s);
   head(x,y,a);
   sprout(x-1+flick,y-10,b);
   line(a[1],x-5,y-6,x-4,y-3,x-3,y-6);point(x-4,y-5,white);
   paw(16,42,a);paw(29,42,a);if(back)brush(32,38+flick,a);else paw(32,35,a)
 }
 function fox(){
   const x=19,y=25-up;
   for(let j=0;j<2;j++)at(0,j?4:0,()=>{
     const nx=j?0:-4;
     at(nx,0,()=>{
       o(a[1],23,38,32,31,30,21,33,14,41,9+flick,44,5+flick,45,14,43,20,40,23,44,28,42,32,35,38);
       poly(a[3],28,36,34,30,32,19,40,15,43,17,38,25,41,28,38,33);
       poly(milk,31,22,34,15,42,10+flick,44,8,44,15,40,19,38,22,37,18,34,23);
       line(a[4],34,30,34,22,38,26);line(a[2],40,24,42,29,38,33)
     })
   });
   paw(25,39,a);paw(18,41,a);paw(32,41,a);body(25,35,a,2);scarf(20,33-up,d);
   ear(x-8,y-8,a,-1,warm,2);head(x,y,a,'fox');
   ear(x+8,y-8,a,1,warm,2);
   if(!back){gem(x-4,y-6,3,4,d);line(a[1],x+7,y,x+12,y-3);line(a[1],x+8,y+2,x+12,y)}
   sprout(x,y-11,b);
   paw(15,42,a);paw(30,42,a);if(back)scarf(26,34-up,d);else paw(27,35,a)
 }
 function water(){
   const x=22,y=24-up;
   pearl(6,8+flick,4,b);pearl(37,7-flick,3,a);point(33,12,b[5]);
   if(!back)carapace(34,31,0);
   paw(16,41,b);paw(30,40,a);body(23,35,a);
   for(let s of [-1,1])at(x+12*s,y-3,()=>{
     o(a[2],-4,1,4,-7,8,-8,7,-2,9,-3,7,2,4,5,-1,5);
     poly(a[4],-1,0,6,-6,5,-2,2,2,6,0,4,3,1,3);
     line(a[5],2,-2,5,-5)
   },s);
   head(x,y,a,'water');
   poly(milk,x-13,y+4,x-8,y+3,x-4,y+4,x-1,y+3,x+4,y+5,x+10,y+4,x+7,y+7,x+3,y+9,x-6,y+9,x-10,y+7);
   if(!back){
     line(ink,x-8,y+5,x-6,y+6,x-4,y+6,x-2,y+5);line(rose[2],x-6,y+7,x-5,y+7);
     line(white,x-7,y-5,x-3,y-5);line(white,x-5,y-7,x-5,y-3)
   }
   // 头顶浪花状的水冠。
   at(x,y-10,()=>{
      o(a[3],-6,1,-5,-3,1,-10,1,-5,6,-8,7,-3,5,1,1,3);
      poly(a[4],-5,0,-4,-3,0,-7,-1,-2,5,-6,3,-2,0,1);
      line(a[5],-3,-2,-1,-5);line(a[2],1,2,5,0,6,-3)
   });
   if(!back){
     paw(16,42,b);paw(30,42,a);
     for(let j=0;j<3;j++)pearl(18+j*4,35+up,2,j===1?rose:d);
     at(29,36,()=>{o(a[2],-1,-3,6,-4,7,-1,3,4,-1,3);line(a[4],1,-2,5,-3)})
   }else {carapace(31,31,0);paw(21,42,a)}
 }
 function tailcat(){
    at(0,flick,()=>{
      o(a[1],23,39,35,31,39,25,37,20,35,15,39,10,44,12,46,17,43,20,45,25,43,32,38,37,30,40);
      poly(a[3],28,38,36,31,40,25,38,18,42,20,43,26,41,31,37,35);
      line(b[1],38,30,42,32);line(b[1],40,26,43,28);line(a[5],36,33,39,29);
      star(40,13,gold)
    })
 }
 function cat(winged){
   const x=back?17:18,y=22-up;
   tailcat();if(winged)wings(31,30,1);
   paw(15,41,b);paw(27,41,b,-1);body(22,35,a);
   scarf(22,32-up,b);
   ear(x-8,y-7,a,-1,rose[3]);head(x,y,a,'cat');ear(x+8,y-7,a,1,rose[3]);
   if(!back){
     line(b[1],x-7,y-4,x-5,y-9,x-3,y-9,x-1,y-4);line(b[1],x-6,y-6,x-2,y-6);
     line(ink,x+10,y+2,x+15,y);line(ink,x+10,y+4,x+15,y+5);
     line(ink,x-12,y+3,x-16,y+2);line(ink,x-13,y+5,x-16,y+6);
     for(let i=0;i<2;i++)line(a[1],x+9,y-1+i*2,x+13,y-3+i*2);
     if(winged)star(x+11,y-6,gold);
   }else line(b[2],x+3,y-1,x+1,y+2,x+6,y+1)
   paw(13,42,b);paw(27,42,b);if(back){tailcat();if(winged)wings(27,34,1)}
   else {if(!winged)star(19,35,gold);else star(19,35,d);paw(28,36,a)}
 }

 function carapace(x,y,n){
   at(x,y,()=>{
    o(dusk[0],-11,-5,-5,-11,5,-10,10,-5,12,3,8,9,1,12,-6,10,-11,5);
    poly(n?b[3]:a[3],-10,-4,-5,-10,4,-9,9,-5,11,3,5,8,-2,10,-8,6,-10,3);
    poly(dusk[2],-9,-4,-4,-9,3,-8,8,-4,9,2,6,6,0,9,-6,7,-8,5);
    line(milk,-10,3,-7,7,0,10,6,8,10,4);
    line(dusk[0],-8,-4,-4,-1,-3,4,-6,6);line(dusk[0],1,-8,1,-6,6,-2,8,-4);
    line(dusk[0],7,5,4,3,1,4,1,8);
    if(n)gem(0,0,8,9,n===1?b:gold);
    else{
      o(d[3],-6,-3,0,-7,6,-3,6,3,1,6,-5,4);
      line(d[5],-5,-3,0,-6,4,-3);line(d[2],-4,2,0,4,5,2);
      line(d[0],0,-3,0,3);line(d[0],-3,0,3,0)
    }
   })
 }
 function wings(x,y,n){
   at(x,y+flick,()=>{
    o(mist[1],-3,2,-2,-9,4,-13,9,-21,11,-16,9,-11,14,-15,14,-10,11,-6,15,-7,13,-2,9,2,5,4);
    poly(mist[3],-2,1,-1,-8,4,-11,9,-18,8,-12,5,-8,13,-13,12,-9,7,-4,13,-5,10,-1,4,3);
    poly(milk,-1,-4,1,-10,5,-12,9,-18,8,-13,3,-7);
    line(white,4,-6,11,-11);line(white,5,-2,12,-5);
    line(rose[2],-1,-4,3,-5,5,-7);line(gold[4],0,-3,4,-4,6,-6);line(mint[3],0,-2,5,-3,7,-5);
    if(n===2)gem(0,0,4,5,b)
   })
 }
function dragon(){
   const h=up;
   // 墨染龙尾折成一个反 S，鳞片沿弧形递减。
   at(0,-h,()=>{
     o(a[1],9,21,16,13,23,16,26,22,23,30,19,32,22,36,31,36,37,30,36,24,32,21,34,15,38,11,42,6,42,12,40,17,40,20,45,26,45,33,41,39,34,43,23,44,14,41,10,36,10,31,14,25);
     poly(a[3],12,18,20,15,24,21,19,31,21,36,28,38,34,36,39,31,38,24,34,20,38,14,40,11,38,19,43,26,43,32,38,39,31,41,23,42,15,39,11,34,13,27);
     poly(milk,14,21,18,23,14,33,17,38,22,40,31,40,37,36,30,42,23,43,16,41,11,36,11,29);
     for(let i=0;i<3;i++)line(gold[2],12+i*2,34+i*3,15+i*2,33+i*2);
     for(let [u,v] of [[23,37],[28,38],[33,36],[37,33],[39,29]])line(a[1],u-1,v,u,v+1,u+2,v-1);
     o(b[2],36,20,32,12,34,6,36,10,39,4,45,3,43,7,46,6,43,13);
     line(b[5],37,15,40,8,43,5);
     line(b[4],34,9,36,14);line(b[4],40,13,44,8);
     // 一对枝叉状龙角与丝绸状的叶鬃。
     for(let s of [-1,1])at(16+7*s,12,()=>{
      o(d[2],-1,2,0,-3,4,-9,4,-4,7,-6,6,-2,3,0,2,4);line(d[5],1,0,3,-5)
     },s);
     for(let k=0;k<3;k++)at(19-k,13+6*k,()=>{
       o(a[2],-2,0,6,-4,12,-6,10,-2,13,-3,9,3,3,6,-2,6);
       line(a[4],1,0,7,-2,10,-4);line(a[1],3,3,10,0)
     });
     o(a[2],4,19,7,13,14,10,22,11,26,14,25,21,20,25,19,30,12,29,9,25,3,26,1,24,1,21);
     poly(a[3],4,21,7,15,13,11,20,12,23,15,20,21,15,23,9,22);
     poly(a[4],4,20,8,14,15,11,18,12,11,14,9,17);
     poly(milk,2,22,6,20,10,21,13,23,17,23,23,20,18,26,15,26,15,29,12,26,8,24,3,25);
     line(ink,2,22,4,23,9,23,12,21);line(ink,3,20,5,20);eye(11,17,d,1,true);
     line(gold[3],6,24,5,27,2,27,1,30);gem(17,13,3,4,d);
     if(back){
       poly(a[2],14,16,21,12,23,15,25,20,19,24,13,21);
       for(let i=0;i<3;i++)line(a[4],14,19+i*2,20,18+i*2,24,14+i*2)
     }
     o(a[2],16,26,23,26,25,30,21,32,19,30,15,31,12,29);
     line(milk,15,28,13,29);line(milk,17,30,15,30);
     gem(26,28,3,4,d);point(26,26,white)
   })
 }
 function quill(x,y,p,h,side){
   at(x,y,()=>{
     o(p[1],-3,0,-5,-h+6,-3,-h+3,0,-h,3,-h+4,5,-h+7,3,-h+12,4,-h+11,2,-2,0,1);
     poly(p[3],-2,-2,-4,-h+6,0,-h+1,0,-h+7,3,-h+6,1,-3);
     poly(p[4],-4,-h+6,0,-h+1,-1,-h+6,-3,-h+10);line(p[5],-3,-h+5,-1,-h+3);
     line(p[0],0,0,-1,-h+7)
   },side)
 }
 function bird(n){
   let x=back?17:19,y=22-up;
   at(0,flick,()=>{
     o(b[0],23,34,30,30,37,23,43,14,43,27,40,32,46,28,42,35,36,38,28,39);
     poly(b[2],27,35,39,25,42,19,41,27,35,34,42,33,37,36,29,37);
     line(b[4],31,34,37,29,41,23);
     if(n){
       o(b[2],30,30,30,21,34,12,44,4,44,13,40,18,43,17,40,24,32,31);
       poly(b[4],31,28,32,19,36,12,43,6,42,12,33,23);
       gem(39,13,3,4,rose);line(b[0],33,25,37,18)
     }
   });
   for(let i of [16,25]){
     box(ink,i-1,38,3,6);line(gold[3],i,38,i,43);line(ink,i,39,i,44,i-5,44);line(ink,i,42,i+3,44);
     line(gold[3],i-3,43,i+1,43)
   }
   body(22,33,n?a:b,2);scarf(22,30-up,d);
   head(x,y,a,'bird');
   at(x,y,()=>{
     poly(milk,-13,2,-7,0,-3,3,4,5,11,2,10,5,6,8,0,10,-8,9,-12,6);
     eye(-10,0,b,back?1:0);if(!back)eye(3,0,b,1);
     if(!back){
       o(gold[3],-11,4,-7,1,-2,3,-7,7);
       line(gold[5],-9,4,-7,2,-4,3);
       box(warm,7,4,3,2)
     }else{
       o(gold[3],-17,4,-13,1,-10,4,-12,6);
       poly(a[2],-6,1,7,-3,12,1,11,6,4,9,-2,8,-7,4)
     }
     if(n){
       for(let i=0;i<3;i++)at(2,i*2,()=>{
         o(b[2],2,-9,11,-13,20,-15,14,-9,8,-6,3,-5);line(b[4],5,-9,13,-12,17,-13)
       });
       gem(-3,-6,3,4,d);if(!back)eye(3,0,b,1)
     }else{
       o(b[1],-6,-8,-3,-13,3,-17,11,-19,6,-15,10,-15,5,-10,-1,-7);
       poly(b[3],-3,-11,3,-16,8,-18,2,-13);line(b[4],-2,-12,4,-16);
       line(milk,0,-10,5,-13);line(b[0],-7,-6,-4,-4,-2,-6)
     }
   });
   at(back?23:29,31+flick,()=>{
     o(b[1],-5,1,-4,-4,1,-7,6,-5,10,1,12,7,7,5,8,8,2,7,-3,5);
     poly(b[3],-4,1,-3,-3,2,-6,6,-3,10,5,5,2,5,5,0,4);
     line(b[5],-3,-1,0,-4,4,-3);line(b[0],-1,0,4,3);line(a[4],0,-2,5,0)
   })
 }
 function phoenix(){
   at(0,flick,()=>{
    for(let [x,y] of [[40,35],[30,42],[21,43],[12,41]]){
      o(a[1],x-4,y-6,x-3,y-10,25,23,33,22,x+3,y-6,x+3,y-2,x,y+1);
      gem(x,y-4,4,6,d);gem(x,y-4,2,3,b)
    }
   });
   at(0,-up,()=>{
     function wing(x,y,side){
       at(x,y,()=>{
        o(a[2],-2,-3,4,-10,14,-15,21,-23,20,-14,16,-9,20,-11,18,-5,14,-2,18,-2,15,3,7,7,0,6);
        poly(a[3],0,-2,6,-10,15,-14,20,-20,17,-12,8,-5,18,-9,15,-4,7,1,16,-1,12,4,4,5);
        poly(d[4],4,-5,8,-11,16,-14,20,-20,17,-14,11,-9);
        line(d[5],7,-4,16,-10);line(d[5],6,1,15,-5);
        line(a[1],5,-9,6,-3,3,1,10,4);
        gem(4,0,4,5,b)
       },side)
     }
     wing(22,26,-1);
     body(22,27,a,1);
     for(let i=0;i<3;i++){
       o(a[1],14+i*2,18,12+i*6,10,14+i*6,3+flick,17+i*6,8,15+i*4,15);
       line(d[5],14+i*2,15,14+i*6,6)
     }
     o(a[2],6,19,9,13,15,10,22,13,26,20,24,24,27,28,18,30,11,26,7,24);
     poly(a[3],7,19,10,14,15,11,19,13,22,17,19,24,13,25,8,23);
     poly(milk,7,20,12,19,16,21,24,17,21,23,16,25,15,28,12,25,9,23);
     o(gold[3],2,23,7,19,11,22,6,23,4,26);line(gold[5],4,22,7,20);
     eye(12,18,b,1,true);gem(15,12,3,4,d);
     if(back)for(let i=0;i<3;i++)line(b[1],15,19+i*2,22,17+i*2,26,14+i*2);
     wing(back?21:25,26+flick,1)
   })
 }
 function turtle(n){
  const x=14,y=26-up;
  if(n===2){
   // 玄武背部有一圈星轨与发光栅格。
   line(gold[1],5,24,10,14,23,7,38,6,45,9,45,14,35,23);
   line(gold[4],5,25,10,15,23,8,38,7,45,9,45,14,35,23);
   pearl(36,6,4,b);star(14,10,d)
  }
  function shellBack(){
    at(0,-up,()=>{
      o(a[0],18,30,16,21,20,14,29,9,38,13,44,21,46,31,42,36,30,39,17,36);
      poly(a[2],18,29,18,20,22,14,29,11,37,14,43,22,44,30,41,34,27,35);
      for(let [u,v,w,h] of [[20,21,6,8],[23,16,5,7],[28,19,7,12],[36,19,7,11],[41,24,5,7],[32,24,7,10]]){
        gem(u,v,w,h,b);line(n===2?d[3]:a[4],u-2,v-1,u,v-4,u+2,v-1)
      }
      if(n===2){
        line(d[3],17,27,26,31,38,30,45,26);line(d[5],23,30,28,31,37,31,41,29);
        star(30,23,d);pearl(41,29,3,d)
      }
      o(mist[2],16,30,25,32,41,31,46,28,46,33,41,37,22,39,14,34);
      line(milk,18,32,25,34,40,33,45,30);
      line(mist[1],21,34,24,37,40,35,45,32)
    })
  }
  if(!back)shellBack();
  paw(35,41,b);paw(12,40,a);body(23,36,a,3);
  at(x,y,()=>{
    o(a[1],-11,-3,-6,-7,-1,-10,8,-9,12,-6,12,4,6,9,-4,9,-11,6,-13,3);
    poly(a[3],-12,3,-9,-4,-2,-9,7,-8,11,-4,9,2,5,6,-9,6);
    poly(a[4],-9,-3,-1,-8,6,-7,9,-4,1,-4,-4,-2);
    poly(milk,-12,3,-8,2,-3,4,3,4,9,2,7,5,3,8,-4,8,-10,5);
    line(ink,-11,4,-9,5,-5,5,-3,4);
    eye(-5,-1,b,1,true);gem(2,-7,4,5,n===1?b:d);
    for(let k=0;k<3;k++){
      line(b[1],3+k,0+2*k,8+k,-2+2*k);
      line(b[4],3+k,1+2*k,8+k,-1+2*k)
    }
    if(!back){
      poly(b[1],5,2,12,-6,17,-6,14,-2,17,-3,12,4,8,5);
      line(b[4],9,0,14,-4);line(b[3],9,3,14,0)
    }
  });
  if(back)shellBack();
  at(0,0,()=>{
    o(a[1],16,35,22,32,27,36,26,43,12,45,11,42);
    poly(a[3],14,42,17,36,22,34,25,37,23,42);
    line(b[4],15,39,20,37,23,39);
    for(let j of [13,17,21])line(milk,j,43,j+2,41)
  })
 }
 function bolt(x,y,p){
  at(x,y,()=>{
    o(p[2],-5,8,5,-4,0,-7,7,-22,14,-19,7,-9,12,-7,8,-3,15,-2,1,7);
    poly(p[4],-2,5,7,-5,2,-8,8,-20,12,-19,5,-8,10,-7,6,-2,11,-2);
    line(p[5],3,-8,9,-19);line(p[3],8,-6,5,-7)
  })
 }
 function spark(){
   bolt(30,32+flick,b);paw(13,41,a);paw(28,41,a);
   body(22,35,a);
   at(19,24-up,()=>{
     o(a[2],-15,3,-15,-7,-9,-3,-8,-14,-5,-11,0,-20,6,-12,6,-16,11,-9,12,-3,17,-6,15,4,10,8,-8,8);
     poly(a[4],-8,-5,-6,-11,-4,-8,0,-17,6,-6,8,-11,10,-6,10,4,-7,3);
     line(b[5],0,-13,-3,-7);
   });
   head(19,24-up,b,'flame');
   at(19,24-up,()=>{
    for(let s of [-1,1])at(0,0,()=>{
      o(a[2],9,-5,15,-9,18,-11,16,-4,17,-5,15,1,11,3);
      line(b[4],11,-4,16,-8);line(b[3],11,1,15,-1)
    },s);
    gem(-3,-6,3,5,d);if(!back)eye(-10,0,d,1)
   });
   paw(15,42,a);paw(29,41,a);
   if(back)bolt(30,33+flick,b);else gem(22,36,3,4,d)
 }
 function cube(x,y,p){
   at(x,y,()=>{
     o(p[1],-5,-3,0,-5,5,-3,5,3,0,5,-5,3);
     poly(p[3],-4,-2,0,0,0,4,-4,2);
     poly(p[4],-4,-3,0,-4,4,-3,0,-1);
     line(p[5],-3,-3,0,-4,1,-4);
     line(p[0],-2,-2,-2,3);line(p[0],2,-2,2,3);line(p[0],-4,0,0,2,4,0);
     line(p[2],1,-3,3,-2);point(-3,-2,white)
   })
 }
 function lion(){
   bolt(30,33+flick,a);
   paw(34,41,a);body(27,34,a,2);
   at(20,21-up,()=>{
     for(let [u,v,j] of [[-12,-8,1],[-7,-12,0],[0,-13,1],[8,-12,0],[13,-7,1],[15,-1,0],[14,6,1],[10,11,0],[3,13,1],[-5,12,0],[-11,10,1],[-14,3,0],[-14,-3,0]])cube(u,v,j?b:a);
     o(a[2],-12,-2,-9,-9,-5,-7,2,-8,9,-11,10,-5,12,-2,11,5,6,10,-4,10,-9,7);
     poly(a[3],-11,-2,-8,-7,-3,-6,2,-7,8,-10,7,-4,10,-2,8,6,0,8,-8,5);
     line(b[1],-10,-3,-8,-7,-7,-4);line(b[1],4,-6,8,-9,7,-5);
     poly(milk,-10,4,-7,2,-3,3,0,2,4,4,9,3,6,7,0,9,-7,7);
     eye(-8,-1,d,0);eye(3,0,d,1,true);box(ink,-6,3,3,2);line(ink,-8,5,-7,6,-5,5,-3,6,-1,5);
     gem(-3,-6,3,3,d);
     if(back){for(let [u,v] of [[3,-6],[6,1],[4,8],[11,6],[12,-6],[-1,2]])cube(u,v,u%2?b:a)}
   });
   paw(13,42,a);paw(27,42,a);
   if(back)bolt(31,31+flick,a)
 }
 function wolf(){
  bolt(30,31+flick,d);body(24,33,a,4);paw(34,40,d);paw(11,39,a);
  at(0,-up,()=>{
    for(let j=0;j<3;j++){
      at(19,19+j*6,()=>{
        o(a[2],-5,-1,3,-6,16,-10,11,-5,17,-5,12,-1,18,0,11,5,3,5,-2,3);
        poly(b[2],3,-1,11,-6,9,-2,14,-4,10,1,15,1,11,4);
        line(b[4],5,-1,12,-6);line(b[5],8,2,12,0)
      })
    }
    ear(11,16,a,-1,b[3]);ear(20,17,a,1,d[3],2);
    o(a[1],3,22,8,15,15,12,22,15,25,19,22,24,26,24,19,29,20,32,12,29,4,27,1,24);
    poly(a[3],3,23,9,15,14,13,19,14,21,19,19,23,10,25);
    poly(milk,2,24,7,21,13,23,18,20,23,18,19,25,22,25,17,28,16,31,9,27,4,26);
    eye(11,19,b,1,true);line(ink,2,23,5,23,3,25);line(ink,4,25,8,25,11,24);
    line(d[3],15,15,21,13,17,17,20,17,14,22,16,18,14,18);
    if(back)for(let j=0;j<3;j++)line(b[4],17,24+j*2,28,17+j*3,33,17+j*3)
  });
  o(a[1],16,30,21,31,20,39,16,43,9,43,9,39,13,37);
  line(b[3],14,39,18,34,17,40);paw(13,42,a);paw(29,41,a);gem(29,38,3,4,d)
 }
 function horse(horn){
   const mane=horn?b:rose,accent=horn?d:violet;
   at(0,flick,()=>{
    for(let j=0;j<3;j++)at(0,j*4,()=>{
      const p=[mane,accent,gold][j];
      o(p[2],27,27,33,19,39,18,44,21,46,28,44,34,41,30,40,24,36,24,31,30);
      line(p[4],30,25,35,20,39,19,43,21,44,24);
      line(p[1],34,25,38,22,41,23,44,30)
    })
   });
   for(let [u,v] of [[10,36],[38,37],[34,42],[18,42]]){
    at(u,v,()=>{
      o(a[2],-3,-9,2,-10,3,-6,1,-2,2,2,-5,2,-5,0,-3,-3);
      poly(a[4],-2,-8,1,-9,0,-3,-3,-1);box(accent[3],-4,0,6,2);line(accent[5],-4,0,-2,0)
    })
   }
   body(24,30,a,3);if(!horn)wings(26,25,2);
   at(0,-up,()=>{
     for(let j=0;j<3;j++)at(1,j*5,()=>{
      let p=j===1?accent:mane;
      o(p[1],15,17,17,11,22,9,27,12,30,16,25,15,28,20,26,23,21,18);
      line(p[4],18,14,22,11,25,12,27,15)
     });
     ear(17,15,a,1,mane[3]);
     o(a[1],8,14,14,10,18,12,21,20,20,24,23,29,19,33,14,32,12,26,7,28,3,27,1,22);
     poly(a[3],2,22,8,15,14,11,18,13,20,21,18,24,20,29,15,29,13,23,8,26,4,26);
     poly(a[4],3,23,8,16,13,12,17,14,18,21,13,21,8,24,7,26,4,25);
     poly(milk,2,23,5,20,9,24,8,26,3,26);
     eye(12,19,accent,1);point(4,23,ink);line(ink,3,25,6,25);
     o(mane[2],6,17,8,12,13,9,17,10,20,14,13,13,10,16);
     line(mane[4],8,15,11,11,15,10);
     if(horn){
       o(gold[3],7,13,3,3,13,10,11,14);
       line(gold[5],5,6,8,12);line(gold[1],6,10,9,9);line(gold[1],7,12,11,11)
     }else star(8,12,gold);
     if(back)for(let i=0;i<3;i++)line(mane[2],16,18+i*3,22,20+i*3,25,23+i*3)
   });
   if(!horn)wings(back?22:26,28,2);
   else{star(29,29,d);tick(36,10,mane);tick(6,37,d)}
 }
 function puff(x,y,r,p=a){
  dot(ink,x,y,r);dot(p[2],x,y,r-1);dot(p[3],x,y-1,r-2);
  if(r>=5)dot(p[4],x-1,y-2,r-3);
  line(p[5],x-r+3,y-3,x-1,y-r+2,x+1,y-r+2)
 }
 function cloud(){
  at(0,-up,()=>{
   puff(38,29,7);puff(37,16,6,b);puff(18,33,10);puff(30,33,8);
   puff(39,38,4,b);puff(8,36,4,b);
   head(19,23,a,'bunny');puff(9,15,6);puff(19,12,9);puff(29,16,7);
   poly(a[4],7,16,12,12,25,11,29,18,15,19,11,17);
   line(a[3],6,19,10,20,14,18,19,19,23,17,27,20,33,19);
   gem(17,14,3,4,b);
   if(!back){eye(9,23,b,1);eye(22,23,b,1);star(33,19,d)}
   else {puff(25,25,8);puff(20,30,6);puff(32,30,7);star(24,26,d)}
   tick(7,7,gold);tick(43,22,gold)
  })
 }
 function bunny(){
  const x=back?16:20,y=25-up;
  puff(37,36,8);body(23,36,a);paw(16,42,b);paw(28,42,b);
  for(let s of [-1,1])at(x+s*6,y-8,()=>{
     o(b[1],-4,4,-4,-5,0,-13,5,-14,8,-10,7,-4,3,4);
     poly(a[4],-3,2,-3,-5,1,-12,5,-13,7,-10,5,-4,3,2);
     poly(b[3],-1,2,0,-6,3,-10,5,-10,5,-6,1,2);
     line(b[4],0,-4,3,-9)
  },s);
  head(x,y,a,'bunny');
  at(x+8,y-4,()=>{
    o(b[2],-2,0,-1,-2,3,-2,3,-9,9,-11,9,-7,5,-7,5,1,2,3,-1,2);
    line(b[5],4,-8,8,-10);line(b[4],0,0,2,-1)
  });
  if(!back){line(warm,x+8,y+4,x+10,y+4);star(x+1,37,d)}
  else{puff(28,33,7);star(31,34,b)}
  tick(40,12,gold)
 }
 const forms=[seed,fox,dragon,()=>bird(0),()=>bird(1),phoenix,water,()=>turtle(1),()=>turtle(2),spark,lion,wolf,()=>cat(false),()=>cat(true),()=>horse(0),cloud,bunny,()=>horse(1)];
 forms[id]();
 // 一像素外轮廓，内侧保留原有明暗和细节。
 const result=grid.map(row=>row.slice());
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   if(grid[y][x]&&grid[y][x]!==ink){
    if(y>0&&!grid[y-1][x])result[y-1][x]=ink;
    if(y<47&&!grid[y+1][x])result[y+1][x]=ink;
    if(x>0&&!grid[y][x-1])result[y][x-1]=ink;
    if(x<47&&!grid[y][x+1])result[y][x+1]=ink
   }
 }
 if(back)result.forEach(row=>row.reverse());
 return result
}
function atlas(id,phase,back,shiny,mode){
 const key=((id*5+phase)*2+Number(!!back))*8+Number(!!shiny)*4+mode;
 if(cache.has(key))return cache.get(key);
 const matrix=raster(id,phase,back,shiny);
 const sprite=document.createElement('canvas');
 sprite.width=sprite.height=size;
 const g=sprite.getContext('2d');g.imageSmoothingEnabled=false;
 for(let y=0;y<size;y++){
   for(let x=0;x<size;){
     let c=matrix[y][x],x1=x+1;
     while(x1<size&&matrix[y][x1]===c)x1++;
     if(c){g.fillStyle=mode===2?'#fff':mode===1?'#22203f':c;g.fillRect(x,y,x1-x,1)}
     x=x1
   }
 }
 cache.set(key,sprite);return sprite
}
function draw(ctx,id,x,y,s,t=0,options={}){
 if(!Number.isInteger(id)||id<0||id>17||!(s>0))return;
 const beat=Math.floor((t+id*.19)*5);
 const phase=beat%19===18?4:beat&3;
 const sprite=atlas(id,phase,options.back,options.shiny,options.flash?2:options.silhouette?1:0);
 const span=Math.max(1,Math.round(s));
 ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(x-span/2),Math.round(y-span/2),span,span)
}
window.Monsters=Object.freeze({draw});
})();
