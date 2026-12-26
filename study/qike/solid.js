/* 交互课 09。按同一半径绘制轴向剖切和垂直截面，显示间隔仅为分解展示。 */
(()=>{
'use strict';
const make=(name,props={},...kids)=>{
 const n=document.createElement(name);for(const [k,v] of Object.entries(props))n.setAttribute(k,v);n.append(...kids);return n
};
const NS='http://www.w3.org/2000/svg';
const svg=(name,props,...kids)=>{let n=document.createElementNS(NS,name);for(const [k,v] of Object.entries(props))n.setAttribute(k,v);for(let k of kids)if(k)n.append(k);return n};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),nice=n=>String(+(n.toFixed(4)));
let serial=0;
function controls(label,symbol,min,max,step,value,update,hideValue=false){
 const input=make('input',{type:'range',min,max,step,value,'aria-label':label+(symbol?' '+symbol:'')});
 const output=make('output',{},nice(value));
 const root=make('label',{class:'annulus-field'},make('span',{},label,' ',make('i',{},symbol)),input,output);
 if(hideValue)output.hidden=true;
 function set(n){input.value=n;output.value=nice(+input.value);input.style.setProperty('--ann-progress',100*(+input.value-input.min)/(input.max-input.min)+'%')}
 input.addEventListener('input',()=>{set(+input.value);update(+input.value)});
 set(value);
 return {input,root,output,set};
}
function diagram(R,r,prefix){
 const size=25.3*R,a=r*25.3,w=Math.SQRT1_2*size;
 const rings=svg('svg',{viewBox:'0 0 304 296',class:'radial','aria-label':'截面外半径 '+R+'，内半径 '+r,role:'img'},
  svg('defs',{},svg('marker',{id:prefix+'tip',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto'},svg('path',{d:'M0 0L10 5L0 10Z',fill:'#141a26'}))),
  svg('circle',{cx:152,cy:148,r:size,fill:'#a4bef9',stroke:'#58ad11','stroke-width':3}),
  r>0?svg('circle',{cx:152,cy:148,r:a,fill:'white',stroke:'#58ad11','stroke-width':3}):null,
  svg('path',{d:'M9 148H295 M152 6V290',fill:'none',stroke:'#1a2133','stroke-width':1.5,'stroke-dasharray':'7 5'}),
  svg('circle',{cx:152,cy:148,r:3,fill:'#121824'}));
 for(const [x,y,n,xx,yy] of [[152+w,148-w,'R',152+.32*w,148-.75*w-5],[152+a,148,'r',152+Math.max(12,.54*a),176]]){
  if(n==='r'&&r===0)continue;
  rings.append(svg('path',{d:`M152 148L${x} ${y}`,stroke:'#141a26','stroke-width':2.4,'marker-end':'url(#'+prefix+'tip)'}),
   svg('text',{x:xx,y:yy,fill:'#141a26','font-size':25,'font-style':'italic','font-weight':600,'font-family':'Georgia,serif'},n));
 }
 return rings;
}
function glass(R,r,cut,view,p){
 // Orthographic projection of parallel annuli. u is the yaw angle from the picture plane.
 const u=view/180*Math.PI,aspect=Math.sin(u),co=Math.cos(u),unit=32.5;
 const rad=R*unit,inner=r*unit,rx=rad*aspect,ix=inner*aspect;
 const D=0.4,sep=39.5,scale=unit*co,L=18,dx=D*scale;
 const start=(cut/100*(L-D)-2*D)*scale,total=L*scale+6*sep;
 const ref=n=>'url(#'+p+n+')',defs=svg('defs',{});
 const graphic=svg('svg',{class:'solid-assembly',viewBox:'0 0 925 430',role:'img','aria-label':'沿轴拆开的透明套筒，外半径 '+R+'、内半径 '+r+'。高亮第 '+nice(cut)+'% 处的圆环切片。',preserveAspectRatio:'xMidYMid meet'},defs);
 const fill=(id,stops,hor=false,diag=false)=>{
  const g=svg('linearGradient',{id:p+id,x1:'0%',y1:'0%',x2:hor||diag?'100%':'0%',y2:hor?'0%':'100%'});
  for(let [offset,color,a] of stops)g.append(svg('stop',{offset:offset+'%','stop-color':color,'stop-opacity':a??1}));defs.append(g);
 };
 fill('body',[[0,'#d7edff',.96],[1,'#82c2ff',.65],[2.6,'#3280ff',.66],[4,'#1333ba',.4],[6,'#3463d0',.7],[10,'#376dfe',.63],[12,'#cdeeff',.87],[13.8,'#748fff',.93],[14.5,'#ebfaff',.9],[16,'#9dc6ff',.73],[20,'#4879ed',.5],[23,'#193eaf',.4],[30,'#0b2484',.7],[38,'#04175c',.56],[43,'#1445c8',.23],[50,'#527ce3',.18],[62,'#234bca',.29],[71,'#002184',.76],[76,'#0d2ca3',.5],[82,'#255bef',.42],[85,'#a5cfff',.45],[88,'#699dff',.75],[91,'#ddefff',.99],[92,'#c3bcef',.78],[94,'#4c84ff',.85],[98,'#2678fc',.68],[100,'#b3dfff',.92]]);
 fill('bore',[[0,'#ebf9ff',.94],[3,'#90baff',.93],[8,'#2867f8',.48],[17,'#031454',.62],[38,'#062385',.47],[50,'#123699',.45],[80,'#143cd2',.66],[90,'#7196fc',.45],[97,'#aac8ff',.9],[100,'#ecf6ff',.88]]);
 fill('light',[[0,'#f4ffff',.9],[16,'#86c8ff',.26],[37,'#e1edff',.12],[53,'#3066fa',.14],[74,'#2652fc',.1],[88,'#98caff',.51],[100,'#fcfffc',.92]],true);
 fill('lip',[[0,'#ffffff',.98],[16,'#709eff',.78],[25,'#c9e8ff',.85],[32,'#f3fdff',1],[49,'#225af9',.73],[62,'#bec7ff',.9],[85,'#6797ff',.74],[93,'#f1fcff',1],[100,'#97bfff',.94]],false,true);
 fill('disc',[[0,'#bcd9ff',.77],[12,'#ddefff',.54],[30,'#96b7ff',.49],[43,'#5698ff',.3],[62,'#2a58ef',.36],[72,'#a9cfff',.52],[92,'#f2fbff',.62],[100,'#f4fbff',.94]],true);
 fill('lime',[[0,'#58b422',.94],[21,'#b6ef04',.97],[60,'#cdff00',.98],[100,'#eaff63',1]],false,true);
 fill('lime-edge',[[0,'#eaff85',1],[25,'#cfff00',1],[52,'#6aa00b',1],[86,'#d7ff17',1],[100,'#f7ffb1',1]]);
 const marker=svg('marker',{id:p+'arrow',orient:'auto-start-reverse',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6},svg('path',{d:'M0 0L10 5L0 10Z',fill:'white'}));defs.append(marker);
 const origin=137,oy=257;
 const group=svg('g',{transform:`translate(${origin} ${oy}) rotate(-12)`});
 const bodyPath=(a,b,R)=>`M${a} ${-R} H${b} A${R*aspect} ${R} 0 0 1 ${b} ${R} H${a} A${R*aspect} ${R} 0 0 0 ${a} ${-R} Z`;
 const ringPath=(a,s)=>`M${a} ${-s} a${s*aspect} ${s} 0 1 1 0 ${2*s} a${s*aspect} ${s} 0 1 1 0 ${-2*s}Z`;
 const ring=(z)=>ringPath(z,rad)+(r?ringPath(z,inner):'');
 const line=(d,color,w=1.3,opts={})=>svg('path',{d,fill:'none',stroke:color,'stroke-width':w,'stroke-linecap':'round',...opts});
 const ellipse=(x,s,col,w=1)=>svg('ellipse',{cx:x,cy:0,rx:s*aspect,ry:s,fill:'none',stroke:col,'stroke-width':w});
 function segment(a,b,active=false,tube=false,n=0){
  const g=svg('g',{'data-section':active?'selected':'glass'});
  const glow=active?'#f1ff9b':'#ebfaff';
  g.append(svg('path',{d:ring(b),fill:ref(active?'lime-edge':'light'),'fill-rule':'evenodd',opacity:active?1:.54}),ellipse(b,rad,glow,1.65));
  if(r)g.append(ellipse(b,inner,glow,1.1));
  if(r>0&&tube){
   // The inner back wall is visible through the drilled bore.
   g.append(svg('path',{d:`M${a} ${-inner}H${b}A${ix} ${inner} 0 0 0 ${b} ${inner}H${a}A${ix} ${inner} 0 0 1 ${a} ${-inner}Z`,fill:ref('bore')}));
  }
  g.append(svg('path',{d:bodyPath(a,b,rad),fill:ref(active?'lime-edge':'body'),opacity:active?1:tube?.98:.7,stroke:glow,'stroke-width':.8}));
  if(!active){
   const t0=[[-.985,1.2,.9],[-.94,1.4,.39],[-.762,.8,.86],[-.706,2,.67],[-.64,.85,.68],[.745,1,.46],[.848,2.8,.81],[.883,1.3,.6],[.966,2,.94]];
   for(const [pos,w,alpha] of t0){
    const end=rx*Math.sqrt(1-pos*pos);
    g.append(line(`M${a+end} ${rad*pos} L${b+end} ${rad*pos}`,'#ecfaff',w,{opacity:alpha}));
   }
  }
  if(r)g.append(svg('path',{d:bodyPath(a,b,inner),fill:ref(active?'lime-edge':'light'),opacity:active?.93:tube?.49:.42}));
  const face=svg('path',{d:ring(a),'fill-rule':'evenodd',fill:ref(active?'lime':'disc'),opacity:active?1:tube?.95:.69});
  g.append(face,ellipse(a,rad,glow,active?2:2.1),ellipse(a,rad-1.75,ref('lip'),1.8));
  if(r>0)g.append(ellipse(a,inner,glow,1.6),ellipse(a,inner+1.6,ref('lip'),2.0));
  if(!active){
   const id='clip'+n;
   defs.append(svg('clipPath',{id:p+id},svg('path',{d:ring(a),'clip-rule':'evenodd'})));
   const bands=svg('g',{'clip-path':ref(id)});
   for(const [x,w,o] of [[-.93,4,.65],[-.8,2,.52],[-.65,8,.15],[-.48,1.5,.62],[-.16,4,.32],[.05,1.6,.44],[.36,3,.47],[.62,12,.21],[.88,2,.55]]){
    bands.append(line(`M${a+x*rx+rad*.28} ${-rad}L${a+x*rx-rad*.28} ${rad}`,'white',w,{opacity:tube?o:o*.35}));
   }g.append(bands);
   g.append(line(`M${a-rx} 0 A${rx} ${rad} 0 0 1 ${a} ${-rad}`,'#fff',2.2,{opacity:.93}));
  }
  group.append(g);
 }
 const end=start+5*dx+6*sep,activeX=start+2*dx+3*sep;
 segment(end,total,false,true,8);
 for(let i=4;i>=0;i--){const a=start+sep*(i+1)+i*dx;segment(a,a+dx,i===2,false,i+1)}
 segment(0,start,false,true,0);
 const label=(x,y,t)=>svg('text',{x,y,fill:'white','text-anchor':'middle','font-family':'Cambria, Georgia, serif','font-size':23,'font-style':'italic','font-weight':'600',transform:`rotate(12 ${x} ${y})`},t);
 const arr={'marker-start':ref('arrow'),'marker-end':ref('arrow')};
 group.append(line(`M${-rx-36} 0H${total+rx+32}`,'white',1.65,{'stroke-dasharray':'10 6'}));
 group.append(line(`M0 ${-rad}H${-rx-26} M${-rx-18} ${-rad}V0`,'white',1.15),line(`M${-rx-18} ${-rad}V0`,'white',1.8,arr),label(-rx-34,-rad*.48,'R'));
 if(inner>12)group.append(line(`M0 0V${inner}`,'white',1.8,arr),line(`M-12 ${inner}H12`,'white',1.2),label(17,inner*.55,'r'));
 let sh=rad+34;
 group.append(line(`M${activeX} ${rad}v42 M${activeX+dx} ${rad}v42`,'white'),line(`M${activeX-18} ${sh}h18 M${activeX+dx+18} ${sh}h-18`,'white',1.6,{'marker-end':ref('arrow')}),label(activeX+dx+34,sh+7,'Δx'));
 graphic.append(group);return graphic;
}

function mount(el){
 if(!el||el.querySelector('.solid-assembly'))return;
 const id='zsb-geo-'+(++serial)+'-';
 let R=4,r=2,cut=50,angle=28,pending=0;
 const scene=make('div',{class:'annulus-scene'}),cross=make('div',{class:'annulus-cross'}),formula=make('div',{class:'annulus-formula'}),op=make('div',{class:'annulus-values'}),details=make('section',{class:'annulus-detail','aria-label':'圆环截面积'});
 const answer=make('div',{class:'annulus-answer','aria-live':'polite'});
 const slider=controls('切片位置','',10,90,1,cut,n=>{cut=n;draw()},true);
 slider.root.classList.add('annulus-position');
 const radius=controls('外半径','R',2,5,.25,R,n=>{R=n;r=Math.min(r,R-.25);inside.input.max=R-.25;inside.set(r);draw()});
 const inside=controls('内半径','r',0,3.75,.25,r,n=>{r=n;draw()});
 const equation=make('div',{class:'area-symbol'},'S = π (R² − r²)');
 const footer=make('div',{class:'annulus-footer'});
 const button=(title,fn)=>{let n=make('button',{type:'button'},title);n.addEventListener('click',fn);return n};
 const reset=()=>{R=4;r=2;cut=50;angle=28;radius.set(R);inside.input.max=3.75;inside.set(r);slider.set(cut);draw()};
 footer.append(button('看实心圆盘',()=>{r=0;inside.set(0);draw()}),button('重置模型',reset));
 formula.append(equation,answer);op.append(radius.root,inside.root,footer);
 details.append(formula,cross,op);
 const descr=make('p',{class:'annulus-descr'},'切片间距仅用于观察。这个套筒处处等粗，移动切片不会改变面积。');
 const wrap=make('div',{class:'annulus-main'});wrap.append(details,descr);
 const graphic=make('div',{class:'annulus-graphic'});graphic.append(scene,slider.root);
 el.replaceChildren(graphic);
 const sceneText=document.querySelector('#panel-scene');
 if(sceneText&&sceneText!==el&&!sceneText.contains(el)){
   sceneText.querySelectorAll('.annulus-main').forEach(e=>e.remove());sceneText.insertBefore(wrap,sceneText.querySelector(".sn-cone"))
 }else el.append(wrap);
 const render=()=>{
  pending=0;
  const area=R*R-r*r;
  scene.replaceChildren(glass(R,r,cut,angle,id));
  cross.replaceChildren(diagram(R,r,id));
  answer.textContent=nice(R)+'² − '+nice(r)+'² = '+nice(area)+'，面积为 '+nice(area)+'π ≈ '+Number((area*Math.PI).toFixed(2))+'。';
  slider.input.setAttribute('aria-valuetext',cut+'%');
  equation.textContent=r===0?'S = πR²':'S = π (R² − r²)';
 };
 function draw(){if(!pending)pending=requestAnimationFrame(render)}
 let grabbing=null;
 scene.addEventListener('pointerdown',e=>{if(e.button!==0)return;grabbing={x:e.clientX,start:cut};scene.setPointerCapture(e.pointerId)});
 scene.addEventListener('pointermove',e=>{if(grabbing){cut=clamp(grabbing.start+Math.round((e.clientX-grabbing.x)*190/scene.offsetWidth),10,90);slider.set(cut);draw()}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(ev,()=>{grabbing=null});
 render();
}
window.mountSolidLab=mount;
})();
