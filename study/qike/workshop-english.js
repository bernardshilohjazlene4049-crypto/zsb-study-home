/* 英语 · each scene supplies its own controls, explanation and transfer problems. */
(()=>{
 'use strict';
 const {add,pick,range,fmt,result,grid,flow,code,words,bars,cells,picture,challenge:Q,cases}=globalThis.QikeWorkshop;

 const grammar=(items,heading,tip)=>cases(items.map(([stem,a,b,c,why,miss,trap])=>[heading+stem,a,b,c,why,miss||tip+'。'+why,trap||'把选项放回上下文再读。'+why]));
 add(23,'word-forms','同一个词根，该用哪种词形','先遮住单词，只凭左右两边判断空格需要什么词性。','词汇 词性 形容词 名词 副词 词形 搭配 语境',
 '选一个词族，在三个完整句子中辨认名词、形容词和副词的位置。句子的意思会随词族变化。','先只切换空格位置，再换词根。读出决定词性的相邻词，最后用自己的例句检验。','先看空格在句子中的作用，再看词义和搭配。仅凭结尾猜词性会误判。',
 [pick('词族',['care','success','beauty']),pick('位置',['动作的对象','名词前','修饰动作'])],
 (family,slot)=>{
  const rows=[
   [['Plants need','care','.'],['She is a','careful','driver.'],['She drives','carefully','.']],
   [['We celebrated our','success','.'],['It was a','successful','show.'],['We finished the task','successfully','.']],
   [['We admired the','beauty','of the lake.'],['It was a','beautiful','song.'],['She sings','beautifully','.']]
  ];
  const pieces=rows[family][slot],role=['名词','形容词','副词'][slot];
  return result(pieces[1]+' · '+role,['这一格是动词的宾语或宾语中心词，表示需要、庆祝或欣赏的对象。','这一格描述后面的名词，说明是什么样的事物。','这一格补充动作怎样完成，说明方式或结果。'][slot],
  [['左边',pieces[0]],['填入',pieces[1]],['依据',['宾语位置','修饰名词','修饰动作'][slot]]],words(pieces,['线索',role,'后文'],1));
 },grammar([
 ['Please read the notice ___.','carefully','careful','care','修饰 read 的方式，用副词 carefully。'],
 ['Her ___ surprised us.','decision','decide','decisive','形容词性物主代词 her 后的主语中心词要用名词。'],
 ['It was a ___ trip.','wonderful','wonderfully','wonder','空格作 trip 的定语，表达“精彩的”。'],
 ['He answered the question ___.','correctly','correct','correction','空格修饰 answered，应用副词 correctly。'],
 ['We need more ___ about the course.','information','inform','informative','need 后需名词作宾语，information 是不可数名词。'],
 ['The test was very ___.','difficult','difficulty','difficultly','系动词 was 后说明考试的性质，very 进一步修饰形容词。']
 ],'选出最适合空格的词。','先辨认空格是名词、形容词还是副词的位置'));
 add(24,'sentence-parts','宾语后面是谁的身份','把同一句里的两块名词移到一起，看它们能不能画等号。','主谓宾 定语 双宾 宾补 表语 基本句型 并列 句子成分',
 '比较 give 和 elect 后面的成分。双宾语分别表示人和物，宾语补足语则说明宾语的身份或状态。','换一次动词，再加上时间和地点。去掉状语，读剩下的句子能否独立成立。','先找谓语，再看后面有几个对象。若后项在说明前项是什么、怎么样，优先检查宾补。',
 [pick('事件',['赠送','选举','状态','不及物动作']),pick('加入状语',['只留主干','补充时间地点'])],
 (i,detail)=>{
  const [sentence,roles,short,desc]=[
   [['They','gave','Mia','a book'],['主语','谓语','间接宾语','直接宾语'],'主谓双宾','Mia 不是一本书。a book 是物，Mia 是接受者。'],
   [['They','elected','Mia','captain'],['主语','谓语','宾语','宾语补足语'],'主谓宾补','Mia 成为了队长。captain 说明 Mia 的身份。'],
   [['Mia','looked','happy'],['主语','系动词','表语'],'主系表','happy 描写 Mia 的状态，looked 在这里是系动词。'],
   [['Mia','laughed'],['主语','谓语'],'主谓','laughed 单独说明主语的动作，不需要宾语。']
  ][i];
  const base=sentence.join(' ')+'.';if(detail){sentence.push('at school yesterday');roles.push('地点与时间状语')}
  return result(short,desc,[['主干',base],['补充信息',detail?'at school yesterday':'未添加'],['谓语动词',sentence[1]]],words(sentence,roles,roles.length-1-detail));
 },grammar([
 ['They made Ben captain.','主谓宾补','主谓双宾','主系表','captain 是 Ben 的身份，说明宾语。'],
 ['Aunt Lin sent me a photo.','主谓双宾','主谓宾补','主谓宾','me 是接受者，a photo 是寄出的东西。'],
 ['The soup tastes good.','主系表','主谓宾','主谓双宾','tastes 连接主语与描述其味道的表语 good。'],
 ['The baby slept soundly.','主谓','主谓宾','主系表','soundly 是方式状语，去掉后 The baby slept 仍完整。'],
 ['We kept the door open.','主谓宾补','主谓双宾','主谓','open 补充说明 the door 的状态。'],
 ['The cat caught a mouse.','主谓宾','主系表','主谓双宾','caught 后只有一个动作对象 a mouse。']
 ],'忽略状语，判断基本句型。','先看动词后各成分之间的关系'));
 add(25,'connect','同样两件事，关系一样吗','改变结局，比较原因、结果、转折和指代。','连接词 代词 指代 冠词 首次提及 因果 转折 连句',
 '故事从一次下雨天的决定开始。把自己放在读者的位置，先判断第二件事符合预期还是出乎预期。','切换因果顺序，再改变人物数量，核对主语代词。如果是转折，试着把 but 换成 although 并调整句首。','先找代词指谁，再标两件事之间的关系。普通英语句子中不要同时用 although 和 but 来连接同一对分句。',
 [pick('句间联系',['原因在前','结果在前','转折','让步']),pick('人物',['Mia','Mia and Leo'])],
 (k,people)=>{
  const who=people?'Mia and Leo':'Mia',pron=people?'they':'she';
  const lines=[['It rained,','so',pron+' stayed inside.'],[people?'They stayed inside':'She stayed inside','because','it rained.'],['It rained,','but',pron+' went out.'],['Although','it rained,',pron+' went out.']][k];
  const why=['so 后是结果。','because 后解释原因。','下雨却出门，but 说明转折。','Although 已引导让步从句，后面的主句不再加 but。'][k];
  return result(lines[k===3?0:1]+' · '+pron,why+' 人物在上文已经出现，因此可用人称代词。',
  [['上文',who+' arrived.'],['代词',pron],['关系',['因果','原因','转折','让步'][k]]],words(lines,k===3?['连词','让步','主句']:['分句','连词','分句'],k===3?0:1));
 },grammar([
 ['Tom put a cup on the table. ___ cup was blue.','The','A','An','再次提到刚才那只杯子，用定冠词。'],
 ['The train was late, ___ we missed the show.','so','although','but','误场是列车晚点造成的结果，用 so。'],
 ['I stayed home ___ I felt ill.','because','so','unless','后半句解释待在家里的原因。'],
 ['___ the task was hard, we finished it.','Although','But','So','逗号前是让步从句，逗号后主句完整。'],
 ['Ana and Rui cooked dinner. ___ shared it with us.','They','It','She','上句两个人一起做饭，下句仍指两人。'],
 ['Meet me ___ Friday morning.','on','in','at','这里特指星期五上午，用 on。']
 ],'根据上下文补全句子。','核对前文提及的对象和连接关系'));
 add(27,'clauses','把从句拿掉，主句还缺什么','看完整句能不能独立成立，再判断是修饰、补位还是说明时间。','从句 非谓语 定语从句 名词性从句 状语从句 谓语 宾语 主从句',
 '先把带颜色的部分拿掉，找出主句谓语，再把它放回去。注意完整谓语和非谓语的区别。','选名词性从句，遮住它，再对照定语从句。试着解释为什么删去后的两个主句不同。','从它在大句中的作用入手。定语从句修饰先行词，名词性从句占据名词位置，状语从句说明时间、原因等。',
 [pick('句子',['书的特点','消息内容','时间条件','非谓语修饰']),pick('读法',['整个句子','抽出主干'])],
 (i,hide)=>{
  const [a,b,c,role,why]=[
   ['The book','that I bought','is useful.','定语从句','修饰 book。bought 后缺少宾语，that 指代 book。'],
   ['I know','that the train is late','.','宾语从句','从句整体作 know 的宾语，从句内不缺成分。这里问 know 的内容。'],
   ['I will leave','when the train arrives','.','时间状语从句','when 引出的部分说明离开的时间。'],
   ['The student','wearing a red cap','is Leo.','现在分词短语','wearing 没有独立的时态，表示 student 主动佩戴。']
  ][i];
  return result(role,why,[['主句谓语',['is','know','will leave','is'][i]],['片段内动词',['bought','is','arrives','wearing'][i]],['作用',['修饰书','说明知道的内容','说明离开时间','修饰学生'][i]]],
  words([a,hide?'…':b,c],['主干',hide?'已遮住':role,'主干'],1));
 },grammar([
 ['The boy [who won] is my friend.','定语从句','宾语从句','状语从句','who won 修饰先行词 boy，who 是从句主语。'],
 ['She said [that she was ready].','宾语从句','定语从句','让步从句','方括号中的内容整体作 said 的宾语。'],
 ['[When the bell rang], he stood up.','时间状语从句','定语从句','主语从句','说明站起来这一动作的时间。'],
 ['The letter [written in May] arrived.','过去分词短语','定语从句','宾语从句','written 和 letter 是被动关系，短语内没有完整谓语。'],
 ['I enjoy [reading novels].','动名词短语作宾语','宾语从句','状语从句','enjoy 后接动名词，reading novels 不含完整主谓结构。'],
 ['[What she needs] is time.','主语从句','定语从句','宾语从句','整个方括号是 is 的主语，what 在从句中又作 needs 的宾语。']
 ],'方括号中是什么结构？','先看它在大句里占据哪个位置'));

 add(28,'inversion','把倒装句还原','看到助动词跑到前面，先找出是谁在做什么。','特殊句式 长句 否定倒装 强调 主干 还原 虚拟语气',
 '用普通陈述语序复述原意。否定词位于句首时，检查主句是否需要部分倒装。强调句则尝试取下强调框架。','切换普通句和特殊句。比较 had 与 did 后面的动词形式，注意过去时落在哪个词上。','先找主语和有限动词，再还原常规顺序。还原时别丢时态、否定和原来的焦点。',
 [pick('结构',['否定倒装','时间倒装','强调地点','假设条件']),pick('显示',['特殊语序','常规语序'])],
 (i,plain)=>{
  const [marked,base,tag,why]=[
   [['Never','had','I','seen such a view.'],['I','had','never','seen such a view.'],'过去完成时','Never 前置让 had 移到主语之前，seen 仍为过去分词。'],
   [['Only then','did','I','understand it.'],['I','understood','it','only then.'],'一般过去时','did 承担过去时，后用原形 understand。还原后由 understood 表示过去。'],
   [['It was','at school','that','we met.'],['We','met','at school.'],'强调地点','去掉 It was 和 that 后，we met at school 仍是完整句。'],
   [['Had','I','known,','I would have helped.'],['If I','had','known,','I would have helped.'],'过去的反事实假设','补回 if，had 回到主语后，主句不变。']
  ][i];
  const roles=plain?[['主语','助动词','否定','动作'],['主语','谓语','宾语','时间'],['主语','谓语','地点'],['条件与主语','助动词','过去分词','主句']]:[['否定前置','助动词','主语','动作'],['限制语前置','助动词','主语','动作'],['强调框架','强调地点','连接','主干'],['助动词','主语','过去分词','主句']];
  return result(tag,why,[['原句',marked.join(' ')],['还原',base.join(' ')]],words(plain?base:marked,roles[i],i===2?(plain?2:1):plain?1:0));
 },grammar([
 ['Never ___ I heard that name before.（现在完成时）','have','do','was','否定副词前置应用部分倒装，现在完成时已有助动词 have。'],
 ['Only then did he ___ his mistake.','realize','realized','realizes','did 已承担时态，实义动词用原形。'],
 ['It was in June ___ we met.（强调月份）','that','which','what','强调结构为 It was + 强调部分 + that + 其余成分。'],
 ['Had I known, I would have gone. 还原从句。','If I had known','If I know','If I have known','had 提前，相当于过去反事实条件句省去 if。'],
 ['Not until noon ___ he wake up.（一般过去时）','did','does','has','否定短语在句首，主句用 did 加动词原形。'],
 ['把 Rarely does she eat out. 还原。','She rarely eats out.','She rarely eat out.','She always eats out.','主语是第三人称单数，移除 does 后由 eats 表达人称和时态。']
 ],'选择正确形式。','核对时态落在哪个动词上'));
 add(29,'evidence','哪一句能支持结论','原文只说了部分人，选项却说所有人，能选吗？','选词 阅读理解 证据 主旨 细节 推断 指代 转折 范围',
 '校刊里有一段简短调查报告。先看问题，再选一行证据。只有原文能支持的范围才能写进答案。','改变要判断的结论，依次选择三句原文。注意“没提到”和“说法与原文相反”的区别。','找同义表达，核对对象、时间、范围和肯否。主旨题再检查其余段落能否共同支持。',
 [pick('要核对的说法',['周二有活动','所有人参加','明年还会办']),pick('取哪句作证',['第 1 句','第 2 句','第 3 句'])],
 (i,k)=>{
  const text=['The reading club met on Tuesday.','Only six of the ten members came.','They discussed two short stories.'];
  const claims=['The club met on Tuesday.','Every member came.','The club will meet next year.'];
  const found=i===k&&k<2;
  return result(found?(i?'证据明确反驳':'证据支持'):i===2?'全文没有说明':'这句证据不足',found?(i?'只有 6 人出席，不能扩大到全体 10 人。':'时间与活动均和原文一致。'):i===2?'从过去的一次活动，不能推出下一年的安排。':'这句话没有回答当前问题。试着换一行原文。',[['说法',claims[i]],['选中证据',text[k]],['关键核对',['时间','人数范围','未来计划'][i]]],code(text,k));
 },grammar([
 ['Some seats were empty. 哪项一定成立？','有座位空着','全场空无一人','没有空位','some 只保证至少有空位，没有给出全部空位的结论。'],
 ['The store opens at ten on Sundays. 哪项有证据？','周日十点开门','每天十点开门','周日十点关门','时间限定为周日，opens 是开门。'],
 ['Liu bought a book and read it. it 指什么？','a book','Liu','a shop','能被读且已经出现的单数对象为 book。'],
 ['The room was small, but warm. 重点转向哪一点？','温暖','宽敞','价格低','but 引出与前项形成反差的要点 warm。'],
 ['The road was wet. Can we conclude it rained?','证据不足','一定下雨了','一定没下雨','路面潮湿还可能有其他原因，不能倒推唯一原因。'],
 ['The train arrived later than planned. What is known?','The train was late.','The train was canceled.','The train arrived early.','later than planned 就是比计划时间晚到。']
 ],'只根据原文判断。','留意选项多加的限定词'));
 add(30,'translate','一个 not，否定了多大范围','把否定词移到另一个位置，检查中文是否仍然准确。','英译汉 翻译 否定范围 部分否定 转折 指代 意群',
 '分开标出数量范围、动作和否定，再调整汉语语序。不要把“不是每一个”看成“没有一个”。','先遮住后一意群，在心里翻译。再看下一分句怎样限制前面的结论。','划意群后保留否定、程度、因果与转折。通读中文，再回原文查漏译和无依据的增译。',
 [pick('原句',['Not all','No','Only a few','Not until']),pick('意群',['先看前半','看完整句'],1)],
 (i,full)=>{
  const [a,b,x,y]=[
   ['Not all students passed,','but many did.','并非所有学生都通过了，','但很多人通过了。'],
   ['No students passed,','so the teacher taught it again.','没有学生通过，','所以老师又讲了一遍。'],
   ['Only a few students passed,','but all of them tried.','只有少数学生通过了，','但所有学生都尝试过了。'],
   ['Not until Friday','did the results arrive.','直到星期五','结果才送来。']
  ][i];return result(full?x+y:'先译前半，再查后半',full?['后半句用 did 代替 passed，不能漏掉转折。','No 直接否定所有学生，so 后是结果。','通过的人少，尝试的却是全体。两次计数对象不同。','not until 在这里译成“直到……才……”。'][i]:'先标出限制翻译范围的词，别急着替下一意群下结论。',
   [['原文前半',a],['后半',full?b:'待展开'],['检查',full?['部分否定','全部否定','数量与转折','时间界限'][i]:'先写在纸上']],
   words([a,full?b:'…'],['第一意群','第二意群'],full?1:0));
 },grammar([
 ['Not every answer is right.','并非每个答案都正确。','每个答案都不正确。','每个答案都正确。','not every 是部分否定，保留“并非每个”。'],
 ['No one left early.','没有人早退。','不是所有人都早退。','有人早退。','no one 否定全部人，不是只否定一部分。'],
 ['He did not leave until six.','他六点才离开。','他六点前已离开。','他六点一直没来。','not ... until 表示到某个时候才做某事。'],
 ['It was cheap but useful.','它便宜却实用。','它便宜所以没用。','它既贵又实用。','but 表转折，不能改成因果或漏掉原有形容词。'],
 ['She could hardly hear me.','她几乎听不见我说话。','她听得很清楚。','她使劲听我说。','hardly 表示几乎不，不能等同于 hard。'],
 ['Only two rooms were open.','只有两个房间开放。','至少两个房间开放。','只有两个房间关闭。','Only 限定数量，open 在这里指开放。']
 ],'选出忠实保留原意的译文。','再圈一遍否定或限定范围'));
 add(31,'writing','这封邮件漏了哪一项','换收件人、写作目的和时间信息，检查邮件能否直接发出。','应用文 英语写作 邮件 道歉 邀请 格式 对象 时间 地点 要点',
 '写给老师或朋友，约定周五下午三点在图书馆见面，或为不能到场道歉。这里检查信息结构，正式写作还要自己组织完整段落。','把收件人从朋友改为老师，比较称呼和请求语气。去掉时间信息，核对对方还能否按约赴会。','审题先列对象、目的和必含信息，逐条定位到句子，再查称呼、落款和时态。',
 [pick('收件人',['老师','朋友']),pick('目的',['邀请','道歉']),pick('时间',['写清楚','漏掉'])],
 (friend,apology,missing)=>{
  const date=missing?'':' at 3 p.m. on Friday';
  const lines=[friend?'Hi Leo,':'Dear Ms Chen,',apology?'I am sorry I cannot meet you at the library'+date+'.':(friend?'Can you join us':'Could you please join us')+' at the library'+date+'?',apology?'I have a class then. Could we meet on Monday?':'We will discuss our reading plan.',friend?'Best,':'Best regards,','Lin'];
  return result(missing?'还缺约定时间':'示例包含本次要求的信息',missing?'补写具体日期和时刻，避免只写 then。':'要点出现只说明信息齐全。手写新邮件时还需检查拼写、语法和语气。',
  [['称呼',lines[0]],['目的',apology?'道歉、说明原因并提议改期':'邀请讨论阅读计划'],['时间',missing?'未说明':'周五下午 3 点'],['地点','图书馆']],code(lines,1));
 },grammar([
 ['邀请老师参加班会，哪一句语气最合适？','Could you please join us?','You must come!','Come here now.','邀请老师宜使用委婉请求，不直接命令。'],
 ['通知要求本周日九点在校门口集合，哪句时间地点都完整？','Meet at the school gate at 9 a.m. this Sunday.','Meet at the gate.','Meet at 9 a.m.','逐项核对时间和地点，只有这句明确日期、时间和地点。'],
 ['因生病缺课，哪句同时表达歉意和原因？','I am sorry I missed class because I was ill.','I missed class.','I am sorry.','题目指定两个要点，缺席原因与歉意都要写明。'],
 ['向图书馆询问周末开放时间，正文应写什么？','Could you tell me your weekend opening hours?','Thank you for the book.','May I invite you to our party?','问句明确询问周末开放时间，没有换成感谢或邀请。'],
 ['感谢老师的修改意见，哪句最具体？','Thank you for your comments on my report.','I wrote a report.','Please send me a report.','明确指出感谢的对象是老师对报告的修改意见。'],
 ['按要求在邮件末尾署名 Li Hua，应放在哪里？','结束语后另起一行','收件人称呼前','只放在邮件主题中','结束语后单独署名，便于收件人立即确认来信者。']
 ],'按题目要求判断。','对照要求逐项检查漏写的信息'));
})();
