/* Recall cards. Each row has a heading, prompt, answer, task category and one or more material IDs. */
window.QikeRecallData = {
  "math": {
    "lead": "先写适用条件，再列式计算，最后验算结果。",
    "examples": "极限、换元、二重积分",
    "tags": ["条件判断","分步计算","图形与列式","纠错与验算"],
    "groups": [["预备与第 1 章 · 函数和极限",[10,11,12]],["第 2 章 · 导数与微分",[13,14,15]],["第 3 章 · 积分与应用",[16,17,18]],["第 4、5 章 · 空间与多元微积分",[19,20,21]]],
    "units": {
      "10": {"outline":"通分 · 约分 · 不等式 · 区间","method":"在数轴上先标禁点，再圈出满足所有条件的部分。","drills":[null,"m10b","m10","m10","m10",null],"points":[
        ["根式与分母","√(x−2) 和 1/√(x−2) 对自变量 x 的取值要求有什么不同？","前者要求 x≥2，后者还要排除分母为零，所以 x>2。把端点 2 代回两式检查。",0,"math.domain","act:domain"],
        ["约分后的限制","(x²−9)/(x−3) 化成 x+3 后，原式能取到 6 吗？","不能。先记 x≠3，再约去 x−3。x+3=6 只在 x=3 成立，这个点原式无定义。",3,"book"],
        ["分式不等式","解 (x−1)/(x+2)≤0，两个分界点怎么取舍？","−2 使分母为零，1 使分子为零。分三段试号，只有中间为负。解集是 (−2,1]。",1,"book"],
        ["区间与同时成立","宽 18、高 12 的相片四周各裁去 x，要求 x>0 且长宽都为正。写出范围。","两侧各裁一次，要同时满足 18−2x>0、12−2x>0 和 x>0。交集为 0<x<6。",0,"lab"],
        ["绝对值与边界","解 |2x−1|<3。若改为 ≤，端点有什么变化？","先写 −3<2x−1<3，三边同加 1 再除以 2，得 −1<x<2。改为 ≤ 时两个端点都可取。",1,"book"],
        ["分式通分","化简 1/(x−1)−1/(x+1)，并写出限制。","原分母要求 x≠1 且 x≠−1。通分后分子为 (x+1)−(x−1)=2，结果为 2/(x²−1)。注意括号前的负号。",1,"book"]
      ]},
      "11": {"outline":"定义域 · 复合函数 · 奇偶性 · 图像","method":"先把自变量的限制写全，再检查图像和端点。","drills":["m11","m11b","m11b",null,null,null],"points":[
        ["复合定义域","求 f(x)=ln(4−x²)/√(x+1) 的定义域。","真数要大于 0，故 −2<x<2。分母要求 x+1>0。取交集得 (−1,2)。",0,"math.domain","act:domain"],
        ["复合顺序","f(t)=1/t，g(x)=x−2。写出 f(g(x)) 和 g(f(x)) 的限制。","f(g(x))=1/(x−2)，要求 x≠2。g(f(x))=1/x−2，要求 x≠0。写明先算谁。",1,"math.domain"],
        ["奇偶性的前提","f(x)=x² 的定义域只有 [0,2]，还能判为偶函数吗？","不能。定义域须关于原点对称。取 x=1 时 −1 不在定义域，不能只凭平方判断。",3,"math.function_properties"],
        ["平移与伸缩","点 (2,3) 在 y=f(x) 上。对应到 y=f(2x−4)+1 后在哪里？","令 2x−4=2 得 x=3，再将原纵坐标加 1，得 (3,4)。横坐标要解内层方程。",2,"act:transform"],
        ["反函数与值域","y=(x−1)²，x≥1。写反函数并说明为什么只取一个根。","在 x≥1 上函数严格递增，且 x−1≥0。解出 x=1+√y，交换字母得 f⁻¹(x)=1+√x，定义域 [0,+∞)。",0,"math.function_properties"],
        ["周期与有界性","求 y=2sin(3x)−1 的最小正周期和值域。如何由图像验算？","令自变量 3x 增加 2π，得周期 2π/3。由 −1≤sin(3x)≤1，得值域 [−3,1]。图像中心线为 y=−1，振幅为 2。",0,"math.function_properties"]
      ]},
      "12": {"outline":"极限选法 · 等价替换 · 连续与间断","method":"先代入看类型，分段函数先分左右，最后再看点值。","drills":[null,"m12",null,"wlimits","wlimits",null,"m12b","plimit",null,null,null],"points":[
        ["数列极限","aₙ=(−1)ⁿ/n 的符号一直变化，数列有没有极限？","有。−1/n≤aₙ≤1/n，两端都趋于 0。符号交替不妨碍绝对值趋于 0。",0,"math.sequence_limit","act:sequence"],
        ["函数极限与约分","x→5 时，(x²−25)/(x−5) 的极限是多少？能直接代入 x=5 吗？","不能直接代入。x≠5 时先约为 x+5，极限是 10。原函数在 5 处没有定义。",1,"math.function_limit","exam:limit"],
        ["无穷小与无穷大","x→0⁺ 时，x 与 1/x 各有什么趋势？改为从左边趋近呢？","两侧 x 都趋于 0。右侧 1/x 趋于 +∞，左侧趋于 −∞，不能把两侧都写成 +∞。",0,"math.infinitesimal","act:infinite"],
        ["两个重要极限","x→0 时，sin(3x)/x 和 (1+2x)^(1/x) 各趋于什么？","角度用弧度。前式乘除 3，得 3。后式写成 [(1+2x)^(1/(2x))]²，得 e²。",1,"math.important_limits","act:squeeze","act:e-limit"],
        ["等价无穷小","x→0 时，能把 (tan x−sin x)/x³ 分子两项都换成 x 吗？","直接相减会丢掉高阶项。分子改写成 sin x·(1−cos x)/cos x，用 sin x∼x、1−cos x∼x²/2，得 1/2。",3,"math.equivalent","act:seven"],
        ["渐近线","求 y=(x²+1)/(x−1) 的竖直渐近线和斜渐近线。","长除得 y=x+1+2/(x−1)。靠近 1 时函数无界，竖直线为 x=1。无穷远处余项趋零，斜线为 y=x+1。",2,"math.asymptote"],
        ["连续的三个条件","x≠0 时 f(x)=sin x/x，f(0)=a。怎样取 a 才连续？","在 0 有定义，左右极限都等于 1，还要极限等于点值。因此 a=1。",0,"math.continuity","exam:limit"],
        ["间断点分类","左右极限分别为 2 和 3，能靠修改点值补成连续吗？若同为 2 而点值是 3 呢？","第一种为跳跃间断，改一点也无用。第二种为可去间断，把点值改为 2 即可。",3,"math.discontinuity","act:two-gaps"],
        ["零点与最值","连续函数在 [1,3] 上满足 f(1)<0、f(3)>0，能否断定只有一个零点？","零点定理只保证 (1,3) 内至少一个零点。若另知严格递增，就能断定唯一。闭区间连续还保证能取到最大和最小值。",0,"math.continuous_properties"],
        ["无穷小的阶","x→0 时，1−cos(2x) 与 x² 是同阶还是等价？","由 1−cos(2x)=2sin²x，二者之比趋于 2。同阶但不等价，因为等价要求比值趋于 1。",1,"math.equivalent"],
        ["水平渐近线","y=x/√(x²+1) 在正、负无穷远处的水平渐近线相同吗？","不同。分母提出 |x|，得 (x/|x|)/√(1+1/x²)。右端趋于 1，左端趋于 −1，两条水平线分别为 y=1 和 y=−1。",2,"math.asymptote"]
      ]},
      "13": {"outline":"差商 · 可导性 · 求导公式 · 切线","method":"先说清自变量增量，写切线时同时核对过点和斜率。","drills":["m13","m13",null,"m13b","ptangent","m13b",null],"points":[
        ["导数定义","用定义求 f(x)=x² 在 x=3 处的导数。","差商 [(3+h)²−9]/h=6+h，其中 h≠0。令 h→0，得 f′(3)=6。",1,"exam:tangent","act:secant"],
        ["增量的倍数","已知 f′(1)=4。h→0 时 [f(1+3h)−f(1)]/h 的极限是多少？","实际增量是 3h。先把分母凑成 3h，再在外面乘 3，结果是 12。",3,"exam:tangent"],
        ["连续与可导","y=|x| 在原点连续吗？能求出唯一的导数吗？","连续。左导数为 −1，右导数为 1，所以不可导。可导必连续，连续未必可导。",0,"math.continuity","act:secant"],
        ["乘积与商","求 y=x²eˣ 的导数。再写出 (u/v)′。","先对一项求导并保留另一项，得 (2x+x²)eˣ。商的导数为 (u′v−uv′)/v²，要求 v≠0。",1,"act:power","book"],
        ["切线方程","曲线 y=x³ 在 x=−1 处的切线方程是什么？","切点 (−1,−1)，斜率 3x² 在此为 3。点斜式 y+1=3(x+1)，即 y=3x+2。",2,"exam:tangent"],
        ["链式与高阶导数","求 y=(2x+1)⁴ 的一阶、二阶导数。","每次对外层求导后都乘内层导数 2。y′=8(2x+1)³，y″=48(2x+1)²。在 x=0 处核对二阶导数为 48。",1,"act:power-studio","act:chain"],
        ["常用公式的条件","写出 ln x、sin x、cos x 的一阶导数。ln|x| 在负半轴呢？","依次为 1/x（x>0）、cos x、−sin x。x<0 时 ln|x|=ln(−x)，求导得 1/x。不能包含 x=0。",0,"book"]
      ]},
      "14": {"outline":"链式法则 · 隐函数 · 对数求导 · 微分","method":"从外到内逐层标注谁随 x 变化，近似值要写约等号。","drills":["m14","m14b",null,"m14b",null,"m14b"],"points":[
        ["复合求导","求 y=(1+2x²)⁵ 的导数，最容易漏掉哪个因子？","外层得 5(1+2x²)⁴，内层导数是 4x。相乘得 20x(1+2x²)⁴。",1,"act:power-studio"],
        ["隐函数求导","x²+xy+y²=7，求曲线在 (2,1) 处的斜率。","逐项求导得 2x+y+xy′+2yy′=0。整理得 y′=−(2x+y)/(x+2y)，代入得 −5/4。",1,"act:implicit"],
        ["幂指函数","x>0 时，怎样求 y=xˣ 的导数？","取对数得 ln y=x ln x。两边求导，y′/y=ln x+1，故 y′=xˣ(ln x+1)。",1,"act:variable-power"],
        ["微分与增量","y=x²，从 2 变到 2.1，dy 与 Δy 是否相等？","dy=2×2×0.1=0.4。Δy=2.1²−2²=0.41，差的 0.01 是二次项。",3,"book"],
        ["法线与切线","光滑曲线在 (1,2) 处切线水平，法线怎样写？","切线为 y=2，法线垂直于它，方程 x=1。水平切线时不能直接计算 −1/0。",2,"exam:tangent"],
        ["参数方程的斜率","x=t²+1，y=t³−t。在 t=1 处求切线，并说明用到什么前提。","此处 dx/dt=2≠0。dy/dx=(3t²−1)/(2t)=1，切点 (2,0)，切线为 y=x−2。若 dx/dt=0，要另查极限。",2,"exam:tangent"]
      ]},
      "15": {"outline":"洛必达 · 单调与极值 · 最值 · 凹凸","method":"先列候选点，画符号表，再回答题目问的是局部还是全局。","drills":[null,"m15b","m15b","m15","wcurve","wcurve"],"points":[
        ["洛必达法则","x→0 时，(eˣ−1)/x 与 (1+x)/x 哪个能直接按 0/0 型处理？","前者满足 0/0 型，邻域内分母导数不为零，求导后得 eˣ→1。后者分子趋于 1，必须分左右看。",0,"act:hopital"],
        ["单调与极值","f(x)=x³−3x 在哪些区间递增？极值在哪儿？","f′=3(x−1)(x+1)。在 (−∞,−1) 和 (1,+∞) 递增，中间递减。x=−1 极大值 2，x=1 极小值 −2。",2,"act:turning"],
        ["拐点与二阶导数","f(x)=x⁴ 在 x=0 处二阶导数为零，是拐点吗？","不是。f″=12x² 在左右两侧同号，凹凸性没有改变。二阶导数为零只能给出候选点。",3,"act:turning"],
        ["闭区间最值","求 f(x)=|x−1| 在 [−1,2] 上的最大、最小值。","检查端点和内部不可导点 1。函数值依次为 2、1、0，最大值 2 在 −1 处，最小值 0 在 1 处。",1,"act:turning","mix"],
        ["实际最优问题","周长为 20 的矩形怎样取边长使面积最大？","设一边 x，另一边 10−x，0<x<10。面积 25−(x−5)² 在 x=5 时最大，为 25 平方单位。",2,"book"],
        ["从导数回推函数值","已知 f(0)=3，f′(x)=2x−2。f 在 [0,3] 上最大值是否必在导数为零处？","积分得 f(x)=x²−2x+3。候选点 0、1、3 的函数值为 3、2、6，最大值 6 在右端点。导数为零处反而取到最小值。",3,"exam:calculus"]
      ]},
      "16": {"outline":"原函数 · 换元 · 分部积分 · 初值","method":"先识别结构，写完求导验算。只有题目给出初值时才确定常数。","drills":["m16b",null,"m16","m16","wpart",null],"points":[
        ["积分常数","已知 F′(x)=3x²，F(1)=5。原函数和满足初值的函数分别是什么？","在实数范围，原函数为 x³+C。由 1+C=5 得 C=4，所以 F(x)=x³+4。",0,"act:constant"],
        ["幂函数积分的例外","为什么 ∫(1/x) dx 不能套用幂次加一的公式？","指数为 −1 时分母 n+1 为零。在不跨过 0 的区间上原函数为 ln|x|+C。",3,"act:constant"],
        ["第一类换元","计算 ∫2x cos(x²+1) dx。","令 u=x²+1，du=2x dx。积分变为 ∫cos u du，回代得 sin(x²+1)+C。",1,"act:substitution-one"],
        ["第二类换元","−2<x<2，计算 ∫dx/√(4−x²)。","令 x=2sin t，取 −π/2<t<π/2。根式为 2cos t，与 dx 中的因子约去，得 arcsin(x/2)+C。",1,"act:substitution-two"],
        ["分部积分","计算 ∫(2x+3)eˣ dx，再求导核对。","取 u=2x+3、dv=eˣ dx。原式为 (2x+3)eˣ−2∫eˣ dx=(2x+1)eˣ+C。求导得 (2x+3)eˣ。",1,"mix"],
        ["基本公式与符号","有人写 ∫sin x dx=cos x+C。怎样不用背答案发现错误？","对右边求导得到 −sin x，与被积函数相反。应写 −cos x+C。同理，对结果求导能检查换元时遗漏的常数倍。",3,"exam:calculus"]
      ]},
      "17": {"outline":"上下限 · 换元 · 对称性 · 变限积分","method":"先检查区间和方向。换元时同步换上下限，求导时看两端是否移动。","drills":["pwave",null,"m17",null,null],"points":[
        ["定积分与面积","从 −1 到 1 的 ∫x dx 与同一区间内直线 y=x 和 x 轴围成的面积各是多少？","奇函数在对称区间上积分为 0。面积要分别取正，2∫₀¹ x dx=1。",0,"exam:wave","act:riemann"],
        ["牛顿莱布尼茨公式","计算从 2 到 0 的 ∫(3x²+1) dx。","原函数取 x³+x。用上限值减下限值，结果 0−(8+2)=−10，不另加积分常数。",1,"exam:calculus"],
        ["定积分换元","计算从 0 到 1 的 ∫2x/(1+x²) dx。","令 u=1+x²，积分上下限由 0、1 变为 1、2。计算 ∫₁² du/u=ln 2。",1,"exam:calculus"],
        ["分部积分的边界项","计算 ∫₀¹ x eˣ dx。","先写 [x eˣ]₀¹−∫₀¹ eˣ dx=e−(e−1)=1。边界项也要代入上下限。",1,"act:definite-parts"],
        ["变限积分求导","f 连续，F(x) 为从 x 到 x² 的 f(t) 的积分。F′(x) 是什么？","上限贡献 2x f(x²)，下限贡献 −f(x)，所以 F′(x)=2x f(x²)−f(x)。",3,"exam:calculus","mix"]
      ]},
      "18": {"outline":"交点 · 面积 · 圆盘与圆环 · 旋转轴","method":"先画一条垂直转轴的截线，标明半径是到轴的距离。","drills":["m18b","m18b","wsolid","m18","wsolid","wsolid"],"points":[
        ["交点与上下曲线","y=x 和 y=x² 围成区域的横向范围与上下边界是什么？","联立得 x=0、1。在 0<x<1 上 x>x²，所以上边是直线，下边是抛物线。",2,"exam:wave"],
        ["平面面积","计算 y=x 与 y=x² 围成的面积。","从 0 到 1 积分，上减下。∫₀¹(x−x²) dx=1/2−1/3=1/6。",1,"exam:wave"],
        ["圆盘法","0≤x≤2，y=√x 下方到 x 轴的区域绕 x 轴旋转，体积是多少？","截面为半径 √x 的圆盘。V=π∫₀²x dx=2π。半径要平方，结果用立方单位。",2,"lab"],
        ["圆环与内孔","y=x 和 y=x² 所围区域绕 x 轴旋转，能把两半径之差直接平方吗？","不能。截面积是 π(x²−x⁴)，外圆面积减内圆面积。体积 π(1/3−1/5)=2π/15。",3,"lab","mix"],
        ["更换转轴","区域 0≤x≤1、0≤y≤x 绕直线 y=2 旋转。写出两条半径及体积式。","外半径 2，内半径 2−x。V=π∫₀¹[4−(2−x)²] dx=5π/3。",2,"book"],
        ["绕纵轴切片","y=x 与 y=x² 围成的区域绕 y 轴旋转，按 y 积分时内、外半径和体积是多少？","0≤y≤1 时，左边界 x=y，右边界 x=√y。内半径 y，外半径 √y。V=π∫₀¹(y−y²) dy=π/6。",2,"exam:wave"]
      ]},
      "19": {"outline":"坐标差 · 点积与叉积 · 直线 · 平面","method":"点给位置，方向向量或法向量给方向。写好方程后代回已知点。","drills":[null,"m19",null,"m19b","wvec","wvec","m19",null],"points":[
        ["向量与模","A(1,−2,3)、B(3,1,−3)，求向量 AB 及其长度。","终点减起点，得 (2,3,−6)。长度为 √(4+9+36)=7。反向只改变向量的符号。",1,"math.p36"],
        ["平行与垂直","向量 (1,2,−1) 与 (2,−1,0) 有什么位置关系？","两向量都非零，点积 2−2+0=0，所以互相垂直。判断平行可看是否成比例。",0,"math.p36"],
        ["叉积与面积","a=(1,0,0)，b=(0,2,0)。求 a×b 和以两向量为边的三角形面积。","a×b=(0,0,2)，交换顺序方向反转。三角形面积是叉积模的一半，得 1。",1,"math.p36"],
        ["直线的方向向量","过 (1,2,3)，方向为 (2,0,−1) 的直线怎样写？","写成 x=1+2t，y=2，z=3−t。第二分量为零，表示 y 固定，不能把 0 写成分母。",2,"math.p38"],
        ["平面的法向量","过 (1,0,2)，法向量为 (2,−1,3) 的平面方程是什么？","点法式 2(x−1)−y+3(z−2)=0，整理为 2x−y+3z−8=0。代入已知点 (1,0,2) 核对。",2,"math.p37"],
        ["线面关系","直线方向向量与平面法向量点积为 0，可以直接说直线与平面平行吗？","还要取直线上一点代入平面。若在面内，整条直线都在面内。若不在，直线才与平面平行。",3,"math.p38","math.p37"],
        ["向量夹角","a=(1,1,0)，b=(1,0,1)。求两向量夹角的余弦和角度。","点积为 1，两向量的模均为 √2。夹角余弦为 1/2，夹角在 [0,π] 内，因此为 π/3，即 60°。",1,"math.p36"],
        ["用截线认曲面","曲面 z=x²+y² 分别与 z=4、y=0 相交，得到什么曲线？","前者在高度 4 处得到 x²+y²=4，是半径为 2 的圆。后者在 xOz 平面得到 z=x²，是开口沿 z 轴正向的抛物线。",2,"act:surface"]
      ]},
      "20": {"outline":"偏导 · 全微分 · 链式法则 · 极值","method":"先圈偏导针对的变量，列驻点后区分局部极值和区域最值。","drills":[null,"ppartial","ppartial","m20","ppartial","m20b","m20b","m20b"],"points":[
        ["二元定义域","求 z=√(4−x²−y²)/ln(x+2) 的定义域。","联立 x²+y²≤4、x>−2、x≠−1。最后一个条件来自分母 ln(x+2)≠0。",0,"math.p39"],
        ["一阶偏导","z=x²y+sin y，求两个一阶偏导。","对 x 求偏导时固定 y，得 2xy。对 y 求偏导时固定 x，得 x²+cos y。",1,"math.p40","exam:partial"],
        ["混合偏导","z=x²y³，先对 x 再对 y 求偏导，结果是什么？","先得 2xy³，再得 6xy²。这是多项式，二阶混合偏导连续，交换顺序结果相同。",1,"math.p41"],
        ["全微分","z=x²y 在 (1,2) 处的全微分怎样写？","两个偏导在该点分别为 4、1。dz=4dx+dy，不能把另一个方向的贡献省去。",1,"math.p42"],
        ["多元复合求偏导","z=u²+v，u=x+y，v=xy。求 z 对 x 的偏导。","两条路径分别贡献 2u×1 和 1×y。相加并代回得 2(x+y)+y=2x+3y。",1,"math.p45"],
        ["驻点与极值","在 (0,0) 处，z=x²−y² 的两个一阶偏导都为零，为什么没有极值？","沿 x 轴有正值，沿 y 轴有负值。也可用二阶判别式 2×(−2)−0²<0 判断为鞍点。",3,"math.p43","mix"],
        ["闭区域最值","在 x²+y²≤4 上求 z=x²+y² 的最小值与最大值。","内部驻点 (0,0) 给出最小值 0。边界上恒为 4，最大值 4 在整条圆周取得。",2,"math.p44"],
        ["极值点与极值","求 z=x²+2y²−2x+4y 的极小值点与极小值。","由 2x−2=0 和 4y+4=0 得 (1,−1)。配方为 (x−1)²+2(y+1)²−3，故最小值为 −3。点与函数值要分别写。",1,"math.p43","act:surface"]
      ]},
      "21": {"outline":"积分区域 · 累次积分 · 换序与分段","method":"用不等式记区域，换序前后核对角点。用面积做一次独立验算。","drills":["m21","m21","m21","m21b","wmulti",null],"points":[
        ["对称性与性质","D 为单位圆盘，∬D x dA 与 ∬D 1 dA 分别等于什么？","关于 y 轴对称时 x 的正负贡献抵消，前者为 0。后者为圆盘面积 π。",0,"math.p46"],
        ["写出积分限","三角形顶点为 (0,0)、(2,0)、(2,2)。先对 y 积分，内外限怎样写？","固定 x，竖线从 y=0 到 y=x。外层 0≤x≤2，内层 0≤y≤x，次序 dy dx。",2,"math.p47"],
        ["计算累次积分","D 满足 0≤y≤x≤1，计算 ∬D (x+y) dA。","先对 y 积分得 x²+x²/2=3x²/2，再从 0 到 1 对 x 积分得 1/2。",1,"math.p47"],
        ["交换积分次序","将 0≤x≤1、x²≤y≤1 改写成先对 x 积分的范围。","y 从 0 到 1。固定 y 后 x≥0 且 x≤√y，所以内层为 0≤x≤√y，次序 dx dy。",2,"math.p48"],
        ["换序要不要分段","区域满足 0≤x≤1、x≤y≤2x。改为先对 x 积分，在哪里分段？","由 y/2≤x≤y 及 x≤1，右端为 min(y,1)。0≤y≤1 时取 [y/2,y]，1≤y≤2 时取 [y/2,1]。",3,"math.p48","mix"],
        ["体积与投影","在单位圆盘上，曲面 z=1−x²−y² 与平面 z=0 之间的体积怎样列成二重积分？","底面 D 为 x²+y²≤1。上减下的高度始终非负，故 V=∬D (1−x²−y²) dA。用底面积和最大高度检查，应有 0<V<π。",2,"math.p46","act:surface"]
      ]}
    }
  },
  "english": {
    "lead": "把答案放回原句，圈出语法依据和原文限制。",
    "examples": "主谓一致、定语从句、通知",
    "tags": ["词义与搭配","结构与改错","阅读与简答","翻译与写作"],
    "groups": [["单元 1–3 · 词句基础",[23,24,25]],["单元 4–6 · 谓语与复杂句",[26,27,28]],["单元 7–8 · 阅读与翻译",[29,30]],["单元 9 · 应用文",[31]]],
    "units": {
      "23": {"outline":"词性 · 词义 · 固定搭配 · 词形","method":"先用句子结构确定词性，再用上下文确认词义，完整读回原句。","drills":["m23e","m23c","m23f","m23b","m23d","m23h","m23c",null],"points":[
        ["按位置选词","She explained the rule ___ (clear). 用括号里的词填空，并说出修饰对象。","填 clearly。修饰动词 explained，用副词。对比 The rule is clear. 这里是形容词作表语。",0,"act:vocabulary"],
        ["名词与动词","We need your ___ (decide) today. 怎样从前后词判断词形？","填 decision。your 限定名词短语，need 的宾语是 your decision。动词形式可用于 Please decide today.",0,"act:vocabulary"],
        ["介词后的动词","I look forward to ___ (meet) you. 为什么不能直接用 meet？","填 meeting。look forward to 中的 to 是介词。对比 I hope to meet you. 后者用不定式。",0,"act:vocabulary"],
        ["词义看场景","The bank closes at five. / They sat on the river bank. 两处 bank 各指什么？","前句的营业时间提示“银行”，后句的 river 和 sat on 提示“河岸”。先确定搭配再翻译。",0,"act:vocabulary"],
        ["短语动词与代词","把 Turn off the light. 中的 the light 换成 it，重写句子。","Turn it off. 可分短语动词接代词宾语时，代词置于动词和小品词之间。",0,"act:vocabulary"],
        ["易混搭配","Please ___ me your pen. May I ___ your pen? 用 lend 或 borrow 补全。","依次用 lend、borrow。lend sth to sb 表示借出，borrow sth from sb 表示借入。看物品移动的方向。",0,"act:vocabulary"],
        ["形近词与搭配","Please ___ my advice. / Everyone came ___ Tom. 用 accept、except 补全，并指出各空词性。","依次为 accept、except。第一空要动词，意为接受。第二空要介词，表示除了 Tom 以外。",0,"act:vocabulary"],
        ["主语与费用","The book ___ me ten yuan. / I ___ ten yuan on the book. 用 cost、spend 的过去式填空。","cost 和 spent。物作主语可用 cost sb money，人作主语可用 spend money on sth。cost 在此处的过去式仍写 cost。",0,"act:vocabulary"]
      ]},
      "24": {"outline":"五种句型 · 主干 · 谓语与补语","method":"遮住时间地点等修饰语，先检查主语和谓语，再把必要成分补全。","drills":["m24","m24b","m24b","m24","m24b"],"points":[
        ["主谓与主谓宾","The train arrived at noon. / The driver opened the door. 两句的主干是什么？","The train arrived 是主谓，at noon 是时间状语。The driver opened the door 是主谓宾，the door 是动作对象。",1,"act:patterns"],
        ["主系表","The soup smells ___ (good / well). 要表达“汤闻起来很香”应怎样选？","选 good。smells 在此为系动词，形容词 good 说明主语 the soup 的性质。",1,"act:patterns"],
        ["双宾语与宾补","She gave Tom a key. / They elected Tom captain. 句末两个成分有何区别？","前句 Tom 接受 a key，属于双宾语。后句 captain 说明 Tom 的身份，属于宾语补足语。",1,"act:patterns"],
        ["长主语找谓语","The students in the front row need more time. 主语中心词和谓语各是什么？","中心词 students，谓语动词 need。in the front row 修饰学生，不能拿 row 当主语中心词。",1,"act:patterns"],
        ["独立成句","把“志愿者们使教室保持整洁”写成一句一般过去时的英文，标出宾补。","The volunteers kept the classroom tidy. 宾语是 the classroom，形容词 tidy 作宾补。也可用其他准确表达。",3,"act:patterns","lab"]
      ]},
      "25": {"outline":"指代还原 · 转折 · 因果 · 时间顺序","method":"将候选名词放回代词位置，逐一核对数量、含义和上下句逻辑。","drills":["m25","m25","m25b","m25b","m25b","m25"],"points":[
        ["代词回指","The box holds six maps. They are free to use. They 指什么？","指 six maps。box 是单数。用 The six maps are free to use. 代回去，数量和意思都吻合。",2,"act:patterns"],
        ["替代词 one","My old phone broke, so I bought a new one. one 代表原来那部手机吗？","one 代替同类可数名词 phone，指新买的一部。若指原来那一部，可说 I repaired it.",2,"book"],
        ["转折与递进","The route is longer. ___, it is safer. 在 However 和 Moreover 中选一个。","选 However。前句说代价，后句转向优点。Moreover 用于补充同方向的信息。",0,"book"],
        ["因果与连接","改正 Because it rained, so we stayed indoors. 并指出原因。","Because it rained, we stayed indoors. 也可写 It rained, so we stayed indoors. 此处保留一个连接手段即可。",1,"act:clauses"],
        ["根据时间词排序","Before Mia called Leo, she had sent the file. Which came first? 用简短英文回答。","Sending the file. before 和 had sent 都说明发送文件早于打电话，叙述先后不一定是事件先后。",2,"act:clauses"],
        ["指代整件事","Ben missed the last bus. This made him late. This 和 him 分别指什么？","This 指“Ben 错过末班车”这件事，him 指 Ben。把 This 还原为 Missing the last bus，因果关系仍成立。",2,"act:clauses"]
      ]},
      "26": {"outline":"时态线索 · 主被动 · 主谓一致","method":"依次圈主语中心词、时间标志和动作方向，最后检查助动词。","drills":["m26","m26","m26b","m26",null,"m26b","m26"],"points":[
        ["介词短语干扰","The number of readers ___ (is / are) rising. 换成 A number of readers ___ waiting. 呢？","依次为 is、are。the number of 强调数量，中心词是 number。a number of 表示许多，谓语与 readers 一致。",1,"english.agreement.basics"],
        ["就近一致","Either the coach or the players ___ (be) responsible. 用一般现在时。","填 are。either ... or ... 连接两个主语，按靠近谓语的 players 确定复数形式。",1,"english.agreement.basics"],
        ["完成时和过去时","He ___ (finish) it yesterday. / He ___ (live) here since 2020 and still lives here. 怎样填？","第一空 finished，yesterday 指已结束的过去时间。第二空可用 has lived 或 has been living，居住持续到现在。",1,"book"],
        ["被动语态","The reports ___ (check) by Li yesterday. 写出完整谓语和判断依据。","were checked。reports 为复数，承受检查动作。yesterday 表过去，故用 were 加过去分词。",1,"english.agreement.basics","act:patterns"],
        ["时间状语从句","I will call you as soon as he ___ (arrive). 从句为何不用 will arrive？","填 arrives。表示将来的一般时间状语从句常用一般现在时，第三人称单数要加 s。",1,"act:clauses"],
        ["过去的过去","By the time we got there, the film ___ already ___ (begin). 写出两空。","had 和 begun。到达是过去的参照点，电影开始更早，故用过去完成时。",1,"book"],
        ["插入成分与一致","The teacher, together with two students, ___ (be) in the room now. 若换成 The teacher and two students 呢？","前句用 is，去掉补充成分后主语为 The teacher。后句用 are，and 连接三个不同的人作并列主语。",1,"english.agreement.basics"]
      ]},
      "27": {"outline":"从句成分 · 关系词 · 非谓语 · 省略","method":"先给谓语画线，再给从句划边界。选关系词看缺口，选非谓语看动作方向。","drills":["prelative",null,null,null,"m27b",null,"m27b","m27","m27"],"points":[
        ["定语从句的缺口","This is the town ___ I grew up. / This is the town ___ I visited. 分别填什么？","前句填 where 或 in which，从句缺地点状语。后句填 which、that 或省略，visited 缺宾语。",1,"english.attributive.basics","exam:relative"],
        ["名词性从句","___ he said surprised us. / ___ he left surprised us. 在 What 与 That 中选择。","前句用 What，在从句中作 said 的宾语。后句用 That，he left 主谓完整，整段作主语。",1,"english.noun.basics","exam:clause"],
        ["间接问句语序","改正 Could you tell me where is the library? 哪一处保留疑问语序？","Could you tell me where the library is? 主句用疑问语序，从句用陈述语序。",1,"english.noun.basics"],
        ["状语从句","改正 Although the task was hard, but we finished it. 两部分是什么关系？","Although the task was hard, we finished it. 属于让步关系。也可删 Although，保留 but 连接两个分句。",1,"english.adverbial.basics"],
        ["主动与被动分词","The girl ___ (stand) there holds a book ___ (write) by Lu Xun. 两空分别怎样填？","standing 和 written。girl 主动站立，book 是被写的对象。全句的谓语是 holds。",1,"english.nonfinite.basics","english.nonfinite.advanced"],
        ["动名词与不定式","He stopped smoking. / He stopped to smoke. 两句的动作顺序有什么不同？","前句表示停止吸烟。后句表示停下正在做的事去吸烟，不定式说明目的。",0,"english.nonfinite.object"],
        ["分词的逻辑主语","Walking to school, the rain started. 哪里不合逻辑？改写一句。","原句让 the rain 成为 walking 的逻辑主语。可改为 While I was walking to school, it started to rain.",1,"english.nonfinite.advanced"],
        ["多层从句还原","I know that the student who called you will come if she is free. 谁打过电话？谁可能来？","两者都是 the student。主干是 I know ...，that 引导宾语从句，who 修饰 student，if 引出到来的条件。",2,"english.yy5.guide","act:clauses"],
        ["非限制性从句","My bike, ___ I bought last year, needs repair. 可填 that 或省略吗？","应填 which，指物，在从句中作 bought 的宾语。逗号隔开的非限制性定语从句中，此处不用 that，也不省略关系代词。",1,"english.attributive.basics","exam:clause"]
      ]},
      "28": {"outline":"倒装 · 强调 · 虚拟语气 · 长句还原","method":"还原成普通语序，先看事实和时间，再把强调或假设放回去。","drills":["m28","m28",null,"m28b",null,"m28b"],"points":[
        ["否定词前置","把 I have never seen such a view. 改成 Never 开头。","Never have I seen such a view. 否定副词前置，把助动词 have 提到主语 I 前，保留过去分词 seen。",1,"english.special.basics"],
        ["只有与倒装","Only then I understood the rule. 怎样改？若开头是 Only Tom，应照样倒装吗？","Only then did I understand the rule. 过去时由 did 承担。Only Tom 作主语时保持正常语序。",1,"english.special.basics"],
        ["强调句","It was on Monday that we met. 强调的是什么？怎样验证？","强调时间 on Monday。去掉 It was 和 that，调整回 We met on Monday. 主干仍完整。",1,"english.special.basics"],
        ["与现在事实相反","If I ___ (be) you, I ___ (ask) for help. 按书面虚拟语气填空。","were 和 would ask。此句假设当前情形，不是叙述过去发生的事。",1,"english.special.basics"],
        ["长句分层","The guide, who had visited twice, said that the gate was closed. 谁说了什么？twice 修饰谁？","向导说门关着。who had visited twice 补充说明向导来过两次，twice 不表示门关过两次。",2,"act:nested"],
        ["与过去事实相反","If we ___ (leave) earlier yesterday, we ___ (catch) the train. 已知没有赶上，按过去反事实填空。","填 had left 和 would have caught。条件从句用过去完成时，主句用 would have 加过去分词，不能混成与现在相反的结构。",1,"english.special.basics"]
      ]},
      "29": {"outline":"上下文选词 · 证据范围 · 主旨 · 限词简答","method":"标出证据句。先查主语、范围和条件，再按题目要求控制答案长度。","drills":["m29b","m29","preading","r4_1","r1_1","preading"],"points":[
        ["上下文猜词","The task was tedious. We repeated the same step for hours. tedious 更接近 boring 还是 dangerous？","选 boring。repeated the same step 和 for hours 说明单调重复，原文没有危险的证据。",0,"exam:reading"],
        ["范围与例外","Most visitors entered free, but the evening show cost $5. 能推出所有活动都免费吗？","不能。Most visitors 限定人数，but 后的 evening show 明确是收费项目，入场和看演出也要分开。",2,"exam:reading"],
        ["时间与推断","The shop opens at 9 on weekdays. On Saturday it opens an hour later. 周六几点开门？能推出周日吗？","周六 10 点开门。an hour later 以工作日 9 点为参照。没有周日的信息，不能据此推出。",2,"act:reading"],
        ["三词以内简答","Return all keys to the front desk by Friday. Where should keys be returned? 最多三个英文单词。","the front desk。问的是地点，保留核心名词和限定语，刚好三个词。by Friday 回答的是时间。",2,"exam:reading"],
        ["主旨与细节","The library added ramps. It also installed lifts. These changes made visits easier for wheelchair users. 用中文概括主旨。","图书馆改造设施，方便轮椅使用者到访。坡道和电梯是例子，只写新增电梯会遗漏共同目的。",2,"exam:reading","lab"],
        ["两项条件取交集","Room A opens at 8 and admits members only. Room B opens at 10 and is open to all. A visitor without a card is not a member. Where can this visitor go at 9? 只考虑这两间房。","Neither room. A 已开放，但只接待会员。B 允许所有人进入，但 9 点尚未开放。不能只匹配时间或身份中的一项。",2,"exam:reading"]
      ]},
      "30": {"outline":"否定范围 · 数量 · 截止时间 · 自然表达","method":"先译主干，再补限定。逐项回查否定、时间、数字和动作的承受者。","drills":["m30","wtrans","pnotice","wtrans","m30b","wtrans"],"points":[
        ["部分否定","翻译 Not all members attended the meeting. 能译成“所有成员都没来”吗？","并非所有成员都参加了会议。not all 否定全体都来，不能改成无人参加。",3,"act:clauses"],
        ["百分数的变化","Sales rose by 20% to 120 units. 翻译并反推原销量。","销量增长了 20%，达到 120 件。by 表增幅，to 表终值。原销量为 120÷1.2=100 件。",3,"book"],
        ["截止与持续","翻译 Submit the form by Friday. / Keep it until Friday. 注意两个时间词。","最迟周五提交表格。把它保留到周五。by 指最迟完成时间，until 指状态持续到何时。",3,"act:clauses"],
        ["被动与修饰范围","翻译 The books ordered last week were delivered this morning. 哪个动作发生在上周？","上周订购的书今天上午送到了。ordered last week 修饰 books，上周是订购时间，今早是送达时间。",3,"act:patterns"],
        ["条件与例外","翻译 You cannot enter unless you show your ID. 句中给出的是什么条件？","不出示身份证件就不能进入。出示证件是必要条件，原句没有承诺出示后一定可以进入。",3,"act:clauses","mix"],
        ["整段译文与指代","翻译 The museum will close for repairs on May 6. Those who booked a visit for that day can change their tickets free of charge.","博物馆将于 5 月 6 日闭馆维修。已预约当天参观的游客可以免费改票。Those 指人，that day 指 5 月 6 日，免费针对改票。",3,"act:patterns","act:clauses"]
      ]},
      "31": {"outline":"审题 · 通知 · 邀请与请求 · 校对","method":"先列对象、目的、时间地点和对方要做的事。成稿后逐项勾对。","drills":["m31","wmail","wmail","m31b",null,"wmail"],"points":[
        ["通知中的变更","用英文通知同学，周五下午两点的讲座改到 302 室，时间不变。写一至两句正文。","示例：Friday’s lecture will take place in Room 302 at 2 p.m. as scheduled. Only the room has changed. 核对时间、新地点及变更范围。",3,"exam:notice"],
        ["邀请与回复","邀请 Alex 周六上午 9 点来图书馆参加读书会，并请他周四前回复。写两句。","示例：Would you like to join our book club meeting at the library at 9 a.m. on Saturday? Please reply before Thursday.",3,"act:patterns"],
        ["请求与语气","因病缺课，想请老师发讲义。写出说明原因和提出请求的两句英文。","示例：I missed your class because I was ill. Could you please send me the handout? 写清请求对象和材料，使用礼貌语气。",3,"act:vocabulary"],
        ["通知与信函格式","学校社团发公开通知，与写给 Sam 的私人信件，开头和落款怎样区分？","通知按题设写 Notice、正文、发布单位及日期。私人信件可用 Dear Sam, 开头，以 Best wishes, 和指定署名结尾。优先遵循题给版式。",3,"book"],
        ["整段修改","改写 We will meet in Sunday. Please bringing a pen. 再补一句“如有问题请联系我”。","We will meet on Sunday. Please bring a pen. Please contact me if you have any questions. 星期前用 on，祈使句用动词原形。",3,"act:patterns","mix"],
        ["限词写完整通知","以学生会名义写英语通知。英语社活动改在周三下午 3 点，地点为 201 室。请带笔记本。正文 25 至 35 词，不计标题和署名。","Notice\nThe English Club meeting has been moved to 3 p.m. on Wednesday. We will meet in Room 201. Please bring a notebook and arrive on time.\nThe Student Union\n正文按空格计 26 词。核对变更、时间、地点和携带物。",3,"exam:notice","mix"]
      ]}
    }
  },
  "c_language": {
    "lead": "按 C11 规则读题，逐句记录变量、分支和输出。",
    "examples": "短路、循环、指针",
    "tags": ["规则辨析","读程序写结果","填空与改错","手写程序"],
    "groups": [["第 1–3 章 · 程序与表达式",[46,47,48]],["第 4–6 章 · 输入输出与流程",[49,50,51]],["第 7–9 章 · 数组、函数与指针",[52,53,54]],["九章综合 · 读写与排错",[55]]],
    "units": {
      "46": {"outline":"源文件 · 主函数 · 编译与链接","method":"先看这次能否生成可执行文件，再决定能不能写运行结果。","drills":["m46","m46b","m46",null,"m46",null],"points":[
        ["源程序到可执行文件","把预处理、编译、汇编、链接排成常见构建顺序。各处理什么？","预处理展开头文件和宏，编译把 C 代码翻译为汇编等表示，汇编得到目标文件，链接合并目标文件和所需库。工具可以合并这些步骤。",0,"c.ch1.intro","c.ch1.compile"],
        ["主函数与语句","在标准宿主环境中改正 void main(){printf(\"OK\")}，写出必要的头文件。","一种写法如下。\n#include <stdio.h>\nint main(void) { printf(\"OK\"); return 0; }\n函数返回 int。调用语句末尾要有分号。",2,"c.ch1.structure"],
        ["编译错误与链接错误","调用前已正确声明 int f(void);，程序中调用了 f，却没有提供函数定义。通常哪一步报错？","声明让编译器知道调用形式。若所有目标文件和库都没有 f 的定义，链接时通常会报告未解析的外部符号。",0,"c.ch1.compile"],
        ["注释与执行顺序","以下两句依次执行，输出什么？\nprintf(\"A\"); /* printf(\"B\"); */\nprintf(\"//C\");","输出 A//C。块注释中的语句不执行。字符串内部的两个斜线是普通字符，输出后没有自动换行。",1,"c.ch1.structure","act:c-c09"],
        ["排查旧程序","今天改了输出文字，编译失败后运行仍看到昨天的结果，能证明新代码正确吗？","不能。先看本次构建日志和首个错误，再核对目标文件夹、可执行文件时间。修正并成功重新生成后再运行。",2,"c.ch1.compile","mix"],
        ["顺序执行与变量","int n=2; printf(\"%d\",n); n=9; printf(\"%d\",n); 输出什么？","输出 29，中间没有空格。第一次输出取当时的 2，后面的赋值不会改变已输出的字符。",1,"act:c-c03"]
      ]},
      "47": {"outline":"标识符 · 常量 · 变量 · 类型转换","method":"给每个变量单独画格，写清类型、初值和每次赋值。","drills":["m47b","m47b","m47b","m47","m47","m47b"],"points":[
        ["标识符与关键字","total_2、2total、Total、int 中哪些可作普通变量名？","total_2 与 Total 可以。标识符不能以数字开头，int 是关键字。大小写不同的名字可以表示不同变量。",0,"c.ch2.identifier"],
        ["字符与字符串","在 C 中，'A' 与 \"A\" 有何不同？sizeof \"A\" 是多少？","'A' 是普通整型字符常量，类型为 int。\"A\" 是含字母和结束符的字符数组，sizeof \"A\" 为 2。",0,"c.ch2.constants"],
        ["整数常量的进制","计算 010 + 0x10 + 10 的十进制值。","010 是八进制的 8，0x10 是十六进制的 16，10 是十进制的 10。总和为 34。",1,"c.ch2.constants"],
        ["变量覆盖","int a=2, b=a; a=7; b+=a; 输出 a 和 b。","b 初始化时取到 2，随后 a 变成 7 不会自动改变 b。最后 b=2+7=9，故为 7 和 9。",1,"c.ch2.datatypes","act:c-c03"],
        ["未初始化的局部变量","函数内写 int n; n=n+1;，能认为 n 从 0 开始吗？怎样修正？","不能。自动局部变量 n 在赋值前就被读取，此处行为未定义。若要从零计数，应先写 int n=0; 再递增。",2,"c.ch2.datatypes"],
        ["浮点转整数","int k=-3.8; double x=5/2; 分别得到什么？","在可表示范围内，浮点转整数向零截断，k 为 −3。5/2 先做整除，赋给 x 后为 2.0。",1,"exam:divide","act:c-c05"]
      ]},
      "48": {"outline":"运算分组 · 整除 · 短路 · 赋值","method":"写出带括号的分组，再追踪有副作用的子表达式是否真的执行。","drills":["m48","pdivide","m48b",null,null,null],"points":[
        ["优先级与余数","计算 3+8/3*2 和 -7%3 的值，按 C11 作答。","整型 8/3 得 2，再乘 2 加 3 得 7。−7/3 向零截断为 −2，故余数 −7−(−2)×3=−1。",1,"c.ch3.priority","act:c-c01"],
        ["强制转换的位置","要让 5/2 得到 2.5，(double)(5/2) 对吗？","不对。括号内已完成整除。改成 (double)5/2 或 5/2.0，让除法开始前就有一个浮点操作数。",2,"exam:divide"],
        ["逻辑短路","int a=0,b=2; int t=a && ++b; 随后 b 和 t 是多少？","左侧 a 为假，右侧不执行。b 仍为 2，t 为 0。把 && 换成 || 后右侧执行，b=3，t=1。",1,"c.ch3.arith_logic","act:c-c06"],
        ["条件与逗号表达式","int a=2; int b=(a+=3,a>4?a:0); 求 a、b。","先执行 a+=3，得到 5。逗号右侧条件为真，选 a 作为结果，所以 a=5、b=5。",1,"c.ch3.assign_comma"],
        ["结合性与求值顺序","已知 int i=1; 能否给 i++ + i++ 指定一个确定结果？","不能。两个自增对同一标量的修改没有规定先后，行为未定义。运算符结合性只能说明如何分组。",0,"c.ch3.priority","c.ch3.assign_comma"],
        ["赋值与比较","写一条语句，给 m 赋 a 与 b 中较大的值。两者相等时也要有结果。","m = a > b ? a : b; 条件为假时取 b。用 a=2、b=5 和 a=b=3 分别检查。",3,"c.ch3.assign_comma"]
      ]},
      "49": {"outline":"scanf · printf · 字符输入 · 域宽","method":"先在输入流中划掉已读字符，逐格写出输出中的空格和换行。","drills":[null,"m49","m49b","m49","m49",null],"points":[
        ["语句与表达式","x=3 和 x=3; 有什么区别？一对花括号能在 if 后起什么作用？","前者是赋值表达式，末尾加分号成为表达式语句。花括号可把多条语句组成一条复合语句。",0,"c.ch4.io_concept"],
        ["scanf 的地址","int n; double x; 写出读入这两个值并检查成功项数的条件。","scanf(\"%d%lf\", &n, &x) == 2。%d 搭配 int *，%lf 搭配 double *。两个值都成功赋入才进入后续计算。",2,"c.ch4.scanf_char_str","act:c-c07"],
        ["宽度与精度","printf(\"[%5d][%.2f]\", 23, 3.5); 输出什么？用 · 表示空格。","[···23][3.50]。5 是最小域宽，右对齐前补 3 个空格。%.2f 要求小数点后两位。",1,"c.ch4.printf"],
        ["换行与 %c","输入为 25 后接换行和 B。scanf(\"%d%c\",&n,&ch); 成功时 ch 得到什么？","%c 不自动跳过空白，读到换行符 '\\n'。若要读取 B，且允许忽略中间的空白，可改成 \"%d %c\"。",1,"c.ch4.scanf_char_str","act:c-c08"],
        ["字符串输入边界","char s[6]; 用 scanf 读一个不含空格的英文单词，怎样限制长度？","用 scanf(\"%5s\", s) 并检查返回值为 1。最多存 5 个字符，另留 1 个位置给 '\\0'。超长单词的剩余字符还在输入流中。",2,"c.ch4.scanf_char_str"],
        ["顺序执行与交换","已知 int a,b; 且已赋值。用临时变量交换两数，写出代码。","int t=a; a=b; b=t; 先保存原 a。若直接先 a=b 再 b=a，两个变量都会变成原 b。",3,"act:c-c09"]
      ]},
      "50": {"outline":"真假判断 · if 配对 · switch · 临界值","method":"标清每个分支的入口与出口，用临界值和相邻值试走。","drills":["m50","m50","m50b","m50","cbranch","wflow"],"points":[
        ["连续比较陷阱","x 是 int。为什么 0<x<2 不能判断开区间？改写条件。","先算 0<x，只可能得 0 或 1，再与 2 比较总为真。改成 0<x && x<2，拿 0、1、2 试算。",2,"c.ch5.truth_if","c.ch3.arith_logic"],
        ["悬空的 else","x=1，y=0。if(x) if(y) putchar('A'); else putchar('B'); 输出什么？","输出 B。else 与最近尚未配对的 if(y) 结合。若要配给外层，就用花括号把里层 if 整体包住。",1,"c.ch5.nested_ternary"],
        ["switch 贯穿","int x=2,s=0; switch(x){case 1:s++; case 2:s+=2; case 3:s+=3; break; default:s=9;} 求 s。","从 case 2 开始，先加 2，再进入 case 3 加 3，遇到 break 退出。s=5。",1,"c.ch5.switch"],
        ["等于和赋值","int x=5; if(x=0) x=9; 执行后 x 的值是什么？","赋值把 x 改为 0，条件值为假，分支不执行。最后 x 为 0。要测试是否等于零，应写 x==0。",0,"c.ch5.truth_if"],
        ["手写分段条件","给定整数成绩 s。超出 0 到 100 输出 X，及格线为 60，及格输出 P，否则输出 F。","if(s<0 || s>100) putchar('X');\nelse if(s>=60) putchar('P');\nelse putchar('F');\n依次测试 −1、0、59、60、100、101。",3,"act:c-c10","lab"],
        ["流程图与边界","整数 x 为负、零、正时分别输出 N、Z、P。手画流程图，哪两次判断就够了？","开始→输入 x→判断 x<0。真分支输出 N，假分支再判断 x==0，真则输出 Z，假则输出 P。三路都到结束。用 −1、0、1 各走一次。",3,"c.ch5.truth_if","act:c-c10"]
      ]},
      "51": {"outline":"循环次序 · 跳转 · 嵌套 · 累加","method":"把初始化、条件、循环体和更新分四栏。多写一行退出时的判断。","drills":["m51","m51","ploop","m51b","m51","csum",null],"points":[
        ["入口和出口判断","i 初值为 5，条件 i<5，循环体只有 i++。while 与 do-while 各执行几次？","while 先判断，执行 0 次，i=5。do-while 先执行再判断，执行 1 次，i=6。",0,"c.ch6.while_dowhile","act:c-c12","act:c-c13"],
        ["循环次数与终值","int i,s=0; for(i=1;i<=5;i+=2) s+=i; 退出时 s 和 i 各是多少？","循环体依次取 i=1、3、5，总和为 9。最后再更新到 i=7，条件失败才退出。",1,"c.ch6.for_loop","act:c-c11"],
        ["continue 与 break","for(i=1;i<=5;i++){if(i==2)continue; if(i==4)break; printf(\"%d\",i);} 输出什么？","输出 13。i=2 时跳到更新表达式，i=4 时退出循环。break 不再执行本轮更新。",1,"c.ch6.control_coding","exam:loop","act:c-c14"],
        ["嵌套循环","外层 i 从 1 到 3，内层 j 从 1 到 i，每次打印一个星号。共几个？","按外层列出每轮内层次数 1、2、3，合计 6。内层 break 只退出包含它的最近一层循环或 switch。",1,"act:c-c15"],
        ["空循环体","int i; for(i=0;i<3;i++); printf(\"%d\",i); 输出什么？如何改为输出 012？","输出 3。分号本身是空语句。去掉 for 的右括号后紧跟的分号，使 printf 成为循环体。",2,"c.ch6.for_loop"],
        ["手写累加","已知 0≤n≤100，写循环求 1 到 n 中所有偶数的和，n 为 int。","int s=0;\nfor(int i=2; i<=n; i+=2) s+=i;\nn=0 时得 0，n=6 时得 12。初始化只做一次。",3,"act:c-c11","lab"],
        ["逐字符统计","从标准输入读取字符，遇到 # 或 EOF 即结束。统计此前的数字字符，假设个数能用 int 表示。","int c, n=0;\nwhile((c=getchar())!=EOF && c!='#')\n    if(c>='0' && c<='9') ++n;\n输入 a2b3#4 时 n=2。首字符为 # 时是 0。",3,"c.ch6.control_coding","c.ch5.truth_if"]
      ]},
      "52": {"outline":"下标 · 二维数组 · 字符串 · 统计","method":"画出数组各格，标出合法下标与字符串结束符的位置。","drills":["m52","m52","m52b","m52b","vc","carr","m52b"],"points":[
        ["初始化与下标","int a[5]={2,4}; 求 a[1]+a[4]，最后一个合法下标是多少？","未列出的元素用 0 初始化。a[1]=4，a[4]=0，和为 4。最后下标为 4。",1,"c.ch7.array1d"],
        ["二维数组行列","int a[2][3]={{1,2},{3,4}}; 求 a[1][0] 与 a[0][2]。","先行后列，第二行首元素为 3。第一行只显式给出两个值，第三个补 0。",1,"c.ch7.array2d","act:c-c17"],
        ["sizeof 与 strlen","char s[6]=\"abc\"; sizeof s 与 strlen(s) 各是多少？","在定义该数组的作用域内，sizeof s 是 6 字节。strlen 在首个 '\\0' 停止，返回 3。",1,"c.ch7.char_array","act:c-c18"],
        ["字符串结束符","char t[3]={'a','b','c'}; 能直接用 printf(\"%s\",t) 输出字符串吗？","不能。数组中没有结束符，不能保证合法读取。可改为 char t[]=\"abc\"; 或采用限定长度的输出。",2,"c.ch7.char_array","exam:array"],
        ["尾后位置","int a[4]; 已知每项都已初始化。能构造 a+4 吗？能读取 a[4] 吗？","a+4 是合法的尾后指针，可作结束标记。读取 a[4] 会解引用尾后指针，行为未定义。",0,"c.ch7.array1d","act:c-c16"],
        ["数组统计","int a[5]={3,-1,0,7,2}; 手写循环统计严格大于 2 的元素个数。","int count=0;\nfor(int i=0; i<5; ++i) if(a[i]>2) ++count;\n只有 3 和 7 符合，结果 2。",3,"c.ch7.array1d","lab"],
        ["原地压缩字符串","可写字符数组 s 已保存合法字符串。删除所有普通空格，不改变其余字符顺序。假设长度小于 100。","int j=0;\nfor(int i=0; s[i]!='\\0'; ++i)\n    if(s[i]!=' ') s[j++]=s[i];\ns[j]='\\0';\n写指针不超过读指针。全为空格时也必须写结束符。",3,"c.ch7.char_array","c.ch6.for_loop"]
      ]},
      "53": {"outline":"函数调用 · 值传递 · 生存期 · 递归","method":"调用时画一格新形参。返回时先接住结果，再执行调用者的下一句。","drills":[null,null,"m53b","m53",null,"m53b"],"points":[
        ["声明与定义","在 main 后定义求和函数，调用前如何声明两个 int 参数、返回 int 的 add？","写 int add(int, int); 声明以分号结尾。定义要有函数体，类型和参数须与声明一致。",0,"c.ch8.def_call","c.ch8.decl_pass"],
        ["形参的副本","void change(int n){n=8;} 若 a=3，调用 change(a) 后 a 是多少？","仍为 3。形参 n 得到值的副本。要改变调用者的变量，可传入地址并通过指针写回，或返回新值再赋给 a。",1,"c.ch8.decl_pass","act:c-c19"],
        ["静态局部变量","int f(void){static int n=0; return ++n;} 先后执行两条独立语句分别调用 f，返回什么？","第一次为 1，第二次为 2。n 的作用域在函数体内，存储期贯穿整个程序，多次调用间保留值。",1,"c.ch8.scope_static","act:c-c23"],
        ["递归返回","int f(int n){return n<=1 ? 1 : n*f(n-1);} 求 f(4) 并写出返回顺序。","调用到 f(1) 停止。返回值依次为 1、2、6、24，故 f(4)=24。不要把调用参数序列当成输出。",1,"act:c-c20"],
        ["手写函数","写出返回两个 int 中较小值的函数 min2，并给一个相等的测试用例。","int min2(int a,int b){ return a<b?a:b; }\nmin2(3,3) 返回 3。另测 min2(4,-1) 应返回 −1。",3,"c.ch8.def_call"],
        ["局部变量遮蔽","全局 int n=4; 函数 int f(void){int n=1; return ++n;} 连续调用两次，两次返回值和全局 n 是多少？","每次重新创建并初始化局部 n，均返回 2，全局 n 仍为 4。对比静态局部变量，后者在多次调用之间保留值。",1,"c.ch8.scope_static"]
      ]},
      "54": {"outline":"取地址 · 指针步长 · 数组 · 传参","method":"为每个指针画箭头。先判断指向类型和有效范围，再进行读写。","drills":["m54","poffset","m54b","parray","m54",null],"points":[
        ["取地址与解引用","int x=4; int *p=&x; *p+=3; 问 x、*p 分别是多少？","都是 7。p 存放 x 的地址，*p 访问的就是 x。修改内容不等于改变 p 的指向。",1,"c.ch9.ptr_basics","act:c-c16"],
        ["指针步长","int a[5]={2,4,6,8,10}; int *p=a+1; 若 int 占 4 字节，p+2 比 p 前进几字节？*(p+2) 是多少？","前进 2 个 int，即 8 字节。p 原来指向 a[1]，p+2 指向 a[3]，值为 8。",1,"c.ch9.ptr_array1d","exam:offset"],
        ["二维数组行指针","int a[2][3]={{1,2,3},{4,5,6}}; int (*p)[3]=a; 求 *(*(p+1)+2)。","p+1 跨过一整行，*(p+1) 对应第二行，再向右两列，得到 a[1][2]=6。",1,"c.ch9.ptr_array2d_param"],
        ["自增的是谁","int a[]={5,7}; int *p=a; 单独执行 (*p)++; 与重新初始化后执行 p++; 有何不同？","前者把 a[0] 改成 6，p 不动。后者数组不变，p 指向 a[1]。括号决定自增对象。",2,"c.ch9.ptr_basics","c.ch9.ptr_array1d"],
        ["写回调用者","已知两个指针都指向有效 int 对象。手写 swap 函数并交换变量 x、y。","void swap(int *a,int *b){\n    int t=*a; *a=*b; *b=t;\n}\n调用 swap(&x,&y);。交换的是所指内容。",3,"c.ch8.decl_pass","act:pointer-walk"],
        ["形参数组与长度","在函数 void f(int a[]) 中用 sizeof a / sizeof a[0] 能求出调用者数组长度吗？","不能。形参调整为 int *，sizeof a 得到指针大小。可在调用处对真实数组求元素个数，再把长度作为另一个参数传入。",2,"c.ch9.ptr_array1d","c.ch7.array1d"]
      ]},
      "55": {"outline":"逐行追踪 · 结构体 · 文件 · 综合程序","method":"先追踪一次，再遮住代码重新写。越界或行为未定义时说明原因并停止推断。","drills":["cdig",null,null,null,null,null],"points":[
        ["逐位处理","int n=305,s=0; while(n>0){s=s*10+n%10; n/=10;} 逐轮写 s 的值。","个位依次取 5、0、3，s 依次为 5、50、503。中间的零要占一位。结束时 n=0。",1,"c.demo_page","c.ch6.while_dowhile"],
        ["结构体成员","struct Item{int count;}; struct Item a={2}; struct Item *p=&a; 怎样通过 p 增加 count？","可写 p->count++; 或 (*p).count++;，只执行其中一句后 a.count 为 3。普通对象使用点号。",2,"act:c-c25"],
        ["文件读取结束","用 fgetc 逐字符读已成功打开的文件，为什么要用 int 接收返回值？","要同时表示各个无符号字符值与 EOF。先读再判，例如 while((c=fgetc(fp))!=EOF)。结束后可用 ferror 区分读错和正常结束。",0,"act:c-c26"],
        ["找第一处错误","int a[3]={1,2,3}; int s=0; for(int i=0;i<=3;i++) s+=a[i]; 问最终 s。","i=3 时第一次越界读取，行为未定义，不能写出确定的最终值。改为 i<3 后 s=6。",2,"c.demo_page","act:c-behavior"],
        ["综合手写","假设 n≥1，数组前 n 项有效。写函数返回最大值，测试全负数组。","int max1(const int a[],int n){\n    int m=a[0];\n    for(int i=1;i<n;i++) if(a[i]>m) m=a[i];\n    return m;\n}\n输入 {-5,-1,-3} 得 −1。初值取 0 会出错。",3,"c.demo_page","c.ch7.array1d","mix"],
        ["写完整程序","先读入 0 到 20 的整数 n，再读 n 个整数。输出相邻元素发生变化的次数。手写可运行程序，n=0 时也要有结果。","#include <stdio.h>\nint main(void){\n    int n,x,prev=0,k=0;\n    if(scanf(\"%d\",&n)!=1 || n<0 || n>20) return 1;\n    for(int i=0;i<n;++i){\n        if(scanf(\"%d\",&x)!=1) return 1;\n        if(i>0 && x!=prev) ++k;\n        prev=x;\n    }\n    printf(\"%d\\n\",k);\n    return 0;\n}\n输入 5 2 2 3 1 1，输出 2。没有相邻对时输出 0。",3,"c.demo_page","c.ch7.array1d","mix"]
      ]}
    }
  },
  "database": {
    "lead": "按 SQL Server 2012 练习。先写结果，再写语句。",
    "examples": "NULL、分组、左连接",
    "tags": ["判断结果","手写查询","建模与约束","修改与对象"],
    "groups": [["查询基础",[58,59,60]],["统计、连接与嵌套",[61,62,63]],["建表与数据维护",[64,65,66]],["综合查询与数据库对象",[67]]],
    "units": {
      "58": {"outline":"记录与字段 · SELECT · 别名 · 计算列","method":"先用中文说出结果的一行代表什么，再写 SELECT，最后核对显示列。","drills":["m58","m58","m58b","m58b","m58"],"points":[
        ["行与列","商品表 Goods(ID,Title,Price) 有 4 种商品，每种一行。SELECT Title,Price FROM Goods; 返回几行几列？","4 行 2 列。没有筛选或去重，行数不变。结果列与 SELECT 中列出的字段一致。",0,"act:read-row"],
        ["只筛选不显示","表 Student(Sno,Sname,Sage) 中，查询年龄至少 20 岁的学生，只显示学号和姓名。","SELECT Sno, Sname FROM Student WHERE Sage >= 20;\nSage 用于判断条件，不必放入结果列。",1,"act:read-filter"],
        ["计算列与别名","表 LineItem(Price,Qty) 中，用单价乘数量，输出列名为 Amount。会改变原表吗？","SELECT Price * Qty AS Amount FROM LineItem;\n只计算查询结果，不会给原表添加 Amount 字段。",1,"act:read-expr"],
        ["逗号与隐式别名","Student(Sno,Sname) 中，SELECT Sno Sname FROM Student; 是两列吗？","只有一列。Sname 会被当作 Sno 的别名。要显示两列应写 SELECT Sno, Sname FROM Student;。",0,"act:read-alias"],
        ["语句顺序","Student(Sno,Sname,Sage) 中，显示年龄 18 到 20 岁的姓名，按 Sno 升序。","SELECT Sname FROM Student WHERE Sage BETWEEN 18 AND 20 ORDER BY Sno ASC;\nBETWEEN 包含两个端点。",1,"act:sql-09"]
      ]},
      "59": {"outline":"AND 与 OR · 范围 · LIKE · NULL","method":"列出条件真假表。WHERE 只保留 TRUE，注意缺失值和边界。","drills":["m59b","srow",null,"m59","vsql"],"points":[
        ["组合条件","表 T(ID,Dept,Score)。取甲或乙部门中达到 60 分的 ID。如何避免所有甲部门成员都入选？","SELECT ID FROM T WHERE (Dept=N'甲' OR Dept=N'乙') AND Score>=60;\nAND 优先于 OR，括号把两个部门作为一组。",1,"act:sql-brackets","act:sql-09"],
        ["范围和集合","分数依次为 59、60、75、80、81。BETWEEN 60 AND 80 与 IN (60,80) 各保留哪些值？","BETWEEN 保留 60、75、80，表示闭区间。IN 只保留集合中的 60、80。",0,"act:sql-10"],
        ["通配符","Student(Sno,Sname) 中查姓名以“李”开头且恰有两个汉字的学生。假设姓名只含汉字且无空格。","SELECT Sno FROM Student WHERE Sname LIKE N'李_';\n下划线匹配一个字符。百分号可以匹配零个或多个字符。",1,"act:sql-11"],
        ["空值与未知","ANSI_NULLS 为 ON，Bonus 依次为 0、8、NULL。WHERE Bonus<>0 返回哪些？怎样同时保留缺失值？","只返回 8。NULL 与 0 比较结果为 UNKNOWN。要保留缺失行，改为 WHERE Bonus<>0 OR Bonus IS NULL。",0,"act:sql-12"],
        ["判空与补空","Pay(ID,Bonus) 中把缺失奖金在结果中显示为 0，要求保留所有行。","SELECT ID, COALESCE(Bonus,0) AS Shown FROM Pay;\n这是显示替换。WHERE Bonus IS NULL 只选出缺失行，含义不同。",1,"act:sql-nulls"]
      ]},
      "60": {"outline":"排序方向 · 并列 · 去重 · 名次","method":"先判断去重比较哪些列，再规定并列时的次序。题目没给规则时不要猜顺序。","drills":["m60b","m60","sorder",null,"sorder"],"points":[
        ["多关键字排序","Score(ID,Pts) 中 ID 为主键。按分数从高到低，分数相同时小 ID 在前。","SELECT ID,Pts FROM Score ORDER BY Pts DESC, ID ASC;\n每个字段的排序方向分别写明。",1,"act:sql-13"],
        ["整行去重","表 T(A,B) 有 (1,2)、(1,3)、(1,2)。分别 SELECT DISTINCT A 和 SELECT DISTINCT A,B，有几行？","前者只比较 A，得 1 行。后者比较整对，(1,2) 与 (1,3) 不同，得 2 行。",0,"act:sql-unique"],
        ["最高分含并列","Score(ID,Pts) 中分数非空，取所有并列第一的人。怎样写？","SELECT TOP (1) WITH TIES ID,Pts FROM Score ORDER BY Pts DESC;\n并列只按分数判断，此处不要把唯一的 ID 加进排序键。",1,"act:sql-top"],
        ["跳号与连续排名","按 95、95、80 降序，RANK 与 DENSE_RANK 分别给出什么名次？","RANK 为 1、1、3，DENSE_RANK 为 1、1、2。ROW_NUMBER 则逐行给不同序号，同分者先后还需次关键字。",0,"act:sql-rank"],
        ["分页结果稳定性","Score(ID,Pts) 中 ID 唯一。按分数降序，每页 10 行，取第 2 页。","SELECT ID,Pts FROM Score ORDER BY Pts DESC, ID ASC OFFSET 10 ROWS FETCH NEXT 10 ROWS ONLY;\n数据固定时，唯一排序键能稳定划分并列行。",1,"act:sql-13"]
      ]},
      "61": {"outline":"聚合函数 · GROUP BY · HAVING · 空值","method":"在纸上先划掉不符合行条件的记录，圈组、算值，再筛组。","drills":["m61","pscoremean","shaving","sgroup","m61"],"points":[
        ["COUNT 的对象","某组 Score 值为 80、NULL、80、60。COUNT(*)、COUNT(Score)、COUNT(DISTINCT Score) 各是多少？","依次为 4、3、2。星号统计行，指定列跳过 NULL，再加 DISTINCT 只数不同的非空值。",0,"act:sql-08"],
        ["平均数的分母","T 中整型列 Pts 为 80、81、NULL。在 SQL Server 2012 中 AVG(Pts) 得多少？怎样保留小数？","非空项有 2 个。AVG(int) 返回 int，此处为 80。先转换再求平均，AVG(CAST(Pts AS decimal(8,2))) 可得 80.5。",0,"exam:scoremean","act:sql-08"],
        ["先筛行再筛组","SC(Sno,Cno,Grade) 每人每课一行。列出及格人数至少 3 人的课号和及格人数。","SELECT Cno, COUNT(*) AS N FROM SC\nWHERE Grade>=60 GROUP BY Cno HAVING COUNT(*)>=3;\n及格条件筛行，人数要求筛组。",1,"exam:group","task:group","act:sql-14"],
        ["分组后的列","SELECT Cno,Sno,AVG(Grade) FROM SC GROUP BY Cno; 为什么不合法？","一组可能包含多个学号，Sno 既没有分组也没有聚合。若结果一行代表一门课，应从 SELECT 中去掉 Sno。",0,"act:query-order"],
        ["没有匹配的行","对空集不加 GROUP BY，同时查询 COUNT(*) 和 SUM(Qty)，得到几行？怎样把空合计改为 0？","得到 1 行，值为 0 和 NULL。用 COALESCE(SUM(Qty),0) 显示 0。若按列分组且没有任何组，则返回 0 行。",1,"act:sql-08"]
      ]},
      "62": {"outline":"内连接 · 左连接 · 空行计数 · 条件位置","method":"每行先找匹配对象，再补未匹配行。只数真实记录时选右表非空键。","drills":["m62","poutercount","m62b","m62","m62"],"points":[
        ["逐行配对","S(ID) 有 1、2、3，B(SID) 有 1、1、3。按 S.ID=B.SID 做内连接与左连接分别有几行？","内连接 3 行。1 对应两行，3 对应一行。左连接另外保留 2 对应的空补行，合计 4 行。",0,"exam:join","act:sql-15"],
        ["零次也显示","S(ID) 中 ID 唯一，B(BID,SID) 中 BID 是主键。统计每个人借阅次数，没借过也显示。","SELECT s.ID,COUNT(b.BID) AS N FROM S s\nLEFT JOIN B b ON b.SID=s.ID GROUP BY s.ID;\nCOUNT(*) 会把未匹配的空补行也算进去。",1,"exam:outercount","task:join"],
        ["ON 和 WHERE","左连接保留所有学生，只统计状态为 1 的借阅。把 b.State=1 放在 WHERE 会漏谁？","无匹配记录或只有其他状态的人会被过滤。把限制写进 ON b.SID=s.ID AND b.State=1，再按学生计数。",0,"exam:outercount"],
        ["连接键与重复","Student(Sno,Sname) 的 Sno 唯一，SC(Sno,Cno) 每门选课一行。列出每条选课的姓名和课号。","SELECT s.Sname,c.Cno FROM Student s JOIN SC c ON s.Sno=c.Sno;\n同一个人选两门课会出现两次，不应按姓名随意去重。",1,"act:sql-15"],
        ["自连接别名","Emp(ID,Name,ManagerID) 中 ID 唯一。列出每个人和其主管的姓名，保留无主管者。","SELECT e.Name, m.Name AS ManagerName FROM Emp e\nLEFT JOIN Emp m ON e.ManagerID=m.ID;\n同一张表的两个别名分别代表员工和主管。",1,"act:sql-15"]
      ]},
      "63": {"outline":"标量子查询 · IN · EXISTS · NULL","method":"先画出内层返回的行和列，再检查是否引用了外层别名。","drills":["m63","psubquery","m63","m63b","m63b"],"points":[
        ["高于全体平均分","T(ID,Pts) 中 Pts 为 decimal(6,2)。查询分数高于全体平均分的 ID。","SELECT ID FROM T WHERE Pts>(SELECT AVG(Pts) FROM T);\n子查询在这里给出一个平均值，不能在同层 WHERE 直接写 AVG(Pts)。",1,"task:above","act:sql-16"],
        ["多行与单值","WHERE DeptID=(SELECT ID FROM Dept) 在子查询返回 3 行时怎样处理？","等号在此要求单值，多行会报错。若业务目标是属于任一部门，可写 DeptID IN (SELECT ID FROM Dept)。",0,"exam:subquery"],
        ["相关子查询","S(ID) 是学生，HW(SID) 是交作业记录。找至少提交过一次的人，每人一行。假设 S.ID 唯一。","SELECT s.ID FROM S s WHERE EXISTS\n(SELECT 1 FROM HW h WHERE h.SID=s.ID);\n内层引用外层 s.ID，同一人交多次也只保留一行。",1,"task:absent"],
        ["NOT IN 的空值陷阱","ANSI_NULLS 为 ON。ID=3 时，3 NOT IN (1,2,NULL) 是 TRUE 吗？","为 UNKNOWN。3 与 NULL 的比较无法确定，WHERE 不保留该行。可以先排除子查询空值，或用相关 NOT EXISTS。",0,"exam:subquery"],
        ["查缺交名单","S(ID) 的 ID 是主键，HW(SID) 可能有 NULL。写出没有交过作业的学生 ID。","SELECT s.ID FROM S s WHERE NOT EXISTS\n(SELECT 1 FROM HW h WHERE h.SID=s.ID);\n内层没有匹配才留下。用空作业表反查，应返回所有学生。",1,"task:absent"]
      ]},
      "64": {"outline":"关系设计 · 键与约束 · 范式 · 完整建表","method":"从业务规则反推键和限制。自己构造一行应通过、一行应拒绝的数据。","drills":["pmodel","pkeys","pcheck","wdesign","m64b","wmodel","pfilegroup","m64"],"points":[
        ["多对多关系","学生和课程是多对多，每人每课只能选一次，成绩随选课记录。怎样转为关系表？","学生表以 Sno 为主键，课程表以 Cno 为主键。增设 SC(Sno,Cno,Grade)，以 (Sno,Cno) 为联合主键，两列分别引用父表。",2,"exam:keys","exam:model"],
        ["联合主键","主键为 (Sno,Cno)。已有 (1,2)，新插入 (1,3)、(2,2)、(1,2) 哪些会因主键被拒？","只有最后一对重复。联合主键要求整组唯一，组成列都非空。不能把两列分别设置成单列唯一。",2,"act:sql-duplicate"],
        ["非空与取值范围","建表时，整型 Grade 必须有值且在 0 到 100 之间。怎样同时保证？","Grade int NOT NULL CHECK (Grade BETWEEN 0 AND 100)\n只写 CHECK 时，NULL 可使检查结果为 UNKNOWN，仍需 NOT NULL。",2,"exam:check","act:sql-02"],
        ["外键与完整建表","已存在 Dept(ID int PRIMARY KEY)。建表 Staff，ID 为整型主键，DeptID 必填且必须引用已有部门。","CREATE TABLE Staff (\n ID int PRIMARY KEY, DeptID int NOT NULL,\n FOREIGN KEY(DeptID) REFERENCES Dept(ID)\n);\n用不存在的部门编号验证引用限制。",2,"task:create","act:sql-01"],
        ["部分依赖与第二范式","SC(Sno,Cno,Sname,Grade) 唯一候选键为 (Sno,Cno)，Sno 决定 Sname。满足第二范式吗？","不满足。非主属性 Sname 只依赖联合键的一部分。把 (Sno,Sname) 分到学生表，成绩留在选课表。",2,"exam:normal"],
        ["传递依赖与第三范式","职工表唯一候选键为 EmpID，且 EmpID→DeptID、DeptID→DeptName。多个职工可在同一部门。如何消除冗余？","DeptID 不是超键，DeptName 不是主属性，这条依赖违反第三范式。拆为职工(EmpID,DeptID) 和部门(DeptID,DeptName)。",2,"exam:normal"],
        ["数据文件与日志","在 SQL Server 中，事务日志文件是否加入数据文件组？主数据文件与日志各负责什么？","日志文件不属于数据文件组。主数据文件保存数据库启动信息及数据等，事务日志记录事务及变更信息，用于回滚与恢复。",0,"exam:storage","exam:filegroup"],
        ["缺省值与空值限制","建变更表 ChangeLog，LogID 作整型主键，Qty 为非空整数，省略时取 0，且不可为负。写出定义。","CREATE TABLE ChangeLog (\n LogID int PRIMARY KEY,\n Qty int NOT NULL DEFAULT 0 CHECK(Qty>=0)\n);\n只给 LogID 时通过。显式写入 NULL 或 −1 时应被拒绝。",2,"act:sql-18","act:sql-22"]
      ]},
      "65": {"outline":"ALTER TABLE · 约束 · 索引 · 删除对象","method":"先说要改的是一列的定义、整张表还是某几行。检查旧行是否满足新规则。","drills":["m65","pddl","m65b","pindex","m65"],"points":[
        ["添加可空列","给已有记录的表 Asset 增加可空备注列 Note，最多存 100 个常用中文字符。","ALTER TABLE Asset ADD Note nvarchar(100) NULL;\n这里没有指定默认值，原有行的新列值为 NULL。",3,"exam:ddl","act:sql-06"],
        ["改变列定义","Asset 的 Name 列原为 nvarchar(40) NOT NULL，要扩到 80 并保持非空。","ALTER TABLE Asset ALTER COLUMN Name nvarchar(80) NOT NULL;\n要明确保留非空要求。若有索引或约束依赖，还要先核查依赖。",3,"exam:ddl"],
        ["新增约束","给表 Asset 的非空整型 Qty 添加名为 CK_Qty 的非负检查。旧行有 −1 时会怎样？","ALTER TABLE Asset WITH CHECK ADD CONSTRAINT CK_Qty CHECK(Qty>=0);\n旧行不符合会导致添加失败，先核对旧数据。",2,"exam:check"],
        ["普通索引与唯一索引","为 SC(Grade) 建普通索引 IX_SC_Grade。两人成绩相同会违反它吗？","CREATE INDEX IX_SC_Grade ON SC(Grade);\n普通索引允许重复。建立唯一索引前才需要核查重复键值。",3,"exam:index","act:sql-07"],
        ["只移除一项约束","表 Asset 有约束 CK_Qty。要求保留列和记录，只移除此约束。怎样写？","ALTER TABLE Asset DROP CONSTRAINT CK_Qty;\nDROP COLUMN 会删除列，DROP TABLE 会移除整张表，均超出题意。",3,"exam:ddl","act:sql-23"]
      ]},
      "66": {"outline":"INSERT · UPDATE · DELETE · 触发器","method":"纸上一律先列命中主键，再写修改语句，最后对照受影响的行数。","drills":["m66b","m66","m66","pviewedit","ptriggerrows","ptriggerrows"],"points":[
        ["省略列与默认值","T(ID,Score) 中 Score 可空且 DEFAULT 60。只写入 ID=1，与显式指定 Score 为 NULL 有何区别？","INSERT INTO T(ID) VALUES(1); 得到 60。另插 INSERT INTO T(ID,Score) VALUES(2,NULL); 得到 NULL，显式空值不会改用默认值。",3,"act:sql-03","act:sql-04","act:sql-05"],
        ["有条件的更新","Goods(ID,Qty) 中 ID 是主键。只给 ID=7 且库存大于 0 的商品减一件，写出语句。","UPDATE Goods SET Qty=Qty-1 WHERE ID=7 AND Qty>0;\n受影响行数应为 0 或 1。边界 Qty=0 时不变。",3,"task:update","act:sql-20"],
        ["按联合条件删除","SC(Sno,Cno,Grade) 中 (Sno,Cno) 唯一，只删除学号 3 的学生选修课号 8 的记录。","DELETE FROM SC WHERE Sno=3 AND Cno=8;\n先用相同 WHERE 做 SELECT 核对。只按 Sno 会误选该生其他课程。",3,"act:sql-21"],
        ["视图能否更新","视图按班分组显示 AVG(Score)。能把某班的平均分直接改成 85 并确定每个人的分数吗？","不能。聚合结果无法反推出唯一的一组原始分数。常规更新应按业务规则定位基本表中的实际记录。",0,"exam:viewedit"],
        ["触发器的新旧值","SQL Server 的 AFTER UPDATE 触发器中，怎样区分更新前后值？若一次更新 5 行呢？","deleted 提供旧值，inserted 提供新值。一次语句可影响多行，用未改变的唯一键连接两张逻辑表，按集合处理。",0,"exam:triggerrows","act:sql-19"],
        ["多行更新留痕","dbo.SC 的 ID 是固定主键，Grade 可空。更新时每个受影响行都要把 ID 和新旧分数写入 dbo.AuditSC(ID,OldG,NewG)。写触发器。","CREATE TRIGGER dbo.tr_SC ON dbo.SC AFTER UPDATE\nAS\nINSERT INTO dbo.AuditSC(ID,OldG,NewG)\nSELECT i.ID,d.Grade,i.Grade\nFROM inserted AS i JOIN deleted AS d ON i.ID=d.ID;\n独立批次建触发器。即使新旧分数相等，题意也要求记录。",3,"exam:check","act:sql-19"]
      ]},
      "67": {"outline":"读要求 · 连接与聚合 · 视图 · 存储过程","method":"把要求中的“每个、至少、含零、并列”分别标到查询位置，最后用反例查漏行。","drills":["m67","m67","pobjects","pproc","m67b",null],"points":[
        ["综合统计含零项","D(ID) 主键为 ID，E(ID,DID,Active) 主键为 ID。每个部门一行统计 Active=1 的员工数，空部门也保留。","SELECT d.ID,COUNT(e.ID) AS N FROM D d\nLEFT JOIN E e ON e.DID=d.ID AND e.Active=1\nGROUP BY d.ID;\n对空部门应返回 0。",1,"task:join","task:group","act:sql-15"],
        ["与本组平均比较","T(ID,Dept,Pts) 各列非空，Pts 为 decimal(6,2)。写出高于所在部门平均分的 ID。","SELECT a.ID FROM T a WHERE a.Pts>\n(SELECT AVG(b.Pts) FROM T b WHERE b.Dept=a.Dept);\n相关条件限定同部门。只有一人的部门无人入选。",1,"task:above","act:query-order"],
        ["建立视图","表 SC(Sno,Cno,Grade) 已存在。建立视图 dbo.PassSC，只显示及格记录的学号和课号。","CREATE VIEW dbo.PassSC AS\nSELECT Sno,Cno FROM dbo.SC WHERE Grade>=60;\n在独立批次执行定义。显示顺序由查询视图时的 ORDER BY 决定。",3,"task:view","act:sql-17"],
        ["带参数的存储过程","表 dbo.SC(Sno,Cno,Grade) 的 Cno 为 int。写按课号查询成绩的存储过程 dbo.FindScore，再写查 3 号课的调用。","CREATE PROCEDURE dbo.FindScore @c int AS\nSELECT Sno,Grade FROM dbo.SC WHERE Cno=@c;\n在另一批次执行 EXEC dbo.FindScore @c=3;。",3,"exam:objects","exam:proc"],
        ["对象选用","反复读取固定列的合格名单、按参数查名单、成绩更新后自动记变更，各选什么对象？","固定结果接口可用视图，带输入参数可用存储过程，表发生指定变更后自动执行可用触发器。指出调用方式和触发时机。",0,"exam:objects"],
        ["把描述拆成两条命令","Book(ID,Qty) 已有数据。增设可空整型列 FloorNo，再只给库存为正的书设置 FloorNo=2。","ALTER TABLE Book ADD FloorNo int NULL;\n在下一批次执行 UPDATE Book SET FloorNo=2 WHERE Qty>0;\n先改结构再改行。零库存或库存未知的行保留 NULL。",3,"exam:ddl","task:update"]
      ]}
    }
  },
  "network": {
    "lead": "先画通信路径，标明协议层次、单位和方向。",
    "examples": "子网、分片、TCP",
    "tags": ["协议辨析","计算与换算","地址规划","逐跳推演"],
    "groups": [["单元 1–2 · 通信与分层",[70,71]],["单元 3 · 局域网",[72]],["单元 4–6 · 地址与交付",[73,74,75]],["单元 7–8 · 传输与应用",[76,77]]],
    "units": {
      "70": {"outline":"通信路径 · 速率与时延 · 编码 · 复用","method":"画出链路和转发节点，再标每个量的单位。字节换成位后才能除以 bit/s。","drills":["m70",null,"m70c",null,null,null,"m70b",null,null,"m70c",null],"points":[
        ["通信路径与跳数","主机 A 经交换机、路由器 R1、路由器 R2、交换机到主机 B。经过几段物理链路和几台路由器？","相邻设备间共 5 段链路，经过 2 台路由器。普通二层交换机不按路由器计数。不要把每条线都当成一次三层转发。",3,"act:access","act:devices"],
        ["星形与全互连","6 台终端分别接一台中心设备要几条链路？若 6 台终端两两直连呢？","星形需要 6 条。全互连按无序对计算，6×5÷2=15 条。中心设备不计入这 6 台终端。",1,"review:n01-network-topology-switching"],
        ["发送与传播时延","1500 B 分组以 12 Mbit/s 发送，链路长 200 km，传播速度 2×10⁸ m/s。忽略排队与处理，末位到达需多久？","发送时延 1500×8÷12000000=1 ms。传播时延 200000÷(2×10⁸)=1 ms。自首位开始发送到末位到达共 2 ms。",1,"review:n03-bandwidth-delay"],
        ["码元与比特","每个码元可区分 8 种等可能状态，码元速率为 2400 波特。无额外开销时比特率是多少？","每码元携带 log₂8=3 bit。速率为 2400×3=7200 bit/s。波特表示每秒码元数。",1,"review:n04-symbol-capacity-limits"],
        ["奈奎斯特与香农","带宽 3 kHz。按理想无噪声低通信道、4 级信号算速率上限。若改问线性信噪比 15 的香农容量呢？","前者为 2×3000×log₂4=12000 bit/s。后者为 3000×log₂(1+15)=12000 bit/s。若给 dB，须先转为线性比值。",1,"review:n04-symbol-capacity-limits"],
        ["PCM 采样与量化","单声道每秒采样 8000 次，每个样本量化为 256 级。无压缩、无控制开销时码率是多少？","每个样本用 8 bit，8000×8=64000 bit/s，即 64 kbit/s。双声道同参数时再乘 2。",1,"review:n05-modulation-pcm"],
        ["介质与复用","把不同用户放在不同频段、不同固定时隙、不同光波长，分别是什么复用？","分别为频分、同步时分和波分复用。固定时隙对应用户空闲时仍可能被保留，统计时分复用按需分配。",0,"review:n05-line-coding-media","review:n06-multiplexing"],
        ["正交码片","A=(1,1,−1,−1)，B=(1,−1,1,−1)。接收序列为 (2,0,0,−2)。如何判断 A 的发送符号？","两码片向量内积为 0。接收序列与 A 的内积为 4，除以码片长度 4，得 +1。不要漏掉归一化。",1,"review:n06-cdma-chip-decoding"],
        ["偶校验与定位","数据 10110 使用偶校验，补哪一位？若海明码按题设从 1 开始编号，单错综合征按高位在左为 101，错在何处？","数据有 3 个 1，补 1。单错且综合征直接表示位号时，二进制 101 为 5，对应第 5 位。普通奇偶校验本身不能定位。",1,"review:n07-parity-crc","act:hamming-74"],
        ["逐段存储转发","A 经一路由器向 B 发送一个 8000 bit 分组，两段速率分别是 8、4 Mbit/s。忽略其他时延，路由器收齐才转发。共需多久？","第一段发送 1 ms，第二段发送 2 ms。单个分组在两段顺序发送，合计 3 ms。不能把两个速率相加后做除法。",3,"review:n01-network-topology-switching","act:path-reading"],
        ["调制与编码","同一载波分别通过改变振幅、频率、相位来区分数字符号，依次对应什么调制？与 PCM 有何区别？","依次为 ASK、FSK、PSK。调制决定信号如何携带符号。PCM 的采样、量化和编码用于把模拟信号表示成数字序列。",0,"review:n05-modulation-pcm","review:n05-line-coding-media"]
      ]},
      "71": {"outline":"封装 · 分层寻址 · IPv6 · 链路协议","method":"从应用数据往下写各层首部，经过路由器时重新标一次链路地址。","drills":["m71","m71b",null,null,"m71",null,null,"players"],"points":[
        ["层次与封装","按常用五层模型，从上到下写出用 TCP 发送应用消息的封装次序。","应用消息、TCP 报文段、IP 数据报、链路层帧、物理层比特流。接收端按相反方向逐层解封装。",0,"review:n02-layered-model-encapsulation","act:encapsulation"],
        ["端口、IP 与 MAC","不同网段两台主机经路由器通信，无地址转换。每次转发哪对地址通常会换？","每段以太网重新填写该跳的源和目的 MAC。端到端源和目的 IP 通常保持，传输层端口用于标识通信端点。TTL 会递减。",3,"exam:layers","act:headers"],
        ["单播、广播与组播","向指定一台设备、向本广播域所有设备、向已加入特定组的设备发送，分别对应什么方式？","按 IPv4 常见分类分别为单播、广播、组播。组播由组成员接收，不能把它理解成给所有主机广播。",0,"net.s14"],
        ["IPv6 固定首部","IPv6 地址长多少位？基本首部多少字节？中间路由器能否像 IPv4 一样分片？","地址长 128 位，基本首部固定 40 字节。可选信息用扩展首部表达，路由器不为其分片，必要时由源节点处理。",0,"net.s52","net.s53","net.s51"],
        ["首部与载荷长度","普通 IPv6 数据报的 Payload Length 为 100 B，其中扩展首部 16 B。整个数据报和剩余上层内容各多长？","整个数据报为 40+100=140 B。扩展首部计入载荷，扣除后上层内容为 84 B，仍可能包含传输层首部。",1,"net.s53","act:headers"],
        ["PPP 透明传输","按常见异步 PPP 字节填充规则，数据中出现帧标志 0x7E 时如何避免误判？","用转义字节 0x7D 后跟 0x5E 传递该数据字节，接收方还原。同步链路常见的是比特填充，答题看传输方式。",0,"review:n07-ppp-framing"],
        ["差错检测的能力","一组数据采用偶校验，两位同时翻转时是否一定能发现？CRC 检查余数为 0 能否证明完全无错？","两位翻转保持奇偶性，会漏检。CRC 余数为 0 只表示通过所用规则的校验，仍可能出现未被检出的差错。",0,"review:n07-parity-crc"],
        ["设备与转发依据","A 接集线器，再经交换机和路由器到另一个网段。三种设备分别主要按什么处理？","集线器在物理层重复信号。二层交换机按目的 MAC 查表，并从源 MAC 学习。路由器按目的 IP 查路由，为下一跳重新封装帧。",3,"review:n01-network-topology-switching","exam:layers"]
      ]},
      "72": {"outline":"交换表 · VLAN · 冲突域 · 帧长","method":"每收到一帧，先记源地址和入口，再查目的地址与可转发范围。","drills":["m72b","m72b","m72","m72d",null,"m72d",null],"points":[
        ["交换机自学习","同一 VLAN 内 4 口交换机初始表空。A 从 1 口发往 B，之后 B 从 3 口回复 A。两次分别转向哪几口？","先学习 A→1，未知 B，向 2、3、4 口泛洪。回复时学习 B→3，已知 A，在 1 口定向转发。假设端口均可转发。",3,"review:n08-switch-learning-vlan","exam:layers"],
        ["同端口过滤","交换表已有 B→2，目的为 B 的帧也从 2 口进入，交换机会发往其他端口吗？","不会。目的设备在来帧端口一侧，正常情况下过滤该帧。它与未知目的地址时的泛洪不同。",3,"review:n08-switch-learning-vlan"],
        ["VLAN 与广播域","一台二层交换机把接入口分成 VLAN 10 和 VLAN 20。VLAN 10 的广播帧能直接到 VLAN 20 吗？","不能。不同 VLAN 属于不同广播域。跨 VLAN 通信通常需要三层转发，普通二层转发不能直接跨越。",0,"review:n08-switch-learning-vlan"],
        ["共享介质与全双工","集线器共享以太网与全双工交换式以太网，哪种需要考虑 CSMA/CD？","半双工共享以太网可能碰撞，使用载波监听和碰撞检测。全双工点到点链路没有这种碰撞，不使用 CSMA/CD。",0,"review:n08-ethernet-csma-frame","act:shared-medium"],
        ["最短帧与时隙","10 Mbit/s 共享以太网的时隙取 512 比特时间，换算成微秒和字节。","512÷10000000 s=51.2 微秒，512 bit=64 B。标准最短帧对应从目的地址到 FCS，不含前导码与帧间间隔。",1,"review:n08-ethernet-csma-frame"],
        ["令牌与竞争","令牌环上有多台站同时想发数据，谁可以先发送？与竞争式接入有何差别？","按规则取得可用令牌的站点先发送。令牌控制轮流使用介质，竞争式接入则需按协议争用共享信道。",0,"act:shared-medium"],
        ["帧长与填充","常规无标签以太网帧，首部 14 B、FCS 4 B。上层只交来 30 B，要填充多少？","最小帧 64 B，数据和填充至少 64−14−4=46 B，需要补 16 B。不把前导码和帧间间隔计入。",1,"review:n08-ethernet-csma-frame","act:shared-medium"]
      ]},
      "73": {"outline":"IPv4 与 IPv6 · 前缀 · 地址块 · 主机数","method":"先写前缀和掩码，算出网络地址与广播地址后再判断能否分给主机。","drills":["m73",null,"m73b","m73","psubnet","vnet",null],"points":[
        ["IPv4 写法与历史分类","172.20.3.8 共多少位？按历史分类属于哪一类？若题目已给 /20，以什么为准？","IPv4 为 32 位，点分十进制每段 0 到 255。首段 172 在历史 B 类范围内。显式给出 /20 时按该前缀计算，不能套用默认 /16。",0,"net.s13","net.s11","net.s16","review:n09-ipv4-addressing"],
        ["私有与回送","判断 172.15.1.1、172.31.1.1、127.0.0.1 的用途。172 开头都属于私有地址吗？","172.16.0.0/12 覆盖第二段 16 到 31，所以前两个中仅 172.31.1.1 属于该私有范围。127.0.0.1 是本机回送地址。",0,"net.s12","net.s15"],
        ["掩码与前缀","/20 对应哪个点分十进制掩码？有多少主机位？","前 16 位全为 1，第三段前 4 位为 1，即 11110000=240。掩码为 255.255.240.0，主机位 32−20=12。",1,"net.s24","net.s21","exam:bits"],
        ["按位与求网络地址","求 172.24.53.190/20 的网络地址，写出关键字节的运算。","53 的二进制为 00110101，与 11110000 按位与得 00110000，即 48。第四段清零，网络为 172.24.48.0/20。",1,"net.s22","net.s26","act:subnet"],
        ["广播地址与可用范围","普通广播子网 192.0.2.154/26 的网络、广播、可用范围和可用主机数分别是什么？","每块 64 个地址，154 落在 128 到 191。网络 192.0.2.128，广播 192.0.2.191，可用 .129 到 .190，共 62 个。",2,"net.s23","net.s25","net.s27","exam:subnet"],
        ["同一子网判断","192.0.2.126/26 与 192.0.2.129/26 是否同一网络？只差 3 个地址够不够判断？","不够。两者按位与后网络分别为 192.0.2.64 和 192.0.2.128，跨过了 /26 的边界。",2,"net.s22","review:n09-subnet-cidr"],
        ["IPv6 地址压缩","把 2001:0db8:0000:0000:0001:0000:0000:0002 按最短规范压缩。","写成 2001:db8::1:0:0:2。每段先去前导零，连续零组最长并列时取左边，只能用一次双冒号。",0,"review:n10-ipv6-header-addresses"]
      ]},
      "74": {"outline":"等长划分 · VLSM · 聚合 · 路由匹配","method":"圈出题设保留规则。按块大小对齐网络边界，检查地址既不重叠也不越界。","drills":["m74b","pprefix","wvlsm",null,"m74b","m74",null,"m74b"],"points":[
        ["借位与等长划分","把 192.0.2.0/24 等分为 4 个子网，允许全零和全一子网号。写出前缀与各网络末段。","借 2 位得到 /26，每块 64 个地址。网络末段为 0、64、128、192。每块普通可用主机 62 台。",2,"net.s35","net.s31","net.s37"],
        ["按主机数反推前缀","一个普通广播子网至少容纳 63 个主机地址，能用 /26 吗？选最小可容纳的地址块。","/26 只有 64−2=62 个可用地址。要 7 位主机位，故用 /25，可用 126 个地址。",2,"net.s39","review:n09-vlsm-point-to-point"],
        ["不等长子网划分","从 192.0.2.0/24 起，按从大到小连续分给需 100、50、20 个主机地址的部门。写出三个最小子网。","按普通广播子网分配，分别为 192.0.2.0/25、192.0.2.128/26、192.0.2.192/27。范围到 .223，下一个空地址为 .224。",2,"net.s32","net.s38","net.s36","lab"],
        ["特殊口径与 /31","传统题明确要求去掉全零和全一子网号，借 3 位得几网？支持 /31 的 IPv4 点对点链路能用几端？","前者按指定约定为 2³−2=6 个子网。后者按点对点特殊规则，两地址都作端点，不能套普通广播子网减二公式。",2,"net.s33","net.s34"],
        ["精确路由聚合","192.0.2.0/25 和 192.0.2.128/25 能否合成一个前缀？只看相邻够吗？","两块等长且对齐同一个 /24，精确聚合为 192.0.2.0/24。还须检查共同前缀与整块边界，不能多覆盖其他网络。",2,"net.s61","review:n09-route-aggregation-match"],
        ["最长前缀匹配","路由表有默认路由、192.0.2.0/24 走 A 和 192.0.2.128/25 走 B。目标 192.0.2.170 走哪条？","三条都匹配，/25 前缀最长，走 B。先检查是否匹配，再比较长度，默认路由留给没有更具体匹配的目的地。",3,"review:n09-route-aggregation-match","review:n11-routing-table"],
        ["RIP 距离更新","按每跳代价 1，邻居通告到目标距离为 3，经它的候选距离是多少？若邻居通告 15 呢？","接收方加一，候选为 4。15 加一得到 16，在 RIP 中表示不可达。是否替换当前路由还要看原距离和下一跳。",3,"review:n11-rip-distance-vector"],
        ["能否无损合并","192.0.2.64/26 与 192.0.2.128/26 相邻，能只用一个 /25 精确表示吗？","不能。目标范围是 .64 到 .191，而 /25 边界只能从 .0 或 .128 开始。共同前缀为 /24，会多覆盖两端各 64 个地址。",2,"exam:prefix","review:n09-subnet-cidr","net.s23","act:cidr"]
      ]},
      "75": {"outline":"IPv4 首部 · MTU · 偏移量 · ARP","method":"先分清题目给的是总长还是数据长。分片表逐列写数据长、总长、偏移与 MF。","drills":["m75","m75","wfrag",null,null,"m75b"],"points":[
        ["首部长度与载荷","IPv4 的 IHL 为 6，总长为 2024 B，数据部分有多少字节？","IHL 的单位为 4 B，首部 6×4=24 B。数据长为 2024−24=2000 B，不能默认首部一定是 20 B。",1,"net.s41","act:headers"],
        ["非末片对齐","允许 IPv4 分片，MTU 为 1000 B，每片首部均为 20 B，非末片最多装多少数据？","上限 980 B。非末片数据长度取不超过它的最大 8 的倍数，即 122×8=976 B。该片总长 996 B。",1,"net.s41","net.s42"],
        ["完整分片表","IPv4 总长 4000 B，每片首部 20 B，MTU 为 1500 B，DF=0。按尽量装满分片，写总长、偏移和 MF。","原数据长 3980 B，分为 1480、1480、1020 B。总长依次 1500、1500、1040 B。片偏移为 0、185、370，MF 依次为 1、1、0。",1,"net.s43","review:n10-ipv4-fragmentation","act:fragments"],
        ["跨网段 ARP","主机 192.0.2.10/24 向 198.51.100.8 发包，下一跳为 192.0.2.1。缓存为空，先查谁的 MAC？","先查同链路下一跳 192.0.2.1 的 MAC。发出的以太网帧目的地址是网关 MAC，IP 数据报目的仍是 198.51.100.8。",3,"review:n11-arp-forwarding","review:n11-routing-table"],
        ["禁止分片的情形","IPv4 数据报大于下一跳 MTU 且 DF=1，普通路由器如何处理？","不能继续分片，应丢弃该报文。符合差错报告条件时，向源主机返回需要分片但 DF 已置位的 ICMP 差错信息。",0,"review:n11-icmp"],
        ["从偏移倒推范围","最后一片偏移字段为 185，片内数据 500 B。原数据按 0 开始编号，这片的起止编号及原数据总长是多少？","起点 185×8=1480，终点 1480+500−1=1979。它是末片，原数据共 1980 B，不含首部。末片数据可不为 8 的倍数。",1,"net.s43","review:n10-ipv4-fragmentation"]
      ]},
      "76": {"outline":"TCP 与 UDP · 首部 · 握手 · 累计确认","method":"分两行跟踪两个方向的字节流，确认号写对方下一段期望的第一个字节号。","drills":["m76b",null,"m76","m76","m76"],"points":[
        ["协议与服务","在 TCP 与 UDP 中，有序可靠字节流和保留独立报文边界分别是哪种服务的特点？","TCP 提供可靠有序字节流，不保留应用写入边界。UDP 保留数据报边界，本身不保证按序可靠交付。",0,"exam:protocol","act:udp"],
        ["首部长度","TCP 数据偏移字段为 8，TCP 段总长 132 B，应用数据有多长？总长相同的普通 UDP 数据报呢？","TCP 首部为 8×4=32 B，数据 100 B。UDP 首部固定 8 B，数据为 124 B。这里的总长不含 IP 首部。",1,"act:tcp-or-udp"],
        ["三次握手","双方初始序号分别为 100、700，不携带应用数据。第二、三次握手的序号与确认号各是多少？","第二次为服务器 SYN+ACK，seq=700、ack=101。第三次为客户端 ACK，seq=101、ack=701。每个 SYN 占用一个序号。",3,"act:tcp"],
        ["累计确认遇到缺口","接收方下一期待序号是 501，先收到并缓存 601 到 700，再收到 501 到 600。两次累计确认号分别是多少？","先回 501，因首段仍缺。缺口补齐且后段已缓存后，连续收到 700，回 701。不要把最高已收序号当成确认号。",1,"act:tcp"],
        ["数据与 FIN","一段从序号 900 开始，带 50 B 数据和 FIN，之前无缺口。对方完全收到后确认号是多少？","数据覆盖 900 到 949，FIN 另占一个序号 950，故 ack=951。纯 ACK 不消耗序号。",3,"act:tcp","mix"]
      ]},
      "77": {"outline":"地址配置 · DNS · Web · 邮件","method":"按访问顺序画出依赖关系。标明缓存命中后可能省略哪一步。","drills":["m77","m77","m77","m77b",null,null],"points":[
        ["DHCP 初次租用","新主机尚未取得 IPv4 配置，常见的首次租用四步按什么顺序？","Discover 寻找服务器，Offer 提供候选，Request 表示选择，ACK 确认租约。续租不必完整重复四步。",3,"act:dhcp"],
        ["DNS 记录类型","查主机的 IPv4、IPv6 和域的邮件交换服务器，分别看什么记录？","A 记录对应 IPv4，AAAA 对应 IPv6，MX 指向邮件交换服务器名称。还可能需要继续查该名称的地址。",0,"act:dns"],
        ["从网址到页面","全新连接、无相关缓存，访问基于 TCP 的 HTTPS 页面。DNS、TCP、TLS 与 HTTP 的常见次序是什么？","先解析主机名，再建立 TCP 连接，完成 TLS 握手后发出 HTTP 请求，取得响应再解析页面。缓存和连接复用会改变步骤。",3,"act:http","mix"],
        ["URL 与端口","https://example.org:8443/docs/a.html 中主机名、端口、路径是什么？省略端口时使用什么值？","主机名 example.org，端口 8443，路径 /docs/a.html。HTTPS 默认端口是 443，HTTP 默认端口是 80。",0,"exam:protocol","act:http"],
        ["发送与接收邮件","客户端提交邮件、服务器间转发、客户端同步收件箱，各常用什么协议？","前两项通常使用 SMTP。同步收件箱可用 IMAP，下载邮件还可用 POP3。不要把 Web 邮箱的浏览器访问协议与邮件转发协议混在一起。",0,"act:dns-mail"],
        ["已知 IP 仍打不开","域名已解析，目标在外网。本机有默认路由，下一跳的 MAC 尚未知。发出第一个 IPv4 以太网帧前还缺哪一步？","在直连网络中通过 ARP 查下一跳网关的 MAC，再封装承载 IP 的帧。DNS 解决名字与地址的对应，不能代替本链路地址解析。",3,"review:n11-arp-forwarding","act:dns"]
      ]}
    }
  },
  "web_design": {
    "lead": "先画结构和尺寸，再写 HTML 与 CSS，最后预览核对。",
    "examples": "路径、表单、盒模型",
    "tags": ["结构与语义","补全代码","样式与尺寸","布局与排错"],
    "groups": [["单元 1–2 · 文档与表格",[80,81]],["单元 3 · 表单与提交",[82]],["单元 4–5 · 样式与尺寸",[83,84]],["单元 6 与综合实作 · 复原页面",[85,86]]],
    "units": {
      "80": {"outline":"文档结构 · 路径与锚点 · 图片 · 媒体","method":"先画文件目录，再画标签嵌套。路径从引用它的文件出发，预览时检查资源和替代文字。","drills":["m80b","m80b",null,null,"m80","ppaths","m80","m80","m80b"],"points":[
        ["页面、站点与制作顺序","要做一个首页可进入两个栏目页的小站，动手前画哪两张图？在哪里检查结果？","先画首页与栏目页的导航关系，再画单页的内容结构。用编辑器按目录保存文件，浏览器从首页逐个点进栏目并返回。",0,"web.concepts","web.process","web.tools","web.layers"],
        ["最小文档结构","写出中文 HTML5 页面骨架，标题栏显示“课程”，正文有一级标题“目录”。","<!doctype html>\n<html lang=\"zh-CN\"><head>\n<meta charset=\"utf-8\"><title>课程</title>\n</head><body><h1>目录</h1></body></html>",1,"web.s21","web.s22","web.html.editors","web.s23","web.s24"],
        ["标题与字符实体","写出二级标题“示例”和一个段落，在段落中原样显示 <em>，不要让它成为标签。","<h2>示例</h2><p>&lt;em&gt;</p>\n标题体现层级，段落承载正文。要显示尖括号，可用字符实体。",0,"web.html.headings","web.html.paragraphs","web.html.formatting","web.html.entities"],
        ["语义与嵌套","页头、主导航、主要内容和页尾分别适合什么元素？为什么 <p><div>内容</div></p> 不可靠？","可用 header、nav、main、footer。段落中不应嵌套 div，浏览器会提前结束 p。用 div 等容器包住段落。",2,"web.s22b","web.html.blocks","web.html5.new_elements","web.html5.semantic"],
        ["相对路径","pages/news.html 引用同一站点根下 images/a.png，再链接回根下 index.html。写出两个元素。","<img src=\"../images/a.png\" alt=\"新闻配图\">\n<a href=\"../index.html\">首页</a>\n先从 pages 返回上一级，再找目标。",1,"web.html.url","web.html.links","web.html.images","review:html-links-paths","exam:paths"],
        ["页内锚点","单击“查看费用”跳到同页的“收费标准”，怎样让链接和目标对应？","<a href=\"#fees\">查看费用</a>\n<h2 id=\"fees\">收费标准</h2>\n片段名须与唯一 id 匹配。跨页时在井号前写目标文件路径。",1,"web.html.links","review:html-links-paths"],
        ["嵌入页面与检查","用 iframe 显示同目录的 map.html，给它可识别的标题。空白时先检查什么？","<iframe src=\"map.html\" title=\"校区地图\"></iframe>\n先从当前文档位置核对路径，再确认目标可打开且允许嵌入。不要把独立文档当成本页的子标签。",3,"web.html.iframes","web.html5.browsers","act:tree"],
        ["音视频来源","同目录有 lesson.mp4 和 note.mp3。怎样给视频和音频提供原生播放控件？","<video controls src=\"lesson.mp4\"></video>\n<audio controls src=\"note.mp3\"></audio>\n若使用多个 source，可按格式提供候选，并检查浏览器能否解码。",1,"web.html5.media","web.html5.video","web.html5.audio"],
        ["移动端视口","手机访问时整页缩得很小，明明写了窄屏媒体查询却没有触发。文档头应检查什么？","检查 head 中的视口声明。\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n再确认媒体查询条件和样式加载，不要禁止用户缩放。",3,"web.s23","review:html-meta-refresh"]
      ]},
      "81": {"outline":"有序与无序列表 · 行列网格 · 跨行跨列","method":"先画网格，划掉被上方或左方占用的格子，再数每行该写几个单元格。","drills":["m81b","m81b","m81","m81",null,"m81"],"points":[
        ["列表选择与嵌套","按顺序列注册步骤，每一步又有无序提示。外层和内层分别用什么，提示写在哪里？","外层用 ol，内层用 ul，各项用 li。提示列表放在相应步骤的 li 内部，不要把 ul 和 li 并排写成 ol 的直接子元素。",0,"web.html.lists","review:html-nested-lists"],
        ["列表编号续排","写出从 3 开始编号的两项列表，依次为“预览”“提交”。","<ol start=\"3\"><li>预览</li><li>提交</li></ol>\n第一项显示 3，第二项显示 4。数字是列表顺序，外观可另用 CSS 设置。",1,"web.html.lists","web.css.list"],
        ["表格标题与表头","写一个标题为“成绩”的两列表格，表头为姓名和分数，一行数据为林、90。","<table><caption>成绩</caption>\n<tr><th scope=\"col\">姓名</th><th scope=\"col\">分数</th></tr>\n<tr><td>林</td><td>90</td></tr></table>",1,"web.html.tables","review:html-table-structure"],
        ["rowspan 与 colspan","3 列 2 行的表格，第一行首格跨两行，右侧两格合并。两行各写几个单元格元素？","第一行 2 个，分别用 rowspan=\"2\"、colspan=\"2\"。第二行 2 个，因为左侧已经有跨行单元格占位。",2,"web.html.tables","act:span-check"],
        ["边框重叠","相邻单元格各画了一条边，看起来像双线。怎样做成共享的单线网格？","table { border-collapse: collapse; }\nth, td { border: 1px solid #333; }\n先让相邻边框合并，再检查边框宽度和颜色。",3,"review:html-table-structure","review:html-table-borders"],
        ["按网格手写表格","两行三列。第一行的 A 跨两行，B 占右侧两列。第二行剩下的两格为 C、D。写表格代码。","<table>\n<tr><td rowspan=\"2\">A</td><td colspan=\"2\">B</td></tr>\n<tr><td>C</td><td>D</td></tr>\n</table>\n第二行开头不能再给 A 补一个空格子。",1,"web.html.tables","act:span-check"]
      ]},
      "82": {"outline":"表单归属 · 控件 · 提交值 · 验证","method":"把将要提交的内容逐项写成 name=value。再从控件归属、选中与禁用状态逐项核对。","drills":["m82","pform","m82b","vhtml","m82",null,"vhtml","m82","wform"],"points":[
        ["表单的提交目标","<form action=\"find.html\" method=\"get\"> 中只有文本框 name=\"q\"，值是 css。提交到哪里？","在普通 GET 提交下，目标为 find.html?q=css。action 指目的地址，method 决定发送方式。此例没有其他成功控件。",0,"web.html.forms","web.html5.form_attrs","review:form-structure-ownership"],
        ["标签与提交名","写一个带“学号”标签的文本框，单击标签能聚焦，提交键名是 sid。","<label for=\"stu\">学号</label>\n<input id=\"stu\" name=\"sid\" type=\"text\">\nfor 对应 id，提交用 name，保留前导零时适合用文本框。",1,"web.html5.input_types","review:form-label-name-id","exam:form"],
        ["单选分组","用两个原生单选框表示甲、乙，属于同一表单，默认选乙，提交 team=B。","<label><input type=\"radio\" name=\"team\" value=\"A\">甲</label>\n<label><input type=\"radio\" name=\"team\" value=\"B\" checked>乙</label>",1,"web.html5.input_types","review:form-label-name-id"],
        ["表单外控件","<form id=\"reg\"></form> 后有 <input name=\"city\" value=\"BJ\">。怎样让它随该表单提交？","给 input 添加 form=\"reg\"。form 引用目标表单的 id。只有视觉上相邻，控件不会自动属于前一个表单。",0,"web.class.forms","exam:form","act:form-event"],
        ["下拉选项的值","<select name=\"dept\"><option value=\"CS\" selected>计算机</option></select> 提交什么？如何分组展示多个选项？","提交 dept=CS。可用带 label 属性的 optgroup 包裹同类 option。显示文本与实际 value 可以不同。",2,"web.html5.form_elements","review:form-select-optgroup"],
        ["输入建议与限制","datalist 能强制只能从候选中选吗？要提供 0 到 100 每次 5 的滑块怎样写？","datalist 主要给出建议，并不限制为候选集。滑块可写 <input type=\"range\" name=\"n\" min=\"0\" max=\"100\" step=\"5\">。",0,"web.class.widgets","review:form-input-controls"],
        ["追查漏交字段","同一表单中有带 name 的 disabled 文本框、readonly 文本框、未勾选复选框。普通提交会包含哪些？","只包含只读文本框的值。禁用控件和未勾选的复选框不提交。只读与禁用的行为不同。",3,"web.html.cheatsheet","web.html.summary","web.html.quiz","exam:form"],
        ["按钮默认行为","表单里的“显示帮助”按钮点击后意外提交。怎样避免？重置按钮是否清空一切？","用 <button type=\"button\">显示帮助</button>。表单内普通 button 未写类型时通常会提交。reset 恢复初始值，不保证清空。",3,"web.html5.form_attrs","review:form-submit-buttons"],
        ["独立编写表单","向同目录 join.html 以 POST 提交邮箱，字段名 email，必填。要有能点击聚焦的标签和明确的提交按钮。","<form action=\"join.html\" method=\"post\">\n<label for=\"mail\">邮箱</label>\n<input type=\"email\" id=\"mail\" name=\"email\" required>\n<button type=\"submit\">报名</button>\n</form>\n检查空值和错误格式会被拦下，实际接收需要服务端支持。",1,"web.html.forms","web.html5.input_types","web.html5.form_attrs"]
      ]},
      "83": {"outline":"层叠顺序 · 选择器 · 伪类 · 背景与颜色","method":"先圈被选中的元素。仅在来源、层、重要性等条件相同时再比较选择器权重和顺序。","drills":[null,"m83","m83b","m83b",null,null,"m83b",null,"m83"],"points":[
        ["CSS 语法与引入","把同目录 theme.css 引入页面，并在文件中写一条让所有段落文字变蓝的规则。","在 head 中写 <link rel=\"stylesheet\" href=\"theme.css\">。样式表中写 p { color: blue; }。内部样式用 style 元素，行内样式用 style 属性。",1,"web.css.intro","web.css.syntax","web.html.css_inline","web.css.howto","review:css-syntax-stylesheets"],
        ["优先级与继承","父元素 #box 上设置 color:red，子段落上有 p {color:blue}。同一普通作者样式下段落是什么颜色？","蓝色。子元素有直接声明，就不需要继承父元素的红色。不能把父元素 ID 的权重拿来和子元素选择器直接比较。",2,"web.css.selectors","act:cascade"],
        ["后代、子代与属性","只选择 .nav 的直接子元素中，具有 href 属性的 a。若改为空格，范围怎样变化？",".nav > a[href]。改成 .nav a[href] 后，所有层级中匹配的后代链接都可以被选中。",1,"web.css.selectors","web.css.combinators","web.css.attr_sel"],
        ["伪类与排除",".list > li:not(.off):first-child 选谁？如果第一个子元素恰是 .off 呢？","必须同时是直接子项、首个子元素、li 且没有 off 类。若首项是 .off，不会自动改选下一项。",2,"web.css.pseudo","web.class.selectors","review:css-pseudo-classes"],
        ["链接状态","为有地址的链接写悬停和键盘焦点下划线规则。同等优先级下常见四种链接伪类按什么顺序写？","a:hover, a:focus-visible { text-decoration: underline; }\n常见顺序为 :link、:visited、:hover、:active，避免后写的规则盖住交互状态。",1,"web.css.link","web.class.css","review:html-links-paths"],
        ["颜色与背景","#f00 对应哪个 RGB 值？背景色半透明但文字不变，怎样写？","#f00 等价于 #ff0000，即 rgb(255,0,0)。可写 background-color:rgba(255,0,0,.5);。给父盒设置 opacity 会连同文字一起变淡。",2,"web.html.colors","web.css.colors","web.css.background","web.css.gradients"],
        ["限制样式作用域","只去掉 .menu 内 ul 的项目符号，并只给 .signup 内文本框加 1px 实线边框。",".menu ul { list-style: none; }\n.signup input[type=\"text\"] { border: 1px solid #333; }\n显式属性选择器不会匹配省略 type 属性的 input。",1,"web.class.css","web.css.list","web.css.table","web.css.form"],
        ["片段目标与渐变","单击 <a href=\"#news\">新闻</a> 后，只给目标区块添加从左到右白到蓝的渐变。写出目标和 CSS。","<section id=\"news\">新闻内容</section>\n#news:target { background:linear-gradient(to right, white, blue); }\n片段应与 id 一致，:target 匹配当前目标。",1,"web.class.selectors","web.css.gradients","review:html-links-paths"],
        ["直接声明的权重","同一普通样式表先写 #box p { color:red; }，后写 .card p { color:blue; }。若段落同时匹配，颜色是什么？","红色。两个规则都直接匹配 p，前者含一个 ID，优先级高于含一个类的后者。优先级相同时才继续比较源码先后。",2,"web.css.selectors","act:cascade"]
      ]},
      "84": {"outline":"内容盒与边框盒 · 边距 · 字体 · 文本溢出","method":"按内容、内边距、边框、外边距逐层画框，区分边框盒宽度和横向总占用。","drills":["pbox","m84","m84b",null,null,null],"points":[
        ["content-box 总占宽","元素 width:200px，左右 padding 各 12px，边框各 2px，左右 margin 各 8px。默认内容盒模型下边框盒和总占宽分别是多少？","边框盒宽 200+24+4=228px。横向总占宽再加两侧外边距 16px，得 244px。假定普通布局，没有压缩。",2,"web.css.box","web.css.padding","web.css.border","web.css.margin","exam:box"],
        ["border-box 反推","width:200px，box-sizing:border-box，左右 padding 各 12px、边框各 2px。求内容宽。改用圆角会额外占宽吗？","内容宽为 200−24−4=172px。border-radius 改变边缘形状，不额外增加盒子布局宽度。",2,"web.css.box","web.css.border_radius","act:box"],
        ["em 与 rem","根字号 16px，父字号 20px，子元素 font-size:1.5em，padding-left:1em。子字号、左内边距和 2rem 分别多大？","子字号按父字号算，得 30px。padding-left 的 em 以子元素自身字号算，也是 30px。2rem 为 32px。",2,"web.css.font","web.css.text"],
        ["单行省略号","一个已有固定宽度的块级标题，如何让超长内容保持单行并显示省略号？","white-space: nowrap;\noverflow: hidden;\ntext-overflow: ellipsis;\n先确认文字确实超出可用宽度，单独设置省略号不够。",1,"web.class.text","review:css-text-formatting"],
        ["垂直外边距","普通文档流中两个相邻块的上下正外边距为 20px 和 12px。若满足外边距折叠条件，间距以及改成纵向 flex 后的间距分别是多少？","发生折叠时取较大值 20px。纵向 flex 项之间不折叠，若无额外间隔且不压缩则为 32px。",3,"web.css.margin","act:box"],
        ["盒模型规则没生效","只写 * { box-sizing:border-box; }，伪元素 ::before 的宽度仍算错。如何把前后伪元素也纳入？","*, *::before, *::after { box-sizing:border-box; }\n通用选择器本身不直接选择伪元素，box-sizing 默认也不继承。",3,"web.css.box","web.css.selectors"]
      ]},
      "85": {"outline":"定位参照 · 浮动 · 弹性布局 · 媒体查询","method":"先标出包含块和正常流位置。看主轴方向，再判断占位、遮挡与换行。","drills":[null,"m85b",null,"pflex",null,"m85b",null,null,"m85b"],"points":[
        ["隐藏与占位","display:none、visibility:hidden、opacity:0 对默认占位有什么影响？","display:none 不生成布局盒。后两者通常保留原位。opacity:0 仍可能响应点击，透明不等于无法操作。",0,"web.css.display","web.css.position"],
        ["定位参照","给卡片右上角加角标，要求只相对卡片定位且不挤开标题，怎样写？",".card { position: relative; }\n.badge { position: absolute; top: 0; right: 0; }\n角标脱离正常流，检查最近定位祖先是卡片。",3,"web.css.position","act:position"],
        ["浮动与父盒高度","父盒只有浮动子元素，高度自动时包不住内容。给出一种不裁剪内容的办法。","在父盒设置 display:flow-root; 建立新的块格式化上下文，将浮动计入自动高度。也可在末尾使用清除浮动的伪元素。",3,"web.css.float","act:position"],
        ["Flex 主轴与交叉轴","水平书写，容器 flex-direction:column。要让单列项目整体垂直居中并水平居中，怎样写？","容器有足够高度时，用 display:flex; flex-direction:column; justify-content:center; align-items:center;。此时主轴是纵向。",2,"web.css.align","web.css.flexbox","exam:flex","act:layout"],
        ["媒体查询与列数","宽屏三列，视口宽度 600px 及以下改一列，写 Grid 规则。",".grid { display:grid; grid-template-columns:repeat(3,1fr); }\n@media (max-width:600px) { .grid { grid-template-columns:1fr; } }\n在 599、600、601px 比较。",3,"web.css.layout","web.css.mediaq","act:layout"],
        ["遮挡与键盘访问","下拉菜单只写 :hover 且被相邻卡片压住。除增大菜单自身 z-index 外还查什么？","检查祖先的层叠上下文、定位和溢出裁剪。可用 :focus-within 支持键盘进入菜单，触屏还需有可点击的展开方式。",3,"web.css.navbar","web.css.dropdown","web.css.tooltip","act:z-layers"],
        ["变换、过渡与动画","移入时平滑向右移动 8px，和无需交互重复播放的动作，分别选什么？","前者用 transform:translateX(8px) 配合 transition，后者用 @keyframes 与 animation。变换视觉位置通常不会让相邻项目重新排版。",0,"web.css.transform","web.css.transition","web.css.animation","act:motion"],
        ["盒子与文字居中","普通流中父盒内容宽 800px，子块边框盒宽 500px。如何让子块水平居中，并让其内部文字也居中？","子块设置 margin-left:auto; margin-right:auto;，左右各得 150px。再给子块设置 text-align:center; 让行内文字居中。两步作用对象不同。",2,"web.css.align","review:css-alignment-layout","web.css.box"],
        ["相对定位仍占位","一行有 A、B 两个相邻盒子。给 A 设置 position:relative; left:20px;。它与 B 的原布局位置怎样变化？","A 相对原位置向右偏移 20px，原来的空间保留。B 的布局位置不变，可能与偏移后的 A 重叠。",3,"web.css.position","act:position"]
      ]},
      "86": {"outline":"读图分区 · 栅格计算 · 窄屏换行 · 成品验收","method":"先按图标出区域和间距。独立写完 HTML 与 CSS，再用同一视口宽度叠对边界。","drills":["wlayout","wlayout","m86","m86","m86b","wlayout"],"points":[
        ["按内容拆分结构","样图从上到下是站名、导航、主内容和版权区。主内容左侧文章，右侧是相关链接。先写结构。","<header>站名</header><nav>导航</nav>\n<main><article>文章</article>\n<aside>相关链接</aside></main>\n<footer>版权</footer>\n先保持阅读顺序，再处理并排布局。",3,"web.html.layouts","web.css.layout","act:grid-measure"],
        ["根据间距反算宽度","可用内容宽 960px，4 张等宽卡片，相邻 gap 为 16px，无外边距。每张边框盒多宽？","4 张只有 3 个间隔。每张宽 (960−3×16)÷4=228px。按 border-box 设置时，内边距和边框包含在这 228px 中。",2,"web.css.box","act:box"],
        ["窄屏多出横向滚动","横向 flex 行中两项都写 width:50%，不允许收缩，中间还有 20px 间距。如何让两项等宽且放得下？","每项改用 flex:0 0 calc((100% - 20px) / 2);，并用 border-box，排除额外外边距和最小宽度限制。也可用两条 minmax(0,1fr) 网格轨道。",3,"web.css.mediaq","web.css.flexbox","act:layout","lab"],
        ["反查定位和断点","宽屏角标位置正确，窄屏跑到页面右上角。检查哪些规则，怎样复测？","在断点两侧检查卡片是否仍为定位祖先、角标的 top/right 是否被覆盖、父容器是否移位。恢复参照后在临界值两侧及临界值重测。",3,"web.css.position","act:grid-width"],
        ["交卷前核对成品","题目要求主页、图片和独立样式表。本人电脑显示正常，复制到另一个目录后图片消失，先查什么？","按题设文件名和相对目录重开主页。检查图片是否打包、文件名大小写和相对路径。CSS 的 url() 从样式表位置解析，最后复测导航和窄屏。",3,"web.html.layouts","mix"],
        ["按两种宽度交付","写一个 .pair 容器，左图右文，列宽按 1:2 分配，列间隔 16px。视口不超过 640px 时按原顺序变为一列，图片不能撑出列。",".pair { display:grid; gap:16px;\n  grid-template-columns:minmax(0,1fr) minmax(0,2fr); }\n.pair img { display:block; max-width:100%; height:auto; }\n@media (max-width:640px) {\n  .pair { grid-template-columns:minmax(0,1fr); }\n}\n分别在 640px、641px 看列数，再试一张大图。",3,"web.css.layout","web.css.mediaq","act:grid-measure"]
      ]}
    }
  }
};
