import { WORDS } from './words.js';
export const spelling = board => typeof board === 'string' ? board : board.map(t => t.letter).join('');
export const choices = board => { const s = spelling(board); return WORDS.filter(w => s.includes(w)).sort(); };
export function shotCandidates(board, word) {
  const mv = removeWord(board, word); if (!mv) return [];
  const next = spelling(mv.board), seam = mv.index;
  const winNext = next.slice(Math.max(0, seam - 5), seam + 5);
  const old = spelling(board);
  const win = old.slice(Math.max(0, seam - 3), seam + word.length + 3);
  const counts = {}; for (const ch of win) counts[ch] = (counts[ch] || 0) + 1;
  const cover = w => { const c = { ...counts }; let n = 0; for (const ch of w) { if (c[ch] > 0) { c[ch]--; n++; } } return n; };
  const all = {}; for (const ch of old) all[ch] = (all[ch] || 0) + 1;
  const coverAll = w => { const c = { ...all }; let n = 0; for (const ch of w) { if (c[ch] > 0) { c[ch]--; n++; } } return n; };
  const scored = [];
  for (const w of WORDS) {
    if (w === word) continue;
    let score = -1;
    for (let j = 0; j <= next.length - w.length; j++) if (next.slice(j, j + w.length) === w && j < seam && seam < j + w.length) { score = 100; break; }
    if (score < 0 && winNext.includes(w)) score = 60;
    if (score < 0 && cover(w) === w.length) score = 40;
    if (score < 0 && coverAll(w) === w.length) score = 30;
    if (score < 0 && w.length >= 3 && cover(w) === w.length - 1) score = 20;
    if (score < 0 && w.length >= 3 && coverAll(w) === w.length - 1) score = 10;
    if (score >= 0) scored.push([score, w]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].length - b[1].length || (a[1] < b[1] ? -1 : 1));
  if (!scored.length) {
    const pool = WORDS.filter(w => w !== word && coverAll(w) >= w.length - 1).sort();
    return (pool.length ? pool : [...WORDS].sort()).slice(0, 60);
  }
  return scored.slice(0, 60).map(x => x[1]).sort();
}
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
