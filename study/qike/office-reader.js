/* WPS practice. Reads selected Office Open XML entries in memory only; no programs, links,
   spreadsheet expressions, animations or embedded objects are executed. */
(() => {
'use strict';
const MiB=1024*1024;
const types={wwp:'docx',wsheet:'xlsx',wshow:'pptx',solo37:'docx',solo38:'xlsx',solo39:'xlsx',solo40:'pptx',solo42:'docx',solo43:'xlsx',solo44:'pptx'};
const extension=q=>Object.prototype.hasOwnProperty.call(types,q.g)?types[q.g]:'';
const fail=message=>{throw new Error(message)};
const reject=()=>fail('这个文件的结构无法识别。请在办公软件中另存为未加密的标准格式，再重试。');
const sizeLimit=()=>fail('这份练习文件过大或结构过于复杂。可只保留本题所需的页面和素材再试。');
const decode=(buf,charset='utf-8')=>new TextDecoder(charset,{fatal:true}).decode(buf);
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let n=0;n<8;n++)c=c&1?0xedb88320^(c>>>1):c>>>1;
 return c>>>0;
});
function crc(data){let n=0xffffffff;for(const b of data)n=crcTable[(n^b)&255]^(n>>>8);return (n^0xffffffff)>>>0}
async function expand(bytes,size,method){
 if(!method){if(bytes.length!==size)reject();return bytes}
 if(method!==8)reject();
 if(!('DecompressionStream' in window))fail('当前浏览器无法解压文档。请用新版 Chrome 或 Edge 打开，也可按题目手动核对。');
 const out=new Uint8Array(size);
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
 let pos=0;
 try{
  while(true){
   const {value,done}=await stream.read();if(done)break;
   if(value.byteLength>size-pos){await stream.cancel();reject()}
   out.set(value,pos);pos+=value.byteLength;
  }
 }finally{stream.releaseLock()}
 if(pos!==size)reject();return out;
}
async function openParts(file){
 if(!file||file.size<22)reject();
 if(file.size>16*MiB)sizeLimit();
 const raw=new Uint8Array(await file.arrayBuffer()),v=new DataView(raw.buffer);
 const n16=k=>v.getUint16(k,true),n32=k=>v.getUint32(k,true);
 let end=raw.length-22;
 while(end>=Math.max(0,raw.length-65557)&&!(n32(end)===0x06054b50&&end+22+n16(end+20)===raw.length))end--;
 if(end<Math.max(0,raw.length-65557)||n16(end+4)||n16(end+6))reject();
 const count=n16(end+10),start=n32(end+16),parts=new Map(),loaded=new Map();
 if(!count||n16(end+8)!==count||start+n32(end+12)!==end)reject();
 if(count>1400)sizeLimit();
 let cursor=start,material=0,scanned=0;
 for(let i=0;i<count;i++){
  if(cursor+46>end||n32(cursor)!==0x02014b50)reject();
  const method=n16(cursor+10),checksum=n32(cursor+16),pack=n32(cursor+20),size=n32(cursor+24),len=n16(cursor+28);
  const local=n32(cursor+42),name=decode(raw.subarray(cursor+46,cursor+46+len));
  if(n16(cursor+8)&1||local+30>start||len>680||!name||name[0]==='/'||name.includes('\\')||name.split('/').some(s=>s==='..'||s==='.')||parts.has(name))reject();
  if(/vbaProject\.bin$/i.test(name))fail('仅支持普通练习文件。请另存为不含宏的副本后核对。');
  if(n32(local)!==0x04034b50||n16(local+8)!==method||n16(local+6)&1||n16(local+26)!==len||decode(raw.subarray(local+30,local+30+len))!==name)reject();
  const data=local+30+len+n16(local+28);
  if(data+pack>start)reject();
  parts.set(name,{method,checksum,pack,size,data});
  cursor+=46+len+n16(cursor+30)+n16(cursor+32);
 }
 if(cursor!==end||!parts.has('[Content_Types].xml'))reject();
 const xml=async(name,required=false)=>{
  if(loaded.has(name))return loaded.get(name);
  const row=parts.get(name);if(!row){if(required)reject();return null}
  const {method,checksum,pack,size,data}=row;
  if(!/\.(?:xml|rels)$/i.test(name)||!size)reject();
  material+=size;if(size>4*MiB||material>12*MiB||loaded.size>100)sizeLimit();
  const buf=await expand(raw.subarray(data,data+pack),size,method);
  if(crc(buf)!==checksum)reject();
  const text=decode(buf,buf[0]===255&&buf[1]===254?'utf-16le':buf[0]===254&&buf[1]===255?'utf-16be':'utf-8');
  if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text))reject();
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(!doc.documentElement||doc.getElementsByTagNameNS('*','parsererror').length)reject();
  scanned+=doc.getElementsByTagName('*').length;if(scanned>100000)sizeLimit();
  loaded.set(name,doc);return doc;
 };
 const rel=async(name)=>{
  const at=name.lastIndexOf('/')+1,folder=name.slice(0,at);
  const meta=await xml(folder+'_rels/'+name.slice(at)+'.rels');
  const refs=new Map();
  for(const t of nodes(meta,'Relationship')){
   const target=attr(t,'Target'),id=attr(t,'Id');
   if(!id||!target||attr(t,'TargetMode')==='External'||target.includes(':')||target.startsWith('//'))continue;
   const base=target.startsWith('/')?[]:folder.split('/').filter(Boolean);
   for(const k of target.split('/')){
    if(k==='..'){if(!base.length)reject();base.pop()}else if(k!=='.'&&k)base.push(k)
   }
   const path=base.join('/');
   if(parts.has(path))refs.set(id,{path,type:attr(t,'Type').split('/').pop()});
  }
  return refs;
 };
 return {xml,rel};
}
function nodes(el,key){return el?Array.from(el.getElementsByTagNameNS('*',key)):[]}
function first(el,key){return el?.getElementsByTagNameNS('*',key)[0]||null}
const children=(el,key)=>el?[...el.children].filter(e=>e.localName===key):[];
const child=(el,key)=>children(el,key)[0];
const attr=(el,key,def='')=>el?Array.from(el.attributes).find(x=>x.localName===key)?.value??def:def;
const relid=el=>Array.from(el?.attributes||[]).find(x=>x.localName==='id'&&x.namespaceURI?.endsWith('/relationships'))?.value||'';
const texts=node=>nodes(node,'t').map(t=>t.textContent).join('').trim();
const squish=t=>String(t??'').replace(/\s/g,'').toLowerCase();
const partFrom=(refs,node,kind)=>{const ref=refs.get(relid(node));return ref?.type===kind?ref.path:null};
const linkByType=(rels,kind)=>[...rels.values()].find(r=>r.type===kind)?.path;
const item=(label,ok,positive,action)=>({label,ok:!!ok,detail:ok?positive:action});
function checked(items,manual){return {items,manual,found:items.filter(x=>x.ok).length,total:items.length}}
async function documentCheck(reader,q){
 const file='word/document.xml',doc=await reader.xml(file,true),styles=await reader.xml('word/styles.xml');
 const body=first(doc,'body'),sections=nodes(body,'sectPr').filter(n=>n.parentNode.localName!=='sectPrChange');
 if(!body)reject();
 const definitions=new Map(nodes(styles,'style').map(s=>[attr(s,'styleId'),s]));
 const level=p=>{
  const ps=child(p,'pPr'),direct=attr(child(ps,'outlineLvl'),'val');
  if(direct!=='')return +direct+1;
  let id=attr(child(ps,'pStyle'),'val');const seen=new Set();
  while(id&&!seen.has(id)){
   seen.add(id);
   const style=definitions.get(id);
   const outline=attr(first(style,'outlineLvl'),'val');if(outline!=='')return +outline+1;
   const name=squish(attr(first(style,'name'),'val')||id).match(/^(?:heading|标题)([1-9])$/);
   if(name)return +name[1];id=attr(first(style,'basedOn'),'val');
  }return 0;
 };
 const para=nodes(body,'p').map(p=>({text:squish(texts(p)),level:level(p)})).filter(p=>p.text);
 const expected=q.side?['一、路线','二、现场保障','（一）集合','（二）参观','（一）联系','（二）总结']:['一、读书节安排','二、报名须知','（一）时间与地点','（二）读书角','（一）报名方式','（二）现场提醒'];
 const count=expected.filter((s,i)=>para.some(p=>p.level===(i<2?1:2)&&p.text===s)).length;
 const newName=expected[q.side?1:0],name=q.side?'校园开放日':'校园读书节';
 const fieldText=n=>nodes(n,'instrText').map(e=>e.textContent).join('')+' '+nodes(n,'fldSimple').map(f=>attr(f,'instr')).join(' ');
 const instr=fieldText(body),toc=/\bTOC\b/i.test(instr),two=/\\o\s*["“]\s*1\s*-\s*2\s*["”]/i.test(instr);
 const updated=para.filter(p=>p.text.includes(newName)).length>=2&&toc;
 const firstSection=sections[0],second=sections[1];
 const startAt=attr(child(second,'pgNumType'),'start');
 const refs=await reader.rel(file);
 async function pageField(s){
  if(!s)return false;
  // The opening page of a section can use different headers/footers. Word often keeps
  // an inactive even-page footer with PAGE in the file, even on a plain cover.
  const title=child(s,'titlePg'),role=title&&!/^(0|false|off)$/i.test(attr(title,'val'))?'first':'default';
  for(const part of ['footerReference','headerReference']){
   let n;
   for(let j=sections.indexOf(s);j>=0&&!n;j--)n=children(sections[j],part).find(el=>attr(el,'type','default')===role);
   if(!n)continue;
   const path=partFrom(refs,n,n.localName==='footerReference'?'footer':'header');
   if(path&&/\bPAGE\b/i.test(fieldText(await reader.xml(path))))return true;
  }
  return false;
 }
 const head=await pageField(firstSection),numbered=await pageField(second);
 const separated=sections.length>=2&&['','nextPage'].includes(attr(child(firstSection,'type'),'val'));
 if(q.seventh)return thirdWord(q,{sections,para,head,numbered,toc,instr,startAt,pageField});
 if(q.recall)return wordEvidence(q,{sections,para,head,numbered,separated,toc,instr,startAt});
 return checked([
  item('题目与正文',para.some(v=>v.text.includes(name))&&!para.some(v=>v.text.includes('【分页】')),'找到封面题名，示意文字已移除。','检查题名，删掉素材中的【分页】提示，用分节符代替。'),
  item('封面分节',separated,'发现独立节及换页设置。','在正文前插入“下一页分节符”，单纯回车或分页不能单独设置页码。'),
  item('页码起点',!head&&numbered&&startAt==='1','第一节未发现 PAGE，第二节有页码域且起始为 1。','查看正文页脚是否取消链接，插入页码域并设置本节起始页码 1，封面不显示。'),
  item('标题层级',count===6,'识别到改名后的 2 个一级标题与 4 个二级标题。','已识别 '+count+' / 6。核对题目指定的新标题和样式层级，只放大字体不会进入目录。'),
  item('自动目录',toc&&two,'检测到提取 1–2 级标题的目录域。',toc?'检测到目录域，请手动确认仅显示前两级。':'用引用功能插入两级自动目录，不要手打目录行。'),
  item('修改后更新',updated,'新标题至少出现两次，目录与正文可能已同步。','更新整个目录并另存。若软件没有保存目录显示值，请直接核对新标题和跳转。')
 ],'请重开副本，确认封面独占一页、正文首个页码为 1，点目录链接逐条定位，再看打印预览。');
}

async function sheetCheck(reader,q){
 const file='xl/workbook.xml',book=await reader.xml(file,true),refs=await reader.rel(file);
 const shared=await reader.xml(linkByType(refs,'sharedStrings')||'xl/sharedStrings.xml');
 const rows=nodes(shared,'si').map(texts);
 const styles=await reader.xml(linkByType(refs,'styles')||'xl/styles.xml');
 const formats=children(first(styles,'cellXfs'),'xf');
 const custom=new Map(nodes(styles,'numFmt').map(x=>[attr(x,'numFmtId'),attr(x,'formatCode')]));
 const percent=n=>{
  const key=attr(formats[n],'numFmtId');
  return ['9','10'].includes(key)||/%/.test((custom.get(key)||'').replace(/"[^"]*"|\\./g,''));
 };
 const [header,...data]=q.material.trim().split(/\r?\n/).map(line=>line.split(','));
 const source=new Map(data.map(row=>[row[0],row]));
 const choices=[];
 for(const el of nodes(book,'sheet').slice(0,12)){
  const dest=partFrom(refs,el,'worksheet');if(!dest)continue;
  const ws=await reader.xml(dest,true),cells=new Map(),bases=new Map();
  for(const c of nodes(first(ws,'sheetData'),'c')){
   const pos=attr(c,'r').toUpperCase();
   if(!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(pos))continue;
   const ty=attr(c,'t'),v=child(c,'v')?.textContent||'',f=child(c,'f');
   const value=ty==='inlineStr'?texts(child(c,'is')):ty==='s'?rows[+v]??'':v;
   const expr=squish(f?.textContent).toUpperCase().replace(/^=/,'');
   const si=attr(f,'t')==='shared'?attr(f,'si'):'';
   if(si&&expr&&pos.startsWith('E'))bases.set(si,{pos,expr});
   cells.set(pos,{value,expr,ty,si,formula:!!f,hasPercent:percent(+attr(c,'s','0'))});
  }
  const read=pos=>cells.get(pos)?.value||'';
  const score=data.filter((_,i)=>source.has(read('A'+(i+2)))).length+header.slice(0,4).filter((t,i)=>read('ABCD'[i]+'1')===t).length;
  choices.push({score,cells,bases,ws,read});
 }
 if(!choices.length)reject();
 const {cells,bases,ws,read}=choices.sort((a,b)=>b.score-a.score)[0];
 const idxs=[],formed=[],unknown=[],wrongValue=[],formatting=[],kept=[],foundIds=new Set();
 const matchFormula=(expr,j,relative)=>{
  const x=expr.replace(/\$/g,'').replace(/^\((.*)\)$/,'$1');
  if(relative&&/\$\d/.test(expr))return false;
  return (q.side?['D'+j+'/C'+j]:['C'+j+'*D'+j,'D'+j+'*C'+j,'PRODUCT(C'+j+':D'+j+')','PRODUCT(C'+j+',D'+j+')','PRODUCT(D'+j+',C'+j+')']).includes(x);
 };
 for(let j=2;j<=data.length+1;j++){
  const key='A'+j,c=cells.get(key),v=c?.value,ref=source.get(v);
  if(ref&&['inlineStr','s','str'].includes(c.ty)&&!foundIds.has(v))foundIds.add(v);else idxs.push(key);
  if(!ref||read('B'+j)!==ref[1]||+read('C'+j)!==+ref[2]||+read('D'+j)!==+ref[3])kept.push(j);
  const name='E'+j,e=cells.get(name);
  if(!e?.formula){formed.push(name);continue}
  if(e.expr){
   if(!matchFormula(e.expr,j,false))unknown.push(name);
  }else{
   const base=e.si&&bases.get(e.si);
   if(!base||!/^E\d+$/.test(base.pos)||!matchFormula(base.expr,Number(base.pos.slice(1)),true))unknown.push(name);
  }
  if(q.side&&!e.hasPercent)formatting.push(name);
  const expected=ref?(q.side?+ref[3]/+ref[2]:+ref[2]*+ref[3]):NaN;
  if(e.value!==''&&(!Number.isFinite(+e.value)||Math.abs(+e.value-expected)>1e-7||!ref))wrongValue.push(name);
 }
 const n=data.length,covered=!formed.length;
 const items=[
  item('前导零与文本',idxs.length===0,n+' 个编号按文本保存且均能对应原表。','核对 '+idxs.join('、')+'。导入前把编号列指定为文本，仅设置显示格式不等于保存了编号。'),
  item('原始数据',kept.length===0,'编号、类别及原始数字逐行对应。','第 '+kept.join('、')+' 行与原素材不一致。若排序，请对整个数据区域排序。'),
  item('公式填充',covered,'E2 至 E'+(n+1)+' 均保留公式。',formed.join('、')+' 未读到公式。请从 E2 开始填充，不要只粘贴计算结果。'),
  item('单元格引用',covered&&!unknown.length&&!wrongValue.length,'识别到逐行引用 C、D 列的常用公式。'+(wrongValue.length?'':'未发现与原始数据冲突的已存结果。'),
   wrongValue.length?'核对 '+wrongValue.join('、')+' 的结果与原始数据，重新计算再保存。':unknown.length?'请检查 '+unknown.join('、')+' 的相对引用和运算方向。等价的复杂公式需自行复算。':'先补齐公式，再检查引用。')
 ];
 if(q.side)items.push(item('百分比格式',covered&&!formatting.length,'六行均使用百分比数字格式。',formatting.length?'核对 '+formatting.join('、')+' 的百分比格式。':'填充后检查 E 列百分比格式。'));
 const groups=q.side?['东厅','西厅']:['青','白'];
 const sum=groups.map(name=>data.filter(x=>x[1]===name).reduce((v,row)=>v+(q.side?+row[3]:row[2]*row[3]),0));
 const addresses=data.filter(x=>(q.side?x[3]/x[2]<.8:x[2]*x[3]>=20)).map(x=>x[0]);
 const evidence=Array.from(cells).filter(([pos])=>!/^([A-E])([1-7])$/.test(pos));
 const show=sum.every(v=>evidence.some(([,c])=>c.value!==''&&+c.value===v));
 const fn=evidence.filter(([,c])=>/\bSUMIF[S]?\(/i.test(c.expr)).length;
 items.push(item('汇总线索',show||fn>=2,show?'在明细区域外找到两个目标数值，仍需确认分组与范围。':'明细区域外找到汇总函数，请核算分组结果。','回到完整表汇总两组。若用另一张工作表、数据透视表或纸笔汇总，请手工核查。'));
 const filter=first(ws,'autoFilter');
 const active=filter&&nodes(filter,'filterColumn').some(x=>attr(x,'colId')==='4');
 if(q.station){
  const rowsOk=!kept.length&&!idxs.length;
  const validNumbers=data.every((_,i)=>{
    const j=i+2,entry=cells.get('E'+j),ref=source.get(read('A'+j));
    return entry&&ref&&['','n'].includes(entry.ty)&&entry.value.trim()!==''&&Number.isFinite(+entry.value)&&Math.abs(+entry.value-(q.side?+ref[3]/+ref[2]:+ref[2]*+ref[3]))<=1e-7;
  });
  const typed=data.every((_,i)=>['C','D','E'].every(m=>['','n'].includes(cells.get(m+(i+2))?.ty)));
  const totals=sum.every((n,i)=>{
    const e=cells.get('G'+(i+1));return e&&['','n'].includes(e.ty)&&e.value.trim()!==''&&Number.isFinite(+e.value)&&Math.abs(+e.value-n)<1e-7;
  });
  const cols=nodes(filter,'filterColumn'),criteria=nodes(cols[0],'customFilter');
  const criterion=cols.length===1&&attr(cols[0],'colId')==='4'&&criteria.length===1&&attr(criteria[0],'operator')===(q.side?'lessThan':'greaterThanOrEqual')&&
   attr(criteria[0],'val').trim()!==''&&Math.abs(Number(attr(criteria[0],'val'))-(q.side ? 0.8 : 20))<1e-7&&attr(filter,'ref').replace(/\$/g,'')==='A1:E7';
  return checked([...items.slice(0,4),
    item('数据格式',typed&&(!q.side||!formatting.length),'格式符合','请按要求设置数值或百分比'),
    item('六行结果',rowsOk&&validNumbers,'复算一致','重算并保存'),
    item('两组合计',rowsOk&&totals,'合计一致','按题目顺序核算'),
    item('实际筛选条件',!!criterion,'条件一致','请保留完整的数字筛选条件')],'按分组名核对实际汇总及筛选行。');
 }


 return checked(items,(active?'已发现 E 列筛选设置。':'请在副本上实际筛选，并核对边界。')+'按原始素材复算，'+groups.map((k,i)=>k+' '+sum[i]).join('，')+'。'+(q.side?'低于 80%':'金额至少 20')+'的编号为 '+addresses.join('、')+'。检查后再将自己的实际结果写入原稿。');
}
async function slidesCheck(reader,q){
 const file='ppt/presentation.xml',doc=await reader.xml(file,true),rels=await reader.rel(file);
 const size=first(doc,'sldSz'),width=+attr(size,'cx'),height=+attr(size,'cy');
 const ids=nodes(first(doc,'sldIdLst'),'sldId');
 const pages=ids.slice(0,3).map(v=>partFrom(rels,v,'slide'));
 if(!pages.length||pages.some(v=>!v))reject();
 const entries=[];
 async function pics(part,r){
  if(!width||!height)return [];
  return nodes(part,'pic').flatMap(pic=>{
   const ref=r.get(attr(first(pic,'blip'),'embed'));
   const off=first(first(pic,'xfrm'),'off'),ext=first(first(pic,'xfrm'),'ext');
   if(ref?.type!=='image'||!off||!ext)return [];
   return [{image:ref.path,x:(+attr(off,'x')+(+attr(ext,'cx'))/2)/width,y:(+attr(off,'y')+(+attr(ext,'cy'))/2)/height}];
  });
 }
 for(const page of pages){
  const slide=await reader.xml(page,true),references=await reader.rel(page);
  const pictures=await pics(slide,references);
  let path=linkByType(references,'slideLayout');
  if(!['false','0'].includes(attr(slide.documentElement,'showMasterSp'))){
   for(const next of ['slideMaster',null]){
    if(!path)break;
    const parent=await reader.xml(path,true),parentRefs=await reader.rel(path);
    pictures.push(...await pics(parent,parentRefs));
    if(['false','0'].includes(attr(parent.documentElement,'showMasterSp')))break;
    path=next?linkByType(parentRefs,next):null;
   }
  }
  entries.push({slide,references,pictures});
 }
 const words=q.material.trim().split(/\r?\n/).map(line=>squish(line.split(/\s{2,}/).at(-1)));
 const chunks=[words.slice(0,2),words.slice(2,6),words.slice(6)];
 const correct=chunks.map((group,i)=>group.every(w=>squish(texts(entries[i]?.slide)).includes(w)));
 const match=img=>q.side?img.x<.35&&img.y>.65:img.x>.65&&img.y<.35;
 const checkPages=q.side?[1,2]:[0,1,2];
 const logo=entries[checkPages[0]]?.pictures.find(im=>match(im)&&checkPages.every(n=>entries[n]?.pictures.some(p=>p.image===im.image&&match(p)))&&(!q.side||!entries[0].pictures.some(p=>p.image===im.image)));
 const timing=first(entries[1]?.slide,'timing');
 const starts=nodes(timing,'cTn').map(el=>attr(el,'nodeType'));
 const clicks=starts.filter(t=>t==='clickEffect').length,auto=starts.filter(t=>t==='afterEffect').length;
 const style=q.side?'一次单击再依次播放':'三次单击逐项播放';
 const timingClue=q.side?clicks===1&&auto>=2:clicks===3&&!auto;
 const last=entries[2];
 const back=nodes(last?.slide,'hlinkClick').some(el=>partFrom(last.references,el,'slide')===pages[0]||/^ppaction:\/\/hlinkshowjump\?jump=firstslide$/i.test(attr(el,'action')));
 return checked([
  item('页数与顺序',ids.length===3&&correct.every(Boolean),'按放映顺序识别到三页要求的文字。','读到 '+ids.length+' 页。'+(correct.includes(false)?'请核对第 '+correct.flatMap((v,i)=>v?[]:[i+1]).join('、')+' 页的素材内容和顺序。':'请整理为三页。')),
  item('会标图像',logo,q.side?'检测到两张内容页左下共用图片，封面没有同一图片。':'在三页右上检测到共用图片。',q.side?'核对会标只在内容页左下角。可用单独的封面版式。':'请检查会标是否出现在三页右上角，版式是否覆盖全部页面。'),
  item('第二页动画',timingClue,'读到与“'+style+'”相符的常见动画触发标记。','请在动画窗格中核对“'+style+'”，再从第二页实际试放。'),
  item('返回首页',back,'检测到第三页指向首页的内部跳转。','请选择第三页上的文字或图形，插入指向第一张幻灯片的内部链接。')
 ],'图像识别只看位置与文件引用，未确认图片内容。请从头试放，核对动画对象、顺序、点击次数和返回按钮，再打开导出的 PDF 讲义查分页。');
}
// Evidence for independent practical prompts. File contents are not persisted.
// Reuse the same bounded, read-only OOXML package parser as the workshop tasks.
function wordEvidence(q,ctx){
 const {sections,para,head,numbered,separated,toc,instr,startAt}=ctx;
 const B=!!q.side;
 const hasTitle=(s,level)=>para.some(p=>p.text===s&&p.level===level);
 const updated=names=>toc&&names.every(name=>para.filter(p=>p.text.includes(name)).length>=2);
 if(q.u===37&&!B)return checked([
   item('正文分节',separated,'找到换页分节。','核对封面后有没有插入下一页分节符。'),
   item('正文页码',!head&&numbered&&startAt==='1','第二节发现页码域并从 1 开始，封面没有发现页码域。','确认第二节的页脚不再链接前一节，从 1 编号。'),
   item('标题样式',hasTitle('调查',1)&&hasTitle('结论',1),'两处标题都有一级大纲。','确认“调查”和“结论”使用一级标题样式。'),
   item('目录与条目',updated(['调查','结论']),'找到目录域，标题还在正文以外重复出现。','自动目录插在正文前，更新整个目录，保存后再核对。')
  ],'打开打印预览，核实共三页，封面不编号，“调查”和“结论”分别在正文第 1、2 页。目录文字也可能来自其他重复段落。');
 if(q.u===37){
  const sizes=sections.map(s=>child(s,'pgSz'));
  const horizontal=sizes.map(s=>!!s&&(attr(s,'orient')==='landscape'||(+attr(s,'w')>+attr(s,'h')&&+attr(s,'h')>0)));
  const independent=sections.length===3&&sections.every(s=>['','nextPage'].includes(attr(child(s,'type'),'val')));
  const continuous=sections.every((s,i)=>['',String(i+1)].includes(attr(child(s,'pgNumType'),'start')));
  return checked([
   item('分节位置',independent,'正文包含三个分节设置，没有检测到连续分节。','核实第 1、2 页末均为下一页分节符，文档共三节。'),
   item('中间页方向',sizes.length===3&&sizes.every(Boolean)&&horizontal.join(',')==='false,true,false','识别到纵向、横向、纵向三节。','查看中间节的纸张方向，应用范围应为本节。'),
   item('标题大纲',para.filter(p=>p.level===1).length===3,'找到三个一级标题。','分别选中三页的标题并设置标题 1。'),
   item('连续编号',head&&continuous,'首节有页码域，后两节未发现明显编号冲突。','检查第一页页脚和页码起始值，第二、三节选择续前节。')
  ],'在分页预览逐页看纸张方向、标题位置和号码 1、2、3。此处只能检查分节设置，无法确定排版后的页数。');
 }
 const [firstName,lastName,old,fields]=B?['比赛','场次','时间',['选手','时段']]:['展览','检票','入场',['姓名','座位']];
 const names=hasTitle(firstName,1)&&hasTitle(lastName,2);
 const merged=fields.every(k=>new RegExp('\\bMERGEFIELD\\s*["“]?'+k+'(?=[\\s"”\\\\]|$)','i').test(instr));
 return checked([
   item('两级标题',names,'一级和二级标题都能对应题目。','检查标题文字与大纲级别，“'+lastName+'”应为二级标题。'),
   item('更新目录',updated([firstName,lastName])&&!para.some(p=>p.level===0&&p.text.startsWith(old)),'读到目录域和两处标题的重复文字，未发现原题名开头的普通段落。','请用自动目录，更新整个目录后再核对旧标题是否已经替换。'),
   item('两个合并域',merged,'主文档中找到“'+fields.join('”和“')+'”两个合并域。','核对主文档中的两个合并域。已完成合并的结果文档通常只保留普通文字。')
 ],'请选带目录与合并域的主文档。若分别制作，请逐份核对。本站不连接名单，不读取外部数据，合并后另开结果文档，对照两条记录，无需发送。');
}
async function soloSheetCheck(reader,q){
 const file='xl/workbook.xml',book=await reader.xml(file,true),refs=await reader.rel(file);
 const rows=nodes(await reader.xml(linkByType(refs,'sharedStrings')||'xl/sharedStrings.xml'),'si').map(texts);
 const B=!!q.side,candidates=[];
 for(const tab of nodes(book,'sheet').slice(0,12)){
  const path=partFrom(refs,tab,'worksheet');if(!path)continue;
  const xml=await reader.xml(path,true),cells=new Map();
  for(const c of nodes(first(xml,'sheetData'),'c')){
   const pos=attr(c,'r').toUpperCase(),type=attr(c,'t');
   if(!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(pos))continue;
   const raw=child(c,'v')?.textContent||'',f=child(c,'f');
   const value=type==='inlineStr'?texts(child(c,'is')):type==='s'&&raw!==''?rows[+raw]||'':raw;
   cells.set(pos,{value,type,shared:attr(f,'t')==='shared'?attr(f,'si'):'',formula:!!f,expr:squish(f?.textContent).toUpperCase().replace(/^=/,'')});
  }
  const at=key=>cells.get(key)||{},get=key=>at(key).value??'';
  const equal=(k,n)=>get(k)!==''&&+get(k)===n;
  let result;
  if(q.seventh)result=await thirdSheet(reader,q,path,xml,tab,cells,at,get);
  else if(q.u===38){
   const cols=B?['C','D']:['B','C'],base=B?'B':'A',op=B?'-':'*';
   const src=B?[10,20,35]:[2,4,6],top=B?[2,4]:[3,7];
   const baseOK=src.every((n,i)=>equal(base+(i+2),n))&&cols.every((s,j)=>equal(s+'1',top[j]));
   const absent=[],wrong=[],unexpected=[];let present=0;
   for(let i=2;i<=4;i++)for(const [j,s]of cols.entries()){
    const key=s+i,c=at(key),x='$'+base+i,y=s+'$1';
    if(!c.formula)absent.push(key);
    else if(![x+op+y,...(!B?[y+op+x,'PRODUCT('+x+','+y+')','PRODUCT('+y+','+x+')']:[])].includes(c.expr?.replace(/^\((.*)\)$/,'$1')))wrong.push(key);
    const value=B?src[i-2]-top[j]:src[i-2]*top[j];
    if(c.value!==undefined&&c.value!==''){present++;if(!equal(key,value))unexpected.push(key)}
   }
   result=checked([
    item('改值后的源数据',baseOK,'改值后的左列和顶行都与题目相符。','先完成题目中的最后一次改值，核实左侧数列和顶行数值。'),
    item('六个公式',!absent.length,'目标区域共六格，都保留了公式。',absent.join('、')+' 未找到公式，确认没有把公式粘贴成固定数值。'),
    item('混合引用',!absent.length&&!wrong.length,'检测到横向锁定源列、纵向锁定首行的常见写法。',wrong.length?'核对 '+wrong.join('、')+' 的行列锁定。共享公式和其他等价写法请手工对照。':'请补齐六个公式，再复查引用。'),
    item('保存的结果',present===6&&!unexpected.length,'六格计算结果与改值后预期相符，仍需实际改值检查联动。',unexpected.length?'保存的结果在 '+unexpected.join('、')+' 不符，重新计算后再保存。':'没有读齐六格的已存计算结果，请在软件里重算并查看。')
   ],'只检查文件中已保存的公式和数值，不执行公式。请在副本中还原初值，再改一次，确认相邻行列不会错误联动。');
  }else if(q.u===43){
   const source=B?[['010','东',4],['011','西',9],['012','西',6]]:[['001','甲',8],['002','乙',5],['003','甲',10]];
   const ids=[2,3,4].map(n=>get('A'+n));
   const leading=source.every(([id])=>ids.includes(id))&&[2,3,4].every(n=>['s','inlineStr','str'].includes(at('A'+n).type));
   const matches=source.every(([id,name,c])=>{const j=ids.indexOf(id)+2;return j>=2&&get('B'+j)===name&&equal('C'+j,c)});
   const results=B?{东:4,西:15}:{甲:18,乙:5};
   const groupRows=[...cells.keys()].filter(key=>!/^[ABC][1-4]$/.test(key));
   const evidence=Object.entries(results).filter(([name,value])=>groupRows.some(pos=>{
    if(get(pos)!==name)return false;
    const col=pos[0],n=+pos.slice(1);
    return n>0&&col<'Z'&&equal(String.fromCharCode(col.charCodeAt(0)+1)+n,value);
   })).length;
   result=checked([
    item('文本编号',leading,'三个编号按文本保存，前导零都还在。','核对 A2:A4 的实际内容。重新导入时先将编号列指定为文本，仅改显示格式可能仍是数字。'),
    item('改值后的明细',matches,'编号、分组和最终数值都能逐行对应。','核对改值后的三行明细，排序时应选整个数据区域。'),
    item('分组汇总',evidence===2,'在明细以外看到两组名称及右侧相符的合计。还需要确认计算过程。','请复查汇总表中的组名与右侧结果。跨表、非相邻列或没有缓存的公式需自行核对。')
   ],'检查源表位于 A1:C4 的副本。若使用透视表，修改后要刷新。分别打开改值前后文件，只应有一个小组的合计变化。');
  }else{
   const wanted=B?[20,18,19]:[12,8,6,9];
   const numeric=new Set([...cells.values()].filter(c=>c.value!==''&&['n',''].includes(c.type)).map(c=>Number(c.value)));
   const dataOK=wanted.every(v=>numeric.has(v));
   const expected=B?1:2;let graph=false,series=false,links=false;
   const tabRefs=await reader.rel(path);
   for(const d of nodes(xml,'drawing').slice(0,5)){
    const dFile=partFrom(tabRefs,d,'drawing');if(!dFile)continue;
    const drawing=await reader.xml(dFile,true),map=await reader.rel(dFile);
    for(const node of nodes(drawing,'chart').slice(0,8)){
     const target=partFrom(map,node,'chart');if(!target)continue;
     const chart=await reader.xml(target,true);
     for(const g of nodes(chart,B?'lineChart':'barChart')){
       if(!B&&(attr(first(g,'barDir'),'val')!=='col'||attr(first(g,'grouping'),'val')!=='clustered'))continue;
       graph=true;
       const seq=children(g,'ser');if(seq.length!==expected)continue;
       series=true;
       const area=(field,count)=>{
        const ref=first(field,'f')?.textContent?.replace(/\$/g,'')||'';
        const match=ref.match(/!([A-Z]{1,3})([0-9]+):([A-Z]{1,3})([0-9]+)$/i);
        if(!match||match[1]!==match[3]||+match[4]-Number(match[2])+1!==count)return [];
        const sheet=ref.slice(0,ref.lastIndexOf('!')).replace(/^'|'$/g,'').replace(/''/g,"'");
        if(sheet!==attr(tab,'name'))return [];
        return Array.from({length:count},(_,i)=>get(match[1].toUpperCase()+(Number(match[2])+i)));
       };
       const vals=seq.map(s=>area(child(s,'val'),B?3:2).join(','));
       const cats=seq.map(s=>area(child(s,'cat'),B?3:2));
       const names=B?['20,18,19']:['12,6','8,9'];
       if(names.every(n=>vals.includes(n))&&cats.every(c=>c.length===(B?3:2)&&c.every(n=>n!=='')))links=true;
     }
    }
   }
   result=checked([
    item('改值后的数据',dataOK,'源表包含题目改值后应有的各项数字。','检查是否已经修改目标数据并保留其他项目。'),
    item('图表类型',graph,'找到'+(B?'折线图。':'簇状柱形图。'),'请添加'+(B?'普通折线图。':'纵向的簇状柱形图。')+'截图或单纯选中数据不会形成可编辑图表。'),
    item('数据系列',series,'图表中读取到 '+expected+' 个系列。','核对系列数，月份或周次应作为横轴类别。'),
    item('图表引用',links,'同表的系列纵向引用对应改值后的数据，且类别区域非空。','请检查图表的类别与值引用，横向区域、名称和跨表引用需要手工查看。')
   ],'回到图表，核对横轴顺序、系列名称与单位。改一个源值，确认只有对应的点或柱变化。');
  }
  candidates.push(result);
 }
 if(!candidates.length)reject();
 const result=candidates.sort((a,b)=>b.found-a.found)[0];
 if(candidates.length>1)result.manual='只汇报前 12 张表中线索最多的一张，不跨表拼接。'+result.manual;
 return result;
}

async function soloSlidesCheck(reader,q){
 const B=!!q.side,n=q.u===40?(B?7:5):(B?3:4);
 const root='ppt/presentation.xml',info=await reader.xml(root,true),links=await reader.rel(root);
 const size=first(info,'sldSz'),width=+attr(size,'cx'),height=+attr(size,'cy');
 const list=nodes(first(info,'sldIdLst'),'sldId'),pages=list.slice(0,n).map(s=>partFrom(links,s,'slide'));
 if(!pages.length||pages.some(v=>!v))reject();
 const entries=[];
 const signature=q.u===40?'节水周':B?'志愿日':'晨读';
 const corner=q.u===44&&!B?'左下':'右上';
 function anchor(doc){
  if(!(width>0&&height>0))return false;
  return nodes(doc,'sp').some(s=>{
    if(!squish(texts(s)).includes(signature))return false;
    const pos=first(s,'xfrm'),off=first(pos,'off'),ext=first(pos,'ext');if(!off||!ext)return false;
    const x=(+attr(off,'x')+(+attr(ext,'cx'))/2)/width,y=(+attr(off,'y')+(+attr(ext,'cy'))/2)/height;
    return x>=0&&x<=1&&y>=0&&y<=1&&(corner==='左下'?x<.4&&y>.6:x>.6&&y<.4);
  });
 }
 for(const path of pages){
   const doc=await reader.xml(path,true),refs=await reader.rel(path);
   const actions=nodes(first(doc,'timing'),'cTn').map(el=>attr(el,'nodeType'));
   const clicks=actions.filter(t=>t==='clickEffect').length;
   const others=actions.some(t=>['afterEffect','withEffect'].includes(t));
   const transition=first(doc,'transition');
   const jump=nodes(doc,'hlinkClick').some(el=>partFrom(refs,el,'slide')===pages[0]||/^ppaction:\/\/hlinkshowjump\?jump=firstslide$/i.test(attr(el,'action')));
   let badge=anchor(doc);
   if(!badge&&!['false','0'].includes(attr(doc.documentElement,'showMasterSp'))){
    const layout=linkByType(refs,'slideLayout');
    if(layout){
      const parent=await reader.xml(layout,true);badge=anchor(parent);
      if(!badge&&!['false','0'].includes(attr(parent.documentElement,'showMasterSp'))){
       const name=linkByType(await reader.rel(layout),'slideMaster');
       if(name)badge=anchor(await reader.xml(name,true));
      }
    }
   }
   entries.push({clicks,others,badge,jump,transition:!!transition?.children.length,fade:!!first(transition,'fade')});
 }
 const checks=[item('放映页数',list.length===n&&new Set(pages).size===n,'放映顺序列出 '+n+' 张幻灯片。','系统读到 '+list.length+' 张，请核对是否为 '+n+' 张。')];
 if(q.u===40&&B){
  checks.push(item('第三页淡化',entries[2]?.fade&&entries.every((v,i)=>i===2||!v.transition),'只在第 3 张检测到淡化切换。','请确认选择的是第 3 张的淡化切换，其他页面设为无切换。'));
  checks.push(item('第四页跳转',entries[3]?.jump,'第 4 张有指向第一页的内部跳转。','请给第 4 张的文字加回到首页的内部超链接。'));
 }else{
  const target=q.u===44&&B?2:1,clicks=q.u===44&&!B?1:2;
  const matches=entries.filter(v=>v.badge).length;
  checks.push(item('角落标记',matches===n,'各页、版式或母版中都能找到'+corner+'区域的“'+signature+'”。','读到 '+matches+' 张有相应文字线索。核对'+corner+'角、母版及版式，图片中的文字或组合对象需目视确认。'));
  checks.push(item('单击触发',entries[target]?.clicks===clicks&&!entries[target].others,'第 '+(target+1)+' 张有 '+clicks+' 个常见的单击动画标记。','打开第 '+(target+1)+' 张的动画窗格，按题目检查触发方式和出现顺序。'));
  if(q.u===44)checks.push(item('相邻页动画',entries.length===n&&entries.every((v,i)=>i===target||!(v.clicks||v.others)),'其他页面未发现常见动画标记。','核对目标页之外有没有误加的动画。'));
 }
 return checked(checks,q.u===40?'试放核对触发对象、顺序和跳转。打开打印预览，选择题干指定的讲义布局，自己确认纸张数，无须打印。':'请实际从头放映，检查单击效果和标记是否可见。另行打开导出的 PDF 核实每页内容和页数。');
}

// Third practicals use their own criteria, with no access to external data or VBA.
async function thirdWord(q,c){
 const {sections,para,head,numbered,toc,instr,startAt,pageField}=c;
 const plain=para.map(p=>p.text).join('');
 const level=(title,l)=>para.some(p=>p.level===l&&p.text.endsWith(title));
 if(q.u===37){
  const page2=child(sections[1],'pgNumType'),page3=child(sections[2],'pgNumType');
  const body=await pageField(sections[2]);
  const valid=sections.length===3&&sections.slice(0,2).every(s=>['','nextPage'].includes(attr(child(s,'type'),'val')));
  const chapter=['第一章','第二章','第三章'];
  return checked([
   item('封面、目录、正文',valid&&!head,'找到三节，封面首页没有活动页码域。','分别在封面与目录结尾插入下一页分节符，核对封面没有页码。'),
   item('目录的页码',numbered&&startAt==='1'&&attr(page2,'fmt')==='lowerRoman','目录节使用小写罗马数字，起始值为 i。','在第二节断开页脚链接，再设置 i、ii、iii 和起始值 1。'),
   item('正文的页码',body&&attr(page3,'start')==='1'&&['','decimal'].includes(attr(page3,'fmt')),'第三节有页码域，从 1 开始。','给正文一节选择阿拉伯数字 1、2、3，重新编号。'),
   item('三章标题与目录',toc&&chapter.every(x=>para.some(p=>p.level===1&&p.text.startsWith(x))&&para.filter(p=>p.text.includes(x)).length>=2),'三章都用一级标题，自动目录另有相应文字。','用第一章、第二章、第三章作为标题开头，套用标题 1，再更新整个目录。')
  ],'实际打开打印预览。核对初始 6 页和加页后的 7 页，观察目录中的章页码如何变化。这里不能验证实际分页。')
 }
 const merged=/林一同学[，,]你的座位号是007/.test(plain)||/吴三同学[，,]你的座位号是015/.test(plain);
 if(merged)return checked([
   item('第一条合并结果',/林一同学[，,]你的座位号是007/.test(plain),'第一条保留前导零。','核对林一的通知和三位座号。'),
   item('第二条合并结果',/吴三同学[，,]你的座位号是015/.test(plain),'第二条记录和座位号一致。','检查吴三的姓名和三位座号。'),
   item('未报名者排除',!plain.includes('周二')&&!plain.includes('012'),'未发现未报名者或其座号。','检查合并名单是否筛选为已报名。')
  ],'这里仅检查合并后的文字。请检查结果是否一人一页，并在主文档中核实两个合并域。手册副本可再单独选择一次。');
 const chapters=['报名','比赛'],sub=['时间','集合地点','规则'];
 return checked([
   item('两级标题',chapters.every(n=>level(n,1))&&sub.every(n=>level(n,2)),'标题名称及两级大纲符合要求。','按题目指定的标题样式设置层级，记得把地点改为集合地点。'),
   item('目录已更新',toc&&/\\o\s*["“]1\s*-\s*2["”]/i.test(instr)&&[...chapters,...sub].every(n=>para.filter(p=>p.text.includes(n)).length>=2),'目录域使用前两级，已读到更新后的五条标题文字。','在手册中设置两级自动目录，更新整个目录后保存。'),
   item('重要提醒为正文',para.filter(p=>p.text.includes('重要提醒')).length===1&&para.some(p=>p.level===0&&p.text==='重要提醒'),'提醒只在正文找到一次。','只加粗放大提醒，保持正文样式，更新整个目录后再看。')
 ],'选择手册或合并结果即可分别检查。请人工核对目录条数与跳转，另开合并结果确认两页通知。本站不会连接名单。');
}
async function thirdSheet(reader,q,path,xml,tab,cells,at,get){
 const numeric=(k,n)=>['','n'].includes(at(k).type)&&get(k).trim()!==''&&Number(get(k))===n;
 if(q.u===38){
  const data=[10,20,30].every((v,i)=>numeric('A'+(i+3),v)&&numeric('B'+(i+3),5+i)&&numeric('CDE'[i]+1,i+1));
  const keys=[3,4,5].flatMap(row=>Array.from('CDE',c=>c+row)),expected=[15,35,65,26,66,126,37,97,187];
  const canon=pos=>'$A'+pos[1]+'*'+pos[0]+'$1+'+String.fromCharCode(pos.charCodeAt(0)-1)+pos[1];
  const shared=new Map();
  for(const c of nodes(first(xml,'sheetData'),'c')){
   const k=attr(c,'r').toUpperCase(),f=child(c,'f'),i=attr(f,'si');
   if(!keys.includes(k)||!i||attr(f,'t')!=='shared'||!at(k).expr)continue;
   const m=attr(f,'ref').match(/^([C-E])([3-5]):([C-E])([3-5])$/);
   if(m&&at(k).expr===canon(k))shared.set(i,m);
  }
  const refs=keys.filter(k=>{
   if(at(k).expr)return at(k).expr===canon(k);
   const m=shared.get(at(k).shared);
   return m&&k[0]>=m[1]&&k[0]<=m[3]&&k[1]>=m[2]&&k[1]<=m[4];
  });
  return checked([
   item('原始数据',data,'左侧两列和顶端的数值对应。','按题面填写 A3:B5 与 C1:E1，检查是否为数字。'),
   item('九格公式',keys.every(k=>at(k).formula),'九格均有公式标记。','用复制或填充保留公式，不能只粘贴结果。'),
   item('行列锁定',refs.length===9,'九格公式含对应的混合引用和左邻引用。','核对 '+keys.filter(k=>!refs.includes(k)).join('、')+' 中的列锁、行锁和左邻引用。'),
   item('保存结果',keys.every((k,i)=>numeric(k,expected[i])),'九格结果与逐列复算一致。','重算后保存。每格最后一项都取左边一格。')
  ],'只核对保存的公式、共享标记及数值。再修改一个源数值，观察向右联动的范围，最后恢复。');
 }
 if(q.u===43){
  const source=[['001','东区',8],['002','西区',5],['010','东区',7],['1','西区',4],['003','东区',6]];
  const atRow=source.map(([id])=>Array.from({length:29},(_,i)=>i+2).find(v=>get('A'+v)===id));
  const ids=atRow.every(v=>v&&['s','inlineStr','str'].includes(at('A'+v).type));
  const ordered=atRow.filter(Boolean).sort((a,b)=>a-b).map(n=>get('B'+n));
  const transitions=ordered.filter((s,i)=>i>0&&s!==ordered[i-1]).length;
  const subs=[...cells].filter(([k,v])=>/^C\d+$/.test(k)&&/^SUBTOTAL\((109|9),/.test(v.expr||''));
  return checked([
   item('编号列',ids,'保留了五个独立文本编号。','按文本导入编号。001 和 1 必须保持不同。'),
   item('原始明细',source.every(([,dept,count],i)=>get('B'+atRow[i])===dept&&numeric('C'+atRow[i],count)),'五行部门与数量能按编号对应。','对照原始 CSV，检查排序时是否遗漏列。'),
   item('先排序再分组',ids&&transitions===1,'同一部门的明细连续。','按部门排序，让相同值先排到一起。'),
   item('分类汇总',[21,9,30].every(v=>subs.some(([k])=>numeric(k,v))),'读到两组小计及总计的分类汇总公式与数值。','用分类汇总对数量求和，展开所有级别，重新计算并保存。')
  ],'按常见的 A 到 C 列和 SUBTOTAL 公式检查。核对分组、小计和总计，等价的其他布局请人工检查。');
 }
 const shape=[12,18,9,21].every((n,i)=>get('A'+(i+2))===(i+1)+'月'&&numeric('B'+(i+2),n));
 let bar=false,pairs=false,title=false;
 const links=await reader.rel(path);
 for(const drawing of nodes(xml,'drawing').slice(0,4)){
  const part=partFrom(links,drawing,'drawing');if(!part)continue;
  const doc=await reader.xml(part,true),relations=await reader.rel(part);
  for(const ch of nodes(doc,'chart').slice(0,5)){
   const dest=partFrom(relations,ch,'chart');if(!dest)continue;
   const fig=await reader.xml(dest,true);
   const name=squish(texts(first(fig,'title')));
   const region=(s,k,addr)=>{
    const ref=(first(child(s,k),'f')?.textContent||'').replace(/\$/g,''),i=ref.lastIndexOf('!');
    return i>0&&ref.slice(i+1).toUpperCase()===addr&&ref.slice(0,i).replace(/^'|'$/g,'').replace(/''/g,"'")===attr(tab,'name');
   };
   for(const g of nodes(fig,'barChart')){
    if(attr(first(g,'barDir'),'val')!=='col')continue;
    bar=true;
    const series=children(g,'ser');
    if(series.length===1&&region(series[0],'cat','A2:A5')&&region(series[0],'val','B2:B5')){
      pairs=true;title ||= name==='1到4月借书量';
    }
   }
  }
 }
 return checked([
  item('改正后的四个月份',shape,'四行是题面月份，数量均为数字。','核对月份和数量，特别是 3 月的文本数字。'),
  item('合计',at('B6').expr==='SUM(B2:B5)'&&numeric('B6',60),'总数公式范围及保存值正确。','核对 B6 引用范围，重算后保存。'),
  item('柱形图范围',bar&&pairs,'图表覆盖四个月，排除了合计。','以 A2:A5 为横轴，B2:B5 为系列，选择柱形图。'),
  item('标题与数据',title,'图表标题和四个月份相符。','检查图表标题与范围是否相符。')
 ],'软件中确认四根柱子的实际高度，再核对改正前后的合计与四月占比。');
}
async function thirdSlides(reader,q){
 const root='ppt/presentation.xml',doc=await reader.xml(root,true),links=await reader.rel(root),ids=nodes(first(doc,'sldIdLst'),'sldId');
 const pages=[];
 for(const id of ids.slice(0,8)){
  const name=partFrom(links,id,'slide');if(!name)reject();
  const xml=await reader.xml(name,true),refs=await reader.rel(name);
  const hidden=['false','0','off'].includes(attr(xml.documentElement,'show'));
  pages.push({xml,refs,name,hidden});
 }
 if(q.u===44){
  const shown=pages.flatMap((p,i)=>p.hidden?[]:[i+1]);
  const hasNumbers=pages.every(({xml},i)=>new RegExp('(^|[^0-9])'+(i+1)+'([^0-9]|$)').test(texts(xml)));
  return checked([
   item('演示页数',ids.length===8,'文件含八页。','核对第 5 页仍保留在文件中。'),
   item('编号',pages.length===8&&hasNumbers,'逐页找到相应数字。','在每页写出该页的阿拉伯数字编号。'),
   item('隐藏页',shown.join(',')==='1,2,3,4,6,7,8'&&ids.length===8,'按隐藏设置依次放映七张。','只隐藏第五页，保留其他幻灯片。')
  ],'请试放并计算时长，再在临时副本中核实视频能否播放。本站不会读取外部媒体或访问链接。PDF 的隐藏页设置需单独检查。');
 }
 const body=pages[2]?.xml,sequence=nodes(first(body,'timing'),'cTn').map(x=>attr(x,'nodeType')).filter(s=>['clickEffect','afterEffect','withEffect'].includes(s));
 const names=[];
 for(const p of pages){
  let link=linkByType(p.refs,'slideLayout'),visible=!['false','0','off'].includes(attr(p.xml.documentElement,'showMasterSp')),found=false;
  for(const layer of ['slideMaster',null]){
   if(!link||!visible)break;
   const xml=await reader.xml(link,true),refs=await reader.rel(link);
   if(squish(texts(xml)).includes('青禾社'))found=true;
   visible=!['false','0','off'].includes(attr(xml.documentElement,'showMasterSp'));
   link=layer&&linkByType(refs,layer);
  }
  names.push(found);
 }
 return checked([
   item('演示页数',[6,7].includes(ids.length),'保留了原六张或加页后的七张。','请先完成原六张并检查版式。'),
   item('共用标识',names.length>=6&&!names[0]&&names.slice(1).every(Boolean),'识别到从第二张起使用的母版或版式文字。','检查母版中的青禾社和标题幻灯片隐藏背景图形设置。'),
   item('第三页触发顺序',sequence.join(',')==='clickEffect,clickEffect,withEffect,clickEffect,afterEffect','触发标记包含三次单击、一次同时、一次之后。','在动画窗格查看五项顺序，图片跟随第二项，结束语在第三项之后。')
  ],'软件可能使用其他动画组织方式。实际放映核实每次单击对应的对象，另在讲义预览选择 2–6，每页 4 张，不要真的打印。');
}


async function inspect(q,file){
 const ext=extension(q);
 if(!ext||!file?.name?.toLowerCase().endsWith('.'+ext))fail('请选本题的 .'+ext+' 可编辑副本。旧格式请先另存为对应的新版格式。');
 try{
  const reader=await openParts(file);
  if(q.recall&&ext==='xlsx')return await soloSheetCheck(reader,q);
  if(q.seventh&&ext==='pptx')return await thirdSlides(reader,q);
  if(q.recall&&ext==='pptx')return await soloSlidesCheck(reader,q);
  return await ({docx:documentCheck,xlsx:sheetCheck,pptx:slidesCheck})[ext](reader,q);
 }catch(e){
  if(/^(这个文件|仅支持|这份练习|当前浏览器)/.test(e?.message))throw e;
  reject();
 }
}
window.OfficeCheck=Object.freeze({extension,inspect});
})();
