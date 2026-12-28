// Public course content only. No student storage, network or grade data.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../../../study/qike');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
const course=JSON.parse(read('course.js').split('window.COURSE=')[1].trim().replace(/;$/,''));
const files=[...read('index.html').matchAll(/<script src="((?:workshop[^"]*|experiment-models)\.js)"/g)].map(m=>m[1]);
for(const f of files)require(path.join(src,f));
const M=globalThis.QikeExperimentModels;
const legacy=[13,26,34,54,62,74,85];
test('每课可直接进入实验，旧七课的路径和存储保持兼容',()=>{
 const ids=course.units.map(d=>d.id);
 assert.equal(ids.length,68);
 assert.deepEqual(M.experiments.map(d=>d.id),ids);
 assert.equal(new Set(M.experiments.map(d=>d.slug)).size,68);
 assert.deepEqual(legacy.map(i=>M.experiments.find(d=>d.id===i)?.slug),['slope','voice','pixels','pointer','join','subnet','wrap']);
 for(const d of M.experiments){
  for(const key of ['title','scene','lead','rule','task','aliases'])assert.ok(d[key]?.length,d.id+':'+key);
  assert.match(d.slug,/^[a-z][a-z0-9-]+$/);
  assert.equal(M.valid(d.id,M.initial(d.id)),true);
  assert.equal(M.valid(d.id,{...M.initial(d.id),params:[null]}),false);
  assert.ok(d.knobs.length>0);
  for(const k of d.knobs)assert.ok(k.values.length>1&&k.labels.length===k.values.length&&new Set(k.values).size===k.values.length);
 }
});
test('逐一检查全部参数、可视化读数、固定对照与题目状态',()=>{
 assert.equal(M.experiments.length,68);
 for(const d of M.experiments){
  const cases=d.knobs.reduce((p,k)=>p.flatMap(x=>k.values.map(v=>x.concat(v))),[[]]),states=new Set();
  for(const params of cases){
   const result=M.simulate(d.id,params),str=JSON.stringify(result);
   assert.ok(result.headline.length&&result.trace.length>=2&&result.summary.length,d.id+':'+params);
   assert.doesNotMatch(str,/NaN|undefined|Infinity|\[object Object\]/,d.id+':'+params);
   assert.ok(M.valid(d.id,{...M.initial(d.id),params}));
   if(!legacy.includes(d.id))assert.ok(result.visual?.kind,d.id+' 无图示');
   states.add(str);
  }
  assert.ok(states.size>1,d.id+' 演示随条件变化');
  const stems=new Set();
  let s=M.initial(d.id);
  for(let n=-1;n<5;n++){
   const q=M.question(d.id,n);
   assert.ok(q.stem.length>=7,JSON.stringify(q));stems.add(q.stem);
   assert.equal(new Set(q.options.map(o=>o.text.trim())).size,3,d.id+':'+n+JSON.stringify(q));
   assert.equal(q.options.filter(o=>o.right).length,1);
   assert.equal(q.options.length,3);assert.ok(q.options.every(o=>o.feedback.length>=8),d.id+' '+n+JSON.stringify(q));
   assert.doesNotMatch(JSON.stringify(q),/NaN|undefined|Infinity|\[object Object\]/);
   assert.deepEqual(M.question(d.id,n),q);
   if(n<0){
    s=M.reduce(d.id,s,{type:'predict',value:1});
    s=M.reduce(d.id,s,{type:'pin'});assert.deepEqual(s.params,s.pin);
    s=M.reduce(d.id,s,{type:'test'});
   }else{
    s=M.reduce(d.id,s,{type:'answer',value:q.options.findIndex(o=>o.right===(n>0))});
    assert.ok(M.valid(d.id,s));assert.equal(s.step,3);
    assert.equal(s.attempts,n+1);assert.equal(s.hits,n);
    s=M.reduce(d.id,s,{type:'next'});
   }
  }
  assert.equal(stems.size,6,d.id+' 六道题必须各有新条件');
 }
});
test('183 个专题都有贴合课程的条件对照与原始训练路径',()=>{
 const points=course.units.flatMap(u=>u.topics.map(t=>[u.id,t]));
 assert.equal(points.length,183);
 const cards=globalThis.QikePoints;
 assert.ok(cards);
 assert.equal(Object.keys(cards).length,183);
 for(const [lesson,t]of points){
  const info=cards[t.id];
  assert.equal(info.id,lesson,t.id);
  assert.ok(info.prompt&&info.why.length>8);
  assert.equal(info.cases.length,2);
  assert.notEqual(info.cases[0][0],info.cases[1][0],t.id);
  assert.notEqual(info.cases[0][1],info.cases[1][1],t.id);
 }
});

test('每课一组双条件对照、一题先作答后自评，答案与课堂成绩分开',()=>{
 const data=globalThis.QikeCompare,ws=globalThis.QikeWorkshopReview;
 assert.equal(Object.keys(data).length,68);
 const seen=new Set();
 for(const {id} of course.units){
  const d=data[id];
  assert.equal(d.id,id);assert.notEqual(d.a[0],d.b[0]);assert.notEqual(d.a[1],d.b[1]);
  assert.ok(d.setup.length>=5&&d.ask.length>=8&&d.trap.length>5);
  assert.ok(d.steps.length>=2&&d.steps.length<=4&&d.steps.every(s=>s.length>=2));
  assert.equal(seen.has(d.ask),false);seen.add(d.ask);
  for(const k of ['a','b'])assert.ok(d[k].length===3&&d[k].every(x=>typeof x==='string'&&x.trim().length>0));
  const key='drafts/'+id+'/ws-write';
  assert.equal(ws.valid(key,'{"v":1}'),false);
  const s=ws.empty('write'),x=ws.empty('duo');
  assert.ok(ws.valid(key,JSON.stringify(s)));
  assert.ok(!ws.valid(key,JSON.stringify({...s,checked:true})));
  assert.ok(!ws.valid(key,JSON.stringify({...s,text:'x'.repeat(3001)})));
  assert.ok(!ws.valid(key,JSON.stringify({...s,text:'a',marks:[true]})));
  assert.ok(ws.valid('drafts/'+id+'/ws-duo',JSON.stringify(x)));
  assert.ok(!ws.valid('drafts/'+id+'/ws-duo',JSON.stringify({...x,answers:[-1,6]})));
  assert.ok(!ws.valid('drafts/'+id+'/ws-xyz',JSON.stringify(x)));
 }
});
test('课内专题记录不混课，导入含额外字段的内容必须拒绝',()=>{
 const ws=globalThis.QikeWorkshopReview;
 for(const u of course.units)for(const t of u.topics){
  const key='drafts/'+u.id+'/ws-'+t.id,x=ws.empty('duo');
  assert.ok(ws.valid(key,JSON.stringify(x)),t.id);
  assert.ok(!ws.valid(key.replace('/'+u.id+'/', '/0/'),JSON.stringify(x)));
  assert.ok(!ws.valid(key,JSON.stringify({...x,extra:true})));
  assert.ok(!ws.valid(key,JSON.stringify({...x,answers:[true,false]})));
 }
});

test('甲乙任一项仍未作答时，菜单与同步预览都不能透露正误',()=>{
 const ws=globalThis.QikeWorkshopReview;
 for(const {id,topics} of course.units){
  for(const kind of ['duo',...topics.map(t=>t.id)]){
   const key='drafts/'+id+'/ws-'+kind;
   for(const answers of [[0,-1],[1,-1],[-1,1],[-1,0]]){
    const x={...ws.empty(kind),answers};
    assert.doesNotMatch(ws.describe(key,JSON.stringify(x)).summary,/答对|答错|待复习|待再练/);
    assert.equal(ws.pairState(answers),'已答一项');
   }
  }
 }
 assert.equal(ws.pairState([-1,-1]),'未作答');
 assert.equal(ws.pairState([0,1]),'两项答对');
 assert.equal(ws.pairState([1,1]),'待再练');
 assert.equal(ws.pairState([1,0]),'待再练');
});
test('换题有五道独立题干，第六题起循环并换序，作答记录保持可还原',()=>{
 for(const d of M.experiments){
  let s=M.reduce(d.id,M.initial(d.id),{type:'predict',value:-2});
  s=M.reduce(d.id,s,{type:'test'});
  const stems=new Set();
  for(let n=0;n<10;n++){
   const q=M.question(d.id,n),old=M.question(d.id,n%5);
   assert.equal(q.stem,old.stem);
   stems.add(q.stem);
   const right=q.options.findIndex(o=>o.right);
   if(n>=5)assert.notEqual(right,old.options.findIndex(o=>o.right));
   s=M.reduce(d.id,s,{type:'answer',value:right});
   assert.ok(M.valid(d.id,JSON.parse(JSON.stringify(s))));
   assert.equal(s.hits,n+1);
   s=M.reduce(d.id,s,{type:'next'});
  }
  assert.equal(stems.size,5,d.slug);
 }
});

function eachState(id,check){
 const d=M.experiments.find(d=>d.id===id);
 const walk=params=>{
  if(params.length===d.knobs.length)check(M.simulate(id,params),...params);
  else for(const value of d.knobs[params.length].values)walk([...params,value]);
 };
 walk([]);
}
const normal=s=>s.replaceAll('−','-');
function contains(s,x){
 return normal(s).split(' ∪ ').some(part=>{
  if(part==='∅')return false;
  if(part.startsWith('{'))return Number(part.slice(1,-1))===x;
  const [l,r]=part.slice(1,-1).replace('+∞','Infinity').split(', ').map(Number);
  return (x>l||x===l&&part[0]==='[')&&(x<r||x===r&&part.at(-1)===']');
 });
}
test('数轴端点与中点逐个代回原不等式和定义域，空集和单点也要匹配',()=>{
 eachState(10,(r,pos,eq,b,a)=>{
  for(let x=-4;x<=4;x+=0.5){
   const val=(pos?2:-2)*x;
   assert.equal(contains(r.headline.slice(3),x),x>=a&&(eq?val<=b:val<b),r.headline);
  }
 });
 eachState(11,(r,log,a,b)=>{
  for(let x=-4;x<=4;x+=0.5)assert.equal(contains(r.headline,x),(log?x>a:x>=a)&&x!==b,r.headline);
 });
});
test('闭区间端点、积分方向、转轴穿过区域以及微分与增量的边界',()=>{
 eachState(15,(r,a,down)=>{
  const vals=[0,1,2,3,4].map(x=>(down?-1:1)*(x-a)**2);
  assert.equal(normal(r.headline),'最小值 '+Math.min(...vals)+' · 最大值 '+Math.max(...vals));
 });
 eachState(17,(r,a,b,rev)=>{
  assert.equal(normal(r.headline),'积分 '+(rev?-1:1)*(b*b-a*a)/2+' · 面积 '+(b*b+a*a)/2);
 });
 eachState(18,(r,k,n)=>{
  const radii=Array.from({length:7},(_,j)=>Math.abs(1+j/2-k));
  const area=Math.max(...radii)**2-Math.min(...radii)**2;
  assert.equal(r.headline,(radii.includes(0)?'圆盘':'圆环')+' · 体积 '+area*n+'π');
 });
 eachState(20,(r,x,y,dir)=>{
  const f=(a,b)=>a*a+a*b;
  assert.equal(normal(r.headline),'偏导 '+(dir?'fᵧ':'fₓ')+' = '+(dir?x:2*x+y)+' · dz = '+(3*x+y)/10);
  assert.ok(Math.abs(Number(normal(r.trace[3][1]))-f(x+.1,y+.1)+f(x,y))<1e-8);
 });
});
test('补码按 Int8 存储核对，表格复制分别检查行锁和列锁',()=>{
 eachState(35,(r,signed,hi,lo)=>{
  const bits=hi*128+lo,view=new DataView(new ArrayBuffer(1));view.setUint8(0,bits);
  assert.equal(normal(r.headline),bits.toString(2).padStart(8,'0')+' → '+(signed?view.getInt8(0):view.getUint8(0)));
 });
 eachState(38,(r,ref,dx,dy)=>{
  const col=ref&1?'$B':'BCD'[dx],row=ref&2?'$2':2+dy;
  assert.equal(r.headline,'新公式 ='+col+row);
 });
});
test('整除顺序、提前跳出和未终止字符数组不会被误判',()=>{
 eachState(48,(r,a,b,mode)=>{
  const v=Number(r.trace[2][1]);
  assert.ok(Math.abs(v-(mode===1?a/b:Math.trunc(a/b)))<0.00001);
 });
 eachState(51,(r,stop,x,n)=>{
  const last=stop?Math.min(x-1,n):n;
  assert.equal(r.headline,'sum = '+(last*(last+1)/2-(!stop&&x<=n?x:0)));
 });
 eachState(52,(r,n,i)=>{
  assert.equal(r.headline.includes('越界'),i>=n);
  assert.equal(r.trace[1][1]==='不能安全调用',n===3);
 });
});
test('SQL 空值不能由 NOT BETWEEN 选出，COUNT(分数) 不计空值',()=>{
 const scores=[60,78,90,null,78];
 eachState(59,(r,mode,l,h)=>{
  const rows=scores.map((v,i)=>[i+1,v]).filter(([,v])=>{
   if(v===null)return mode>=2;
   return mode===0?v>=l&&v<=h:mode===3?false:v<l||v>h;
  });
  assert.equal(r.headline,'保留 '+rows.length+' 行');
  if(rows.length)assert.equal(r.trace[0][1],rows.map(([id])=>id).join('、'));
 });
 eachState(61,(r,where,count,n)=>{
  const rows=[[60,90,null],[78,78]].map(q=>q.filter(v=>
   (where===0||v!==null&&v>=[0,70,80][where])&&(!count||v!==null)));
  assert.equal(r.headline,'返回 '+rows.filter(a=>a.length>=n).length+' 个班');
 });
});

test('逐地址核对掩码、网络地址、广播和可用主机数',()=>{
 eachState(73,(r,octet,prefix)=>{
  const mask=256-(1<<(32-prefix)),net=mask&octet,broadcast=net|(255^mask);
  assert.equal(r.headline,'192.0.2.'+net+'/'+prefix);
  assert.equal(r.trace[0][1],'255.255.255.'+mask);
  assert.equal(r.trace[1][1],net+' ～ '+broadcast);
  assert.equal(r.trace[2][1],(net+1)+' ～ '+(broadcast-1));
  assert.equal(r.trace[3][1],(broadcast-net-1)+' 个');
  if(octet===net)assert.match(r.summary,/网络地址/);
  if(octet===broadcast)assert.match(r.summary,/广播地址/);
 });
});
test('逐片核对 MTU、偏移、末片标志、数据守恒及乱序累计 ACK',()=>{
 eachState(75,(r,size,kind,df)=>{
  const mtu=[620,1000,1500][kind];
  if(df&&size+20>mtu){assert.match(r.headline,/不能转发/);return}
  const rows=r.visual.parts.find(x=>x.kind==='grid').rows;
  if(size+20<=mtu)assert.equal(rows.length,1);
  let sum=0;
  for(const [i,[index,payload,total,offset,mf]] of rows.entries()){
   assert.equal(index,i+1);
   assert.equal(offset*8,sum);
   assert.ok(total<=mtu&&total===payload+20&&payload>0);
   assert.equal(mf,Number(i<rows.length-1));
   if(mf){assert.equal(payload%8,0);assert.ok(total+8>mtu)}
   sum+=payload;
  }
  assert.equal(sum,size);
 });
 eachState(76,(r,mode,n,size,start)=>{
  const continuous=[[0,1,2,3],[0,0,1,3],[0,1,1,3]][mode][n];
  assert.equal(r.headline,'ACK = '+(start+continuous*size));
 });
});
test('表单成功控件、盒模型和 600 像素断点',()=>{
 eachState(82,(r,checked,missing,disabled)=>{
  assert.equal(r.headline,'class=A'+(checked&&!missing&&!disabled?'&lab=on':''));
 });
 eachState(84,(r,borderBox,p,b,m)=>{
  const box=borderBox?200:200+2*(p+b);
  assert.equal(r.headline,'总占宽 '+(box+2*m)+' px');
  assert.equal(r.trace[0][1],(box-2*(p+b))+' px');
 });
 eachState(86,(r,w,mode,gap)=>{
  const target=w>600?2:1,actual=(mode===2||w>600||mode===0&&w===600)?2:1;
  assert.equal(r.trace[0][1],target+' / '+actual);
  const widths=r.trace[1][1].split(' / ').map(parseFloat);
  assert.equal(target*widths[0]+(target-1)*16+32,w);
  assert.equal(actual*widths[1]+(actual-1)*gap+32,w);
 });
});

test('资料卡的链接按课号打开，操作卡无需下载笔记，失效地址不会误开卡片',()=>{
 const cards=JSON.parse(read('library.js').split('window.LIBRARY=')[1].trim().replace(/;$/,'')).items;
 const byId=new Map(course.units.map(u=>[Number(u.id),u]));
 const topicOf=new Map(course.units.flatMap(u=>(u.topics||[]).map(t=>[t.id,{topic:t,unit:u}])));
 const calls=[],notice={},location={hash:''};
 const ctx={
  topicOf,byId,location,current:{id:11},$:()=>notice,
  window:{LIBRARY:{items:cards},studyShelf:{open:id=>calls.push(id)}},
  show:id=>{calls.push(Number(id));return true}
 };
 // 在内存里调用实际路由，隔离显示和存储，检查打开的课号及资料卡。
 const fn=read('app.js').match(/function route\(first\) \{[\s\S]*?\n\}/);
 assert.ok(fn);
 const route=require('node:vm').runInNewContext('('+fn[0]+')',ctx);
 const bad=[];
 for(const [id,item] of Object.entries(cards)){
  calls.length=0;location.hash='#/topic/'+encodeURIComponent(id);
  route(false);
  if(calls.length!==2||calls[0]!==item.unit||calls[1]!==id)bad.push(id);
 }
 assert.equal(bad.length,0,'未定位到原课与卡片的数量 '+bad.length+'，例如 '+bad.slice(0,3).join('、'));
 assert.ok(Object.values(cards).some(item=>item.kind==='act'&&!item.slug));
 for(const badHash of ['#/topic/unknown-card','#/topic/__proto__','#/topic/%C0']){
  location.hash=badHash;calls.length=0;notice.textContent='';
  route(false);
  assert.deepEqual(calls,[]);assert.match(notice.textContent,/没有找到/);
 }
});
