/**
 * ChoreoFlow — Named Formation Engine
 * All formations are geometrically precise and used in real choreography.
 */

export const STAGE_W = 800;
export const STAGE_H = 520;

const MARGIN = 52;
const MIN_X  = MARGIN;
const MAX_X  = STAGE_W - MARGIN;
const MIN_Y  = MARGIN;
const MAX_Y  = STAGE_H - MARGIN;
const CX     = STAGE_W / 2;   // 400
const CY     = STAGE_H / 2;   // 260

// Y orientation: LOW Y = upstage, HIGH Y = downstage (audience)

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function clampPt(p) { return { x: clamp(p.x, MIN_X, MAX_X), y: clamp(p.y, MIN_Y, MAX_Y) }; }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// ─────────────────────────────────────────────────────────────
// Named Formation Generators
// ─────────────────────────────────────────────────────────────

/** Single horizontal line across center stage */
function horizontalLine(n) {
  const gap = Math.min(90, (MAX_X - MIN_X - 40) / Math.max(n - 1, 1));
  const startX = CX - (n - 1) * gap / 2;
  const y = CY + 60; // slightly downstage of center
  return Array.from({ length: n }, (_, i) => ({ x: startX + i * gap, y }));
}

/** Single diagonal line from upstage-left to downstage-right */
function diagonalLine(n) {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return clampPt({
      x: MIN_X + 40 + t * (MAX_X - MIN_X - 80),
      y: MIN_Y + 40 + t * (MAX_Y - MIN_Y - 80),
    });
  });
}

/** V-formation — lead dancer downstage-center, arms extend upstage */
function vFormation(n) {
  const tipX = CX;
  const tipY = MAX_Y - 40;
  const perArm = Math.floor((n - 1) / 2);
  const extra  = (n - 1) % 2; // 1 if odd number on one arm

  const maxSpreadX = Math.min(perArm * 72, (MAX_X - MIN_X) / 2 - 20);
  const stepX = perArm > 0 ? maxSpreadX / perArm : 0;
  const stepY = Math.min(65, (MAX_Y - MIN_Y - 60) / Math.max(perArm, 1));

  const pts = [{ x: tipX, y: tipY }];
  for (let i = 1; i <= perArm + extra; i++) {
    if (pts.length < n) pts.push(clampPt({ x: tipX - i * stepX, y: tipY - i * stepY }));
    if (pts.length < n && i <= perArm) pts.push(clampPt({ x: tipX + i * stepX, y: tipY - i * stepY }));
  }
  return pts.slice(0, n);
}

/** Inverted V — lead dancer upstage-center, arms extend downstage */
function invertedV(n) {
  const tipX = CX;
  const tipY = MIN_Y + 40;
  const perArm = Math.floor((n - 1) / 2);
  const extra  = (n - 1) % 2;

  const maxSpreadX = Math.min(perArm * 72, (MAX_X - MIN_X) / 2 - 20);
  const stepX = perArm > 0 ? maxSpreadX / perArm : 0;
  const stepY = Math.min(65, (MAX_Y - MIN_Y - 60) / Math.max(perArm, 1));

  const pts = [{ x: tipX, y: tipY }];
  for (let i = 1; i <= perArm + extra; i++) {
    if (pts.length < n) pts.push(clampPt({ x: tipX - i * stepX, y: tipY + i * stepY }));
    if (pts.length < n && i <= perArm) pts.push(clampPt({ x: tipX + i * stepX, y: tipY + i * stepY }));
  }
  return pts.slice(0, n);
}

/** Triangle / Pyramid — 1 at apex (upstage), widening rows downstage */
function triangle(n) {
  const pts = [];
  let row = 0;
  while (pts.length < n) {
    const inRow = Math.min(row + 1, n - pts.length);
    const y = MIN_Y + 50 + row * Math.min(75, (MAX_Y - MIN_Y - 60) / Math.max(Math.ceil(Math.sqrt(n * 2)), 1));
    const gap = Math.min(90, (MAX_X - MIN_X - 40) / Math.max(inRow, 1));
    const startX = CX - (inRow - 1) * gap / 2;
    for (let c = 0; c < inRow && pts.length < n; c++) {
      pts.push(clampPt({ x: startX + c * gap, y }));
    }
    row++;
  }
  return pts;
}

/** Diamond — four-point diamond, extras fill the edges */
function diamond(n) {
  const padX = 60, padY = 50;
  const front  = { x: CX,          y: MAX_Y - padY }; // downstage center
  const back   = { x: CX,          y: MIN_Y + padY }; // upstage center
  const left   = { x: MIN_X + padX, y: CY };
  const right  = { x: MAX_X - padX, y: CY };

  const corners = [front, left, right, back];
  if (n <= 4) return corners.slice(0, n);

  const pts = [...corners];
  const edges = [
    [front, left], [front, right],
    [back, left],  [back, right],
  ];
  let ei = 0;
  while (pts.length < n) {
    const [a, b] = edges[ei % edges.length];
    const t = 0.5;
    pts.push(clampPt({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }));
    ei++;
    if (pts.length >= n) break;
    // fill quarter points
    pts.push(clampPt({ x: a.x + (b.x - a.x) * 0.33, y: a.y + (b.y - a.y) * 0.33 }));
    ei++;
  }
  return pts.slice(0, n);
}

/** Box / Rectangle — dancers on the perimeter of a rectangle */
function box(n) {
  const padX = 80, padY = 60;
  const x0 = MIN_X + padX, x1 = MAX_X - padX;
  const y0 = MIN_Y + padY, y1 = MAX_Y - padY;

  // Distribute n dancers evenly around the perimeter
  const perimeter = 2 * ((x1 - x0) + (y1 - y0));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const d = (i / n) * perimeter;
    const topLen    = x1 - x0;
    const rightLen  = y1 - y0;
    const botLen    = x1 - x0;
    if (d < topLen) {
      pts.push({ x: x0 + d, y: y0 });
    } else if (d < topLen + rightLen) {
      pts.push({ x: x1, y: y0 + (d - topLen) });
    } else if (d < topLen + rightLen + botLen) {
      pts.push({ x: x1 - (d - topLen - rightLen), y: y1 });
    } else {
      pts.push({ x: x0, y: y1 - (d - topLen - rightLen - botLen) });
    }
  }
  return pts.map(clampPt);
}

/** Circle — equal spacing around an ellipse */
function circle(n) {
  const rx = Math.min((MAX_X - MIN_X) / 2 - 10, Math.max(80, n * 22));
  const ry = Math.min((MAX_Y - MIN_Y) / 2 - 10, Math.max(60, n * 16));
  return Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    return clampPt({ x: CX + Math.cos(angle) * rx, y: CY + Math.sin(angle) * ry });
  });
}

/** Arc / Crescent — semicircle opening toward audience */
function arc(n) {
  const rx = Math.min((MAX_X - MIN_X) / 2 - 20, Math.max(90, n * 28));
  const ry = Math.min((MAX_Y - MIN_Y) / 3, Math.max(70, n * 20));
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const angle = Math.PI + t * Math.PI; // 180° → 360° (bottom arc)
    return clampPt({ x: CX + Math.cos(angle) * rx, y: CY + 40 + Math.sin(angle) * ry });
  });
}

/** Two parallel horizontal lines */
function twoLines(n) {
  const front = Math.ceil(n / 2);
  const back  = n - front;
  const gap1 = Math.min(90, (MAX_X - MIN_X - 40) / Math.max(front - 1, 1));
  const gap2 = Math.min(90, (MAX_X - MIN_X - 40) / Math.max(back - 1, 1));
  const frontY = CY + 80;
  const backY  = CY - 60;
  return [
    ...Array.from({ length: front }, (_, i) => ({ x: CX - (front-1)*gap1/2 + i*gap1, y: frontY })),
    ...Array.from({ length: back  }, (_, i) => ({ x: CX - (back-1) *gap2/2 + i*gap2, y: backY  })),
  ].map(clampPt);
}

/** Three staggered rows */
function staggeredRows(n) {
  const rows = n <= 6 ? 2 : 3;
  const rowCounts = distributeRows(n, rows);
  const spacingY = Math.min(90, (MAX_Y - MIN_Y - 60) / (rows + 1));
  const pts = [];
  rowCounts.forEach((count, r) => {
    const y = CY + (r - (rows - 1) / 2) * spacingY;
    const offset = r % 2 === 0 ? 0 : 1; // stagger odd rows
    const gap = Math.min(88, (MAX_X - MIN_X - 40) / Math.max(count, 1));
    const startX = CX - (count - 1) * gap / 2 + (offset ? gap / 2 : 0);
    for (let c = 0; c < count; c++) pts.push(clampPt({ x: startX + c * gap, y }));
  });
  return pts;
}

/** X formation — two crossing diagonals */
function xFormation(n) {
  const half1 = Math.ceil(n / 2);
  const half2 = n - half1;
  const padX = 50, padY = 40;
  const pts = [];
  // Top-left to bottom-right
  for (let i = 0; i < half1; i++) {
    const t = half1 === 1 ? 0.5 : i / (half1 - 1);
    pts.push(clampPt({ x: MIN_X + padX + t * (MAX_X - MIN_X - padX*2), y: MIN_Y + padY + t * (MAX_Y - MIN_Y - padY*2) }));
  }
  // Top-right to bottom-left
  for (let i = 0; i < half2; i++) {
    const t = half2 === 1 ? 0.5 : i / (half2 - 1);
    pts.push(clampPt({ x: MAX_X - padX - t * (MAX_X - MIN_X - padX*2), y: MIN_Y + padY + t * (MAX_Y - MIN_Y - padY*2) }));
  }
  return pts;
}

/** Cross / Plus sign */
function cross(n) {
  const hCount = Math.round(n * 0.6);
  const vCount = n - hCount;
  const hGap = Math.min(80, (MAX_X - MIN_X - 40) / Math.max(hCount - 1, 1));
  const vGap = Math.min(70, (MAX_Y - MIN_Y - 40) / Math.max(vCount + 1, 1));
  const pts = [];
  // Horizontal
  for (let i = 0; i < hCount; i++) {
    pts.push(clampPt({ x: CX - (hCount-1)*hGap/2 + i*hGap, y: CY }));
  }
  // Vertical (skip center)
  let placed = 0;
  for (let i = 1; placed < vCount; i++) {
    const sign = i % 2 === 1 ? 1 : -1;
    const step = Math.ceil(i / 2);
    const y = CY + sign * step * vGap;
    if (y > MIN_Y && y < MAX_Y) { pts.push(clampPt({ x: CX, y })); placed++; }
    if (placed >= vCount) break;
  }
  return pts.slice(0, n);
}

/** Echelon — staggered diagonal rows, like stairs */
function echelon(n) {
  const rows = Math.min(n, Math.ceil(Math.sqrt(n * 1.5)));
  const perRow = Math.ceil(n / rows);
  const pts = [];
  const stepX = Math.min(70, (MAX_X - MIN_X - 60) / Math.max(rows - 1, 1));
  const stepY = Math.min(65, (MAX_Y - MIN_Y - 60) / Math.max(rows, 1));
  const gapWithin = Math.min(60, (MAX_X - MIN_X * 2) / Math.max(perRow, 2));

  for (let r = 0; r < rows && pts.length < n; r++) {
    const count = Math.min(perRow, n - pts.length);
    const baseX = MIN_X + 40 + r * stepX;
    const y     = MIN_Y + 40 + r * stepY;
    for (let c = 0; c < count && pts.length < n; c++) {
      pts.push(clampPt({ x: baseX + c * gapWithin, y }));
    }
  }
  return pts;
}

/** Pinwheel — spiral arrangement */
function pinwheel(n) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / n;
    const angle = t * Math.PI * 2 * 1.5; // 1.5 rotations
    const r = 40 + t * Math.min(160, Math.min(MAX_X - CX, MAX_Y - CY) - 20);
    return clampPt({ x: CX + Math.cos(angle) * r, y: CY + Math.sin(angle) * r * 0.7 });
  });
}

/** Grid — closest-to-square rectangular grid */
function grid(n) {
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const gapX = Math.min(90, (MAX_X - MIN_X - 40) / Math.max(cols - 1, 1));
  const gapY = Math.min(80, (MAX_Y - MIN_Y - 40) / Math.max(rows - 1, 1));
  const startX = CX - (cols - 1) * gapX / 2;
  const startY = CY - (rows - 1) * gapY / 2;
  const pts = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols && pts.length < n; c++)
      pts.push(clampPt({ x: startX + c * gapX, y: startY + r * gapY }));
  return pts;
}

/** Scattered — Poisson disc sampling for organic look */
function scattered(n) {
  const MIN_DIST = 55;
  const placed = [];
  const attempts = 800;
  let tries = 0;
  while (placed.length < n && tries < attempts) {
    const p = {
      x: MIN_X + Math.random() * (MAX_X - MIN_X),
      y: MIN_Y + Math.random() * (MAX_Y - MIN_Y),
    };
    if (!placed.some(q => dist(p, q) < MIN_DIST)) placed.push(p);
    tries++;
  }
  // Fallback: grid if Poisson fails
  if (placed.length < n) {
    const extra = grid(n);
    while (placed.length < n) placed.push(extra[placed.length]);
  }
  return placed.slice(0, n).map(clampPt);
}

// ─────────────────────────────────────────────────────────────
// Formation Catalog — maps name → { label, fn, minN, maxN }
// ─────────────────────────────────────────────────────────────

export const FORMATIONS = {
  horizontal_line:  { label: 'Horizontal Line',  fn: horizontalLine,  minN: 2,  maxN: 20 },
  diagonal_line:    { label: 'Diagonal Line',    fn: diagonalLine,    minN: 2,  maxN: 16 },
  v_formation:      { label: 'V Formation',      fn: vFormation,      minN: 3,  maxN: 20 },
  inverted_v:       { label: 'Inverted V',       fn: invertedV,       minN: 3,  maxN: 20 },
  triangle:         { label: 'Triangle',         fn: triangle,        minN: 3,  maxN: 15 },
  diamond:          { label: 'Diamond',          fn: diamond,         minN: 4,  maxN: 16 },
  box:              { label: 'Box',              fn: box,             minN: 4,  maxN: 20 },
  circle:           { label: 'Circle',           fn: circle,          minN: 4,  maxN: 20 },
  arc:              { label: 'Arc / Crescent',   fn: arc,             minN: 3,  maxN: 14 },
  two_lines:        { label: 'Two Lines',        fn: twoLines,        minN: 4,  maxN: 20 },
  staggered_rows:   { label: 'Staggered Rows',   fn: staggeredRows,   minN: 4,  maxN: 20 },
  x_formation:      { label: 'X Formation',      fn: xFormation,      minN: 4,  maxN: 20 },
  cross:            { label: 'Cross / Plus',     fn: cross,           minN: 5,  maxN: 20 },
  echelon:          { label: 'Echelon',          fn: echelon,         minN: 4,  maxN: 20 },
  pinwheel:         { label: 'Pinwheel',         fn: pinwheel,        minN: 4,  maxN: 14 },
  grid:             { label: 'Grid',             fn: grid,            minN: 4,  maxN: 20 },
  scattered:        { label: 'Scattered',        fn: scattered,       minN: 2,  maxN: 20 },
};

// Best formations for each dancer count range
const BY_COUNT = {
  2:  ['horizontal_line', 'diagonal_line'],
  3:  ['triangle', 'diagonal_line', 'horizontal_line', 'v_formation'],
  4:  ['diamond', 'box', 'v_formation', 'horizontal_line', 'diagonal_line', 'x_formation'],
  5:  ['v_formation', 'cross', 'diagonal_line', 'arc', 'horizontal_line', 'x_formation'],
  6:  ['v_formation', 'two_lines', 'triangle', 'arc', 'circle', 'box', 'diagonal_line', 'staggered_rows'],
  7:  ['v_formation', 'inverted_v', 'two_lines', 'arc', 'circle', 'diamond', 'staggered_rows', 'echelon'],
  8:  ['two_lines', 'x_formation', 'circle', 'v_formation', 'box', 'staggered_rows', 'grid', 'echelon'],
  9:  ['grid', 'circle', 'v_formation', 'diamond', 'staggered_rows', 'two_lines', 'triangle', 'arc'],
  10: ['two_lines', 'v_formation', 'circle', 'staggered_rows', 'grid', 'echelon', 'x_formation', 'arc'],
  12: ['grid', 'two_lines', 'circle', 'staggered_rows', 'v_formation', 'box', 'echelon', 'x_formation'],
  16: ['grid', 'two_lines', 'circle', 'box', 'staggered_rows', 'echelon', 'x_formation', 'v_formation'],
};

function getBestFormations(n) {
  // Find closest key
  const keys = Object.keys(BY_COUNT).map(Number).sort((a, b) => a - b);
  let best = keys[0];
  for (const k of keys) { if (k <= n) best = k; }
  // Filter to formations that support this n
  return BY_COUNT[best]
    .filter(name => {
      const f = FORMATIONS[name];
      return f && n >= f.minN && n <= f.maxN;
    });
}

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────

/** Generate positions for a specific named formation */
export function generateFormation(n, formationName) {
  const f = FORMATIONS[formationName];
  if (!f || n < f.minN) return scattered(n).map(clampPt);
  return f.fn(n).map(clampPt);
}

/** Return the best set of formation configs for n dancers */
export function getSuggestionsForCount(n) {
  const names = getBestFormations(n);
  // If not enough from the curated list, pad with valid formations
  const all = Object.keys(FORMATIONS).filter(name => {
    const f = FORMATIONS[name];
    return n >= f.minN && n <= f.maxN && !names.includes(name);
  });
  const combined = [...names, ...all].slice(0, 8);
  return combined.map(name => ({
    name,
    label: FORMATIONS[name].label,
  }));
}

// ─────────────────────────────────────────────────────────────
// Utilities (used by Stage/animation)
// ─────────────────────────────────────────────────────────────

export function detectCollisions(positions, minDist = 50) {
  const dangers = new Set();
  const ids = Object.keys(positions);
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++)
      if (dist(positions[ids[i]], positions[ids[j]]) < minDist) {
        dangers.add(ids[i]); dangers.add(ids[j]);
      }
  return dangers;
}

export function bezierPath(from, to, dancerIndex = 0) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);

  if (len < 2) return { from, to, cx1: from.x, cy1: from.y, cx2: to.x, cy2: to.y };

  // Perpendicular unit vector (rotated 90°)
  const px = -dy / len;
  const py =  dx / len;

  // Arc direction alternates per dancer; magnitude varies slightly
  const sign = (dancerIndex % 2 === 0) ? 1 : -1;
  const bow  = sign * Math.min(len * 0.30, 72) * (0.75 + (dancerIndex % 3) * 0.125);

  return {
    from, to,
    cx1: from.x + dx * 0.33 + px * bow,
    cy1: from.y + dy * 0.33 + py * bow,
    cx2: from.x + dx * 0.67 + px * bow,
    cy2: from.y + dy * 0.67 + py * bow,
  };
}

export function interpolatePosition(path, t) {
  const mt = 1 - t;
  return {
    x: mt**3*path.from.x + 3*mt**2*t*path.cx1 + 3*mt*t**2*path.cx2 + t**3*path.to.x,
    y: mt**3*path.from.y + 3*mt**2*t*path.cy1 + 3*mt*t**2*path.cy2 + t**3*path.to.y,
  };
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function distributeRows(n, rows) {
  const base = Math.floor(n / rows);
  const extra = n % rows;
  return Array.from({ length: rows }, (_, i) => base + (i < extra ? 1 : 0));
}
