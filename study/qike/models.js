/* Small, offline manipulatives for the worked examples in the handbook. */
(()=>{
'use strict';
const h=(tag,props={},...kids)=>{
 const n=document.createElement(tag);
 for(const [key,val] of Object.entries(props))if(key.startsWith('on'))n.addEventListener(key.slice(2),val);else n.setAttribute(key,val);
 n.append(...kids.flat(Infinity).filter(k=>k!==undefined&&k!==null));return n;
};
const btn=(s,f)=>h('button',{type:'button',class:'btn plain',onclick:f},s);
const range=(title,start,end,v,step,f)=>{
 const o=h('output',{},String(v));
 return h('label',{class:'model-range'},h('span',{},title),h('input',{type:'range',min:start,max:end,value:v,step,oninput:e=>{o.value=e.target.value;f(+e.target.value)}}),o);
};
const tools=(...xs)=>h('div',{class:'model-tools'},xs);
const live=()=>h('div',{class:'model-live','aria-live':'polite'});
const num=x=>Number(x.toFixed(3));
const modelGraphic=(title,w,height,body)=>{
 const fig=h('div',{class:'model-svg'});
 // Only closed, internal geometry and numeric inputs are accepted here.
 fig.innerHTML=`<svg viewBox="0 0 ${w} ${height}" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
 return fig;
};
const axis=(x,y,b,v)=>`<path d="M${x} ${y}H${b} M${v} 22V${y+12}" fill="none" stroke="#766f5d" stroke-width="1.3"/>`;
function domain(){
 let x=0.5;const v=live();
 const draw=()=>{
  const a=Math.abs(x)>0,b=1-x*x>0;
  const test=(ok,txt)=>h('div',{class:ok?'pass':'fail'},ok?'✓  ':'×  ',txt);
  const pos=t=>225+t*122;
  const leg=(y,start,end)=>`<path d="M${pos(start)} ${y}H${pos(end)}" stroke="#14776b" stroke-width="6"/>`;
  const ring=(q,y)=>`<circle cx="${pos(q)}" cy="${y}" r="6" fill="#ffffff" stroke="#14776b" stroke-width="3"/>`;
  const gfx=`<g fill="#174d46" font-size="16"><text x="24" y="27">f(x) = ln|x| / √(1−x²)</text>
   <path d="M23 74H427 M23 118H427 M23 162H427" stroke="#b4b09c"/>
   <text x="24" y="63">|x| &gt; 0</text>${leg(74,-1.62,1.62)}${ring(0,74)}
   <text x="24" y="107">1−x² &gt; 0</text>${leg(118,-1,1)}${ring(-1,118)}${ring(1,118)}
   <text x="24" y="151">交集</text>${leg(162,-1,1)}${[-1,0,1].map(q=>ring(q,162)+`<text text-anchor="middle" x="${pos(q)}" y="190">${q}</text>`).join('')}
   <path d="M${pos(x)} 41V172" stroke="#b33a26" stroke-dasharray="5 4" stroke-width="2"/>
   <circle fill="#b33a26" cx="${pos(x)}" cy="41" r="4"/></g>`;
  v.replaceChildren(modelGraphic('在数轴上叠加对数与分母的限制',450,198,gfx),h('div',{class:'model-pair'},test(a,'对数真数为 '+num(Math.abs(x))),test(b,'根号内为 '+num(1-x*x))),h('p',{class:'model-result'},a&&b?'两个条件都成立，x 可以代入。':'至少一个条件不成立，这个 x 要排除。','  取值范围为 (−1, 0) ∪ (0, 1)。'));
 };draw();
 const slider=range('输入 x',-1.5,1.5,x,.25,n=>{x=n;draw()});
 const setFromPoint=e=>{
   const svg=v.querySelector('svg'),rect=svg.getBoundingClientRect();
   if(rect.width<1)return;
   x=Math.max(-1.5,Math.min(1.5,Math.round(((e.clientX-rect.left)*450/rect.width-225)/122*4)/4));
   slider.querySelector('input').value=x;slider.querySelector('output').value=x;
   draw();
 };
 let moving=null;
 v.addEventListener('pointerdown',e=>{if(e.button!==0||!e.target.closest('svg'))return;moving=e.pointerId;v.setPointerCapture(e.pointerId);setFromPoint(e)});
 v.addEventListener('pointermove',e=>{if(moving===e.pointerId)setFromPoint(e)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(k=>v.addEventListener(k,()=>{moving=null}));
 return [v,slider];
}
function rotation(){
 let b=1,t=.65;const v=live();
 const draw=()=>{
  let end=40+92*b,top=152-60*b,x=40+92*b*t,r=b*t*60;
  const R=60*b,rx=Math.max(1,R*.2),rx2=Math.max(1,r*.2);
  const g=`<g font-size="15" fill="#174d46">${axis(18,152,244,40)}
   <path d="M40 152 L${end} ${top}V152Z" fill="#b1d6c9" stroke="#177367" stroke-width="2"/>
   <path d="M${x} 152V${152-r}" stroke="#bc4526" stroke-width="4"/>
   <text x="40" y="18">平面区域　y = x</text><text x="24" y="171">0</text>
   <text x="${end}" y="172" text-anchor="middle">b</text><text x="234" y="171">x</text>
   <text x="${x}" y="${142-r}" text-anchor="middle" fill="#9b3d25">r</text>
   <text x="292" y="18">绕 x 轴旋转</text>
   <g transform="translate(258,18) scale(.88,.72)">
   <path d="M16 156L${end-24} ${156-R}V${156+R}Z" stroke="#146956" stroke-width="2" fill="#c1dcd2"/>
   <ellipse cx="${end-24}" cy="156" rx="${rx}" ry="${R}" fill="#8ebcab" stroke="#146956" stroke-width="2"/>
   <ellipse cx="${x-24}" cy="156" rx="${rx2}" ry="${r}" fill="#ce5939" fill-opacity=".72" stroke="#973727" stroke-width="2"/>
   <path d="M4 156H252" stroke="#174d46" stroke-dasharray="6 5" stroke-width="2"/>
   </g><text x="275" y="244">圆盘面积　πx²</text><text x="32" y="204">0 ≤ y ≤ x</text><text x="32" y="230">0 ≤ x ≤ b</text></g>`;
  v.replaceChildren(modelGraphic('三角形条带绕 x 轴形成圆盘，扫过圆锥',500,258,g),
    h('p',{class:'model-result'},'切片位置 x = '+num(b*t)+'，半径 r = '+num(b*t)+'，截面积约 '+num(Math.PI*(b*t)**2)+'。'),
    h('p',{},'沿 x 轴从 0 累加到 '+b+'，体积 V = πb³/3 = '+(b===1?'π/3':b===2?'8π/3':num(b**3)+'π/3')+'，约为 '+num(Math.PI*b**3/3)+'。'));
 };draw();return [v,range('右边界 b',.5,2,b,.25,n=>{b=n;draw()}),range('切片所在百分比',0,100,65,5,n=>{t=n/100;draw()})];
}
function excel(){
 let row=5,col=4;
 const v=live(),info=live();
 const letter=i=>'ABCDEF'[i];
 const render=()=>{
   const tag=letter(col)+row;
   const formula='=$B'+row+'*'+letter(col-1)+'$2';
   const body=h('tbody');
   for(let i=2;i<=6;i++){
     let tr=h('tr',{},h('th',{scope:'row'},i));
     for(let j=1;j<=5;j++){
      const cell=letter(j)+i;
      if(i>=3&&j>=3){
       const n=h('button',{type:'button','aria-pressed':tag===cell,'aria-label':'复制到 '+cell,onclick:()=>{row=i;col=j;render();v.querySelector('[aria-pressed=true]').focus({preventScroll:true})}},cell);
       tr.append(h('td',{},n));
      }else tr.append(h('td',{class:(j===1&&i===row)||(i===2&&j===col-1)?'ref':''},cell));
     }body.append(tr);
   }
   v.replaceChildren(h('table',{class:'sheet-demo'},h('thead',{},h('tr',{},h('th',{},' '),['B','C','D','E','F'].map(t=>h('th',{scope:'col'},t)))),body));
   info.replaceChildren(h('p',{class:'model-result'},'D3 → '+tag+'　',h('code',{},formula)),h('p',{},'列向右移动 '+(col-3)+' 格，行向下移动 '+(row-3)+' 格。$B 锁列，$2 锁行。绿色是本次引用的两个位置。'),h('p',{class:'quiet'},'这是地址推演。完成后请在 Excel 或 WPS 副本里实际填充核对。'));
 };render();return [h('p',{},'起点 D3　',h('code',{},'=$B3*C$2'),'。选下面的目标单元格。'),v,info];
}
function cArray(){
 let n=0;const v=live();
 const paint=()=>{
  const chars=['C','a','t','\\0'];
  v.replaceChildren(h('div',{class:'letter-row'},chars.map((x,i)=>h('div',{class:n===i?'is-sel':''},h('small',{},'s['+i+']'),h('b',{},x)))),
    h('p',{class:'model-result'},n===4?'下标 4 已经越界，不能读取。':n===3?'s[3] 是结束符，字符串到此为止。':'s['+n+'] 读出字符 '+chars[n]+'。'),
    h('p',{},'数组有 4 格，字符串长度为 3。格数、最后一个合法下标和字符串长度要分开看。'));
 };paint();return [h('code',{class:'code'},'char s[4] = "Cat";'),v,range('下标 i',0,4,0,1,nx=>{n=nx;paint()})];
}
function db(u){
 const v=live();let mode=u.id===62?'join':'all';
 const rows=[['甲','图书 A'],['甲','图书 B'],['乙','图书 C']];
 const render=()=>{
  let table=rows,answer='每次借阅占一行。三次借阅对应两位读者。';
  if(mode==='unique'){table=[['甲','两次'],['乙','一次']];answer='去重计数只看读者编号，COUNT(DISTINCT 读者) 的结果是 2。'}
  if(mode==='left'){table=rows.concat([['丙',null]]);answer='丙没有借阅记录，左连接依然保留该行。COUNT(*) 为 4，COUNT(书名) 为 3。'}
  if(mode==='join')answer='读者表有甲、乙、丙三人。甲匹配两次，乙匹配一次，丙没有匹配，内连接结果共 3 行。';
  const options=u.id===62?[['join','内连接'],['left','左连接']]:[['all','按记录数'],['unique','按读者数']];
  v.replaceChildren(h('table',{class:'mini-table'},h('thead',{},h('tr',{},h('th',{},'读者'),h('th',{},mode==='unique'?'借阅次数':'书名'))),h('tbody',{},table.map(r=>h('tr',{},r.map(x=>h('td',{},x===null?'NULL':x)))))),
    tools(options.map(([k,a])=>h('button',{type:'button','aria-pressed':k===mode,onclick:()=>{mode=k;render();v.querySelector('button[aria-pressed=true]').focus({preventScroll:true})}},a))),
    h('p',{class:'model-result'},answer));
 };render();return [h('p',{},'同一批借阅记录，换一种看法。'),v];
}
function address(){
 let n=20;
 const v=live(),addr=[187,24,83,29];
 const render=()=>{
  const bits=addr.map(x=>x.toString(2).padStart(8,'0')).join('');
  const dotted=b=>b.match(/.{8}/g).map(x=>parseInt(x,2)).join('.');
  const mask='1'.repeat(n)+'0'.repeat(32-n),first=bits.slice(0,n)+'0'.repeat(32-n),last=bits.slice(0,n)+'1'.repeat(32-n);
  v.replaceChildren(h('p',{},'地址　'+addr.join('.')+'/'+n),h('div',{class:'bit-view'},[0,8,16,24].map(j=>h('div',{},[...bits.slice(j,j+8)].map((b,i)=>h('span',{class:i+j<n?'prefix':''},b))))),
   h('p',{class:'quiet'},'深色是网络前缀，浅色是主机位。'),
   h('p',{class:'model-result'},'掩码　'+dotted(mask)),h('p',{},'网络地址　'+dotted(first)),h('p',{},'广播地址　'+dotted(last)));
 };render();return [v,range('前缀长度',8,30,n,1,k=>{n=k;render()})];
}
window.studyModel=u=>({11:domain,18:rotation,38:excel,52:cArray,61:db,62:db,73:address}[u.id]?.(u));
})();
