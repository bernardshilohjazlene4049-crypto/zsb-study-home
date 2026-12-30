# 专升本学习站 · 七科自习室

[开始今天的复习](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/) · [按课找实验](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/#/labs) · [计算机基础](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/#/computer) · [模拟考试](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/#/exam) · [原站讲义与搜索](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/)

这套学习站把七科的 68 节课、原站讲义、操作练习和模拟考试连在一起。第一次来可以从一道做错的题开始。

## 怎么用

| 手头有什么 | 接下来做什么 |
| --- | --- |
| 只会照着例题做 | 在互动课堂先写预测，只改一个条件，解释结果为什么变化。合起提示再做迁移题。 |
| 计算机基础有薄弱点 | 从[计算机基础目录](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/#/computer)按课找知识点，接着看对应视频，回到同一考点实操。17 章材料分到 12 节课，含 46 段视频、132 项练习。 |
| 错题分散在几处 | 打开[错题本](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/#/mistakes)，先核对主观题原稿，再按科目或来源订正。答对但存疑也会排入复测。点“上次原稿”看失分处，点“同组重练”独立作答。 |
| 已经做完一张卷 | 交卷或登记前点未答、存疑和格式提示回到原题。检查期间倒计时继续。主观题勾选后须确认自评，刷新会丢弃没确认的勾选。 |
| 快要考试 | 在[试卷与答题卡](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/开始学习.html)选卷。计时卷刷新后仍按原截止时间计算。先交卷，再按评分点给主观题核分。 |
| 想离开屏幕练 | 先打印[实验记录单](study/qike/打印试卷/13_68课实验记录单.pdf)，完成后再看[评分参考](study/qike/打印试卷/14_68课评分参考.pdf)。两本按同一课序排版。 |
| 准备换设备 | 先在“成绩记录 → 备份与导入”导出 JSON。用另一台设备接着学，可按[手机配对说明](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/使用说明.html#sync)启用可选同步。 |

浏览器默认在本机保存。原站、七科课堂和独立离线包有各自的入口与记录范围。更换浏览器、网址或离线目录之前先导出备份。提示“仅本页保留”时先别关闭页面。出现冲突时保留两端导出，核对未交卷与作答时间。请勿在问题报告中附带配对码、恢复密钥、个人答卷或真实备份。

浏览器模拟适合练步骤。遇到需要提交 Office 成品的题，请下载素材、另存并在实际软件中完成。部分视频来自独立视频站，离线学习请使用带媒体的完整离线包。考试范围、报名和日程以当年官方公告为准。

### 每课的闭卷换题

68 节课在“找联系”里给出带条件的例子，在“换材料”里各有一道单独的闭卷题。可以输入过程，也可在纸上答完再核对。看过提示须重练，独立完成后由本人核对步骤并确认，不计入模拟卷总分。原教材的草稿和完成记录仍能展开查看。

[课程数据](study/qike/course.js)里的 `keyExample` 依次保存规则、例子和易错点，`transfer` 保存题面、提示、分步核对、结果和错因。[答题流程](study/qike/transfer.js)区分书写、核对、重练和通过。[回归测试](tests/chapter-transfer.test.cjs)同时核查课程和资料。更新课堂自测题面时，保留题目 ID 和原序号，用 `edition` 区分旧稿。题库评分依据若有改动，沿用原有旧分归档逻辑。

## 按课看图、重做与补二轮

从[高数极限](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/index.html#/lesson/12/link)、[Excel 公式](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/study/qike/index.html#/lesson/38/link)或任一互动课进入。课头下方的「图解与视频」或「图解与自测」按当前课筛选。先读看前问题，写完纸笔题再点核对，最后合上资料做一道新题。自测按三步展开，不记成绩。Excel 操作片和纸笔题独立编号，按标题配对使用。

68 节课共享 805 张公开图片、460 段视频。每份内容只存一个索引条目，跨课可复用。38 课有直接相关的正式视频，其他课程用图解和合上自测。视频在点开后才加载。147 段在站内，另外 313 段使用原有 GitHub 附件或 Excel 配套地址。42 张高数竖版原图存放在本仓库 `lesson-plates/`，用文件内容摘要命名，点开时从当前仓库读取。站内核心页面可以按原有方式缓存，联网标记的材料需要网络或本机资料库。

「二轮补充」可保存每课一份浏览器笔记，单独选的图片、视频、PDF 只在本次打开时可用。使用已有本机资料库时，把补充文件放到对应课程的 `90_二轮补充/`，再选资料库根目录。电脑离线入口为资料库中的「逐章看图与视频.html」，新增资料后运行「更新二轮目录.cmd」并刷新。个人资料库和二轮笔记保存在本机，不在云同步或成绩备份范围内。

维护入口为 `study/qike/media-index.js`。每条记录依次为内容标识、课号数组、类型、标题、资源路径、配对码、时长、字幕和检索词，尾部空项可省。类型 g、i、q、v、a 分别代表导览、图解、题面、视频、解析。路径可用 ^序号/ 引用 dirs 的目录前缀。!、~、@ 分别表示原仓库视频、Excel 视频、同仓库原图。课卡依次记录课号、标题、自测题、三步核对、二轮方向和推荐问题。调整时执行 `node --test tests/chapter-media-model.test.cjs tests/chapter-media.test.cjs`，核对题面和解析隔离、配套字幕、路径及跨课筛选。不要把个人资料目录提交进仓库。

## 在哪里改

| 任务 | 从这里读起 |
| --- | --- |
| 调整原站讲义、搜索或导航 | `gs/`、`c/`、`jsj/`、`wl/`、`wy/`、`yy/`、`notes/` 与 [页面外壳](assets/js/site-shell.js)。知识点编号见[目录约定](docs/topic-catalog-v2.md)。 |
| 修改七科课程或实验 | [课程](study/qike/course.js)、[知识库](study/qike/library.js)、[课堂入口](study/qike/sunny.js)、[实验核心](study/qike/workshop-core.js)和同目录各科 `workshop-*.js`。保留原课号和锚点。 |
| 维护计算机基础 | [数据](study/qike/computer-data.js)和[路径](study/qike/computer-paths.js)关联知识点、视频与操作。改动后检查深链接、播放断点、返回原课和旧存档。 |
| 调整交卷、恢复与同步 | [计时和评分](study/qike/exam-core.js)、[记录](study/qike/sync-records.js)、[合并](study/qike/sync-merge.js)、[恢复测试](tools/qike-sync/test/recovery.test.cjs)。服务端单独维护，见[同步说明](tools/qike-sync/README.md)。 |
| 追溯早期选择 | [初期盘点](docs/audit-stage0.md)、[第一阶段验收](docs/stage1-验收.md)和[早期笔记](gpt_brief.md)是历史快照。当前发布范围以[构建脚本](.github/scripts/build-site.sh)为准。 |

## 在本机复现

使用 Git、Node.js 22、npm、Python 3，以及支持 GNU 工具的 Bash。以下命令在仓库根目录运行。首次构建需要联网获取 Pagefind 1.6.0。构建会重建 `_site/`，请把自己的草稿放在别处。白名单目录只复制已受 Git 跟踪的文件，新增文件要检查是否进入产物。

```bash
git -c core.quotepath=false status --short
GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.quotepath GIT_CONFIG_VALUE_0=false bash .github/scripts/build-site.sh
# 用独立临时目录复现线上的 /zsb-study-home/ 前缀
preview=$(mktemp -d)
ln -s "$PWD/_site" "$preview/zsb-study-home"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$preview"
```

打开 [本机首页](http://127.0.0.1:8080/zsb-study-home/) 或 [本机七科](http://127.0.0.1:8080/zsb-study-home/study/qike/)。在 Windows 上可以用 WSL 运行上面的命令。用隔离的测试浏览器和虚构答卷，避免影响自己的进度。按 Ctrl+C 停止预览。

## 改动后怎样检查

```bash
# 与站点检查工作流采用同一批测试文件
node --test $(sed -n 's/^ *run: node --test //p' .github/workflows/check.yml)
node --test tests/learning-uplift-c.mjs tests/study-workshop.mjs
node --test tests/neon-exam.test.cjs tests/chapter-revision-desk.test.cjs
(cd tools/qike-sync && node --test)
node .github/scripts/site-budget.mjs
git diff --check
git diff --cached --check
```

复习清单由 `study/qike/review-desk.js` 从现有记录实时生成。课堂、操作题沿用本机日历，试卷沿用北京时间。清单只读取各来源的状态，重练和核分仍由原模块保存。交卷检查在 `exam-core.js` 中只检查格式、漏答和标记。新增题型时核对所有参考输入，检查没有提前提示答案、旧卷分数不变、手机能定位到目标题号。

高风险改动可先单跑 `node --test tools/qike-sync/test/recovery.test.cjs`，复现存储写入中断、计时截止、重复操作与跨设备合并。测试使用虚构记录，无需账号。完整的链接与可访问性检查见[检查工作流](.github/workflows/check.yml)。新增按钮时同时试键盘、窄屏、无效输入和出错后重试。

## 发布和回退

[Pages 工作流](.github/workflows/pages.yml)生成站点、搜索索引和带提交版本号的离线缓存。发布前核对体积报告，仓库将 800 MiB 设为提醒线，950 MiB 设为失败线。新增大视频前先核对是否已有可复用的原件、字幕和封面。

发布后检查两条工作流、线上 `sw.js` 的版本和实际课堂深链接。若发现问题，先导出学习记录、保留问题版本和复现步骤，再通过回退提交恢复经过验证的版本。静态站发布、同步服务部署和学习记录恢复分别处理。
