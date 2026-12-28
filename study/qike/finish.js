/* 每课一道读图判断，答案只在选择后显示，不计入“已掌握”。 */
(() => {
'use strict';
const probes = {
 12:['断点两侧都逼近 3，点上的值却是 5。这个点的极限是多少？','3','5','极限看邻近趋势。点值是 5，所以函数在这里不连续。'],
 13:['骑行轨迹上，两点的位移差除以时间差，得到哪个量？','平均速度','瞬时速度','先算一段时间内的平均速度。时间间隔趋于零且极限存在，才得到瞬时速度。'],
 14:['曲线上某处的切线斜率是 2。该处法线的斜率是多少？','−1/2','−2','两条直线互相垂直，且斜率都存在时，斜率的乘积等于 −1。'],
 15:['纸板剪角做盒子。剪角再变大，容积一定会增加吗？','不一定','一定会','高度增加时，底面也在变小。先列可行范围，再比较体积。'],
 16:['水池每分钟流入 2 升。只知道流速，能确定 5 分钟后的总水量吗？','还缺初始水量','总共 10 升','10 升是增加量。不同的初始水量，对应原函数里不同的常数。'],
 17:['前 2 秒每秒收到 3 MB，接着 1 秒每秒收到 5 MB。一共多大？','11 MB','8 MB','每段用速率乘以时长，然后相加。3 × 2 + 5 × 1 = 11。'],
 19:['如果一个向量是平面的法向量，它与平面内任意方向的点积是多少？','0','1','法向量垂直于平面内的方向，所以点积为零。'],
 20:['在山坡上只沿 x 轴方向测坡度。求对 x 的偏导时，y 怎么处理？','保持不变','跟着 x 变化','只让 x 变化，把 y 当成常数，得到这个方向上的局部变化率。'],
 21:['给花坛换一个方向切条，什么必须保持不变？','覆盖的区域','积分限的写法','换序后重新读投影和边界，所有切条仍要正好覆盖原区域。'],
 23:['Please book a seat. 这句话里的 book 表示什么？','预订','书本','please 后接动词原形，a seat 是它的宾语。'],
 25:['Lily lost her key, so she went back. 这里的 she 指谁？','Lily','her key','把 Lily 代回后半句，主语和动作一致。so 引出结果。'],
 26:['The files ___ saved yesterday. 选择与主语和时间都一致的形式。','were','was','files 是复数，yesterday 表示过去。被动语态用 were saved。'],
 27:['The book that I borrowed is new. 主句的谓语是哪一个？','is','borrowed','that I borrowed 限定 book。把这一段暂时收起就能读出 The book is new.'],
 28:['Only then did he notice the error. 还原常规语序时怎样处理 did？','用过去式 noticed','保留 did noticed','这里 did 帮助构成倒装。还原后是 He noticed the error only then.'],
 29:['原文说 Some students walk to school. 能据此断定所有学生都步行上学吗？','证据不足','可以断定','some 只说明有一部分。结论中的 all 超出了原句能支持的范围。'],
 30:['Not all the books are new. 哪个译法保留了原句的否定范围？','并非所有书都是新的','所有书都不是新的','not all 是否定“全部”这一判断，不能翻译成“全部都不”。'],
 31:['写一封改期通知，读者最需要先看到哪一项？','新的日期和时间','更客气的结束语','先交代变动和新的安排，再核对称呼、落款与语气。'],
 36:['两个文件同名，怎样确认刚才改的是哪一份？','看完整保存路径','只看文件名','目录不同就可能是两个文件。核对路径，再重新打开刚才保存的副本。'],
 37:['标题只是手动放大加粗，自动目录没有收录。先检查什么？','标题样式和级别','页边距','外观相同不代表层级相同。应用相应标题样式后再更新目录。'],
 41:['浏览器按网址请求一份讲义，哪一方返回这份资源？','提供讲义的服务器','本机的地址栏','客户端发出请求，服务器根据路径找到资源并返回响应。'],
 33:['程序要把两个整数相加，实际执行加法的是哪一部分？','运算器','控制器','控制器组织指令执行，运算器承担算术或逻辑运算。'],
 34:['一幅未压缩的 100 × 100 像素图像，每像素 24 位。仅像素数据占多少字节？','30 000 字节','240 000 字节','100 × 100 × 24 得到位数。每 8 位为 1 字节，还要除以 8。'],
 39:['按成绩排序时，只移动成绩列会发生什么？','姓名和成绩可能错位','整条记录跟着走','应把同一行的相关字段一起排序，再核对图表的数据范围。'],
 40:['只让一页中的某张图片出现，应该设置什么？','对象动画','幻灯片切换','对象动画作用于页内元素。切换发生在幻灯片之间。'],
 42:['把名单中的姓名逐一放进邀请函，应该使用什么？','邮件合并','自动目录','邮件合并关联数据源和合并域。自动目录依赖标题层级。'],
 43:['学号 0017 需要完整保留，导入前先把这一列设成什么类型？','文本','普通数值','编号用于识别。按文本导入可以保留开头的零。'],
 44:['图表导出后与结论对不上。先比对哪一项？','来源数据和系列','幻灯片主题','从原表到图表、再到输出稿逐步核对，先找到数字第一次发生变化的地方。'],
 46:['源文件已修改，运行结果还是旧的。优先核对什么？','编译目标和运行路径','编辑器字体','确认保存了正确的源文件，编译链接成功，运行的也是新生成的程序。'],
 47:['int stock = 7; stock = 3; 第二句会把原来的 7 加进去吗？','直接写入 3','结果变为 10','右边是常数 3。只有表达式确实读取 stock 时，旧值才参与计算。'],
 48:['C 语言里，3 和 4 都是 int。表达式 3 / 4 的结果是多少？','0','0.75','两个整数相除会截去小数部分。先写成 3.0 / 4 才得到浮点结果。'],
 49:['int n; 使用 scanf("%d", …) 读一个整数，省略处应该填什么？','&n','n','scanf 需要知道把结果写入哪个位置。&n 提供变量 n 的地址。'],
 50:['if (score >= 60) 成立时通过。score 正好等于 60，走哪一支？','通过','未通过','比较符 >= 包含相等的边界。'],
 53:['函数返回一个整数。调用处只写 f();，返回值会自动存到变量 a 吗？','不会','会','需要显式写出 a = f(); 或用其他表达式接收返回值。'],
 54:['p 指向一个有效的 int 对象。*p = 8; 改变了什么？','被指向的整数','指针存放的地址','*p 指向地址对应的对象。改写 p 本身才会改变指向。'],
 55:['while (i < 3) 从 i = 0 开始，每轮 i++ 一次。循环体执行几轮？','3 轮','4 轮','i 取 0、1、2 时会进入循环。到 3 时条件已不成立。'],
 58:['SQL 语句 SELECT name FROM student WHERE score >= 60 中，哪一部分选择输出列？','SELECT name','WHERE score >= 60','WHERE 用来筛行。SELECT 决定最终显示哪些列或表达式。'],
 60:['只写 ORDER BY name，能自动去掉重名记录吗？','不能','能','排序只改变顺序。按输出列组合去重需要 DISTINCT。'],
 63:['一个子查询可能返回多个编号，要判断某编号是否在结果里，可以用哪个运算符？','IN','单值等号 =','IN 用来判断集合成员。单值比较需要保证子查询至多返回一个值。'],
 64:['样本里暂时没有重名，能直接说明姓名列必须唯一吗？','还要看业务规则','必须唯一','当前数据的现象不等于约束。建表时要看题目是否要求永久唯一。'],
 65:['题目要求保留整列数据，只取消一个约束。应该移除什么？','对应的约束','整列','先核对约束和列名。删除列会同时丢掉列中的数据。'],
 66:['只想修改指定编号的一行。动手前怎样核对影响范围？','用相同条件先查询','省略筛选条件','先用同一 WHERE 条件查询并确认目标记录，避免影响其他行。'],
 67:['要在现有表里增加一个字段，这属于哪一类操作？','修改表结构','新增记录','字段对应列，新增列属于结构更改。新增记录是在原有字段下增加行。'],
 70:['路径图里有交换机和打印机。先判断哪件事？','设备实际怎样相连','把设备名单按顺序背出','按端点和连线追踪数据，未经过的设备不会因为列在图中就加入路径。'],
 72:['交换机收到一帧，更新地址表时学习的是哪个地址？','源 MAC 地址','目的 MAC 地址','学习源地址与入端口的对应关系，再根据目的地址决定转发。'],
 74:['同一目标同时匹配 /16 和 /24 两条路由，按最长前缀匹配选择哪一条？','/24','/16','匹配前缀越长，覆盖范围越具体。前提是两条路由都匹配目标地址。'],
 75:['访问其他网段时，以太网帧要先交给本地网关。此时目的 MAC 应是谁的？','下一跳网关的','远端主机的','本跳链路交付使用下一跳的硬件地址，最终目的 IP 仍指向远端。'],
 76:['TCP 已连续收到编号 100 到 149 的数据字节。下一个期望的字节编号是多少？','150','149','在此之前的数据也已连续收到时，累计确认号指向下一个期望收到的字节。'],
 77:['域名和地址的对应关系还在有效缓存中。打开网页时可能省掉哪一步？','向外发起 DNS 查询','解释页面内容','有效缓存可能直接给出所需地址。是否省略其他步骤，要看连接和资源状态。'],
 80:['页面位于 pages/list.html，图像位于同一项目的 img/a.png。相对路径怎样写？','../img/a.png','img/a.png','先从 pages 回到上一级，再进入 img 目录。'],
 81:['表格第一行的一个单元格设置 rowspan="2"。下一行还需在同一列补一格吗？','该位置已占用','要补一个空格','跨行单元格已占据下一行的相应位置，重复添加会使后面的列错位。'],
 82:['文本框只有 id，没有 name。按常规提交 HTML 表单时，会得到这个字段吗？','不会','会','常规表单提交需要用 name 作为字段名。id 可用于关联 label。'],
 83:['想只改变当前栏目颜色。先判断选择器的哪一件事？','匹配到哪些元素','是否写在文件开头','先找真正被选中的元素，再比较相关规则的优先关系和继承。'],
 85:['卡片右上角要贴一个绝对定位的角标，哪个设置能让卡片成为它的定位参照？','父卡片设 relative','只把文字右对齐','在此场景中，最近的已定位祖先可以为绝对定位的角标建立包含块。'],
 86:['换一个筛选条件后，书卡从三张变成一张。先核对什么？','筛选结果和书名','卡片之间的间距','先确认数据和数量，再判断少显示的书是被筛掉、换行，还是被遮住。']
};

function el(tag,cls,text){
 const n=document.createElement(tag);n.className=cls;
 if(text!==undefined)n.textContent=text;
 return n;
}
function button(text,cls,onClick){
 const n=el('button',cls,text);
 n.type='button';n.addEventListener('click',onClick);
 return n;
}
function mountQuestion(stage,u) {
 const fig=stage.querySelector('.lesson-art');
 if(!fig||!probes[u.id])return;
 const img=fig.querySelector('img'),caption=fig.querySelector('figcaption');
 const art=button('', 'diagram-focus',()=>window.studyShelf.book(u.id));
 art.setAttribute('aria-label','打开教材图解与原页，'+u.scene);
 art.title='放大图解与原页';
 art.append(img,el('span','diagram-zoom','↗'));
 const [stem,yes,no,answer]=probes[u.id];
 const options=el('div','probe-options');
 options.setAttribute('role','group');
 options.setAttribute('aria-labelledby','probe-title');
 const q=el('p','probe-title',stem);
 q.id='probe-title';
 const feedback=el('div','probe-reply');
 feedback.setAttribute('aria-live','polite');
 const retry=button('再试一次','probe-retry',()=>{
   for(const b of options.children){
     b.removeAttribute('data-result');
     b.setAttribute('aria-pressed','false');
   }
   feedback.replaceChildren();
   options.firstElementChild.focus({preventScroll:true});
 });
 const choose=b=>{
   const correct=b.textContent===yes;
   for(const opt of options.children){
     opt.setAttribute('aria-pressed',String(b===opt));
     if(b===opt)opt.dataset.result=correct?'yes':'no';
     else opt.removeAttribute('data-result');
   }
   feedback.replaceChildren(el('strong','',correct?'答对了。':'再想一想。'),document.createTextNode(answer+' '),retry);
 };
 const choices= ((u.id*7+Math.floor(u.id/4))%2) ? [yes,no]:[no,yes];
 for(const str of choices){
   const opt=button(str,'probe-choice',()=>choose(opt));
   opt.setAttribute('aria-pressed','false');options.append(opt);
 }
 const kicker=el('div','probe-kicker','看图想一想');
 caption.replaceChildren(kicker,q,options,feedback);
 fig.replaceChildren(art,caption);
}
window.enhanceReading=mountQuestion;
function ready(){
 const get=id=>document.getElementById(id);
 const lesson=get('lesson');
 const closeTopic=()=>{
  if(get('study-modal').open)get('study-modal').close();
 };
 window.addEventListener('hashchange',event=>{
   if(event.oldURL.includes('#/topic/')&&!location.hash.startsWith('#/topic/'))closeTopic();
 },true);
 const nav=document.querySelector('.sn-nav');
 if(nav){
  nav.addEventListener('click', e=>{
   const a=e.target.closest('a');
   if(a?.dataset.page==='home'&&document.body.classList.contains('sn-out')&&location.hash==='#/home')scrollTo(0,0);
  });
 }
 // 只同步本机可见控件，不读取其他项目或站点的学习数据。
 const modal=get('study-modal');
 modal.addEventListener('close',()=>{
   if(modal.open||modal.dataset.originHash!==location.hash)return;
   if(location.hash.startsWith('#/topic/')&&document.body.classList.contains('sn-class')){
     const id=lesson.dataset.unit,step=lesson.querySelector('[aria-selected=true]')?.dataset.step;
     if(id&&step)history.replaceState(null,'','#/lesson/'+id+'/'+step);
   }
 });
 // 直接进入课内读图时，保留点按与键盘操作。
 const u=window.COURSE.units.find(x=>+x.id===+lesson.dataset.unit);
 if(u&&get('stage')?.querySelector('.lesson-art:not(:has(.probe-title))'))mountQuestion(get('stage'),u);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
