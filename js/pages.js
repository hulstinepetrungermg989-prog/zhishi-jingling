'use strict';
const fact=[
 '额头的小叶子会蘸露水写字，第一笔总是一个大大的“人”。',
 '每当它摇动尾巴，落叶就会在风里排成小诗。',
 '它用龙须当毛笔，能在云层上写下整篇故事。',
 '尾巴是支小毛笔，一走一跳，留下一串点点。',
 '唱到最喜欢的词时，翅膀上的羽纹会一起发亮。',
 '展开双翅，就能把整座山的春色绣在天空。',
 '每吐出十个泡泡，它都会把它们捏成一个大泡泡。',
 '龟壳上藏着会转动的菱形拼图，雨天看得最清楚。',
 '背上的星轨每转一圈，它就记住一条回家的路。',
 '数到偶数时，小小的电火花会从耳尖跳出来。',
 '把鬃毛上的方块排整齐，是它每天的起床游戏。',
 '它踩着闪电奔跑，能在雷声响起前算出云有多远。',
 '它最喜欢蜷成字母 C，听到 Cat 就会竖起耳朵。',
 '羽翼扇出的七种颜色，都有一个好听的英文名字。',
 '它在夜空飞过的痕迹，像一颗颗会读单词的星星。',
 '它会把听见的第一个单词藏进软绵绵的云里。',
 '两只耳朵一上一下，把新单词敲成欢快的节拍。',
 '长角能收集极光，照亮每个孩子的第一封英文信。'
];
function closePage(){sheet.hidden=true;sheet.textContent='';keys='';if(mode==='map'&&sub==='field')field()}
function page(title,html){
 keys='';sheet.hidden=false;sheet.innerHTML='<div class="row"><h1></h1><button id="close" class="tab">返回</button></div>'+html;
 sheet.querySelector('h1').textContent=title;$('close').onclick=closePage;
 sheet.scrollTop=0;decorate(sheet);if(title==='家长战报'||title==='训练师卡片')window.attachSaveLink(sheet)
}
function openPage(name){
 if(mode!=='map'||sub!=='field'||transition)return;
 Sound.fx('tap');
 if(name==='parent')return parentPage();
 if(name==='team')return teamPage();
 if(name==='dex')return dexPage();
 if(name==='card'){
  page('训练师卡片','<div class="line"><canvas id="hero" width="72" height="72"></canvas><div>见过 '+S.seen.length+' 种　收集 '+S.dex.length+' 种<br>闪光 '+S.spark.length+' 种　徽章 '+S.badges.length+' 枚</div></div><div class="badges">'+
   BADGES.map((s,i)=>'<div class="slot badge row">'+medallion(i)+'<b>'+s+'</b><small>'+TRAINERS[i]+'</small></div>').join('')+'</div><div class="section">'+
   (S.badges.length===4?'恭喜成为星辰冠军！再去草丛看看还有哪些闪光伙伴吧。':'下一枚去找'+TRAINERS[S.badges.length]+'。赢得道馆徽章后，可以沿路去下一个区域。')+'</div><p>语文克制数学，数学克制英语，英语克制语文。</p>');
   World.person(P.ctx($('hero')),'hero',36,36,72,time)
 }else if(name==='bag'){
   page('冒险背包','<div class="grid">'+S.balls.map((n,i)=>'<div class="slot">'+ico(['ball','ball1','ball2'][i])+['红白球','超级球','大师球'][i]+' × '+n+'</div>').join('')+
     '</div><div class="section line">'+ico('berry')+'甜心树果 × '+S.berries+'</div><p>在战斗中答对题，就可以用树果恢复体力。红血时更容易收服精灵，大师球必中。</p><div class="section">每次赢得道馆挑战都会获得超级球。去高阶区域找宝箱，还能拿到大师球。</div>')
 }else if(name==='map'){
   page('区域地图','<div class="badges">'+ZONES.map((n,i)=>'<button data-zone="'+i+'" class="slot badge '+(S.zone===i?'selected':'')+'" '+(S.visited.includes(i)?'':'disabled')+'>'+medallion(i)+'<b>'+n+'</b><small>'+(S.zone===i?'你在这里':S.visited.includes(i)?'传送到这里':!i||S.badges.includes(i-1)?'沿路前往':'尚未解锁')+'</small></button>').join('')+'</div><div class="section">新区域要先沿路走过去。到过的地方，随时可以传送。</div>');
   for(let el of sheet.querySelectorAll('[data-zone]'))el.onclick=()=>{enter(+el.dataset.zone);Sound.fx('switch')}
 }
}
function teamPage(index=0,herdPage=0){
 const list=S.herd.slice(herdPage*9,herdPage*9+9);
 const summary=(p,k,attr)=>'<button class="slot '+(p.shiny?'glint ':'')+(attr==='team'&&index===k?'selected':'')+'" data-'+attr+'="'+k+'">'+petIcon(p)+nick(p)+'<small>Lv.'+p.lv+'　体力 '+p.hp+'/'+Battle.maxHP(p)+'</small></button>';
 const p=S.team[index];
 page('随身小队','<div class="grid">'+S.team.map((v,i)=>summary(v,i,'team')).join('')+'</div><div class="section">'+
   '<div class="line">'+ico(subject(p.line))+SUB[subject(p.line)]+'系　'+SKILLS[id(p)]+'　经验 '+p.xp+' / '+Battle.expNeed(p)+
   (index?'<button id="lead" class="tab">排到最前</button>':'<b>首发伙伴</b>')+'</div></div>'+
   '<div class="row"><h2>精灵牧场　'+S.herd.length+' 只</h2>'+(S.herd.length>9?'<div class="line"><button id="prev" class="tab">上一页</button><button id="next" class="tab">下一页</button></div>':'')+'</div>'+
   (list.length?'<p>点牧场里的精灵，和选中的小队伙伴交换。</p><div class="grid">'+list.map((v,i)=>summary(v,i+herdPage*9,'herd')).join('')+'</div>':'<p>带满三只后，新收服的伙伴会在这里等你。</p>'));
 for(let el of sheet.querySelectorAll('[data-team]'))el.onclick=()=>{const k=+el.dataset.team;cry(id(S.team[k]));teamPage(k,herdPage)};
 for(let el of sheet.querySelectorAll('[data-herd]'))el.onclick=()=>{
   const k=+el.dataset.herd;[S.team[index],S.herd[k]]=[S.herd[k],S.team[index]];
   if(!S.team.some(p=>p.hp>0))healed();
   save();Sound.fx('switch');teamPage(index,herdPage)
 };
 if($('lead'))$('lead').onclick=()=>{S.team.unshift(...S.team.splice(index,1));save();Sound.fx('switch');teamPage(0,herdPage)};
 if($('prev')){$('prev').disabled=!herdPage;$('prev').onclick=()=>teamPage(index,herdPage-1);$('next').disabled=S.herd.length<=(herdPage+1)*9;$('next').onclick=()=>teamPage(index,herdPage+1)}
}
function dexPage(){
 page('精灵图鉴　'+S.dex.length+' / 18','<div class="grid dex">'+NAMES.map((s,i)=>{
  const got=S.dex.includes(i),glow=S.spark.includes(i);
  return '<button class="slot '+(glow?'glint':'')+'" data-species="'+i+'">'+petIcon({lv:[1,5,10][i%3],line:Math.floor(i/3),shiny:glow},!got)+(got?(glow?'★ ':'')+s:'？？？')+'</button>'
 }).join('')+'</div>');
 for(let el of sheet.querySelectorAll('[data-species]'))el.onclick=()=>{
  let i=+el.dataset.species,got=S.dex.includes(i),shiny=S.spark.includes(i),line=Math.floor(i/3);
  if(!got)return notice((S.seen.includes(i)?'见过了，':'')+(i%3===0?'去'+ZONES[Math.floor(line/2)]+'的草丛找找吧':'伙伴达到 '+(i%3===1?5:10)+' 级会进化'));
  cry(i);
  page(NAMES[i],'<div class="line"><canvas id="detail" width="144" height="144"></canvas><div>'+SUB[subject(line)]+'系　'+SKILLS[i]+'<br><br><button id="call" class="tab">听叫声</button></div></div><div class="section">'+fact[i]+'</div><div class="line">'+(shiny?'<button class="action" id="swap">切换闪光颜色</button>':'')+'<button class="tab" id="returnDex">回到图鉴</button></div>');
  let c=P.ctx($('detail'));const draw=()=>{c.clearRect(0,0,144,144);Monsters.draw(c,i,72,72,138,time,{shiny})};draw();
  if($('swap'))$('swap').onclick=()=>{shiny=!shiny;draw()};$('call').onclick=()=>cry(i);$('returnDex').onclick=dexPage;$('close').onclick=dexPage
 }
}
function parentPage(){
 if(mode==='evolve'||transition)return notice('请稍等片刻');
 const t=today(),limitList=[0,...Array.from({length:30},(_,i)=>i+1)];
 page('家长战报','<div class="row"><b>今天已战斗 '+t.fights+' 场</b><span>待复习 '+S.review.length+' 题</span></div>'+
  '<div class="grid">'+TYPES.map(s=>{
    let [n,k]=t[s];return '<div class="slot">'+ico(s)+'<b>'+SUB[s]+'</b><small class="numbers"><span>答题 '+n+' 道</span><span>答对 '+k+' 道</span></small><b>正确率 '+(n?Math.round(k/n*100)+'%':'—')+'</b></div>'
  }).join('')+'</div><div class="section line"><label>每日战斗上限 <select id="limit">'+limitList.map(i=>'<option value="'+i+'">'+(i?i+' 场':'不限')+'</option>').join('')+'</select></label>'+
  '<label>难度 <select id="level"><option value="0">自动随区域</option><option value="1">锁定第 1 阶</option><option value="2">锁定第 2 阶</option><option value="3">锁定第 3 阶</option></select></label></div>'+
  '<h2>今日错题</h2><div id="wrongList"></div><br><div class="line"><button class="tab" id="export">导出题库</button><button class="action" id="import">导入题库</button><button class="tab" id="restore">恢复原题库</button></div><input type="file" id="file" accept=".json,application/json" hidden><p id="reportMessage"></p>');
 for(let k of ['level','limit']){
  $(k).value=S[k];$(k).onchange=()=>{S[k]=Number($(k).value);if(save())$('reportMessage').textContent='设置已保存，将在下次战斗时生效。'}
 }
 if(!t.wrong.length)$('wrongList').textContent='今天还没有错题。';
 for(let v of [...t.wrong].sort((a,b)=>b.n-a.n)){
  let entry=document.createElement('p');entry.textContent=SUB[v.sub]+'　'+v.prompt+'　答案 '+v.answer+'　错 '+v.n+' 次';$('wrongList').append(entry)
 }
 $('reportMessage').textContent='现有 '+bank.length+' 道题。导入按题号更新或新增，其他题目会保留。';
 $('export').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(bank,null,2)],{type:'application/json'}));a.download='知识精灵题库-'+t.date+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
 };
 $('import').onclick=()=>$('file').click();
 $('file').onchange=async e=>{
  let f=e.target.files[0],msg=$('reportMessage');if(!f)return;e.target.value='';
  try{
   if(f.size>3145728)throw Error('请使用小于 3 MB 的文件。');
   const list=validateBank(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));
   const merged=new Map([...extras,...list].map(q=>[q.id,q]));
   for(let q of base)if(JSON.stringify(q)===JSON.stringify(merged.get(q.id)))merged.delete(q.id);
   const rows=[...merged.values()],all=[...new Map([...base,...rows].map(q=>[q.id,q])).values()];
   if(all.length>3000)throw Error('题库总数最多 3000 道。');
   for(let s of TYPES)for(let l of [1,2,3])if(!all.some(q=>q.level===l&&q.subject===s))throw Error('请保留每一科每一阶的题目。');
   if(!put(ADD,rows))throw Error('存储空间不足。');
   setBank(rows);msg.textContent='已导入 '+list.length+' 题，目前共 '+bank.length+' 题。'
  }catch(err){msg.textContent='题库保持原样。'+(err instanceof SyntaxError?'请检查 JSON 格式。':err.message)}
 };
 $('restore').onclick=()=>{
  if(!extras.length){$('reportMessage').textContent='当前使用的就是原题库。';return}
  if(!$('restore').dataset.ready){$('restore').dataset.ready='yes';$('restore').textContent='确认恢复';$('reportMessage').textContent='将移除自定义题，建议先导出。';return}
  if(put(ADD,[])){setBank([]);parentPage()}
 }
}
function enableControls(){
 let hold,long=false;
 const gear=$('parent');
 gear.oncontextmenu=e=>e.preventDefault();
 const release=()=>{clearTimeout(hold);gear.classList.remove('holding')};
 gear.onpointerdown=e=>{
   if(e.button!==0)return;release();long=false;gear.classList.add('holding');
   hold=setTimeout(()=>{long=true;release();parentPage()},2000)
 };
 gear.onpointerup=gear.onpointercancel=gear.onpointerleave=release;
 gear.onclick=()=>{if(!long)notice('长按 2 秒打开家长战报');long=false};
 $('speaker').onclick=()=>{
  S.sound=!S.sound;save();Sound.setEnabled(S.sound);Sound.unlock();header();
  if(question&&!locked)readQuestion();else if(S.sound)Sound.fx('tap');
  notice(S.sound?'声音已打开':'声音已关闭',900)
 };
 $('location').onclick=()=>openPage('map');$('medals').onclick=()=>openPage('card');
 $('stage').onclick=e=>{
  if(!sheet.hidden||transition||mode!=='map')return;
  if(sub==='dialog'&&panel.querySelectorAll('button').length===1){dialogNext?.();return}
  if(sub!=='field')return;
  const b=$('stage').getBoundingClientRect();keys='';
  if(World.go((e.clientX-b.left)*480/b.width,(e.clientY-b.top)*288/b.height)===false)notice('这里走不通，试试旁边的小路',1050)
 };
 const direction={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
 addEventListener('pointerdown',()=>Sound.unlock(),{passive:true});
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(!sheet.hidden){if(e.key==='Escape')closePage();return}
  if(e.repeat||transition)return;Sound.unlock();
  let dir=direction[e.key.toLowerCase()];
  if(dir){e.preventDefault();press(dir);return}
  if(['1','2','3'].includes(e.key)){
    const n=Number(e.key)-1;
    if(mode==='start')$('cards').children[n]?.click();
    else if(sub==='question')answer(n);return
  }
  if([' ','Enter'].includes(e.key)){
    if(mode==='map'&&['dialog','field'].includes(sub)){e.preventDefault();sub==='dialog'?dialogNext?.():act()}
  }
 });
 addEventListener('keyup',e=>{if(direction[e.key.toLowerCase()]===keys)keys=''});
 addEventListener('blur',()=>keys='');
 addEventListener('resize',()=>{P.background();if(sub==='question')fitText()});
 document.addEventListener('visibilitychange',()=>{
  keys='';if(document.hidden){Sound.stop()}else if(sub==='question'&&!locked)readQuestion()
 })
}
