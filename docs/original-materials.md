# 计算机基础操作题和原资料

从 [逐章目录](../study/originals/index.html#course) 按课查找原讲义。第一次练建议从 [平均分与填充](../study/originals/index.html#train/excel/25/learn) 开始。

## 复习方法

1. 分步学。把题目中的操作对象、位置和参数圈出来，按图看每一步。看不懂时，可以回讲义、原版 HTML 或相应的视频片段。
2. 自己写。收起提示，在纸上写一遍。需要计时就点“开始计时”。只有卷面答案需要写，判断和选择题无需照抄分析。
3. 对答案。先看原答案再逐条核对，勾出漏写或写错的内容。选“记下”后，第二天进入重练清单。核对正确后选“都写对了”移出清单。
4. 打印时可以选当前题的空白答题纸。带原册的试题也能直接打开相应 PDF 页码。Word 实验单第 23 页是站内练习。

## 资料边界

| 内容 | 页面 | 数量 | 核对原则 |
| --- | --- | ---: | --- |
| Word | [第 37 课](../study/originals/index.html#train/word/1/learn) | 7 | 一页分节与页码记录单，另有 6 项站内实操转写。没有独立 Word 手写原卷 |
| Excel | [第 38、39 课](../study/originals/index.html#train/excel/23/learn) | 26 | 保留原图、讲解例题、模板、小测和相应原答 |
| PowerPoint | [第 40 课](../study/originals/index.html#train/ppt/1.4/learn) | 8 | 按阶段测试第五大题，保留 12 个空和 2 道全写题 |
| Excel 命令 | [按原表默写](../study/originals/index.html#train/ops/23b/learn) | 31 | 原 HTML 路径单独核对。第 29 条是站内补充 |
| PowerPoint 方法 | [按原网页默写](../study/originals/index.html#train/method/28/learn) | 35 | 原方法与阶段卷分开，例题“飞入”和原卷“擦除”各自保留 |

界面帮助记住 Office 2016 操作路径和写法。表格及文档示意按题面绘制，原卷照片可放大。要核实实际菜单位置或操作结果，请在电脑上的 Office 2016 中打开相应文档复核。核对仅由学习者完成，不进行自动阅卷。

逐项来源见 [逐章对照表](../study/originals/逐章对照.csv)。纸笔题按原编号关联，题号和命令表序号各自独立。例如纸笔第 4 题只问性别、平均值和计算机成绩三个参数，第 23 题还需排序、汇总各科成绩并确认。

## 本地数据和离线

本页草稿和计时保存在当前页面内存。刷新或关闭即丢弃。自查只将日期、重练日期、漏项序号写入当前来源的 localStorage，键前缀为 `qike.paper.selfcheck.v1/`。不上传草稿、不修改成绩，不随原有云同步传输。禁止存储时会提示只有当前页可用。

首次联网访问后，离线缓存可复习已打开的页面和已访问的图片。大视频和 PDF 需要网络或提前下载。视频点开才加载。

## 维护和测试

题库由 catalog.js 提供，train-data.js 以原编号附加分步说明。train.js 管理路由与自查，样式限于训练页。原资料页与七科课堂的入口分别在 library.js、study/qike/chapter-originals.js 和 study/qike/computer.js。新增脚本时，同时检查 Service Worker 与首次访问的缓存清单。

~~~sh
node --test tests/chapter-originals.test.cjs tests/chapter-materials.test.cjs
node .github/scripts/site-budget.mjs
~~~

浏览器回归建议覆盖 320、390、768、831、1100、1366 和 1440 像素。检查选区、图表、打印、过午夜重练、禁用存储、在原课堂与手写页之间往返。构建脚本按 git ls-files 复制白名单内文件，未跟踪的新文件不会进入发布目录。
