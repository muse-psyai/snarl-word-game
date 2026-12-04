import { Game } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { Sound } from './sound.js';
import { choices, spelling } from './solver.js';
const app=document.querySelector('#app'), params=new URLSearchParams(location.search), seed=Number(params.get('seed')??42)>>>0, sound=new Sound();
const characters=['svg','a','b'];
let character=characters.includes(params.get('char'))?params.get('char'):'svg';
let shot0=stageShot(params.get('shot')||'start',seed), {game,screen}=shot0, selected=[], pullWord=shot0.pullWord||'', prediction=shot0.prediction||'', demo=false;
if(pullWord){const i=spelling(game.board).indexOf(pullWord); if(i>=0) selected=[...pullWord].map((_,j)=>i+j);}
function scale(){ app.style.setProperty('--scale',Math.min(1,innerWidth/1280,innerHeight/800)); }
function draw(){ const scroll=app.querySelector('.shot-chips')?.scrollTop || 0; render(app,game,screen,sound.muted,selected,character,pullWord,prediction); const bank=app.querySelector('.shot-chips');if(bank)bank.scrollTop=scroll; }
function clearSelection(){selected=[];pullWord='';prediction='';}
function selectWord(word){
  if(game.status!=='play'||!choices(game.board).includes(word))return;
  if(pullWord===word){clearSelection();}
  else {pullWord=word; const i=spelling(game.board).indexOf(word);selected=[...word].map((_,j)=>i+j);}
  draw();
}
function selectPrediction(word){if(!pullWord)return;prediction=prediction===word?'':word;draw();}
function act(action,value){
  if(action==='character'||action==='cycle-character'){
    character=action==='character'?value:characters[(characters.indexOf(character)+1)%characters.length];draw();return;
  }
  if(action==='select-word'){selectWord(value);return;}
  if(action==='select-prediction'){selectPrediction(value);return;}
  if(action==='start'||action==='again'){game=new Game(seed);screen='game';clearSelection();sound.play('button');}
  else if(action==='how'){screen='title';clearSelection();sound.play('button');}
  else if(action==='mute'){sound.toggle();}
  else if(action==='pull'){
    if(!pullWord||game.status!=='play')return;
    const move=prediction?`${pullWord} > ${prediction}`:pullWord, called=!!prediction, ok=game.pull(move);
    clearSelection();sound.play(ok?'pull':'invalid');
    if(ok){if(game.status==='snarled')sound.play('snarled');else if(game.status==='clear')sound.play('clear');else if(game.reveal?.called)sound.play('called');else if(game.reveal)sound.play('reveal');else if(called)sound.play('miss');}
  }
  else if(action==='undo'){clearSelection();sound.play(game.undo()?'undo':'invalid');}
  else if(action==='reset'){clearSelection();const old=game.lives;game.reset();sound.play(game.status==='lose'?'lose':game.lives<old?'life':'invalid');}
  else if(action==='hint'){sound.play(game.hint()?'hint':'invalid');}
  else if(action==='next'){clearSelection();game.next();sound.play(game.status==='win'?'win':'button');}
  draw();
  if(game.status==='snarled')app.querySelector('[data-action="undo"]')?.focus();
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function runDemo(){
  if(demo)return;demo=true;game=new Game(seed);screen='game';clearSelection();
  game.speech="Three little words are hiding in here. Try pulling HEN — I've got a feeling about it.";draw();await wait(1800);
  act('select-word','HEN');act('pull');game.speech="Ooh! OWL popped out at the seam! Now… COW looks tempting, doesn't it?";draw();await wait(2000);
  act('select-word','COW');act('pull');game.speech='AAH! COW stole C from CAT and O, W from OWL! Hit UNDO.';draw();await wait(2200);
  act('undo');game.speech="Phew. Tap OWL, then tap CAT from the bank to call your shot.";draw();await wait(2200);
  act('select-word','OWL');act('select-prediction','CAT');act('pull');game.speech='CALLED IT! Now pull CAT to finish.';draw();await wait(2000);
  act('select-word','CAT');act('pull');game.speech="All untangled! You're ready for the real knots.";draw();demo=false;
}
app.addEventListener('click',e=>{
  sound.init();const button=e.target.closest('button');if(!button)return;
  if(button.dataset.action==='demo'){runDemo();return;}
  if(button.dataset.action==='character'||button.dataset.action==='cycle-character'){act(button.dataset.action,button.dataset.character);return;}
  if(demo)return;
  if(button.dataset.word){act('select-word',button.dataset.word);return;}
  if(button.dataset.prediction){act('select-prediction',button.dataset.prediction);return;}
  if(button.dataset.tile!==undefined&&game.status==='play'){
    const i=Number(button.dataset.tile);
    if(pullWord){selected=[];pullWord='';prediction='';}
    if(!selected.length||i===selected.at(-1)+1)selected.push(i);else selected=[i];
    const word=selected.map(j=>game.board[j].letter).join('');
    if(choices(game.board).includes(word)){pullWord=word;}draw();return;
  }
  if(button.dataset.action)act(button.dataset.action);
});
document.addEventListener('keydown',e=>{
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
window.addEventListener('resize',scale);scale();draw();
