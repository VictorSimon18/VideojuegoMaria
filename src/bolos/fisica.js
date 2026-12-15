// Física del minijuego de bolos (vista cenital). Sin dependencias del navegador.
export const FW = 100, FH = 150;          // tamaño del campo (px lógicos)
export const R_BALL = 7, R_PIN = 5;
const DEC_BALL = 90, DEC_PIN = 150, STOP = 6;
const M_BALL = 3, M_PIN = 1;

export function makeWorld(level, pinsLeft) {
  const [sx, sy] = level.start || [FW / 2, FH - 12];
  return {
    ball: { x: sx, y: sy, vx: 0, vy: 0, r: R_BALL },
    pins: level.pins.map(([x, y], i) => ({ x, y, vx: 0, vy: 0, r: R_PIN, down: pinsLeft ? !pinsLeft[i] : false })),
    rects: level.rects || [],
    t: 0,
  };
}

/** Lanza la bolera: ang en radianes (0 = recto hacia arriba, + = derecha), power 0..1. */
export function launch(w, ang, power) {
  const v = 70 + power * 250;
  w.ball.vx = Math.sin(ang) * v; w.ball.vy = -Math.cos(ang) * v;
}

const speed = (o) => Math.hypot(o.vx, o.vy);
export const moving = (w) => speed(w.ball) > 0 || w.pins.some((p) => speed(p) > 0);

function friction(o, dec, dt) {
  const s = speed(o);
  if (!s) return;
  const n = Math.max(0, s - dec * dt);
  if (n < STOP) { o.vx = o.vy = 0; return; }
  o.vx *= n / s; o.vy *= n / s;
}

function wallsAndRects(o, rects, e) {
  if (o.x < o.r) { o.x = o.r; o.vx = Math.abs(o.vx) * e; }
  if (o.x > FW - o.r) { o.x = FW - o.r; o.vx = -Math.abs(o.vx) * e; }
  if (o.y < o.r) { o.y = o.r; o.vy = Math.abs(o.vy) * e; }
  if (o.y > FH - o.r) { o.y = FH - o.r; o.vy = -Math.abs(o.vy) * e; }
  for (const [rx, ry, rw, rh] of rects) {
    const cx = Math.max(rx, Math.min(o.x, rx + rw)), cy = Math.max(ry, Math.min(o.y, ry + rh));
    let dx = o.x - cx, dy = o.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= o.r * o.r) continue;
    let nx, ny, pen;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; pen = o.r - d; }
    else { // centro dentro del bloque: sacar por el lado más cercano
      const l = o.x - rx, r = rx + rw - o.x, t = o.y - ry, b = ry + rh - o.y, m = Math.min(l, r, t, b);
      nx = m === l ? -1 : m === r ? 1 : 0; ny = m === t ? -1 : m === b ? 1 : 0; pen = o.r + m;
    }
    o.x += nx * pen; o.y += ny * pen;
    const vn = o.vx * nx + o.vy * ny;
    if (vn < 0) { o.vx -= (1 + e) * vn * nx; o.vy -= (1 + e) * vn * ny; }
  }
}

function collide(a, ma, b, mb, e) {
  const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 < 1e-9) return false;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = rr - d;
  const tm = ma + mb;
  a.x -= nx * pen * (mb / tm); a.y -= ny * pen * (mb / tm);
  b.x += nx * pen * (ma / tm); b.y += ny * pen * (ma / tm);
  const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (vn > 0) {
    const j = (1 + e) * vn / (1 / ma + 1 / mb);
    a.vx -= j / ma * nx; a.vy -= j / ma * ny; b.vx += j / mb * nx; b.vy += j / mb * ny;
  }
  return true;
}

export function step(w, dt) {
  w.t += dt;
  const b = w.ball;
  b.x += b.vx * dt; b.y += b.vy * dt;
  for (const p of w.pins) { p.x += p.vx * dt; p.y += p.vy * dt; }
  wallsAndRects(b, w.rects, 0.82);
  for (const p of w.pins) wallsAndRects(p, w.rects, 0.5);
  for (const p of w.pins) if (collide(b, M_BALL, p, M_PIN, 0.7)) p.down = true;
  for (let i = 0; i < w.pins.length; i++) for (let j = i + 1; j < w.pins.length; j++) {
    const p = w.pins[i], q = w.pins[j], fast = speed(p) > 25 || speed(q) > 25;
    if (collide(p, M_PIN, q, M_PIN, 0.7) && fast) { p.down = true; q.down = true; }
  }
  friction(b, DEC_BALL, dt);
  for (const p of w.pins) friction(p, DEC_PIN, dt);
}

/** Simula un tiro completo (para el comprobador de niveles). Devuelve bolos derribados. */
export function simulateShot(level, ang, power, pinsLeft) {
  const w = makeWorld(level, pinsLeft);
  launch(w, ang, power);
  for (let i = 0; i < 120 * 12 && moving(w); i++) step(w, 1 / 120);
  return w.pins.filter((p) => p.down).length;
}
