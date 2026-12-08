// A drawn dartboard that behaves like a camera feed, for trying the app without a webcam.
import { RINGS, SECTORS } from './board.js';

export const SIM_W = 960, SIM_H = 720;
const SCALE = 1.75;          // px per mm
const CX = 482, CY = 352;
const SQUASH = 0.93;         // the camera looks slightly up at the board
const TILT = (-4 * Math.PI) / 180;

export function simToImage(x, y) {
  const xs = x * SCALE, ys = y * SCALE * SQUASH;
  return { x: CX + xs * Math.cos(TILT) - ys * Math.sin(TILT), y: CY + xs * Math.sin(TILT) + ys * Math.cos(TILT) };
}

export class SimulatedBoard {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = SIM_W;
    this.canvas.height = SIM_H;
    this.darts = [];
    this.render();
  }

  render() {
    const ctx = this.canvas.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, SIM_H);
    bg.addColorStop(0, '#3a3f45'); bg.addColorStop(1, '#23272b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SIM_W, SIM_H);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(TILT);
    ctx.scale(SCALE, SCALE * SQUASH);
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(0, 0, 225, 0, Math.PI * 2); ctx.fill();
    const ring = (r0, r1, colours) => {
      for (let i = 0; i < 20; i++) {
        const a0 = ((i * 18 - 9 - 90) * Math.PI) / 180, a1 = ((i * 18 + 9 - 90) * Math.PI) / 180;
        ctx.fillStyle = colours[i % 2];
        ctx.beginPath(); ctx.arc(0, 0, r1, a0, a1); ctx.arc(0, 0, r0, a1, a0, true); ctx.closePath(); ctx.fill();
      }
    };
    ring(RINGS.tripleOuter, RINGS.doubleInner, ['#1b1b1b', '#efe3c4']);
    ring(RINGS.outerBull, RINGS.tripleInner, ['#1b1b1b', '#efe3c4']);
    ring(RINGS.tripleInner, RINGS.tripleOuter, ['#c8202e', '#1f8a4c']);
    ring(RINGS.doubleInner, RINGS.doubleOuter, ['#c8202e', '#1f8a4c']);
    ctx.fillStyle = '#1f8a4c'; ctx.beginPath(); ctx.arc(0, 0, RINGS.outerBull, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8202e'; ctx.beginPath(); ctx.arc(0, 0, RINGS.bull, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4f4f4';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    SECTORS.forEach((n, i) => {
      const a = ((i * 18 - 90) * Math.PI) / 180;
      ctx.fillText(String(n), Math.cos(a) * 196, Math.sin(a) * 196);
    });
    ctx.restore();

    // Darts: the tip touches the board and the barrel and flight point up towards the camera.
    for (const d of this.darts) {
      const p = simToImage(d.x, d.y);
      ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 3, p.y - 26); ctx.stroke();
      ctx.fillStyle = d.colour;
      ctx.beginPath();
      ctx.moveTo(p.x + 3, p.y - 26); ctx.lineTo(p.x - 9, p.y - 46); ctx.lineTo(p.x + 3, p.y - 52); ctx.lineTo(p.x + 15, p.y - 46);
      ctx.closePath(); ctx.fill();
    }
  }

  /** Throws a dart aimed at board point (mm) with a realistic spread. */
  throwAt(aim, spread = 9) {
    const g = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const colours = ['#ffcc00', '#29b6f6', '#ff5ca8'];
    this.darts.push({ x: aim.x + g() * spread, y: aim.y + g() * spread, colour: colours[this.darts.length % 3] });
    this.render();
    return this.darts[this.darts.length - 1];
  }

  clear() { this.darts = []; this.render(); }
}
