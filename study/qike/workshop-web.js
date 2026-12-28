/* 网页设计 · each scene supplies its own controls, explanation and transfer problems. */
(()=>{
 'use strict';
 const {add,pick,range,fmt,result,grid,flow,code,words,bars,cells,picture,challenge:Q,cases}=globalThis.QikeWorkshop;

 // Render descriptions with fixed DOM primitives. Never execute the snippets as markup.
 add(80,'relative-path','相对路径从哪一层出发','移动当前文档，观察同一条图片引用会指向哪里。','HTML 文档 路径 图片 链接 资源 目录 相对 预览',
 '站点里只有一张图 /site/img/leaf.png。页面没有 base 元素，引用在本页 img 的 src 中，文件名区分大小写。','在首页选 img/leaf.png，记录结果。把文档移到 pages 子目录，只改引用让图片重新出现。','从当前文档所在目录出发，../ 返回上一层。以 / 开头则从域名根部起算，项目目录不一定就是根目录。',
 [pick('当前页面',['site/index.html','site/pages/a.html'],1),pick('图片引用',['img/leaf.png','../img/leaf.png','/img/leaf.png','../img/Leaf.png'])],
 (child,j)=>{
  const base=child?'/site/pages/':'/site/',src=['img/leaf.png','../img/leaf.png','/img/leaf.png','../img/Leaf.png'][j],dirs=base.split('/').filter(Boolean);
  if(src.startsWith('/'))dirs.length=0;
  for(const name of src.split('/').filter(Boolean))if(name==='..')dirs.pop();else dirs.push(name);
  const target='/'+dirs.join('/'),yes=target==='/site/img/leaf.png';
  return result(yes?'图片可以显示':'找不到这张图片',yes?'解析后的路径和实际文件位置完全一致。':j===3?'检查文件名的大小写和目录层级。':j===2?'斜杠让路径从域名根部出发，缺少 site 目录。':child?'当前在 pages 目录，要先退一层。':'已经在 site 下，不必再退到外面。',
   [['起始目录',base],['实际指向',target],['目标文件','/site/img/leaf.png']],
   code(['<img src="'+src+'" alt="叶子">'],0),picture('leaf',{yes}),flow([base,src,target],2,'路径解析'));
 },cases([
  ['/site/pages/a.html 内引用 /site/img/a.png，不用根路径，选哪项？','../img/a.png','img/a.png','../../img/a.png','先退出 pages，再进入与它同级的 img。'],
  ['当前文档 /site/index.html 链接到同目录的 about.html，选哪个相对路径？','./about.html','../about.html','/about.html','点斜杠表示当前目录，后两种会到根层。'],
  ['外部样式表在 /site/css/main.css，背景图在 /site/img/b.png。CSS 中怎样写相对路径？','../img/b.png','css/img/b.png','/img/b.png','相对 URL 从该外部样式表的位置解析。'],
  ['普通文档中，真正显示的一段正文通常写在哪里？','body','title','meta','body 放页面正文，title 主要用于文档标题，meta 放元数据。'],
  ['把“课表”做成指向 plan.html 的可点击链接，应选哪个属性？','a 的 href','img 的 alt','p 的 title','超链接目标写在 a 的 href 中。'],
  ['图片加载失败时，要为有意义的图片提供文字替代，使用哪个属性？','alt','width','href','alt 提供图片的替代内容，尺寸和链接目标不能代替它。']
 ]));

 add(81,'table-span','合并以后还要写几个格子','在 3×3 表格里改动左上角的占位范围，逐行推算需要的单元格。','HTML 表格 列表 tr td th colspan rowspan 跨行 跨列',
 '三行三列，每个未合并的格子各用一个 td。只让左上角的 A 合并，保持同一个行组内的 tr 数量不变。','将 A 设为跨两行两列，先数第一行的 td，再看第二行为什么只剩下一个。','合并属性包含起始格。被上方或左侧占用的位置不能重复生成 td。行标签按原有行保留。',
 [range('跨行 rowspan',[1,2,3],2),range('跨列 colspan',[1,2,3],2),range('观察行',[1,2,3],2)],
 (r,c,line)=>{
  const sizes=[4-c,r>1?3-c:3,r>2?3-c:3],n=sizes[line-1],s='<td rowspan="'+r+'" colspan="'+c+'">A</td>';
  return result('第 '+line+' 行写 '+n+' 个 td','A 占据 '+r*c+' 个原始位置，只对应一个单元格标签。'+(line>1&&line<=r?'本行先跳过前 '+c+' 个位置。':'从本行左侧开始核对。'),
   [['三行各自的 td 数',sizes.join('、')],['td 总数',10-r*c],['tr 总数',3]],
   picture('span',{r,c,line}),code(['<tr>',...(line===1?['  '+s]:[]),...Array.from({length:n-(line===1?1:0)},()=> '  <td>…</td>'),'</tr>']));
 },i=>{
  const [r,c,l]=[[2,2,2],[1,3,1],[3,1,3],[2,1,1],[3,3,2],[2,3,3]][i],n=l===1?4-c:l<=r?3-c:3;
  return Q('3×3 表只有左上格合并，rowspan="'+r+'"，colspan="'+c+'"。第 '+l+' 行实际写几个单元格标签？',n,'先标记上行占位，再算本行起始标签，共 '+n+' 个。',(n+1)%4,'被合并覆盖的格子不再重复写标签。',(n+2)%4,'rowspan 和 colspan 都包含起点，先画出占位图。');
 });

 add(82,'form-data','看得见的控件都提交吗','开关勾选、名称和禁用状态，实时重建本次提交的字段清单。','表单 form input name id value disabled checkbox label 成功控件',
 '同一表单有只读文本框 class=A 和复选框。复选框 id 为 lab、value 为 on，只有它的属性会改变。按钮不带 name，不发起真实请求。','让复选框在页面上保持选中，拿掉 name 或设置 disabled，观察提交值。再比较只读文本框。','一般要有非空 name、未被禁用并满足相应类型的选中要求。id 供标签关联，不能代替提交的字段名。',
 [pick('勾选状态',['未选','已选'],1),pick('字段名',['name="lab"','无 name']),pick('可用性',['可用','disabled'])],
 (checked,missing,off)=>{
  const include=checked&&!missing&&!off;
  return result('class=A'+(include?'&lab=on':''),include?'两项都在字段清单内，复选框按 name 与 value 提交。':'只读文本框保留。复选框'+[!checked?'未选中':'',missing?'没有 name':'',off?'被禁用':''].filter(Boolean).join('、')+'。',
   [['只读文本框','class=A'],['复选框',include?'lab=on':'未提交'],['字段数',include?2:1]],
   picture('form',{checked,off}),code(['<input name="class" value="A" readonly>','<input type="checkbox" id="lab"','  value="on"'+(missing?'':' name="lab"')+(checked?' checked':'')+(off?' disabled':'')+'>','<label for="lab">加入实验</label>'],2));
 },cases([
  ['复选框 name="art" value="yes" 处于未勾选状态。一般会提交什么？','没有 art 字段','art=no','art=yes','未选中的复选框不产生相应的键值对。'],
  ['输入框 id="n" value="Lin" 未设置 name。常规表单中如何提交？','不生成该字段','n=Lin','id=Lin','id 用于标识元素，提交字段名来自 name。'],
  ['label 的 for="mark" 应当对应控件的哪个属性？','id="mark"','value="mark"','name="mark"','显式关联时 for 匹配控件的 id，名称和值各有用途。'],
  ['普通文本框有 name 和 value，不可编辑但仍希望提交该值，选哪项？','readonly','disabled','去掉 name','只读文本框仍可参与提交，禁用的控件不会提交。'],
  ['同一表单中想让三项互斥单选，关键设置是什么？','同名 radio','同名 checkbox','三个相同 id','同一组单选按钮使用相同的 name，id 则应各不相同。'],
  ['常规 GET 表单提交检索关键字，字段通常放在哪里？','URL 的查询部分','只在标签文字中','URL 的片段标识后','GET 表单的字段会编码为查询参数。']
 ]));

 add(83,'cascade','哪条样式赢了','改变目标元素与选择器，逐条排除不匹配的规则。','CSS 选择器 优先级 层叠 继承 类 ID 后代 伪类',
 '目标是 .box 内的 p，父元素文字为绿色。两个直接声明来自同来源、同一层，没有内联、动画或 !important。后写的规则为橙色。','先让两条类选择器都命中。再改用 ID 和标签作为第二条，解释同样后写为何胜负不同。','先看是否直接匹配，再比较优先级，权重相同时再比较书写先后。继承值只在这里没有直接颜色声明时使用。',
 [pick('目标属性',['class="note" id="tip"','仅 class="note"','均无']),pick('后写选择器',['p','.note','#tip','.box p','.other'],2)],
 (target,j)=>{
  const selectors=['p','.note','#tip','.box p','.other'],weights=['0-0-1','0-1-0','1-0-0','0-1-1','0-1-0'],a=target!==2,b=[true,a,target===0,true,false][j],win=b&&(!a||j!==0)?2:a?1:0;
  const html='<p'+(a?' class="note"':'')+(target===0?' id="tip"':'')+'>今日复习</p>';
  return result(['继承绿色','蓝色生效','橙色生效'][win],!win?'两条规则都没有直接命中，从父元素继承颜色。':a&&b?['类选择器高于标签选择器。','两者优先级相同，后写的声明获胜。','ID 在第一项胜出。','类的数量相同，后者多一个标签选择器。'][j]:'只有一条规则直接命中，另一条不会参与竞争。',
   [['先写 .note',a?'命中 · 0-1-0':'不匹配'],['后写 '+selectors[j],b?'命中 · '+weights[j]:'不匹配']],
   code(['.box {color: green;}', '.note {color: blue;}',selectors[j]+' {color: darkorange;}',html],win),picture('cascade',{win}));
 },cases([
  ['同层普通规则，#a 和 .n 都命中同一段落并设置颜色。哪项优先？','#a','.n','永远是后写者','先比较 ID 选择器数量，#a 在第一项胜出。'],
  ['同来源同层 .red 与 .blue 都命中，.blue 后写，均为普通颜色声明。结果？','.blue 生效','.red 生效','按 class 中的顺序','优先级相同才比较样式表中的出现顺序。'],
  ['父元素指定红色，子元素 p 直接指定蓝色。该 p 的颜色是什么？','蓝色','红色','两色混合','对目标的直接声明优先于从父级继承的值。'],
  ['只想匹配 .menu 的直接子元素 a，该选哪项？','.menu > a','.menu a','.menu + a','大于号限定直接子级，空格还包括更深的后代。'],
  ['同层普通规则 .box p 与 .note 都命中。谁的优先级更高？','.box p','.note','相同','两个选择器都含一个类，但 .box p 多了一个类型选择器。'],
  ['想选 class 同时包含 card 和 hot 的同一个元素，选择器应写什么？','.card.hot','.card .hot','.card, .hot','无空格的复合选择器要求同一元素同时符合两项条件。']
 ]));

 add(84,'box-size','标了宽度还会超出吗','把同一张卡片切换两种盒模型，逐层读出真实占宽。','CSS width 盒模型 内边距 外边距 边框 content-box border-box',
 '一张不收缩的卡片，width: 200px。左右的 padding、border 和 margin 各自相同。外层提供 260px 可用宽度，忽略其他布局因素。','把左右内边距都改为 24px，固定读数。切换 border-box，观察哪一个尺寸发生改变。','content-box 的 width 只含内容。border-box 将内边距和边框计入指定宽度。左右外边距另算。',
 [pick('box-sizing',['content-box','border-box']),range('单侧内边距',[0,8,16,24,32],24,' px'),range('单侧边框',[0,2,4,8],2,' px'),range('单侧外边距',[0,8,12,16,24],12,' px')],
 (border,p,b,m)=>{
  const w=border?200-2*(p+b):200,outer=w+2*(p+b),sum=outer+2*m;
  return result('总占宽 '+sum+' px',sum===260?'刚好用满 260px。':sum>260?'超出 '+(sum-260)+'px。先核对宽度口径，再改数值。':'还余 '+(260-sum)+'px。外边距没有计入边框盒。',
   [['内容宽度',w+' px'],['边框盒',w+' + 2 × ('+p+' + '+b+') = '+outer],['算上外边距',outer+' + 2 × '+m+' = '+sum]],
   picture('box',{w,p,b,m,sum}),code(['width: 200px;','box-sizing: '+(border?'border':'content')+'-box;','padding: '+p+'px; border: '+b+'px solid;','margin: '+m+'px;'],1));
 },i=>{
  const w=160+i*10,p=[8,10,12,14,16,20][i],m=5+i,b=2,mode=i%2,ans=w+2*m+(mode?0:2*(p+b));
  return Q((mode?'border':'content')+'-box，width 为 '+w+'，每侧 padding 为 '+p+'、border 为 2、margin 为 '+m+'，单位 px。含左右外边距占多宽？',ans,mode?'指定宽度已含内边距和边框，再加两侧外边距。':'内容之外再加左右内边距、边框、外边距。',ans-2*m,'题目要求总占宽，还要计入左右外边距。',mode?ans+2*(p+b):w+2*m,'核对 box-sizing 决定哪些量已经计入 width。');
 });

 add(86,'mockup','桌面照着做，手机也能对齐吗','对照目标图和当前页面，找出分栏、间距与断点的差异。','网页设计 照图复原 验收 布局 资源 响应式 手机 断点',
 '目标有页头、两张等宽卡片和页脚。视口宽度小于等于 600px 时改为一列。左右各留 16px，卡片间距 16px，卡片以边框盒计。','先在 960px 下对齐，再检查 600px 和 601px。留意只在分界点出现的偏差。','先分区并核对内容、链接与表单，再量边距、列数和换行位置。像素接近也要重开页面检查资源和操作。这里仅核对布局。',
 [range('视口宽度',[320,390,599,600,601,768,960],600,' px'),pick('单列条件',['小于 600','不大于 600','一直两列']),range('实际间距',[0,8,16,24,32],16,' px')],
 (w,mode,gap)=>{
  const a=w<=600?1:2,b=(mode===0?w<600:mode===1&&w<=600)?1:2,x=(w-32-(a-1)*16)/a,y=(w-32-(b-1)*gap)/b;
  return result(a!==b?'列数不符':gap!==16?'卡片间距不符':'此宽度布局相符',a!==b?'先修正断点。目标在 600px 本身就改为单列。':gap!==16?'分栏正确。单列时也要检查上下间距。':'再试断点两侧，并从实际入口核对资源与控件。仅验证当前宽度不能代替整体验收。',
   [['目标 / 当前列数',a+' / '+b],['目标 / 当前卡宽',x+' / '+y+' px'],['目标 / 当前间距','16 / '+gap+' px']],
   picture('layout',{w,a,b,gap}),code(['.cards { display: grid;','  grid-template-columns: repeat(2, 1fr);','  gap: '+gap+'px; }',...(mode===2?[]:['@media (width '+(mode?'<=':'<')+' 600px) {','  .cards {grid-template-columns: 1fr;}','}'])],a!==b&&mode!==2?3:2));
 },cases([
  ['目标规定不大于 600px 变成单列，恰为 600px 时应怎样？','单列','双列','隐藏卡片','“不大于”包含边界，600 本身也满足条件。'],
  ['视口 960px，两侧各留 20px，中间间距 20px，两个等宽卡片各占多少？','450px','460px','470px','先减去两侧共 40 和中间 20，剩余 900 再平分。'],
  ['设计稿中导航需要能到达作品页。只对照静态截图够吗？','还要点开目标核对','颜色一致就够','只需图片可见','链接行为不能由外观证明，应从实际入口打开并核对目标。'],
  ['在自己电脑显示正常，换文件夹后图片丢失。首先检查什么？','资源是否随项目打包，路径能否解析','只改背景色','加大字体','本机绝对路径和遗漏文件都可能造成移动后丢图。'],
  ['目标是横向四张卡片，父容器内宽 830px，间距 10px，无额外外边距。每张宽多少？','200px','197.5px','207.5px','四张之间有三个间距，先从 830 减 30，再除以 4。'],
  ['要核对 768px 及以下改为单栏，哪组宽度最容易暴露边界错误？','767、768、769','320、375、390','1024、1280、1440','在断点本身与两侧分别验证，能发现是否漏写等号。']
 ]));
})();
