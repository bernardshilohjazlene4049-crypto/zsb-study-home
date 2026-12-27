/* Pair codes live in a URL fragment, never in the request or the permanent
   route. Strip it before loading analytics, other site scripts or the router. */
(()=>{
  'use strict';
  let pending;
  function take(){
    if(!/^#pair=/.test(location.hash))return false;
    const value=location.hash.slice(6);
    pending=/^[\w-]{22}$/.test(value)?value:'invalid';
    history.replaceState(null,'',location.pathname+location.search+'#/home');
    return true;
  }
  take();
  window.takeStudyPair=()=>{const result=pending;pending=undefined;return result};
  window.addEventListener('hashchange',()=>{
    if(take())window.dispatchEvent(new Event('qike:link'));
  },true);
})();
