(function(root){
  'use strict';
  const {all,list,day,clean,key,scores}=root.PaperTraining,d=root.StudyOriginals;
  const host=document.getElementById('training');
  const subject={word:'Word',excel:'Excel',ppt:'PPT',ops:'Excel',method:'PPT'};
  const software=k=>k==='ops'?'excel':k==='method'?'ppt':k;
  const start={word:1,excel:25,ppt:'1.4',ops:'1',method:1};
  const ns='qike.paper.selfcheck.v1/';
  const paper=root.QikePaperMerge,cloud=root.QikePaperPage;
  let cursor=null,queueMode='all';
  const pending=new Set();
  const rounds=root.PaperRound;
  const exercises=new Map(list.map(t=>[key(t),t]));
  let followUp=null,queueOrigin=null,midnight;
  const roundLink=()=>link('#handwrite',icon('edit',17)+'整组手写','pt-round-link');
  // Navigation is a separate, optional position. Merely opening a QR code
  // (especially an answer) must not record a pass or overwrite another device.
  function remember(t,m,index=0){
    if(!paper||!t||unavailable)return;
    const at=Date.now();
    const entry={id:key(t),mode:m,step:m==='write'?0:index,at};
    if(!paper.valid(paper.cursor,entry))return;
    try{
      localStorage.setItem(paper.last,JSON.stringify(entry));cursor=entry;
      root.dispatchEvent(new Event('qike:change'));
    }catch{ /* Never invalidate a saved check because the optional pointer did not fit. */ }
  }
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    edit:'m14 5 5 5M3 21l4.8-1 13-13a2 2 0 0 0 0-3l-.85-.85a2 2 0 0 0-3 0l-13 13Z',
    check:'m8 12 3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
    list:'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
    checkList:'M9 4h6v4H9zM8 6H5v15h14V6h-3M9 14l2 2 4-4',
    print:'M6 9V3h12v6m0 8h3V9H3v8h3m0-3h12v7H6zm11-2.5h.8',
    more:'m9 5 7 7-7 7',less:'m15 5-7 7 7 7',down:'m6 9 6 6 6-6',back:'M20 12H4m7-7-7 7 7 7',
    next:'M4 12h16m-7-7 7 7-7 7',close:'m6 6 12 12M6 18 18 6',tick:'m5 12 4 4 10-10',
    zoom:'M14 3h7v7m0-7-7 7M3 14v7h7m-7 0 7-7',
    play:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM10 8l6 4-6 4Z',
    retry:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
    clock:'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 2h4m-2 0v3m6 2 2-2m-8 4v5l3 2',
    help:'M9 18h6m-5 3h4m-5-6c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7',
    hidden:'M3 3l18 18M9 5q8-2 13 7l-3 4M6 6l-4 6q5 8 14 6m-7-8a3 3 0 0 0 5 4',
    pages:'M7 4h10v3H7ZM7 15h6m-6 3h5M6 5H4v16h16V5h-2M7 11h10',
    file:'M5 3h10l4 4v14H5ZM14 3v5h5M8 12h8m-8 4h6',
    calendar:'M4 5h16v16H4Zm4-3v6m8-6v6M4 10h16m-11 5 2 2 4-4',
    home:'m2 9 10-5 10 5-10 5L2 9Zm4 3v5q6 4 12 0v-5m3-2v7',
    sound:'M3 9h4l5-5v16l-5-5H3Zm13 0q3 3 0 6m3-9q6 6 0 12',
    dot:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
    image:'M3 4h18v16H3ZM4 18l6-6 3 3 3-3 5 5M16 8h.1'
  };
  const icon=(id,size=19)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
  const pad=i=>String(i).padStart(2,'0');
  const mmss=sec=>pad(Math.floor(sec/60))+':'+pad(sec%60);
  const fileIcon=k=>'<span class="pt-file pt-'+software(k)+'" aria-hidden="true"><b>'+({word:'W',excel:'X',ppt:'P'})[software(k)]+'</b></span>';
  const btn=(act,html,cls='',props='')=>'<button type="button" class="pt-button '+cls+'" data-action="'+act+'" '+props+'>'+html+'</button>';
  const link=(url,html,cls='',more='')=>'<a class="pt-button '+cls+'" href="'+esc(url)+'" '+more+'>'+html+'</a>';
  const pop=(url,html,cls)=>link(url,html,cls,'target="_blank" rel="noopener noreferrer"');
  const imageLink=(src,label,caption='查看原图')=>btn('picture',icon('zoom',16)+caption,'pt-small','data-image="'+esc(src)+'" data-label="'+esc(label)+'"');
  const route=(q,mode='learn')=>'#train/'+key(q)+'/'+mode;
  const find=(k,n)=>list.find(q=>q.kind===k&&String(q.n)===String(n));
  const get=selector=>host.querySelector(selector);
  const records=new Map(),work=new Map(),last=new Map();
  let q,mode,step=0,unavailable=false,notice='',timer=null,active=false;
  const self=()=>work.get(key(q));
  const video=()=>d.topics[q.source?.sec]?.video;
  const chapter=()=>q.kind==='word'?'第 37 课':d.topics[q.source.sec].title;
  const sourcePage=t=>t.kind==='word'?'#word':t.kind==='method'?'#steps/'+t.source.sec+'/'+t.source.id:'#'+key(t);
  const questionName=t=>t.method?'第 '+t.n+' 条':t.kind==='ppt'?t.n:'第 '+t.n+' 题';
  function loadRecords(){
    try{
      cursor=null;
      if(paper){
        try{
          const value=JSON.parse(localStorage.getItem(paper.last));
          if(paper.valid(paper.cursor,value))cursor=value;
        }catch(e){if(!(e instanceof SyntaxError))throw e}
      }
      for(const t of list){
        if(pending.has(key(t)))continue;
        let entry;
        try{entry=clean(JSON.parse(localStorage.getItem(ns+key(t))),t)}
        catch(err){if(!(err instanceof SyntaxError))throw err}
        if(entry)records.set(key(t),entry);else records.delete(key(t));
      }
      unavailable=pending.size>0;
    }catch{unavailable=true}
  }
  function orderedDue(){
    return rounds?rounds.due(day(),Object.fromEntries(records)).map(k=>exercises.get(k)):
      queued().filter(t=>records.get(key(t)).next<=day());
  }
  function nextStep(wasPending){
    const inQueue=queueOrigin?.id===key(q);
    if(wasPending||inQueue){
      const next=orderedDue().find(t=>t!==q&&(!inQueue||queueOrigin.filter!=='wrong'||records.get(key(t)).missed.length));
      if(next)return {target:next,review:true};
      if(inQueue)return {review:true};
    }
    const group=all[q.kind],pos=group.indexOf(q);
    const next=group.slice(pos+1).concat(group.slice(0,pos)).find(t=>!records.has(key(t)));
    return {target:next||group[pos+1]||group[0],review:false};
  }
  function saveRecord(repeat){
    const wasPending=!!records.get(key(q))?.next;
    const r={date:day(),next:repeat?day(new Date(),1):null,missed:[...self().missed]};
    records.set(key(q),r);
    followUp=nextStep(wasPending);
    try{
      localStorage.setItem(ns+key(q),JSON.stringify(r));pending.delete(key(q));unavailable=pending.size>0;
      const next=followUp.target;
      remember(next&&(followUp.review||!repeat)?next:q,'write');
      root.dispatchEvent(new Event('qike:change'));
    }catch{pending.add(key(q));unavailable=true}
    notice=r.next?'已放入明天的重练清单。':'已核对这道题。';
    if(pending.has(key(q))){notice='本机存储不可用。记录只在当前页面有效。';root.dispatchEvent(new Event('qike:change'))}
    paint(false,'#pt-notice');
  }
  function queued(){
    return list.filter(t=>records.get(key(t))?.next).sort((a,b)=>{
      const x=records.get(key(a)),y=records.get(key(b));
      return x.next.localeCompare(y.next)||y.missed.length-x.missed.length;
    });
  }
  const navRow=t=>{
    const r=records.get(key(t));
    const tag=!r?'':r.next?'<span class="pt-remind" aria-label="待重练">'+icon('retry',15)+'</span>':'<span class="pt-done" aria-label="已核对">'+icon('check',16)+'</span>';
    return '<a class="pt-q" href="'+route(t,mode==='write'?'write':'learn')+'"'+(q===t?' aria-current="page"':'')+'><span>'+pad(t.n)+'</span><b>'+esc(t.title)+'</b>'+tag+'</a>';
  };
  function sidebar(){
    const items=all[q.kind],count=items.filter(t=>records.has(key(t))).length;
    const future=queued(),due=future.filter(t=>records.get(key(t)).next<=day()).length;
    const groups=[...new Set(items.map(t=>t.group))];
    const k=software(q.kind),mix=k==='word'?'':'<nav aria-label="训练内容" class="pt-bank">'+
      [k,k==='ppt'?'method':'ops'].map(b=>{
        const counterpart=b==='ops'&&q.kind==='excel'?find(b,q.source.op.slice(1)):b==='method'&&q.kind==='ppt'?find(b,q.source.refs[0]):null;
        const choose=b===q.kind?q:counterpart||last.get(b)||find(b,start[b]);
        const label=b===k?(k==='ppt'?'阶段卷':'纸笔题'):'默写模板';
        return '<a href="'+route(choose,mode==='write'?'write':'learn')+'"'+(b===q.kind?' aria-current="page"':'')+'>'+label+' <span>'+all[b].length+'</span></a>';
      }).join('')+'</nav>';
    return '<div class="pt-sidehead"><div class="pt-navtitle">'+icon('list',20)+'练习目录'+btn('closeMenu',icon('close'),'pt-dismiss','aria-label="关闭目录"')+'</div>'+
      '<nav class="pt-subjects" aria-label="选择软件">'+['word','excel','ppt'].map(k=>'<a href="'+route(last.get(k)||find(k,start[k]),mode==='write'?'write':'learn')+'" '+(k===software(q.kind)?'aria-current="page"':'')+'>'+fileIcon(k)+subject[k]+'</a>').join('')+'</nav>'+mix+
      '<div class="pt-progress"><span>已核对</span><b>'+count+' <span>/ '+items.length+(q.method?' 条':' 题')+'</span></b></div><div class="pt-meter"><i style="width:'+100*count/items.length+'%"></i></div></div>'+
      '<nav class="pt-toc" aria-label="本章练习">'+groups.map(g=>{
        const arr=items.filter(t=>t.group===g);
        return '<details'+(g===q.group?' open':'')+'><summary>'+icon('more',15)+'<span>'+esc(g)+'</span><small>'+arr.length+'</small></summary>'+arr.map(navRow).join('')+'</details>';
      }).join('')+
      '<div class="pt-morelinks">'+link(sourcePage(q),icon('book',17)+'原题与讲义')+
        (q.kind==='ppt'?link('#steps/'+q.source.sec,icon('pages',17)+'原网页 35 条方法'):q.kind==='excel'?link('#ops/'+(q.source.op||'v20').slice(1),icon('pages',17)+'原表 31 条命令'):'')+'</div></nav>'+
      '<div class="pt-review">'+btn('queue',icon('retry',19)+'重练清单 <strong>'+future.length+'</strong>','pt-queue')+
      (future.some(t=>records.get(key(t)).missed.length)?btn('wrong','只看错题 · '+future.filter(t=>records.get(key(t)).missed.length).length,'pt-onlywrong'):'')+
      (due?link('#handwrite/today','今日重练 · '+due+' 题'+icon('next',15),'pt-today-link'):'')+'</div>';
  }
  function printLink(){
    let src;
    if(q.kind==='word'&&q.n===1)src='../qike/打印试卷/13_68课实验记录单.pdf#page=23';
    if(q.kind==='ppt')src='print/questions.pdf#page=14';
    if(q.kind==='excel')src='print/questions.pdf#page='+d.pages[q.n].q;
    const html=icon('print',18)+'<span>打印答题纸</span>';
    return src?btn('paperOptions',html,'pt-print','data-book="'+esc(src)+'"'):btn('print',html,'pt-print');
  }
  const makeHeader=()=>'<header class="pt-header">'+
    '<a class="pt-brand" href="../qike/index.html"><img src="../qike/art/logo.svg" width="38" height="36" alt="">七科自习室</a>'+
    '<nav class="pt-crumb" aria-label="当前位置"><a href="../qike/index.html#/computer">计算机基础</a>'+icon('more',14)+'<b>操作题训练</b></nav>'+
    '<div class="pt-topright">'+printLink()+link('../qike/index.html#/lesson/'+q.unit+'/scene',icon('back',17)+'返回课堂','pt-return')+'</div></header>';
  function pager(){
    const items=all[q.kind],pos=items.indexOf(q);
    const make=(t,left)=>{
      const name=left?'上一题':'下一题';
      const text=left?icon('less',16)+'<span>'+name+'</span>':'<span>'+name+'</span>'+icon('more',16);
      const aria='aria-label="'+name+'"';
      return t?link(route(t,mode==='write'?'write':'learn'),text,'pt-page',aria):btn('none',text,'pt-page',aria+' disabled');
    };
    return '<nav class="pt-pager" aria-label="切换题目">'+make(items[pos-1],true)+make(items[pos+1],false)+'</nav>';
  }
  function modes(){
    return '<div class="pt-tabs"><nav aria-label="训练方式">'+[['learn','book','分步学'],['write','edit','自己写'],['check','checkList','对答案']].map(([k,i,t])=>
      link(route(q,k),icon(i,20)+t,'pt-tab',k===mode?'aria-current="step"':'')).join('')+'</nav>'+
      roundLink()+(mode==='write'?clockControl():'')+pager()+'</div>';
  }
  const digits=(val,n=4)=>String(Number(val.toFixed(n)));
  function sheet(){
    const is25=q.n===25,target=q.n===24?'F':is25?'G':'H';
    const fx=q.n===24?'=SUM(C3:E3)':is25?'=AVERAGE(C3:E3)':'=IF(C3>=60,"合格","不合格")';
    const guided=mode!=='write',full=mode==='check'||step===2,show=guided&&(mode==='check'||step>=1);
    const cols='ABCDEFGH'.slice(0,q.n===26?8:7).split(''),lastCol=cols.indexOf(target);
    function grade(row){
      const total=row[2]+row[3]+row[4];
      return q.n===24?total:is25?digits(total/3):(row[2]>=60?'合格':'不合格');
    }
    const th=(x,hit='')=>'<th scope="col" class="'+hit+'">'+x+'</th>';
    const tr=(row,i)=>{
      const num=i+1;
      let html='<tr><th scope="row" class="'+(i===2&&guided?'pt-focushead':'')+'">'+num+'</th>';
      for(let c=0;c<cols.length;c++){
        const end=q.n===26?2:4;
        const ref=guided&&i===2&&c>=2&&c<=end;
        const dest=guided&&c===lastCol&&i===2;
        const drag=guided&&is25&&c===lastCol&&i>2;
        const val=show&&(dest||drag&&full)?grade(row):row[c]??'';
        const styles=[i===1&&c<=4?'pt-colname':'',ref?'pt-ref':'',ref&&c===2?'pt-refl':'',ref&&c===end?'pt-refr':'',dest?'pt-dest':'',drag?'pt-drag':'',drag&&full?'pt-filled':''];
        html+='<td class="'+styles.join(' ').trim()+'">'+esc(val)+(dest&&is25?'<i aria-hidden="true"></i>':'')+'</td>';
      }
      return html+'</tr>';
    };
    return '<div class="pt-sheet'+(q.n===26?' pt-wide':'')+'">'+
      '<div class="pt-fx"><span>'+(guided?target+'3':'')+'</span><b aria-hidden="true">fx</b><code>'+(show?esc(fx):'')+'</code></div>'+
      '<table aria-label="原题成绩单"><thead><tr>'+th('<span class="pt-corner" aria-hidden="true"></span><span class="pt-sr">行号</span>')+cols.map(c=>th(c,c===target&&guided?'pt-focushead':'')).join('')+'</tr></thead><tbody>'+
      [['成绩单'],['姓名','性别','数学','语文','英语'],...scores].map(tr).join('')+'</tbody></table></div>'+
      (guided?'<div class="pt-legend"><span><i></i>'+(q.n===26?'数学成绩 C3':'三科成绩 C3:E3')+'</span><span><i></i>结果 '+target+'3</span>'+(is25?'<span><i></i>填充到 G8</span>':'')+'</div>':'');
  }
function slideStrip(){
    const x=q.source,second=q.n.startsWith('2'),target=({'1.1':0,'1.2':2,'1.3':1,'1.4':2,'2.2':1,'2.3':2})[q.n];
    const stem=x.stem?'<div class="pt-stem"><b>答</b>'+esc(x.stem).replace(/【(①|②)】/g,(_,mark)=>{
      const idx=mark==='①'?0:1;
      const reveal=mode==='check'||mode==='learn'&&idx<=step;
      return '<span class="pt-blank'+(reveal?' pt-reveal':'')+'">'+mark+(reveal?' '+esc(x.a[idx]):'')+'</span>';
    })+'</div>':'';
    return '<div class="pt-strip'+(second?' pt-second':'')+'">'+
      ['A','B','C'].map((label,i)=>'<figure class="'+(mode!=='write'&&(target===i||q.n==='2.1')?'pt-target':'')+'"><div><img src="'+x.photo+'" alt="原卷'+esc(q.group)+'，幻灯片 '+label+'"></div><figcaption>幻灯片 '+label+'</figcaption></figure>').join('')+'</div>'+stem;
  }
  function documentDiagram(){
    const guide=mode!=='write';
    if(q.n===1){
      const names=['封面','目录','目录','正文','正文','正文','正文','正文'];
      return '<div class="pt-papers" aria-label="文档排版示意">'+names.map((name,i)=>{
        const num=['','i','ii',1,2,3,4,5][i];
        return '<figure class="'+(guide&&(i===0||i===2)?'pt-break':'')+(i===5?' pt-ask':'')+'"><div><b>'+name+'</b><i></i><i></i><i></i><strong>'+(guide&&(mode==='check'||step>=2)?num:i===5?'?':'')+'</strong></div><figcaption>第 '+(i+1)+' 页</figcaption></figure>';
      }).join('')+'</div>';
    }
    if(q.n<=3)return '<div class="pt-outline"><h3>活动计划</h3>'+['准备工作','报名方式','日程安排'].map((t,i)=>'<div'+(guide&&q.n===2&&i===1?' class="pt-nested"':'')+'><span>'+t+'</span><i></i>'+(guide?'标题 '+(i===1&&q.n===2?'2':'1'):'')+'</div>').join('')+'</div>';
    if(q.n<=5)return '<div class="pt-papers pt-landscape">'+['封面','宽表','正文'].map((name,i)=>'<figure class="'+(guide&&i===(q.n===4?1:0)?'pt-rotated':'')+'"><div><b>'+name+'</b><i></i><i></i><i></i></div><figcaption>第 '+(i+1)+' 页</figcaption></figure>').join('')+'</div>';
    return '<div class="pt-cardpaper"><strong>'+(q.n===6?'借阅证':'座位卡')+'</strong><div>'+(guide?(q.n===6?'«姓名»':'«学号»'):'　')+'</div><div>'+(guide?(q.n===6?'«学号»':'«姓名»'):'　')+'</div></div>';
  }
  // 按原答选一条完整路径。其余可接受的方法仍可在原图中核对。
  function pathGuide(){
    if(q.method||mode!=='learn'||q.objective||q.kind==='excel'&&q.n>=24)return '';
    if(q.kind==='excel'&&[4,5,23].includes(q.n)){
      const r=q.n===5?['地区','求和','铅笔、钢笔、圆珠笔']:['性别','平均值',q.n===4?'计算机成绩':'各科成绩'];
      const pick=q.n===23?(step===3?-1:-2):step;
      return '<div class="pt-path"><strong>分类汇总的三个设置</strong><dl>'+['分类字段','汇总方式','选定汇总项'].map((v,i)=>'<div class="'+(pick===i||pick===-1?'pt-highlight':'')+'"><dt>'+v+'</dt><dd>'+r[i]+'</dd></div>').join('')+'</dl></div>';
    }
    const fields='邮件|选择收件人|插入合并域|预览结果|完成并合并',toc='开始|样式|标题级别|更新整个目录';
    const seq={
      word:{1:'布局|分隔符|下一页分节符|取消页脚链接|设置页码格式',2:toc,3:toc,4:'分节|定位宽表页|布局|纸张方向|横向',5:'分节|定位封面|布局|纸张方向|横向',6:fields,7:fields},
      excel:{
        1:'右击 Sheet1 标签|重命名|成绩单|回车',
        2:'E3:E8|设置单元格格式|数字|小数位数 2',
        3:'A2:E2|开始|字体|填充颜色|红色',
        6:'右击工作表标签|重命名|输入新名称|回车',
        7:'右击工作表标签|移动或复制|指定位置|建立副本',
        8:'选区|设置单元格格式|相应选项卡|参数',
        9:'选区|开始|样式|单元格样式',
        10:'选区|开始|样式|条件格式|突出显示单元格规则',
        11:'选首格|输入公式|回车|重新选首格|拖动填充柄',
        12:'数据|排序和筛选|排序|设置关键字与次序',
        13:'数据|排序和筛选|筛选|字段箭头|条件',
        14:'数据|数据工具|数据验证|允许',
        15:'选类别列|按住 Ctrl 另选数值列|插入|图表',
        16:'选择位置|插入|迷你图|类型|数据范围',
        22:'B2 中的 =A1+$A$1|右移一列，下移一行|C3 中的 =B2+$A$1'
      },
      ppt:{'1.4':'选中 C 中的图片|动画|添加动画|进入|擦除|效果选项|自左侧','2.4':'幻灯片放映|设置|设置幻灯片放映|放映类型|观众自行浏览（窗口）'}
    }[q.kind][q.n];
    return seq?'<div class="pt-path"><strong>'+(q.kind==='excel'&&q.n===22?'引用变化示例':'操作顺序')+'</strong><div>'+seq.split('|').map(t=>'<span>'+esc(t)+'</span>').join(icon('more',13))+'</div></div>':'';
  }
  function figure(){
    if(q.method){
      if(mode==='write')return '<div class="pt-padnote">'+icon('edit',21)+'<span>在纸上默写完整过程，写好再打开原方法。</span></div>';
      const paths=q.steps.map((a,j)=>'<li class="'+(j===step&&mode==='learn'?'pt-now':'')+'"><b>'+pad(j+1)+'</b><div>'+
        q.flow.slice(q.offsets[j],q.offsets[j+1]).map(t=>'<span>'+esc(t)+'</span>').join(icon('more',15))+'</div></li>').join('');
      return '<ol class="pt-flow">'+paths+'</ol>';
    }
    if(q.kind==='ppt')return slideStrip();
    if(q.kind==='word')return documentDiagram();
    if(q.n>=24)return sheet();
    return '<div class="pt-original"><img src="'+q.source.q+'" alt="第 '+q.n+' 题原图'+(q.objective?'，含原题选项':'')+'"></div>';
  }
  function supplementary(){
    const x=q.source,arr=[link(sourcePage(q),icon('book',17)+(q.kind==='word'?'原课材料':'原题与讲义'))];
    if(q.method){
      if(q.kind==='ops')arr.push(link(x.url,icon('play',17)+'原 HTML 跟练'),link(x.video,icon('sound',17)+'同考点视频'));
      const related=q.kind==='ops'?d.excel.filter(t=>t.op===x.id):d.paper.filter(t=>t.refs.includes(x.n));
      if(related.length){
        const item=related[0],ref=item.no||item.n;
        arr.push(link('#train/'+software(q.kind)+'/'+ref+'/write',icon('edit',16)+'练对应纸题'));
      }
    }else if(q.kind==='excel'){
      arr.unshift(btn('video',icon('play',18)+'看讲解 <time>'+mmss(q.clip)+'</time>','pt-video'));
      const op=d.ops.find(t=>t.id===x.op);
      if(op)arr.push(link('#ops/'+op.n,icon('pages',16)+'查操作路径'));
    }else if(q.kind==='ppt'){
      arr.push(link('#steps/'+x.sec+(x.refs.length?'/p'+x.refs[0]:''),icon('pages',16)+'查 '+x.sec+' 方法'));
    }else if(x)arr.push(link(x.link,icon('play',18)+'回原课实操'));
    else arr.push(pop('../qike/打印试卷/13_68课实验记录单.pdf#page=23',icon('file',16)+'记录单第 23 页'));
    return '<div class="pt-resources">'+arr.join('')+'</div>';
  }
  function material(inRound=false){
    let title=q.method?(mode==='write'?'默写要求':'原网页操作顺序'):q.kind==='word'?(q.n===1?'文档页序':'原课任务示意'):q.kind==='ppt'?q.group:q.n>=24?'成绩单':q.source.type+'原图';
    let source=q.method?chapter():q.kind==='word'?(q.n===1?'实验记录单 · 第 23 页':'按第 37 课实操整理'):q.kind==='ppt'?'阶段测试（五） · 第五大题':'第 4 章 · '+q.source.type;
    let extra=q.method||q.kind==='word'?'':imageLink(q.kind==='ppt'?q.source.photo:q.source.q,'原题 · '+q.title,q.kind==='ppt'?'看原卷':'看原图');
    let prompt=esc(q.prompt);
    if(mode!=='write'&&q.kind==='excel'&&q.n>=24)prompt=prompt.replace(/\b[FGH][38]\b/g,'<b>$&</b>');
    const tag=q.kind==='ppt'?q.type+' · '+q.source.pt+' 分':q.type;
    const title2=q.kind==='excel'&&q.objective?'阅读原题，'+(q.type==='判断'?'判断正误':'选择正确选项'):q.title;
    return '<section class="pt-question" aria-label="本题题面">'+
      '<div class="pt-line"><span class="pt-meta">'+questionName(q)+'</span><span class="pt-kind">'+tag+'</span><span class="pt-source">'+esc(source)+'</span></div>'+
      '<h1>'+esc(title2)+'</h1><p class="pt-prompt">'+prompt+'</p>'+
      '<div class="pt-figtitle">'+(q.kind==='excel'&&q.n>=24?fileIcon('excel'):icon(q.method?'pages':q.kind==='word'?'file':'image',17))+'<strong>'+esc(title)+'</strong>'+extra+'</div>'+
      '<div id="pt-figure" class="pt-figure">'+figure()+pathGuide()+'</div>'+
      (mode==='write'?'<div class="pt-hidden">'+icon('hidden',17)+'步骤和提示已隐藏</div>':inRound?'':supplementary())+'</section>';
  }
  function formatted(text){
    const re=/=(?:AVERAGE|SUM|IF)\([^)]+\)/g;
    return esc(text).replace(re,'<code>$&</code>');
  }
  function stepsPanel(){
    const items=q.steps.map(([title,answer,tip],i)=>{
      const on=i===step;
      return '<li class="'+(on?'pt-active':'')+'"><button type="button" class="pt-step" data-action="step" data-index="'+i+'" aria-expanded="'+on+'" aria-controls="pt-tip-'+i+'">'+
        '<span class="pt-num">'+(i+1)+'</span><span class="pt-text"><strong>'+esc(title)+'</strong><span class="pt-script">'+formatted(answer)+'</span></span>'+icon('down',16)+'</button>'+
        '<p id="pt-tip-'+i+'" class="pt-explain"'+(on?'':' hidden')+'>'+esc(tip)+'</p></li>';
    }).join('');
    const dots=q.steps.map(([title],i)=>btn('step',String(i+1),'pt-dot','aria-label="第 '+(i+1)+' 步，'+esc(title)+'" data-index="'+i+'"'+(i===step?' aria-current="step"':''))).join('');
    return '<div class="pt-subhead">'+icon('book',22)+'<h2>'+(q.source?.stem?'按空拆解':q.objective?'解题思路':'分步讲解')+'</h2><span>'+ (step+1)+' / '+q.steps.length+'</span><div class="pt-dots">'+dots+'</div></div>'+
      '<ol class="pt-steps">'+items+'</ol>'+
      '<div class="pt-bottom">'+(step<q.steps.length-1?btn('advance','下一步'+icon('next',17),'pt-primary pt-full'):'')+
        link(route(q,'write'),icon('edit',18)+'遮住步骤，自己写',step===q.steps.length-1?'pt-primary pt-full':'pt-secondary pt-full')+'</div>';
  }
  function clockSeconds(){
    const w=self();
    return Math.floor((w.elapsed+(w.since===null?0:Math.max(0,Date.now()-w.since)))/1000);
  }
  function clockControl(){
    return btn('clock',icon('clock',17)+'<time>'+mmss(clockSeconds())+'</time><span>'+(self().since===null?(self().elapsed?'继续':'开始计时'):'暂停')+'</span>','pt-clock');
  }
  function stopTimer(){
    clearInterval(timer);timer=null;
    const w=q&&self();
    if(w&&w.since!==null){w.elapsed+=Math.max(0,Date.now()-w.since);w.since=null}
  }
  function runTimer(){
    clearInterval(timer);
    if(self().since!==null)timer=setInterval(()=>{
      const show=get('.pt-clock time');if(show)show.textContent=mmss(clockSeconds());
    },500);
  }
  function toggleTimer(){
    if(self().since===null){remember(q,'write');self().since=Date.now();runTimer()}else stopTimer();
    get('.pt-clock').outerHTML=clockControl();get('.pt-clock').focus({preventScroll:true});
  }
  function writePanel(){
    const tips=q.source?.stem?'只写 ① 和 ② 两处的答案，按卷面顺序作答。':q.objective?'在纸上写下你的选项或判断。':'在纸上写完整步骤。写完后再看原答案。';
    const text=q.source?.stem?'① \n② ':q.objective?'我的答案…':'在这里写下你的操作步骤…';
    return '<div class="pt-subhead">'+icon('edit',22)+'<h2>独立作答</h2></div>'+
      '<p class="pt-guide">'+tips+'</p>'+
      '<details class="pt-draftbox"'+(self().draft||!matchMedia('(max-width:830px)').matches?' open':'')+'><summary class="pt-draftlabel">在屏幕上打草稿 <span>可不填</span></summary>'+
      '<textarea id="pt-draft" aria-label="我的草稿" aria-describedby="pt-private" spellcheck="false" maxlength="3000" autocomplete="off" placeholder="'+text+'">'+esc(self().draft)+'</textarea>'+
      '<p id="pt-private">草稿只在当前页面保留，刷新后清空。</p></details>'+
      '<div class="pt-bottom">'+link(route(q,'check'),'写完了，对答案'+icon('next',17),'pt-primary pt-full')+link(route(q),'再看一遍讲解','pt-soft pt-full')+'</div>';
  }
function answerEvidence(){
    if(q.method)return '<div class="pt-answer"><div class="pt-figtitle"><strong>核对提醒</strong>'+link(sourcePage(q),icon('file',15)+'打开原方法','pt-small')+'</div><p>'+esc(q.tip)+'</p></div>';
    if(q.kind==='excel')return '<div class="pt-answer"><div class="pt-figtitle"><strong>原答案</strong>'+imageLink(q.source.a,'原答案 · '+q.title,'放大原答')+'</div><img src="'+q.source.a+'" alt="讲义原答，文字要点见核对清单"></div>';
    if(q.kind==='ppt'){
      const a=q.source.a;
      return '<div class="pt-answer"><div class="pt-figtitle"><strong>原卷参考</strong>'+pop('print/answers.pdf#page=7',icon('file',15)+'核对册第 7 页','pt-small')+'</div>'+
        '<p>'+esc(Array.isArray(a)?'① '+a[0]+'　 ② '+a[1]:a)+'</p></div>';
    }
    return '<div class="pt-answer">'+(q.n===1?pop('../qike/打印试卷/14_68课评分参考.pdf#page=23',icon('file',17)+'打开评分参考第 23 页'):link(q.source.link,icon('book',17)+'回原课验证结果'))+'</div>';
  }
  function checkFooter(){
    const cnt=self().missed.size;
    if(notice){
      const next=followUp?.target,review=followUp?.review;
      const forward=next?link(route(next,'write'),(review?'下一道到期题':'继续练下一题')+icon('next',17),
        'pt-primary pt-full',review?'data-repeat="next"':''):btn('queue','查看重练清单','pt-primary pt-full');
      return '<p class="pt-success" role="status" id="pt-notice" tabindex="-1">'+icon('check',18)+esc(notice)+'</p>'+
        forward+
        btn('redo',icon('retry',16)+'马上重写这题','pt-secondary pt-full');
    }
    return btn(cnt?'later':'done',cnt?'记下 '+cnt+' 项，明天重练':icon('tick',18)+'都写对了','pt-primary pt-full')+
      (cnt?btn('redo','现在重新写','pt-soft pt-full'):btn('later',icon('calendar',16)+'明天再练一次','pt-soft pt-full'));
  }
  function checkPanel(){
    const recent=records.get(key(q)),spent=clockSeconds();
    const main=rounds?rounds.steps(key(q))[0]:({17:2,18:1,19:1,20:0,21:1})[q.n];
    return '<div class="pt-subhead">'+icon('checkList',22)+'<h2>逐项核对</h2>'+(spent?'<span>用时 '+mmss(spent)+'</span>':'')+'</div>'+
      '<p class="pt-guide">'+(q.objective?'只核对卷面要求的选项或判断。答错了就勾选这一项。':'对照纸上答案，勾出漏写或写错的部分。')+'</p>'+
      '<div class="pt-list">'+q.steps.map(([title,answer,tip],i)=>{
        if(q.objective&&i!==main)return '';
        const miss=self().missed.has(i);
        return '<label class="pt-mark"><input type="checkbox" data-miss="'+i+'" '+(miss?'checked':'')+'><span><strong>'+esc(q.objective?'卷面答案':title)+'</strong><span>'+formatted(answer)+'</span><small'+(miss?'':' hidden')+'>'+esc(tip)+'</small></span></label>';
      }).join('')+'</div>'+
      (!notice&&recent?.missed.length?'<p class="pt-recent">上次漏了'+recent.missed.map(i=>'「'+esc(q.steps[i][0])+'」').join('、')+'</p>':'')+
      '<div class="pt-bottom" id="pt-result">'+checkFooter()+'</div>';
  }
  function readout(){
    const w=self();
    return (w.draft.trim()?'<section class="pt-compare"><h2>我的草稿</h2><p>'+esc(w.draft)+'</p></section>':'')+answerEvidence();
  }
  function infoLine(){
    if(unavailable)return '本机存储不可用，核对记录只在当前页面有效。';
    if(mode==='check')return '自主核对，不计入成绩。开启云同步后可换设备重练。';
    if(mode==='write')return '按纸笔考试练习，可自行计时。';
    if(q.method)return '按原网页练方法，具体作答以卷面给出的对象和参数为准。';
    if(q.kind==='word')return '按站内练习整理。实际命令可在 Word 2016 中核对。';
    if(q.kind==='excel'&&q.n>=6&&q.n<=16)return '原模板未给具体数值时，只默写操作方法。';
    return '按原题练习，在自己的 Office 2016 中可复核操作。';
  }
  function paint(newPage,focus){
    host.innerHTML='<a class="pt-skip" href="#pt-main" data-action="skip">跳到题目</a>'+makeHeader()+
      '<div class="pt-layout"><div class="pt-side">'+sidebar()+'</div>'+
      '<main id="pt-main" tabindex="-1"><div class="pt-topline">'+btn('menu',icon('list',17)+'目录','pt-menu')+
      '<span>'+fileIcon(q.kind)+subject[q.kind]+' <em>/</em> '+esc(chapter())+'</span>'+roundLink()+'</div>'+
      modes()+'<div class="pt-stage pt-'+mode+'"><div class="pt-content'+(q.kind==='word'&&mode==='learn'?' pt-hold':'')+'">'+material()+(mode==='check'?readout():'')+
      '<div class="pt-printlines" aria-hidden="true"></div></div>'+
      '<section id="pt-right" class="pt-panel" aria-label="学习与练习">'+(mode==='learn'?stepsPanel():mode==='write'?writePanel():checkPanel())+'</section></div>'+
      '<div class="pt-info">'+icon('help',16)+esc(infoLine())+'</div></main></div>'+
      '<dialog class="pt-popup" aria-labelledby="pt-pop-title"></dialog>';
    cloud?.mount();
    document.title=q.title+' · '+subject[q.kind]+' 操作题训练 · 七科自习室';
    if(newPage){get('#pt-main').focus({preventScroll:true});window.scrollTo(0,0)}
    const toc=get('.pt-toc'),el=toc.querySelector('[aria-current]');
    if(el&&el.offsetHeight&&el.getBoundingClientRect().bottom>toc.getBoundingClientRect().bottom-24){
      toc.scrollTop+=el.getBoundingClientRect().top-toc.getBoundingClientRect().top-toc.clientHeight*.5;
    }
    if(focus)get(focus)?.focus();
  }
  function setStep(index,origin){
    if(index<0||index>=q.steps.length)return;
    step=index;
    remember(q,'learn',index);
    get('#pt-figure').innerHTML=figure()+pathGuide();
    get('#pt-right').innerHTML=stepsPanel();
    const mobile=matchMedia('(max-width:830px)').matches;
    const item=get('.pt-step[data-index="'+index+'"]');
    const focus=origin==='advance'?get('[data-action="advance"]')||get('#pt-right .pt-primary'):mobile?get('.pt-dot[aria-current]'):item;
    focus.focus({preventScroll:true});
    if(mobile){
      const fig=get('#pt-figure').getBoundingClientRect(),actions=get('.pt-bottom').getBoundingClientRect();
      if(fig.top<0||actions.bottom>innerHeight){
        window.scrollBy(0,Math.max(fig.top-16,actions.bottom-innerHeight+16));
      }
      return;
    }
    const rect=item.closest('li').getBoundingClientRect();
    if(rect.bottom>innerHeight-20||rect.top<83)item.scrollIntoView({block:'center'});
  }
  function openDialog(name,content,style=''){
    const dlg=get('.pt-popup');
    dlg.className='pt-popup '+style;
    dlg.innerHTML='<div class="pt-dlghead"><h2 id="pt-pop-title">'+esc(name)+'</h2>'+btn('dismiss',icon('close',21),'pt-x','aria-label="关闭"')+'</div>'+content;
    dlg.showModal();
    dlg.addEventListener('close',()=>{if(!dlg.open)dlg.replaceChildren()},{once:true});
    return dlg;
  }
  function renderQueue(focus=false){
    const allDue=queued(),wrong=allDue.filter(t=>records.get(key(t)).missed.length);
    const a=queueMode==='wrong'?wrong:allDue,today=day(),tomorrow=day(new Date(),1);
    const due=a.filter(t=>records.get(key(t)).next<=today).length;
    const body=a.map(t=>{
      const r=records.get(key(t)),date=r.next<today?'逾期 '+Math.round((Date.parse(today)-Date.parse(r.next))/86400000)+' 天':r.next===today?'今天':r.next===tomorrow?'明天':r.next;
      const reason=r.missed.length?'漏 '+r.missed.length+' 项':'主动重练';
      return '<a href="'+route(t,'write')+'" class="pt-task" data-repeat="1">'+fileIcon(t.kind)+'<span><b>'+esc(t.title)+'</b><small>'+subject[t.kind]+' · '+questionName(t)+' · '+reason+'</small></span><em>'+date+'</em>'+icon('more',15)+'</a>';
    }).join('');
    const target=get('.pt-queue-body');
    if(!target)return;
    const active=document.activeElement,previous=target.contains(active)?active.getAttribute('href'):null;
    const resume=cursor?list.find(t=>key(t)===cursor.id):null;
    const line=resume?'<a class="pt-resume" href="'+paper.route(cursor)+'">'+icon('next',17)+'<span>接着练 · '+subject[resume.kind]+' · '+esc(resume.title)+(cursor.mode==='learn'?' · 第 '+(cursor.step+1)+' 步':' · 自己写')+'</span></a>':'';
    target.innerHTML='<div class="pt-summary"><b>已核对 '+records.size+' / '+list.length+'</b>'+
      btn('filter','错题 '+wrong.length,'pt-filter','aria-pressed="'+(queueMode==='wrong')+'"')+'</div>'+line+
      (due?link('#handwrite/'+(queueMode==='wrong'?'due-wrong':'today'),'一起练已到期的 '+due+' 题'+icon('next',17),'pt-primary pt-full pt-group-due'):'')+
      '<p class="pt-queue-count" role="status">'+(!a.length?(queueMode==='wrong'?'当前没有未改正的错题。':'在「对答案」中标出漏项并保存，就会在这里看到重练安排。'):
        (queueMode==='wrong'?'未改正的错题 ':'待重练 ')+a.length+' 题，已到期 '+due+' 题。通过后移出清单。')+'</p>'+body+
      '<p class="pt-muted">'+(unavailable?'本机存储不可用，未保存的记录只在当前页面有效。':(cloud?.status()||'')+'按当前设备日期安排。')+'</p>';
    if(focus||active?.matches('[data-action="filter"]'))target.querySelector('button').focus({preventScroll:true});
    else if(previous)([...target.querySelectorAll('a')].find(a=>a.getAttribute('href')===previous)||target.querySelector('button')).focus({preventScroll:true});
  }
  function showQueue(filter='all'){
    loadRecords();queueMode=filter;
    openDialog('重练清单','<div class="pt-queue-body"></div>');
    renderQueue();
  }
  // Refresh only saved facts. Do not replace an editor, steal focus, restart
  // the stopwatch, reveal answers or discard an in-progress self-assessment.
  function refreshRecords(){
    if(!active)return;
    const prior=JSON.stringify(records.get(key(q)));
    loadRecords();
    for(const side of host.querySelectorAll('.pt-side,.pt-drawer[open]')){
      const tmp=document.createElement('div');tmp.innerHTML=sidebar();
      for(const selector of ['.pt-progress','.pt-meter','.pt-review']){
        const el=side.querySelector(selector);if(!el)continue;
        const old=el.contains(document.activeElement)?document.activeElement.dataset.action:null;
        el.innerHTML=tmp.querySelector(selector).innerHTML;
        if(old)(el.querySelector('[data-action="'+old+'"]')||el.querySelector('button'))?.focus({preventScroll:true});
      }
      const rows=tmp.querySelectorAll('.pt-q');
      side.querySelectorAll('.pt-q').forEach((node,i)=>{
        if(rows[i]&&node.innerHTML!==rows[i].innerHTML)node.innerHTML=rows[i].innerHTML;
      });
    }
    if(get('.pt-popup[open] .pt-queue-body'))renderQueue();
    const recent=records.get(key(q));
    if(mode==='check'&&prior!==JSON.stringify(recent)){
      get('.pt-recent')?.remove();
      if(notice){
        notice='';self().missed.clear();
        get('#pt-right').innerHTML=checkPanel();
      }else if(recent?.missed.length){
        const note=document.createElement('p');
        note.className='pt-recent';note.textContent='上次漏了'+recent.missed.map(i=>'「'+q.steps[i][0]+'」').join('、');
        get('#pt-result').before(note);
      }
    }
  }
  function watchDay(){
    clearTimeout(midnight);
    if(!active)return;
    const next=new Date();next.setHours(24,0,0,60);
    midnight=setTimeout(()=>{refreshRecords();watchDay()},Math.max(500,next.getTime()-Date.now()));
  }
  let refreshTimer;
  root.addEventListener('qike:applied',refreshRecords);
  root.addEventListener('storage',e=>{
    if(e.key===null||paper?.field(e.key)){
      clearTimeout(refreshTimer);refreshTimer=setTimeout(refreshRecords,45);
    }
  });
  root.addEventListener('focus',refreshRecords);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRecords()});
  function play(){
    if(q.kind!=='excel')return;
    const sec=q.source.sec,start=q.clip;
    const url='../../jsj/videos/'+sec;
    const dlg=openDialog(chapter()+' · '+mmss(start)+' 起',
      '<video controls playsinline preload="metadata" aria-label="本节原讲解" src="'+url+'.mp4?v=2#t='+start+'"><track kind="captions" srclang="zh" label="中文字幕" src="'+url+'.vtt" default></video>'+
      '<p role="status" class="pt-video-tip">定位到对应知识点。可以拖动进度条回看前后内容。</p>'+pop(video(),icon('play',17)+'去原课看完整视频'),'pt-player');
    const player=dlg.querySelector('video'),label=dlg.querySelector('.pt-video-tip');
    player.addEventListener('error',()=>{label.textContent='视频暂时无法播放。请检查网络，或打开原课视频。'});
    player.play().catch(()=>{if(!player.error&&dlg.open)label.textContent='请点播放按钮，或到原课查看视频。'});
  }
  function closeDialog(){
    const dlg=get('.pt-popup[open]');
    if(dlg){dlg.querySelector('video')?.pause();dlg.close()}
  }
  function enter(k,n,m){
    roundUI?.leave();
    stopTimer();closeDialog();
    const t=find(k,n);
    if(!t){
      const target=Object.hasOwn(start,k)?k:'excel';
      history.replaceState(null,'',route(find(target,start[target])));
      return enter(target,start[target],'learn');
    }
    if(q!==t)step=0;
    if(queueOrigin?.id!==key(t))queueOrigin=null;
    q=t;last.set(k,q);mode=m==='write'||m==='check'?m:'learn';
    const requested=location.hash.split('/')[4];
    if(mode==='learn'&&/^[1-9]\d?$/.test(requested)&&Number(requested)<=q.steps.length)step=Number(requested)-1;
    active=true;notice='';
    if(!work.has(key(q)))work.set(key(q),{draft:'',elapsed:0,since:null,missed:new Set()});
    document.body.classList.add('pt-on');host.hidden=false;
    loadRecords();paint(true);watchDay();
    if(mode==='write'&&(requested==='wrong'||requested==='queue')){
      history.replaceState(history.state,'',route(q,'write'));
      showQueue(requested==='wrong'?'wrong':'all');
    }
  }
  function leave(){
    roundUI?.leave();
    clearTimeout(midnight);
    if(!active)return;
    stopTimer();closeDialog();active=false;host.hidden=true;host.replaceChildren();document.body.classList.remove('pt-on');
  }
  function redo(t,resumeDraft=false){
    stopTimer();closeDialog();
    if(!resumeDraft||!work.get(key(t))?.draft)work.delete(key(t));
    remember(t,'write');
    if(location.hash===route(t,'write'))enter(t.kind,t.n,'write');
    else location.hash=route(t,'write');
  }
  host.addEventListener('input',ev=>{
    if(ev.target.id!=='pt-draft')return;
    if(!self().draft&&ev.target.value)remember(q,'write');
    self().draft=ev.target.value;
  });
  host.addEventListener('change',ev=>{
    const input=ev.target;
    if(!input.matches('[data-miss]'))return;
    const w=self(),i=Number(input.dataset.miss);
    if(input.checked)w.missed.add(i);else w.missed.delete(i);
    input.closest('label').querySelector('small').hidden=!input.checked;
    notice='';get('#pt-result').innerHTML=checkFooter();
  });
  host.addEventListener('click',ev=>{
    const el=ev.target.closest('button,a');if(!el)return;
    const action=el.dataset.action;
    if(!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey&&el.hash?.startsWith('#train/')&&!el.dataset.repeat){
      const [,kind,id,m,part]=el.hash.split('/'),t=find(kind,id);
      if(m==='learn'||m==='write')remember(t,m,m==='learn'&&/^[1-9]\d?$/.test(part)?Number(part)-1:t===q?step:0);
    }
    if(el.dataset.repeat){
      if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
      ev.preventDefault();ev.stopPropagation();
      const [,k,n]=el.hash.split('/'),t=find(k,n);
      if(!t)return;
      queueOrigin={id:key(t),filter:el.dataset.repeat==='next'?queueOrigin?.filter||'all':queueMode};
      redo(t,el.dataset.repeat==='next');return;
    }
    if(action==='skip'){ev.preventDefault();get('#pt-main').focus()}
    if(action==='menu')openDialog('练习目录',sidebar(),'pt-drawer');
    if(action==='dismiss'||action==='closeMenu')closeDialog();
    if(action==='queue'||action==='wrong'){closeDialog();showQueue(action==='wrong'?'wrong':'all')}
    if(action==='filter'){queueMode=queueMode==='all'?'wrong':'all';renderQueue(true)}
    if(action==='clock')toggleTimer();
    if(action==='step'){
      const index=Number(el.dataset.index);
      if(index===step&&el.matches('.pt-step')){
        const tip=get('#pt-tip-'+step);
        tip.hidden=!tip.hidden;el.setAttribute('aria-expanded',String(!tip.hidden));
      }else setStep(index,action);
    }
    if(action==='advance')setStep(step+1,action);
    if(action==='redo')redo(q);
    if(action==='done'||action==='later')saveRecord(action==='later');
    if(action==='video')play();
    if(action==='paperOptions')openDialog('打印答题纸',
      '<p>本题单独打印为一张空白答题纸，不带讲解、答案或草稿。</p>'+
      btn('print',icon('print',18)+'打印当前题','pt-primary pt-full')+
      pop(el.dataset.book,icon('file',17)+(q.kind==='word'?'打开原课记录单第 23 页':q.kind==='ppt'?'打开原卷答题区第 14 页':'打开原手写册第 '+d.pages[q.n].q+' 页'),'pt-full pt-soft'));
    if(action==='print'){closeDialog();window.print()}
  });
  root.addEventListener('pagehide',()=>{if(active){stopTimer();closeDialog()}});
  root.addEventListener('pageshow',event=>{
    if(event.persisted)refreshRecords();
    if(event.persisted&&active&&mode==='write'&&get('.pt-clock'))get('.pt-clock').outerHTML=clockControl();
  });
  // Single practice and whole paper share the same original figures, with
  // no revealed formula, answer, annotation, or in-progress draft in print.
  function renderItem(item,view,render){
    const old=[q,mode,step];
    try{q=item;mode=view;step=0;return render()}finally{[q,mode,step]=old}
  }
  function blankSheet(item,prefix=''){
    return renderItem(item,'write',()=>{
      const graph=q.method?'':figure();
      return '<p>'+esc(prefix)+'七科自习室　/　'+subject[q.kind]+' 操作题　/　'+esc(chapter())+'　/　'+questionName(q)+'</p>'+
        '<h2>'+esc(q.objective?'阅读原题，选择或判断':q.title)+'</h2><p class="pt-prompt">'+esc(q.prompt)+'</p>'+graph+
        '<h3>我的答案</h3><div class="pt-printlines">'+'<i></i>'.repeat(9)+'</div><p>自查　□ 已核对　　□ 还需重练　　　　　日期 __________</p>';
    });
  }
  root.addEventListener('beforeprint',()=>{
    if(!active)return;
    get('.pt-printpage')?.remove();
    const sheet=document.createElement('section');
    sheet.className='pt-printpage';sheet.innerHTML=blankSheet(q);
    host.append(sheet);
  });
  root.addEventListener('afterprint',()=>host.querySelectorAll('.pt-printpage').forEach(x=>x.remove()));
  function snapshot(){
    loadRecords();
    return {values:Object.fromEntries(records),unavailable};
  }
  // Compare with the record visible at the start of the check. A change in
  // another tab is shown to the student before anything can replace it.
  function saveChecked(t,record,expected){
    const id=key(t);
    if(pending.has(id))return 'pending';
    if(!paper?.valid(paper.prefix+id,record))return 'bad';
    try{
      if(localStorage.getItem(ns+id)!==expected)return 'changed';
      localStorage.setItem(ns+id,JSON.stringify(record));
    }catch{return 'storage'}
    records.set(id,record);
    root.dispatchEvent(new Event('qike:change'));
    return 'ok';
  }
  const roundUI=root.PaperRoundUI?.create({
    host,get,cloud,esc,icon,fileIcon,subject,route,pad,mmss,exercises,formatted,blankSheet,
    snapshot,saveChecked,remember,showQueue,openDialog,closeDialog,
    validRecord:(id,value)=>paper?.valid(paper.prefix+id,value),
    refreshQueue:()=>{loadRecords();renderQueue()},
    raw:id=>localStorage.getItem(ns+id),
    question:(t,checking)=>renderItem(t,checking?'check':'write',()=>material(true)+(checking?answerEvidence():'')),
    returnTo:item=>item?route(item,'write'):q?route(q,mode==='learn'?'learn':'write'):'#train/excel/25/learn'
  });
  function round(scope){
    if(!roundUI)return enter('excel','25','learn');
    if(active)leave();
    roundUI.enter(scope);
  }
  root.PaperDesk={enter,leave,showQueue,round,hasUnsaved:()=>pending.size>0};
})(window);
