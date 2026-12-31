/* The numeric lesson IDs and the point numbers within a lesson are persistent
   addresses. Append new points rather than reordering existing rows. */
(function(root){
 'use strict';
 const base='#/review/';
 const guides=new Map(),lessons=new Map(),byKey=new Map();
 const unitMap=new Map(root.COURSE.units.map(u=>[u.id,u]));
 const norm=t=>t.normalize('NFKC').toLowerCase().replace(/[−–]/g,'-').replace(/[\s·]/g,'');
 const terms=s=>s.trim().split(/\s+/).map(norm).filter(Boolean);
 const names={
  math:'高数 微积分',english:'英语 English',c_language:'C语言 C11',
  database:'数据库 SQL Server',network:'计算机网络 计网',web_design:'网页设计 HTML CSS'
 };
 for(const meta of root.COURSE.subjects){
  const subject=meta.id,source=root.QikeRecallData[subject];
  if(!source)continue;
  const home=base+subject;
  const guide={...source,subject,name:meta.name,home,items:[],lessons:[]};
  guides.set(subject,guide);
  for(const [group,ids] of source.groups){
   for(const id of ids){
    const u=unitMap.get(id),unit=source.units[id],url=home+'/'+id;
    const points=unit.points.map(([title,ask,answer,kind,...refs],index)=>{
     const no=index+1,key='drafts/'+id+'/recall-'+no;
     const label=[u.title,group,u.label,meta.name,names[subject],source.tags[kind]].join(' ');
     const target={title,ask,answer,kind,refs,no,id,subject,key,drill:unit.drills[index],unit:u.title,href:url+'/point/'+no,
      search:[title,ask,answer,label].map(norm)};
     byKey.set(key,target);
     return target;
    });
    const node={id,u,guide,group,points,url,outline:unit.outline,method:unit.method};
    guide.items.push(...points);
    guide.lessons.push(node);
    lessons.set(id,node);
   }
  }
 }
 function find(guide,query){
  const words=terms(query);
  if(!words.length)return [];
  const rank=t=>words.reduce((score,w)=>score+(t.search[0]===w?9:t.search[0].includes(w)?5:t.search[1].includes(w)?2:0),0);
  return guide.items.filter(t=>words.every(w=>t.search.some(x=>x.includes(w)))).sort((a,b)=>rank(b)-rank(a));
 }
 function search(hit){
  const found=[];
  for(const g of guides.values()){
   if(hit([g.name,names[g.subject],'考点目录 章节 复习'].join(' ')))found.push([g.home,g.name+' · 考点目录',g.lessons.length+' 课 · '+g.items.length+' 个考点']);
   const matched=g.items.filter(t=>hit([t.title,t.ask,t.unit,names[t.subject]].join(' ')));
   for(const t of matched.slice(0,2))found.push([t.href,t.title,g.name+' · '+t.unit+' · 考点自查']);
  }
  return found.slice(0,10);
 }
 function route(hash){
  const [,,s,id,part,n,extra]=hash.split('/');
  const guide=guides.get(s);
  if(!guide)return {};
  const lesson=/^[1-9]\d*$/.test(id)?lessons.get(+id):null;
  if(lesson?.guide===guide){
   if(!part||part==='point'){
    const point=part==='point'&&extra==null&&/^[1-9]\d*$/.test(n)?lesson.points[n-1]:null;
    return {guide,lesson,point,tab:''};
   }
   return {guide,lesson,tab:['notes','todo'].includes(part)?part:''};
  }
  if(id==='practice'&&/^[0-3]$/.test(part)&&n==null)return {guide,tab:id,kind:+part};
  return {guide,tab:['practice','media','todo'].includes(id)?id:''};
 }
 // One set samples different chapters before it repeats a chapter.
 function sample(items,size=5,random=Math.random){
  const pool=[...items],result=[],seen=new Set();
  while(pool.length&&result.length<size){
   const fresh=pool.filter(p=>!seen.has(p.id));
   if(!fresh.length)seen.clear();
   const group=fresh.length?fresh:pool;
   const draw=group[Math.floor(random()*group.length)];
   result.push(draw);seen.add(draw.id);pool.splice(pool.indexOf(draw),1);
  }
  return result;
 }
 function examPoint(id,step){
  if(!/^[1-9]\d*$/.test(id)||!/^from-[1-9]\d*$/.test(step))return null;
  const t=lessons.get(+id)?.points[+step.slice(5)-1];
  return t?.drill?t:null;
 }
 function valid(key,v){return byKey.has(key)&&(v==='retry'||v==='cleared')}
 root.QikeRecall=Object.freeze({guides,lessons,byKey,find,search,route,sample,valid,examPoint});
})(globalThis);
