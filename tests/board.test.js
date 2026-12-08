import { describe, expect, it } from 'vitest';
import { scoreAt, RINGS } from '../src/lib/board.js';
import { computeHomography, applyHomography, invertHomography } from '../src/lib/homography.js';

const polar = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];

describe('scoring', () => {
  it('scores bulls, misses and rings', () => {
    expect(scoreAt(0, 0).label).toBe('Bull');
    expect(scoreAt(10, 0).score).toBe(25);
    expect(scoreAt(0, -200).label).toBe('Miss');
    expect(scoreAt(...polar(0, 103)).label).toBe('T20');
    expect(scoreAt(...polar(0, 166)).label).toBe('D20');
    expect(scoreAt(...polar(0, 60)).label).toBe('20');
  });
  it('finds every sector going clockwise', () => {
    const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    order.forEach((n, i) => expect(scoreAt(...polar(i * 18, 60)).sector).toBe(n));
    expect(scoreAt(...polar(90, 103)).label).toBe('T6');
    expect(scoreAt(...polar(180, 166)).label).toBe('D3');
    expect(scoreAt(...polar(270, 60)).label).toBe('11');
  });
  it('splits sectors on the wire', () => {
    expect(scoreAt(...polar(8.9, 60)).sector).toBe(20);
    expect(scoreAt(...polar(9.1, 60)).sector).toBe(1);
    expect(scoreAt(...polar(351.1, 60)).sector).toBe(20);
    expect(scoreAt(...polar(350.9, 60)).sector).toBe(5);
  });
});

describe('calibration', () => {
  it('maps the four tapped points onto the board and back', () => {
    const tapped = [{ x: 322, y: 61 }, { x: 515, y: 248 }, { x: 318, y: 455 }, { x: 128, y: 252 }];
    const board = [{ x: 0, y: -RINGS.doubleOuter }, { x: RINGS.doubleOuter, y: 0 }, { x: 0, y: RINGS.doubleOuter }, { x: -RINGS.doubleOuter, y: 0 }];
    const H = computeHomography(tapped, board);
    tapped.forEach((p, i) => {
      const q = applyHomography(H, p);
      expect(q.x).toBeCloseTo(board[i].x, 6);
      expect(q.y).toBeCloseTo(board[i].y, 6);
    });
    const back = applyHomography(invertHomography(H), { x: 0, y: 0 });
    const again = applyHomography(H, back);
    expect(Math.hypot(again.x, again.y)).toBeLessThan(1e-6);
  });
});
