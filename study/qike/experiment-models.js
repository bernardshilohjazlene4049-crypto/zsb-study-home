/* Seven interactive models. Display units are explicit. No network or exam state. */
(function(root){
 'use strict';
 const knob=(name,values,labels,unit='',slider=false)=>({name,values,labels:labels||values.map(x=>''+x+unit),slider});
 const labs=[
  [13,'slope','割线怎样变成切线','两个时刻靠得越近，测到的速度会变成多少？','导数 变化率 平均速度 瞬时速度 差商 极限 左右 斜率 切线',3,
   '小车沿直线运动，位置 s(t) = t² 米，时间用秒表示。固定 t = 2，把另一个时刻放在 2 + h。',
   '先把时间差调到 0.1，记下结果。再调到 −0.1，观察两侧的速度。',
   '先写分子和分母，再约去非零的 h，最后取极限。',[1],
   [knob('时间差 h',[-1,-0.5,-0.1,-0.01,0,0.01,0.1,0.5,1],null,' 秒',true)]],
  [26,'voice','谁检查了报告','同一件事换个主语，谓语还一样吗？','英语 主语 时态 语态 一致 单复数 被动语态 过去分词 be 动词',3,
   '李老师检查报告。用英语讲这件事，既能从老师说起，也能从报告说起。检查人不变，发生时间和报告数量可以变。',
   '切换到被动句，再把一份报告换成多份。看看动词里的哪一个词跟着变。',
   '圈出时间词，找主语中心词，再核对动作方向和谓语的数。',[1,'present','active'],
   [knob('报告数量',[1,2],['一份','两份']),knob('时间',['present','past'],['每周五','昨天']),knob('语态',['active','passive'],['主动','被动'])]],
  [34,'pixels','一张图占多大','颜色越多，文件就一定越大吗？','存储 位深 图像 分辨率 像素 字节 位 bit byte KiB 颜色',3,
   '同一幅图按固定的位深逐像素保存。只计算未压缩像素数据，不计文件头、调色板和行填充。1 B = 8 bit，1 KiB = 1024 B。',
   '固定画面尺寸，把位深从 4 调到 8。对比颜色上限和像素容量各变成几倍。',
   '先列像素数 × 每像素位数。把 bit 换成 B 后，再换算到题目要求的单位。',[640,480,4],
   [knob('宽度',[320,640,1024],null,' px'),knob('高度',[240,480,768],null,' px'),knob('每像素位数',[1,4,8,24],null,' 位')]],
  [54,'pointer','指针改了谁的值','改 p 和改 *p，哪一行会改写整数？','指针 地址 解引用 C语言 C 语言 内存 变量 对象 取址 运算符',4,
   '两个整数 x 和 y 初值分别为 3 和 7。指针 p 先指向 x，再执行一次赋值，最后通过 *p 修改所指的整数。',
   '先单步运行到第 2 步，再走一步。切换第二次指向，对比 x 和 y。',
   '每一行先画出 p 指向谁，再把 *p 换成那个变量，最后计算。',['y',2,1],
   [knob('第二次指向',['x','y'],['&x','&y']),knob('写入的增量',[-2,1,2,5],['−2','+1','+2','+5']),knob('执行到',[0,1,2,3],['初始','1 指向 x','2 赋地址','3 改值'])]],
  [62,'join','连接后多了几行','有人借了两本书，有人一本没借，该数几行？','SQL 数据库 左连接 内连接 COUNT NULL 空值 JOIN 多表 匹配 去重',4,
   '读者表有阿青、小禾、林林三人。小禾借了一本，林林没借。阿青的借阅本数可以调整。每本对应一条借阅，借阅号均非空。',
   '把阿青的本数调到 0，再切换连接方式。对照结果表，找出被保留的空行。',
   '先按关联键逐人展开，再数行。COUNT(列) 只数这一列里非空的值。',['left',2],
   [knob('连接方式',['inner','left'],['INNER JOIN','LEFT JOIN']),knob('阿青借阅',[0,1,2,3],null,' 本')]],
  [74,'subnet','地址落在哪一段','同一个地址，换了前缀还属于同一个子网吗？','子网 前缀 网络地址 广播地址 边界 IPv4 CIDR 地址块 掩码 主机数',4,
   '在示例网段 192.0.2.0/24 内划分普通 IPv4 子网。只看最后一个字节，网络和广播地址都不分配给主机。',
   '先比较 /26 和 /27 的边界，再把末段换成 64 或 95，判断能不能分给主机。',
   '算出块大小，找不超过目标的最大整块起点。下一块起点减一就是广播地址。',[27,72],
   [knob('前缀长度',[25,26,27,28,29,30],['/25','/26','/27','/28','/29','/30']),
    knob('地址末段',[0,31,32,63,64,65,71,72,73,78,79,80,94,95,96,127,128,191,254,255],null,'',true)]],
  [85,'wrap','第三本书为什么换行','只差 1 像素，会少放一本书吗？','网页设计 CSS Flex flex-wrap gap 行宽 换行 弹性布局 卡片 边界',3,
   '6 本等宽书在允许换行的弹性容器中排列。书卡不伸缩，标注的是外框宽度，外边距为 0。容器给出可用的内容宽度。',
   '保持书宽 140、间距 20，把容器宽度从 460 调到 459。观察第 3 本书。',
   '一行 n 本只有 n − 1 个间距。先算需要的宽度，再与容器内容宽度比较。',[460,140,20],
   [knob('容器宽度',Array.from({length:441},(_,i)=>300+i),null,' px',true),knob('每本书宽',[100,120,140,160],null,' px'),knob('水平间距',[0,10,20,30],null,' px')]]
 ];
 const experiments=labs.map(([id,slug,title,lead,aliases,minutes,scene,task,rule,defaults,knobs])=>
  ({id,slug,title,lead,aliases,minutes,scene,task,rule,defaults,knobs}));
 const extension=root.QikeWorkshop;
 const legacyPages=new Map(experiments.map((d,i)=>[d.id,i+1]));
 for(const d of experiments)d.legacyPage=legacyPages.get(d.id);
 if(extension){
  experiments.push(...extension.items.values());
  experiments.sort((a,b)=>extension.order.indexOf(a.id)-extension.order.indexOf(b.id));
 }
 const byId=new Map(experiments.map(d=>[d.id,d]));
 const spec=id=>byId.get(id);
 const validParams=(d,p)=>Array.isArray(p)&&p.length===d.knobs.length&&d.knobs.every((k,i)=>k.values.includes(p[i]));
 const clean=n=>+n.toFixed(5);
 const nice=n=>n.toLocaleString('en-US',{maximumFractionDigits:5});
 const format=(id,params)=>spec(id).knobs.map((k,i)=>k.labels[k.values.indexOf(params[i])]).join(' · ');
 function simulate(id,params){
  const d=spec(id);
  if(!d||!validParams(d,params))throw RangeError('不支持的实验条件');
  if(d.simulate)return d.simulate(params);
  const [a,b,c]=params;
  if(id===13){
   const h=a,t=clean(2+h),s=clean(t*t),slope=clean(4+h);
   return {h,t,s,slope,quotient:h?slope:null,
    headline:(h?'平均速度 ':'瞬时速度 ')+slope+' m/s',
    summary:h?(h>0?'从右侧靠近，平均速度略大于 4。':'从左侧靠近，平均速度小于 4。'):'h = 0 时差商无定义。两侧极限相同，切线斜率是 4。',
    trace:[['位置差 Δs',s+' − 4 = '+clean(s-4)+' m'],['时间差 Δt',t+' − 2 = '+h+' s'],
     [h?'区间平均速度':'原式不能直接除以 0',h?clean(s-4)+' ÷ ('+h+') = '+slope+' m/s':'lim (4 + h) = 4 m/s（h → 0）']]};
  }
  if(id===26){
   const plural=a===2,past=b==='past',passive=c==='passive',obj='report'+(plural?'s':'');
   const be=past?(plural?'were':'was'):(plural?'are':'is');
   const tiles=passive?['The '+obj,be+' checked','by Ms Li']:['Ms Li',past?'checked':'checks','the '+obj];
   tiles.push((past?'yesterday':'every Friday')+'.');
   return {tiles,passive,plural,past,sentence:tiles.join(' '),
    headline:tiles[1],summary:passive?'主语是报告，承受检查。be 的形式取决于报告数量和时间，checked 不变。':'主语一直是李老师。报告的数量不改变主动句谓语。',
    trace:[['时间线索',past?'yesterday → 一般过去时':'every Friday → 一般现在时'],['主语中心词',passive?obj+(plural?'（复数）':'（单数）'):'Ms Li（第三人称单数）'],
     ['谓语',passive?be+' + checked（过去分词）':past?'checked（过去式）':'checks（第三人称单数）']]};
  }
  if(id===34){
   const pixels=a*b,bits=pixels*c,bytes=bits/8,kib=bytes/1024,colors=2**c;
   return {pixels,bits,bytes,kib,colors,headline:nice(kib)+' KiB',summary:'最多表示 '+nice(colors)+' 种颜色。容量由像素总数和位深决定，与实际用了几种颜色无关。',
    trace:[['像素数',a+' × '+b+' = '+nice(pixels)],['总位数',nice(pixels)+' × '+c+' = '+nice(bits)+' bit'],
     ['字节与容量',nice(bits)+' ÷ 8 = '+nice(bytes)+' B = '+nice(kib)+' KiB']]};
  }
  if(id===54){
   const target=c===0?null:c===1?'x':a,x=3+(c===3&&a==='x'?b:0),y=7+(c===3&&a==='y'?b:0);
   const lines=['int x = 3, y = 7;','int *p = &x;','p = &'+a+';','*p += '+(b<0?'('+b+')':b)+';'];
   return {target,x,y,lines,step:c,headline:'x = '+x+'，y = '+y,
    summary:['只有两个整数，还没有声明 p。','p 保存 x 的地址。声明中的 * 表示这是指针。','这一步给 p 赋地址，x 和 y 的值保持不变。',
     '写入 *p 就是写入 '+a+'，p 存的地址保持不变。'][c],
    trace:[['执行语句',lines[c]],['p 保存的地址',target?'&'+target:'尚未声明'],['此刻读取 *p',target?target+' 的值 '+(target==='x'?x:y):'还不能读取']]};
  }
  if(id===62){
   const left=a==='left',readers=['阿青','小禾','林林'],loans=Array.from({length:b},(_,i)=>['阿青','A'+(i+1)]).concat([['小禾','B1']]);
   const rows=readers.flatMap(name=>{
    const found=loans.filter(l=>l[0]===name);
    return found.length?found:left?[[name,null]]:[];
   });
   const countId=rows.filter(r=>r[1]!==null).length,countStar=rows.length;
   return {readers,loans,rows,left,countId,countStar,headline:countStar+' 行 · '+countId+' 条借阅',
    summary:left?'左表的每个人都保留。没有借阅的人补一行 NULL，COUNT(借阅号) 会跳过它。':'只保留两表匹配的记录。每本书对应一行，没有借阅的人不在结果里。',
    trace:[['按人展开',readers.map(name=>name+' '+rows.filter(r=>r[0]===name).length+' 行').join('，')],
     ['COUNT(*)',countStar+' 行'],['COUNT(b.loan_id)',countStar+' − '+(countStar-countId)+' = '+countId+' 条']]};
  }
  if(id===74){
   const size=2**(32-a),low=Math.floor(b/size)*size,high=low+size-1,usable=size-2;
   const kind=b===low?'网络地址':b===high?'广播地址':'可用主机';
   return {size,low,high,usable,kind,headline:'192.0.2.'+low+'/'+a,
    summary:'末段 '+b+' 属于 '+low+'～'+high+'，是'+kind+'。本块可分给主机的末段为 '+(low+1)+'～'+(high-1)+'。',
    trace:[['块大小','2^('+ (32-a) +') = '+size+' 个地址'],['网络起点','⌊'+b+' ÷ '+size+'⌋ × '+size+' = '+low],
     ['广播地址末段',low+' + '+size+' − 1 = '+high],['可用主机数',size+' − 2 = '+usable]]};
  }
  const columns=Math.min(6,Math.floor((a+c)/(b+c))),lines=Math.ceil(6/columns);
  const used=columns*b+(columns-1)*c,next=used+c+b;
  return {columns,lines,used,next,headline:'首行 '+columns+' 本 · 共 '+lines+' 行',
   summary:columns===6?'6 本书都已排下，首行还剩 '+(a-used)+' px。':
    '再放一本需 '+next+' px，还差 '+(next-a)+' px。换行后，行首不留水平间距。',
   trace:[['首行用宽',columns+' × '+b+' + '+(columns-1)+' × '+c+' = '+used+' px'],['剩余空间',a+' − '+used+' = '+(a-used)+' px'],
    ['总行数','⌈6 ÷ '+columns+'⌉ = '+lines]]};
 }
 /* Keep the answer-bearing examples out of the exam bank and the global search index.
    Round -1 is the prediction. Later rounds vary the situation as well as option order. */
 function question(id,n){
  const extended=spec(id)?.question;
  if(extended)return extended(n);
  const prediction=n===-1, i=prediction?0:n%5;
  function choose(stem,correct,why,bad,whyBad,other,whyOther){
   const options=[{text:String(correct),right:true,feedback:why},{text:String(bad),right:false,feedback:whyBad},
    {text:String(other),right:false,feedback:whyOther}];
   const offset=(id+n+3)%3;
   return {stem,options:options.slice(offset).concat(options.slice(0,offset))};
  }
  if(id===13){
   if(prediction)return choose('从第 2 秒到第 3 秒，平均速度是多少？','5 m/s','位移差是 9 − 4 = 5 米，时间差为 1 秒。','4 m/s','4 是第 2 秒这一时刻的瞬时速度，题目问整段。','9 m/s','9 是末位置。求速度要先减去初位置，再除以时间差。');
   const t=[3,4,5,6,8][i],h=[0.1,-0.5,0.2,-0.1,0.5][i],end=clean(t+h),ans=clean(2*t+h);
   return choose('另一次观测中，s(t) = t² 米。取 t = '+t+' 与 t = '+end+' 两个时刻，求这段的平均速度。',ans+' m/s',
    '用平方差公式约去时间差，剩下两时刻之和 '+t+' + '+end+' = '+ans+'。',2*t+' m/s','这是前一个给定时刻的瞬时速度。两个时刻仍然不同，先计算差商。',clean(end*end-t*t)+' m/s','只算了位置差。还要除以同方向的时间差，两个差的顺序必须一致。');
  }
  if(id===26){
   if(prediction)return choose('The reports ___ by Ms Li every Friday. 空格里填什么？','are checked','reports 是复数，又是动作承受者。一般现在时用 are checked。','is checked','被动语态选对了，但 reports 是复数，be 不能用 is。','check','报告承受检查。主动形式会让报告变成检查人。');
   const [subject,time,verb,done,many,past]=[
    ['The windows','yesterday','clean','cleaned',true,true],
    ['The bridge','every spring','inspect','inspected',false,false],
    ['The book','last month','publish','published',false,true],
    ['The letters','every morning','collect','collected',true,false],
    ['The rooms','last night','lock','locked',true,true]
   ][i],be=past?(many?'were':'was'):(many?'are':'is'),wrong=past?(many?'was':'were'):(many?'is':'are');
   return choose(subject+' ___ '+time+'. 主语承受动作，填入 '+verb+' 的正确形式。',be+' '+done,
    '时间词 '+time+' 指向'+(past?'过去':'经常发生的动作')+'，主语为'+(many?'复数':'单数')+'，用 '+be+' + '+done+'。',
    wrong+' '+done,'动作方向对了，但 be 要和句首主语的数保持一致。',(past?(many?'are':'is'):(many?'were':'was'))+' '+done,
    '数没有问题。再看 '+time+'，据此判断该用哪一种时态。');
  }
  if(id===34){
   if(prediction)return choose('尺寸不动，位深从 4 位改成 8 位。像素数据的容量是原来的几倍？','2 倍','每个像素原占 4 位，现在占 8 位，8 ÷ 4 = 2。','16 倍','这是可表示颜色数量的倍数。容量只看每像素要用几位。','8 倍','8 是新的位深。要问倍数，需先除以原来的 4 位。');
   const [w,h,b]=[[800,600,16],[512,512,8],[640,400,4],[1024,512,24],[128,128,1]][i],k=w*h*b/8192;
   return choose('一幅 '+w+' × '+h+' 的图像，每像素 '+b+' 位。只计未压缩像素数据，需要多少 KiB？',nice(k)+' KiB',
    w+' × '+h+' × '+b+' ÷ 8 ÷ 1024 = '+nice(k)+' KiB。',nice(k*8)+' KiB','乘积的单位是 bit。漏掉了 bit 换成 B 时的除以 8。',nice(k*1024)+' KiB','这一步的结果仍是字节。题目要 KiB，还要除以 1024。');
  }
  if(id===54){
   if(prediction)return choose('依次执行 int *p = &x; p = &y; *p += 2; 结束后两个整数分别是多少？','x = 3，y = 9','第二条语句已让 p 指向 y，最后只有 y 增加 2。','x = 5，y = 7','你沿用了最初的指向。再读 p = &y 这一行。','x = 5，y = 9','一个指针在这一步只有一个目标，不会同时改两个整数。');
   const [x,y,t,inc]=[[6,8,'x',3],[4,2,'y',4],[7,10,'y',5],[3,12,'x',1],[10,4,'x',6]][i];
   const pair=(a,b)=>'a = '+a+'，b = '+b;
   return choose('int a = '+x+', b = '+y+'; int *p = &'+(t==='x'?'b':'a')+'; p = &'+(t==='x'?'a':'b')+'; *p -= '+inc+'; 执行完后呢？',
    t==='x'?pair(x-inc,y):pair(x,y-inc),'最后 p 指向 '+(t==='x'?'a':'b')+'。只从这个变量中减去 '+inc+'，另一个数保持不变。',
    t==='x'?pair(x,y-inc):pair(x-inc,y),'还在按最初的指向计算。先更新 p 的箭头，再读 *p。',pair(x,y),'给 p 赋地址不会改整数。最后一行通过 *p 写入，仍要执行减法。');
  }
  if(id===62){
   if(prediction)return choose('阿青借两本，小禾借一本，林林没借。以读者表为左表做 LEFT JOIN，结果有几行？','4 行','阿青 2 行，小禾 1 行，林林再补一行，一共 4 行。','3 行','左连接还要保留没借的人。一个读者也可以匹配多条借阅。','2 行','2 是借过书的读者人数。问题要统计连接后的明细行。');
   const [nums,mode]=[[[3,0,2],'count'],[[2,1,0,0],'all'],[[0,2,0,3],'inner'],[[1,4,2,0],'count'],[[0,0,4],'all']][i];
   const hits=nums.reduce((a,b)=>a+b),left=hits+nums.filter(x=>!x).length,all=mode==='all';
   return choose('按学号把学生表和选课表做 '+(mode==='inner'?'INNER JOIN':'LEFT JOIN')+'。每名学生匹配的选课条数依次是 '+nums.join('、')+'。原选课号非空，求 '+(mode==='count'?'COUNT(选课号)':'COUNT(*)')+'。',
    all?left:hits,all?'所有学生都保留。把每一个 0 换成 1 后相加，得到 '+left+' 行。':mode==='inner'?'内连接不补行。直接相加得到 '+hits+' 个匹配。':'COUNT(选课号) 跳过补出的 NULL。非空记录共 '+hits+' 条。',
    all?hits:left,all?'漏掉没有选课的学生。LEFT JOIN 为每个未匹配的人保留一行。':mode==='inner'?'这是左连接补空后的行数。内连接只留下能匹配的记录。':'这是 COUNT(*) 的结果。数选课号时，补出来的 NULL 要略去。',
    nums.length,'这里问连接结果的统计量。同一个学生可以匹配多条选课。');
  }
  if(id===74){
   if(prediction)return choose('192.0.2.72/27 所在子网的广播地址是哪一个？','192.0.2.95','每块 32 个地址，末段 72 落在 64 至 95，最后一个是广播地址。','192.0.2.64','这是网络地址，即该地址块的起点。广播地址在另一端。','192.0.2.96','这是下一块的起点，上一个地址才是本块的末端。');
   const [host,p]=[[146,28],[83,29],[204,26],[37,30],[189,27]][i];
   const size=2**(32-p),low=host-host%size,ip=n=>'192.0.2.'+n;
   return choose(ip(host)+'/'+p+' 所在子网的第一个可分配主机地址是什么？',ip(low+1),
    '块大小为 '+size+'，网络地址末段为 '+low+'，第一个可用地址要再加 1。',ip(low),'这是网络地址。普通子网中的第一个可用主机地址要向后移一位。',ip(low+size-1),'这是广播地址。先算出地址块的起点，再从头找可用主机。');
  }
  if(id===85){
   if(prediction)return choose('每本书宽 140 px，间距 20 px，容器内容宽 459 px。首行能放几本？','2 本','3 本需要 3 × 140 + 2 × 20 = 460 px，差 1 px 就要换行。','3 本','三本之间有两段空隙，459 px 还少 1 px。','1 本','试着放两本。140 + 20 + 140 只占 300 px。');
   const [n,w,g]=[[4,110,16],[3,130,12],[5,108,10],[2,156,24],[6,92,8]][i];
   return choose(n+' 张等宽卡片不伸缩，每张外框宽 '+w+' px，水平间距 '+g+' px，无外边距。一行排下所有卡片至少要多宽？',
    (n*w+(n-1)*g)+' px',n+' 张只有 '+(n-1)+' 段间距，所以要 '+n+' × '+w+' + '+(n-1)+' × '+g+' px。',
    n*(w+g)+' px','最后一张卡片之后没有间距。你多加了一个 gap。',n*w+' px','只算了卡片宽度。还需要把相邻卡片的间距加进去。');
  }
  throw RangeError('没有这组实验');
 }
 const blank={v:1,step:0,prediction:-1,params:null,pin:null,attempts:0,hits:0,answer:-1,last:'new',at:0};
 const fields=Object.keys(blank);
 const initial=id=>({...blank,params:[...spec(id).defaults]});
 const pos=x=>Number.isSafeInteger(x)&&x>=0;
 const choice=x=>x===0||x===1||x===2;
 function valid(id,s){
  const d=spec(id);
  if(!d||!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).length!==fields.length||
    !fields.every(k=>Object.prototype.hasOwnProperty.call(s,k))||s.v!==1||
    !pos(s.step)||s.step>3||!validParams(d,s.params)||(s.pin!==null&&!validParams(d,s.pin))||
    !pos(s.at)||s.at>8640000000000000||!pos(s.attempts)||s.attempts>1000000||!pos(s.hits)||s.hits>s.attempts)return false;
  if(s.step===0)return !s.attempts&&s.answer===-1&&s.last==='new'&&s.prediction===-1&&s.pin===null;
  if(s.prediction!==-2&&!choice(s.prediction))return false;
  if(s.attempts===0?s.last!=='new':!(s.last==='done'&&s.hits>0||s.last==='retry'&&s.hits<s.attempts))return false;
  if(s.step!==3)return s.answer===-1;
  return !!s.attempts&&choice(s.answer)&&question(id,s.attempts-1).options[s.answer].right===(s.last==='done');
 }
 const status=s=>s.step===0?'new':s.step===3?s.last:s.last==='retry'?'retry':'open';
 function reduce(id,s,action){
  const {type,value}=action;
  let changes;
  if(type==='predict'&&s.step===0&&(choice(value)||value===-2))changes={step:1,prediction:value};
  if(s.step===1){
   if(type==='adjust'&&validParams(spec(id),value))changes={params:[...value]};
   if(type==='reset')changes={params:[...spec(id).defaults],pin:null};
   if(type==='pin')changes={pin:[...s.params]};
   if(type==='clear')changes={pin:null};
   if(type==='test')changes={step:2};
  }
  if(s.step===2){
   if(type==='back')changes={step:1};
   if(type==='answer'&&choice(value)){
    const right=question(id,s.attempts).options[value].right;
    changes={step:3,answer:value,last:right?'done':'retry',hits:s.hits+Number(right),attempts:s.attempts+1};
   }
  }
  if(type==='again'&&s.step===3)changes={step:1,answer:-1};
  if(type==='next'&&s.step===3)changes={step:2,answer:-1};
  if(!changes)return s;
  const next={...s,...changes,at:Date.now()};
  return valid(id,next)?next:s;
 }
 root.QikeExperimentModels=Object.freeze({experiments,simulate,question,initial,valid,reduce,status,format});
})(globalThis);
