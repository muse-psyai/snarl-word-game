import { BANK } from './words.js';
import { createRng, generateDeal } from './deal.js';
import { spelling, choices, removeWord, solve, brokenWords, chainSteps, spansSeam } from './solver.js';
export class Game {
  constructor(seed=42, opts={}) { this.seed=seed; this.fixtureFirst=!!opts.fixture; this.rng=createRng(seed); this.round=1; this.score=5; this.lives=3; this.stats={pulls:0,shots:0,seams:0,snarls:0,hints:0,chains:0,bestChain:0}; this.startRound(); }
  startRound() { this.deal=generateDeal(this.round,this.rng,this.round===1&&this.fixtureFirst); this.board=this.deal.board.slice(); this.ticks=[]; this.history=[]; this.status='play'; this.reveal=null; this.calledShot=null; this.seam=null; this.broken=[]; this.hintWord=null; this.log=[]; this.feedback='Find a word in one unbroken run and give it a pull.'; this.replay=''; this.pose='idle'; this.speech=this.round===1 ? "Three little words are hiding in here. Let's start with one you can see!" : this.round===4 ? 'Last knot! The big one. Steady paws.' : "Ooh, this one's knottier."; this.roundStats={seams:0,shots:0}; }
  event(line) { this.log.unshift(line); this.log=this.log.slice(0,5); }
  pull(input) {
    if (this.status!=='play') return false;
    const parts=input.split('>'), raw=parts[0].trim(), word=raw.toUpperCase(), old=spelling(this.board);
    if (!/^[a-z]+$/i.test(raw) || !BANK.has(word) || !old.includes(word)) { this.pose='worried'; this.speech="I can't find that one in the string."; this.feedback='That word isn’t in one piece right now.'; return false; }
    const before=this.board.slice(), move=removeWord(before,word), next=spelling(move.board), previousChoices=choices(old);
    const calls=parts.slice(1).map(x=>x.trim().toUpperCase()).filter(x=>/^[A-Z]+$/.test(x) && BANK.has(x)).slice(0,8);
    const call=calls.length>0, predicted=calls[0]||'';
    const crosses=w => spansSeam(next, move.index, w);
    const reveals=choices(next).filter(w=>!previousChoices.includes(w)&&crosses(w));
    const steps=chainSteps(before, word, calls), hits=steps.length-1, final=steps.at(-1);
    const credit=10+steps.slice(1).reduce((n,_,i)=>n+10+10*(i+1),0);
    this.history.push({board:before,ticks:[...this.ticks],credit,word,reveal:this.reveal,calledShot:this.calledShot,seam:this.seam,feedback:this.feedback,replay:this.replay});
    this.board=final.board; this.score+=credit; this.stats.pulls+=1+hits; this.hintWord=null; this.seam=final.index;
    for(const st of steps) { const removed=st.removed; for(let id=0;id<this.deal.sources.length;id++) { const w=this.deal.sources[id]; if (removed.some((t,i)=>t.source===id && t.index===0 && [...w].every((_,j)=>removed[i+j]?.source===id && removed[i+j]?.index===j))) if(!this.ticks.includes(id)) this.ticks.push(id); } }
    this.calledShot=hits?steps.slice(1).map(st=>st.word).join(' > '):null;
    // If the chain stopped early, name what the seam actually gave at the stop point.
    let stopReveal=null;
    if (call && hits<calls.length) {
      const fs=spelling(final.board), prevStr=steps.length>=2?spelling(steps.at(-2).board):old;
      stopReveal=choices(fs).filter(w=>!choices(prevStr).includes(w)&&spansSeam(fs,final.index,w))[0]||null;
    }
    this.reveal=hits? (stopReveal?{word:stopReveal,called:false}:null) : (reveals.length?{word:reveals[0],called:false}:null);
    this.event(`▸ PULL ${word}  +10`);
    if(reveals.length) { this.stats.seams+=reveals.length; this.roundStats.seams+=reveals.length; this.event(`✦ SEAM ${reveals.join(', ')}`); }
    steps.slice(1).forEach((st,i)=>{ this.stats.shots++; this.roundStats.shots++; this.event(`▸ PULL ${st.word}  +10`); this.event(`★ CALL ${i+1} HIT +${10*(i+1)}`); });
    if(hits>=2) { this.stats.chains++; this.stats.bestChain=Math.max(this.stats.bestChain,hits); this.event(`★ CHAIN ×${hits}!`); }
    this.replay=`${old.slice(0,move.index)}[${word}]${old.slice(move.index+word.length)} → ${next.slice(0,move.index)}|${next.slice(move.index)}${steps.slice(1).map(st=>` → [${st.word}] pulled`).join('')}`;
    const chainWords=steps.slice(1).map(st=>st.word).join(', then ');
    this.feedback=!call ? `You pulled ${word}. The ends snapped together${this.reveal ? ` and ${this.reveal.word} appeared across the seam` : ''}!`
      : hits===calls.length ? (hits>=2 ? `CHAIN ×${hits}! You pulled ${word}, then ${chainWords} — every call landed and popped away in a row!` : `You pulled ${word}, then ${predicted} appeared across the seam and popped away too!`)
      : hits>0 ? `Chain ×${hits} — ${chainWords} popped, but call ${hits+1} (${calls[hits]}) missed: the seam gave ${stopReveal||'nothing'} instead. No harm done!`
      : `You pulled ${word}. The ends snapped together${this.reveal ? ` and ${this.reveal.word} appeared across the seam` : ''}! (You called ${predicted} — ${this.reveal ? `the seam gave ${this.reveal.word} instead` : 'the seam gave nothing this time'}.)`;
    this.pose=hits>=2?'cheer':hits?'smug':this.reveal?'delight':'happy';
    this.speech=hits>=2&&hits===calls.length?`CHAIN ×${hits}! Every single call landed!`:hits===calls.length&&hits===1?"CALLED IT! You're a natural.":hits>0?`Chain ×${hits}! Then the seam gave ${stopReveal||'nothing'} instead of ${calls[hits]}.`:call? (this.reveal ? `Not quite — you called ${predicted}, but the seam gave ${this.reveal.word}!` : `Not quite — the seam didn't give ${predicted}. No harm done!`):this.reveal?`Ooh! ${this.reveal.word} popped out at the seam!`:`${word}, out you come!`;
    // Judge the original pull; the automatic intact words cannot cause a snarl.
    if(next && solve(move.board)===null) { this.status='snarled'; this.broken=brokenWords(this.deal.sources,before,move.removed); this.fatalWord=word; this.pose='panic'; this.speech="AAH! I'm all knotted up!"; this.stats.snarls++; this.event('✖ SNARLED'); }
    else if(!this.board.length) { this.score+=10*this.round; this.status='clear'; this.pose='cheer'; this.speech=hits>=2?'CHAIN CLEAR! Every call landed and the board is tidy!':hits?'CALLED IT! The chain popped the board clear!':'All untangled! Smooth as silk.'; this.event(`✦ ROUND CLEAR +${10*this.round}`); }
    return true;
  }
  undo() { const h=this.history.at(-1); if(!h || this.score<h.credit+5) { this.speech=h ? `UNDO needs ${h.credit+5} points.` : 'Nothing to undo in this round.'; this.pose='worried'; return false; } this.history.pop(); this.score-=h.credit+5; Object.assign(this,{board:h.board,ticks:h.ticks,reveal:h.reveal,calledShot:h.calledShot,seam:h.seam,feedback:h.feedback,replay:h.replay,status:'play',broken:[],hintWord:null,pose:'idle',speech:'Phew. Like it never happened.'}); this.event('↶ UNDO  −5'); return true; }
  reset() { if(!this.history.length) { this.speech='Already at the original deal.'; return false; } this.score=Math.max(0,this.score-this.history.reduce((n,h)=>n+h.credit,0)); this.lives--; if(!this.lives) {this.status='lose';this.pose='lose';this.speech="I'm… a little… unravelled. One more go?";return true;} this.board=this.deal.board.slice(); this.ticks=[]; this.history=[]; this.status='play'; this.reveal=null; this.calledShot=null; this.seam=null; this.broken=[]; this.hintWord=null; this.pose='idle'; this.speech="Un-knotted! Let's try that again."; this.feedback='The round is reset. Find a word in one unbroken run.'; this.replay=''; this.event('⟲ RESET −1 ♥'); return true; }
  hint() { if(this.status!=='play') return false; const route=solve(this.board); if(!route?.length || this.score<5) {this.pose='worried';this.speech=this.score<5?'A hint needs 5 points.':'Try UNDO or RESET.';return false;} this.score-=5; this.stats.hints++; this.hintWord=route[0]; this.pose='thinking'; this.speech=`Psst. ${route[0]} is safe.`; this.event('? HINT −5'); return true; }
  next() { if(this.status!=='clear') return; if(this.round===4) {this.status='win';this.pose='win';this.speech='We did it! The whole table is TIDY!';} else {this.round++;this.startRound();} }
}
