'use strict';
function validateBank(rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>3000)throw Error('题库需要包含 1 到 3000 道题');
 const ids=new Set(),str=(s,n)=>typeof s==='string'&&s.trim().length&&s.length<=n;
 const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 return rows.map((q,i)=>{
  function fail(reason){throw Error('第 '+(i+1)+' 题'+reason)}
  if(!q||!str(q.id,80)||ids.has(q.id))fail('编号缺失或重复');
  ids.add(q.id);
  if(!['math','cn','en'].includes(q.subject)||![1,2,3].includes(q.level))fail('科目或阶段不正确');
  if(!str(q.prompt,26)||!Array.isArray(q.options)||q.options.length!==3||!q.options.every(o=>str(o,23))||new Set(q.options.map(o=>o.trim())).size!==3||!int(q.answer,2))fail('需有简短题干、三个不同的选项和正确答案序号 0 到 2');
  if(q.hint!=null&&!str(q.hint,52))fail('提示需为 1 到 52 个字符');
  const pr=q.speech??[{lang:q.subject==='en'&&!/[\u4e00-\u9fff]/.test(q.prompt)?'en-US':'zh-CN',text:q.prompt}];
  if(!Array.isArray(pr)||!pr.length||pr.length>8||!pr.every(p=>p&&['zh-CN','en-US'].includes(p.lang)&&str(p.text,200)))fail('朗读内容或语种有误');
  const v=q.visual;
  if(v!=null&&!((v.type==='emoji'&&str(v.text,16))||(v.type==='clock'&&int(v.hour,12)&&v.hour>0&&[0,30].includes(v.minute))||(v.type==='count'&&int(v.left,20)&&int(v.right,20)&&['apple','star'].includes(v.icon)&&['+','-',''].includes(v.op)&&(v.op!=='-'||v.left>=v.right)&&(v.op!=='+'||v.left+v.right<=20))))fail('辅助图参数不正确');
  return {id:q.id,subject:q.subject,level:q.level,prompt:q.prompt,options:q.options,answer:q.answer,speech:pr.map(p=>({lang:p.lang,text:p.text})),hint:q.hint,visual:v}
 })
}
function answerSpeech(q){
 const word=q.options[q.answer];
 if(q.subject==='en')return {lang:'en-US',text:/^[a-z]$/i.test(word)?'The letter '+word.toUpperCase()+'.':word+( /[.!?]$/.test(word)?'':'.')};
 const syllables={b:'玻',p:'坡',m:'摸',f:'佛',d:'得',t:'特',n:'呢',l:'勒',g:'哥',k:'科',h:'喝',j:'鸡',q:'七',x:'西',zh:'知',ch:'吃',sh:'诗',r:'日',z:'资',c:'次',s:'丝',y:'衣',w:'乌'};
 let spoken={'=':'等于','<':'小于','>':'大于'}[word]||word;
 if(q.id.startsWith('cn1-initial-'))spoken=syllables[word]||word;
 if(q.id.startsWith('cn1-sound-'))spoken=q.hint?.match(/“(.)”/)?.[1]||word;
 if(q.id.startsWith('cn3-unit-'))spoken='一'+word+q.prompt.split('）').at(-1);
 if(q.id.startsWith('cn2-read-'))spoken=q.speech[0].text.split('，')[0];
 if(word==='少')spoken='很少的少';
 return {lang:'zh-CN',text:'选'+spoken+'。'}
}
if(typeof module==='object'&&module.exports)module.exports={answerSpeech,validateBank};
