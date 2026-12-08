import { describe, expect, it } from 'vitest';
import { DartDetector } from '../src/lib/detector.js';

const W = 160, H = 120;
function board(seed = 1) {
  // Textured background like a dartboard: stripes plus a little sensor noise.
  const g = new Uint8Array(W * H);
  let r = seed;
  for (let i = 0; i < g.length; i++) {
    r = (r * 1103515245 + 12345) & 0x7fffffff;
    const x = i % W;
    g[i] = (Math.floor(x / 8) % 2 ? 200 : 40) + (r % 7);
  }
  return g;
}
function addDart(g, tx, ty) {
  const f = g.slice();
  for (let y = ty - 14; y <= ty; y++) for (let x = tx - 1; x <= tx; x++) f[y * W + x] = 120; // barrel
  for (let y = ty - 22; y <= ty - 14; y++) for (let x = tx - 4; x <= tx + 3; x++) f[y * W + x] = 255; // flight
  return f;
}
function addHand(g) {
  const f = g.slice();
  for (let y = 20; y < 100; y++) for (let x = 30; x < 130; x++) f[y * W + x] = 150;
  return f;
}
function run(det, frames) {
  const events = frames.map((f) => det.update(f));
  return events.filter((e) => !['waiting', 'moving'].includes(e.type));
}

describe('dart detector', () => {
  it('finds the tip of a new dart once the picture settles', () => {
    const det = new DartDetector(W, H);
    const empty = board();
    const withDart = addDart(empty, 80, 70);
    const ev = run(det, [empty, empty, board(7), board(9), ...Array(8).fill(withDart)]);
    expect(ev).toHaveLength(1);
    expect(ev[0].type).toBe('dart');
    expect(Math.abs(ev[0].tip.x - 79.5)).toBeLessThan(1.5);
    expect(ev[0].tip.y).toBe(70);
  });

  it('only reports the newest dart when several are on the board', () => {
    const det = new DartDetector(W, H);
    const one = addDart(board(), 50, 60);
    const two = addDart(one, 110, 90);
    const ev = run(det, [board(), board(3), ...Array(7).fill(one), board(5), ...Array(7).fill(two)]);
    expect(ev.map((e) => e.type)).toEqual(['dart', 'dart']);
    expect(Math.round(ev[1].tip.x)).toBe(110);
  });

  it('ignores a hand in front of the board', () => {
    const det = new DartDetector(W, H);
    const ev = run(det, [board(), board(3), ...Array(7).fill(addHand(board()))]);
    expect(ev[0].type).toBe('obstructed');
  });

  it('reports nothing when the board settles unchanged', () => {
    const det = new DartDetector(W, H);
    const ev = run(det, [board(), addHand(board()), ...Array(7).fill(board())]);
    expect(ev[0].type).toBe('none');
  });
});
