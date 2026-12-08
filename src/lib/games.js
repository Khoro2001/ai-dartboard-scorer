// Game rules as pure functions: every action takes a state and returns a new one.

export const GAME_TYPES = {
  501: { label: '501', start: 501 },
  301: { label: '301', start: 301 },
  cricket: { label: 'Cricket' }
};
export const CRICKET_NUMBERS = [20, 19, 18, 17, 16, 15, 25];

export function newGame(type, names, { doubleOut = true } = {}) {
  const players = names.map((name) => ({
    name,
    remaining: GAME_TYPES[type].start ?? null,
    marks: Object.fromEntries(CRICKET_NUMBERS.map((n) => [n, 0])),
    points: 0,
    darts: 0,
    scored: 0,
    bestTurn: 0,
    turns: []
  }));
  return { type, doubleOut, players, current: 0, turn: [], turnOver: false, bust: false, winner: null, turnStart: null, startedAt: new Date().toISOString() };
}

const clone = (s) => JSON.parse(JSON.stringify(s));

export function throwDart(state, hit) {
  if (state.winner != null || state.turnOver) return state;
  const s = clone(state);
  if (s.turn.length === 0) s.turnStart = clone({ ...state, turnStart: null });
  s.turn.push(hit);
  const p = s.players[s.current];
  p.darts++;
  if (s.type === 'cricket') applyCricket(s, hit); else applyX01(s, hit);
  if (s.turn.length === 3 && s.winner == null) s.turnOver = true;
  return s;
}

function applyX01(s, hit) {
  const p = s.players[s.current];
  const turnTotal = s.turn.reduce((t, h) => t + h.score, 0);
  const left = p.remaining - turnTotal;
  const finishesOnDouble = hit.multiplier === 2;
  const bust = left < 0 || (s.doubleOut && left === 1) || (left === 0 && s.doubleOut && !finishesOnDouble);
  if (bust) {
    s.bust = true;
    s.turnOver = true;
    p.turns.push({ darts: s.turn, total: 0, bust: true });
    return;
  }
  if (left === 0) {
    p.remaining = 0;
    p.scored += turnTotal;
    p.bestTurn = Math.max(p.bestTurn, turnTotal);
    p.turns.push({ darts: s.turn, total: turnTotal, checkout: true });
    s.winner = s.current;
    s.turnOver = true;
  }
}

function applyCricket(s, hit) {
  const p = s.players[s.current];
  if (!CRICKET_NUMBERS.includes(hit.sector)) return;
  for (let m = 0; m < hit.multiplier; m++) {
    if (p.marks[hit.sector] < 3) p.marks[hit.sector]++;
    else if (s.players.some((o, i) => i !== s.current && o.marks[hit.sector] < 3)) p.points += hit.sector;
  }
  const closedAll = CRICKET_NUMBERS.every((n) => p.marks[n] >= 3);
  if (closedAll && s.players.every((o) => o.points <= p.points)) {
    s.winner = s.current;
    s.turnOver = true;
  }
}

/** Ends the turn (after the darts are pulled) and moves to the next player. */
export function nextPlayer(state) {
  if (state.winner != null) return state;
  const s = clone(state);
  const p = s.players[s.current];
  if (!s.bust) {
    const total = s.turn.reduce((t, h) => t + h.score, 0);
    if (s.type !== 'cricket') p.remaining -= total;
    p.scored += total;
    p.bestTurn = Math.max(p.bestTurn, total);
    p.turns.push({ darts: s.turn, total });
  }
  s.current = (s.current + 1) % s.players.length;
  s.turn = [];
  s.turnOver = false;
  s.bust = false;
  return s;
}

/** Removes the last dart of the current turn (to fix a misread) by replaying the turn without it. */
export function undoDart(state) {
  if (!state.turn.length || !state.turnStart) return state;
  let s = clone(state.turnStart);
  for (const d of state.turn.slice(0, -1)) s = throwDart(s, d);
  return s;
}

/** Ways to finish from `left` in at most `dartsLeft` darts, ending on a double. Best route first. */
const ALL_HITS = (() => {
  const hits = [];
  for (let n = 20; n >= 1; n--) [3, 2, 1].forEach((m) => hits.push({ sector: n, multiplier: m, score: n * m, label: `${m === 3 ? 'T' : m === 2 ? 'D' : ''}${n}` }));
  hits.push({ sector: 25, multiplier: 2, score: 50, label: 'Bull' }, { sector: 25, multiplier: 1, score: 25, label: '25' });
  return hits;
})();
const DOUBLES = ALL_HITS.filter((h) => h.multiplier === 2);

export function checkout(left, dartsLeft = 3) {
  if (left > 170 || left < 2) return null;
  for (let n = 1; n <= dartsLeft; n++) {
    const route = search(left, n);
    if (route) return route.map((h) => h.label);
  }
  return null;
}
function search(left, n) {
  if (n === 1) return DOUBLES.find((d) => d.score === left) ? [DOUBLES.find((d) => d.score === left)] : null;
  for (const h of ALL_HITS) {
    if (h.score >= left) continue;
    const rest = search(left - h.score, n - 1);
    if (rest) return [h, ...rest];
  }
  return null;
}

export function threeDartAverage(p) {
  return p.darts ? Math.round((p.scored / p.darts) * 3 * 10) / 10 : 0;
}

/** Replaces one dart of the current turn (when the camera misread it) and replays the turn. */
export function replaceDart(state, index, hit) {
  if (!state.turnStart || index >= state.turn.length) return state;
  const darts = state.turn.map((d, i) => (i === index ? hit : d));
  let s = clone(state.turnStart);
  for (const d of darts) s = throwDart(s, d);
  return s;
}

export function hitFromKeypad(sector, multiplier) {
  if (sector === 0) return { sector: 0, multiplier: 0, score: 0, label: 'Miss' };
  if (sector === 25) return multiplier >= 2 ? { sector: 25, multiplier: 2, score: 50, label: 'Bull' } : { sector: 25, multiplier: 1, score: 25, label: '25' };
  return { sector, multiplier, score: sector * multiplier, label: `${multiplier === 3 ? 'T' : multiplier === 2 ? 'D' : ''}${sector}` };
}
