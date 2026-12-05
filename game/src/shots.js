import { Game } from './game.js';
import { solve } from './solver.js';
export function stageShot(name, seed=42) {
  const game=new Game(seed,{fixture:true});
  if(name==='start') return {game,screen:'title'};
  if(name==='snarled') { game.pull('HEN'); game.pull('COW'); game.speech='AAH! COW stole C from CAT and O, W from OWL! Hit UNDO.'; return {game,screen:'game'}; }
  if(name==='play') { const g2=new Game(2); let guard=0; while(g2.round<4&&guard++<200){ if(g2.status==='clear'){g2.next();continue;} const r=solve(g2.board); if(!r)break; g2.pull(r[0]); } g2.pull('MILK'); g2.pull('WINDOW'); g2.pull('FARM'); g2.speech='FARM opened BERRY! Calling POTATO, then CARROT!'; return {game:g2,screen:'game',pullWord:'BERRY',prediction:['POTATO','CARROT']}; }
  if(name==='how') return {game,screen:'title'};
  if(name==='end') { const g2=new Game(2); const script=['PAN','PEAR','APE','CAKE','EEL','FOOT','BOX','FAN','GULL','SEA > GOOSE > DISH','FARM','BERRY','MILK','POTATO','WINDOW','CARROT']; for(const mv of script) { while(g2.status==='clear') g2.next(); g2.pull(mv); } while(g2.status==='clear') g2.next(); return {game:g2,screen:'game'}; }
  return {game,screen:'title'};
}
