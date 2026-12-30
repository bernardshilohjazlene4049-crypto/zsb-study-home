'use strict';
const D=window.StudyOriginals,$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const {host,cb,exam,files:F,topics:T,photos:P,course:C,pages:printPages}=D,book=host+'jsj/',L=host+'study/qike/',QB='print/questions.pdf',AK='print/answers.pdf';
const e=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nn=i=>String(i).padStart(2,'0'),str=a=>a.filter(Boolean).join(''),fill=(a,f)=>a.map(f).join(''),cur=x=>x?' aria-current="page"':'';
function out(u,t,cls='btn'){
 if(!u)return '';
 const external=/^https:/.test(u),other=external||/\.pdf(?:#|$)/i.test(u),download=u.endsWith('.csv');
 return '<a class="'+cls+'" href="'+e(u)+'"'+(download?' download':other?' target="_blank" rel="noopener noreferrer"':'')+'>'+e(t)+(external?' ↗':'')+'</a>'
}
function go(u,t,cls='btn',on=false){return '<a class="'+cls+'" href="#'+e(u)+'"'+cur(on)+'>'+e(t)+'</a>'}
const pdf=(f,pg,t,cl)=>out(f+'#page='+pg,t,cl),act=(...xs)=>'<div class="actions2">'+str(xs)+'</div>',pill=(xs)=>'<div class="pills">'+xs+'</div>';
const title=(eyeline,heading,help,links='')=>'<div class="lead"><div><span class="eyebrow">'+e(eyeline)+'</span><h1>'+e(heading)+'</h1>'+(help?'<p>'+e(help)+'</p>':'')+'</div>'+links+'</div>';
const note=s=>'<p class="note">'+e(s)+'</p>',tag=t=>'<span class="tag">'+e(t)+'</span>',call=s=>'<div class="callout">'+e(s)+'</div>';
const tab=(data)=>'<nav class="subtabs" aria-label="材料类型">'+fill(data,([u,s,n,b])=>'<a href="#'+u+'"'+cur(b)+'>'+s+(n?'<span>'+n+'</span>':'')+'</a>')+'</nav>';
const zoom=(file,label,t,cls='btn')=>'<button class="'+cls+'" data-image="'+e(file)+'" data-label="'+e(label)+'">'+e(t)+'</button>';
const image=(file,label)=>'<button class="preview" data-image="'+e(file)+'" data-label="'+e(label)+'" aria-label="放大'+e(label)+'"><img alt="'+e(label)+'" src="'+e(file)+'"></button>';
const photo=(p,label,cap='',cls='')=>'<figure class="panel photoPanel '+cls+'"><div class="pair"><strong>'+e(label)+'</strong><span>点图放大</span></div>'+image(p,label)+(cap?'<figcaption class="cap">'+e(cap)+'</figcaption>':'')+'</figure>';
const reveal=(legend,html)=>'<details class="answer"><summary>'+e(legend)+'</summary><div class="key">'+html+'</div></details>';
const fold=(num,heading,body,open=false,key='')=>'<details class="fold" '+(open?'open ':'')+(key?'data-key="'+e(key)+'"':'')+'><summary><span class="code">'+e(num)+'</span><span>'+e(heading)+'</span></summary><div class="body">'+body+'</div></details>';
const item=(l,r)=>'<div class="entry"><div>'+l+'</div><div class="actions2">'+r+'</div></div>';
const excelAt=id=>'excel.html#'+id;
const offlineWeb='html.html',localBook='../qike/打印试卷/',guide='../qike/media/handbook.pdf',sheet=localBook+'13_68课实验记录单.pdf',keySheet=localBook+'14_68课评分参考.pdf';
const coursePreview=sec=>T[sec].original;
const secTitle=(sec,suffix='')=>'<div class="pair secbar"><h2>'+e(T[sec].title)+suffix+'</h2>'+act(out(T[sec].original,sec[0]==='4'?'原手写笔记':'原步骤网页','lk'),out(T[sec].video,'本节视频','lk'))+'</div>';
const step=(a,b)=>'<div class="step"><span>'+e(a)+'</span><span>'+e(b).replaceAll('**','<em>**</em>')+'</span></div>';
const sub=(n)=>out(L+'index.html#/lesson/'+n+'/scene','回原课 '+n,'lk');
const chapters=(type,sel,path)=>{const items=Object.keys(T).filter(s=>s[0]===type);return '<div class="chapterchoice">'+pill(fill(items,s=>go(path(s),T[s].title.replace('页面设置与打印','页面与打印').replace('幻灯片制作与编辑','制作与编辑'),'chip',sel===s)))+smallSelect('选小节',items.map(s=>[s,path(s),T[s].title]),sel)+'</div>'};
const prevNext=(arr,x,fn,last,mid='')=>{let i=arr.indexOf(x);return '<div class="footrow">'+(i>0?go(fn(arr[i-1]),'‹ 上一题'):'')+mid+(i<arr.length-1?go(fn(arr[i+1]),'下一题 ›','prime'):last)+'</div>'};
const clean=t=>String(t).replace(/\s/g,'').toLowerCase();
const parts=[['操作题','ppt','P','PowerPoint','40'],['','excel','X','Excel','38–39'],['','word','W','Word','37'],['复习安排','paper','卷','阶段测试五','100 分'],['','course','目','逐章安排','12 课'],['','originals','源','原 HTML 与文件',''],['配套资料','net','网','计算机网络',''],['','web','页','网页制作',''],['','sql','库','数据库','']];
function smallSelect(label,items,key){
 return '<label class="mobilepick"><span>'+e(label)+'</span><select data-route aria-label="'+e(label)+'">'+fill(items,([k,route,t])=>'<option value="'+e(route)+'" '+(String(k)===String(key)?'selected':'')+'>'+e(t)+'</option>')+'</select></label>'
}
function nav(path){
 const k=path==='steps'?'ppt':['sim','ops'].includes(path)?'excel':path;
 $('#nav').innerHTML='<button id="openIndex" class="menu-btn" aria-label="目录，选择章节" aria-expanded="false"><svg aria-hidden="true" width="18" height="18" stroke="currentColor" stroke-width="1.7" viewBox="0 0 20 20"><path d="M2 5h16M2 10h16M2 15h16"/></svg>目录</button>'+fill(parts,([group,name,i,text,no])=>(group?'<h3>'+group+'</h3>':'')+'<a href="#'+name+'"'+cur(k===name)+'><span aria-hidden="true" class="ic i'+i+'">'+i+'</span><span class="navname">'+text+'</span><small>'+no+'</small></a>')
}
function pptTabs(isSteps,sec='5.3',paperId='1.1'){
 return tab([['ppt/'+paperId,'原卷操作题',8,!isSteps],['steps/'+sec,'原网页方法',35,isSteps],['paper','整张试卷','',false]])
}
function pptReader(no){
 let x=D.paper.find(p=>p.no===no)||D.paper[0];
 const ref=fill(x.refs,n=>go('steps/'+x.sec+'/p'+n,'方法 '+n,'btn'));
 const nums=fill([1,2],r=>'<div class="questions" aria-label="第 '+r+' 组">'+fill(D.paper.filter(a=>+a.no[0]===r),a=>go('ppt/'+a.no,r+'（'+a.no[2]+'）','number',a===x))+'</div>');
 const key=Array.isArray(x.a)?'① '+x.a[0]+'　　② '+x.a[1]:x.a;
 return title('课号 40　 / 　第五章','PowerPoint 2016','阶段测试（五） · 12 个空、2 道全写题，共 30 分。',act(out('index.html#train/ppt/'+x.no+'/learn','分步学与手写','btn prime'),pdf(QB,13,'打印原题与答题区'),out(coursePreview(x.sec),'回 '+x.sec+' 原讲义')))+pptTabs(false,x.sec,x.no)+
 '<div class="deck">'+photo(x.photo,'第五大题 · 原卷照片','保留原卷标记，按卷面题号在纸上作答。','stick')+
 '<div class="panel" data-show="'+x.id+'"><div class="pair"><h3>按卷面题号选题</h3><span class="faint">每空 2 分 · 全写 3 分</span></div>'+nums+
 '<hr><div class="meta">'+tag(x.no[0]==='1'?'第一组 · 我爱世界杯':'第二组 · 中国美食')+'<span>'+x.sec+'　'+x.title+'</span><span class="at">'+(x.stem?'填空':'全写')+' · '+x.pt+' 分</span></div>'+
 '<div class="mainq">（'+x.no[2]+'）'+e(x.prompt)+'</div>'+
 (x.stem?'<div class="stem">答　'+e(x.stem).replace(/【(①|②)】/g,'<span class="gap">$1</span>')+'</div>':note('在纸上独立写出完整操作步骤。')+'<div class="paperlines"></div>')+
 '<div class="hint-img">'+zoom(x.photo,'阶段五 · 第五大题','看 A、B、C 原图','lk')+'</div>'+
 reveal('写完核对原答','<div class="line">'+e(key)+'</div>'+note(x.why)+act(ref,pdf(AK,7,'核对册第 7 页','lk'),out(F.stage,'原参考答案','lk')))+
 prevNext(D.paper,x,y=>'ppt/'+y.no,go('paper','回整卷','prime'),go('steps/'+x.sec,'看 '+x.sec+' 方法','lk'))+
 '</div></div>'
}
function oldCue(sec){
 const notes=T[sec].side||[];
 return notes.length?'<div class="section">'+fold('原文','原 HTML 写到的菜单与对话框',fill(notes,t=>'<p class="note">'+e(t)+'</p>'))+'</div>':''
}
function oldNotes(sec,open=false){
 if(!T[sec]?.notes)return '';
 return '<section class="section notes-section">'+fold('原文','本节手写笔记 · '+T[sec].title,'<article class="handnote">'+T[sec].notes+'</article>'+act(out(T[sec].original,'查看原站笔记','lk'),out(T[sec].video,'本节视频','lk')),open)+'</section>'
}
function simulatorSequence(x){
 let caveat=x.remark?call('旧模拟器的原备注　'+x.remark):'';
 const special={
  '5':'此处按功能区路径练习。题 01 原答使用工作表标签右键菜单，两种入口分开核对。',
  '13':'纸题只要求 E3:E8 保留 2 位小数。“数值”这一分类是模拟器附加的条件。',
  '21':'原页会给出一组排序条件，纸笔作答仍需按本题给定的字段与次序。',
  '23':'此处按性别汇总计算机成绩。纸题 23 的汇总项为各科成绩，重做时按对应题面写。',
  '23a':'纸题 04 只列三个参数。原版跟练另含排序和确定步骤。题目没有给出成绩数据，练习表只列字段。',
  '23b':'纸题 05 只列三个参数。原版跟练另含排序和确定步骤。原题没给销量，练习表只列地区和三种文具。',
  '29':'原 HTML 保留了站内补充的操作，讲义中未核到完整步骤。'
 };
 return '<section class="sequence-entry">'+fold('旧 HTML','原版练习的点击顺序 · '+x.sequence.length+' 步',note('以下按原网页的讲义顺序列出，纸笔核对仍看相应原答图。')+caveat+(special[x.n]?note(special[x.n]):'')+'<div class="seq">'+fill(x.sequence,(m,i)=>step(nn(i+1)+' '+m.role,m.target))+'</div>'+act(out(excelAt(x.id),'进入这项练习'),out(x.url,'课堂跟练','lk')))+'</section>'
}
function steps(sec,id){
 let section=(sec&&sec[0]==='5'&&T[sec])?sec:'5.3',arr=D.paths.filter(x=>x.sec===section),a=D.paper.filter(x=>x.sec===section);
 let hits=D.obj.filter(x=>x.sec===section);
 return title('原站　 / 　第五章','PowerPoint 原网页方法','按原网页的 6 节整理。35 条中有 3 条例题。请将 ** 替换成题目给出的具体内容。',act(out(T[section].original,'打开原版 HTML'),out(cb+'40','原站课堂')))+pptTabs(true,section,a[0]?.no)+chapters('5',section,s=>'steps/'+s)+
 '<div class="panel">'+secTitle(section)+
 (a.length?'<div class="tinybar"><b>对应阶段卷</b>'+fill(a,x=>go('ppt/'+x.no,x.no+' '+x.title,'chip'))+'</div>':'')+
 (hits.length?'<div class="jump"><span class="faint">同节客观题</span>'+fill(hits,x=>go('paper/'+x.image+'/'+x.id,x.kind+' '+x.no,'lk'))+'</div>':'')+
 (section==='5.2'?call('原网页本节写的是“同 Word（新建、打开、保存、另存为、关闭）”。新建幻灯片在 5.3，本节没有独立步骤条。')+act(go('steps/5.3','看 5.3 幻灯片操作'),out(cb+'36','回文件与保存')):'')+
 (section==='5.5'?call('原网页的“飞入”和“单击动作按钮”各有自己的设问。阶段卷另考“擦除”和“鼠标悬停”，按对应题目单独核对。'):'')+
 '<div class="list breathe">'+fill(arr,(x,i)=>fold(nn(x.n),x.title,fill(x.items,j=>step(j.role,j.text))+act(out('index.html#train/method/'+x.n+'/learn','分步学与默写','lk'),out(x.url,'回原网页','lk'),...a.filter(z=>z.refs.includes(x.n)).map(y=>go('ppt/'+y.no,'回阶段卷 '+y.no,'lk'))),id?x.id===id:i===0,x.id))+'</div></div>'+oldCue(section)
}
const exset={excel:D.excel,ops:D.ops,sim:D.scenes};
function jumpX(kind,sec){const x=exset[kind].find(y=>y.sec===sec);return kind+'/'+(x?.n||sec)}
function excelMain(kind,p){
 let all=exset[kind],x=all.find(v=>String(v.n)===p),sec=x?.sec||(p&&p[0]==='4'&&T[p]?p:'4.2'),arr=all.filter(z=>z.sec===sec);
 if(!x)x=arr[0];
 const unit=T[sec].lesson;
 const head=title('课号 38、39　 / 　第四章','Excel 2016','先按讲义原图手写，再查原答案。旧网页中的模拟题保留各自的条件。',act(kind==='excel'&&x?out('index.html#train/excel/'+x.n+'/learn','分步学与手写','btn prime'):kind==='ops'&&x?out('index.html#train/ops/'+x.n+'/learn','分步学与默写','btn prime'):'',out(F.excel,'打开原版练习'),out(exam,'旧站模拟器')))+
 tab([[jumpX('excel',sec),'纸题与答案',26,kind==='excel'],[jumpX('sim',sec),'原 HTML 模拟',16,kind==='sim'],[jumpX('ops',sec),'原表命令',31,kind==='ops']])+chapters('4',sec,t=>jumpX(kind,t))+
 secTitle(sec);
 if(!x)return head+'<div class="panel">'+tag('原模板无操作题')+'<h2 class="browse">'+(sec==='4.1'?'原窗口、工作簿与单元格':'按原页复习页面设置与打印')+'</h2>'+note('旧站操作题汇总明确写明 4.1 和 4.7 没有操作题。这里保留原笔记、原视频和相邻章节入口。')+act(out(T[sec].original,'读原笔记','prime'),out(book+'index.html#excel','查原表说明'),go(jumpX(kind,sec==='4.1'?'4.2':'4.6'),sec==='4.1'?'到 4.2':'回 4.6'))+'</div>'+oldNotes(sec,true);
 let menu='<nav class="panel menu" aria-label="本节题号"><h3>本节目录　'+arr.length+' 项</h3>'+fill(arr,z=>'<a href="#'+kind+'/'+z.n+'"'+cur(x===z)+'><b>'+nn(z.n)+'</b><span>'+e(z.title.split(/[；：]/)[0])+'</span></a>')+'</nav>';
 let card='', cross='',mid='',no=x.n;
 if(kind==='excel'){
  const op=D.ops.find(y=>y.id===x.op);
  const near=D.scenes.filter(y=>y.op===x.op||(['v23a','v23b'].includes(x.op)&&y.op==='v23'));
  const hot=[1,2,3,4,5,23].includes(no);
  const print=printPages[no];
  card='<div class="meta">'+tag(x.type)+'<span>'+e(x.label)+'</span><span class="at">原题本 '+x.page+' 页 · 原答 '+x.keyPage+' 页</span></div>'+
  '<h2 class="xname">题 '+nn(no)+'　'+e(x.title)+'</h2><div class="exImg">'+image(x.q,'Excel 题 '+no+' 原图')+'</div>'+
  (no<=16?'<p class="note">原图索引　'+e(D.captions[no-1])+'</p>':'')+
  '<div class="jump">'+zoom(x.q,'Excel 题 '+no+' 原图','放大题图','lk')+pdf(QB,print.q,'手写册第 '+print.q+' 页','lk')+'</div>'+
  reveal('写完查看原答案',image(x.a,'Excel 题 '+no+' 原答案')+note(x.help)+act(pdf(F.a,x.keyPage,'原答案第 '+x.keyPage+' 页','lk'),pdf(AK,print.a,'核对册第 '+print.a+' 页','lk')))+
  (no>=6&&no<=16?note('原讲义在这里给出模板标题，作答时保留题干未指定的参数。'):'');
  cross='<div class="hints">'+act(pdf(F.q,x.page,'原题 PDF','lk'),out(x.url,'课堂作答','lk'),go('ops/'+op.n,'原表第 '+op.n+' 行','lk'),out(op.video,'同考点讲解','lk'),out(excelAt(op.id),'同考点跟练','lk'))+
  (near.length&&!(no>=17&&no<=22)?'<div class="jump"><span class="faint">另一个练法</span>'+fill(near,y=>go('sim/'+y.n,'模拟 '+y.n+' · '+y.title,'lk'))+'</div>':'')+
  (hot?note(({1:'纸题要求“成绩单”，模拟 1 用“钢铁侠”。',2:'当前题的区域是 E3:E8，与模拟器的合并居中题分开练。',3:'纸题是 A2:E2 红色，模拟 2 是 A1 黄色。',4:'原题只问计算机成绩的汇总参数，模拟 11 的统计对象另有要求。',5:'本题按地区分组，三种文具分别汇总。',23:'注意区分本题的各科平均分和模拟 11 的总成绩最高分。'})[no]):'')+'</div>';
  mid=go('ops/'+op.n,'对照命令','lk')
 }
 if(kind==='sim'){
  let op=D.ops.find(v=>v.id===x.op);
  card='<div class="meta">'+tag('旧站 HTML · 原设问')+'<span>模拟 '+no+'</span></div><h2>'+e(x.title)+'</h2><p class="mainq">'+e(x.question)+'</p>'+
  note('先在纸上写步骤。“打开这题”会进入原网页的第 '+no+' 题。')+
  reveal('核对原 HTML 答法','<div class="line">'+e(x.answer)+'</div>'+note('保留原页面的措辞。不同题的区域、对象和参数单独核对。'))+
  act(out(excelAt(x.n),'打开这题','btn prime'),out(x.url,'课堂练习'),go('ops/'+op.n,'原表 '+op.n+' 行'));
  cross='<div class="hints">'+note('这里的原版跟练和旧站各自保存练习记录。配套视频需要联网。')+'</div>';
 }
 if(kind==='ops'){
  let ids=D.excel.filter(i=>i.op===x.id),ss=D.scenes.filter(i=>i.op===x.id);
  card='<div class="meta">'+tag(x.label)+'<span>第 '+no+' 行</span></div><h2>'+e(x.title)+'</h2>'+
  (no==='13'?call('旧 HTML 备注写明“分类=数值”在模板中未写。纸题要求保留 2 位小数，答题时请以原图为准。'):'')+
  (no==='29'?call('原汇总对这条有特别标注。步骤是网站补充，原讲义模板没有写全，复习时单独存放。'):'')+
  '<div class="breathe">'+fill(x.raw,(v,i)=>step(['选项卡','组','命令按钮','关键设置'][i],v))+'</div>'+
  simulatorSequence(x)+(x.raw.includes('同上')?act(go('ops/23','回第 23 行查看完整命令','lk')):'')+
  '<div class="breathe">'+act(out(excelAt(x.id),'进入这项练习','btn prime'),out(book+'index.html#op-'+x.n,'原表第 '+x.n+' 行'),out(x.video,'原题讲解'),out(x.url,'课堂跟练'))+'</div>';
  if(ids.length||ss.length)cross='<div class="hints"><div class="pills">'+fill(ids,k=>go('excel/'+k.n,'纸题 '+k.n,'chip'))+fill(ss,k=>go('sim/'+k.n,'模拟 '+k.n,'chip'))+'</div></div>';
 }
 const ordered=[...all].sort((a,b)=>a.sec.localeCompare(b.sec));
 return head+smallSelect('选题 · '+arr.length+' 项',arr.map(z=>[z.n,kind+'/'+z.n,nn(z.n)+'　'+z.title]),x.n)+'<div class="pickgrid">'+menu+'<div class="panel" data-show="'+e(x.id)+'">'+card+prevNext(ordered,x,y=>kind+'/'+y.n,go('excel/4.7','到 4.7','prime'),mid)+cross+'</div></div>'+
 (sec==='4.2'?'<p class="cap">原手写笔记注明 4.2 工作表操作主体页缺失。这里保留原题图和原表两条核对途径。</p>':'')+oldNotes(sec)
}
function stage(raw,focus){
 const n=[203,204,205,206].includes(+raw)?+raw:203;
 const items=D.obj.filter(x=>x.image===n);
 const frameText=['单选 1–8','单选 9–20、多选 1','多选 2–5、判断与简答','两组操作题'];
 let links=pill(fill([203,204,205,206],(p,i)=>go('paper/'+p,'图 '+(i+1)+' · '+frameText[i],'chip',n===p)));
 let aside='';
 if(n===206)aside='<h2>第五大题 · 操作题</h2>'+note('每空 2 分，全写题 3 分。两组各 15 分。')+fill(D.paper,x=>item('<b>'+x.no+'　'+x.title+'</b>',go('ppt/'+x.no,x.sec+'　按原题练 ›','lk')))+act(pdf(QB,13,'打印原题'),pdf(QB,14,'打开手写区'));
 else aside='<div class="pair"><h2>图 '+(n-202)+'　题号对照</h2><span class="faint">点题号核对原答</span></div>'+
 '<div class="list breathe">'+fill(items,x=>fold(x.kind+' '+nn(x.no),x.title,'<p class="line" style="white-space:pre-line"><b>'+e(x.answer)+'</b></p>'+act(tag(x.pt+' 分'),x.unit===40?go('steps/'+x.sec,'回看 '+x.sec,'lk'):go('net/'+x.sub,'回看 '+C[x.sub].title,'lk'),out(F.stage,'原答案 PDF','lk')),false,x.id))+'</div>';
 return title('计算机基础　 / 　整卷练习','计算机基础 · 阶段测试（五）','原卷 90 分钟，满分 100 分。客观题 60 分、简答题 10 分、操作题 30 分。',act(out(F.stage,'原参考答案 PDF'),go('ppt','练操作题','prime')))+links+
 '<div class="deck">'+photo(P[n],'照片 '+(n-202)+'　'+frameText[n-203],'原照片上可能有当时的勾画。核对以配套参考答案为准。','stick first')+
 '<div class="panel">'+aside+'</div></div>'
}
function word(){

 return title('课号 37　 / 　主题 4','Word 文档','每组先做甲题，核对后换乙题。用 Word 2016 核实菜单和结果。',act(out('index.html#train/word/1/learn','分步学与手写','btn prime'),pdf(guide,35,'原讲义第 35 页','btn'),out(cb+'37','原站 Word 课')))+
  call('本章使用站内练习。第 23 页可打印，用来手写分节和页码设置步骤。目前没有独立的 Word 手写原卷。')+
 '<div class="panel"><h2>按原课位置复习</h2><p class="lede">'+e(C[37].sequence)+'</p><div class="breathe">'+
 fill([0,2,4],i=>{let a=D.word[i],b=D.word[i+1];return '<div class="record"><div><div class="code">原站练习 '+(i/2+1)+'</div><h3>'+a.kind+'</h3></div><div>'+note(a.help)+act(out(a.link,'甲 · '+a.title),out(b.link,'乙 · '+b.title))+'</div></div>'})+'</div></div>'+
 '<section class="section"><h2>页码与页脚链接</h2>'+note('站内自编练习。按记录单第 23 页在纸上写出分节符位置、页脚链接和页码设置，再打开配套核对页。')+
 act(pdf(sheet,23,'记录单 · 第 23 页','btn prime'),pdf(keySheet,23,'核对页 · 第 23 页'))+
  act(out(L+'index.html#/exam/unit/37','原课分项练习','lk'))+'</section>'+
  '<section class="section"><h2>写完再检查</h2>'+note('对照题目从头读一遍答案。选区在哪里？选哪个选项卡、命令组和命令？哪些参数必须写出来？菜单位置可在电脑上的 Office 2016 中核对。')+act(go('course','看 12 课安排','lk'),out(cb+'42','WPS 文字','lk'))+'</section>'
}
const lessonLinks={
 36:[['steps/5.2','5.2 文件操作']],37:[['word','Word 练习与答题纸']],41:[['net','网络简答'],['paper/204','阶段卷单选'],['paper/205','阶段卷简答']],
 38:[['excel/4.1','4.1 基础'],['excel/1','4.2 基本操作'],['excel/2','4.3 数据美化'],['excel/11','4.4 数据计算']],
 39:[['excel/12','4.5 数据管理'],['excel/15','4.6 图表'],['excel/4.7','4.7 打印']],
 40:[['ppt','阶段卷'],...['5.1','5.2','5.3','5.4','5.5','5.6'].map(y=>['steps/'+y,y])],42:[['word','对照 Word']],43:[['excel/11','公式'],['excel/12','排序与筛选']],44:[['steps/5.5','交互'],['steps/5.6','放映']]
};
function course(){
 const solve={37:'word/1',38:'excel/25',39:'excel/23',40:'ppt/1.4'};
 return title('计算机基础　 / 　12 课','按章找原题','选章节，打开题面，在纸上写出操作步骤，再展开答案核对。记录单与评分参考为站内练习。',act(out('index.html#train/excel/25/learn','操作题分步训练','btn prime'),out('#handwrite','考前整组手写','btn'),out('../../jsj/index.html','原讲义目录','btn'),out('逐章对照.csv','下载逐项对照表'),out(cb.slice(0,-1),'计基原目录')))+
 '<div class="panel">'+fill(D.order,(n,i)=>{
 let extra=(n===33?['1.1','1.2','1.3','1.4']:n===34||n===35?['1.4']:[]).map(s=>out(coursePreview(s),T[s].title,'lk')).join('');
 return '<div class="record" data-key="lesson-'+n+'"><div><div class="code">'+nn(i+1)+' / 12　·　课号 '+n+'</div><h3>'+e(C[n].title)+'</h3>'+out(cb+n,'打开原课','lk')+'</div><div>'+note(D.plan[n])+act(solve[n]?out('index.html#train/'+solve[n]+'/learn','分步学与手写','lk'):'',fill(lessonLinks[n]||[],a=>go(a[0],a[1],'lk')),extra,pdf(guide,C[n].page,'讲义 '+C[n].page+' 页','lk'),pdf(sheet,22+i,'记录单 '+(22+i)+' 页','lk'),pdf(keySheet,22+i,'评分参考','lk'))+'</div></div>'})+'</div>'+
  '<section class="section"><h3>其他科目的原题与讲义</h3>'+act(go('web','网页制作'),go('net','计算机网络'),go('sql','数据库'))+'</section>'
}
function original(){
 function file(n,title,help,links){return '<article class="box"><span class="eyebrow">'+e(n)+'</span><h2>'+e(title)+'</h2>'+note(help)+act(...links)+'</article>'}
  return title('课本、网页和纸笔练习','原 HTML 与打印资料','按题号先写再核对。带 ↗ 的链接会打开旧站，视频和外站需要联网。')+
 '<div class="grid2">'+
 file('A4　/　14 页','原题手写册','第 1–12 页是 Excel 26 道纸题。第 13 页是 PowerPoint 原卷，第 14 页为两组手写区。',[out(QB,'打开手写册','prime'),pdf(QB,13,'PPT 第 13 页')])+
 file('A4　/　7 页','原答核对册','题号与手写册对应。前 6 页保留 Excel 原答图，最后 1 页对照阶段卷操作题参考答案。',[out(AK,'打开核对册','prime'),out('逐章对照.csv','逐项对照表')])+
  file('Excel 操作题','原版互动练习与考试','原 HTML 含 16 道模拟题和 31 组讲义操作，保留 177 步。可按题进入，练习记录单独保存。',[out(F.excel,'打开原版练习'),out(exam,'旧站'),go('sim','按题号查','lk')])+
  file('网页制作','网页制作基础','原 HTML 有 8 个模块，第 8 项有 16 道自测。可按章节进入，题目中的代码标签以原文显示。',[out(F.web,'打开原 HTML'),go('web','按模块查','lk')])+
  file('码芽','HTML 与 CSS 练习室','8 组 61 项跟打、默写练习。这里和旧站各自记录练习进度。',[out(F.maya,'打开练习室'),out(mayaURL,'旧站'),go('web/83','选择器与样式','lk')])+
  file('计算机基础　/　17 节','原课讲义','第一章、第四章、第五章的原课中均可按小节查找材料。',[out(book+'index.html','原课目录','btn prime'),out(coursePreview('1.1'),'基础知识'),out(coursePreview('4.1'),'Excel'),out(coursePreview('5.1'),'PPT')])+
 file('原站　/　配套练习','讲义与实验记录单','计算机基础用记录单第 22–33 页。另附同页码的评分参考。记录单为网站自编，和讲义原题分开使用。',[out(guide,'原站讲义'),pdf(sheet,22,'记录单'),pdf(keySheet,22,'评分参考')])+
 file('旧站 / jsj','第四章 Excel 2016','原手写笔记、选项卡表和思维导图。表中 31 行包含例题和旧站补充，不能算成 31 道讲义原题。',[out(book+'excel-notes.html','手写笔记'),out(book+'index.html#excel','操作表'),out(book+'mm.html','思维导图')])+
 file('旧站 / jsj','第五章 PowerPoint 2016','在原 HTML 对照 5.1–5.6。对照页保留 35 条方法里的原占位，也可回到同题照片核实。',[out(book+'ppt5.html','打开原 HTML'),go('steps','查看方法'),go('ppt','阶段卷')])+
 file('讲义题库','Excel 原题与原答','题本与答案的分页不同，已经逐题核对 26 对题图。涉及原图第 24–29 张的内容按 PDF 内的题图保存。',[out(F.q,'Questions.pdf'),out(F.a,'MarkScheme.pdf'),go('excel','按题查','lk')])+
 file('计算机基础　/　阶段卷','阶段测试（五）','4 张原卷照片和同日参考答案。原照片保留当时的标记。',[go('paper','按照片查题'),out(F.stage,'参考答案 PDF')])+
 file('课堂图库','网络与网页制作','网络 50 张、网页制作 17 张。其中 60 张可读，另有 7 张低清预览。',[go('net','网络'),go('web','网页制作'),out(host+'notes/sources.html','原图库')])+
  file('数据库','SQL 专项','4 张讲义图和 33 道精选题。题本与解析均可按题号打开到对应页。',[go('sql','按课查题'),out(F.sql,'原题本'),out(F.sqlans,'原解析')])+
  '</div>'+call('手写册保留原题设问。纸笔自查不计入课堂分数，也不会改变错题和云同步记录。')
}
function lessonTabs(ids,which,prefix){
 return pill(fill(ids,n=>go(prefix+'/'+n,n+' '+C[n].title,'chip',n===which)))
}
function gallery(n,show){
 const rows=D.more.filter(x=>x.unit===n);
 if(!rows.length)return '';
 return '<section class="section"><h2>课堂原图　'+rows.length+' 张</h2><p class="note">按原图编号定位。低清预览只列标题。</p><div class="list">'+fill(rows,x=>fold(x.id.slice(-3).toUpperCase(),x.title+(x.grade?'':' · 低清预览'),act(zoom(x.img,x.title,'放大原图'),out(x.url,'原站图库'),tag(x.kind)),x.id===show,x.id))+'</div></section>'
}
const mayaURL='https://bernardshilohjazlene4049-crypto.github.io/maya-html/';
function mayaParts(u,focus){
 const gs=D.maya.filter(g=>g.unit===u);
 if(!gs.length)return '';
  return '<section class="section"><div class="pair"><h2>码芽 · 跟打与默写</h2>'+tag('原版练习室')+'</div>'+note('点题目直接进入练习。各组沿用原网页的题序。')+
  '<div class="list">'+fill(gs,x=>{
   const offset=D.maya.slice(0,D.maya.indexOf(x)).reduce((a,g)=>a+g.items.length,0);
   return fold('第 '+x.n+' 组',x.title+' · '+x.items.length+' 项',act(fill(x.items,(it,i)=>out(F.maya+'#lesson-'+(offset+i+1),nn(i+1)+' '+it,'btn')),out(mayaURL,'旧站练习室','lk')),x.id===focus,x.id)
  })+'</div></section>'
}
function web(n,focus){
 let u=Number.isInteger(+n)&&+n>=80&&+n<=86?+n:82,arr=D.mods.filter(y=>y.unit===u);
 const linkimgs=[[],[],[251,255],[254],[250,254],[250],[]][u-80];
 const intro={80:'网页文档结构。框架和多媒体放在资源路径后补看。',81:'原 HTML 未单设列表与表格模块。原图 11 的表格内表单可与课号 82 对照。',82:'打开表单模块动手试一遍，再按下面的题号自测。',83:'用 标注页复习 CSS 引入和选择器，再对照旧站课堂截图。',84:'原页面的容器对比、视口和相对单位放在这里。',85:'原 HTML 第 6 模块作为布局前置，定位与遮挡沿用原课。',86:'先按原课独立复原。第 8 模块的沙盒用于核对局部写法。'};
  const first=arr[0]?.id||(u===85?'mod-6':null);
  return title('课号 80–86　 / 　原网页','网页制作基础','8 个模块、16 道自测题。按本课的知识点进入练习。',act(first?out(offlineWeb+'#'+first,'打开模块 '+first.slice(4),'btn prime'):'',out(host+'notes/web.html','原课堂网页')))+
 lessonTabs([80,81,82,83,84,85,86],u,'web')+'<div class="panel"><div class="pair"><h2>'+C[u].title+'</h2>'+sub(u)+'</div>'+note(intro[u])+
 '<div class="actions2 breathe">'+fill(linkimgs,v=>zoom(P[v],notesImg[v],notesImg[v]))+
 (u===81?zoom(D.more.find(y=>y.id==='web-n11').img,'表单与表格','看原图 11'):'')+(u===85?go('web/84','回第 6 模块'):'')+'</div>'+
 fill(arr,x=>'<div class="breathe" data-key="'+x.id+'"><hr><h3>'+nn(x.n)+'　'+e(x.title)+'</h3>'+note(x.note)+
 (x.quiz.length?'<div class="list breathe">'+fill(x.quiz,t=>item('<span class="code">原自测 '+nn(t)+'　</span>'+e(D.quiz[t-1][1]),out(offlineWeb+'#quiz-'+t,'练此题','lk')))+'</div>':'')+
 (x.n===8?'<div class="list breathe">'+fill(D.quiz,([t,s])=>item('<span class="code">'+nn(t)+'　</span>'+e(s),act(out(offlineWeb+'#quiz-'+t,'练此题','lk'),go('web/'+D.mods.find(z=>z.quiz.includes(+t)).unit+'/'+D.mods.find(z=>z.quiz.includes(+t)).id,'看对应模块','lk'))))+'</div>':'')+
 act(fill(x.photos.filter(v=>!linkimgs.includes(v)),v=>zoom(P[v],notesImg[v],notesImg[v])),out(offlineWeb+'#'+x.id,'直接打开模块 '+nn(x.n),'lk'))+'</div>')+'</div>'+
  mayaParts(u,focus)+gallery(u,focus)+'<div class="cap">网页已内置样式，题干、提示和搜索结果可直接阅读代码标签。</div>'
}
const notesImg={250:'手册第 38 页',251:'手册第 37 页',254:'标注页 · CSS 与容器',255:'标注页 · 表单与结构',236:'第 5 页 · 建表',235:'第 6 页 · 改表',234:'第 7 页 · 查询与连接',233:'嵌套查询'};
function net(n,focus){
 const u=Number.isInteger(+n)&&+n>=70&&+n<=77?+n:0,rows=D.net.filter(x=>!u||x.unit===u),tests=D.obj.filter(t=>t.unit===41&&(!u||t.sub===u));
 return title('课号 41　 / 　网络课号 70–77','网络服务与应用','11 道网络简答可以与阶段卷对照。两张原图都带答案，建议写完再打开。',act(out(cb+'41','原课 41'),out(host+'notes/network.html','网络课堂')))+
 pill(go('net','简答总览','chip',!u)+fill([70,71,72,73,74,75,76,77],v=>go('net/'+v,v+' '+C[v].title,'chip',u===v)))+
 '<div class="panel"><div class="pair"><h2>'+(u?C[u].title:'简答原题')+'</h2>'+(u?sub(u):'')+'</div>'+
 (rows.length?'<div class="list breathe">'+fill(rows,x=>item('<span class="code">'+nn(x.n)+'　</span>'+e(x.title),(!u?go('net/'+x.unit,'课号 '+x.unit,'lk'):'')+zoom(x.img,'网络简答 '+(x.n<3?'1–2':'3–11'),'含答案原图')))+'</div>':note('这两张简答图没有对应题号，保留原课。'))+
 (tests.length?'<hr><h3>阶段测试（五）</h3><div class="jump">'+fill(tests,x=>go('paper/'+x.image+'/'+x.id,x.kind+x.no+' · '+x.title,'lk'))+'</div>':'')+
 '</div>'+(u?gallery(u,focus):call('第 41 课复习网络应用。点上方课号可查看对应的课堂图片，子网划分在 74，数据报分片在 75。'))
}
function sql(n,focus){
 const u=Number.isInteger(+n)&&+n>=58&&+n<=67?+n:64,rows=D.sql.filter(x=>x.unit===u),pg={58:[234],59:[234],60:[234],61:[234],62:[234],63:[233],64:[236],65:[236,235,234],66:[],67:[234]}[u];
 const reason={58:'第 7 页先看单表查询的语句顺序。具体条件放到课号 59。',60:'精选题覆盖排序。去重沿用原课。',65:'留意改表、改列、删除约束和删除整张表的区别。',66:'这 33 道精选题未单列增删改数据练习。删除表结构与删除行分开，保留原课入口。',67:'这组按原卷第 31 题核对单表综合查询。'};
 return title('课号 58–67　 / 　文盛讲义','SQL 专项','4 张讲义图与 33 道精选题。题本按精选序号分页，解析按实页定位。',act(out(F.sql,'原题本'),out(F.sqlans,'解析册')))+lessonTabs([58,59,60,61,62,63,64,65,66,67],u,'sql')+
 '<div class="panel"><div class="pair"><h2>'+C[u].title+'</h2>'+sub(u)+'</div>'+note(reason[u]||'对照讲义原图，再打开题本独立写出语句。')+
 '<div class="pills breathe">'+fill(pg,i=>zoom(P[i],notesImg[i],notesImg[i]))+'</div><div class="list">'+fill(rows,x=>fold('精选 '+nn(x.n),x.title,note('原卷第 '+x.oldno+' 题　·　题本第 '+x.n+' 页　·　解析第 '+x.ans+' 页')+act(pdf(F.sql,x.n,'打开题目','prime'),pdf(F.sqlans,x.ans,'对照原解析'),zoom(P[x.photo],notesImg[x.photo],'查看讲义图','lk')),x.id===focus,x.id))+'</div></div>'
}
const idx=[];
function add(url,label,tip,more=''){idx.push({url,label,tip,scan:clean([label,tip,more].join(' '))})}
add('originals','旧网页和原件','原 HTML · 题本 · 答案与打印','纸质 卷 操作题模板 手写册')
add('sim','Excel 操作题 · 互动练习与考试','旧版 HTML · 16 道模拟题','旧网页 原网页')
add('web','网页制作基础 · html.html','原网页 · 8 个模块与 16 道自测')
for(const x of D.paper)add('ppt/'+x.no,x.prompt,'PPT · 阶段五 '+x.no+' · '+x.sec,x.stem+' '+x.title+' '+x.a)
for(const x of D.excel)add('excel/'+x.n,'题 '+nn(x.n)+'　'+x.title,'Excel · '+x.sec+' · '+x.type,x.keyword+' '+x.label+' '+x.help)
for(const x of D.scenes)add('sim/'+x.n,x.question,'原 HTML · Excel 模拟 '+x.n+' · '+x.sec,x.title)
for(const x of D.ops)add('ops/'+x.n,x.title,'Excel · 原表第 '+x.n+' 行 · '+x.sec,x.raw.join(' ')+' '+x.sequence.map(z=>z.target).join(' '))
for(const x of D.paths)add('steps/'+x.sec+'/'+x.id,x.title,'PowerPoint · PPT 原网页 '+x.sec+' · 方法 '+x.n,x.items.map(z=>z.text).join(' '))
for(const x of D.obj)add('paper/'+x.image+'/'+x.id,x.kind+x.no+'　'+x.title,'阶段测试五 · '+x.sec)
for(const x of D.word)add('word',x.title,'Word · '+x.kind,'37 '+x.help)
for(const n of D.order)add('course/lesson-'+n,C[n].title,'逐章安排 · 课号 '+n,C[n].sequence)
for(const x of D.net)add('net/'+x.unit,x.title,'网络简答 · 原题 '+x.n)
for(const x of D.mods)add('web/'+x.unit+'/'+x.id,x.title,'html.html · 模块 '+x.n,x.note)
for(const [num,text] of D.quiz){let x=D.mods.find(y=>y.quiz.includes(+num));add('web/'+x.unit+'/'+x.id,text,'html.html · 自测 '+num)}
for(const x of D.maya)for(const it of x.items)add('web/'+x.unit+'/'+x.id,it,'码芽 HTML · '+x.title,'跟打 默写')
for(const x of D.sql)add('sql/'+x.unit+'/'+x.id,x.title,'SQL · 精选 '+x.n+' · 原卷 '+x.oldno)
for(const x of D.more)add((x.unit>=80?'web/':'net/')+x.unit+'/'+x.id,x.title,'课堂图片 · '+C[x.unit].title,x.id)
function results(){
 const terms=$('#query').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const hit=terms.length?idx.filter(x=>terms.every(t=>x.scan.includes(t))):[idx[0],idx[1],idx[2],idx[6],idx.find(i=>i.url==='excel/23')];
 $('#found').innerHTML=note(terms.length?(hit.length?'找到 '+hit.length+' 项':'没有对应原件。可以试试题目中的对象、动作或章号。'):'常用入口')+
 fill(hit,x=>'<a href="#'+e(x.url)+'"><small>'+e(x.tip)+'</small>'+e(x.label)+'</a>');
 $('#found').scrollTop=0
}
function showPicker(){if($('dialog[open]'))return;$('#picker').showModal();$('#query').value='';results();$('#query').focus()}
$('#query').oninput=results;$('#find').onclick=showPicker;
$('#query').onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();$('#found a')?.click()}};
document.addEventListener('keydown',x=>{if((x.ctrlKey||x.metaKey)&&x.key.toLowerCase()==='k'){x.preventDefault();if(!document.querySelector('.hw-writing'))showPicker()}});
function expand(){
 let im=$('#pic');im.classList.toggle('big');im.style.setProperty('--zoom',Math.max(im.naturalWidth,$('.viewport').clientWidth*1.75)+'px');$('#scale').textContent=im.classList.contains('big')?'适应窗口':'放大'
}
$('#pic').onclick=$('#scale').onclick=expand;
document.addEventListener('click',ev=>{
 const t=ev.target.closest('button,a');if(!t)return;
 if(t.dataset.close){document.getElementById(t.dataset.close).close();return}
 if(t.dataset.image){
  let file=t.dataset.image,im=$('#pic');im.className='';im.alt=t.dataset.label;im.src=file;$('#source').href=file;$('#zoomTitle').textContent=im.alt;
  $('#scale').textContent='放大';$('#viewer').showModal();$('.viewport').scrollTo(0,0);return
 }
 // 同一题没有 hashchange。其余情况在切换完成时关闭，避免上一题的事件误关刚打开的新搜索。
 if(t.getAttribute('href')===location.hash&&t.getAttribute('href')?.startsWith('#')){
  ev.preventDefault();
  if(t.closest('#found'))$('#picker').close();
  render()
 }
});
window.addEventListener('hashchange',()=>{$$('dialog[open]').forEach(d=>d.close());render()});
document.addEventListener('change',ev=>{if(ev.target.matches('select[data-route]'))location.hash=ev.target.value});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#nav').classList.contains('opened')){$('#nav').classList.remove('opened');$('#openIndex').setAttribute('aria-expanded','false');$('#openIndex').focus()}});
const render=()=>{
 let [path,p,id,mode]=location.hash.slice(1).split('/');
 if(path==='handwrite'&&window.PaperDesk?.round){window.PaperDesk.round(p);return}
 if(path==='train'&&window.PaperDesk){window.PaperDesk.enter(p,id,mode);return}
 window.PaperDesk?.leave();
 if(!['ppt','steps','excel','ops','sim','paper','course','word','web','sql','net','originals'].includes(path))path='course';
  nav(path);
  const current=path==='course'&&/^lesson-\d+$/.test(p)?Number(p.slice(7)):null;
  const chosen=exset[path]?.find(x=>String(x.n)===p);
  const targetLesson=path==='course'?(D.order.includes(current)?current:null):path==='word'?37:
    path==='ppt'||path==='steps'?40:path==='paper'?([204,205].includes(+p)?41:40):
    Object.hasOwn(exset,path)?(T[chosen?.sec]?.lesson||(p?.startsWith('4.')?T[p]?.lesson:null)||38):
    path==='web'?(Number.isInteger(+p)&&+p>=80&&+p<=86?+p:82):
    path==='sql'?(Number.isInteger(+p)&&+p>=58&&+p<=67?+p:64):
    path==='net'?(Number.isInteger(+p)&&+p>=70&&+p<=77?+p:41):null;
  let back=$('#backLesson');
  back.href=targetLesson?L+'index.html#/lesson/'+targetLesson+'/scene':L+'index.html#/computer';
  back.textContent=targetLesson?'‹ 第'+targetLesson+'课':'‹ 课堂';
  back.setAttribute('aria-label',targetLesson?'回第 '+targetLesson+' 课 '+C[targetLesson].title:'回计算机基础课堂');
  back.title=back.getAttribute('aria-label');
 $('#nav').classList.remove('opened');
 $('#openIndex').onclick=()=>{let b=$('#nav').classList.toggle('opened');$('#openIndex').setAttribute('aria-expanded',b)};
 let panel=path==='ppt'?pptReader(p):path==='steps'?steps(p,id):path==='word'?word():path==='course'?course():path==='paper'?stage(p,id):path==='originals'?original():path==='net'?net(p,id):path==='web'?web(p,id):path==='sql'?sql(p,id):excelMain(path,p);
 let root=$('#reader');root.innerHTML=panel;document.title=root.querySelector('h1').textContent+' · 按章查原题';
 root.focus({preventScroll:true});window.scrollTo(0,0);
 for(let it of [$('#nav a[aria-current]'),$('.menu a[aria-current]')]){
  if(it&&it.offsetWidth>0&&it.parentElement.scrollWidth>it.parentElement.clientWidth+1)it.parentElement.scrollLeft=it.offsetLeft-it.parentElement.offsetLeft-it.parentElement.clientWidth/2+it.clientWidth/2
 }
 let f=path==='course'?p:id;
 if(f){let target=$$('[data-key]').find(t=>t.dataset.key===f);if(target){
  if(path==='paper'||path==='course')target.classList.add('anchored');
  let rect=target.getBoundingClientRect();if(path==='course'||rect.top>innerHeight*.6||rect.bottom>innerHeight)window.scrollBy(0,rect.top-$('.bar').offsetHeight-22)
 }}
};
$('.skip').addEventListener('click',ev=>{ev.preventDefault();$('#reader').focus()});
if('scrollRestoration' in history)history.scrollRestoration='manual';
render();
