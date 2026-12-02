/** Reject excess AI work without an unbounded queue. One lease per response. */
export function createCapacityGate(limit=8){
 let active=0;
 return {get active(){return active;},acquire(){if(active>=limit)return null;active++;let released=false;return()=>{if(!released){released=true;active--;}};}};
}

/** Spread first attempts over official keys without promoting student keys. */
export function createKeyRotation(){
 let cursor=0;
 return keys=>{if(!keys.length)return [];const start=cursor++%keys.length;cursor%=1000000;return [...keys.slice(start),...keys.slice(0,start)];};
}

/** Fair across providers first, then keys, regardless of keys per provider. */
export function createProviderRotation(){
 let turn=0;const keyTurns=new Map();
 return upstreams=>{
  const groups=new Map();
  for(const upstream of upstreams){const id=upstream.id;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(upstream);}
  const ids=[...groups.keys()];if(!ids.length)return [];
  const start=turn++%ids.length;turn%=1000000;
  const ordered=[...ids.slice(start),...ids.slice(0,start)].map(id=>{
   const keys=groups.get(id),offset=(keyTurns.get(id)||0)%keys.length;keyTurns.set(id,(offset+1)%keys.length);
   return [...keys.slice(offset),...keys.slice(0,offset)];
  });
  const result=[];for(let i=0;i<Math.max(...ordered.map(keys=>keys.length));i++)for(const keys of ordered)if(keys[i])result.push(keys[i]);return result;
 };
}
