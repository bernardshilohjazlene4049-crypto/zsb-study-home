/* Topic-specific models run without the DOM. Only supported control values enter calculations. */
(function(root){
 'use strict';
 const items=new Map();
 const order=[10,11,12,13,14,15,16,17,18,19,20,21,23,24,25,26,27,28,29,30,31,36,37,41,33,34,35,38,39,40,43,42,44,46,47,48,49,50,51,52,53,54,55,58,59,60,61,62,63,64,65,66,67,70,71,72,73,74,75,76,77,80,81,82,83,84,85,86];
 function add(id,slug,title,lead,aliases,scene,task,rule,knobs,run,quiz){
  if(items.has(id)||!order.includes(id))throw Error('重复或未知课号 '+id);
  const defaults=knobs.map(k=>k.start);
  const simulate=params=>run(...params);
  function question(n){
   const k=n<0?0:1+n%5;
   const [stem,a,why,b,whyB,c,whyC]=quiz(k);
   const options=[a,b,c].map((x,i)=>({text:String(x),right:i===0,feedback:[why,whyB,whyC][i]}));
   // Stable rotation is part of the v1 answer format, including restored attempts.
   const offset=(id+3+n)%3;
   return {stem,options:options.slice(offset).concat(options.slice(0,offset))};
  }
  items.set(id,{id,slug,title,lead,aliases,minutes:knobs.length>2?5:4,scene,task,rule,defaults,knobs,simulate,question});
 }
 const pick=(name,labels,start=0)=>({name,labels,values:labels.map((_,i)=>i),slider:false,start});
 const range=(name,values,start=values[0],unit='')=>({name,labels:values.map(v=>v+unit),values,slider:true,start});
 const fmt=n=>String(+Number(n).toFixed(5)).replace(/^-/, '−');
 const result=(headline,summary,trace,...views)=>({headline:String(headline),summary,trace:trace.map(([a,b])=>[a,String(b)]),visual:{kind:'views',parts:views.filter(Boolean)}});
 const grid=(headers,rows,active=-1,column=-1)=>({kind:'grid',headers,rows,active,column});
 const flow=(parts,active,label='')=>({kind:'flow',parts,active,label});
 const code=(lines,active=-1)=>({kind:'code',lines,active});
 const words=(segments,roles,focus=-1)=>({kind:'words',segments,roles,focus});
 const bars=(pairs,total)=>({kind:'bars',pairs,total});
 const cells=(list,active,legend='')=>({kind:'cells',list,active,legend});
 const picture=(type,data)=>({kind:'picture',type,...data});
 const challenge=(stem,answer,why,wrong,miss,other,trap)=>[stem,answer,why,wrong,miss,other,trap];
 // A distinct stem, response and two specific misconceptions for each scenario.
 function cases(rows){
  return k=>{
   const [stem,a,b,c,why,errB,errC]=rows[k];
   return challenge(stem,a,why,b,errB||'再看「'+b+'」的适用条件。'+why,c,errC||'「'+c+'」不符合本题给出的条件。'+why);
  };
 }
 root.QikeWorkshop=Object.freeze({add,pick,range,fmt,result,grid,flow,code,words,bars,cells,picture,challenge,cases,items,order});
})(globalThis);
