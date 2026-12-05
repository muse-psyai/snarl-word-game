import { Game } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { Sound } from './sound.js';
import { choices, spelling, removeWord, chainSteps } from './solver.js';
const app=document.querySelector('#app'), params=new URLSearchParams(location.search); let seed=params.has('seed')?Number(params.get('seed'))>>>0:(Math.random()*4294967296)>>>0; const sound=new Sound();
const characters=['svg','a','b'];
let character=characters.includes(params.get('char'))?params.get('char'):'svg';
let shot0=stageShot(params.get('shot')||'start',seed), {game,screen}=shot0, selected=[], pullWord=shot0.pullWord||'', prediction=shot0.prediction||[], demo=false, animating=false;
if(pullWord){const i=spelling(game.board).indexOf(pullWord); if(i>=0) selected=[...pullWord].map((_,j)=>i+j);}
function scale(){ app.style.setProperty('--scale',Math.min(1,innerWidth/1280,innerHeight/800)); }
function draw(){ const scroll=app.querySelector('.shot-chips')?.scrollTop || 0; render(app,game,screen,sound.muted,selected,character,pullWord,prediction); const bank=app.querySelector('.shot-chips');if(bank)bank.scrollTop=scroll; drawThread(); }
function drawThread(){
  const path=app.querySelector('.thread-path'); if(!path)return;
  const tiles=[...app.querySelectorAll('.strand .tile')];
  if(!tiles.length){path.setAttribute('d','');return;}
  const rows=[];
  for(const t of tiles){
    const cy=t.offsetTop+t.offsetHeight/2;
    let row=rows.find(r=>Math.abs(r.cy-cy)<4);
    if(!row){row={cy,left:t.offsetLeft,right:t.offsetLeft+t.offsetWidth};rows.push(row);}
    row.left=Math.min(row.left,t.offsetLeft); row.right=Math.max(row.right,t.offsetLeft+t.offsetWidth);
  }
  rows.sort((a,b)=>a.cy-b.cy);
  let d=`M ${rows[0].left-1400} ${rows[0].cy} L ${rows[0].right+16} ${rows[0].cy}`;
  for(let i=1;i<rows.length;i++){
    const prev=rows[i-1], row=rows[i], yGap=(prev.cy+row.cy)/2;
    const xr=prev.right+16, xl=row.left-16;
    const end=i===rows.length-1?row.right+1400:row.right+16;
    d+=` C ${xr+26} ${prev.cy}, ${xr+26} ${yGap}, ${xr-24} ${yGap} L ${xl+24} ${yGap} C ${xl-26} ${yGap}, ${xl-26} ${row.cy}, ${xl} ${row.cy} L ${end} ${row.cy}`;
  }
  if(rows.length===1)d=`M ${rows[0].left-1400} ${rows[0].cy} L ${rows[0].right+1400} ${rows[0].cy}`;
  path.setAttribute('d',d);
}
function clearSelection(){selected=[];pullWord='';prediction=[];}
function selectWord(word){
  if(game.status!=='play'||!choices(game.board).includes(word))return;
  if(pullWord===word){clearSelection();}
  else {pullWord=word; prediction=[]; const i=spelling(game.board).indexOf(word);selected=[...word].map((_,j)=>i+j);}
  draw();
}
function selectPrediction(word){if(!pullWord)return;const i=prediction.indexOf(word);if(i>=0)prediction.splice(i,1);else if(prediction.length<8)prediction.push(word);draw();}
function act(action,value){
  if(animating)return;
  if(action==='character'||action==='cycle-character'){
    character=action==='character'?value:characters[(characters.indexOf(character)+1)%characters.length];sound.play('button');draw();return;
  }
  if(action==='select-word'){sound.play('button');selectWord(value);return;}
  if(action==='select-prediction'){sound.play('button');selectPrediction(value);return;}
  if(action==='start'||action==='again'){game=new Game(seed);screen='game';clearSelection();sound.play('button');}
  else if(action==='how'){screen='title';clearSelection();sound.play('button');}
  else if(action==='mute'){sound.toggle();if(!sound.muted)sound.play('button');}
  else if(action==='pull'){
    if(!pullWord||game.status!=='play')return;
    return pull();
  }
  else if(action==='undo'){clearSelection();sound.play(game.undo()?'undo':'invalid');}
  else if(action==='reset'){clearSelection();const old=game.lives;game.reset();sound.play(game.status==='lose'?'lose':game.lives<old?'life':'invalid');}
  else if(action==='hint'){sound.play(game.hint()?'hint':'invalid');}
  else if(action==='next'){clearSelection();game.next();sound.play(game.status==='win'?'win':'button');}
  draw();
  if(game.status==='snarled')app.querySelector('[data-action="undo"]')?.focus();
}
async function pull(){
  const word=pullWord, calls=[...prediction], move=calls.length?`${word} > ${calls.join(' > ')}`:word, called=calls.length>0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const before={speech:game.speech,pose:game.pose,log:[...game.log],feedback:game.feedback,replay:game.replay,score:game.score,ticks:[...game.ticks],calledShot:null};
  const old=spelling(game.board), start=old.indexOf(word);
  const steps=chainSteps(game.board, word, calls) || [{word, index:start, board:removeWord(game.board,word).board}];
  const hits=steps.length-1;
  animating=true;
  if(!reduced){
    app.querySelectorAll('.tile').forEach((tile,i)=>{if(i>=start&&i<start+word.length)tile.classList.add('popping');});
    sound.play(hits?'pop-bright':'pull');
    await wait(200);
  }
  const ok=game.pull(move);
  clearSelection();
  if(!ok){sound.play('invalid');draw();animating=false;return;}
  if(reduced){ sound.play(hits?'pop-bright':'pull'); draw(); }
  else if(hits){
    for(let k=1;k<steps.length;k++){
      render(app,{...game,...before,board:steps[k-1].board,status:'play',seam:steps[k-1].index,reveal:{word:steps[k].word,called:true}},screen,sound.muted,[],character,'',[]);
      drawThread();
      app.classList.add('call-burst');
      await wait(380);
      app.classList.remove('call-burst');
      app.querySelectorAll('.tile.called').forEach(tile=>tile.classList.add('popping'));
      sound.popChain(k);
      await wait(200);
    }
    draw();
  } else {
    draw();
  }
  if(game.status==='snarled')sound.play('snarled');else if(game.status==='clear')sound.play('clear');else if(hits)sound.play('called');else if(game.reveal)sound.play('reveal');else if(called)sound.play('miss');
  animating=false;
  if(game.status==='snarled')app.querySelector('[data-action="undo"]')?.focus();
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function runDemo(){
  if(demo)return;demo=true;game=new Game(42,{fixture:true});screen='game';clearSelection();
  game.speech="Three little words are hiding in here. Let's pull one out — watch my paws, one step at a time!";draw();await wait(2200);
  act('select-word','HEN');game.speech='Step one: I tap the word I want to pull — HEN. See it light up, and the button now says PULL HEN.';draw();await wait(2300);
  await act('pull');game.speech='Step two: I press PULL and HEN pops out! The ends snapped together… and OWL appeared across the seam!';draw();await wait(2600);
  act('select-word','COW');game.speech="Next, COW. It looks easy, doesn't it? Watch what happens.";draw();await wait(2000);
  await act('pull');game.speech='AAH! COW stole C from CAT and O, W from OWL! The board is SNARLED — it can never be cleared now.';draw();await wait(2800);
  act('undo');game.speech='UNDO takes that one pull back for −5 score. Phew — board restored.';draw();await wait(2300);
  act('select-word','OWL');game.speech='This time I tap OWL…';draw();await wait(1900);
  act('select-prediction','CAT');game.speech='…and I call my shot: CAT will appear at the seam. See the button? It now says CALL IT: OWL > CAT.';draw();await wait(2400);
  await act('pull');game.speech="CALLED IT! OWL popped, then CAT popped right after — two words in one tap! You're ready for the real knots.";draw();demo=false;
}
app.addEventListener('click',e=>{
  if(animating)return;
  sound.init();const button=e.target.closest('button');if(!button)return;
  if(button.dataset.action==='demo'){sound.play('button');runDemo();return;}
  if(button.dataset.action==='character'||button.dataset.action==='cycle-character'){act(button.dataset.action,button.dataset.character);return;}
  if(demo)return;
  if(button.dataset.word){act('select-word',button.dataset.word);return;}
  if(button.dataset.prediction){act('select-prediction',button.dataset.prediction);return;}
  if(button.dataset.tile!==undefined&&game.status==='play'){
    const i=Number(button.dataset.tile);
    selected=[];
    if(!selected.length||i===selected.at(-1)+1)selected.push(i);else selected=[i];
    const word=selected.map(j=>game.board[j].letter).join('');
    if(choices(game.board).includes(word)){if(pullWord!==word)prediction=[];pullWord=word;}sound.play('button');draw();return;
  }
  if(button.dataset.action)act(button.dataset.action);
});
document.addEventListener('keydown',e=>{
  if(animating){e.preventDefault();return;}
  sound.init();if(demo)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(screen==='game')act('undo');}
  else if(e.key==='Escape'&&screen==='game'){clearSelection();draw();}
  else if(e.key==='?'){e.preventDefault();if(screen==='game')act('hint');}
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='m'){act('mute');}
  else if(e.key==='Enter'&&screen==='game'&&game.status==='play'){e.preventDefault();act('pull');}
  else if(e.key==='Enter'&&screen==='title'&&!e.target.closest('button')){act('start');}
  else if(e.key==='Enter'&&screen==='game'&&game.status==='clear'&&!e.target.closest('button')){act('next');}
  else if(e.key==='Enter'&&game.status==='lose'&&!e.target.closest('button')){act('again');}
});
window.addEventListener('resize',()=>{scale();drawThread();});scale();draw();if(params.has('shot'))app.classList.add('staged');
