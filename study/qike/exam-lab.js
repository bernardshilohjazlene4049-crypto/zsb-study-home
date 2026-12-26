(() => {
'use strict';
const {db,bank,isLab,save,answered}=window.ExamCore;
const trim=x=>String(x??'').replace(/\s+/g,' ').trim();
const shorten=x=>String(x??'').slice(0,180);
const msg=(q,ok,n,info='')=>({ok,all:q.cases.length,msg:info.slice(0,1000)});
function one(kind,code,stdin) {
 return new Promise(resolve=>{
  let worker,src,clock;
  function done(r){clearTimeout(clock);worker?.terminate();if(src)URL.revokeObjectURL(src);resolve(r)}
  try{
   src=URL.createObjectURL(new Blob([window.QIKE_INTERPRETERS[kind]],{type:'text/javascript'}));
   worker=new Worker(src);
   worker.onmessage=e=>done(e.data);
   worker.onerror=e=>{e.preventDefault();done({ok:false,error:'此浏览器无法打开离线解释器，请核对参考解。'})};
   clock=setTimeout(()=>done({ok:false,error:'计算超时，请检查循环与输入终止条件。'}),2200);
   worker.postMessage({code,stdin});
  }catch(e){done({ok:false,error:'未能运行教学解释器，请在交卷后对照参考解。'})}
 });
}
function showVal(x){return x===null?'NULL':String(x)}
function tableText(rows){return rows.map(r=>r.map(showVal).join('  │  ')).join('\n')||'（0 行）'}
async function test(q,source,sample=false){
 const sql=q.kind==='sql';
 let pass=0,detail='',text='',count=0;
 let code=String(source||'').trim();
 if(!answered(q,code))return msg(q,0,0,'先写下你的代码。');
 if(sql&&!/^select\b/i.test(code.replace(/^(?:(?:--[^\n]*\n|\/\*[\s\S]*?\*\/)\s*)+/,'').trim()))return msg(q,0,0,'本题只接收一条 SELECT 查询。');
 for(const c of sample?q.cases.slice(0,1):q.cases){
  let result=await one(q.kind,sql?c.input+'\n'+code:code,sql?'':c.input);
  if(!result?.ok){
   if(!detail)detail='第 '+(count+1)+' 组未运行完成。'+shorten(result?.error||'无法解释，请对照参考解。');
   break;
  }
  let got,good,expected;
  if(sql){
   const t=result.results.at(-1),rows=t?.rows||[];
   if(t?.kind!=='table'||result.results.length!==c.input.trim().split('\n').length+1){
    detail='请只写一条能返回结果集的 SELECT 查询。';break;
   }
   good=t.columns.length===c.width&&JSON.stringify(rows)===JSON.stringify(c.out);
   got=tableText(rows);expected=tableText(c.out);
  }else{
   got=String(result.output);expected=c.out;good=trim(got)===trim(expected)&&result.exitCode===0;
  }
  count++;
  if(good)pass++;
  if(sample)text='示例运行结果\n'+shorten(got||'（没有输出）');
  if(!good&&!detail)detail='第 '+count+' 组不一致。\n'+(sql?'测试表\n'+c.input.split('\n').slice(1).map(x=>x.split('VALUES ')[1]).join(' '):'输入  '+c.input)+'\n期待  '+shorten(expected)+'\n实际  '+shorten(got||'（没有输出）')+(!sql&&result.exitCode?'，退出码 '+result.exitCode:'');
 }
 return msg(q,pass,count,sample?text||detail:detail||'全部测试点一致。');
}
let checking=false;
async function grade(){
 if(checking)return;
 checking=true;
 try{
   for(const r of db.history)for(const k of r.ids){
     const q=bank[k];
     if(!isLab(q)||!answered(q,r.a[k])||r.tests[k]||r.manual[k])continue;
     const report=await test(q,r.a[k]).catch(()=>msg(q,0,0,'教学解释器异常，可人工核对。'));
     if(!r.manual[k]&&!window.ExamCore.archived(r,k)){r.tests[k]=report;window.ExamCore.sealMarks(r,k);save()}
   }
 }finally{
  checking=false;window.dispatchEvent(new CustomEvent('examgraded'));
 }
}
// Render a limited, static set of HTML/CSS. The sandbox cannot run scripts, access storage or submit forms.
function safePreview(source){
 const allowed=new Set('div main aside section article header footer h1 h2 h3 h4 p span strong b em i br ol ul li form label input button small fieldset legend select option optgroup nav'.split(' '));
 const attrs=new Set('class id for type name required placeholder checked value disabled role min max step selected multiple'.split(' '));
 const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 let css='';
 const body=String(source).slice(0,8000).replace(/<!--[\s\S]*?-->/g,'').replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,'').replace(/<style\s*>([\s\S]*?)<\/style\s*>/gi,(_,styles)=>{
   if(!/[\\<>]|url\s*\(|@(?!media\b)|image-set|expression|behavior|(?:^|[;{])\s*content\s*:/i.test(styles))css+=styles;
   return '';
 });
 const safe=body.split(/(<[^>]{1,500}>)/g).map(chunk=>{
   if(!chunk.startsWith('<'))return escape(chunk);
   const m=chunk.match(/^<(\/?)([a-zA-Z][\w-]*)([\s\S]*?)>$/);
   if(!m||!allowed.has(m[2].toLowerCase()))return '';
   const name=m[2].toLowerCase();
   if(m[1])return '</'+name+'>';
   const attributes=Array.from(m[3].matchAll(/(?:^|\s)([a-zA-Z-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g)).map(t=>{
     const k=t[1].toLowerCase(),v=t[2]??t[3]??t[4]??'';
     if(!attrs.has(k)||k==='type'&&!/^(?:text|checkbox|radio|button|submit|search|email|number)$/i.test(v))return '';
     return ' '+k+'="'+escape(v)+'"';
   }).join('');
   return '<'+name+attributes+'>';
 }).join('');
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'"><style>body{font:15px/1.6 system-ui;color:#11234a}*{box-sizing:border-box}button,input{font:inherit}button{pointer-events:none}'+css+'</style></head><body>'+safe+'</body></html>';
}
window.ExamLab={test,grade,safePreview};
})();
