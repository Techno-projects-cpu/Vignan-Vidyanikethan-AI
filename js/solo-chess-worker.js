import { chooseComputerMove } from './solo-chess.js?v=121';
self.onmessage = ({data}) => {
  try { const result=chooseComputerMove(data.state,{level:data.level,maxNodes:1800,maxTimeMs:data.level==='easy'?20:80});self.postMessage({id:data.id,...result}); }
  catch { self.postMessage({id:data.id,error:'The local opponent could not choose a move. Try again or restart.'}); }
};
