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
