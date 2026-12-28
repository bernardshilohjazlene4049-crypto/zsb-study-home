/* 数据库 · each scene supplies its own controls, explanation and transfer problems. */
(()=>{
 'use strict';
 const {add,pick,range,fmt,result,grid,flow,code,words,bars,cells,picture,challenge:Q,cases}=globalThis.QikeWorkshop;

 // All table operations are pure transformations of this small, fictional data set.
 const data=[[1,'林','甲',60],[2,'周','乙',78],[3,'唐','甲',90],[4,'林','甲',null],[5,'何','乙',78]];
 const disp=a=>a.map(v=>v===null?'NULL':v),headers=['编号','姓名','班级','分数'];
 const table=(a=data,focus=-1)=>grid(headers,a.map(disp),focus);
 const count=(label,n)=>n+' '+label;
 add(58,'select','要查哪些行、哪几列','先圈出满足条件的记录，再只保留指定列。','SQL Server SELECT FROM WHERE 单表查询 输出列',
 '成绩表 S 中每行是一个编号的记录。查某个班的成绩，注意两人可能同名。这里只比较行的内容，不要求顺序。','只查甲班姓名，保留这次结果。改为同时输出编号，确认有没有人消失。','先从 FROM 找表，按 WHERE 筛行，再按 SELECT 决定输出的列。省略 DISTINCT 时，同名也保留。',
 [pick('查哪个班',['全部','甲','乙'],1),pick('输出什么',['姓名','编号和姓名','姓名和分数','所有列'])],
 (group,cols)=>{
  const g=['','甲','乙'][group],sel=[[1],[0,1],[1,3],[0,1,2,3]][cols],out=data.filter(x=>!g||x[2]===g),names=sel.map(i=>headers[i]);
  return result(out.length+' 行 × '+sel.length+' 列','原表有 5 条记录。'+(cols===0&&group!==2?'两个“林”对应不同编号，都会出现。':'选择列不会自行去重。'),
   [['取表','S'],['筛行',g?g+'班':'全部'],['取列',names.join('、')]],
   code(['SELECT '+(cols===3?'*':names.join(', ')),'FROM S',...(g?["WHERE 班级=N'"+g+"'"]:[])],0),table(),grid(names,out.map(r=>disp(sel.map(i=>r[i])))));
 },cases([
  ['S 中有 4 名甲班学生，两人同名。SELECT 姓名 FROM S WHERE 班级=N\'甲\' 返回几行？','4 行','3 行','1 行','只选姓名并没有去重，符合条件的每条记录占一行。'],
  ['S 有编号、姓名、班级三列。SELECT 编号,姓名 FROM S 的结果有几列？','2','3','1','SELECT 后列出了两个字段，来源表本身有几列不影响这个结果。'],
  ['只查分数至少 60 的学生，应写什么行条件？','WHERE 分数>=60','WHERE 分数>60','SELECT 分数>=60','“至少”包含 60，WHERE 才是筛选行的位置。'],
  ['成绩表允许重名，想唯一定位一名学生，已知编号是主键。选哪一列？','编号','姓名','班级','主键值不重复也不为空，姓名和班级没有这种保证。'],
  ['S 有 6 行 4 列，没有其他条件。SELECT * FROM S 返回什么？','6 行 4 列','4 行 6 列','6 行 1 列','星号选取表中各列，省略筛选时保留所有行。'],
  ['只要乙班的“姓名”，班级列必须出现在 SELECT 后吗？','不用，可只在 WHERE 里写','必须','两处都不能写','用于筛选的列不要求一定在结果中显示。']
 ]));

 add(59,'sql-null','空值通过筛选了吗','给每条记录标出真、假或未知，再让 WHERE 放行。','SQL NULL 空值 BETWEEN IN LIKE IS NULL AND OR 括号',
 'S 中有一位同学未登记分数。三值逻辑中，WHERE 只保留结果为真的行。按 SQL Server 常用的 ANSI_NULLS ON 规则判断。','把条件从“范围内”改为“范围外”，空值去了哪里？再显式加入空值，检查返回的编号。','NULL 代表未知，涉及 NULL 的普通比较通常得到未知。NOT 未知仍是未知，检测空值用 IS NULL。',
 [pick('筛选规则',['区间内','区间外','区间外或空值','只取空值']),range('下界',[55,60,65,75],60),range('上界',[78,80,90],80)],
 (mode,a,b)=>{
  const pred='分数 BETWEEN '+a+' AND '+b,where=[pred,'NOT ('+pred+')','NOT ('+pred+') OR 分数 IS NULL','分数 IS NULL'][mode];
  const rows=data.map(([id,,,v])=>[id,v===null?'NULL':v,mode===3?(v===null?'真':'假'):v===null?(mode===2?'真':'未知'):((v>=a&&v<=b)===(mode===0)?'真':'假')]);
  const keep=rows.filter(x=>x[2]==='真');
  return result('保留 '+keep.length+' 行','BETWEEN 包含两端。未登记的第 4 行在当前条件下为“'+rows[3][2]+'”。',
   [['选中编号',keep.map(x=>x[0]).join('、')||'无'],['未知',count('行',rows.filter(x=>x[2]==='未知').length)]],
   code(['SELECT 编号 FROM S','WHERE '+where],1),grid(['编号','分数','条件','保留'],rows.map(r=>[...r,r[2]==='真'?'✓ 是':'否']),3));
 },cases([
  ['分数为 NULL 时，WHERE 分数<>60 会选中此行吗？','不会，结果未知','会，不是 60','会，按 0 处理','空值不代表 0。普通不等比较也可能得到未知。'],
  ['哪些数满足 BETWEEN 60 AND 80？只看两端的 60 和 80。','两个都满足','只有 60','两个都不满足','BETWEEN 等价于同时达到下界并且不超过上界。'],
  ['姓名恰为两个汉字，首字为林。其他字符均为普通汉字，选哪个模式？',"LIKE N'林_'","LIKE N'林%'","LIKE N'_林'","下划线只匹配一个字符。百分号允许零个或多个字符。"],
  ['条件为 A OR B AND C。若 A 真、B 假、C 假，结论是什么？','真','假','未知','AND 先于 OR 求值，左侧 A 已为真。'],
  ['乙班中只需选 1、3、5 三个编号，哪种编号条件准确？','编号 IN (1,3,5)','编号 BETWEEN 1 AND 5','编号=1 AND 编号=3','IN 枚举允许值，连续区间还会带入 2 和 4。'],
  ['未登记分数用 NULL 表示，应使用哪一项筛选？','分数 IS NULL','分数 = NULL','分数 = 0','检测空值用 IS NULL。零分是一种明确分数。']
 ]));

 add(60,'order','并列时看哪一列','保留重复分数，逐步加上班级和编号，看哪些组合才能合并。','SQL DISTINCT ORDER BY ASC DESC 排序 去重 多列 并列',
 '只看 S 中已登记的四行。编号 2 和 5 同为乙班 78 分。先投影再按完整的输出行去重。','只选分数并去重，然后在输出中加入编号。看 78 分留下了几行。','DISTINCT 作用于整行输出。ORDER BY 先按第一列排序，主排序值相同才看下一列，未指定时不能承诺并列项的先后。',
 [pick('输出列',['分数','分数和班级','分数和编号'],2),pick('重复行',['保留','DISTINCT']),pick('排序',['分数升序','分数降序','分数降序，再按第 2 列升序'])],
 (cols,distinct,mode)=>{
  const idx=[3,2,0][cols],names=['分数',...(cols?[headers[idx]]:[])],a=data.filter(r=>r[3]!==null).map(r=>[r[3],...(cols?[r[idx]]:[])]);
  const b=distinct?a.filter((r,i)=>i===a.findIndex(v=>JSON.stringify(v)===JSON.stringify(r))):a;
  b.sort((x,y)=>(mode?-1:1)*(x[0]-y[0])||(mode===2&&cols===2?x[1]-y[1]:0));
  return result('输出 '+b.length+' 行',mode===2&&!cols?'只输出一列时，此处自动省略第二排序列。':cols===2&&mode!==2?'两个 78 分的先后只是一种可能。加上编号才能保证顺序。':'只有所有输出列都相同的行才可能合并。',
   [['原记录','4 行'],['折叠',4-b.length+' 行'],['78 分',b.filter(x=>x[0]===78).length+' 行']],
   code(['SELECT '+(distinct?'DISTINCT ':'')+names.join(', '),'FROM S WHERE 分数 IS NOT NULL','ORDER BY 分数 '+(mode?'DESC':'ASC')+(mode===2&&cols?', '+names[1]+' ASC':'')],2),grid(names,b));
 },cases([
  ['原行 (甲,80)、(乙,80)、(甲,80)。SELECT DISTINCT 班级,分数 有几行？','2','1','3','两条甲班 80 完全相同，乙班 80 仍是另一组。'],
  ['编号 3 和 8 都是 90 分。ORDER BY 分数 DESC, 编号 ASC，谁靠前？','3','8','无法判断','主键值较小的编号按第二排序项升序排在前面。'],
  ['若两人成绩相同，只写 ORDER BY 分数 DESC，编号小的必在前吗？','不保证','一定在前','一定在后','缺少能打破并列的排序键。不能依赖插入顺序。'],
  ['分数列为 90、60、90，SELECT DISTINCT 分数 返回几行？','2','1','3','只输出分数，重复的两个 90 可以合并。'],
  ['ORDER BY 班级 ASC, 分数 DESC 先比较什么？','先班级，再组内分数','先分数','只看班级','第一排序列优先，同一班级内才按分数降序。'],
  ['三条记录的编号互不相同，姓名相同。SELECT DISTINCT 编号,姓名 返回几行？','3','1','2','编号不同，所以完整的输出组合全都不同。']
 ]));

 add(61,'group','先筛学生还是先筛班级','同步看原始行数、非空计数和分组后留下的班级。','SQL COUNT AVG GROUP BY WHERE HAVING 聚合 空值 统计',
 '成绩表 S 按班级分组。查询满足人数要求的班级，并同时统计有效成绩、计算平均分。','不加分数条件时比较甲班两个 COUNT。再限定分数至少 70，观察哪些组通过人数门槛。','WHERE 先筛行，GROUP BY 再归组，HAVING 最后筛组。COUNT(*) 数行，COUNT(分数) 和 AVG(分数) 忽略 NULL。',
 [pick('行条件',['全部','分数 ≥ 70','分数 ≥ 80']),pick('计数口径',['COUNT(*)','COUNT(分数)']),range('组内至少',[1,2,3],2)],
 (mode,col,n)=>{
  const x=data.filter(r=>!mode||r[3]!==null&&r[3]>=[0,70,80][mode]),groups=['甲','乙'].map(g=>{
   const all=x.filter(r=>r[2]===g),scores=all.filter(r=>r[3]!==null).map(r=>r[3]);
   return [g,all.length,scores.length,scores.length?fmt(scores.reduce((a,b)=>a+b)/scores.length):'NULL',(col?scores:all).length>=n?'通过':'淘汰'];
  }).filter(r=>r[1]);const yes=groups.filter(r=>r[4]==='通过');
  return result('返回 '+yes.length+' 个班','表中列出筛组之前存在的班级。没有一行入组时，该班不会出现在分组表里。',
   [['筛行后',x.length+' 行'],['分组后',groups.length+' 组'],['留下',yes.map(r=>r[0]).join('、')||'无']],
   code(['SELECT 班级, COUNT(*), COUNT(分数),','       AVG(1.0*分数) FROM S',...(mode?['WHERE 分数 >= '+[0,70,80][mode]]:[]),'GROUP BY 班级','HAVING COUNT('+(col?'分数':'*')+') >= '+n],mode?4:3),grid(['班','行数','有分','均分','筛组'],groups));
 },cases([
  ['一组分数是 80、NULL、60。COUNT(*) 与 COUNT(分数) 分别是？','3 和 2','2 和 3','都是 3','行有三条，非空分数只有两条。'],
  ['分数为 70、90、NULL，AVG(分数) 为多少？','80','约 53.33','NULL','只用非空的 70 和 90 求平均，分母为 2。'],
  ['要保留人数至少 5 的班级，分组后接哪一句？','HAVING COUNT(*)>=5','WHERE COUNT(*)>=5','HAVING 编号>=5','人数是分组后的聚合量，需要在 HAVING 中筛选。'],
  ['统计及格人数，要求先去掉分数低于 60 或空值的行。应该写什么？','WHERE 分数>=60','HAVING AVG(分数)>=60','WHERE 分数>60','需要逐行判断，及格线本身也要保留。'],
  ['仅按班级分组，结果中能直接列出每个人的姓名吗？','不能直接列出','可以任选一人','默认最后一人','SQL Server 中这里的姓名既未分组也未聚合，组内可能有很多个名字。'],
  ['已有一组的两条分数均为 NULL，COUNT(分数) 和 AVG(分数) 是？','0 和 NULL','0 和 0','2 和 NULL','有效值个数为 0，平均值没有可计算的样本，得到 NULL。']
 ]));

 add(63,'subquery','等号右边回来几行','让内层查询分别返回零行、一行和多行，再选比较方式。','SQL 子查询 IN 标量 集合 多行 内层 外层',
 '报名表 R 中按活动选出参加者编号，再到 S 表查姓名。这里的编号均不为空，每人每项至多一次。','先选两人报名，用等号预测结果。再改用 IN，观察外层保留的记录。','标量子查询要返回一列至多一行。零行作标量时得到 NULL，多行会报错。IN 适用于集合成员判断。',
 [pick('活动报名',['无人','2 号','2、5 号'],2),pick('比较方式',['=','IN'])],
 (j,mode)=>{
  const ids=[[],[2],[2,5]][j],err=!mode&&j===2,yes=err?[]:data.filter(r=>ids.includes(r[0]));
  return result(err?'标量子查询返回多行':'选中 '+yes.length+' 人',err?'不能替你任取第一行。确认题意为“其中之一”后改用 IN。':mode?'对每条外层记录，检查编号是否属于这组结果。':j?'比较的是唯一返回的编号。':'标量子查询得到 NULL，等号比较不会为真。',
   [['内层',ids.length+' 行 × 1 列'],['可用于当前比较',err?'否':'是'],['外层结果',err?'报错':yes.map(r=>r[1]).join('、')||'空集']],
   code(['SELECT 姓名 FROM S','WHERE 编号 '+(mode?'IN':'=')+' (','  SELECT 编号 FROM R','  WHERE 活动号 = '+(j+1)+')'],1),flow([ids.length?ids.join('、'):'空集',mode?'属于':'等于',err?'报错':yes.length+' 人'],err?1:2,'从内层读到外层'));
 },cases([
  ['内层返回一列两行 1、3。WHERE 编号 = (子查询) 会如何？','报错','只取 1','选中 1 和 3','标量上下文不允许子查询返回多行。'],
  ['想选编号属于报名表编号集合的人，用哪个运算符？','IN','=','<>','IN 可处理多个可能值，逐行检查成员关系。'],
  ['用等号比较一个返回零行的单列标量子查询，哪项正确？','按 NULL 比较','按 0 比较','按空字符串比较','零行标量子查询得到 NULL，并非数值零或空串。'],
  ['内层是无分组的 SELECT MAX(分数) FROM S，表中无行，得到什么？','一行 NULL','零行','一行 0','没有 GROUP BY 的单个聚合仍返回一行。空集上 MAX 为 NULL。'],
  ['已知编号非空，3 NOT IN (1,NULL) 的逻辑值是？','未知','真','假','3<>1 为真，但 3<>NULL 为未知，两者逻辑与仍未知。'],
  ['只比较一个编号，子查询却 SELECT 编号,姓名 给 IN。SQL Server 能直接这样比较吗？','不能，需一列','可以，忽略姓名','可以，只看姓名','标量的成员判断要求内层也返回对应的一列。']
 ]));

 add(64,'constraints','哪一道约束拦住了新行','给记录换编号、班号和分数，逐项检查主键、外键、默认值与范围。','SQL Server CREATE TABLE PRIMARY KEY FOREIGN KEY CHECK DEFAULT NOT NULL',
 '练习表已有编号 1，合法班号为 10、20。编号为主键，班号非空且有外键。分数非空，默认 60，范围 0～100。','保持其余字段合法。依次试省略分数、明确填 NULL 和填 101，再制造一个重复编号。','先对省略的列应用默认值，再逐项核对候选行。显式 NULL 不会自动替换为默认值。下方列出所有不符合的规则。',
 [pick('编号',['2（新）','1（已有）']),pick('班号',['10','20','30']),pick('分数',['省略','NULL','0','101'])],
 (old,j,k)=>{
  const id=old?1:2,g=(j+1)*10,s=[60,null,0,101][k],rules=[['主键',id,!old],['外键',g,g!==30],['非空',s??'NULL',s!==null],['范围',s??'未知',s===null||s<=100]];
  const bad=rules.filter(r=>!r[2]).map(r=>r[0]);
  return result(bad.length?'不满足 '+bad.join('、'):'可以新增 1 行',k===0?'列清单省略分数，使用默认值 60。':k===1?'范围条件对 NULL 为未知，真正拦住它的是 NOT NULL。':'0 和 100 是允许的两个端点。班号必须在被引用表中存在。',
   [['新编号',id],['班号',g],['候选分数',s??'NULL']],
   code(['INSERT INTO 成绩(编号,班号'+(k?',分数':'')+')','VALUES ('+id+','+g+(k?','+(s??'NULL'):'')+')']),grid(['检查','值','结论'],rules.map(([a,b,c])=>[a,b,c?'未拦截':'不满足']),rules.findIndex(r=>!r[2])));
 },cases([
  ['分数列 NOT NULL DEFAULT 60，添加时列清单省略分数，其他列合法。分数为多少？','60','NULL','0','省略该列时由默认约束提供数值。'],
  ['列 NOT NULL DEFAULT 60，明确插入 NULL 会怎样？','违反非空','自动填 60','自动填 0','显式写入 NULL 和请求 DEFAULT 是两件不同的事。'],
  ['已有主键编号 5，再插入另一个编号 5，姓名不同。可以吗？','不可以','姓名不同就可以','覆盖旧记录','主键值不允许重复，INSERT 不会默认执行更新。'],
  ['班号列有外键，班级表只有 1 和 2。新行填 3 能通过吗？','不能','能，新建班级','能，自动改成 1','非空外键值必须能匹配被引用的键。'],
  ['只设置 CHECK(分数 BETWEEN 0 AND 100)，列允许 NULL。单看此约束，NULL 会怎样？','不被拦截','判为零分','必定拒绝','CHECK 对未知结果不拒绝。要禁止空值还需 NOT NULL。'],
  ['选课表以学号和课号为联合主键，已有 (1,2)。其他条件满足时哪项可再插入？','(1,3)','(1,2)','(NULL,2)','组合整体不能重复，每一主键列也都不能为 NULL。']
 ]));

 add(65,'alter','改的是列还是记录','观察字段定义和已有记录，先锁定要保留的内容。','SQL Server ALTER TABLE ADD ALTER COLUMN DROP COLUMN 修改表结构',
 '纸面表 T 只有编号和备注，备注为 nvarchar(8) NULL，由普通汉字组成，无依赖约束。这里仅展示结构变化的模拟结果。','将备注改为 2 个字符，切换已有数据长度。再比较新增一列与移除备注时原有两行是否还在。','先辨认修改对象。缩短列前检查已有值，改变结构不等于给某条记录改值。删除列会失去这整列的数据。',
 [pick('改动',['新增可空列','缩到 2','扩到 12','移除备注']),pick('原有备注',['均为两字','含四字'],1)],
 (op,long)=>{
  const note=long?'需要复查':'复查',error=op===1&&long,header=['编号','备注',...(op===0?['组号']:[])],lines=[[1,note],[2,'完成']];
  if(op===3)header.pop();
  const after=lines.map(r=>op===3?[r[0]]:op===0?[...r,'NULL']:r),commands=['ADD 组号 int NULL','ALTER COLUMN 备注 nvarchar(2) NULL','ALTER COLUMN 备注 nvarchar(12) NULL','DROP COLUMN 备注'];
  return result(error?'已有内容过长，改列失败':header.length+' 列，仍为 2 行',error?'不能假设系统会替你保留前两个字。当前结构保持不变。':['原行保留，新的可空列暂为 NULL。','已有值都装得下。','长度增加，已有内容保持不变。','编号和两行记录还在，原备注内容不再保留。'][op],
   [['改前','2 列，2 行'],['改后备注容量',op===3?'已移除':(error?8:[8,2,12][op])+' 个普通汉字']],
   code(['ALTER TABLE T',commands[op]],1),grid(['编号','原备注'],lines),grid(header,after));
 },cases([
  ['要给表 S 添加可空的年龄列，选哪一句？','ALTER TABLE S ADD 年龄 int NULL','UPDATE S SET 年龄=20','INSERT INTO S VALUES(20)','ADD 改变列定义，另外两项分别改行和加行。'],
  ['SQL Server 中要加长现有列备注，ALTER TABLE T 后接什么？','ALTER COLUMN 备注 nvarchar(50) NULL','ADD 备注 nvarchar(50)','DROP COLUMN 备注','修改已有列用 ALTER COLUMN，并写出新类型、长度和可空性。'],
  ['移除没有依赖的备注列，想保留其他列。应选择什么？','DROP COLUMN 备注','DELETE FROM T','DROP TABLE T','移除的是一个字段，不能清除所有行或整张表。'],
  ['把 nvarchar(10) 缩为 nvarchar(2)，某行已有“认真核对”。先查什么？','已有值是否过长','编号是否连续','行数是否为偶数','四个普通汉字无法放进两个编码单元，需先处理超长数据。'],
  ['已有 8 行，新增一个无默认值的可空列后记录总数是多少？','8','9','0','增加列改变的是宽度，原来的记录数不变。'],
  ['只想撤销名为 CK_score 的检查约束，保留分数列。ALTER TABLE T 后接什么？','DROP CONSTRAINT CK_score','DROP COLUMN 分数','DELETE FROM T','约束是独立的结构对象，去掉它不要求删除分数列。']
 ]));

 add(66,'mutations','先圈出会被改的记录','预览同一条件用于查询、修改和删除时的影响范围。','SQL UPDATE DELETE INSERT SET WHERE 数据修改 影响行数',
 '用虚构表 S 做纸面演算。每次切换都从原表开始。可以先查，再把被选中的分数统一改为 80，或模拟移除记录。','先定位同名“林”，再改为唯一编号。比较两种条件的命中人数，最后检查省略条件的后果。','先用相同的条件核对行数与编号。UPDATE 改列值，DELETE 减少记录数，省略 WHERE 将涉及所有行。',
 [pick('行条件',['编号 = 1','姓名为林','无 WHERE','编号 = 9']),pick('动作',['先查','改为 80','移除行'])],
 (j,mode)=>{
  const hits=data.filter(r=>[r[0]===1,r[1]==='林',true,r[0]===9][j]),where=['WHERE 编号=1',"WHERE 姓名=N'林'",'','WHERE 编号=9'][j];
  const after=mode===0?hits:mode===2?data.filter(r=>!hits.includes(r)):data.map(r=>hits.includes(r)?[...r.slice(0,3),80]:r);
  return result('命中 '+hits.length+' 行',j===2?'没有 WHERE，范围是整张表。':j===1?'同名不代表同一人，先核对编号 1、4。':'看编号是否与题目要求一致，没有命中时不会自行新增记录。',
   [['命中编号',hits.map(r=>r[0]).join('、')||'无'],['原表行数',5],['操作后表中行数',mode===2?after.length:5]],
   code([['SELECT * FROM S','UPDATE S SET 分数=80','DELETE FROM S'][mode],...(where?[where]:[])],where?1:0),after.length?table(after):flow([mode?'表中无记录':'结果为空'],0));
 },cases([
  ['表中两人同名“黄”，按这个姓名 UPDATE 所有匹配行，命中几人？','2','1','0','WHERE 条件对每一行分别判断，不会自动只选第一人。'],
  ['T 有 6 行且无约束阻碍，DELETE FROM T 不写 WHERE。结果如何？','留下空表','只少 1 行','表结构被删除','省略条件影响所有行，表本身仍保留。'],
  ['要把编号 7 的分数改为 90，UPDATE S 后接哪一项？','SET 分数=90 WHERE 编号=7','SET 编号=7 WHERE 分数=90','ADD 分数 int','被修改的是分数，定位目标使用编号。'],
  ['INSERT INTO T(编号,班号) VALUES(8,3) 中班号是什么？','3','8','无法判断','按列清单中的位置逐个对应，班号是第二项。'],
  ['若 S 中没有编号 9，按编号 9 执行 UPDATE 会发生什么？','命中 0 行','新增 9 号','修改最后一行','缺少匹配记录时，普通 UPDATE 不负责插入。'],
  ['要核查某条件将删除哪些学生，先用同样的 WHERE 做什么？','SELECT 编号,姓名','DROP TABLE','ALTER COLUMN','先列出命中编号和姓名，检查是否把其他人一起选中了。']
 ]));

 add(67,'query-plan','把题干拼成可核对的查询','对照三种任务，找出写错或漏掉的条件，用实际记录证明差别。','SQL 综合写语句 分组 条件 排序 核对 审题',
 '目标是在成绩表 S 上写查询。用相同的数据验证条件，表格只展示当前写法的结果。','每条任务先在纸上写句子。分别打开“常见漏项”和“完整写法”，找出多了哪行、少了哪列。','先给出结果每行的含义，按行条件、分组、组条件、输出列和排序逐项核对。小样本碰巧相同也要查语义。',
 [pick('题目',['甲班及格者及分数','各班已出分人数','均分至少 76 的班']),pick('草稿',['常见漏项','完整写法'])],
 (task,ok)=>{
  const lines=[
   ["SELECT 编号, 分数 FROM S","WHERE 班级=N'甲' AND 分数"+(ok?'>=':'>')+'60','ORDER BY 编号'],
   ['SELECT 班级, COUNT('+(ok?'分数':'*')+') AS 人数','FROM S GROUP BY 班级'],
   ['SELECT 班级, AVG(1.0*分数) AS 均分','FROM S GROUP BY 班级',...(ok?['HAVING AVG(1.0*分数)>=76']:[])]
  ][task],a=task===0?data.filter(r=>r[2]==='甲'&&r[3]!==null&&r[3]>=(ok?60:61)).map(r=>[r[0],r[3]]):['甲','乙'].map(g=>{
   const all=data.filter(r=>r[2]===g),sc=all.filter(r=>r[3]!==null).map(r=>r[3]);
   return [g,task===1?(ok?sc.length:all.length):sc.reduce((a,b)=>a+b)/sc.length];
  }).filter(r=>task!==2||!ok||r[1]>=76);
  return result(ok?'符合题意':'找到一处漏项',['60 分也合格，核对 1 号。','4 号没有分数，不能按有成绩的人计入。','甲班均分 75，分组后应当被排除。'][task],
   [['目标行的单位',task?'每个班':'每位符合条件的学生'],['结果行数',a.length],['核对点',['及格含 60，按编号升序','只数分数不为空的行','先按班分组再筛均分'][task]]],
   code(lines,[1,0,ok?2:1][task]),table(),grid([['编号','分数'],['班级','人数'],['班级','均分']][task],a));
 },cases([
  ['“列出平均分超过 80 的班级”。筛选平均分应放哪里？','HAVING AVG(1.0*分数)>80','WHERE 分数>80','WHERE AVG(分数)>80','要比较每个组的平均值，先按班级分组，再用 HAVING。'],
  ['要求“给每条记录新增备注字段”，当前表无该字段。应从哪里入手？','ALTER TABLE','INSERT INTO','SELECT DISTINCT','新增的是列定义，先确定类型、长度和是否允许为空。'],
  ['“每个班恰好一行，显示班级和人数”。除了 COUNT(*) 还需要什么？','GROUP BY 班级','ORDER BY 班级','WHERE 班级 IS NULL','按班级分组才使每个班成为一个统计单位。'],
  ['“将乙班全体分数加 2”，假设分数都已登记且无范围冲突，SET 中写什么？','分数=分数+2','分数=2','班级=班级+2','右侧读旧分数再加 2，同时用 WHERE 限定乙班。'],
  ['“按分数降序，同分按编号升序”。ORDER BY 后写什么？','分数 DESC, 编号 ASC','编号 ASC, 分数 DESC','分数 ASC, 编号 DESC','先写主排序列，DESC 为降序，并列时才使用第二列。'],
  ['甲班有 4 人，1 人未登记分数。要算已出分的人数，哪项正确？','COUNT(分数) 得 3','COUNT(*) 得 3','COUNT(分数) 得 4','对甲班分组或筛选后，COUNT(分数) 只数非空值。']
 ]));
})();
