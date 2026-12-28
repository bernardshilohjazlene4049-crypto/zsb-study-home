/* Original SVG diagrams and HTML experiments. Decorative drawings have text equivalents. */
(function(root){
 'use strict';
 function node(tag,attrs,...children){
  const n=tag[0]===':'?document.createElementNS('http://www.w3.org/2000/svg',tag.slice(1)):document.createElement(tag);
  if(typeof attrs==='string')n.className=attrs;
  else for(const [k,v]of Object.entries(attrs||{}))n.setAttribute(k,v);
  n.append(...children.flat(Infinity).filter(x=>x!=null&&x!==false));return n;
 }
 const box=(cls,...kids)=>node('div',cls,...kids),span=(cls,...kids)=>node('span',cls,...kids);
 const svg=(viewBox,...kids)=>node(':svg',{viewBox,focusable:'false','aria-hidden':'true'},...kids);
 const path=(d,fill='none',stroke='none',w=1,extra={})=>node(':path',{d,fill,stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',...extra});
 const rect=(x,y,width,height,fill,rx=0,extra={})=>node(':rect',{x,y,width,height,fill,rx,...extra});
 const dot=(cx,cy,r,fill,stroke='none',w=1)=>node(':circle',{cx,cy,r,fill,stroke,'stroke-width':w});
 const line=(x,y,u,v,col,w=1,dash='')=>path('M'+x+' '+y+' L'+u+' '+v,'none',col,w,dash?{'stroke-dasharray':dash}:{});
 const text=(x,y,t,fill='white',size=18,align='middle',weight=700)=>node(':text',{x,y,fill,'font-size':size,'text-anchor':align,'font-weight':weight},t);
 const group=(transform,...children)=>node(':g',{transform},...children);
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
 const white='#fff',lime='#d5ff47',ice='#abdfff',navy='#102366',orange='#ffd471',indigo='#2748d9',pink='#ff8eaf';
 const arrow=(x,y)=>path('M'+x+' '+y+'l-8 -5m8 5-8 5','none',white,2.4);
 const sparkle=(x,y,k=1)=>group('translate('+x+' '+y+') scale('+k+')',path('M0 -10 Q0 0 9 0 Q0 0 0 10 Q0 0 -9 0 Q0 0 0 -10',white));
 const plane=()=>svg('0 0 92 69',path('M4 57 Q18 64 29 55 T54 49','none','#769dff',2,{'stroke-dasharray':'4 5'}),
  path('M7 22 L88 4 57 62 41 36Z',white),path('M41 36 88 4 29 29Z','#97c6ff'),path('M41 36 39 52 50 49Z',ice));
 const symbol=(name)=>{
  const d={back:'M21 12H3m8-8-8 8 8 8',next:'M3 12h18m-8-8 8 8-8 8',science:'M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10m-5 3h1',
   check:'M4 13l5 5L20 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
   redo:'M4 10V4m0 6h6M4 10a8.3 8.3 0 1 1 .5 6',pin:'M6 4h12M8 4v6l-3 5h14l-3-5V4m-4 11v6',
   swap:'M3 8h17l-4-4M21 16H4l4 4',close:'M5 5l14 14m0-14L5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
   search:'M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14M15 15l6 6'};
  const s=svg('0 0 24 24',path(d[name],'none','currentColor',1.9));s.setAttribute('class','xp-icon');return s;
 };
 function cover(id){
  const tiles=(x,y,words,colors)=>words.map((v,i)=>[rect(x+i*72,y,64,32,colors[i],8),text(x+i*72+32,y+21,v,navy,v.length>6?11:14)]);
  const scene={
   13:()=>[path('M44 21V111H256','none',ice,1.3),path('M46 111 Q178 111 246 10','none',white,3.8),
    line(60,125,249,18,lime,2.5),line(120,119,252,4,'#a8e7ff',1.7,'5 4'),dot(120,91,5,white,navy,2),dot(213,38,5,lime,navy,2),
    line(120,91,213,91,ice,1.3,'4 4'),line(213,91,213,38,ice,1.3,'4 4'),text(84,46,'s = t²',white,21)],
   26:()=>[tiles(42,19,['Liu','opens','it'],[white,orange,ice]),tiles(42,86,['It','is opened','by Liu'],[ice,orange,white]),
    path('M74 54 C74 81 220 54 220 80M218 54 C218 81 74 54 74 80','none',white,2),
    path('M69 76l5 5 5-5M215 76l5 5 5-5','none',white,2)],
   34:()=>[group('translate(75 9)',landscape(16,12,10,24)),group('translate(46 20)',path('M0 12V0H12M186 0h12v12M198 85v12h-12M12 97H0V85','none',white,2)),sparkle(260,30,.8)],
   54:()=>[rect(46,45,79,51,'#19256f',10),text(86,77,'*p',white,25),rect(185,15,67,46,white,8),rect(185,80,67,46,lime,8),
    text(219,45,'x',navy,24),text(219,110,'y',navy,24),path('M125 71H145Q155 71 155 81V94Q155 103 166 103H178','none',white,2.7),arrow(178,103),
    path('M145 70Q155 70 155 59V46Q155 38 166 38H178','none',ice,1.5,{'stroke-dasharray':'4 4'})],
   62:()=>[repeat(3,i=>[rect(49,16+39*i,81,31,white,6),dot(66,31+i*39,7,[indigo,'#df6729','#d1387c'][i]),line(83,31+i*39,113,31+i*39,navy,3)]),
    repeat(3,i=>[rect(180,16+39*i,67,31,i===2?orange:ice,6),line(194,31+39*i,232,31+39*i,navy,3)]),
    path('M130 31H180 M130 31C158 31 152 70 180 70 M130 70C158 70 152 109 180 109','none',white,2.5),text(152,115,'∅',white,20)],
   74:()=>[rect(111,13,78,38,white,8),text(150,39,'/24',navy,20),
    path('M150 51V68M57 83V71Q57 68 60 68H240Q243 68 243 71V83M119 68V83M181 68V83','none',white,2.5),
    repeat(4,i=>[rect(31+i*62,83,52,36,i===1?lime:ice,7),text(57+62*i,107,'/26',navy,16)])],
   85:()=>[rect(60,12,180,118,white,9),repeat(3,i=>dot(75+i*10,24,3,[pink,orange,'#35be98'][i])),
    line(60,35,240,35,'#cddcff'),repeat(3,i=>book(73+i*53,43,47,34,i)),repeat(2,i=>book(73+i*53,84,47,34,i+3)),path('M255 52v53M248 98l7 7 7-7','none',white,2)]
  };
  return box('xp-cover xp-color-'+id,svg('0 0 300 142',sparkle(23,32,.65),sparkle(274,105,.8),scene[id]()));
 }
 function book(x,y,w,h,i){
  return [rect(x,y,w,h,[indigo,'#e75b81','#feb62e','#0da999','#7b61d5'][i],5),line(x+8,y+2,x+8,y+h-2,'#ffffff77',1.5),
   rect(x+15,y+9,w-21,4,white,2),rect(x+15,y+17,w-29,3,'#ffffff99',1.5)];
 }
 function landscape(cols,rows,s,bits){
  const palette=['#4283db','#60aaef','#9bddff','#fce69a','#ffbb48','#d9f3ff','#3557ac','#18347a','#224e63','#308d75','#5fc578','#a7eb79'];
  return repeat(rows,j=>repeat(cols,i=>{
   const x=i/cols,y=j/rows;
   let k=Math.min(2,Math.floor(y*6));
   if(Math.hypot((x-.69)*1.3,y-.25)<.142)k=y>.25?4:3;
   if(y>.28+Math.abs(x-.25)*1.16)k=x>.25?6:5;
   if(y>.49+Math.abs(x-.68)*.78)k=7;
   if(y>.72+Math.sin(x*6)*.08)k=x<.55?9:8;
   if(y>.88-Math.cos(x*7)*.055)k=x<.45?11:10;
   const color=bits===1?([0,6,7,8,9].includes(k)?'#142753':white):bits===4?palette[k]:
    'hsl('+[212,205,192,46,39,202,225,230,191,167,136,97][k]+' 76% '+([56,65,75,83,61,95,51,39,27,42,60,78][k]+(j%3)*1.5+(bits===24?(i%4)*.5:0))+'%)';
   return rect(i*s,j*s,s+.04,s+.04,color);
  }));
 }
 function slope(v){
  const X=t=>42+t*101,Y=s=>239-s*21,px=X(2),py=Y(4),qx=X(v.t),qy=Y(v.s);
  const at=t=>Y(4+v.slope*(t-2)),near=Math.abs(v.h)<=.1;
  return box('xp-chart',svg('0 0 408 275',
   repeat(6,i=>[line(41,Y(i*2),378,Y(i*2),'#ffffff2b'),text(30,Y(i*2)+5,i*2,white,13,'end',500)]),
   repeat(4,i=>[line(X(i),26,X(i),239,'#ffffff2b'),text(X(i),259,i,white,14)]),
   path('M42 20V239H387','none','#fffffff0',1.6),text(37,13,'s / m',white,13),text(379,259,'t / s',white,13),
   path('M42 239 Q203.6 239 365.2 23.96','none',white,3.5),
   line(X(1.05),Y(.2),X(3.43),Y(9.72),ice,2.3,'7 5'),
   v.h!==0&&[path('M'+px+' '+py+'H'+qx+'V'+qy,'#ffffff1c',ice,1.6,{'stroke-dasharray':'4 5'}),
    line(X(2-3.95/v.slope),at(2-3.95/v.slope),X(3.25),at(3.25),lime,3)],
   dot(px,py,6,white,navy,2),v.h!==0&&dot(qx,qy,5,lime,navy,1.5),
   text(px+14,py+23,'A',white,15),v.h!==0&&text(qx+(near?-20:12),qy-14,'B',lime,15),
   near&&v.h!==0&&line(qx-12,qy-12,qx-3,qy-4,lime,1.3)),
   box('xp-legend',span('','位置曲线'),span('xp-dashed','切线'),v.h!==0&&span('xp-lime','割线')),
   box('xp-foot','A (2, 4)　'+(v.h===0?'两点重合':'B ('+v.t+', '+v.s+')')));
 }
 function voice(v){
  return box('xp-sentence',box('xp-data-head',v.past?'昨天':'每周五',' · ',v.passive?'从报告说起':'从李老师说起'),
   box('xp-words',v.tiles.map((t,i)=>box('xp-word '+(i===1?'is-action':i===0?'is-subject':''),
    node('small','',[v.passive?'主语 · 承受者':'主语 · 执行者','完整谓语',v.passive?'执行者':'宾语','时间'][i]),node('b',{lang:'en'},t)))),
   node('p',{lang:'en',class:'xp-full-sentence'},v.sentence),
   box('xp-foot','李老师'+(v.past?'昨天检查了':'每周五检查')+(v.plural?'两份':'一份')+'报告。'));
 }
 function pixels(v,[w,h,b]){
  const cols=24,rows=18;
  return box('xp-pixels',box('xp-data-head','像素取样示意 · '+b+' 位 / 像素'),
   svg('0 0 360 224',group('translate(55 7)',landscape(cols,rows,10,b)),
    repeat(25,i=>line(55+10*i,7,55+10*i,187,'#ffffff25',.6)),repeat(19,i=>line(55,7+10*i,295,7+10*i,'#ffffff25',.6)),
    path('M55 194v6h240v-6 M303 7h6v180h-6','none',white,1.5),
    text(175,219,w+' px',white,15),group('translate(329 97) rotate(90)',text(0,0,h+' px',white,15))),
   box('xp-foot','放大图只示意颜色层次，格数不代表图片的实际尺寸。'));
 }
 function pointer(v){
  return box('xp-memory',box('xp-code',v.lines.map((l,i)=>node('code',{class:i===v.step?'is-line':'',lang:'en'},span('',i),l))),
   svg('0 0 368 128',
    rect(12,36,99,59,'#001c79',11),text(61,56,v.target?'p':'—',ice,15),text(61,81,v.target?'&'+v.target:'未声明',white,19),
    ['x','y'].map((k,i)=>[rect(220,7+61*i,132,52,v.target===k?lime:white,10),text(286,41+61*i,k+' = '+v[k],navy,21)]),
    v.target&&[path('M111 66H150Q160 66 160 '+(v.target==='x'?56:76)+'V'+(v.target==='x'?43:84)+'Q160 '+(v.target==='x'?33:94)+' 170 '+(v.target==='x'?33:94)+'H210','none',white,3),
     arrow(210,v.target==='x'?33:94)]));
 }
 function join(v){
  const table=(title,rows)=>node('table','xp-table',node('caption','',title),node('thead','',node('tr','',
   node('th',{scope:'col'},'读者'),node('th',{scope:'col'},'借阅号'))),
   node('tbody','',rows.map(([name,id])=>node('tr',id===null?'is-empty':'',node('td','',name),node('td','',id||'NULL')))));
  return box('xp-sql',box('xp-join-data',table('借阅表 b',v.loans),symbol('next'),table('连接结果',v.rows)),
   node('code',{lang:'en'},'SELECT COUNT(*), COUNT(b.loan_id)\nFROM readers r '+(v.left?'LEFT':'INNER')+' JOIN loans b\nON r.reader_id = b.reader_id'),
   box('xp-foot','按读者编号匹配，表中用名字代指编号。'));
 }
 function subnet(v,[p,h]){
  const width=330,x=18+width*(h-v.low+.5)/v.size;
  const bits=n=>n.toString(2).padStart(8,'0').split('');
  return box('xp-network',box('xp-data-head','192.0.2.'+h+'/'+p+' · '+v.kind),
   box('xp-bit-row',bits(h).map((b,i)=>span(i<p-24?'is-net':'is-host',b))),
   box('xp-bit-legend','末段 · 前 '+(p-24)+' 位网络位，后 '+(32-p)+' 位主机位'),
   svg('0 0 366 142',
    repeat(8,i=>rect(18+41.25*i,11,40,9,'#94beff88',1)),
    rect(18+v.low/256*width,9,width*v.size/256,13,white,1),
    line(18+v.low/256*width,25,18,75,ice,1,'4 4'),line(18+(v.low+v.size)/256*width,25,348,75,ice,1,'4 4'),
    rect(18,78,width,22,'#adcfff',3),[0,v.size-1].map(i=>rect(18+i*width/v.size,78,width/v.size,22,orange,2)),
    line(x,60,x,104,lime,2),dot(x,89,5,navy,lime,2),
    text(Math.max(25,Math.min(x,338)),55,'.'+h,lime,17),text(18,125,'网络 .'+v.low,white,15,'start'),text(348,125,'广播 .'+v.high,white,15,'end')),
   box('xp-foot','子网掩码 255.255.255.'+(256-v.size)));
 }
 function wrap(v,[w,card,gap]){
  const list=box('xp-books',repeat(6,i=>box('xp-book xp-book-'+i,span('','0'+(i+1)))));
  // Lay out real fixed-width flex items before scaling the preview to fit.
  list.style.setProperty('--book',card+'px');
  list.style.setProperty('--gap',gap+'px');
  list.style.width=w+'px';
  const frame=box('xp-book-frame',list);
  const height=v.lines*76+(v.lines-1)*12;
  const ruler=box('xp-ruler',span('',w+' px'));
  const resize=()=>{
   const factor=Math.min(1,frame.clientWidth/w);
   if(!factor)return;
   list.style.transform='scale('+factor+')';frame.style.height=Math.ceil(height*factor)+'px';
   ruler.style.width=(w*factor)+'px';
  };
  if('ResizeObserver'in root){
   const observer=new ResizeObserver(()=>{if(!frame.isConnected){observer.disconnect();return} resize()});
   observer.observe(frame);
  }
  requestAnimationFrame(resize);
  return box('xp-flex',box('xp-data-head','flex-wrap: wrap'),ruler,frame,
   node('code',{lang:'en'},'flex: 0 0 '+card+'px;  column-gap: '+gap+'px;'),
   box('xp-foot','预览等比缩放，按标注的 CSS 像素计算。'));
 }
 const show=(id,v,params)=>({13:slope,26:voice,34:pixels,54:pointer,62:join,74:subnet,85:wrap}[id])(v,params);
 root.QikeFigures={node,box,span,symbol,cover,show,plane,paint:{svg,path,rect,dot,line,text,group,repeat,white,lime,ice,navy,orange,indigo,pink,arrow,sparkle}};
})(globalThis);
