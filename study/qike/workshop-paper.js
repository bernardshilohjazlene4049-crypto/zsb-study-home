(function(){
 'use strict';
 const pages=[...document.querySelectorAll('article')],list=document.getElementById('list'),print=document.getElementById('print'),range=document.getElementById('range');
 let current;
 function filter(){
  let n=0;
  for(const page of pages){
   page.hidden=page!==current&&!(current&&page.className===current.className&&(range.value==='all'||range.value==='sub'&&current.dataset.subject===page.dataset.subject));
   if(!page.hidden)n++;
  }
  const ebook=document.getElementById('ebook');
  const isKey=current?.className==='key';
  ebook.textContent=isKey?'参考 PDF':'记录单 PDF';
  ebook.href='打印试卷/'+(isKey?'14_68课评分参考.pdf':'13_68课实验记录单.pdf')+(current?'#page='+(pages.indexOf(current)%68+1):'');
  if(current)print.textContent='打印'+(current.className==='key'?'参考':'记录单')+' · '+n+' 页';
 }
 function show(){
  current=pages.find(e=>e.id===location.hash.slice(1));
  print.hidden=range.parentElement.hidden=!current;list.hidden=!!current;range.value='one';filter();
  const title=(current||list).querySelector('h1,h2');
  document.title=title.textContent+(current?(current.className==='key'?' · 自评参考':' · 实验记录单'):'')+' · 七科自习室';
  title.tabIndex=-1;title.focus({preventScroll:true});scrollTo(0,0);
 }
 range.onchange=filter;print.onclick=()=>window.print();
 addEventListener('hashchange',show);show();
})();
