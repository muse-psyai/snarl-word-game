import { WORDS } from './words.js';
export const spelling = board => typeof board === 'string' ? board : board.map(t => t.letter).join('');
export const choices = board => { const s = spelling(board); return WORDS.filter(w => s.includes(w)).sort(); };
export function removeWord(board, word) {
  const index = spelling(board).indexOf(word);
  if (index < 0) return null;
  return { index, removed: board.slice(index, index + word.length), board: board.slice(0, index).concat(board.slice(index + word.length)) };
}
export function solve(board, memo = new Map()) {
  const s = spelling(board);
  if (!s) return [];
  if (memo.has(s)) return memo.get(s);
  for (const word of choices(s)) {
    const i = s.indexOf(word), route = solve(s.slice(0, i) + s.slice(i + word.length), memo);
    if (route !== null) { const answer = [word, ...route]; memo.set(s, answer); return answer; }
  }
  memo.set(s, null); return null;
}
export const canClear = (board, memo) => solve(board, memo) !== null;
export function findTrap(board, memo = new Map()) { return choices(board).find(word => !canClear(removeWord(board, word).board, memo)) || null; }
export function brokenWords(sources, before, removed) {
  const ids = new Set(removed.map(t => t.source));
  return sources.map((word, source) => ({ word, source, letters: [...word].map((letter, index) => ({ letter, taken: removed.some(t => t.source === source && t.index === index), present: before.some(t => t.source === source && t.index === index) })) })).filter(row => ids.has(row.source));
}
