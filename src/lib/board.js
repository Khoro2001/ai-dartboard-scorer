// Standard steel-tip dartboard geometry, in millimetres from the centre of the bull.
export const RINGS = {
  bull: 6.35,         // inner bull (50)
  outerBull: 15.9,    // outer bull (25)
  tripleInner: 99,
  tripleOuter: 107,
  doubleInner: 162,
  doubleOuter: 170    // outer edge of the double ring = edge of the scoring area
};

// Sector numbers clockwise, starting with 20 at the top.
export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/**
 * Score for a point on the board. x grows to the right, y grows downwards (image convention),
 * both in mm from the centre.
 */
export function scoreAt(x, y) {
  const r = Math.hypot(x, y);
  if (r <= RINGS.bull) return { sector: 25, multiplier: 2, score: 50, label: 'Bull' };
  if (r <= RINGS.outerBull) return { sector: 25, multiplier: 1, score: 25, label: '25' };
  if (r > RINGS.doubleOuter) return { sector: 0, multiplier: 0, score: 0, label: 'Miss' };

  // Angle measured clockwise from straight up; each sector is 18° wide, 20 is centred on 0°.
  let angle = (Math.atan2(x, -y) * 180) / Math.PI;
  if (angle < 0) angle += 360;
  const sector = SECTORS[Math.floor(((angle + 9) % 360) / 18)];

  let multiplier = 1;
  if (r >= RINGS.tripleInner && r <= RINGS.tripleOuter) multiplier = 3;
  else if (r >= RINGS.doubleInner) multiplier = 2;
  const prefix = multiplier === 3 ? 'T' : multiplier === 2 ? 'D' : '';
  return { sector, multiplier, score: sector * multiplier, label: `${prefix}${sector}` };
}

// The four calibration points: the outer edge of the double ring in the middle of 20, 6, 3 and 11.
export const CALIBRATION_POINTS = [
  { name: 'top of the 20', x: 0, y: -RINGS.doubleOuter },
  { name: 'right of the 6', x: RINGS.doubleOuter, y: 0 },
  { name: 'bottom of the 3', x: 0, y: RINGS.doubleOuter },
  { name: 'left of the 11', x: -RINGS.doubleOuter, y: 0 }
];

/** Draws the board wires through a mapping function (board mm → canvas px). */
export function drawBoardOverlay(ctx, toCanvas, { color = 'rgba(56,255,170,0.9)', width = 1.5 } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  const circle = (r) => {
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const p = toCanvas(Math.sin(a) * r, -Math.cos(a) * r);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  };
  Object.values(RINGS).forEach(circle);
  for (let i = 0; i < 20; i++) {
    const a = ((i * 18 + 9) * Math.PI) / 180;
    const p1 = toCanvas(Math.sin(a) * RINGS.outerBull, -Math.cos(a) * RINGS.outerBull);
    const p2 = toCanvas(Math.sin(a) * RINGS.doubleOuter, -Math.cos(a) * RINGS.doubleOuter);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }
  ctx.restore();
}
