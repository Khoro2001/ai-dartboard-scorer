import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { detectBoard } from '../src/lib/autodetect.js';

const load = (k) => PNG.sync.read(fs.readFileSync(new URL(`./fixtures/board${k}.png`, import.meta.url)));

describe('board auto-detection on real photos', () => {
  it('finds the calibration points on a photo measured by hand', () => {
    // board3: points measured by hand on the 320x240 photo
    const truth = [{ x: 145, y: 42 }, { x: 230.5, y: 129 }, { x: 141.5, y: 213 }, { x: 58, y: 129 }];
    const found = detectBoard(load(3));
    expect(found).not.toBeNull();
    found.points.forEach((p, i) => expect(Math.hypot(p.x - truth[i].x, p.y - truth[i].y)).toBeLessThan(6));
  });

  it('finds the board in 11 of 12 sample photos, including ones with red objects behind the board', () => {
    // Centres and double-ring radii measured by hand on the 320x240 photos.
    const truth = { 0: [158, 139, 58], 1: [158, 135, 78], 2: [143, 130, 65], 3: [143, 128, 86], 4: [160, 98, 82],
      5: [139, 139, 92], 6: [212, 119, 78], 7: [182, 117, 76], 8: [158, 139, 58], 9: [159, 138, 57], 10: [157, 138, 58] };
    for (const [k, [x, y, r]] of Object.entries(truth)) {
      const found = detectBoard(load(k));
      expect(found, `photo ${k}`).not.toBeNull();
      expect(Math.hypot(found.centre.x - x, found.centre.y - y), `photo ${k} centre`).toBeLessThan(r * 0.08);
      const mean = (found.ellipse.axes[0] + found.ellipse.axes[1]) / 2;
      expect(Math.abs(mean - r) / r, `photo ${k} size`).toBeLessThan(0.1);
      expect(found.confidence, `photo ${k}`).toBeGreaterThan(0.55);
    }
  });

  it('says when it is unsure, so the player is asked to check', () => {
    const found = detectBoard(load(11)); // dim board, rings barely coloured
    expect(found === null || found.confidence < 0.5).toBe(true);
  });

  it('returns nothing for a picture without a board', () => {
    const w = 160, h = 120, data = new Uint8Array(w * h * 4);
    for (let i = 0; i < data.length; i += 4) { data[i] = 120; data[i + 1] = 110; data[i + 2] = 100; data[i + 3] = 255; }
    expect(detectBoard({ data, width: w, height: h })).toBeNull();
  });
});
