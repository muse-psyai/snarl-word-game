import { WORDS } from './words.js';
import { spelling, solve, findTrap } from './solver.js';
export function createRng(seed) { let state = seed >>> 0; return n => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return Math.floor(state / 4294967296 * n); }; }
const recipes = [null, [['CAT',0],['OWL',1],['HEN',3]], [['FOX',0],['HEN',2],['COW',3],['CAT',4]], [['FISH',0],['PIG',1],['SUN',2],['BED',8],['MAP',3]], [['CHAIR',0],['MOON',2],['BED',3],['FROG',10],['SUN',12],['MAP',4]]];
export function fromRecipe(recipe) {
  let board = []; const sources = [], steps = [];
  for (const [word, offset] of recipe) { const source = sources.length; sources.push(word); const letters = [...word].map((letter,index) => ({letter,source,index})); board.splice(offset, 0, ...letters); steps.push({word,offset}); }
  return { board, sources, steps };
}
export function fixture() { return fromRecipe(recipes[1]); }
export function generateDeal(round, pick, useFixture=false) {
  if (round === 1 && useFixture) return fixture();
  const endless = round > 4;
  const maxLen = round <= 2 ? 4 : round === 3 ? 5 : round === 4 ? 6 : round >= 6 ? 7 : 6;
  const count = round === 1 ? 3 : Math.min(round + 2, 8);
  for (let attempt = 0; attempt < 200; attempt++) {
    const pool = WORDS.filter(w => w.length <= maxLen).slice();
    let board = [], sources = [], steps = [];
    for (let k = 0; k < count; k++) {
      const word = pool.splice(pick(pool.length),1)[0];
      const gaps = []; for (let i = 1; i < board.length; i++) if (board[i-1].source === board[i].source) gaps.push(i);
      const offset = k ? gaps[pick(gaps.length)] : 0;
      sources.push(word); board.splice(offset,0,...[...word].map((letter,index)=>({letter,source:k,index}))); steps.push({word,offset});
    }
    const s = spelling(board), intact = sources.filter((word,id) => { const indexes = board.map((t,i)=>t.source === id ? i : -1).filter(i=>i>=0); return indexes.at(-1)-indexes[0]+1 === word.length; }).length;
    if (/(.)\1\1/.test(s)
      || (round === 1 && sources.filter(w=>w.length===3).length < 2)
      || (round === 2 && !sources.some(w=>w.length===4))
      || (round === 3 && !sources.some(w=>w.length===4))
      || (round === 4 && (!sources.some(w=>w.length>=5) || s.length<20 || s.length>31))
      || (endless && (!sources.some(w=>w.length>=5) || s.length>36))
      || (round < 4 ? intact<1 || intact>2 : endless ? intact<1 || intact>3 : intact!==2)) continue;
    let check = s, valid = true;
    for (const {word,offset} of [...steps].reverse()) { if (check.indexOf(word)!==offset) { valid=false; break; } check=check.slice(0,offset)+check.slice(offset+word.length); }
    if (!valid || check || solve(board) === null || !findTrap(board)) continue;
    return {board,sources,steps};
  }
  return endless ? generateDeal(4, pick) : fromRecipe(recipes[round]);
}
