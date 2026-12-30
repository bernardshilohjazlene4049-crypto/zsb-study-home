/* The same validation rules are used for file import and cloud sync. Keep UI
   preferences, navigation stack, other apps and pairing secrets out of the vault. */
(function(root){
  'use strict';
  const prefix = 'qike128.revision4.';
  const paper = root.QikePaperMerge;
  const include = key => /^(?:drafts\/|repairs\/|practice\/|lab\/|experiment\/|progress\/(?:last$|unit\/))/.test(key);
  const fail = code => {throw Object.assign(Error(code),{code})};
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  const copy = x => JSON.parse(JSON.stringify(x));
  function same(x,y) {
    if (x === y) return true;
    if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Array.isArray(x) !== Array.isArray(y)) return false;
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every(k=>Object.prototype.hasOwnProperty.call(y,k) && same(x[k],y[k]));
  }
  const semantic = x => ({...x,rev:0});
  const equal = (a,b) => same(a.values,b.values) && same(semantic(a.exam),semantic(b.exam));
  const examFields = new Set(['schema','rev','plan','history','current','notes','stars','previewRead','paperClicks','declaredRead','itemReads','keysRead']);
  function connect(store,core,shelf){
    function validate(x){
      if (!obj(x) || !obj(x.values) || !obj(x.exam) || Object.keys(x).length!==2 ||
        Object.keys(x.exam).some(k=>!examFields.has(k)) || !core.validate(x.exam)) fail('FORMAT');
      const items=Object.entries(x.values);
      if (items.length>6000 || items.some(([k,v])=>k.startsWith('paper/') ? !paper?.valid(k,v) : !include(k)||!shelf.validRecord(k,v))) fail('FORMAT');
      return x;
    }
    function capture(){
      if(root.PaperDesk?.hasUnsaved())fail('PAPER_UNSAVED');
      if (shelf.hasUnsaved() || root.hasUnsavedLessons?.() || !core.readyForSync()) fail('UNSAVED');
      const values = {};
      for (let i=0;i<store.length;i++) {
        const name = store.key(i);
        const field=paper?.field(name);
        if(field){
          let value;
          try{value=JSON.parse(store.getItem(name))}catch{fail('PAPER_INVALID')}
          if(!paper.valid(field,value))fail('PAPER_INVALID');
          values[field]=value;
          continue;
        }
        if (!name?.startsWith(prefix)) continue;
        const key = name.slice(prefix.length);
        if (include(key)) values[key]=JSON.parse(store.getItem(name));
      }
      return validate({values,exam:copy(core.db)});
    }
    function apply(before,after) {
      validate(after);
      if(!same(capture(),before)) fail('CHANGED');
      const ops = [];
      for(const field of new Set([...Object.keys(before.values),...Object.keys(after.values)])) {
        const old = before.values[field], value = after.values[field];
        if(same(old,value)) continue;
        const key=paper?.name(field)||prefix+field, raw=store.getItem(key);
        if(old===undefined ? raw!==null : raw===null || !same(JSON.parse(raw),old)) fail('CHANGED');
        ops.push({key,raw,next:value===undefined?null:JSON.stringify(value)});
      }
      // Free space before growing keys. Write the exam last. The coordinator
      // also retains an encrypted checkpoint in case the browser is closed here.
      ops.sort((a,b)=>((a.next?.length||0)-(a.raw?.length||0))-((b.next?.length||0)-(b.raw?.length||0)));
      const written=[];
      const set = (key,text)=>text===null?store.removeItem(key):store.setItem(key,text);
      try {
        for(const op of ops) {
          if(store.getItem(op.key)!==op.raw) fail('CHANGED');
          set(op.key,op.next); written.push(op);
        }
        if(!same(semantic(before.exam),semantic(after.exam))) core.replaceForSync({...copy(after.exam),rev:before.exam.rev});
      } catch(error) {
        try {
          for(const op of written.reverse()) {
            if(store.getItem(op.key)!==op.next) fail('CHANGED');
            set(op.key,op.raw);
          }
        } catch { fail('INTERRUPTED') }
        if(error.code==='CHANGED') throw error;
        fail('QUOTA');
      }
    }
    function merge(base,local,remote,choices={}) {
      validate(local);validate(remote);if(base)validate(base);
      const pick = {...choices};
      let result=root.QikeMerge.merge(base,local,remote,pick);
      // The resume link has no answer content. Never let it block actual study.
      const last=result.conflicts.find(x=>x.kind==='values' && x.field==='progress/last');
      if(last) {
        const when = x => Number.isSafeInteger(x?.at) ? x.at : 0;
        pick[last.key]=when(last.local)>when(last.remote)?'local':'remote';
        result=root.QikeMerge.merge(base,local,remote,pick);
      }
      // Merge only independent read/unread flags. Answers and whole-record
      // deletions still go through the original conflict and backup flow.
      result.conflicts=result.conflicts.filter(c=>{
        if(c.kind!=='values'||c.missing||!c.field.endsWith('/ws-guide'))return true;
        const joined=root.QikeCBGuide?.mergeReading?.(c.field,base?.values[c.field],c.local,c.remote);
        if(joined==null)return true;
        result.snapshot.values[c.field]=joined;
        return false;
      });
      // Paper checks have their own conflict keys and step bounds. Unrelated
      // lesson and exam choices remain subject to the usual three-way merge.
      paper?.integrate(result,base,local,remote,pick);
      // If combining time spent across devices would exceed an exam's cap,
      // require an explicit choice of a valid whole attempt.
      const x=result.snapshot;
      if(!core.validate(x.exam) && x.exam.current && local.exam.current && remote.exam.current &&
        !result.conflicts.some(v=>v.kind==='current')) {
        const field='current';
        x.exam.current=pick[field]==='remote'?remote.exam.current:local.exam.current;
        if(!['local','remote'].includes(pick[field])) result.conflicts.push({key:field,kind:field,field,local:local.exam.current,remote:remote.exam.current});
      }
      validate(x);
      return result;
    }
    return {capture,validate,apply,merge};
  }
  root.QikeRecords = Object.freeze({connect,equal,same});
})(typeof window === 'undefined' ? globalThis : window);
