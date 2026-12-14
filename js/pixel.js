'use strict';
window.Pixel=(()=>{
 const ink='#242947',white='#fffbe6';
 function ctx(el){const c=el.getContext('2d');c.imageSmoothingEnabled=false;return c}
 function create(w,h=w){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
 function rect(c,x,y,w,h,f){
   c.fillStyle=f;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
 }
 function ellipse(c,x,y,rx,ry,col){
  for(let i=-ry;i<=ry;i++){let n=Math.round(rx*Math.sqrt(1-(i/(ry+.33))**2));rect(c,x-n,y+i,n*2+1,1,col)}
 }
 function line(c,x,y,a,b,f,s=1){
  let n=Math.max(Math.abs(a-x),Math.abs(b-y),1);
  for(let i=0;i<=n;i++)rect(c,x+(a-x)*i/n,y+(b-y)*i/n,s,s,f)
 }
 function cut(c,x,y,w,h,f,r=2){rect(c,x+r,y,w-2*r,h,f);rect(c,x,y+r,w,h-2*r,f);if(r>1)rect(c,x+1,y+1,w-2,h-2,f)}
 function spark(c,x,y,n,col='#ffda43'){
  x=Math.round(x);y=Math.round(y);rect(c,x-n,y,2*n+1,1,col);rect(c,x,y-n-1,1,2*n+3,col);
  if(n>=3)rect(c,x-1,y-1,3,3,col);rect(c,x,y,1,1,'#fff')
 }
 const sprites={
  cn:['..........##...','.......###gg#..','....###gaaag#..','...#gabbbaag#..','..#gabbbbgag#..','..#abbbbggaag#.','.#gbbb#ggggag#.','.#abg#ggggagg#.','.#gg#ggggagg#..','..##ggggaag#...','..#g###ggg#....','.#g#...###.....','.#g#...........'],
  math:['......##......','.....#bb#.....','.....#ab#.....','....#abbc#....','...#aabbcc#...','..#aaabbbcc#..','.#aadabbbbbc#.','.#addabbbbbc#.','.#aabbbbbccc#.','.#bbbbbbcccc#.','..#bbcccccc#..','...#cccccc#...','....######....'],
  en:['......##......','.....#aa#.....','.....#ab#.....','....#aabb#....','.###aabbb###..','#aaaabbbbbbb#.','.#abbbbbbbc#..','..#bbbbbbc#...','...#bbbbc#....','..#bbbabbc#...','..#bbc##bc#...','..#bc#..#cc#..','..###....###..'],
  heart:['..###...###..','.#aab#.#abb#.','#adbba#abbcc#','#abbbbbbbbcc#','#bbbbbbbbccc#','.#bbbbbbccc#.','..#bbbbccc#..','...#bbccc#...','....#bcc#....','.....#c#.....','......#......'],
  speaker:['........#......','......##b#.....','.....#abb#..#..','..###aabb#...#.','.#ddaabbb#.#..#','.#dbbabbb#..#.#','.#bbbabcb#..#.#','.#bccbbcc#..#.#','..###bbcc#.#..#','.....#bcc#...#.','......##c#..#..','........#......'],
  gear:['.....####.....','..#..#aa#..#..','.#a##abbba#a#.','.#baaaaaaabb#.','..#aabbbbbb#..','##aab####bbb##','#abb#dddd#bbb#','#abb#dddd#bbc#','##abb####bcc##','..#bbbbbbcc#..','.#cbbbbbbccc#.','.#bc##bb##cc#.','..#..#cc#..#..','.....####.....'],
  map:['........##....','..##..##aa##..','.#aa##aaaabb##','#abbaabbbcbbd#','#abbbcbbcbadd#','#babgbabbbgdd#','#bggbcbgggbdd#','#abbbbabbabbd#','#aagbabbbgbbd#','#abbgaagggaab#','#a##bbabbba##.','##..##baa##...','......###.....'],
  dex:['..##########.','.#daaaaaaaab#','.#dabbbbbbbb#','.#dbb#####bc#','.#db#dddda#c#','.#db#ddddb#c#','.#dbb#####bc#','.#dbbbbbbbbc#','.#dbbbbbbbbc#','.#c########c#','.#bddddddddc#','.#cccccccccc#','..##########.'],
  bag:['....#####....','...#aaabb#...','..#########..','.#aaabbbbbc#.','.#abbbdbbbc#.','.#bbbbdbbbc#.','##bbbbbbbbc##','#c#########c#','#c#aaabbb#bc#','#c#bbbdcc#bc#','#c#bbbdcc#bc#','.#ccccccccc#.','..#########..'],
  berry:['.......###....','...##.#aa#....','..#ag#gg#.....','...##g##......','..###g####....','.#aabbaabb#...','#addbbbbbbc#..','#adbbbbbbcc#..','#bbbbbbbbcc#..','.#bbbbbbcc#...','..#bbcccc#....','...######.....'],
  shield:['......#......','....##a##....','..##aabaa##..','##aabbbbbba##','#aabbdddbbbc#','#abbdddddcbc#','#abbbdddbbcc#','#abbabbbcbcc#','.#abbbbbccc#.','..#abbcccc#..','...#abccc#...','....#acc#....','.....#c#.....','......#......'],
  boot:['.....#####...','....#daabc#..','....#abbcc#..','....#dddbc#..','...#babbbc#..','..#dbbbbbb#..','.#abbbbbbc#..','#bbccccccc#..','#cccccc###...','.######......'],
  bolt:['......######.','.....#aabb#..','....#aabb#...','...#aabb#....','..#aabb#.....','.#aabbbb###..','#aabbbbbbc#..','#####bbbc#...','....#bbc#....','...#bbc#.....','..#bc#.......','..#c#........','..##.........'],
  arrow:['....##.....','....#a#....','....#aa#...','#####aaa#..','#aaaaabbb#.','#bbbbbcccc#','#####bcc##.','....#bc#...','....#c#....','....##.....'],
  ball:['....######....','..##aaaaab##..','.#addbbbbbbc#.','.#adbbbbbbbc#.','#abbbbbbbbbcc#','#bbbb####bccc#','#####daaa#####','#dddd#dd#dddd#','#dddd####ddee#','.#ddddddeeee#.','.#ddddeeeeee#.','..##eeeeee##..','....######....'],
  chest:['...#######...','..#aaaaabb#..','.###########.','#bbbbbbbbbbc#','#abbbdddbbbc#','#####ada#####','#cccc#b#cccc#','#abbb###bbbc#','#abbbbbbbbbc#','#abbbbbbbbbc#','.###########.']
 };
 const colors={cn:['#72da54','#efff99','#219468'],math:['#8df8ff','#35b8ff','#4651c7'],en:['#fff9aa','#ffcf32','#ec742c'],heart:['#ffb4a4','#f44869','#af2955'],berry:['#ff9991','#ff3f59','#c12f5d'],gear:['#ecffff','#94b4dc','#546598'],dex:['#ff8582','#ed4964','#ae2848'],map:['#fff6af','#f9da83','#d99b50'],ball:['#ffaca6','#f54842','#b9264c'],ball1:['#8fe7fb','#2885f7','#1f439e'],ball2:['#e7adff','#a055e6','#62249c'],shield:['#fffb99','#ffb526','#c67b18'],speaker:['#baf8ff','#4fbbef','#2863b1'],bag:['#ffcf49','#f98636','#b64729']};
 const cache=new Map();
 function tile(kind){
   if(cache.has(kind))return cache.get(kind);
   const v=kind==='star'?'en':kind==='mute'?'speaker':kind.startsWith('ball')?'ball':kind;
   const mat=sprites[v]||sprites.en,canvas=create(16),c=ctx(canvas);
   const [a,b,d]=colors[kind]||colors[v]||colors.en;
   const pal={'#':ink,a,b,c:d,d:v==='gear'?ink:'#ffffeb',e:'#aebad1',g:'#2e9c52'};
   mat.forEach((s,j)=>[...s].forEach((ch,i)=>{if(pal[ch])rect(c,Math.floor((16-s.length)/2)+i,Math.floor((16-mat.length)/2)+j,1,1,pal[ch])}));
   if(kind==='mute'){line(c,10,5,15,10,'#de334b',2);line(c,10,10,15,5,'#de334b',2)}
   if(kind==='ball2')spark(c,8,4,2);
   cache.set(kind,canvas);return canvas
 }
 function icon(c,name,x,y,size=16){c.imageSmoothingEnabled=false;c.drawImage(tile(name),Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size))}
 function symbols(root=document){
  for(let el of root.querySelectorAll('canvas[data-icon]')){el.width=el.height=16;icon(ctx(el),el.dataset.icon,8,8,16)}
 }
 function badge(c,k,x,y,sz,owned=true){
    let s=create(24),p=ctx(s),palette=[['#bdf592','#379e66'],['#85f2ff','#437bd0'],['#fff195','#ef8046'],['#ffc0ff','#8845c6']][k];
    for(let [r,f] of [[11,ink],[10,owned?'#fff4ab':'#637194'],[9,owned?'#ee9535':'#99adc0'],[8,owned?'#83583e':'#566280'],[7,owned?palette[1]:'#414f74']])ellipse(p,12,12,r,r,f);
    if(owned){
     icon(p,['cn','math','en','shield'][k],12,12,14);
     spark(p,5,5,2,'#fff7a8')
    }else{rect(p,9,8,6,1,'#98abc5');rect(p,14,9,1,3,'#98abc5');rect(p,11,12,3,1,'#98abc5');rect(p,11,13,1,1,'#98abc5');rect(p,11,16,1,1,'#98abc5')}
    c.drawImage(s,Math.round(x-sz/2),Math.round(y-sz/2),sz,sz)
 }
 function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 function cloud(c,x,y,w){
   for(let [d,col] of [[4,'#80cde9'],[2,'#c2f2fb'],[0,'#fffdea']]){
    for(let [j,k] of [[-.42,.1],[-.28,.16],[-.11,.24],[.08,.32],[.29,.18],[.425,.1]]){
     const r=Math.ceil(w*k*.77);
     ellipse(c,x+j*w,y+d-r*.35,r,Math.ceil(.75*r),col)
    }
    cut(c,x-w/2,y+d-3,w,7,col,2)
   }
 }
 function landscape(c,w,h,seed=64){
   const r=rand(seed),ground=Math.round(h*.68);
   const sky=['#4ba9ea','#59b9f2','#6bc9f6','#84dafa','#9de5fa','#b4eeff','#d7f9f6','#d7f9f6'];
   sky.forEach((col,i)=>rect(c,0,i*ground/8,w,ground/8+1,col));
   for(let i=0;i<13;i++)cloud(c,Math.round((i+r()*.65)*w/12),Math.round((.1+r()*.45)*h),Math.round((.08+r()*.24)*h));
   for(let i=0;i<36;i++)rect(c,r()*w,ground*(r()*.5+.22),r()*20+4,1,'#e6feff');
   for(let l=0;l<3;l++){
    const layers=[['#87b9dc','#b6e4eb','#edf9ff'],['#5ca5b0','#a6d9c7','#dff4e4'],['#549e83','#84c484','#abe198']][l];
    for(let a=-80;a<w+100;a+=Math.floor((.15+.13*r())*h)){
     const ht=Math.round(h*(.1+r()*.18-l*.027)),base=ground+l*7;
     for(let j=0;j<ht;j++){
      const n=Math.round((j*.9+Math.sin(j*.25)*1.5+r()*2)*(l+2)/2),off=Math.floor(j*.11);
      rect(c,a-n+off,base-ht+j,2*n+2,1,layers[0]);rect(c,a-n+off,base-ht+j,n*.95+3*Math.cos(j*.53),1,layers[1]);
      if(j<ht*.22)rect(c,a-n+off,base-ht+j,n*2,1,layers[2])
     }
    }
   }
   rect(c,0,ground,w,h-ground,'#81d1c4');
   for(let y=ground;y<h;y++){
     const k=(y-ground)/(h-ground);
     rect(c,0,y,w,1,k<.16?'#62beca':k<.35?'#b9e575':k<.62?'#97d663':'#74bd59');
     for(let j=0;j<3;j++)rect(c,r()*w,y,r()*12,1,k<.16?'#cffff1':'#bcef65')
   }
   for(let side of [0,1]){
    const xx=x=>side?w-x:x;
    for(let k=0;k<42;k++){
     const x=xx(r()*w*.37),y=ground+6+Math.round(r()*10),s=Math.floor(h*(.06+r()*.2)*(1-Math.abs(xx(x))/w*1.8));
     rect(c,x-1,y-s,3,s,'#4f7268');
     for(let a=0;a<4;a++){
      for(let j=0;j<s*.39;j++){
        const n=Math.round(j*.52);let top=y-s+a*s*.19+j;
        rect(c,x-n,top,n*2+1,1,'#397870');rect(c,x-n,top,n+2,1,'#50a072')
      }
     }
    }
    for(let k=0;k<5;k++){
     let x=xx((k-1)*h*.05),y=ground+h*(.28+.042*k),s=Math.round(h*(.14+r()*.3));
     rect(c,x-3,y-s,7,s,'#483e48');rect(c,x-2,y-s,3,s,'#926342');
     for(let i=0;i<5;i++){
      const a=Math.round(s*(.16+i*.021)),d=y-s+i*s*.15;
      for(let j=-a;j<=a;j++){
       let n=Math.round(Math.sqrt(a*a-j*j))+(j%5===0?1:0);
       rect(c,x-n-1,d+j,n*2+3,1,'#235e58');rect(c,x-n+1,d+j-1,n*2-1,1,j< -a*.55?'#9cdf58':j<0?'#59bd54':j<a*.6?'#349454':'#297752');
       if(r()>.47)rect(c,x-n*.7+r()*n,d+j,4,2,j<0?'#89d653':'#338055')
      }
     }
    }
   }
   for(let k=0;k<w*.7;k++){
    let x=r()*w,y=h-r()*(h-ground)*.57;
    rect(c,x,y,4,1,'#55a745');rect(c,x+1,y-2,1,3,'#408e45');rect(c,x+3,y-1,1,1,'#ceec64');
    if(k%4===0){let f=['#fffceb','#ffae47','#ff8191'][k%3];rect(c,x,y-5,3,3,f);rect(c,x-1,y-4,5,1,f);rect(c,x+1,y-4,1,1,'#feae29')}
   }
 }
 function background(){
   const el=document.getElementById('sky');el.width=Math.round(el.clientWidth*320/Math.max(1,el.clientHeight));el.height=320;
   landscape(ctx(el),el.width,320)
 }
 function logo(){
   const c=ctx(document.getElementById('logo')),words='知识精灵大冒险',w=450;
   c.clearRect(0,0,w,85);
   let mask=create(w,85),p=ctx(mask);
   p.font='1000 51px "Microsoft YaHei","PingFang SC",sans-serif';p.textBaseline='middle';p.textAlign='center';
   [...words].forEach((s,i)=>{p.save();p.translate(225+(i-3)*54,40+(i%2?0:-3));p.rotate((i%2?1:-1)*.044);p.fillText(s,0,0);p.restore()});
   let a=p.getImageData(0,0,w,85).data,arr=[];
   for(let i=0;i<a.length;i+=4)if(a[i+3]>90)arr.push([i/4%w,Math.floor(i/4/w)]);
   for(let [dx,dy,n,col] of [[0,3,6,'#e3faff'],[0,4,5,'#172344'],[0,1,5,'#172344'],[0,2,3,'#194368'],[0,1,2,'#312d53']]){
     c.fillStyle=col;for(let [x,y] of arr){c.fillRect(x+dx-n,y+dy-n+2,2*n+1,2*n-3);c.fillRect(x+dx-n+2,y+dy-n,2*n-3,2*n+1)}
   }
   for(let [x,y] of arr){
     let green=x>=144&&x<=251;
     let col=(green?['#edfff7','#adffc9','#67eea1','#3dc684','#209973']:['#fffadd','#fff785','#ffdf42','#ffb12d','#ee822c'])[y<18?0:y<32?1:y<44?2:y<54?3:4];
     rect(c,x,y,1,1,col)
   }
   for(let [x,y] of [[16,42],[430,35]])icon(c,'star',x,y,28);
   for(let a of [[30,18,3],[418,62,3],[268,9,4],[94,67,3]])spark(c,...a)
 }
 return {rect,ellipse,line,cut,spark,create,ctx,icon,symbols,badge,background,landscape,logo,cloud,rand,ink,white}
})();
