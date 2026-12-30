/* 逐课看图与讲解。复习资料不修改学习进度、成绩和同步数据。 */
(() => {
  'use strict';
  const index = window.QikeMediaIndex;
  const select = window.QikeMediaModel?.select;
  if (!index || !select) return;
  const { cards, dirs } = index;
  const owner = 'bernardshilohjazlene4049-crypto';
  const project = owner + '/zsb-study-home';
  const standalone = location.protocol === 'file:' && !!document.querySelector('[data-local-shelf]');
  const kind = { g:'image', i:'image', q:'image', v:'video', a:'answer', d:'image' };
  const name = { g:'课程导览', i:'知识图解', q:'纸笔题面', v:'讲解视频', a:'核对解析', d:'讲义' };
  const localExt = /\.(?:png|jpe?g|webp|avif|gif|bmp|jfif|mp4|webm|mov|m4v|pdf)$/i;
  const get = (root, s) => root?.querySelector(s);
  const el = (tag, cls, ...content) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.append(...content.filter(x => x !== undefined && x !== null));
    return n;
  };
  function btn(label, fn, cls = '') {
    const b = el('button', cls, label);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function mark(path) {
    const tag = k => document.createElementNS('http://www.w3.org/2000/svg', k);
    const svg = tag('svg'), p = tag('path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', path);
    svg.append(p);
    return svg;
  }
  const icons = {
    image:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-6 5 6M10 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
    video:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM10 8l6 4-6 4Z',
    answer:'M20 6 9 17l-5-5M3 21h18',
    second:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
    arrow:'M9 5l7 7-7 7', close:'M6 6l12 12M18 6 6 18'
  };
  const unpack = path => path?.replace(/^\^(\d+)\//, (_, n) => dirs[n]) || '';
  function publicURL(path) {
    const rest = path.slice(1);
    switch (path[0]) {
      case '!': return 'https://github.com/' + project + '/releases/download/' + rest;
      case '~': return 'https://' + owner + '.github.io/zsb-excel-videos/videos/' + rest;
      case '@': return 'https://raw.githubusercontent.com/' + project + '/main/' + rest;
      default: return path ? '../../' + path.split('/').map(encodeURIComponent).join('/') : '';
    }
  }
  function toRow(row, round, local) {
    const [id, units, type, title, path, pair, seconds, cap, tag] = row;
    return {id, units, title, kind:kind[type], round, type, pair, seconds,
      tags:[name[type], tag || '', ...(type === 'q' ? ['原题', '练习'] : [])],
      src:local ? path : publicURL(unpack(path)), cap:local ? cap : publicURL(unpack(cap)), local};
  }
  const baseRows = index.rows.map(r => toRow(r, 1, false));
  const trusted = new Map(baseRows.map(r => [r.id,r]));
  const resources = new Map();
  let rows = baseRows, localItems = [], added = [], unit, shelf, section, heading;
  let pick, tab, page, query, running = false, revision = 0, ownerButton;
  let openLinks = [], anchor, message = '', secondAnswers = false;
  const selected = (which, q = '', u = unit) => select(rows, {
    unit:u, round:which === 'second' ? 2 : 1, kind:which === 'second' ? 'all' : which, query:q
  });
  const counts = u => {
    const images = selected('image','',u).length, videos = selected('video','',u).length;
    const answers = selected('answer','',u).length;
    return { images, videos, answers, second:selected('second','',u).length +
      select(rows,{unit:u,round:2,kind:'answer'}).length };
  };
  const fmt = t => Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
  const where = row => row.local ? '本机' : row.src.startsWith('https:') ? '联网' : '站内';
  function entry(id) {
    const u = Number(id);
    if (!cards[u]) return null;
    const host = el('div','qm-entry');
    host.dataset.unit = u;
    const start = btn('', () => open(u, 'guide', start), 'qm-main');
    const go = btn('', () => open(u, 'second', go), 'qm-round');
    host.append(start, go);
    updateEntry(host);
    return host;
  }
  function updateEntry(host) {
    const u = Number(host.dataset.unit), n = counts(u);
    const [start,go] = host.children;
    const label = n.videos ? '图解与视频' : '图解与自测';
    const info = [n.images+' 张图', n.videos ? n.videos+' 段讲解' : '', n.answers ? n.answers+' 份解析' : ''].filter(Boolean).join(' · ');
    start.replaceChildren(mark(icons.image), el('strong','',label), el('span','qm-numbers', info), mark(icons.arrow));
    go.replaceChildren(mark(icons.second), '二轮补充', n.second ? ' '+n.second : '');
    for (const b of [start, go]) b.setAttribute('aria-haspopup','dialog');
  }
  function release() {
    revision++;
    for (const v of shelf?.querySelectorAll('video') || []) {
      v.onloadedmetadata = v.onerror = null;
      v.pause();
      v.removeAttribute('src');
      v.replaceChildren();
      v.load();
    }
    openLinks.forEach(url => URL.revokeObjectURL(url));
    openLinks = [];
  }
  function clean() {
    release();
    if (standalone) return;
    shelf?.remove();
    shelf = null;
    document.documentElement.classList.remove('qm-on');
    if (ownerButton?.isConnected) ownerButton.focus({preventScroll:true});
  }
  function close() {
    if (shelf?.open) shelf.close();
    clean();
  }
  function open(id, initial, button) {
    if (!cards[id]) return;
    if (shelf) clean();
    ownerButton = button;
    unit = Number(id);
    if (standalone) {
      shelf = get(document,'[data-local-shelf]');
      shelf.replaceChildren();
    } else {
      shelf = el('dialog','qm-shell');
      document.body.append(shelf);
      document.documentElement.classList.add('qm-on');
      shelf.setAttribute('aria-labelledby','qm-title');
      shelf.oncancel = e => {
        e.preventDefault();
        if (pick) return back();
        close();
      };
      shelf.onclick = e => { if (e.target === shelf) close(); };
    }
    heading = el('h2','', cards[unit][1]);
    heading.id = 'qm-title';
    const bar = el('header','qm-bar', el('div','qm-headline',
      el('span','qm-code',cards[unit][0]), heading));
    if (standalone) {
      const menu = el('select');
      menu.setAttribute('aria-label','切换课程');
      for (const id of Object.keys(cards).sort((a,b) => cards[a][0].localeCompare(cards[b][0]))) {
        const op = el('option','',cards[id][0]+' · '+cards[id][1]);
        op.value = id;
        op.selected = +id === unit;
        menu.append(op);
      }
      menu.onchange = () => { location.hash = '#' + menu.value; };
      bar.append(menu);
    } else {
      const quit = btn(mark(icons.close), close, 'qm-close');
      quit.setAttribute('aria-label','关闭本课资料');
      bar.append(quit);
    }
    section = el('div','qm-body');
    section.tabIndex = -1;
    shelf.append(el('div','qm-surface',bar,section));
    if (!standalone) shelf.showModal();
    change(initial, false);
  }
  function change(to, focus = true) {
    tab = to;
    secondAnswers = false;
    page = 0;
    query = '';
    anchor = null;
    draw();
    if (focus) get(section,'.qm-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function tabs() {
    const n = counts(unit);
    const actions = el('div','qm-tabs');
    const choices = [['guide','先看什么'],['image','图解 '+n.images],['video','视频 '+n.videos],
      ['answer','解析 '+n.answers],['recall','合上自测'],['second','二轮'+(n.second?' '+n.second:'')]];
    for (const [to,label] of choices) {
      if ((to === 'answer' && !n.answers) || (to === 'video' && !n.videos)) continue;
      const b = btn(label, () => change(to));
      b.dataset.view = to;
      b.setAttribute('aria-pressed',String(to === tab));
      actions.append(b);
    }
    return actions;
  }
function draw() {
    release();
    pick = null;
    section.replaceChildren(tabs());
    section.scrollTop = 0;
    if (standalone) window.scrollTo(0,0);
    if (tab === 'guide') guide();
    else if (tab === 'recall') recall();
    else {
      if (tab === 'second') second();
      if (tab === 'answer') section.append(el('p','qm-hint','先在纸上写完，再逐张打开核对。点开前不会加载解析图。'));
      if ([38,39].includes(unit) && tab!=='second') section.append(el('p','qm-hint','纸笔题和操作视频各自编号。同一个编号可能考不同操作，请按标题查找。'));
      if ([19,20].includes(unit) && tab==='answer') section.append(el('p','qm-hint','原课和竖版资料分别编题。同号时先对题干，再核对计算。'));
      listing();
    }
    libraryTools();
  }
  function tile(r, set, task) {
    const flag = r.type === 'q' ? '题面' : r.type === 'd' ? '讲义' : name[r.type];
    const desc = el('span','qm-item-name',r.title);
    const label = el('span','qm-meta', flag+' · '+where(r)+(r.seconds?' · '+fmt(r.seconds):''));
    const lead = el('span','qm-symbol',mark(icons[r.kind]));
    const b = btn('', () => {
      anchor = {id:r.id, pos:section.scrollTop, win:window.scrollY};
      detail(r, set);
    },'qm-tile qm-type-'+r.type);
    b.dataset.media = r.id;
    b.append(lead,el('span','qm-tile-text',label,desc), mark(icons.arrow));
    if (!task) return b;
    return el('article','qm-lead',el('p','qm-task',task), b);
  }
  function guide() {
    const card = cards[unit];
    const set = selected('all'), picks = card[7].map(([id,ask]) => [set.find(r=>r.id === id),ask]).filter(z=>z[0]);
    section.append(el('div','qm-intro',el('span','qm-kicker','看前想一想'),el('h3','','带着问题找证据')));
    if (picks.length) {
      const group = picks.map(z=>z[0]);
      for (const [row,ask] of picks) section.append(tile(row,group,ask));
    } else {
      section.append(el('p','qm-hint','本机没有找到推荐项。可以查看本课其他资料，或直接做合上自测。'));
    }
    const q = set.filter(r=>r.type==='q');
    if (q.length) section.append(el('div','qm-practice',
      el('strong','','先在纸上做一题'),tile(q[0],q)));
    const n = counts(unit);
    const jump = btn('合上资料，自测一题',() => change('recall'),'qm-primary');
    section.append(el('div','qm-actions',jump,
      n.videos ? btn('全部 '+n.videos+' 段讲解',() => change('video'),'qm-text') :
        el('span','qm-faint','本课暂无对应视频，可用图解复习。')));
  }
  function recall() {
    const card = cards[unit];
    const intro = el('div','qm-paper',el('span','qm-kicker','闭卷 · 不计成绩'),el('h3','',card[2]),
      el('p','qm-hint','在纸上写完再核对。每次只看一步，圈出自己开始出错的地方。'));
    const result = el('ol','qm-checks');
    if (card.slice(3,6).some(x=>x.length>85)) result.classList.add('qm-long');
    result.setAttribute('aria-live','polite');
    let stage = 0;
    const toggle = btn('写好了，核对第一步', () => {
      if (stage === 3) {
        result.replaceChildren();
        stage = 0;
        toggle.textContent = '写好了，核对第一步';
        return;
      }
      const row = el('li','',el('strong','','0'+(stage+1)),el('span','',card[3+stage]));
      result.append(row);
      stage++;
      toggle.textContent = ['','核对第二步','核对第三步','收起步骤，再写一次'][stage];
      toggle.scrollIntoView({block:'nearest'});
    },'qm-primary');
    intro.append(result,el('div','qm-actions',toggle, btn('记到二轮', () => {
      change('second');
      const box = get(section,'textarea');
      if (!box.value) box.value = card[2] + '\n错在第　步，重做时先检查';
      box.focus();
    },'qm-text')));
    section.append(intro);
  }
  function listing() {
    const list = el('div','qm-list');
    const checks = tab==='second' ? select(rows,{unit,round:2,kind:'answer'}) : [];
    if (!checks.length) secondAnswers = false;
    const search = el('input','qm-find');
    search.type = 'search';
    search.placeholder = tab === 'second' ? '在本课二轮资料中查找' : '搜本课标题、关键词或题号';
    search.value = query;
    search.setAttribute('aria-label',search.placeholder);
    const total = el('p','qm-total');
    total.setAttribute('role','status');
    const top = el('div','qm-actions', search, total);
    const nav = el('div','qm-actions qm-pages');
    function fill() {
      const set = secondAnswers ? select(checks,{unit,round:2,kind:'answer',query}) : selected(tab,query);
      const size = 8;
      page = Math.max(0,Math.min(page,Math.ceil(set.length/size)-1));
      const first = page * size;
      total.textContent = (secondAnswers ? '核对 ' : tab==='second' ? '资料 ' : '共 ')+set.length+' 项';
      list.replaceChildren();
      nav.replaceChildren();
      set.slice(first,first+size).forEach(r => list.append(tile(r,set)));
      if (!set.length) {
        if (query) list.append(el('p','qm-hint','没有匹配项，换个关键词试试。'),
          btn('清除搜索',()=>{query = search.value = '';fill();search.focus();},'qm-text'));
        else if (tab==='second' && !counts(unit).second) list.append(el('p','qm-hint','还没有本课二轮文件。添加本机图片、视频或 PDF 后就会显示在这里。'));
        return;
      }
      if (set.length<=size) return;
      const turn = n => {
        page+=n;
        fill();
        top.scrollIntoView({block:'nearest'});
        get(list,'button')?.focus({preventScroll:true});
      };
      const prev = btn('上一页',()=>turn(-1)), next = btn('下一页',()=>turn(1));
      prev.disabled = page === 0;
      next.disabled = first+size >= set.length;
      nav.append(prev,el('span','qm-faint', (page+1)+' / '+Math.ceil(set.length/size)),next);
    }
    search.oninput = () => {query=search.value;page=0;fill();};
    if (checks.length) {
      const show = btn('做完再核对 · 批注和解析 '+checks.length+' 份',()=>switchSet(true));
      const front = btn('先看资料 '+selected('second').length+' 份',()=>switchSet(false));
      const toolbar = el('div','qm-check-files',front,show);
      function update() {
        front.setAttribute('aria-pressed',String(!secondAnswers));
        show.setAttribute('aria-pressed',String(secondAnswers));
        search.placeholder=secondAnswers?'搜本课批注、题号或解析':'搜本课二轮图解、练习或视频';
        search.setAttribute('aria-label',search.placeholder);
        if (secondAnswers) search.setAttribute('aria-label','搜索二轮批注和解析');
      }
      function switchSet(answers) {
        secondAnswers=answers;
        page=0;
        query=search.value='';
        update();
        fill();
        toolbar.scrollIntoView({block:'nearest'});
      }
      update();
      section.append(toolbar);
    }
    if (tab!=='second' || selected('second').length || checks.length) section.append(top);
    section.append(list,nav);
    fill();
  }
  function back() {
    draw();
    if (anchor) {
      section.scrollTop = anchor.pos;
      if (standalone) window.scrollTo(0,anchor.win);
      const b = [...section.querySelectorAll('[data-media]')].find(e=>e.dataset.media===anchor.id);
      (b || get(section,'.qm-tabs [aria-pressed="true"]'))?.focus({preventScroll:true});
    }
  }
  function fromFile(row, field) {
    const src = row[field];
    if (!src || !row.local) return src;
    if (row.file && field === 'src') return blob(row.file);
    if (standalone) return src.split('/').map(encodeURIComponent).join('/');
    const file = resources.get(src);
    return file ? blob(file) : '';
  }
  function blob(file) {
    const src = URL.createObjectURL(file);
    openLinks.push(src);
    return src;
  }
  function link(text,src) {
    const a = el('a','qm-text',text);
    a.href = src;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  function detail(row, group) {
    release();
    pick = row;
    const turn = revision;
    const i = group.indexOf(row);
    const go = btn('‹ 返回列表',back,'qm-text');
    const top = el('div','qm-actions qm-viewbar',go,el('span','qm-faint',name[row.type]+' · '+where(row)));
    if (group.length>1) {
      const prev = btn('上一项',()=>detail(group[i-1],group));
      const next = btn('下一项',()=>detail(group[i+1],group));
      prev.disabled = i<1;
      next.disabled = i+1>=group.length;
      top.append(el('div','qm-actions qm-move',prev,el('span','qm-faint',(i+1)+' / '+group.length),next));
    }
    section.replaceChildren(top,el('h3','qm-detail-title',row.title));
    const cue = cards[unit][7].find(x=>x[0]===row.id);
    if (cue) section.append(el('p','qm-question',cue[1]));
    const stage = el('div','qm-stage');
    const error = el('p','qm-error');
    error.setAttribute('role','status');
    const actions = el('div','qm-actions');
    const src = fromFile(row,'src');
    const failed = () => {
      if (turn!==revision) return;
      error.replaceChildren(row.local ? '这份本机资料无法读取。请核对文件是否已移动，或用本机应用打开。' :
        '未能载入这份资料。请检查网络后重试，也可以接入本机资料库。',btn('重试',()=>detail(row,group),'qm-text'));
    };
    if (!src) failed();
    else if (/\.pdf$/i.test(row.src)) {
      stage.append(link('在新窗口打开本机 PDF',src));
    } else if (row.kind==='video') {
      const movie = el('video');
      movie.setAttribute('aria-label',row.title);
      movie.controls = true;
      movie.playsInline = true;
      movie.preload = 'metadata';
      movie.onerror = failed;
      movie.onloadedmetadata = () => {
        if (turn === revision && movie.videoHeight>movie.videoWidth) {
          stage.classList.add('qm-portrait');
          movie.style.aspectRatio=movie.videoWidth+'/'+movie.videoHeight;
        }
      };
      const cap = fromFile(row,'cap');
      if (cap && !standalone) {
        const track = el('track');
        Object.assign(track,{label:'中文',srclang:'zh',kind:'captions',src:cap});
        movie.append(track);
      }
      movie.src = src;
      stage.append(movie);
      actions.append(link('单独打开视频',src));
      if (cap) actions.append(link('查看字幕',cap));
    } else {
      const img = el('img');
      img.referrerPolicy='no-referrer';
      img.alt=row.title;
      if (row.rotate) img.classList.add('qm-upright');
      img.onerror=failed;
      img.src=src;
      stage.append(img);
      const zoom = btn('放大细看',()=>{
        const on=stage.classList.toggle('qm-zoom');
        zoom.textContent=on?'适应窗口':'放大细看';
        zoom.setAttribute('aria-pressed',String(on));
        stage.scrollTop=stage.scrollLeft=0;
      });
      zoom.setAttribute('aria-pressed','false');
      actions.append(zoom);
      if (row.local) actions.append(btn('旋转 180°', ()=>img.classList.toggle('qm-upright')));
      if (!row.local || !/\.svg$/i.test(row.src)) actions.append(link('打开原图',src));
    }
    section.append(stage,error,actions);
    if (row.pair && row.round===1) {
      const reverse = row.kind === 'answer';
      const linked = selected(reverse?'image':'answer').filter(x=>x.pair===row.pair);
      if (linked.length) actions.append(btn(reverse?'回看题面':'已做完，核对解析'+(linked.length>1?'（'+linked.length+' 步）':''),()=>detail(linked[0],linked),'qm-primary'));
    }
    actions.append(btn('合上自测',()=>change('recall'),'qm-text'));
    section.scrollTop = 0;
    if (standalone) window.scrollTo(0,0);
    go.focus({preventScroll:true});
  }
function refreshRows(catalog, map) {
    const next = [];
    if (!catalog || catalog.v !== 1 || !Array.isArray(catalog.items)) throw Error('请选七科复习资料库的根文件夹。');
    for (const item of catalog.items) {
      const row = item?.row;
      if (!Array.isArray(row) || !/^[a-f0-9]{14}$/.test(row[0]) ||
          !Array.isArray(row[1]) || !row[1].every(n=>Number.isInteger(n) && cards[n]) ||
          !Object.hasOwn(kind,row[2]) || typeof row[3]!=='string' || !safePath(row[4]) ||
          !(localExt.test(row[4]) || (/\.svg$/i.test(row[4]) && trusted.has(row[0]))) ||
          (row[7] && (!safePath(row[7]) || !/\.vtt$/i.test(row[7]))) ||
          ![1,2].includes(item.round)) continue;
      if (!standalone && (map.get(row[4])?.size !== item.size || /html|javascript/i.test(map.get(row[4])?.type || ''))) continue;
      const main = trusted.get(row[0]);
      if (main && item.round===1) next.push({...main,src:row[4],cap:row[7],local:true});
      else next.push({...toRow(row,item.round,true),rotate:item.rotate===180});
    }
    if (!next.length) throw Error('目录中没有找到匹配的原文件，请检查是否选对资料库。');
    const present = new Set(next.map(r => r.id));
    const avoid = new Set(Object.entries(catalog.replace || {}).filter(pair=>present.has(pair[1])).map(p=>p[0]));
    resources.clear();
    map.forEach((file,path)=>resources.set(path,file));
    localItems = next;
    rows = [...next,...(standalone ? [] : baseRows.filter(r=>!avoid.has(r.id) && !present.has(r.id))),...added];
  }
  function safePath(p) {
    return typeof p === 'string' && !/[\\:\x00-\x1f]/.test(p) && p.split('/').every(x=>x && x!=='.' && x!=='..');
  }
  function future(path) {
    if (!safePath(path) || !localExt.test(path)) return;
    const p = path.split('/');
    if (!/^\d{2}_/.test(p[0]) || p[2]!=='90_二轮补充') return;
    const id = Object.keys(cards).find(a=>p[1]===cards[a][0]+' '+cards[a][1]);
    if (!id) return;
    const title = p.at(-1).replace(/\.[^.]+$/,'');
    const t = /答案|解析|解答/.test(title) && !/\.(mp4|webm|mov|m4v)$/i.test(path) ? 'a' : /\.pdf$/i.test(path) ? 'd' : /\.(mp4|webm|mov|m4v)$/i.test(path) ? 'v' : 'i';
    return toRow(['local:'+path,[Number(id)],t,title,path],2,true);
  }
  const noteKey = () => 'qike.private.media.note.v1.'+unit;
  const drafts = new Map();
  function second() {
    const box = el('textarea');
    box.rows = 3;
    box.maxLength = 3000;
    box.placeholder = '哪一步做错了？下次先检查什么？';
    box.setAttribute('aria-label','本课二轮笔记');
    const status = el('span','qm-faint');
    status.setAttribute('role','status');
    try { box.value = drafts.get(unit) ?? localStorage.getItem(noteKey()) ?? ''; }
    catch { box.value=drafts.get(unit)||'';status.textContent='当前浏览器未开放本地存储。'; }
    box.oninput=()=>{drafts.set(unit,box.value);status.textContent='未保存';};
    const save = btn('保存本机笔记',()=>{
      try {
        if (!box.value.trim()) localStorage.removeItem(noteKey());
        else localStorage.setItem(noteKey(),box.value);
        drafts.delete(unit);
        status.textContent = box.value.trim()?'已保存到本机浏览器':'已清空本课笔记';
      } catch { status.textContent='无法写入本机，请先复制笔记留存。'; }
    },'qm-primary');
    const author = el('div','qm-paper qm-second',el('span','qm-kicker','本课二轮重点'),
      el('h3','',cards[unit][6]),box,el('div','qm-actions',save,status),
      el('p','qm-hint','笔记只保存在当前浏览器，不随成绩同步。清除站点数据前请另存。'));
    const input = fileInput(false);
    const add = btn('添加本课文件',()=>input.click());
    section.append(author,el('div','qm-import',el('div','qm-actions',add,input,
      el('span','qm-faint','本次打开可用 · 图片 / 视频 / PDF')),
      el('p','qm-hint','长期保留时，把文件放进「'+cards[unit][0]+' '+cards[unit][1]+' / 90_二轮补充」。'+
        (standalone?'运行「更新二轮目录.cmd」后刷新本页。':'再次接入资料库即可。'))));
  }
  function notify(text) {
    message=text;
    const e=get(shelf,'.qm-message');
    if (e) e.textContent=text;
  }
  function repaint() {
    if (!standalone) document.querySelectorAll('.qm-entry').forEach(updateEntry);
    if (shelf && !pick) draw();
  }
  function fileInput(folder) {
    const input=el('input');
    input.type='file';
    input.hidden=true;
    input.multiple=true;
    input.setAttribute('aria-label',folder?'选择七科复习资料库根目录':'添加本课二轮文件');
    if (folder) input.setAttribute('webkitdirectory','');
    else input.accept='.png,.jpg,.jpeg,.webp,.avif,.gif,.bmp,.jfif,.mp4,.webm,.mov,.m4v,.pdf';
    input.onchange=async()=>{
      if (running || !input.files.length) return;
      running=true;
      const files=Array.from(input.files), target=unit;
      input.value='';
      notify('正在本机整理文件…');
      try {
        if (folder) await folderLoad(files);
        else {
          const chosen=files.filter(f=>localExt.test(f.name)&&f.size>0 && safePath(f.name));
          const count=await addFiles(chosen.map(file=>({
            file, row:future('00_当前/'+cards[target][0]+' '+cards[target][1]+'/90_二轮补充/'+file.name)
          })));
          notify('本次新加 '+count+' 份。重复或格式不支持的文件已略过。');
        }
      } catch (e) {
        notify(e.message?.startsWith('请选') || e.message?.startsWith('目录中') ? e.message :
          '未能读取文件。请检查目录和文件格式后再试。');
      } finally {
        running=false;
        repaint();
      }
    };
    return input;
  }
  async function addFiles(candidates) {
    let n=0;
    for (const {file,row} of candidates) {
      if (!row || !file.size || (file.type && /html|javascript|svg/i.test(file.type))) continue;
      const u=row.units[0];
      let sig=file.name+'|'+file.size+'|'+file.lastModified;
      if (window.crypto?.subtle && file.size<=32*1024*1024) {
        const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
        sig=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('').slice(0,14);
      }
      const equal=rows.find(x=>x.round===2 && x.units.includes(u) && (x.id===sig || x.id==='extra:'+sig || (row.src===x.src && !x.file)));
      if (equal) continue;
      const item={...row,file,id:'extra:'+sig};
      added.push(item);rows.push(item);n++;
    }
    return n;
  }
  async function folderLoad(files) {
    const map=new Map();
    for (const file of files) {
      const p=file.webkitRelativePath.split('/').slice(1).join('/');
      if (safePath(p) && /^(?:0[1-7]_|99_目录附件\/)/.test(p)) map.set(p,file);
    }
    const manifest=map.get('99_目录附件/逐课资料.json');
    if (!manifest || manifest.size>2*1024*1024) throw Error('请选择「七科复习资料库」根目录，需含逐课资料.json。');
    const data=JSON.parse(await manifest.text());
    refreshRows(data,map);
    const next=[];
    for (const [path,file] of map) {
      const row=future(path);
      if (row) next.push({row,file});
    }
    await addFiles(next);
    notify('已接入 '+localItems.length+' 份原资料。本次打开优先从本机读取。');
  }
  function libraryTools() {
    const status=el('p','qm-message',message);
    status.setAttribute('role','status');
    const tools=el('div','qm-library');
    if (standalone) {
      const a=link('回到网上课堂','https://'+owner+'.github.io/zsb-study-home/study/qike/index.html#/lesson/'+unit+'/link');
      tools.append(el('span','qm-faint','本机资料库 · 原文件按需打开'),a);
    } else {
      const pickDir=fileInput(true);
      tools.append(btn(localItems.length?'重新选择资料库':'接入本机资料库',()=>pickDir.click(),'qm-text'),pickDir);
      if (localItems.length || added.length) tools.append(btn('断开本机文件',()=>{
        localItems=[];added=[];rows=baseRows;resources.clear();
        notify('已断开。原文件和笔记保持不变。');repaint();
      },'qm-text'));
      tools.append(el('p','qm-hint','电脑可选「七科复习资料库」根目录，补充课堂原图和二轮材料。只在本页读取，不上传。'));
    }
    section.append(status,tools);
  }
  if (standalone) {
    try {
      refreshRows(window.QikeLocalCatalog,new Map());
      for (const item of window.Q_ADDED || []) {
        const r=future(item.file);
        if (r && !rows.some(x=>x.src===r.src)) rows.push(r);
      }
      const route=()=>open(cards[location.hash.slice(1)]?Number(location.hash.slice(1)):10,'guide');
      window.addEventListener('hashchange',route);
      route();
    } catch {
      get(document,'[data-local-shelf]').textContent='请从完整的七科复习资料库打开，检查目录附件是否齐全。';
    }
  } else {
    window.addEventListener('pagehide',()=>{if(shelf) close();});
    window.addEventListener('hashchange',()=>{if(shelf) close();});
    window.addEventListener('lessonchange',e=>{if(shelf && e.detail?.id!==unit) close();});
    window.QikeShelf=Object.freeze({entry});
  }
})();
