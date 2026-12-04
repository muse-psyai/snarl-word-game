import { Game } from './game.js';
import { solve } from './solver.js';
export function stageShot(name, seed=42) {
  const game=new Game(seed);
  if(name==='start') return {game,screen:'title'};
  if(name==='play'||name==='snarled') { game.pull('HEN'); game.speech="Ooh! OWL popped out at the seam! Now… COW looks tempting, doesn't it?"; if(name==='snarled') {game.pull('COW'); game.speech='AAH! COW stole C from CAT and O, W from OWL! Hit UNDO.'; return {game,screen:'game'};} return {game,screen:'game',pullWord:'OWL',prediction:'CAT'}; }
  if(name==='end') { game.pull('HEN'); game.pull('COW'); game.undo(); game.pull('OWL > CAT'); game.pull('CAT'); while(game.status!=='win') { if(game.status==='clear') game.next(); else if(game.status==='play') game.pull(solve(game.board)[0]); } return {game,screen:'game'}; }
  return {game,screen:'title'};
}
