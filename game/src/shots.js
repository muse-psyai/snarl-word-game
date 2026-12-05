import { Game } from './game.js';
import { solve } from './solver.js';
export function stageShot(name, seed=42) {
  const game=new Game(seed,{fixture:true});
  if(name==='start') return {game,screen:'title'};
  if(name==='play'||name==='snarled') { game.pull('HEN'); game.speech="OWL at the seam! Now… COW looks tempting, doesn't it?"; if(name==='snarled') {game.pull('COW'); game.speech='AAH! COW stole C from CAT and O, W from OWL! Hit UNDO.'; return {game,screen:'game'};} return {game,screen:'game',pullWord:'OWL',prediction:['CAT']}; }
  if(name==='end') { const g2=new Game(2); const script=['PAN','PEAR','APE','CAKE','EEL','FOOT','BOX','FAN','GULL','SEA > GOOSE > DISH','FARM','BERRY','MILK','POTATO','WINDOW','CARROT']; for(const mv of script) { while(g2.status==='clear') g2.next(); g2.pull(mv); } while(g2.status==='clear') g2.next(); return {game:g2,screen:'game'}; }
  return {game,screen:'title'};
}
