import { Game } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { Sound } from './sound.js';
import { spelling } from './solver.js';
import { BANK } from './words.js';
const app=document.querySelector('#app'), params=new URLSearchParams(location.search), seed=Number(params.get('seed')??42)>>>0, sound=new Sound();
const characters=['svg','a','b'];
let character=characters.includes(params.get('char'))?params.get('char'):'svg';
let {game,screen}=stageShot(params.get('shot')||'start',seed), selected=[], demo=false;
function scale(){ app.style.setProperty('--scale',Math.min(1,innerWidth/1280,innerHeight/800)); }
function draw(focus=false){ render(app,game,screen,sound.muted,selected,character); if(focus && game.status==='play') { const input=app.querySelector('#word-input'); input?.focus(); } }
function act(action,value){
  if(action==='character'||action==='cycle-character'){
    const input=app.querySelector('#word-input'), text=input?.value, focused=document.activeElement===input;
    character=action==='character'?value:characters[(characters.indexOf(character)+1)%characters.length];
    draw(); const nextInput=app.querySelector('#word-input'); if(nextInput && text!==undefined)nextInput.value=text; if(focused)nextInput?.focus();
    return;
  }
  if(action==='start'||action==='again'){game=new Game(seed);screen='game';selected=[];sound.play('button');}
  else if(action==='how'){screen='title';sound.play('button');}
  else if(action==='mute'){sound.toggle();}
  else if(action==='pull'){ const old=game.status, ok=game.pull(value); selected=[]; sound.play(ok?'pull':'invalid'); if(ok){ if(game.status==='snarled')sound.play('snarled'); else if(game.status==='clear')sound.play('clear'); else if(game.reveal?.called)sound.play('called'); else if(game.reveal)sound.play('reveal'); else if(value.includes('>'))sound.play('miss'); } }
  else if(action==='undo'){sound.play(game.undo()?'undo':'invalid');}
  else if(action==='reset'){const old=game.lives;game.reset();sound.play(game.status==='lose'?'lose':game.lives<old?'life':'invalid');}
  else if(action==='hint'){sound.play(game.hint()?'hint':'invalid');}
  else if(action==='next'){game.next();sound.play(game.status==='win'?'win':'button');}
  else if(action==='call'){const input=app.querySelector('#word-input'); if(input){input.value=input.value.trimEnd()+' > ';input.focus();}return;}
  draw(action!=='mute' && screen==='game' && game.status==='play');
  if(game.status==='snarled')app.querySelector('[data-action="undo"]')?.focus();
}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
async function runDemo(){ if(demo)return; demo=true; game=new Game(seed);screen='game'; game.speech="Three little words are hiding in here. Try pulling HEN — I've got a feeling about it.";draw(); await wait(1800); act('pull','HEN');game.speech="Ooh! OWL popped out at the seam! Now… COW looks tempting, doesn't it?";draw();await wait(2000);act('pull','COW');game.speech='AAH! COW stole C from CAT and O, W from OWL! Hit UNDO.';draw();await wait(2200);act('undo');game.speech="Phew. Here's a trick: type OWL > CAT. Pull OWL and bet CAT appears.";draw();await wait(2200);act('pull','OWL > CAT');game.speech='CALLED IT! Now pull CAT to finish.';draw();await wait(2000);act('pull','CAT');game.speech="All untangled! You're ready for the real knots.";draw();demo=false;}
app.addEventListener('click',e=>{sound.init(); const button=e.target.closest('button');if(!button)return; if(button.dataset.action==='demo'){runDemo();return;} if(button.dataset.action==='character'||button.dataset.action==='cycle-character'){act(button.dataset.action,button.dataset.character);return;} if(demo)return; if(button.dataset.word){act('pull',button.dataset.word);return;} if(button.dataset.tile!==undefined&&game.status==='play'){const i=Number(button.dataset.tile); if(!selected.length||i===selected.at(-1)+1)selected.push(i);else selected=[i]; const word=selected.map(j=>game.board[j].letter).join('');if(BANK.has(word)){act('pull',word);}else draw();return;} if(button.dataset.action)act(button.dataset.action);});
app.addEventListener('submit',e=>{e.preventDefault();if(!demo)act('pull',app.querySelector('#word-input').value);});
app.addEventListener('input',e=>{if(e.target.id==='word-input'){const input=e.target.value.toUpperCase().split('>')[0].trim(), board=spelling(game.board), i=board.indexOf(input);selected=input&&i>=0?[...input].map((_,j)=>i+j):[];app.querySelectorAll('.tile').forEach((tile,j)=>tile.classList.toggle('selected',selected.includes(j)));}});
document.addEventListener('keydown',e=>{sound.init(); if(demo)return;const typing=e.target.matches('input'); if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(screen==='game')act('undo');} else if(!typing&&e.key==='?'){e.preventDefault();act('hint');}else if(!typing&&e.key.toLowerCase()==='m'){act('mute');}else if(e.key==='Enter'&&screen==='title'&&!e.target.closest('button')){act('start');}else if(e.key==='Enter'&&screen==='game'&&game.status==='clear'&&!e.target.closest('button')){act('next');}else if(e.key==='Enter'&&game.status==='lose'){act('again');}});
window.addEventListener('resize',scale);scale();draw();
