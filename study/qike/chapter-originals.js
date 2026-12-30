/* Per-lesson original-material links. No answers, storage, network calls or changes to exercises. */
(function(root){
 'use strict';
 const LESSONS=new Set([36,37,41,33,34,35,38,39,40,43,42,44]);
 const EXCEL={
  'cb.excel.41':{title:'4.1 基础知识',primary:'excel/4.1'},
  'cb.excel.42':{title:'4.2 基本操作',primary:'excel/1',paper:[1,6,7],ops:[1,2,3,4,5,6,7,8,9,10,11],sim:[1]},
  'cb.excel.43':{title:'4.3 数据美化',primary:'excel/2',paper:[2,3,8,9,10],ops:[12,13,14,15,16,17,18,19],sim:[2,3,4,5,6,7]},
  'cb.excel.44':{title:'4.4 数据计算',primary:'excel/11',paper:[11,17,18,19,20,21,22,24,25,26],ops:[20],sim:[8]},
  'cb.excel.45':{title:'4.5 数据管理',primary:'excel/23',paper:[4,5,12,13,14,23],ops:[21,22,23,'23a','23b',24],sim:[9,10,11,12]},
  'cb.excel.46':{title:'4.6 图表',primary:'excel/15',paper:[15,16],ops:[25,26,27,28,29],sim:[13,14,15,16]},
  'cb.excel.47':{title:'4.7 页面设置与打印',primary:'excel/4.7'}
 };
 const PPT={
  'cb.ppt.51':{title:'5.1 视图',primary:'steps/5.1'},
  'cb.ppt.52':{title:'5.2 基本操作',primary:'steps/5.2'},
  'cb.ppt.53':{title:'5.3 编辑',primary:'steps/5.3',paper:['1.1','1.2','1.3']},
  'cb.ppt.54':{title:'5.4 美化',primary:'steps/5.4',paper:['2.1']},
  'cb.ppt.55':{title:'5.5 交互',primary:'steps/5.5',paper:['1.4','2.2','2.3']},
  'cb.ppt.56':{title:'5.6 放映与打印',primary:'steps/5.6',paper:['2.4']}
 };
 const TOPICS=Object.assign({},EXCEL,PPT);
 const SUPPORT={'cb.ch1.11':[33],'cb.ch1.12':[33,41],'cb.ch1.13':[33,34,36],
  'cb.ch1.14':[33,34,35],'cb.ppt.52':[36]};
 const EXCEL38=['cb.excel.41','cb.excel.42','cb.excel.43','cb.excel.44'];
 const EXCEL39=['cb.excel.45','cb.excel.46','cb.excel.47'];
 const PPT40=['cb.ppt.51','cb.ppt.52','cb.ppt.53','cb.ppt.54','cb.ppt.55','cb.ppt.56'];
 const WORD_FILES=[
  {label:'原课讲义 · 第35页',href:'media/handbook.pdf#page=35'},
  {label:'站内实验记录单 · 第23页',href:'打印试卷/13_68课实验记录单.pdf#page=23'},
  {label:'站内评分参考 · 第23页（作答后看）',href:'打印试卷/14_68课评分参考.pdf#page=23'}
 ];
 const entry=(label,fragment)=>({label,fragment});
 const wordNote='可用站内练习和记录单。独立 Word 手写卷尚未确认。';
 function lessonLinks(id){
  id=Number(id);
  if(LESSONS.has(id)){
   const links=[entry(({37:'Word 纸笔练习与记录单',38:'Excel 原题与模板',39:'Excel 原题与模板',40:'PowerPoint 原卷与步骤',41:'网络简答与阶段卷'})[id]||'查看本课讲义与练习','course/lesson-'+id)];
   if(id===37)links.push(entry('Word 站内练习','word'),...WORD_FILES);
   if(id===41)links.push(entry('网络服务简答题','net'),entry('阶段卷 · 判断与简答题','paper/205'));
   if(id===40)links.push(entry('阶段卷 · 两组操作题','paper/206'));
   return links;
  }
  if(id>=58&&id<=67)return [entry('SQL 题本与讲义','sql/'+id)];
  if(id>=70&&id<=77)return [entry('网络原题与课堂图','net/'+id)];
  if(id>=80&&id<=86)return [entry('原版 HTML 与练习','web/'+id)];
  return [];
 }
 function topicLinks(id,topic){
  id=Number(id);
  const data=TOPICS[topic];
  if(data&&((id===38&&EXCEL38.includes(topic))||(id===39&&EXCEL39.includes(topic))||(id===40&&PPT40.includes(topic)))){
   const links=[entry(data.title+(data.primary.startsWith('steps')?' · 原步骤':data.paper?' · 纸笔题 '+data.primary.split('/')[1]:' · 原笔记'),data.primary)];
   if(topic.startsWith('cb.excel.')){
    for(const number of data.paper||[])if('excel/'+number!==data.primary)links.push(entry('纸笔题 '+number,'excel/'+number));
    for(const number of data.ops||[])links.push(entry('命令表 '+number,'ops/'+number));
    for(const number of data.sim||[])links.push(entry('情境题 '+number,'sim/'+number));
   }else for(const number of data.paper||[])links.push(entry('演示文稿纸笔题 '+number,'ppt/'+number));
   return links;
  }
  // Other lessons reuse the original chapter but do not masquerade as the Excel or PPT exercise.
  if(SUPPORT[topic]?.includes(id)){
   const links=[entry(({37:'Word 纸笔练习与记录单',38:'Excel 原题与模板',39:'Excel 原题与模板',40:'PowerPoint 原卷与步骤',41:'网络简答与阶段卷'})[id]||'查看本课讲义与练习','course/lesson-'+id)];
   if(id===41&&topic==='cb.ch1.12')links.push(entry('网络服务简答题','net'),entry('阶段卷 · 判断与简答题','paper/205'));
   return links;
  }
  return [];
 }
 function material(e){
  if(!e)return null;
  if(e.mode==='paper'&&/^a\d+$/.test(e.id))return entry('原图与手写册','excel/'+e.item.n);
  if(e.mode==='steps'&&/^p\d+$/.test(e.id)&&/^cb\.ppt\.5[1-6]$/.test(e.topic)){
   return entry('原网页步骤与纸笔题','steps/5.'+e.topic.slice(-1)+'/'+e.id);
  }
  if(e.mode==='office'&&['outline','page','cards'].includes(e.task))return entry('Word 练习与记录单','word');
  if(e.mode==='video'&&/^q\d+[ab]?$/.test(e.id))return entry('原表命令与例题','ops/'+e.id.slice(1));
  if(e.mode!=='excel')return null;
  if(/^v\d+[ab]?$/.test(e.id))return entry('讲义原表与纸笔题','ops/'+e.id.slice(1));
  if(/^s\d+$/.test(e.id))return entry('原版情境题','sim/'+e.id.slice(1));
  return null;
 }
 function href(item,place){
  if(item.fragment)return (place==='legacy'?'../study/originals/index.html':'../originals/index.html')+'#'+item.fragment;
  return item.href;
 }
 function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;}
 function link(item,place){const a=node('a','qo-originals__link',item.label);a.href=href(item,place);return a;}
 function render(title,links,place,note){
  if(!links.length)return null;
  const section=node('section','qo-originals');section.setAttribute('aria-label',title);
  section.append(node('h3','qo-originals__title',title));
  const row=node('div','qo-originals__links');row.append(link(links[0],place));section.append(row);
  if(links.length>1){
   const details=node('details','qo-originals__more');
   details.append(node('summary','',`更多题目与材料（${links.length-1}）`));
   const list=node('ul','qo-originals__list');
   for(const item of links.slice(1)){const li=node('li');li.append(link(item,place));list.append(li)}
   details.append(list);section.append(details);
  }
  if(note)section.append(node('p','qo-originals__note',note));
  return section;
 }
 function lesson(id){
  id=Number(id);const links=lessonLinks(id);
  if(!links.length)return null;
  const section=render('按章复习',links,'class',id===37?wordNote:'');
  const paper={37:'word/1',38:'excel/25',39:'excel/23',40:'ppt/1.4'}[id];
  if(paper){
   const button=link(entry('分步学与手写','train/'+paper+'/learn'),'class');
   button.className+=' qo-originals__train';
   section.append(button);
  }
  if(id===38||id===39||id===40){
   const keys=id===38?EXCEL38:id===39?EXCEL39:PPT40;
   const list=node('ul','qo-originals__chapters');
   for(const key of keys){const item=TOPICS[key],li=node('li');li.append(link(entry(item.title,item.primary),'class'));list.append(li)}
   section.append(list);
  }
  return section;
 }
 function topic(id,key){
  const links=topicLinks(id,key);
  if(!links.length)return null;
  const onlyLesson=links.length===1&&links[0].fragment.startsWith('course/');
  const note=(key==='cb.excel.41'||key==='cb.excel.47')?'本节原表无纸笔题，可查原讲义与视频。':'';
  return render('原讲义与纸笔练习',links,'class',onlyLesson?'':note);
 }
 const LEGACY={
  jsj1:{
   'mind-1.1':[33], 'mind-1.2':[33,41], 'mind-1.3':[33,34,36], 'mind-1.4':[33,34,35]
  },
  excel:{n41:'cb.excel.41',n42:'cb.excel.42',n43:'cb.excel.43',n44:'cb.excel.44',n45:'cb.excel.45',n46:'cb.excel.46',n47:'cb.excel.47'},
  ppt:{'chapter-5.1':'cb.ppt.51','chapter-5.2':'cb.ppt.52','chapter-5.3':'cb.ppt.53','chapter-5.4':'cb.ppt.54','chapter-5.5':'cb.ppt.55','chapter-5.6':'cb.ppt.56'}
 };
 function legacyLinks(page,section){
  const value=LEGACY[page]?.[section];
  if(!value)return [];
  if(page==='jsj1'){
   const links=value.map(id=>entry('回第 '+id+' 课查讲义','course/lesson-'+id));
   if(section==='mind-1.2')links.push(entry('网络服务简答题','net'),entry('阶段卷 · 判断与简答题','paper/205'));
   return links;
  }
  const id=page==='excel'?(Number(section.slice(1))<=44?38:39):40;
  const links=topicLinks(id,value);
  if(page==='ppt'&&section==='chapter-5.6')links.push(entry('阶段卷 · 两组操作题','paper/206'));
  return links;
 }
 function mountLegacy(page){
  const sections=LEGACY[page];if(!sections)return;
  for(const id of Object.keys(sections)){
   const target=document.getElementById(id);
   if(!target||target.querySelector('.qo-originals'))continue;
   const links=legacyLinks(page,id);if(!links.length)continue;
   const note=page==='excel'&&(id==='n41'||id==='n47')?'本节原表无纸笔题，可查原讲义与视频。':'';
   const section=render('原讲义与纸笔练习',links,'legacy',note);
   const heading=target.querySelector('.mind-head, .chapter-top, h2');
   if(heading)heading.after(section);else target.prepend(section);
  }
 }
 root.QikeOriginals=Object.freeze({lesson,topic,material,mountLegacy,lessonLinks,topicLinks,legacyLinks,href});
})(globalThis);
