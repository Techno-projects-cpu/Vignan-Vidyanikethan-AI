/** Reject excess AI work without an unbounded queue. One lease per response. */
export function createCapacityGate(limit=8){
 let active=0;
 return {get active(){return active;},acquire(){if(active>=limit)return null;active++;let released=false;return()=>{if(!released){released=true;active--;}};}};
}
