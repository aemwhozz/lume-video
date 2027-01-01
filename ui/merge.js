'use strict';
// Two people can change one film at once: the person here and the agent beside them.
// merge keeps what each side changed since `base`. Where both changed the same thing, `prefer` says who stays.
window.lumeMerge=function(base,mine,theirs,prefer='mine'){
 const copy=x=>x===undefined?undefined:structuredClone(x),plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 // The order of the keys says nothing, and a key without a value is the same as no key.
 const same=(a,b)=>{
  if(Object.is(a,b))return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  if(Array.isArray(a))return a.length===b.length&&a.every((x,i)=>same(x,b[i]));
  return [...new Set([...Object.keys(a),...Object.keys(b)])].every(k=>same(a[k],b[k]));
 };
 const clashes=[];
 const value=(b,m,t,name)=>{
  if(same(m,b)||same(m,t))return copy(t);
  if(same(t,b))return copy(m);
  if(plain(m)&&plain(t)){
   const old=plain(b)?b:{},out={};
   for(const k of new Set([...Object.keys(t),...Object.keys(m)])){const x=value(old[k],m[k],t[k],name?name+'.'+k:k);if(x!==undefined)out[k]=x}
   return out;
  }
  clashes.push(name);return copy(prefer==='mine'?m:t);
 };
 // Lists are matched by id. The side that changed the order decides it, and additions stay beside their neighbour.
 const list=(b=[],m=[],t=[],name,key=x=>x.id)=>{
  const find=(l,id)=>l.find(x=>key(x)===id),ids=l=>l.map(key),order=l=>ids(l).filter(id=>[b,m,t].every(x=>find(x,id)));
  const first=same(order(m),order(b))?[t,m]:[m,t],out=ids(first[0]);
  first[1].forEach((x,i)=>{if(!out.includes(key(x)))out.splice(i?out.indexOf(key(first[1][i-1]))+1:0,0,key(x))});
  return out.flatMap(id=>{
   const x=value(find(b,id),find(m,id),find(t,id),name+'.'+id);return x===undefined?[]:[x];
  });
 };
 const out=copy(theirs);
 // A cut is one decision: two sides moving borders could overlap, so the shots are only joined when the result still fits.
 const clips=list(base.clips,mine.clips,theirs.clips,'clips'),used=clips.filter(c=>!c.repeat).sort((a,b)=>a.start-b.start);
 const fits=clips.length&&used.every((c,i)=>c.end-c.start>=.039&&(!i||c.start>=used[i-1].end));
 if(fits)out.clips=clips;else{out.clips=copy(prefer==='mine'?mine.clips:theirs.clips);clashes.push('clips')}
 for(const k of ['overlays','audioTracks'])if([base,mine,theirs].some(x=>x[k]))out[k]=list(base[k],mine[k],theirs[k],k);
 out.notes=list(base.notes,mine.notes,theirs.notes,'notes',x=>x.id||JSON.stringify([x.beat,x.source,x.text]));
 for(const k of ['designs','style','corrections','mix']){const x=value(base[k],mine[k],theirs[k],k);if(x===undefined)delete out[k];else out[k]=x}
 // Only what a person can change here counts. Approvals and renders belong to a saved revision.
 const parts=['clips','designs','style','notes','corrections','mix','overlays','audioTracks'],changed=!parts.every(k=>same(out[k],theirs[k]));
 return {edit:out,clashes:[...new Set(clashes)],changed};
};
