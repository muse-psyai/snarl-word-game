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
    return (pool.length ? pool : [...WORDS].sort()).slice(0, 36);
  }
  return scored.slice(0, 36).map(x => x[1]).sort();
}
export function removeWord(board, word, at=-1) {
  const s = spelling(board);
  const index = at >= 0 ? (s.slice(at, at + word.length) === word ? at : -1) : s.indexOf(word);
  if (index < 0) return null;
  return { index, removed: board.slice(index, index + word.length), board: board.slice(0, index).concat(board.slice(index + word.length)) };
}
export function removeSpanning(board, word, seam) {
  const s = spelling(board);
  for (let j = 0; j <= s.length - word.length; j++) if (s.slice(j, j + word.length) === word && j < seam && seam < j + word.length)
    return { index: j, removed: board.slice(j, j + word.length), board: board.slice(0, j).concat(board.slice(j + word.length)) };
  return null;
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
export function spansSeam(s, seam, w) {
  for (let j = 0; j <= s.length - w.length; j++) if (s.slice(j, j + w.length) === w && j < seam && seam < j + w.length) return true;
  return false;
}
export function chainSteps(board, word, calls, at=-1) {
  const first = removeWord(board, word, at); if (!first) return null;
  const steps = [{ word, index: first.index, removed: first.removed, board: first.board }];
  const applied = new Set([word]);
  let cur = first;
  for (const p of calls) {
    if (applied.has(p)) break;
    const r = removeSpanning(cur.board, p, cur.index);
    if (!r) break;
    steps.push({ word: p, index: r.index, removed: r.removed, board: r.board, called: true });
    applied.add(p); cur = r;
  }
  return steps;
}
export function chainCandidates(board, word, queued = []) {
  if (!queued.length) return shotCandidates(board, word);
  let mv = removeWord(board, word); if (!mv) return [];
  let b = mv.board, seam = mv.index;
  for (const q of queued) {
    const r = removeSpanning(b, q, seam);
    if (!r) return [];
    b = r.board; seam = r.index;
  }
  const s = spelling(b);
  if (!s) return [];
  const winNext = s.slice(Math.max(0, seam - 5), seam + 5);
  const win = s.slice(Math.max(0, seam - 3), seam + 6);
  const counts = {}; for (const ch of win) counts[ch] = (counts[ch] || 0) + 1;
  const cover = w => { const c = { ...counts }; let n = 0; for (const ch of w) { if (c[ch] > 0) { c[ch]--; n++; } } return n; };
  const all = {}; for (const ch of s) all[ch] = (all[ch] || 0) + 1;
  const coverAll = w => { const c = { ...all }; let n = 0; for (const ch of w) { if (c[ch] > 0) { c[ch]--; n++; } } return n; };
  const scored = [];
  for (const w of WORDS) {
    if (w === word || queued.includes(w)) continue;
    let score = -1;
    if (spansSeam(s, seam, w)) score = 100;
    if (score < 0 && winNext.includes(w)) score = 60;
    if (score < 0 && cover(w) === w.length) score = 40;
    if (score < 0 && coverAll(w) === w.length) score = 30;
    if (score < 0 && w.length >= 3 && cover(w) === w.length - 1) score = 20;
    if (score < 0 && w.length >= 3 && coverAll(w) === w.length - 1) score = 10;
    if (score >= 0) scored.push([score, w]);
  }
  scored.sort((a, b2) => b2[0] - a[0] || a[1].length - b2[1].length || (a[1] < b2[1] ? -1 : 1));
  if (!scored.length) {
    const pool = WORDS.filter(w => w !== word && !queued.includes(w) && coverAll(w) >= w.length - 1).sort();
    return (pool.length ? pool : WORDS.filter(w => w !== word && !queued.includes(w)).sort()).slice(0, 36);
  }
  return scored.slice(0, 36).map(x => x[1]).sort();
}
