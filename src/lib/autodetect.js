// Finds the dartboard in a camera frame without any taps.
//
// 1. Mark strongly red and strongly green pixels: the double and treble rings.
// 2. Keep only small coloured regions (ring segments). Big red or green objects in the
//    background, such as a box or a wall, are dropped.
// 3. Start from the middle of those segments, cast rays outwards and keep the outermost ring
//    pixel on each ray: the outer edge of the double ring.
// 4. Fit an ellipse to those edge points, ignoring outliers, and repeat from the new centre.
// 5. Work out how the board is turned by matching the red/green pattern of the double ring
//    (20 is red on a standard board) and return the four calibration points.

const TAU = Math.PI * 2;

export function classify(data, w, h) {
  const cls = new Uint8Array(w * h); // 1 red, 2 green
  for (let i = 0, p = 0; p < cls.length; i += 4, p++) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max < 60) continue;
    const s = (max - min) / max;
    if (s < 0.33) continue;
    let hue;
    const d = max - min;
    if (max === r) hue = 60 * (((g - b) / d) % 6);
    else if (max === g) hue = 60 * ((b - r) / d + 2);
    else hue = 60 * ((r - g) / d + 4);
    if (hue < 0) hue += 360;
    if ((hue < 22 || hue > 330) && s > 0.4) cls[p] = 1;
    else if (hue > 80 && hue < 175) cls[p] = 2;
  }
  return cls;
}

// Keeps ring-sized coloured regions only.
export function ringPixels(cls, w, h) {
  const keep = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const maxArea = w * h * 0.012, maxSpan = Math.max(w, h) * 0.3;
  const stack = [];
  for (let s = 0; s < cls.length; s++) {
    if (!cls[s] || seen[s]) continue;
    const pix = [];
    let minX = w, maxX = 0, minY = h, maxY = 0;
    seen[s] = 1; stack.push(s);
    while (stack.length) {
      const p = stack.pop();
      pix.push(p);
      const x = p % w, y = (p - x) / w;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        // Red and green are grouped separately: neighbouring ring segments alternate colours.
        if (cls[q] === cls[s] && !seen[q]) { seen[q] = 1; stack.push(q); }
      }
    }
    const span = Math.max(maxX - minX, maxY - minY) + 1;
    const fill = pix.length / ((maxX - minX + 1) * (maxY - minY + 1));
    // Ring segments are thin arcs: small, and not solid blocks.
    if (pix.length >= 3 && pix.length <= maxArea && span <= maxSpan && !(fill > 0.7 && pix.length > 60)) {
      for (const p of pix) keep[p] = 1;
    }
  }
  return keep;
}

function median(a) {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

// Outermost ring pixel along each ray from (cx, cy).
function castRays(keep, w, h, cx, cy, rays = 180) {
  const pts = [];
  const rmax = Math.hypot(w, h);
  for (let k = 0; k < rays; k++) {
    const a = (k / rays) * TAU, dx = Math.cos(a), dy = Math.sin(a);
    let last = -1;
    for (let r = 2; r < rmax; r += 0.75) {
      const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r);
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      if (keep[y * w + x]) last = r;
    }
    pts.push({ a, r: last, x: cx + dx * last, y: cy + dy * last });
  }
  return pts;
}

// Drops edge points whose radius disagrees with their neighbours (a dart flight, a stray object).
function cleanEdge(pts) {
  const n = pts.length;
  return pts.filter((p, i) => {
    if (p.r <= 0) return false;
    const around = [];
    for (let j = -10; j <= 10; j++) { const q = pts[(i + j + n) % n]; if (q.r > 0) around.push(q.r); }
    const m = median(around);
    return Math.abs(p.r - m) < m * 0.1;
  });
}

function solve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** Least-squares ellipse through the points (conic with a + c = 1). */
export function fitEllipse(pts) {
  if (pts.length < 8) return null;
  // Centre the data for numerical stability.
  const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length, my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const AtA = Array.from({ length: 5 }, () => new Array(5).fill(0)), Atb = new Array(5).fill(0);
  for (const p of pts) {
    const x = p.x - mx, y = p.y - my;
    const row = [x * x - y * y, x * y, x, y, 1], rhs = -y * y;
    for (let i = 0; i < 5; i++) { Atb[i] += row[i] * rhs; for (let j = 0; j < 5; j++) AtA[i][j] += row[i] * row[j]; }
  }
  const s = solve(AtA, Atb);
  if (!s) return null;
  const [a, b, d, e, f] = s, c = 1 - a;
  const centre = solve([[2 * a, b], [b, 2 * c]], [-d, -e]);
  if (!centre) return null;
  const [x0, y0] = centre;
  const f0 = a * x0 * x0 + b * x0 * y0 + c * y0 * y0 + d * x0 + e * y0 + f;
  if (f0 >= 0) return null;
  // Q such that (p - c)ᵀ Q (p - c) = 1
  const q11 = a / -f0, q12 = b / 2 / -f0, q22 = c / -f0;
  const tr = q11 + q22, det = q11 * q22 - q12 * q12;
  if (det <= 0) return null;
  const l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - det)), l2 = tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - det));
  if (l2 <= 0) return null;
  const theta = Math.abs(q12) < 1e-12 ? (q11 <= q22 ? 0 : Math.PI / 2) : Math.atan2(l1 - q11, q12);
  // Semi-axes: 1/sqrt(eigenvalue). Axis u (angle theta) belongs to l1.
  const ra = 1 / Math.sqrt(l1), rb = 1 / Math.sqrt(l2);
  const ux = Math.cos(theta), uy = Math.sin(theta);
  // A maps the unit circle onto the ellipse without turning it: A = R diag(ra, rb) Rᵀ
  const A = [
    ra * ux * ux + rb * uy * uy, (ra - rb) * ux * uy,
    (ra - rb) * ux * uy, ra * uy * uy + rb * ux * ux
  ];
  return { cx: x0 + mx, cy: y0 + my, A, axes: [ra, rb] };
}

export const toImage = (el, u, v) => ({ x: el.cx + el.A[0] * u + el.A[1] * v, y: el.cy + el.A[2] * u + el.A[3] * v });

/** Board angle (degrees clockwise from the top of the 20) that best matches the colour pattern. */
function findRotation(cls, w, h, el) {
  const samples = [];
  for (let k = 0; k < 720; k++) {
    const a = (k / 720) * TAU;
    for (const rr of [0.965, 0.6]) { // the double ring and the treble ring
      const p = toImage(el, Math.sin(a) * rr, -Math.cos(a) * rr);
      const x = Math.round(p.x), y = Math.round(p.y);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const c = cls[y * w + x];
      if (c) samples.push({ deg: (a * 180) / Math.PI, red: c === 1 });
    }
  }
  let best = 0, bestScore = -Infinity;
  for (let off = -18; off <= 18; off += 0.5) {
    let score = 0;
    for (const s of samples) {
      const sector = Math.floor((((s.deg - off + 9) % 360) + 360) % 360 / 18);
      score += (sector % 2 === 0) === s.red ? 1 : -1;
    }
    if (score > bestScore) { bestScore = score; best = off; }
  }
  return { rotation: best, agreement: samples.length ? (bestScore / samples.length + 1) / 2 : 0, samples: samples.length };
}

function ellipseDistance(el, p) {
  const dx = p.x - el.cx, dy = p.y - el.cy;
  const [a, b, c, d] = el.A, det = a * d - b * c;
  const u = (d * dx - b * dy) / det, v = (-c * dx + a * dy) / det;
  return Math.abs(Math.hypot(u, v) - 1);
}

const RATIO = 170 / 107; // outer double edge / outer treble edge, the same on every regulation board

/**
 * Along each ray, finds a treble-ring run and a double-ring run whose outer edges sit at the
 * board's fixed ratio. Only those rays count, so coloured objects behind the board are ignored.
 */
function boardEdge(keep, w, h, cx, cy, rays = 240) {
  const pts = [];
  const rmax = Math.hypot(w, h);
  for (let k = 0; k < rays; k++) {
    const a = (k / rays) * TAU, dx = Math.cos(a), dy = Math.sin(a);
    const ends = [];
    let inRun = false;
    for (let r = 2; r < rmax; r += 0.5) {
      const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r);
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      const on = keep[y * w + x] === 1;
      if (inRun && !on) ends.push(r - 0.5);
      inRun = on;
    }
    let best = null;
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const ratio = ends[j] / ends[i];
      const err = Math.abs(ratio - RATIO) / RATIO;
      if (err < 0.07 && ends[i] > 6 && (!best || ends[j] > best.r)) best = { r: ends[j], err };
    }
    if (best) pts.push({ a, r: best.r, x: cx + dx * best.r, y: cy + dy * best.r });
  }
  return pts;
}

function trimmedFit(pts) {
  let fit = fitEllipse(pts);
  for (let i = 0; fit && i < 3; i++) {
    const good = pts.filter((p) => ellipseDistance(fit, p) < 0.06);
    if (good.length < 12) break;
    fit = fitEllipse(good) || fit;
  }
  return fit;
}

/**
 * Looks for a dartboard in an RGBA image. Returns null when none is found, otherwise
 * { points: [top of 20, right of 6, bottom of 3, left of 11], centre, confidence }.
 */
export function detectBoard({ data, width: w, height: h }) {
  const cls = classify(data, w, h);
  const keep = ringPixels(cls, w, h);
  const xs = [], ys = [];
  for (let p = 0; p < keep.length; p++) if (keep[p]) { xs.push(p % w); ys.push(Math.floor(p / w)); }
  if (xs.length < 80) return null;
  // Try a few starting centres and keep the best-supported board.
  // Coarse search: the true centre is where the most rays show the treble/double ratio.
  const step = Math.max(4, Math.round(Math.min(w, h) / 30));
  const grid = [];
  for (let y = step; y < h - step; y += step) for (let x = step; x < w - step; x += step) {
    grid.push({ x, y, n: boardEdge(keep, w, h, x, y, 48).length });
  }
  grid.sort((a, b) => b.n - a.n);
  const starts = grid.slice(0, 4).filter((g) => g.n >= 6).map((g) => [g.x, g.y]);
  starts.push([median(xs), median(ys)]);
  let best = null;
  for (const [sx, sy] of starts) {
    let cx = sx, cy = sy, el = null, support = 0;
    for (let iter = 0; iter < 4; iter++) {
      const edge = boardEdge(keep, w, h, cx, cy);
      if (edge.length < 16) break;
      const fit = trimmedFit(edge);
      if (!fit) break;
      el = fit;
      support = edge.filter((p) => ellipseDistance(fit, p) < 0.05).length / 240;
      if (Math.hypot(fit.cx - cx, fit.cy - cy) < 0.5) break;
      cx = fit.cx; cy = fit.cy;
    }
    if (el) {
      const ratio = Math.max(...el.axes) / Math.min(...el.axes);
      const score = support / Math.max(1, ratio - 0.35); // a front-facing camera sees a near-circle
          if (!best || score > best.score) best = { el, support, score };
    }
  }
  if (!best) return null;
  const el = best.el;
  const [ra, rb] = el.axes;
  if (Math.min(ra, rb) < Math.min(w, h) * 0.08 || Math.max(ra, rb) / Math.min(ra, rb) > 2.2) return null;
  const rot = findRotation(cls, w, h, el);
  const pts = [0, 90, 180, 270].map((deg) => {
    const a = ((deg + rot.rotation) * Math.PI) / 180;
    return toImage(el, Math.sin(a), -Math.cos(a));
  });
  el.coverage = best.support;
  const confidence = Math.max(0, Math.min(1, Math.min(1, best.support * 1.6) * 0.6 + rot.agreement * 0.4));
  return { points: pts, centre: { x: el.cx, y: el.cy }, rotation: rot.rotation, confidence, ellipse: el };
}
