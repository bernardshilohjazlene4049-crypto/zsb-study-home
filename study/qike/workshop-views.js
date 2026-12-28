/* Original illustrations, graphs and instrument panels. The numerical model is the text alternative. */
(function(root){
 'use strict';
 const F=root.QikeFigures;if(!F)return;
 const {node,box,span,cover,show}=F;
 const {svg,path,rect,dot,line,text,group,repeat,white,lime,ice,navy,orange,indigo,pink,sparkle}=F.paint;
 const {fmt}=root.QikeWorkshop;
 const tint='#ffffff42',back='#1036af',active=(i,j)=>i===j?' is-current':'';
 const lineChart=(pts,col=white,w=3)=>path('M'+pts.map(p=>p.join(' ')).join(' L'),'none',col,w);
 const filled=(pts,col)=>path('M'+pts.map(p=>p.join(' ')).join(' L')+' Z',col);
 const chip=(x,y,w,label,c=white,size=15)=>[rect(x,y,w,31,c,7),text(x+w/2,y+21,label,navy,size)];
 const name={
  10:'x ≥ a',11:'√x',12:'lim',14:'dy',15:'f′(x)',16:'∫ f dx',17:'∫ x dx',18:'πR²',19:'n · v',20:'∂z',21:'∬',
  23:'quiet',24:'S  V  O',25:'but',27:'which',28:'Only',29:'Why?',30:'not all',31:'Dear…',
  33:'CPU',35:'1010',36:'文件夹',37:'页脚',38:'$A1',39:'A → Z',40:'跳转',41:'邮件',42:'«姓名»',43:'汇总',44:'图表',
  46:'main()',47:'x =',48:'a / b',49:'%c',50:'if',51:'for',52:'char',53:'f(x)',55:'a[i]',
  58:'SELECT',59:'NULL',60:'DISTINCT',61:'COUNT',63:'IN',64:'KEY',65:'ALTER',66:'WHERE',67:'GROUP BY',
  70:'路径',71:'TCP/IP',72:'MAC',73:'/27',75:'MTU',76:'ACK',77:'DNS',
  80:'../',81:'td',82:'name',83:'.note',84:'width',86:'@media'
 };
 function artwork(i){
  if(!name[i])return cover(i);
  const word=name[i],kind=i<=21?0:i<=31?1:i<=44?2:i<=55?3:i<=67?4:i<=77?5:6;
  const paper=[rect(48,20,204,103,white,10),rect(61,32,38,5,ice,2),dot(222,35,3,orange),dot(233,35,3,pink)];
  const trace=(x,y,lens)=>lens.map((v,j)=>rect(x+(j%2)*8,y+13*j,v,6,j===i%lens.length?orange:ice,3));
  const tab=()=>[rect(62,29,173,18,ice,3),repeat(4,j=>line(62,45+16*j,235,45+16*j,'#b2c5ea',1)),repeat(4,j=>line(62+58*j,29,62+58*j,93,'#b2c5ea',1)),rect(63+i%3*58,46+i%3*16,56,14,lime,2)];
  let content;
  if(kind===0){
   const curves={
    10:'M52 86 H220 M206 75 L220 86 L206 97',11:'M69 102 Q70 47 215 26',12:'M60 104 L138 78 M147 56 L224 27',
    14:'M57 29 Q141 194 229 24',15:'M61 112 Q146 -69 225 111',16:'M54 100 C98 -54 155 188 234 36',
    17:'M61 115 L220 25',18:'M58 70 H238',19:'M80 93 L210 25 M80 93 L194 105',20:'M61 97 Q128 6 224 55',21:'M68 102 L217 102 L217 21 Z'
   };
   content=[line(39,104,254,104,ice,1.4),line(68,19,68,120,ice,1.4),
    i===17&&filled([[68,104],[220,25],[220,104]],'#b6eeff77'),
    i===18?[dot(147,70,50,ice),dot(147,70,23,indigo)]:null,
    i===21&&repeat(6,j=>line(89+20*j,99,89+20*j,94-j*11,lime,4)),
    path(curves[i],'none',white,3.7),i===10?[dot(126,86,6,lime),dot(205,86,6,back,lime,3)]:null,
    i===12?[dot(138,78,5,back,lime,3),dot(147,56,5,back,lime,3)]:null,
    i===14&&line(74,110,229,57,lime,3),chip(31+i%4*8,24,70,word,lime,16)];
  }else if(kind===1)content=[group('rotate(-5 150 70)',paper,trace(64,53,[127,112,154,84])),group('rotate(4 182 78)',rect(112,50,127,45,navy,10),text(175,79,word,lime,23))];
  else if(kind===2)content=[paper,[38,39,42,43].includes(i)?tab():[trace(63,52,[72,41,65]),repeat(3,j=>rect(158+22*j,96-(j+1)*12,15,(j+1)*12,[ice,indigo,orange][j],3))],chip(118,85,103,word,lime,16)];
  else if(kind===3)content=[rect(41,17,218,108,navy,12),[pink,orange,lime].map((c,j)=>dot(58+11*j,31,3.4,c)),trace(61,47,[48,84,56,73,34]),text(197,83,word,lime,22)];
  else if(kind===4)content=[paper,tab(),group('rotate(-4 188 87)',chip(119,77,123,word,orange,16))];
  else if(kind===5){
   const pts=[[47,79],[105,34],[174,61],[238,24],[251,100]];
   content=[lineChart(pts,ice,2),line(105,34,251,100,tint,2,'5 4'),pts.map(([x,y],j)=>[dot(x,y,12,j===i%5?lime:white,navy,2),dot(x,y,4,indigo)]),chip(84,87,100,word,lime,16)];
  }else content=[paper,rect(62,47,66,57,ice,4),rect(136,47,99,15,navy,4),trace(136,72,[94,69,53]),chip(51,60,100,word,lime,17)];
  return box('xp-cover ws-theme-'+kind,svg('0 0 300 142',sparkle(22,26,.6),sparkle(275,109,.78),content));
 }
 // Mathematical window. Coordinates and every point are derived from the same parameters as the readout.
 function plot(x0,x1,y0,y1,w=400,h=256){
  const X=x=>40+(x-x0)*(w-65)/(x1-x0),Y=y=>h-38-(y-y0)*(h-60)/(y1-y0),p=(x,y)=>[X(x),Y(y)];
  const z=Math.max(y0,Math.min(0,y1)),zero=Math.max(x0,Math.min(0,x1));
  const axes=[repeat(5,i=>line(40,22+(h-60)*i/4,w-25,22+(h-60)*i/4,tint)),line(26,Y(z),w-12,Y(z),ice,1.4),line(X(zero),10,X(zero),h-24,ice,1.4)];
  const curve=(f,a=x0,b=x1,col=white,width=3.3)=>lineChart(repeat(81,i=>{const x=a+i*(b-a)/80;return p(x,f(x))}),col,width);
  const pt=(x,y,c=lime,open=false,r=5.5)=>dot(X(x),Y(y),r,open?back:c,c,2);
  const rule=(x,y,a,b,col=ice,dash='4 4',size=1.7)=>line(X(x),Y(y),X(a),Y(b),col,size,dash);
  return {X,Y,p,axes,curve,pt,rule};
 }
 const frame=(...kid)=>svg('0 0 400 256',kid);
 const axisFigure=v=>{
  const domain=v.type==='domain',cut=domain?v.b:v.cut,low=domain?v.a:v.low;
  const X=x=>186+40*x;
  const mark=(n,y,solid,color)=>dot(X(n),y,6,solid?color:back,color,2.5);
  const solution=domain?v.sol:v.label;
  return frame(repeat(7,i=>[line(X(i-3),61,X(i-3),198,tint),text(X(i-3),52,fmt(i-3),ice,15)]),
   text(12,93,domain?'分子':'①',white,13,'start'),text(12,140,domain?'分母':'②',white,13,'start'),text(12,185,'交集',lime,13,'start'),
   [88,133,180].map(y=>line(42,y,341,y,tint,2)),line(X(low),88,341,88,ice,4),mark(low,88,!v.log,ice),
   domain?[line(42,133,341,133,orange,4),mark(cut,133,false,orange)]:[line(X(cut),133,v.positive?42:341,133,orange,4),mark(cut,133,v.eq,orange)],
   domain?[line(X(low),180,341,180,lime,5),mark(low,180,!v.log&&cut!==low,lime),cut>low&&mark(cut,180,false,lime)]:
    v.positive?(solution==='∅'?text(201,187,'∅',lime,22):[line(X(low),180,X(cut),180,lime,5),mark(low,180,true,lime),mark(cut,180,v.eq,lime)]):
    [line(X(Math.max(low,cut)),180,341,180,lime,5),mark(Math.max(low,cut),180,low>cut||v.eq,lime)],
   text(204,232,solution,lime,18));
 };
 function math(v){
  if(v.type==='axis'||v.type==='domain')return axisFigure(v);
  if(v.type==='limit'){
   const {X,Y,axes,curve,pt,rule}=plot(0,2,0,5.4),r=2+2*v.jump;
   return frame(axes,curve(x=>x+1,0,1),curve(x=>x+r-1,1,2),rule(1,0,1,5.2),pt(1,2,white,true,7),v.jump&&pt(1,4,white,true,7),
    pt(1-v.h,2-v.h,orange,false,4),pt(1+v.h,r+v.h,orange,false,4),v.index!==2&&pt(1,2+v.index,lime,false,4),
    text(96,Y(2)-19,'左 → 2',orange,16),text(298,Y(r)+25,'右 → '+r,orange,16),text(X(1),244,'x = 1',ice,14),text(61,27,'点值 '+['2','3','未定义'][v.index],lime,14,'start'));
  }
  if(v.type==='tangent'){
   const {a,h}=v,m=2*a,scale=26,xx=202,yy=132,X=x=>xx+(x-a)*scale,Y=y=>yy-(y-a*a)*scale;
   // Equal units keep the dashed normal perpendicular at every slope, including zero.
   const turn=Math.atan(-m)*180/Math.PI;
   return frame(line(12,Y(0),388,Y(0),tint),line(X(0),4,X(0),243,tint),
    lineChart(repeat(141,i=>{const x=-3.5+i/20;return [X(x),Y(x*x)]})),
    group('rotate('+turn+' '+xx+' '+yy+')',line(xx-106,yy,xx+106,yy,lime,3),line(xx,yy-102,xx,yy+102,ice,2,'6 6')),
    dot(xx,yy,5,lime),dot(X(a+h),Y((a+h)**2),4,orange),text(12,19,'●  切点 ('+fmt(a)+', '+a*a+')',lime,15,'start'),text(384,242,'虚线为法线',ice,14,'end'));
  }
  if(v.type==='extrema'){
   const {a,down}=v,f=x=>(down?-1:1)*(x-a)**2,h=Math.max(Math.abs(f(0)),Math.abs(f(4))),{X,Y,axes,curve,pt}=plot(-.8,4.8,down?-h-1:-1,down?1:h+1);
   return frame(axes,curve(f,0,4),[0,4].map(x=>[pt(x,f(x),orange),text(X(x),244,'x='+x,ice,15)]),
    a>=0&&a<=4?[pt(a,0,lime),text(X(a),Y(0)+(down?29:-20),'('+a+', 0)',lime,16)]:text(205,244,'顶点在区间外',lime,14));
  }
  if(v.type==='signed'){
   const {a,b,back:rev}=v,{axes,curve,p,X,Y,pt}=plot(-4.5,4.5,-4.6,4.6);
   return frame(axes,filled([p(-a,-a),p(-a,0),p(0,0)],'#65c7ff'),filled([p(b,b),p(b,0),p(0,0)],orange),curve(x=>x),pt(-a,0),pt(b,0),
    a>0&&text(X(-a),Y(0)-13,'−'+a,ice,16),b>0&&text(X(b),Y(0)+25,b,white,16),text(200,241,rev?'←  反向积分':'正向积分  →',lime,16));
  }
  if(v.type==='washer'){
   const {k,r,R,l}=v,Y=y=>190-y*24;
   return frame(rect(40,Y(4),l*30,72,ice,2),line(20,Y(k),161,Y(k),lime,2,'5 3'),text(87,Y(k)-9,'y = '+k,lime,15),
    line(40,22,40,222,tint),text(28,Y(4)+5,'4',white,13),text(28,Y(1)+5,'1',white,13),
    dot(290,126,R*17,orange),r>0?dot(290,126,r*17,back):null,dot(290,126,3,navy),line(290,126,290+R*17,126,navy,2),
    text(82,242,'截取 L = '+l,ice,16),text(290,242,'R = '+R+'   r = '+r,white,16));
  }
  if(v.type==='vector'){
   // A common scale preserves right angles. End lines at the graph, above its legend.
   const {t,b}=v,edge=335/49,{axes,curve,pt,rule}=plot(-edge,edge,-4,4);
   const start=t===-1?null:-b/(1+t),u=t?(-4-b)/t:-edge,last=t?(4-b)/t:edge;
   return frame(axes,curve(x=>-x,-4,4,ice,5),rule(u,b+u*t,last,b+last*t,lime,'6 4',3),pt(0,b,orange),start!==null&&pt(start,-start,lime),
    text(12,239,'实线  x+y=0',ice,15,'start'),text(385,239,'虚线  过 (0, '+fmt(b)+')',lime,15,'end'));
  }
  if(v.type==='partial'){
   const {a,b,dir}=v,f=dir?y=>a*a+a*y:x=>x*x+b*x,q=dir?b:a,df=dir?a:2*a+b;
   const {X,Y,axes,pt,curve,rule}=plot(-3,3,-8,16);
   return frame(axes,curve(f),rule(q-1,f(q)-df,q+1,f(q)+df,lime,'5 3',3),pt(q,f(q)),text(X(q),Y(f(q))-16,'斜率 '+fmt(df),lime,16),text(197,244,dir?'固定 x = '+fmt(a)+'，仅让 y 变化':'固定 y = '+fmt(b)+'，仅让 x 变化',white,16));
  }
  const {a,u,dir}=v,{p,axes,pt,rule,X,Y}=plot(0,a*1.14,0,a*1.14),l=dir?[u,u]:[u,0],r=dir?[a,u]:[u,u];
  return frame(axes,filled([p(0,0),p(a,a),p(a,0)],'#afdeff55'),lineChart([p(0,0),p(a,a),p(a,0),p(0,0)]),rule(...l,...r,lime,'',5),pt(...l),pt(...r),
   text(26,235,'0',ice,14),text(X(a),239,a,ice,15),text(26,Y(a),a,ice,15),text(93,45,'y = x',white,17),
   text(83,72,(dir?'y':'x')+' = '+fmt(u),lime,17),text(379,235,'x',ice,15),text(22,17,'y',ice,15));
 }

 function diagram(v){
  const compact=(h,...xs)=>svg('0 0 400 '+h,xs);
  switch(v.type){
  case 'document':
   return compact(223,v.pages.map(([a,b],i)=>group('translate('+(24+i*202)+' 10)',rect(0,0,150,178,white,6),
    text(75,38,a,navy,18),i?repeat(5,j=>rect(17,56+j*16,j===4?57:111,5,ice,3)):rect(25,62,100,51,ice,6),
    line(16,142,134,142,'#728bb9'),text(75,165,b,indigo,16))),v.link&&line(168,171,232,171,orange,4,'5 6'),text(200,213,v.sections?(v.link?'两节 · 页脚相连':'两节 · 页脚独立'):'同一节',lime,15));
  case 'slide':
   return compact(186,rect(40,4,320,177,white,9),text(62,42,['活动目录','活动说明','作品介绍'][v.at],navy,20,'start'),
    v.at?[rect(62,58,126,70,ice,8),repeat(4,j=>rect(204,59+16*j,j===3?64:114,6,indigo,3)),v.canReturn?chip(63,137,99,'↩ 回到目录',lime,14):text(112,160,'未设返回',navy,14)]:[chip(62,73,114,'02   说明',ice),chip(193,73,114,'03   作品',lime)]);
  case 'mask':{
   const X=n=>24+352*n/256,mid=(X(v.net)+X(v.end+1))/2;
   return compact(122,line(24,60,376,60,tint,14),rect(X(v.net),51,X(v.end+1)-X(v.net),18,lime,2),
    line(X(v.last+.5),35,X(v.last+.5),81,orange,3),dot(X(v.last+.5),44,5,orange),
    text(Math.min(360,Math.max(40,X(v.last+.5))),23,'末段 '+v.last,orange,16),text(27,98,'0',white,14),text(369,98,'255',white,14),text(Math.min(295,Math.max(100,mid)),104,'块 '+v.net+'～'+v.end,lime,16));
  }
  case 'fragments':{
   let x=15;return compact(65,text(200,17,'原始数据 · 不含首部',ice,14),v.seg.map(([i,n])=>{
    const a=x,w=n*370/v.n;x+=w;
    return [rect(a,28,Math.max(.5,w),25,[ice,lime,orange][(i-1)%3],0,{stroke:back,'stroke-width':.85}),w>20&&text(a+w/2,46,i,navy,14)];
   }));
  }
  case 'ack':return compact(100,repeat(3,i=>chip(16+124*i,27,120,'第 '+(i+1)+' 段',i<v.contiguous?lime:v.seen.includes(i)?orange:ice)),
   line(14+v.contiguous*124,15,14+v.contiguous*124,68,white,3),text(200,90,'绿 · 已连续　 橙 · 已缓存　 蓝 · 未收到',white,15));
  case 'leaf':return compact(105,rect(116,2,168,100,white,7),v.yes?[path('M178 81 Q125 36 242 13 Q261 90 178 81Z','#079678'),line(157,91,225,34,navy,3),path('M178 73 L177 52 M191 62 L225 63','none',navy,2)]:[line(130,17,164,49,navy,3),line(130,49,164,17,navy,3),text(205,55,'叶子',navy,18)]);
  case 'span':return compact(174,repeat(3,y=>repeat(3,x=>{
   const big=y===0&&x===0;if(!big&&y<v.r&&x<v.c)return [];
   const w=big?v.c*105:105,h=big?v.r*51:51;
   return [rect(42+x*105,10+y*51,w-3,h-3,big?lime:y+1===v.line?orange:white,7),text(42+x*105+w/2,15+y*51+h/2,big?'A':(y+1)+' 行 '+(x+1)+' 列',navy,15)];
  })),line(17,34+(v.line-1)*51,32,34+(v.line-1)*51,orange,4));
  case 'form':return compact(102,rect(16,4,368,93,white,10),text(34,39,'班级',navy,16,'start'),chip(95,19,74,'A',ice),
   rect(95,60,21,21,v.off?'#adb6c8':indigo,4),v.checked&&path('M100 71l4 4 8-10','none',white,3),text(128,77,'加入实验'+(v.off?'（禁用）':''),v.off?'#516480':navy,16,'start'));
  case 'cascade':return compact(76,rect(25,4,350,66,white,8),text(200,47,'今日复习',['green','blue','darkorange'][v.win],26));
  case 'box':{
   const {w,p,b,m,sum}=v,k=353/345,x=22;
   return compact(200,rect(x,40,sum*k,109,orange,3),rect(x+m*k,44,(sum-2*m)*k,101,navy),
    rect(x+(m+b)*k,44+b,(w+2*p)*k,101-b*2,ice),rect(x+(m+p+b)*k,63,w*k,63,lime),
    text(x+sum*k/2,101,w+' px',navy,17),line(x+k*260,27,x+k*260,159,white,2,'4 4'),text(x+260*k,18,'260 px',white,15),
    text(200,184,'绿 · 内容　蓝 · 内边距　深蓝 · 边框　橙 · 外边距',white,14));
  }
  case 'layout':return compact(195,[v.a,v.b].map((n,i)=>{
   const g=i?v.gap:16,k=Math.min(160/v.w,.41),w=v.w*k,x=100+200*i-w/2,card=(w-(32+g*(n-1))*k)/n;
   return [text(100+200*i,19,i?'当前':'目标',white,16),rect(x,30,w,150,white,4),rect(x+16*k,40,w-32*k,19,navy,3),
    [0,1].map(j=>rect(x+16*k+(j%n)*(card+g*k),67+Math.floor(j/n)*(34+g*k),card,34,j?ice:lime,3)),
    rect(x+16*k,76+(3-n)*34+(2-n)*g*k,w-32*k,13,indigo,3)];
  }));
  default:return math(v);
  }
 }
 function render(part,id,i){
  const f=part.focus,a=part.active,now=j=>active(a,j);
  switch(part.kind){
  case 'grid':{
   const title={58:['原表 S','查询结果'],61:['分组与筛选'],65:['原记录','变更结果'],66:['操作预览'],67:['原表 S','当前查询结果'],72:['转发过程','已学地址表'],43:['原始数据','汇总结果']}[id]?.[i];
   const h=part.headers,wide=h.length>6;
   return box('ws-table-wrap',node('table','ws-table'+(wide?' ws-bits':''),
    title&&node('caption','',title),node('thead','',node('tr','',h.map(s=>node('th',{scope:'col'},s)))),
    node('tbody','',part.rows.map((r,j)=>node('tr',now(j),r.map((s,k)=>node('td',part.column===k&&(a===j||a===-1)?'is-key':'',String(s))))))));
  }
  case 'flow':return box('ws-flow',part.label&&span('ws-block-title',part.label),box('ws-steps',part.parts.map((p,j)=>span('ws-node'+now(j),String(p)))));
  case 'code':return node('ol',{'aria-label':'逐行查看',class:'ws-code'},part.lines.map((s,j)=>node('li',now(j),node('code','',String(s)))));
  case 'words':return box('ws-words',part.segments.map((s,j)=>box('ws-phrase'+active(f,j),node('b',{lang:'en'},s),span('',part.roles[j]||''))));
  case 'bars':return box('ws-bars',part.pairs.map(([label,v])=>{
   const fill=span('ws-gauge-fill','');fill.style.width=Math.max(0,Math.min(100,v/Math.max(1,part.total)*100))+'%';
   return box('ws-bar',span('',label),box('ws-gauge',fill),node('b','',v));
  }));
  case 'cells':return box('ws-cells',part.legend&&span('ws-block-title',part.legend),box('ws-cell-line',part.list.map((s,j)=>span('ws-cell'+now(j),node('small','',id===35?7-j:j),node('b','',s===' '?'␣':String(s))))));
  case 'picture':return box('ws-plot ws-plot-'+part.type,diagram(part));
  default:throw Error('未定义的视图类型');
  }
 }
 F.cover=artwork;
 F.show=(id,v,params)=>{
  if(v.visual?.kind!=='views')return show(id,v,params);
  let gridNumber=0;
  return box('ws-views',v.visual.parts.map(part=>render(part,id,part.kind==='grid'?gridNumber++:0)));
 };
})(globalThis);
