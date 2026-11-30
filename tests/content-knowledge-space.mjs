import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { relative, sep } from "node:path";
import { test } from "node:test";
import { readNodes, filterEdges, placeLabels, spreadPoints, mountKnowledgeSpace } from "../assets/js/features/knowledge-space.js";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const page = read("gs/ch1-knowledge-space.html");
const js = read("assets/js/features/knowledge-space.js");
const css = read("assets/css/knowledge-space.css");
// Exact inventory snapshot for the original chapter-one sample.
const expected = [
  ["math.domain", "gs/gs1.html#point-1", "assets/mindmaps/math/ch1/point-01.svg", "考点一：定义域", "math.ch1.s1"],
  ["math.function_properties", "gs/gs1.html#point-2", "assets/mindmaps/math/ch1/point-02.svg", "考点二：函数性质", "math.ch1.s1"],
  ["math.sequence_limit", "gs/gs1.html#point-3", "assets/mindmaps/math/ch1/point-03.svg", "考点三：数列极限", "math.ch1.s2"],
  ["math.function_limit", "gs/gs1.html#point-4", "assets/mindmaps/math/ch1/point-04.svg", "考点四：函数极限", "math.ch1.s2"],
  ["math.infinitesimal", "gs/gs1.html#point-5", "assets/mindmaps/math/ch1/point-05.svg", "考点五：无穷小与无穷大", "math.ch1.s2"],
  ["math.equivalent", "gs/gs1.html#point-6", "assets/mindmaps/math/ch1/point-06.svg", "考点六：无穷小的比较（看 lim f/g）", "math.ch1.s2"],
  ["math.important_limits", "gs/gs1.html#point-7", "assets/mindmaps/math/ch1/point-07.svg", "考点七：两个重要极限", "math.ch1.s2"],
  ["math.asymptote", "gs/gs1.html#point-8", "assets/mindmaps/math/ch1/point-08.svg", "考点八：渐近线", "math.ch1.s2"],
  ["math.continuity", "gs/gs1.html#point-9", "assets/mindmaps/math/ch1/point-09.svg", "考点九：连续定义", "math.ch1.s3"],
  ["math.discontinuity", "gs/gs1.html#point-10", "assets/mindmaps/math/ch1/point-10.svg", "考点十：间断点类型", "math.ch1.s3"],
  ["math.continuous_properties", "gs/gs1.html#point-11", "assets/mindmaps/math/ch1/point-11.svg", "考点十一：闭区间上连续函数性质", "math.ch1.s3"],
];
const expectedEdges = [
  ["math.domain", "math.function_properties", "hard"],
  ["math.function_properties", "math.sequence_limit", "soft"],
  ["math.sequence_limit", "math.function_limit", "soft"],
  ["math.function_limit", "math.infinitesimal", "hard"],
  ["math.infinitesimal", "math.equivalent", "hard"],
  ["math.important_limits", "math.equivalent", "soft"],
  ["math.function_limit", "math.important_limits", "hard"],
  ["math.infinitesimal", "math.asymptote", "hard"],
  ["math.function_limit", "math.continuity", "hard"],
  ["math.equivalent", "math.continuity", "soft"],
  ["math.important_limits", "math.continuity", "soft"],
  ["math.infinitesimal", "math.discontinuity", "soft"],
  ["math.continuity", "math.discontinuity", "hard"],
  ["math.continuity", "math.continuous_properties", "hard"],
];
const expectedSections = [
  ["math.ch1.s1", "1.1 函数的定义域与四大性质"],
  ["math.ch1.s2", "1.2 数列/函数极限、无穷小与渐近线"],
  ["math.ch1.s3", "1.3 连续性、间断点分类与闭区间性质"],
];

const inventory = new Map([["gs/ch1-knowledge-space.html", expected]]);
// Exact rollout inventory: [page, subject, home, cross-chapter edge count, chapters].
// Chapter rows: [id, title, internal edge count, [[topic id, href, label], ...]].
const rollout = [
  ["study/ks-math.html", "math", "gs/index.html", 2, [
    ["math.ch1", "第一章 函数、极限与连续", 14, [
      ["math.domain", "gs/gs1.html#point-1", "考点一：定义域"],
      ["math.function_properties", "gs/gs1.html#point-2", "考点二：函数性质"],
      ["math.sequence_limit", "gs/gs1.html#point-3", "考点三：数列极限"],
      ["math.function_limit", "gs/gs1.html#point-4", "考点四：函数极限"],
      ["math.infinitesimal", "gs/gs1.html#point-5", "考点五：无穷小与无穷大"],
      ["math.important_limits", "gs/gs1.html#point-7", "考点七：两个重要极限"],
      ["math.equivalent", "gs/gs1.html#point-6", "考点六：无穷小的比较（看 lim f/g）"],
      ["math.asymptote", "gs/gs1.html#point-8", "考点八：渐近线"],
      ["math.continuity", "gs/gs1.html#point-9", "考点九：连续定义"],
      ["math.discontinuity", "gs/gs1.html#point-10", "考点十：间断点类型"],
      ["math.continuous_properties", "gs/gs1.html#point-11", "考点十一：闭区间上连续函数性质"],
    ]],
    ["math.ch4", "第四章 向量代数与空间解析几何", 3, [
      ["math.p36", "gs/gs45.html#point-36", "考点三十六：向量的基本概念、计算及关系"],
      ["math.p37", "gs/gs45.html#point-37", "考点三十七：求平面方程"],
      ["math.p38", "gs/gs45.html#point-38", "考点三十八：求直线方程"],
    ]],
    ["math.ch5", "第五章 多元函数微分学与二重积分", 10, [
      ["math.p39", "gs/gs45.html#point-39", "考点三十九：二元函数求定义域（补充）"],
      ["math.p40", "gs/gs45.html#point-40", "考点四十：二元函数的偏导数（补充）"],
      ["math.p45", "gs/gs45.html#point-45", "考点四十五：多元复合函数求一阶偏导数"],
      ["math.p41", "gs/gs45.html#point-41", "考点四十一：二元函数的高阶偏导数"],
      ["math.p42", "gs/gs45.html#point-42", "考点四十二：二元函数的全微分"],
      ["math.p43", "gs/gs45.html#point-43", "考点四十三：二元函数求极值"],
      ["math.p44", "gs/gs45.html#point-44", "考点四十四：二元函数的最值应用"],
      ["math.p46", "gs/gs45.html#point-46", "考点四十六：二重积分的性质"],
      ["math.p47", "gs/gs45.html#point-47", "考点四十七：直角坐标系下二重积分的计算"],
      ["math.p48", "gs/gs45.html#point-48", "考点四十八：交换积分次序"],
    ]],
  ]],
  ["study/ks-c.html", "c_language", "c/index.html", 14, [
    ["c.ch1", "第一章 程序设计与 C 语言基础", 2, [
      ["c.ch1.intro", "c/notes.html#point-1", "1.1 程序、计算机语言发展与 C 语言概述"],
      ["c.ch1.structure", "c/notes.html#point-2", "1.2 C 程序结构、注释规则与《C 语言常识》7 条必背"],
      ["c.ch1.compile", "c/notes.html#point-3", "1.3 程序从编辑到运行的完整过程（.c → .obj → .exe）"],
    ]],
    ["c.ch2", "第二章 标识符、常量、变量与数据类型", 2, [
      ["c.ch2.identifier", "c/notes.html#point-4", "2.1 标识符命名规则、32 个关键字与常量/变量概念"],
      ["c.ch2.constants", "c/notes.html#point-5", "2.2 五类常量全解析（整型/实型/字符/字符串/符号常量）"],
      ["c.ch2.datatypes", "c/notes.html#point-6", "2.3 变量与三大基本数据类型（整型 / char / 浮点型）"],
    ]],
    ["c.ch3", "第三章 运算符、优先级与表达式求值", 2, [
      ["c.ch3.priority", "c/notes.html#point-7", "3.1 表达式计算三步法、优先级口诀与单目运算符"],
      ["c.ch3.arith_logic", "c/notes.html#point-8", "3.2 算数、关系、逻辑运算符与“高归入法”短路求值"],
      ["c.ch3.assign_comma", "c/notes.html#point-9", "3.3 三目条件、赋值、逗号运算符与表达式易错总结"],
    ]],
    ["c.ch4", "第四章 顺序结构与格式化输入输出", 2, [
      ["c.ch4.io_concept", "c/notes.html#point-10", "4.1 C 语言五类语句与输入输出预处理概念"],
      ["c.ch4.printf", "c/notes.html#point-11", "4.2 标准输出函数 printf（域宽、精度、对齐与转义）"],
      ["c.ch4.scanf_char_str", "c/notes.html#point-12", "4.3 scanf 输入规则与字符/字符串专属 I/O 函数"],
    ]],
    ["c.ch5", "第五章 选择结构（if 嵌套与 switch）", 2, [
      ["c.ch5.truth_if", "c/notes.html#point-13", "5.1 真假判定（0<a<2 陷阱）与 if 单/双/多分支"],
      ["c.ch5.nested_ternary", "c/notes.html#point-14", "5.2 if 嵌套配对法则、语法坑与三目等价代入法"],
      ["c.ch5.switch", "c/notes.html#point-15", "5.3 switch 语句 10 条语法考点、穿透特性与选型铁律"],
    ]],
    ["c.ch6", "第六章 循环结构与流程控制", 2, [
      ["c.ch6.while_dowhile", "c/notes.html#point-16", "6.1 while 与 do-while 循环对比及死循环判定"],
      ["c.ch6.for_loop", "c/notes.html#point-17", "6.2 for 循环执行流程与四类省略含义（for(;;);）"],
      ["c.ch6.control_coding", "c/notes.html#point-18", "6.3 控制语句总结、break/continue 辨析与循环编程模板"],
    ]],
    ["c.ch7", "第七章 一维、二维数组与字符数组", 2, [
      ["c.ch7.array1d", "c/notes.html#point-19", "7.1 数组概念、一维整型数组定义/引用/sizeof 与初始化"],
      ["c.ch7.array2d", "c/notes.html#point-20", "7.2 二维整型数组（挡住法求类型、初始化与行列/对角线遍历）"],
      ["c.ch7.char_array", "c/notes.html#point-21", "7.3 一维与二维字符数组（\\0 结束符、%s 截断与覆盖写）"],
    ]],
    ["c.ch8", "第八章 函数、参数传递与 static 作用域", 2, [
      ["c.ch8.def_call", "c/notes.html#point-22", "8.1 函数语法 8 条铁律、定义与调用四类模板"],
      ["c.ch8.decl_pass", "c/notes.html#point-23", "8.2 函数声明（向前/extern）与值传递 vs 指针传递"],
      ["c.ch8.scope_static", "c/notes.html#point-24", "8.3 全局变量、局部变量与 static 静态变量（四维对比 + 就近原则）"],
    ]],
    ["c.ch9", "第九章 指针本质、数组指针公式与传参", 2, [
      ["c.ch9.ptr_basics", "c/notes.html#point-25", "9.1 指针概念、*与&抵消法则、本身/指向类型与 void* 禁区"],
      ["c.ch9.ptr_array1d", "c/notes.html#point-26", "9.2 一维数组与指针（偏移等价公式、数组名 vs 指针变量）"],
      ["c.ch9.ptr_array2d_param", "c/notes.html#point-27", "9.3 二维数组与指针 8 大等价公式 + 函数指针传参实战"],
    ]],
    ["c.ch10", "第十章 跨章读程序与综合图题实战", 0, [
      ["c.demo_page", "c/index.html", "10.1 跨章读程序与综合图题实战（运算 / 循环 / 函数 / 指针）"],
    ]],
  ]],
  ["study/ks-jsj.html", "computer_basics", "jsj/index.html", 0, [
    ["cb.ch1", "第一模块 计算机系统与硬件基础", 3, [
      ["cb.ch1.11", "jsj/jsj1.html#mind-1.1", "1.1 计算机的诞生与发展"],
      ["cb.ch1.12", "jsj/jsj1.html#mind-1.2", "1.2 计算机的特点、分类与应用"],
      ["cb.ch1.13", "jsj/jsj1.html#mind-1.3", "1.3 计算机系统组成与工作原理"],
      ["cb.ch1.14", "jsj/jsj1.html#mind-1.4", "1.4 计算机硬件系统"],
    ]],
    ["cb.excel", "第二模块 Excel 电子表格核心操作（26 题精讲）", 6, [
      ["cb.excel.41", "jsj/excel-notes.html#n41", "4.1 基础知识"],
      ["cb.excel.42", "jsj/index.html#video-4-2", "4.2 基本操作"],
      ["cb.excel.43", "jsj/excel-notes.html#n43", "4.3 数据美化"],
      ["cb.excel.44", "jsj/excel-notes.html#n44", "4.4 数据计算"],
      ["cb.excel.45", "jsj/excel-notes.html#n45", "4.5 数据管理"],
      ["cb.excel.46", "jsj/excel-notes.html#n46", "4.6 图表"],
      ["cb.excel.47", "jsj/excel-notes.html#n47", "4.7 页面设置与打印"],
    ]],
    ["cb.ppt", "第三模块 PowerPoint 演示文稿设计与交互", 5, [
      ["cb.ppt.51", "jsj/ppt5.html#chapter-5.1", "5.1 基础知识"],
      ["cb.ppt.52", "jsj/ppt5.html#chapter-5.2", "5.2 基本操作"],
      ["cb.ppt.53", "jsj/ppt5.html#chapter-5.3", "5.3 幻灯片制作与编辑"],
      ["cb.ppt.54", "jsj/ppt5.html#chapter-5.4", "5.4 整体美化"],
      ["cb.ppt.55", "jsj/ppt5.html#chapter-5.5", "5.5 交互设计"],
      ["cb.ppt.56", "jsj/ppt5.html#chapter-5.6", "5.6 放映与打印"],
    ]],
  ]],
  ["study/ks-yy.html", "english", "yy/index.html", 1, [
    ["english.nonfinite", "第一板块 非谓语动词核心体系", 2, [
      ["english.nonfinite.basics", "yy/index.html#_1", "非谓语动词基础"],
      ["english.nonfinite.object", "yy/index.html#_1", "非谓语作宾语"],
      ["english.nonfinite.advanced", "yy/index.html#_1", "非谓语进阶"],
    ]],
    ["english.clauses", "第二板块 三大从句核心体系", 2, [
      ["english.attributive.basics", "yy/yy5.html#topic-4", "定语从句"],
      ["english.noun.basics", "yy/yy5.html#topic-5", "名词性从句"],
      ["english.adverbial.basics", "yy/yy5.html#topic-6", "状语从句"],
    ]],
    ["english.syntax", "第三板块 句法一致、特殊句型与综合串讲", 2, [
      ["english.agreement.basics", "yy/yy5.html#topic-7", "主谓一致"],
      ["english.special.basics", "yy/yy5.html#topic-8", "特殊句型"],
      ["english.yy5.guide", "yy/yy5.html", "五专题系统讲义"],
    ]],
  ]],
  ["study/ks-wy.html", "web_design", "wy/index.html", 18, [
    ["web.ch1", "第1章 网页设计与 Web 标准基础", 3, [
      ["web.concepts", "wy/ch1/s11.html", "1.1 网页相关概念"],
      ["web.process", "wy/ch1/s12.html", "1.2 网页设计基本流程"],
      ["web.layers", "wy/ch1/s13.html", "1.3 网页的层次结构"],
      ["web.tools", "wy/ch1/s-extra.html", "补充：常用网页制作开发工具"],
    ]],
    ["web.ch2", "第2章 HTML5 文档结构与头部规范", 4, [
      ["web.s21", "wy/ch2/s21.html", "2.1 HTML 简介"],
      ["web.s22", "wy/ch2/s22.html", "2.2 HTML5 文档结构"],
      ["web.s22b", "wy/ch2/s22b.html", "2.2 HTML5 编写注意事项（必记）"],
      ["web.s23", "wy/ch2/s23.html", "2.3 <meta> 标签详解"],
      ["web.s24", "wy/ch2/s24.html", "2.4 <body> 标签详解"],
    ]],
    ["web.html_core", "第3章 HTML 核心标签、表格表单与 HTML5 语义", 23, [
      ["web.html.editors", "wy/html/editors.html", "HTML 编辑器"],
      ["web.html.headings", "wy/html/headings.html", "HTML 标题"],
      ["web.html.paragraphs", "wy/html/paragraphs.html", "HTML 段落"],
      ["web.html.formatting", "wy/html/formatting.html", "HTML 文本格式化"],
      ["web.html.colors", "wy/html/colors.html", "HTML 颜色"],
      ["web.html.entities", "wy/html/entities.html", "HTML 字符实体"],
      ["web.html.url", "wy/html/url.html", "HTML URL"],
      ["web.html.links", "wy/html/links.html", "HTML 链接"],
      ["web.html.images", "wy/html/images.html", "HTML 图像"],
      ["web.html.lists", "wy/html/lists.html", "HTML 列表"],
      ["web.html.blocks", "wy/html/blocks.html", "HTML 区块"],
      ["web.html.iframes", "wy/html/iframes.html", "HTML 框架（iframe）"],
      ["web.html.layouts", "wy/html/layouts.html", "HTML 布局"],
      ["web.html.tables", "wy/html/tables.html", "HTML 表格"],
      ["web.html.forms", "wy/html/forms.html", "HTML 表单"],
      ["web.class.forms", "notes/web.html#forms", "表单、表格与 form 关联属性"],
      ["web.html5.input_types", "wy/html5/input-types.html", "HTML5 Input 类型"],
      ["web.html5.form_elements", "wy/html5/form-elements.html", "HTML5 表单元素"],
      ["web.class.widgets", "notes/web.html#widgets", "datalist 与范围滑块"],
      ["web.html5.form_attrs", "wy/html5/form-attrs.html", "表单属性"],
      ["web.html5.browsers", "wy/html5/browsers.html", "浏览器支持"],
      ["web.html5.new_elements", "wy/html5/new-elements.html", "HTML5 新元素"],
      ["web.html5.semantic", "wy/html5/semantic.html", "语义元素"],
      ["web.html5.media", "wy/html5/media.html", "HTML 媒体概述"],
      ["web.html5.video", "wy/html5/video.html", "HTML5 Video"],
      ["web.html5.audio", "wy/html5/audio.html", "HTML5 Audio"],
      ["web.html.cheatsheet", "wy/html/cheatsheet.html", "HTML 速查（精简）"],
      ["web.html.summary", "wy/html/summary.html", "HTML 总结"],
      ["web.html.quiz", "wy/html/quiz.html", "HTML 自测"],
    ]],
    ["web.css_base", "第4章 CSS 语法引入、选择器体系与视觉美化", 14, [
      ["web.html.css_inline", "wy/html/css-inline.html", "HTML 中的 CSS"],
      ["web.css.intro", "wy/css/intro.html", "CSS 简介"],
      ["web.css.syntax", "wy/css/syntax.html", "CSS 语法"],
      ["web.css.howto", "wy/css/howto.html", "三种引入"],
      ["web.class.css", "notes/web.html#css-pseudo", "CSS 引入、颜色与链接伪类"],
      ["web.css.selectors", "wy/css/selectors.html", "选择器"],
      ["web.css.combinators", "wy/css/combinators.html", "组合选择符"],
      ["web.css.pseudo", "wy/css/pseudo.html", "伪类"],
      ["web.css.attr_sel", "wy/css/attr-sel.html", "属性选择器"],
      ["web.class.selectors", "notes/web.html#selectors", ":root 与 :not 选择器"],
      ["web.css.colors", "wy/css/colors.html", "颜色"],
      ["web.css.background", "wy/css/background.html", "背景"],
      ["web.css.font", "wy/css/font.html", "字体"],
      ["web.css.text", "wy/css/text.html", "文本"],
      ["web.class.text", "notes/web.html#text", "文本溢出、阴影、缩进与空白"],
      ["web.css.link", "wy/css/link.html", "链接样式"],
      ["web.css.list", "wy/css/list.html", "列表样式"],
      ["web.css.table", "wy/css/table.html", "表格样式"],
      ["web.css.form", "wy/css/form.html", "表单样式"],
    ]],
    ["web.css_layout", "第5章 CSS 盒模型、浮动定位与 Flex 弹性布局", 14, [
      ["web.css.box", "wy/css/box.html", "盒子模型"],
      ["web.css.border", "wy/css/border.html", "边框"],
      ["web.css.padding", "wy/css/padding.html", "内边距"],
      ["web.css.margin", "wy/css/margin.html", "外边距"],
      ["web.css.display", "wy/css/display.html", "display"],
      ["web.css.float", "wy/css/float.html", "float"],
      ["web.css.position", "wy/css/position.html", "position"],
      ["web.css.align", "wy/css/align.html", "对齐"],
      ["web.css.layout", "wy/css/layout.html", "网站布局"],
      ["web.css.flexbox", "wy/css/flexbox.html", "弹性盒子"],
      ["web.css.mediaq", "wy/css/mediaq.html", "媒体查询"],
      ["web.css.navbar", "wy/css/navbar.html", "导航栏"],
      ["web.css.dropdown", "wy/css/dropdown.html", "下拉菜单"],
      ["web.css.tooltip", "wy/css/tooltip.html", "提示工具"],
    ]],
    ["web.css3", "第6章 CSS3 视觉增强与过渡动画", 2, [
      ["web.css.border_radius", "wy/css/border-radius.html", "CSS3 圆角"],
      ["web.css.gradients", "wy/css/gradients.html", "CSS3 渐变"],
      ["web.css.transform", "wy/css/transform.html", "转换"],
      ["web.css.transition", "wy/css/transition.html", "过渡"],
      ["web.css.animation", "wy/css/animation.html", "动画"],
    ]],
    ["web_design.review", "网页制作课堂复习", 0, [
      ["review:html-meta-refresh", "notes/web-review.html#html-meta-refresh", "HTML文档头部与meta刷新"],
      ["review:html-nested-lists", "notes/web-review.html#html-nested-lists", "HTML有序列表、无序列表与嵌套"],
      ["review:html-links-paths", "notes/web-review.html#html-links-paths", "超链接、相对路径与页面锚点"],
      ["review:html-table-structure", "notes/web-review.html#html-table-structure", "HTML表格结构、标题与单元格"],
      ["review:html-table-borders", "notes/web-review.html#html-table-borders", "表格边框、分隔线与历史属性"],
      ["review:css-syntax-stylesheets", "notes/web-review.html#css-syntax-stylesheets", "CSS规则、三种引入方式与基础颜色"],
      ["review:css-pseudo-classes", "notes/web-review.html#css-pseudo-classes", "CSS否定伪类、根元素与结构伪类"],
      ["review:css-text-formatting", "notes/web-review.html#css-text-formatting", "CSS文本阴影、空白处理、溢出与链接状态"],
      ["review:css-alignment-layout", "notes/web-review.html#css-alignment-layout", "CSS文本对齐、容器居中与传统align属性"],
      ["review:form-structure-ownership", "notes/web-review.html#form-structure-ownership", "表单结构、提交目标与控件归属"],
      ["review:form-label-name-id", "notes/web-review.html#form-label-name-id", "表单字段的label、id、name与value"],
      ["review:form-select-optgroup", "notes/web-review.html#form-select-optgroup", "下拉菜单、option与optgroup分组"],
      ["review:form-input-controls", "notes/web-review.html#form-input-controls", "数字输入、范围滑块、datalist与输入建议"],
      ["review:form-submit-buttons", "notes/web-review.html#form-submit-buttons", "提交按钮、重置按钮与普通交互按钮"],
    ]],
  ]],
  ["study/ks-wl.html", "network", "wl/index.html", 5, [
    ["net.ch1", "第1章 IPv4 地址体系与分类编址", 5, [
      ["net.s13", "wl/ch1/s13.html", "1.3 IP 地址的格式与作用"],
      ["net.s14", "wl/ch1/s14.html", "1.4 IP 协议的传输方式"],
      ["net.s11", "wl/ch1/s11.html", "1.1 IP 地址的分类与 A/B/C 类范围"],
      ["net.s12", "wl/ch1/s12.html", "1.2 私有地址与点分十进制"],
      ["net.s15", "wl/ch1/s15.html", "1.5 私有地址与回送地址（真题）"],
      ["net.s16", "wl/ch1/s16.html", "1.6 IP 地址填空：长度、组成与特殊地址"],
    ]],
    ["net.ch2", "第2章 无分类编址 CIDR 与地址块计算", 6, [
      ["net.s24", "wl/ch2/s24.html", "2.4 两级、三级结构与网络前缀（斜线记法）"],
      ["net.s21", "wl/ch2/s21.html", "2.1 掩码与网络前缀长度"],
      ["net.s22", "wl/ch2/s22.html", "2.2 判断地址是否与前缀匹配（AND 运算）"],
      ["net.s26", "wl/ch2/s26.html", "2.6 网络地址 = IP 地址 AND 地址掩码（CIDR 例）"],
      ["net.s23", "wl/ch2/s23.html", "2.3 已知地址求地址块"],
      ["net.s25", "wl/ch2/s25.html", "2.5 地址块、最小/最大地址与可指派地址数（板书与讲解版）"],
      ["net.s27", "wl/ch2/s27.html", "2.7 已知 CIDR 地址求网络掩码、网络地址、广播地址和可用 IP 数"],
    ]],
    ["net.ch3", "第3章 子网划分（定长 / VLSM）与规划实战", 8, [
      ["net.s35", "wl/ch3/s35.html", "3.5 从两级到三级：子网号、子网掩码与网络地址"],
      ["net.s36", "wl/ch3/s36.html", "3.6 划分子网的步骤"],
      ["net.s34", "wl/ch3/s34.html", "3.4 传统子网划分（2^n−2 规则）作业"],
      ["net.s31", "wl/ch3/s31.html", "3.1 把地址块等分成若干子网"],
      ["net.s32", "wl/ch3/s32.html", "3.2 按主机数不等长分配地址块"],
      ["net.s33", "wl/ch3/s33.html", "3.3 点对点链路与 /31 地址块"],
      ["net.s37", "wl/ch3/s37.html", "3.7 求网络号、子网号、主机号与子网地址（典型习题）"],
      ["net.s38", "wl/ch3/s38.html", "3.8 按系/部门划分子网（真题与课堂板书）"],
      ["net.s39", "wl/ch3/s39.html", "3.9 典型习题：子网掩码选择与地址计算"],
    ]],
    ["net.ch4", "第4章 IPv4 数据报首部与 MTU 分片计算", 2, [
      ["net.s41", "wl/ch4/s41.html", "4.1 分片相关字段与 MTU"],
      ["net.s42", "wl/ch4/s42.html", "4.2 分片计算"],
      ["net.s43", "wl/ch4/s43.html", "4.3 分片原型题：4000B 数据报，MTU 1500B"],
    ]],
    ["net.ch5", "第5章 IPv6 下一代网际协议与基本首部", 2, [
      ["net.s51", "wl/ch5/s51.html", "5.1 IPv6 的主要特点"],
      ["net.s52", "wl/ch5/s52.html", "5.2 IPv6 数据报的组成"],
      ["net.s53", "wl/ch5/s53.html", "5.3 IPv6 基本首部字段"],
    ]],
    ["net.ch6", "第6章 路由聚合（CIDR 超网汇总）", 0, [
      ["net.s61", "wl/ch6/s61.html", "6.1 把连续的 C 类网络聚合成一个 CIDR 地址块"],
    ]],
    ["network.review", "计算机网络课堂复习", 0, [
      ["review:n01-network-topology-switching", "notes/network-review.html#n01-network-topology-switching", "网络组成、拓扑结构与交换方式"],
      ["review:n02-layered-model-encapsulation", "notes/network-review.html#n02-layered-model-encapsulation", "网络分层模型、协议与封装"],
      ["review:n03-bandwidth-delay", "notes/network-review.html#n03-bandwidth-delay", "传输速率、带宽与网络时延"],
      ["review:n04-symbol-capacity-limits", "notes/network-review.html#n04-symbol-capacity-limits", "码元速率、奈奎斯特定理与香农容量"],
      ["review:n05-modulation-pcm", "notes/network-review.html#n05-modulation-pcm", "数字调制与PCM编码"],
      ["review:n05-line-coding-media", "notes/network-review.html#n05-line-coding-media", "线路编码、同步传输与传输介质"],
      ["review:n06-multiplexing", "notes/network-review.html#n06-multiplexing", "频分、时分、统计时分与波分复用"],
      ["review:n06-cdma-chip-decoding", "notes/network-review.html#n06-cdma-chip-decoding", "CDMA正交码片与归一化内积"],
      ["review:n07-parity-crc", "notes/network-review.html#n07-parity-crc", "奇偶校验、CRC与检错"],
      ["review:n07-ppp-framing", "notes/network-review.html#n07-ppp-framing", "PPP帧结构与透明传输"],
      ["review:n08-ethernet-csma-frame", "notes/network-review.html#n08-ethernet-csma-frame", "以太网帧、CSMA/CD与最小帧长"],
      ["review:n08-switch-learning-vlan", "notes/network-review.html#n08-switch-learning-vlan", "集线器、交换机自学习与VLAN"],
      ["review:n09-ipv4-addressing", "notes/network-review.html#n09-ipv4-addressing", "IPv4地址结构、历史分类与特殊地址"],
      ["review:n09-subnet-cidr", "notes/network-review.html#n09-subnet-cidr", "子网掩码、CIDR与地址块计算"],
      ["review:n09-vlsm-point-to-point", "notes/network-review.html#n09-vlsm-point-to-point", "定长子网划分、VLSM与点对点网络"],
      ["review:n09-route-aggregation-match", "notes/network-review.html#n09-route-aggregation-match", "路由聚合与最长前缀匹配"],
      ["review:n10-ipv4-fragmentation", "notes/network-review.html#n10-ipv4-fragmentation", "IPv4数据报分片与片偏移"],
      ["review:n10-ipv6-header-addresses", "notes/network-review.html#n10-ipv6-header-addresses", "IPv6地址、基本首部与转发特点"],
      ["review:n11-arp-forwarding", "notes/network-review.html#n11-arp-forwarding", "ARP与跨局域网逐跳转发"],
      ["review:n11-routing-table", "notes/network-review.html#n11-routing-table", "路由表、下一跳与默认路由"],
      ["review:n11-rip-distance-vector", "notes/network-review.html#n11-rip-distance-vector", "RIP距离向量与路由表更新"],
      ["review:n11-icmp", "notes/network-review.html#n11-icmp", "ICMP差错报告与网络诊断"],
    ]],
  ]],
];
for (const [path, , , , chapters] of rollout) {
  inventory.set(path, chapters.flatMap(([group, , , nodes]) => nodes.map(([id, href, label]) => [id, href, null, label, group])));
}
const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, name) => {
  if (name[0] === "#") return String.fromCodePoint(name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
  return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[name.toLowerCase()] ?? whole;
});
const plain = (s) => decode(s.replace(/<[^>]*>/g, "")).trim();
function attr(tag, name) {
  return tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((v) => v !== undefined);
}
function linksIn(html) {
  return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].filter((m) => attr(m[1], "data-topic-id") !== undefined)
    .map((m) => ({ id: attr(m[1], "data-topic-id"), href: decode(attr(m[1], "href") || ""), label: plain(m[2]) }));
}
function directory(html) {
  const start = html.match(/<section\b[^>]*\bid=["']ks-list["'][^>]*>/i);
  assert.ok(start, "static directory missing");
  assert.doesNotMatch(start[0], /\bhidden\b/);
  const end = html.indexOf("</section>", start.index + start[0].length);
  assert.ok(end > start.index);
  return html.slice(start.index, end);
}
function targetFor(path, href) {
  assert.ok(href && !/^(?:[a-z][\w+.-]*:|\/)/i.test(href), href);
  const target = new URL(href, new URL(path, ROOT));
  const file = relative(fileURLToPath(ROOT), fileURLToPath(target)).split(sep).join("/");
  return { file, anchor: decodeURIComponent(target.hash.slice(1)) };
}
function trackedHtml() {
  return execFileSync("git", ["ls-files", "-z", "--", "*.html"], { cwd: fileURLToPath(ROOT), encoding: "utf8" }).split("\0").filter(Boolean);
}
function groupsIn(html) {
  return [...html.matchAll(/<div\b[^>]*data-ks-group="([^"]+)"[^>]*>\s*<h3>([^<]+)<\/h3>\s*<ul>([\s\S]*?)<\/ul>\s*<\/div>/g)]
    .map((m) => ({ id: m[1], title: plain(m[2]), links: linksIn(m[3]) }));
}
const groups = groupsIn(directory(page));
const mockLinks = groups.flatMap((g) => g.links.map((link) => ({ ...link, group: g.id, groupTitle: g.title })));
function mockDirectory() {
  return groups.map((g) => ({ dataset: { ksGroup: g.id }, querySelector: () => ({ textContent: g.title }),
    querySelectorAll: () => g.links.map((link) => ({ dataset: { topicId: link.id }, textContent: link.label,
      getAttribute: (name) => name === "href" ? link.href : null, addEventListener() {}, focus() {} })) }));
}

test("tracked knowledge-space pages: inventory titles, topic IDs, existing local files/anchors, and noscript parity", () => {
  const paths = trackedHtml(), tracked = new Set(paths);
  const topics = JSON.parse(read("data/topics.json"));
  const cards = JSON.parse(read("data/topic-cards.json"));
  const ids = new Set([...topics.topics.map((t) => t.id), ...Object.keys(cards.cards)]);
  const discovered = paths.filter((path) => /<script\b[^>]*\bsrc=["'][^"']*\/knowledge-space\.js["']/i.test(read(path)));
  assert.deepEqual([...discovered].sort(), [...inventory.keys()].sort());
  for (const path of discovered) {
    const html = read(path), actual = linksIn(directory(html)), rows = inventory.get(path);
    assert.deepEqual(actual.map(({ id, label }) => [id, label]), rows.map(([id, , , label]) => [id, label]));
    const fallback = [...html.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)].flatMap((m) => linksIn(m[1]));
    assert.deepEqual(fallback, actual, path);
    for (const [i, link] of actual.entries()) {
      assert.ok(ids.has(link.id), link.id);
      const { file, anchor } = targetFor(path, link.href);
      assert.equal(`${file}${anchor ? `#${anchor}` : ""}`, rows[i][1]);
      assert.ok(tracked.has(file), file);
      if (anchor) assert.ok([...read(file).matchAll(/<[a-z][^>]*>/gi)].some((m) => attr(m[0], "id") === anchor), `${file}#${anchor}`);
    }
  }
});

test("ch1 static directory, group headings, no-script links and original titles are unchanged", () => {
  const actual = groups.flatMap((g) => g.links);
  assert.deepEqual(groups.map(({ id, title }) => [id, title]), expectedSections);
  assert.deepEqual(actual, expected.map(([id, href, , label]) => ({ id, href: href.replace(/^gs\//, ""), label })));
  const fallback = [...page.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)].flatMap((m) => linksIn(m[1]));
  assert.deepEqual(fallback, actual);
  assert.match(page, /<noscript>[\s\S]*?href="gs1\.html"[\s\S]*?href="mindmap\.html"[\s\S]*?<\/noscript>/);
  assert.match(page, /<title>[^<]*3D 知识空间[^<]*样例[^<]*<\/title>/);
  assert.match(page, /<h1\b[^>]*>[^<]*3D 知识空间[^<]*样例/);
  assert.match(page, /<a[^>]+href="#main"/);
  assert.match(page, /<main\b[^>]*id="main"/);
  assert.doesNotMatch(page, /<video\b|\.mp4\b/);
  const nodes = readNodes({ querySelectorAll: () => mockDirectory() });
  assert.deepEqual(nodes.map(({ link, ...node }) => node), mockLinks);
});

test("dependency data yields exactly the existing 14 ch1 edges; no hardcoded nodes or edges in runtime", () => {
  const nodes = readNodes({ querySelectorAll: () => mockDirectory() });
  const edges = filterEdges(JSON.parse(read("data/dependencies.json")), nodes);
  assert.deepEqual(edges.map((e) => [e.prerequisiteId, e.topicId, e.strength]), expectedEdges);
  assert.equal(edges.length, 14);
  assert.doesNotMatch(js, /\bmath\.[\w.]|CH1_EDGES|topic-kit-data/);
  assert.throws(() => filterEdges({}, nodes), /Invalid dependencies/);
  assert.match(js, /loadDeps\(new URL\(path, doc\.baseURI\)\)/);
  assert.match(page, /data-ks-root data-deps="\.\.\/data\/dependencies\.json"/);
});

const intersects = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
function checkLabels(boxes, viewport) {
  for (const [i, a] of boxes.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.width <= viewport.width && a.y + a.height <= viewport.height);
    for (const b of boxes.slice(i + 1)) assert.ok(!intersects(a, b), `${a.id} overlaps ${b.id}`);
  }
}
test("screen-space label placement: focus wins, visible rectangles do not overlap or escape at either width", () => {
  for (const viewport of [{ width: 320, height: 450 }, { width: 1100, height: 600 }]) {
    const input = Array.from({ length: 11 }, (_, id) => ({ id, priority: id, x: viewport.width - 5, y: 5, width: 180, height: 48 }));
    const before = JSON.stringify(input);
    const boxes = placeLabels(input, viewport);
    assert.equal(boxes[0].id, 10);
    assert.ok(boxes.length < input.length && boxes.length >= 1);
    const centered = placeLabels(input.map((r) => ({ ...r, x: viewport.width / 2, y: viewport.height / 2 })), viewport);
    assert.ok(centered.length > 1);
    checkLabels(centered, viewport);
    checkLabels(boxes, viewport);
    assert.equal(JSON.stringify(input), before);
  }
  const viewport = { width: 150, height: 95 };
  const crowded = [1, 4, 3, 2].map((priority) => ({ id: priority, priority, x: 75, y: 47, width: 130, height: 75 }));
  assert.deepEqual(placeLabels(crowded, viewport).map((b) => b.id), [4]);
});

test("projected nodes retain separation after edge-on rotation and for a 29-node group", () => {
  for (const width of [320, 1100]) for (const count of [1, 11, 29, 90]) {
    const height = 450, points = Array.from({ length: count }, (_, id) => ({ id, x: width / 2, y: height / 2, z: id }));
    const placed = spreadPoints(points, { width, height });
    assert.equal(placed.length, count);
    assert.deepEqual(placed.map((p) => [p.id, p.z]), points.map((p) => [p.id, p.z]));
    for (const [i, a] of placed.entries()) {
      assert.ok(a.x > 0 && a.y > 0 && a.x < width && a.y < height);
      for (const b of placed.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) + 1e-8 >= a.minDistance);
    }
  }
});

test("local ESM and CSS only, old files removed, on-demand rendering and accessibility controls", () => {
  assert.match(page, /<script type="module" src="\.\.\/assets\/js\/features\/knowledge-space\.js"><\/script>/);
  for (const file of ["site-unify", "site-shell", "knowledge-space"]) assert.ok(page.includes(`href="../assets/css/${file}.css"`));
  for (const file of ["assets/js/features/math-ch1-knowledge-space.js", "assets/css/math-ch1-knowledge-space.css", "tests/content-math-ch1-knowledge-space.mjs"]) assert.equal(existsSync(new URL(file, ROOT)), false);
  assert.doesNotMatch(page, /math-ch1-knowledge-space\.(?:js|css)/);
  assert.deepEqual([...js.matchAll(/\bimport\("([^"]+)"\)/g)].map((m) => m[1]), ["../vendor/three.min.js"]);
  assert.doesNotMatch(js, /https?:\/\/|OrbitControls|CSS2DRenderer|Sprite|CanvasTexture|FontLoader|unpkg|cdnjs|jsdelivr|skypack|esm\.sh/);
  assert.doesNotMatch(css, /https?:\/\/|@import/);
  assert.match(js, /powerPreference: "low-power"/);
  assert.match(js, /setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, 2\)\)/);
  assert.match(js, /new IntersectionObserver/);
  assert.match(js, /raycaster\.intersectObjects/);
  assert.match(js, /pointerdown/);
  assert.match(js, /pointermove/);
  assert.match(js, /ArrowRight: 1/);
  assert.match(css, /@media\s*\(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
  // Inspect leaf rules, including those inside media queries, without conflating selectors.
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selectors, declarations]) => ({ selectors: selectors.split(",").map((selector) => selector.trim()), declarations }));
  const focusRules = rules.filter(({ selectors }) => selectors.some((selector) => selector.includes(":focus-visible")));
  for (const { selectors, declarations } of focusRules) {
    assert.doesNotMatch(declarations, /(?:^|;)\s*(?:position|transform|top|left)\s*:/i, selectors.join(", "));
    assert.ok(!selectors.includes(".ks-skip"), "skip hiding must not share focus-visible selectors");
  }
  for (const tag of ["a", "button", "select"]) {
    const rule = focusRules.find(({ selectors }) => selectors.includes(`.ks-page ${tag}:focus-visible`));
    assert.ok(rule, `missing focus outline for ${tag}`);
    assert.match(rule.declarations, /(?:^|;)\s*outline:\s*3px solid #1458aa\s*;/);
    assert.match(rule.declarations, /(?:^|;)\s*outline-offset:\s*3px\s*;/);
  }
  const skip = rules.find(({ selectors, declarations }) => selectors.includes(".ks-skip") && /transform:\s*translateY\(-180%\)/.test(declarations));
  assert.ok(skip, "missing skip-link hiding rule");
  assert.deepEqual(skip.selectors, [".ks-skip"]);
  assert.match(skip.declarations, /(?:^|;)\s*position:\s*absolute\s*;/);
  const skipFocus = rules.find(({ selectors }) => selectors.includes(".ks-skip:focus"));
  assert.ok(skipFocus, "missing skip-link focus rule");
  assert.match(skipFocus.declarations, /(?:^|;)\s*transform:\s*none\s*;/);
  assert.match(page, /id="ks-view" hidden/);
  assert.match(page, /id="ks-stage" aria-hidden="true"/);
  assert.match(page, /id="ks-show-3d"[^>]*>打开 3D<\/button>/);
  assert.match(page, /id="ks-show-list"[^>]*>列表<\/button>/);
  const remoteAssets = /<(?:script|link)\b[^>]*(?:src|href)="https?:\/\//g;
  assert.deepEqual([...page.matchAll(remoteAssets)].map((m) => m[0]), ['<link rel="canonical" href="https://']);
});

function fakePage({ reduced = false, narrow = true } = {}) {
  const element = () => ({ hidden: false, disabled: false, textContent: "", attrs: {}, events: {}, dataset: {}, style: {},
    addEventListener(type, callback) { this.events[type] = callback; },
    setAttribute(name, value) { this.attrs[name] = value; }, contains() { return false; }, focus() {}, append() {}, prepend() {}, remove() {}, replaceChildren() {} });
  const ids = ["ks-controls", "ks-view", "ks-stage", "ks-labels", "ks-show-3d", "ks-show-list", "ks-status", "ks-view-controls"];
  const elements = new Map(ids.map((id) => [id, element()]));
  elements.get("ks-view").hidden = true; elements.get("ks-controls").hidden = true;
  const doc = { createElement: element, activeElement: null, baseURI: "file:///site/gs/sample.html" };
  elements.get("ks-stage").ownerDocument = doc;
  doc.addEventListener = () => {};
  const root = { ownerDocument: doc, dataset: { deps: "../data/dependencies.json" }, querySelector: (selector) => elements.get(selector.slice(1)), querySelectorAll: mockDirectory };
  const window = { addEventListener() {}, matchMedia: (query) => ({ matches: query.includes("reduced-motion") ? reduced : narrow, addEventListener() {} }) };
  return { root, window, get: (id) => elements.get(id) };
}
test("mobile defaults to links, reduced motion never imports, import and WebGL failures retain the list", async () => {
  const previousWindow = globalThis.window;
  try {
    let calls = 0;
    const reduced = fakePage({ reduced: true });
    globalThis.window = reduced.window;
    mountKnowledgeSpace(reduced.root, async () => { calls++; throw new Error("must not load"); });
    assert.equal(calls, 0);
    assert.equal(reduced.get("ks-view").hidden, true);
    assert.equal(reduced.get("ks-show-3d").disabled, true);
    assert.match(reduced.get("ks-status").textContent, /减少动态效果/);
    for (const loader of [async () => { throw new Error("import failed"); }, async () => ({ WebGLRenderer: class { constructor() { throw new Error("WebGL unavailable"); } } })]) {
      const fallback = fakePage(); globalThis.window = fallback.window;
      mountKnowledgeSpace(fallback.root, loader, async () => { throw new Error("offline"); });
      assert.equal(fallback.get("ks-view").hidden, true);
      assert.equal(fallback.get("ks-show-3d").disabled, false);
      await fallback.get("ks-show-3d").events.click();
      assert.equal(fallback.get("ks-view").hidden, true);
      assert.equal(fallback.get("ks-show-list").attrs["aria-pressed"], "true");
      assert.equal(fallback.get("ks-show-3d").disabled, true);
      assert.match(fallback.get("ks-status").textContent, /3D 不可用.*列表/);
      assert.equal(readNodes(fallback.root).length, 11);
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  }
});

test("dependency fetch failure keeps the successfully initialized scene and reports the missing relations", async () => {
  const previousWindow = globalThis.window, previousIO = globalThis.IntersectionObserver;
  const p = fakePage();
  class SceneObject { add() {} }
  class Disposable { dispose() {} }
  const THREE = {
    WebGLRenderer: class { constructor() { this.domElement = p.root.ownerDocument.createElement(); } setPixelRatio() {} },
    Scene: SceneObject, Group: SceneObject, PerspectiveCamera: class {},
    DirectionalLight: class { position = { set() {} }; }, AmbientLight: class {},
    IcosahedronGeometry: Disposable, MeshStandardMaterial: Disposable, Mesh: class {},
    Vector3: class {}, Vector2: class {}, Raycaster: class {}
  };
  try {
    globalThis.window = p.window;
    // Leave the mock stage outside the viewport: no frame or real WebGL is required.
    globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
    const requests = [];
    mountKnowledgeSpace(p.root, async () => THREE, async (url) => { requests.push(url.href); throw new Error("offline"); });
    await p.get("ks-show-3d").events.click();
    assert.deepEqual(requests, ["file:///site/data/dependencies.json"]);
    assert.equal(p.get("ks-view").hidden, false);
    assert.match(p.get("ks-status").textContent, /先修关系未加载/);
    assert.equal(p.get("ks-show-3d").attrs["aria-pressed"], "true");
    assert.equal(readNodes(p.root).length, 11);
  } finally {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
    if (previousIO === undefined) delete globalThis.IntersectionObserver; else globalThis.IntersectionObserver = previousIO;
  }
});

test("E1 and D1 kit hrefs remain unchanged", async () => {
  const { TOPIC_KIT_BY_ID } = await import("../assets/js/features/topic-kit-data.js");
  assert.equal(Object.keys(TOPIC_KIT_BY_ID).length, 104);
  const d1 = Object.entries(TOPIC_KIT_BY_ID).filter(([, kit]) => kit.batch === "D1" && kit.pageKey === "gs1" && kit.subjectId === "math");
  assert.equal(d1.length, 11);
  d1.sort(([, a], [, b]) => Number(a.anchor.slice(6)) - Number(b.anchor.slice(6)));
  assert.deepEqual(d1.map(([id, kit]) => [id, kit.lectureHref, kit.mindmap.href]), expected.map((row) => row.slice(0, 3)));
});
test("科目主页仍以正文为默认入口，样例独立且 5 张视频卡未改变", () => {
  const html = read("gs/index.html");
  assert.match(html, /<a class="content-card chapter-card chapter-card--lead" href="gs1\.html">/);
  const chapterEnd = html.indexOf("</section>", html.indexOf('aria-labelledby="chapters-title"'));
  const videoStart = html.indexOf('aria-labelledby="video-one-title"');
  assert.ok(chapterEnd > 0 && videoStart > chapterEnd);
  assert.match(html.slice(chapterEnd, videoStart), /<a href="\.\.\/study\/ks-math\.html">[^<]*3D 知识空间[^<]*<\/a>/);
  assert.match(html, /href="practice\.html">题库<\/a>/);
  assert.match(html, /href="mindmap\.html">导图<\/a>/);
  const gallery = html.slice(videoStart, html.indexOf("</section>", videoStart));
  const expectedGallery = [
    ["gs1.html#point-1", "函数：定义域与基本性质"],
    ["gs1.html#point-3", "极限基础：存在条件、未定式、抓大头与化简"],
    ["gs1.html#point-5", "无穷小、无穷大与等价替换"],
    ["gs1.html#point-7", "两个重要极限、洛必达衔接与渐近线"],
    ["gs1.html#point-9", "连续：定义、间断点与连续函数性质"]
  ];
  const actual = [...gallery.matchAll(/<a class="content-card video-card" href="([^"]+)"[\s\S]*?<h3 class="content-card__title">([^<]+)<\/h3>[\s\S]*?<\/a>/g)].map((m) => m.slice(1, 3));
  assert.deepEqual(actual, expectedGallery);
  assert.doesNotMatch(gallery, /<video\b|data-video-src=/);
});

test("原讲义字节数锁定，11 个目标锚点和标题存在", () => {
  const source = readFileSync(new URL("gs/gs1.html", ROOT));
  assert.equal(source.byteLength, 546918);
  const html = source.toString("utf8");
  for (const [, href, , label] of expected) {
    const anchor = href.split("#")[1];
    const pos = html.indexOf(`id="${anchor}"`);
    assert.ok(pos >= 0, href);
    const head = html.slice(pos, html.indexOf("</header>", pos));
    assert.ok(head.includes(`<h2 class="topic-title">${label}</h2>`), href);
  }
});

test("CI, sitemap, and axe include the knowledge-space page; page count is 158", () => {
  const workflow = read(".github/workflows/check.yml");
  assert.match(workflow, /^ {8}run: node --test [^\r\n]* tests\/content-knowledge-space\.mjs tests\/content-c-practice-viz\.mjs$/mu);
  assert.equal((workflow.match(/tests\/content-knowledge-space\.mjs/g) || []).length, 1);
  assert.doesNotMatch(workflow, /tests\/content-math-ch1-knowledge-space\.mjs/);
  const sitemap = read("sitemap.xml");
  assert.equal((sitemap.match(/\/gs\/ch1-knowledge-space\.html<\/loc>/g) || []).length, 1);
  assert.ok(sitemap.indexOf("/gs/ch1-knowledge-space.html</loc>") < sitemap.indexOf("/gs/gs1.html</loc>"));
  assert.match(read(".github/scripts/a11y.mjs"), /"gs\/ch1-knowledge-space\.html"/);
  assert.match(read("tests/stage5-site-upgrade.mjs"), /assert\.equal\(pages\.length, 158\)/);
});


function rolloutGroups(html) {
  return [...directory(html).matchAll(/<div\b[^>]*data-ks-group="([^"]+)"[^>]*>\s*<h2>([\s\S]*?)<\/h2>\s*<ul>([\s\S]*?)<\/ul>[\s\S]*?<\/div>/g)]
    .map(([, id, title, list]) => ({ id, title: plain(title), links: linksIn(list) }));
}

test("six subject directories preserve all 219 inventory nodes, chapter order, local assets and fallback links", () => {
  const allIds = new Set();
  for (const [path, subject, home, , chapters] of rollout) {
    const html = read(path), actual = rolloutGroups(html);
    assert.deepEqual(actual, chapters.map(([id, title, , nodes]) => ({ id, title,
      links: nodes.map(([id, href, label]) => ({ id, href: `../${href}`, label })) })), path);
    const list = linksIn(directory(html));
    const fallback = [...html.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)].flatMap((m) => linksIn(m[1]));
    assert.deepEqual(fallback, list, path);
    for (const { id } of list) { assert.ok(!allIds.has(id), id); allIds.add(id); }
    assert.ok(html.indexOf('id="ks-list"') < html.indexOf('id="ks-view"'));
    assert.match(html, /data-ks-root data-deps="\.\.\/data\/dependencies\.json" data-ks-default-group="first"/);
    assert.ok(html.includes(`<meta name="zsb-module" content="${subject}">`));
    assert.ok(html.includes('<meta name="zsb-status" content="ready">'));
    assert.ok(html.includes(`<link rel="canonical" href="https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/${path}">`));
    assert.match(html, /<script type="module" src="\.\.\/assets\/js\/features\/knowledge-space\.js"><\/script>/);
    assert.match(html, /href="\.\.\/assets\/css\/knowledge-space\.css"/);
    for (const id of ["ks-controls", "ks-show-3d", "ks-show-list", "ks-status", "ks-view", "ks-view-controls", "ks-stage", "ks-labels", "ks-list"]) {
      assert.equal((html.match(new RegExp(`\\bid="${id}"`, "g")) || []).length, 1, `${path} ${id}`);
    }
    assert.match(html, /id="ks-stage" aria-hidden="true"/);
    assert.match(html, /id="ks-view" hidden/);
    assert.doesNotMatch(html, /<video\b|\.mp4\b|prerequisiteId|CH1_EDGES|math-ch1-knowledge-space\.(?:js|css)/);
    for (const tag of html.matchAll(/<[a-z][^>]*>/gi)) for (const key of ["src", "href", "data-deps"]) {
      const value = attr(tag[0], key);
      if (value === undefined || (key === "href" && attr(tag[0], "rel") === "canonical")) continue;
      assert.doesNotMatch(value, /^(?:[a-z][\w+.-]*:|\/)/i, `${path}: ${value}`);
    }
    assert.ok(html.includes(`href="../${home}"`));
  }
  assert.equal(allIds.size, 219);
  assert.equal(rollout.reduce((n, row) => n + row[4].length, 0), 33);
  const math = read("study/ks-math.html");
  assert.match(math, /data-ks-group="math\.ch1"[\s\S]*?<a href="\.\.\/gs\/ch1-knowledge-space\.html">第一章单独视图<\/a>/);
  const chapterIds = rollout.flatMap((row) => row[4].map(([id]) => id));
  for (const id of ["math.ch2", "math.ch3", "cb.ch2", "cb.ch3"]) assert.ok(!chapterIds.includes(id));
  assert.ok(!rollout.some((row) => ["database", "digital_electronics"].includes(row[1])));
});

// Track actual open elements rather than matching only the first closing tag
// of a hero. Skip comments and raw-text elements, and never push void tags.
function entryInsidePageHero(html, href) {
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  const voidTags = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
  const stack = [], matches = [];
  for (const [, closing, name, attrs] of markup.matchAll(/<(\/?)([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^"'<>])*)>/gi)) {
    const tag = name.toLowerCase();
    if (closing) {
      const index = stack.findLastIndex((entry) => entry.tag === tag);
      if (index !== -1) stack.length = index;
      continue;
    }
    if (tag === "a" && attr(attrs, "href") === href) {
      matches.push(stack.some((entry) => entry.hero));
    }
    if (!voidTags.has(tag) && !/\/\s*$/.test(attrs)) {
      const classes = attr(attrs, "class") ?? attrs.match(/(?:^|\s)class\s*=\s*([^\s"'=<>`]+)/i)?.[1] ?? "";
      stack.push({ tag, hero: decode(classes).split(/\s+/).includes("page-hero") });
    }
  }
  return matches;
}

test("tracked rollout pages, axe coverage, subject entries and network generator agree", () => {
  const sampleLink = '<a href="sample.html">3D</a>';
  assert.deepEqual(entryInsidePageHero(`<div class="page-hero extra"><div><p>标题</p></div><div>${sampleLink}</div></div>`, "sample.html"), [true]);
  assert.deepEqual(entryInsidePageHero(`<div class="page-hero"><div><img src="x.png"></div></div>${sampleLink}`, "sample.html"), [false]);
  const pages = trackedHtml().filter((path) => /^study\/ks-.*\.html$/.test(path));
  assert.deepEqual(pages.sort(), rollout.map(([path]) => path).sort());
  const a11y = read(".github/scripts/a11y.mjs");
  const sitemap = read("sitemap.xml");
  for (const [path, , home] of rollout) {
    assert.equal((a11y.match(new RegExp(`"${path.replace(".", "\\.")}"`, "g")) || []).length, 1);
    assert.ok(!sitemap.includes(`/${path}</loc>`));
    const html = read(home);
    const links = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
      .filter((m) => attr(m[1], "href") === `../${path}`);
    assert.equal(links.length, 1, home); assert.match(plain(links[0][2]), /3D/);
    assert.deepEqual(entryInsidePageHero(html, `../${path}`), [false], `${home}: 3D entry must be outside .page-hero`);
  }
  const entry = '      <a class="sh-btn" href="../study/ks-wl.html">计算机网络 3D 知识空间</a>';
  for (const path of ["wl/index.html", ".github/scripts/wl/build_wl.py"]) {
    assert.equal(read(path).split("\n").filter((line) => line === entry).length, 1, path);
  }
});

test("chapter views and whole-subject views use only the 188 existing dependency edges", () => {
  const data = JSON.parse(read("data/dependencies.json"));
  let internal = 0, cross = 0;
  for (const [, , , crossCount, chapters] of rollout) {
    const nodes = chapters.flatMap(([, , , rows]) => rows.map(([id]) => ({ id })));
    let within = 0;
    for (const [id, , count, rows] of chapters) {
      const edges = filterEdges(data, rows.map(([id]) => ({ id })));
      assert.equal(edges.length, count, id); within += edges.length;
    }
    assert.equal(filterEdges(data, nodes).length, within + crossCount);
    internal += within; cross += crossCount;
  }
  assert.equal(internal, 148); assert.equal(cross, 40); assert.equal(data.edges.length, 188);
});

test("subject pages select the first chapter by default and offer a whole-subject option", () => {
  const previousWindow = globalThis.window;
  try {
    const p = fakePage(); globalThis.window = p.window;
    p.root.dataset.ksDefaultGroup = "first";
    const create = p.root.ownerDocument.createElement;
    let select;
    p.root.ownerDocument.createElement = (tag) => {
      const el = create(tag); el.children = []; el.append = (child) => el.children.push(child);
      if (tag === "select") select = el;
      return el;
    };
    mountKnowledgeSpace(p.root, async () => { throw new Error("list mode must not load Three"); });
    assert.equal(p.get("ks-view").hidden, true);
    assert.equal(select.value, groups[0].id);
    assert.deepEqual(select.children.map((o) => [o.value, o.textContent]), [["", "全科"], ...groups.map((g) => [g.id, g.title])]);
    select.value = ""; select.events.change();
    assert.equal(select.value, "");
  } finally {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow;
  }
});
