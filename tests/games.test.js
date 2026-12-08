import { describe, expect, it } from 'vitest';
import { newGame, throwDart, nextPlayer, undoDart, checkout, threeDartAverage } from '../src/lib/games.js';

const h = (sector, multiplier = 1) => ({ sector, multiplier, score: sector * multiplier, label: `${sector}` });

describe('x01', () => {
  it('scores a full turn and passes to the next player', () => {
    let s = newGame(501, ['Murendeni', 'Thabo']);
    s = throwDart(s, h(20, 3)); s = throwDart(s, h(20, 3)); s = throwDart(s, h(20, 3));
    expect(s.turnOver).toBe(true);
    s = nextPlayer(s);
    expect(s.players[0].remaining).toBe(321);
    expect(s.players[0].bestTurn).toBe(180);
    expect(threeDartAverage(s.players[0])).toBe(180);
    expect(s.current).toBe(1);
  });
  it('busts below zero, on 1, and when not finishing on a double', () => {
    for (const darts of [[h(20, 3)], [h(19)], [h(20)]]) {
      let s = newGame(301, ['A']);
      s.players[0].remaining = 20;
      for (const d of darts) s = throwDart(s, d);
      expect(s.bust).toBe(true);
      s = nextPlayer(s);
      expect(s.players[0].remaining).toBe(20);
    }
  });
  it('wins on a double, including the bull', () => {
    let s = newGame(501, ['A', 'B']);
    s.players[0].remaining = 50;
    s = throwDart(s, { sector: 25, multiplier: 2, score: 50, label: 'Bull' });
    expect(s.winner).toBe(0);
  });
  it('undo removes only the last dart', () => {
    let s = newGame(501, ['A']);
    s = throwDart(s, h(20)); s = throwDart(s, h(5));
    s = undoDart(s);
    expect(s.turn.map((d) => d.score)).toEqual([20]);
    s = undoDart(undoDart(s));
    expect(s.turn).toEqual([]);
  });
  it('suggests checkouts', () => {
    expect(checkout(170)).toEqual(['T20', 'T20', 'Bull']);
    expect(checkout(40)).toEqual(['D20']);
    expect(checkout(3)).toEqual(['1', 'D1']);
    expect(checkout(169)).toBeNull();
  });
});

describe('cricket', () => {
  it('closes numbers, scores on closed numbers and finds the winner', () => {
    let s = newGame('cricket', ['A', 'B']);
    s = throwDart(s, h(20, 3)); s = throwDart(s, h(20, 2));
    expect(s.players[0].marks[20]).toBe(3);
    expect(s.players[0].points).toBe(40);
    s = throwDart(s, h(3)); // not a cricket number
    expect(s.players[0].points).toBe(40);
    // A closes everything else while ahead → wins
    for (const n of [19, 18, 17, 16, 15]) { s = nextPlayer(s); s = nextPlayer(s); s = throwDart(s, h(n, 3)); }
    s = nextPlayer(s); s = nextPlayer(s);
    s = throwDart(s, { sector: 25, multiplier: 2, score: 50 }); s = throwDart(s, { sector: 25, multiplier: 1, score: 25 });
    expect(s.winner).toBe(0);
  });
});
