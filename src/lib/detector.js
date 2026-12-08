// Finds new darts on a fixed board by comparing camera frames.
//
// The camera stands still on a tripod, so between throws the picture only changes where a new dart
// has landed. The detector waits for motion to stop, compares the settled frame with the frame from
// before the throw, and treats the largest changed region as the new dart. In a front-on view the
// flight sits above the barrel, so the tip is taken from the bottom of that region.

export function toGray(imageData) {
  const { data, width, height } = imageData;
  const g = new Uint8Array(width * height);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
  // 3x3 box blur to calm sensor noise
  const out = new Uint8Array(g.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          s += g[yy * width + xx]; n++;
        }
      }
      out[y * width + x] = s / n;
    }
  }
  return out;
}

export class DartDetector {
  constructor(width, height, options = {}) {
    this.width = width;
    this.height = height;
    this.opts = {
      diffThreshold: 30,      // grey-level change that counts as "changed"
      motionFraction: 0.0003, // share of pixels changing between frames that counts as motion
      settleFrames: 5,        // still frames needed before a frame is judged
      minArea: 20,            // smallest dart region, in processed pixels
      maxAreaFraction: 0.05,  // larger changes are a hand, a person or a camera bump
      ...options
    };
    this.reference = null;
    this.previous = null;
    this.still = 0;
    this.moved = false;
    this.roi = null;
  }

  /** Optional mask (1 = look here) so changes off the board are ignored. */
  setRegion(mask) { this.roi = mask; }

  setReference(gray) {
    this.reference = gray.slice();
    this.previous = gray.slice();
    this.still = 0;
    this.moved = false;
  }

  /** Feed one frame. Returns { type: 'waiting' | 'moving' | 'dart' | 'obstructed' | 'none', ... }. */
  update(gray) {
    if (!this.reference) { this.setReference(gray); return { type: 'waiting' }; }
    const { diffThreshold, motionFraction, settleFrames } = this.opts;

    let changed = 0;
    for (let i = 0; i < gray.length; i++) if (Math.abs(gray[i] - this.previous[i]) > diffThreshold) changed++;
    this.previous = gray.slice();

    if (changed / gray.length > motionFraction) {
      this.still = 0;
      this.moved = true;
      return { type: 'moving' };
    }
    this.still++;
    if (!this.moved || this.still !== settleFrames) return { type: 'waiting' };
    this.moved = false;
    return this.judge(gray);
  }

  judge(gray) {
    const { width, height } = this;
    const { diffThreshold, minArea, maxAreaFraction } = this.opts;
    // Two thresholds: strong changes start a region, weaker ones (the thin barrel and tip) extend it.
    const weak = Math.round(diffThreshold * 0.45);
    const mask = new Uint8Array(gray.length); // 0 none, 1 weak, 2 strong
    let total = 0;
    for (let i = 0; i < gray.length; i++) {
      if (this.roi && !this.roi[i]) continue;
      const d = Math.abs(gray[i] - this.reference[i]);
      if (d > diffThreshold) { mask[i] = 2; total++; } else if (d > weak) mask[i] = 1;
    }
    if (total > gray.length * maxAreaFraction) return { type: 'obstructed', area: total };

    // Connected regions (8-neighbour flood fill).
    const label = new Int32Array(gray.length);
    let best = null;
    let next = 1;
    const stack = [];
    for (let start = 0; start < gray.length; start++) {
      if (mask[start] !== 2 || label[start]) continue;
      const pixels = [];
      label[start] = next;
      stack.push(start);
      while (stack.length) {
        const p = stack.pop();
        pixels.push(p);
        const x = p % width, y = (p - x) / width;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          const q = yy * width + xx;
          if (mask[q] && !label[q]) { label[q] = next; stack.push(q); }
        }
      }
      next++;
      if (pixels.length >= minArea && (!best || pixels.length > best.length)) best = pixels;
    }
    if (!best) { this.reference = gray.slice(); return { type: 'none' }; }

    let minY = height, maxY = 0, minX = width, maxX = 0;
    for (const p of best) {
      const x = p % width, y = (p - x) / width;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
    }
    // Tip: average x of the lowest few rows of the region, at its lowest row.
    const band = Math.max(1, Math.round((maxY - minY + 1) * 0.12));
    let sx = 0, n = 0;
    for (const p of best) {
      const x = p % width, y = (p - x) / width;
      if (y > maxY - band) { sx += x; n++; }
    }
    this.reference = gray.slice();
    return { type: 'dart', tip: { x: sx / n, y: maxY }, area: best.length, box: { minX, minY, maxX, maxY } };
  }
}
