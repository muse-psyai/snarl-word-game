import { BANK } from './words.js';
import { createRng, generateDeal } from './deal.js';
import { spelling, choices, removeWord, solve, brokenWords, chainSteps, spansSeam } from './solver.js';
export class Game {
  constructor(seed=42, opts={}) { this.seed=seed; this.fixtureFirst=!!opts.fixture; this.mode=opts.endless?'endless':(opts.mode||'normal'); this.dailyLabel=opts.dailyLabel||''; this.rng=createRng(seed); this.round=1; this.score=5; this.lives=3; this.stats={pulls:0,shots:0,seams:0,snarls:0,hints:0,chains:0,bestChain:0}; this.startRound(); }
  startRound() { this.deal=generateDeal(this.round,this.rng,this.round===1&&this.fixtureFirst); this.board=this.deal.board.slice(); this.ticks=[]; this.history=[]; this.status='play'; this.reveal=null; this.calledShot=null; this.seam=null; this.broken=[]; this.hintWord=null; this.log=[]; this.feedback=''; this.roundStartStats={...this.stats}; this.replay=''; this.pose='idle'; this.speech=this.round===1 ? "Three little words are hiding in here. Let's start with one you can see!" : this.round===4 ? 'Last knot! The big one. Steady paws.' : "Ooh, this one's knottier."; this.roundStats={seams:0,shots:0}; }
  event(line) { this.log.unshift(line); this.log=this.log.slice(0,5); }
  pull(input, at=-1) {
    if (this.status!=='play') return false;
    const parts=input.split('>'), raw=parts[0].trim(), word=raw.toUpperCase(), old=spelling(this.board);
    if (!/^[a-z]+$/i.test(raw) || !BANK.has(word) || !old.includes(word)) { this.pose='worried'; this.speech=''; this.feedback='Not a listed word here.'; return false; }
    if (at>=0 && old.slice(at,at+word.length)!==word) at=-1;
    const before=this.board.slice();
    const calls=parts.slice(1).map(x=>x.trim().toUpperCase()).filter(x=>/^[A-Z]+$/.test(x) && BANK.has(x)).slice(0,8);
    const call=calls.length>0;
    const stepsAll=chainSteps(before, word, calls, at); if(!stepsAll) return false;
    let fatal=-1;
    for(let k=0;k<stepsAll.length;k++){ if(stepsAll[k].board.length && solve(stepsAll[k].board)===null){ fatal=k; break; } }
    const steps=fatal>=0?stepsAll.slice(0,fatal+1):stepsAll;
    const hits=steps.length-1, final=steps.at(-1), move=steps[0], next=spelling(move.board);
    const credit=10+steps.slice(1).reduce((n,_,i)=>n+10+10*(i+1),0);
    const stepReveals=[]; { let prevStr=old; for(const st of steps){ const ns=spelling(st.board); stepReveals.push(choices(ns).filter(w=>!choices(prevStr).includes(w)&&spansSeam(ns,st.index,w))); prevStr=ns; } }
    const allReveals=[...new Set(stepReveals.flat())];
    this.history.push({board:before,ticks:[...this.ticks],credit,word,reveal:this.reveal,calledShot:this.calledShot,seam:this.seam,feedback:this.feedback,replay:this.replay,stats:{...this.stats},roundStats:{...this.roundStats}});
    this.board=final.board; this.score+=credit; this.stats.pulls+=1+hits; this.hintWord=null; this.seam=final.index;
    for(const st of steps) { const removed=st.removed; for(let id=0;id<this.deal.sources.length;id++) { const w=this.deal.sources[id]; if (removed.some((t,i)=>t.source===id && t.index===0 && [...w].every((_,j)=>removed[i+j]?.source===id && removed[i+j]?.index===j))) if(!this.ticks.includes(id)) this.ticks.push(id); } }
    this.stats.seams+=allReveals.length; this.roundStats.seams+=allReveals.length;
    if(hits){ this.stats.shots+=hits; this.roundStats.shots+=hits; }
    if(hits>=2){ this.stats.chains++; this.stats.bestChain=Math.max(this.stats.bestChain,hits); }
    this.calledShot=hits?steps.slice(1).map(st=>st.word).join(' > '):null;
    const lastReveals=stepReveals.at(-1);
    this.reveal=fatal>=0?null:(lastReveals.length?{word:lastReveals[0],called:false}:null);
    this.event(`▸ ${[word,...steps.slice(1).map(st=>st.word)].join(' > ')} · +${credit}`);
    if(allReveals.length) this.event(`✦ SEAM ${allReveals.join(', ')}`);
    this.replay=`${old.slice(0,move.index)}[${word}]${old.slice(move.index+word.length)} → ${next.slice(0,move.index)}|${next.slice(move.index)}${steps.slice(1).map(st=>` → [${st.word}]`).join('')}`;
    this.feedback=fatal>=0||!call||hits===calls.length?'':`Call ${hits+1} missed: ${calls[hits]}.${this.reveal?` The seam gave ${this.reveal.word}.`:''}`;
    if(fatal>=0) { const fst=steps[fatal], prevBoard=fatal===0?before:steps[fatal-1].board; this.status='snarled'; this.broken=brokenWords(this.deal.sources,prevBoard,fst.removed); this.fatalWord=fst.word; this.pose='panic'; this.speech="AAH! I'm all knotted up!"; this.stats.snarls++; this.event('✖ SNARLED'); }
    else if(!this.board.length) { this.score+=10*this.round; this.status='clear'; this.pose='cheer'; this.speech=hits>=2?'CHAIN CLEAR!':hits?'CALLED IT — board clear!':'All untangled!'; this.event(`✦ ROUND CLEAR +${10*this.round}`); }
    else {
      this.pose=hits>=2?'cheer':hits?'smug':this.reveal?'delight':'happy';
      this.speech=hits&&hits===calls.length?(hits>=2?`CHAIN ×${hits}! Every call landed!`:"CALLED IT! You're a natural."):hits>0?'':call?'':this.reveal?`Ooh! ${this.reveal.word} at the seam!`:'';
    }
    return true;
  }
  undo() { if(this.status!=='play'&&this.status!=='snarled') return false; const h=this.history.at(-1); if(!h || this.score<h.credit+5) { this.speech=h ? `UNDO needs ${h.credit+5} points.` : 'Nothing to undo in this round.'; this.pose='worried'; return false; } this.history.pop(); this.score-=h.credit+5; Object.assign(this,{board:h.board,ticks:h.ticks,reveal:h.reveal,calledShot:h.calledShot,seam:h.seam,feedback:h.feedback,replay:h.replay,status:'play',broken:[],hintWord:null,pose:'idle',speech:'Phew. Like it never happened.'}); this.stats={...h.stats}; this.roundStats={...h.roundStats}; this.event('↶ UNDO  −5'); return true; }
  reset() { if(this.status!=='play'&&this.status!=='snarled') return false; if(!this.history.length) { this.speech='Already at the original deal.'; return false; } this.score=Math.max(0,this.score-this.history.reduce((n,h)=>n+h.credit,0)); this.lives--; if(!this.lives) {this.status='lose';this.pose='lose';return true;} this.board=this.deal.board.slice(); this.ticks=[]; this.history=[]; this.status='play'; this.reveal=null; this.calledShot=null; this.seam=null; this.broken=[]; this.hintWord=null; this.pose='idle'; this.speech="Un-knotted! Let's try that again."; this.feedback=''; this.replay=''; this.stats={...this.roundStartStats,hints:this.stats.hints,snarls:this.stats.snarls}; this.roundStats={seams:0,shots:0}; this.event('⟲ RESET −1 ♥'); return true; }
  hint() { if(this.status!=='play') return false; const route=solve(this.board); if(!route?.length) {this.pose='worried';this.speech='Try UNDO or RESET.';return false;} if(this.hintWord===route[0]) {this.pose='thinking';this.speech=`Psst. ${route[0]} is safe.`;return true;} if(this.score<5) {this.pose='worried';this.speech='A hint needs 5 points.';return false;} this.score-=5; this.stats.hints++; this.hintWord=route[0]; this.pose='thinking'; this.speech=`Psst. ${route[0]} is safe.`; this.event('? HINT −5'); return true; }
  next() { if(this.status!=='clear') return; if(this.round===4&&this.mode!=='endless') {this.status='win';this.pose='win';} else {this.round++;this.startRound();} }
}
