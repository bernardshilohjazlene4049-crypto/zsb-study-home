// 站内自绘的科目图标。每个实例使用独立的渐变 ID。
const palette={
 sql:['#0067ee','#2087ff','#075ecb','#e9f3ff','#cbe4ff'],
 sheet:['#00835b','#09a974','#006f4b','#e2f8ee','#baf1de'],
 math:['#6442e9','#886af7','#613cda','#f0edff','#ded4ff'],
 code:['#3454dc','#627ff5','#3246bd','#eaefff','#cdd8ff'],
 net:['#007f9f','#00abc7','#006e8c','#e3f7fb','#b6eaf4'],
 eng:['#bf3b6b','#e9678a','#ac2c5e','#fff0f5','#ffd3e3'],
 web:['#bb5311','#f47c32','#a8470a','#fff1e6','#ffdfbd'],
 word:['#1560d5','#488ffa','#0953bb','#e8f1ff','#c8dfff'],
 slides:['#d44c30','#f4774b','#bc351e','#ffefe9','#ffd4c7'],
 bits:['#395acb','#5482f4','#304eb2','#eaf0ff','#c2dbff']
};
const paths={
 back:'M15.3 4.4 7.7 12l7.6 7.6',down:'m6 9 6 6 6-6',right:'m9 5 7 7-7 7',expand:'M14 4h6v6M10 20H4v-6M14 10l6-6M10 14l-6 6',
 arrow:'M4 12h16M13 5l7 7-7 7',undo:'M8 4 3 9l5 5M3 9h10a7 7 0 0 1 7 7v2',redo:'m16 4 5 5-5 5m5-5H11a7 7 0 0 0-7 7v2',
 menu:'M4 6h16M4 12h16M4 18h16',rotate:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
 table:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14.5h18M10 9v11',
 book:'M12 6.4C9.5 4.2 5.6 3.8 2 5v14c3.6-1.2 7.5-.8 10 1.3 2.5-2.1 6.4-2.5 10-1.3V5c-3.6-1.2-7.5-.8-10 1.4v13.9',
 bookmark:'M6 5q0-2 2-2h8q2 0 2 2v16l-6-4.4L6 21Z',
 bulb:'M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8H9ZM9.5 20.5h5',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3',
 grid:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
 code:'m7.5 6-6 6 6 6m9-12 6 6-6 6M14 3l-4 18',
 ok:'M4.5 12.6 9.5 17.6 19.6 6.8',cross:'m6 6 12 12M6 18 18 6',keyboard:'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1ZM5 9h.1M9.6 9h.1M14 9h.1M18.6 9h.1M5 12h.1M9.6 12h.1M14 12h.1M18.6 12h.1M8 15.5h8',
 reset:'M4 10a8 8 0 1 1 1.4 7M4 4v6h6', erase:'m8 5-6 7 6 7h12q2 0 2-2V7q0-2-2-2H8Zm3 4 6 6m-6 0 6-6',
 note:'M6 4h13q2 0 2 2v13q0 2-2 2H6q-2 0-2-2V6q0-2 2-2Zm3 0v17M12 9h5m-5 4h4',
 list:'M8.5 6H21M8.5 12H21M8.5 18H21M3 6h.5M3 12h.5M3 18h.5',pin:'M5 12 12 19M4 20l5-5m-3-2 8-8-1.5-1.5 2.5-1 6.5 6.5-1 2.5L19 10l-8 8'
};
export const icon=(id,d=20,w=1.8)=>`<svg aria-hidden="true" width="${d}" height="${d}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none">${id==='more'?[5,12,19].map(i=>`<circle cx="${i}" cy="12" r="1.85" stroke="none" fill="currentColor"/>`).join(''):id==='play'?'<path d="M5 4Q5 1.7 7.3 3L20.5 10.5Q22.8 12 20.5 13.5L7.3 21Q5 22.3 5 20Z" fill="currentColor" stroke="none"/>':`<path d="${paths[id]}"/>`} </svg>`;
let seq=0;
export function artwork(k){
 const no=++seq,U=id=>'url(#g'+no+id+')',pal=palette[k];
 const G=(id,angle,colors)=>`<linearGradient id="g${no}${id}" x1="0%" y1="0%" x2="${angle===90?0:100}%" y2="${angle===0?0:100}%">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
 let defs=G('base',45,['white',pal[3],pal[1],pal[0],pal[2]])+G('edge',0,['white',pal[3],pal[1],pal[0],pal[4]])+G('ice',45,['white',pal[3],pal[4],pal[1]])+G('shine',90,['white',pal[3],pal[1]])+G('blue',0,['#83cfff','#2d8aff','#0955e1','#298bff','#73c5ff'])+G('gloss',45,['#ffffff','#ffffff','#c7e4ff','#70aefd']);
 let body='';
 if(k==='sql'){
  body=`<g transform="rotate(10 60 60)">${[77,53,29].map((y,i)=>`<g transform="translate(0 ${y})">
   <path d="M17 0C17-20 103-20 103 0V17C103 39 17 39 17 17Z" fill="${U('blue')}" stroke="#effaff" stroke-width="1.3"/>
   <path d="M19 1Q63 22 101 2V15Q83 47 19 18Z" fill="${U('edge')}" opacity=".68"/>
   <ellipse cx="60" cy="0" rx="43" ry="15.8" fill="${U('gloss')}" stroke="white" stroke-width="1.6"/>
   <ellipse cx="60" cy="0" rx="39.6" ry="12.9" fill="${U('ice')}" stroke="#8fc3ff" stroke-width="1"/>
   <ellipse cx="59" cy="1.5" rx="36" ry="10.8" fill="${U('blue')}" opacity=".29"/>
   <path d="M24 4C36 18 87 18 99 4" fill="none" stroke="white" stroke-opacity=".88" stroke-width="1.5"/>
   <path d="M22 10v11M27 14v8" stroke="#e3f6ff" stroke-width="2.1" opacity=".67" stroke-linecap="round"/>
   <circle cx="84" cy="20.5" r="2.8" fill="#f7ffff"/><circle cx="93" cy="17.2" r="2" opacity=".65" fill="#fff"/>
  </g>`).join('')}</g>`;
 }else if(k==='math'){
  body=`<g transform="rotate(-9 60 60)">
   <path d="M14 26Q45 146 103 16" fill="none" stroke="${U('edge')}" stroke-width="18" stroke-linecap="round" transform="translate(1 7)"/>
   <path d="M14 26Q45 146 103 16" fill="none" stroke="${U('base')}" stroke-width="18" stroke-linecap="round"/>
   <path d="M12 21Q43 143 101 12" fill="none" stroke="white" opacity=".78" stroke-width="3.1" stroke-linecap="round"/>
   <path d="M25 109 110 40" fill="none" stroke="${U('shine')}" stroke-width="6" stroke-linecap="round"/>
   <path d="M23 106 109 37" fill="none" stroke="#fefaff" opacity=".92" stroke-width="2.1" stroke-linecap="round"/>
   <circle cx="76" cy="66" r="12.4" fill="${U('base')}" stroke="#f3f0ff" stroke-width="1.5"/><ellipse cx="72" cy="60" rx="4" ry="2.8" fill="white" opacity=".8"/>
  </g>`;
 }else if(k==='net'){
  body=`<g stroke="${U('base')}" stroke-width="6" stroke-linecap="round"><path d="M60 28v30L25 89M60 58l36 30" fill="none"/><path d="M26 89H96" opacity=".3" stroke-dasharray="4 10"/></g>${[[60,27,22],[26,88,17],[95,88,17]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${U("base")}" stroke="white"/><ellipse cx="${x-5}" cy="${y-7}" rx="7" ry="4.2" transform="rotate(-25 ${x-5} ${y-7})" fill="white" opacity=".86"/>`).join('')}`;
 }else{
  let mark='';
  if(k==='sheet')mark=`<rect x="28" y="25" width="62" height="70" rx="7" fill="white" fill-opacity=".23" stroke="#f0fffb" stroke-width="2.7"/>
   <path d="M28 39H90M28 53H90M28 67H90M28 81H90M47 39V95M69 39V95" stroke="#effff8" stroke-width="2"/>
   <rect x="47" y="53" width="22" height="14" rx="1.5" fill="white"/><circle cx="69" cy="67" r="3.6" stroke="#12a978" stroke-width="1.4" fill="white"/>`;
  if(k==='word')mark=`<rect x="32" y="23" width="54" height="73" rx="6" fill="white" opacity=".92"/><path d="M41 41h21m-21 12h36m-36 10h36m-36 10h25" stroke="${pal[0]}" stroke-width="4" stroke-linecap="round"/>`;
  if(k==='slides')mark=`<rect x="26" y="33" width="66" height="44" rx="6" fill="white" fill-opacity=".93"/><path d="M59 77v11m-13 3h26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="44" cy="55" r="12" fill="${pal[1]}"/><path d="M63 51h19M63 59h13" stroke="${pal[1]}" stroke-width="4" stroke-linecap="round"/>`;
  if(k==='web')mark='<g fill="none" stroke="white" stroke-width="3"><rect x="26" y="30" width="67" height="58" rx="8"/><path d="M26 46h66M48 46v42"/><circle cx="37" cy="38" r="1"/></g>';
  if(['bits','eng','code'].includes(k))mark=`<text x="60" y="${k==='eng'?76:74}" text-anchor="middle" fill="white" font-family="${k==='eng'?'Georgia':'Segoe UI'}" letter-spacing="-3" font-weight="650" font-size="${k==='eng'?45:k==='code'?53:44}">${{eng:'Aa',bits:'01',code:'C'}[k]}</text>`;
  body=`<g transform="rotate(13 60 60) skewY(-3)"><rect x="9" y="22" width="83" height="91" rx="20" fill="${U('ice')}" stroke="white" stroke-width="1.5"/>
  <rect x="14" y="18" width="85" height="91" rx="20" fill="${U('edge')}" stroke="white" stroke-width="2"/>
  <rect x="19" y="12" width="81" height="92" rx="17" fill="${U('base')}" stroke="#fff" stroke-width="2"/>
  <rect x="22" y="15" width="75" height="86" rx="15" fill="${U('base')}" stroke="#ffffff88" stroke-width="1.6"/>
  ${mark}<path d="M23 63V31q0-15 15-15h46Q60 25 23 63" fill="white" opacity=".21"/></g>`;
 }
 return `<svg class="room-art" focusable="false" aria-hidden="true" viewBox="0 0 120 120"><defs>${defs}</defs>${body}</svg>`;
}
