// Minijuego de bolos: 10 desafíos. Pulsa para parar la flecha (dirección) y la barra (potencia).
import { view } from '../engine/view.js';
import { input } from '../engine/input.js';
import { drawText, drawBox, wrapText, setFont } from '../ui/text.js';
import { audio } from '../audio/audio.js';
import { BOLOS_LEVELS, BOLOS_INTRO } from '../../levels/bolos.js';
import { FW, FH, R_BALL, makeWorld, launch, step, moving } from '../bolos/fisica.js';
import { Particles } from '../art/particles.js';
import { CHAR_SHEET } from '../art/sprites.js';
import { STEP } from '../engine/constants.js';

// cámara: detrás de la bola, mirando hacia el fondo de la pista
const VY = 50, FX = 100, CAM_H = 52, CAM_Y = FH + 45;
// TEMPORAL (pruebas): botón para saltar al desafío 10. Ponlo en false (o borra los bloques marcados) al terminar.
const BOTON_PRUEBA = true;
const BOLOS_VIDEO = 'assets/memories/bolos.mp4';
const FAN_Y = 112;   // a qué distancia de la pista están Víctor y María
const INTRO_CPS = 28;   // letras por segundo en la introducción
const MAX_ANG = 75 * Math.PI / 180;

function disc(ctx, cx, cy, r, color) {   // círculo "pixel art" sin suavizado
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y) + 0.5);
    ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1);
  }
}

export class BolosScene {
  constructor(app, levelIdx = 0, intro = true) { this.app = app; this.idx = levelIdx; this.intro = intro && levelIdx === 0; this.t = 0; this.ready = false; }

  async init() {
    this.app.setControls({ show: false });
    this.particles = new Particles(); this.fans = [{ who: 'maria', x: -34, face: 1, ph: 0 }, { who: 'victor', x: FW + 34, face: -1, ph: 0.7 }];
    this.loadLevel(this.idx);
    if (this.intro) { this.phase = 'intro'; this.msg = 0; this.it = 0; this.hold = 0; }
    this.ready = true;
  }

  loadLevel(i) {
    this.idx = i; this.lv = BOLOS_LEVELS[i];
    this.shots = this.lv.shots;
    this.standing = this.lv.pins.map(() => true);
    this.resetShot();
  }

  resetShot() {
    this.world = makeWorld(this.lv, this.standing);
    this.phase = 'angle'; this.fade = this.fade || 0; this.ang = 0; this.pow = 0; this.clock = 0; this.rollT = 0; this.msgT = 0;
  }

  back() { audio.sfx('select'); this.app.go(new this.app.ModeScene(this.app)); }

  nextMsg() {
    this.msg++; this.it = 0; this.hold = 0;
    if (this.msg >= BOLOS_INTRO.length) { this.resetShot(); this.fade = 1; }
  }

  press() {
    audio.unlock();
    if (this.phase === 'intro') {
      const len = BOLOS_INTRO[this.msg].length;
      if (this.it * INTRO_CPS < len) this.it = len / INTRO_CPS; else this.nextMsg();
    } else if (this.phase === 'angle') { this.phase = 'power'; this.clock = 0; audio.sfx('select'); }
    else if (this.phase === 'power') {
      this.phase = 'roll'; this.rollT = 0; audio.sfx('jump'); launch(this.world, this.ang, this.pow);
    } else if (this.phase === 'win') {
      if (this.idx + 1 < BOLOS_LEVELS.length) { this.loadLevel(this.idx + 1); audio.sfx('select'); }
      else this.app.go(new this.app.VideoScene(this.app, BOLOS_VIDEO, () => this.app.go(new this.app.ModeScene(this.app))));
    } else if (this.phase === 'lose') { this.loadLevel(this.idx); audio.sfx('select'); }
    else if (this.phase === 'end') this.back();
  }

  onPointer(x, y) {
    if (BOTON_PRUEBA && this.phase !== 'intro' && x > view.W - 76 && y > 140 && y < 157) { this.app.go(new this.app.VideoScene(this.app, BOLOS_VIDEO, () => this.app.go(new this.app.ModeScene(this.app)))); return; }   // TEMPORAL
    if (BOTON_PRUEBA && this.phase !== 'intro' && x > view.W - 76 && y > 120 && y < 138) { this.phase = 'angle'; this.loadLevel(9); audio.sfx('select'); return; }   // TEMPORAL
    if (y < 18 && x > view.W - 60) return;      // zona del botón de sonido/pausa
    if (y < 18 && x < 60) { this.back(); return; }
    this.press();
  }

  update(dt) {
    this.t += dt; this.clock += dt; this.winT = (this.winT || 0) + dt; this.particles.update(dt);
    if (this.phase === 'win' && this.winT > 0.9 && this.winT - dt <= 0.9 + 1e-9) this.cheer();
    if (input.consumePause()) { this.back(); return; }
    if (input.consumeJump()) this.press();
    if (this.phase === 'intro') {
      this.it += dt;
      const len = BOLOS_INTRO[this.msg].length;
      if (this.it * INTRO_CPS >= len) { this.hold += dt; if (this.hold > 1.4 + len * 0.025) this.nextMsg(); }
      return;
    }
    if (this.fade > 0) this.fade -= dt * 2.5;
    if (this.phase === 'angle') this.ang = Math.sin(this.clock * 2.4) * MAX_ANG;
    else if (this.phase === 'power') { const k = (this.clock * 1.3) % 2; this.pow = k < 1 ? k : 2 - k; }
    else if (this.phase === 'roll') {
      this.rollT += dt;
      let n = 0; this.acc = (this.acc || 0) + dt;
      while (this.acc >= STEP && n++ < 16) { step(this.world, STEP); this.acc -= STEP; }
      if (!moving(this.world) || this.rollT > 10) this.endShot();
    }
  }

  cheer() {   // celebración de los dos personajes
    for (const f of this.fans) { const q = this.proj(f.x, FAN_Y, 30); this.particles.burstHearts(q.x, q.y, 8, '#ff9ac4'); this.particles.sparkle(q.x, q.y, 6); }
  }

  endShot() {
    this.world.pins.forEach((p, i) => { if (p.down) this.standing[i] = false; });
    this.shots--;
    if (this.standing.every((s) => !s)) { this.phase = 'win'; this.winT = 0; audio.sfx('heart'); this.cheer(); }
    else if (this.shots <= 0) { this.phase = 'lose'; audio.sfx('hurt'); }
    else this.resetShot();
  }

  // ---------- Vista en primera persona (proyección en perspectiva) ----------
  proj(x, y, z = 0) {
    const d = CAM_Y - y, sc = FX / d;
    return { x: view.W / 2 + (x - FW / 2) * sc, y: VY + (CAM_H - z) * sc, s: sc };
  }

  poly(ctx, pts, color) {
    ctx.fillStyle = color; ctx.beginPath();
    pts.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath(); ctx.fill();
  }

  drawRoom(ctx) {
    const W = view.W, H = view.H, cx = W / 2;
    ctx.fillStyle = '#1d1026'; ctx.fillRect(0, VY, W, 32);   // pared del fondo (si no, quedan restos de fotogramas anteriores)
    // techo con vigas y tubos de luz
    ctx.fillStyle = '#34344a'; ctx.fillRect(0, 0, W, VY);
    ctx.fillStyle = '#44445e';
    for (let y = 4; y < 44; y += 9) ctx.fillRect(0, y, W, 3);
    ctx.fillStyle = '#2a2a3c'; for (let x = 20; x < W; x += 70) ctx.fillRect(x, 0, 5, VY);
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(cx - 110, 38, 3, 10); ctx.fillRect(cx + 108, 38, 3, 10);
    const mon = (x, y, w, h, fill, border) => { ctx.fillStyle = border; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); };
    // marcador morado (HUD)
    mon(cx - 84, 3, 168, 41, '#3a0ca8', '#1d1026');
    ctx.fillStyle = '#5a2ad0'; ctx.fillRect(cx - 84, 3, 168, 11);
    drawText(ctx, `Desafío ${this.idx + 1}/${BOLOS_LEVELS.length}`, cx, 5, { align: 'center', size: 8, color: '#fff3e0', shadow: null });
    drawText(ctx, this.lv.name, cx, 18, { align: 'center', size: 8, color: '#ffd98a', shadow: null });
    drawText(ctx, `Tiros ${this.shots}`, cx, 31, { align: 'center', size: 8, color: '#9af0b0', shadow: null });
    // pantalla del fondo
    const sx0 = cx - 100, sw = 200;
    ctx.fillStyle = '#14141f'; ctx.fillRect(sx0 - 3, 47, sw + 6, 30);
    for (let y = 0; y < 26; y++) { const t = y / 25; ctx.fillStyle = `rgb(${Math.round(90 + t * 130)},${Math.round(160 + t * 70)},${Math.round(235 - t * 10)})`; ctx.fillRect(sx0, 49 + y, sw, 1); }
    ctx.fillStyle = '#f08a2a';
    for (let x = 0; x < sw; x += 2) { const y = 66 - Math.sin(x / 22) * 6 - x / 40; ctx.fillRect(sx0 + x, Math.round(y), 2, 3); }
    ctx.fillStyle = '#2a5a9a'; ctx.fillRect(sx0, 70, sw, 5);
    // suelo claro de la sala
    ctx.fillStyle = '#a79db4'; ctx.fillRect(0, VY + 27, W, H);
    ctx.fillStyle = '#8f85a0'; ctx.fillRect(0, VY + 27, W, 1);
  }

  drawLane(ctx) {
    const W = view.W, H = view.H, cx = W / 2, yFar = Math.ceil(VY + CAM_H * FX / (CAM_Y - 0));
    for (let sy = yFar; sy < H; sy++) {
      const sc = (sy - VY) / CAM_H, x0 = cx - FW / 2 * sc, x1 = cx + FW / 2 * sc, g = 14 * sc;
      // canaletas oscuras
      ctx.fillStyle = '#14141f'; ctx.fillRect(Math.round(x0 - g), sy, Math.round(x1 - x0 + 2 * g), 1);
      // madera clara
      const t = Math.min(1, Math.max(0, (sy - yFar) / (H - yFar)));
      ctx.fillStyle = `rgb(${Math.round(226 - t * 14)},${Math.round(204 - t * 20)},${Math.round(186 - t * 26)})`;
      ctx.fillRect(Math.round(x0), sy, Math.round(x1 - x0), 1);
      // tablas
      ctx.fillStyle = 'rgba(150,115,95,0.45)';
      for (let k = 1; k < 20; k++) ctx.fillRect(Math.round(x0 + (x1 - x0) * k / 20), sy, 1, 1);
      // neón en los bordes de la pista
      ctx.fillStyle = '#38d0ff'; ctx.fillRect(Math.round(x0) - 1, sy, 2, 1); ctx.fillRect(Math.round(x1) - 1, sy, 2, 1);
    }
    // luces de las canaletas
    for (let y = 0; y <= FH + 30; y += 12) {
      const col = (y / 12) % 2 ? '#ff4a5a' : '#3a8cff';
      for (const gx of [-7, FW + 7]) {
        const q = this.proj(gx, y, 0), w = Math.max(1, Math.round(3 * q.s)), h = Math.max(1, Math.round(2 * q.s));
        if (q.y > H) continue;
        ctx.fillStyle = col; ctx.fillRect(Math.round(q.x - w / 2), Math.round(q.y), w, h);
      }
    }
    // línea de falta
    const f = this.proj(0, FH - 24), f2 = this.proj(FW, FH - 24);
    ctx.fillStyle = 'rgba(140,100,90,0.6)'; ctx.fillRect(Math.round(f.x), Math.round(f.y), Math.round(f2.x - f.x), 1);
  }

  drawBox(ctx, [rx, ry, rw, rh]) {
    const BH = 16, c = FW / 2;
    const q = (x, y, z) => this.proj(x, y, z);
    const side = (x) => this.poly(ctx, [q(x, ry + rh, 0), q(x, ry, 0), q(x, ry, BH), q(x, ry + rh, BH)], '#4a2858');
    if (rx > c) side(rx);
    if (rx + rw < c) side(rx + rw);
    const a = q(rx, ry + rh, 0), b = q(rx + rw, ry + rh, 0), a2 = q(rx, ry + rh, BH), b2 = q(rx + rw, ry + rh, BH);
    this.poly(ctx, [a, b, b2, a2], '#6a3a78');
    this.poly(ctx, [a2, b2, q(rx + rw, ry, BH), q(rx, ry, BH)], '#9b5fa8');
    ctx.fillStyle = '#e6a8ff'; ctx.fillRect(Math.round(a2.x), Math.round(a2.y), Math.max(1, Math.round(b2.x - a2.x)), 1);
  }

  drawPin(ctx, p, i) {
    const q = this.proj(p.x, p.y, 0), sc = q.s;
    if (p.down) {   // bolo caído
      const L = Math.max(5, Math.round(20 * sc)), Hh = Math.max(2, Math.round(7 * sc)), x = Math.round(q.x - L / 2), y = Math.round(q.y - Hh);
      const f = i % 2 ? 1 : -1;
      ctx.fillStyle = '#d9c8c0'; ctx.fillRect(x, y, L, Hh);
      ctx.fillStyle = '#fff3e0'; ctx.fillRect(x, y, L, Math.max(1, Hh - 2));
      ctx.fillStyle = '#d8203a'; ctx.fillRect(f > 0 ? x + Math.round(L * 0.62) : x + Math.round(L * 0.28), y, Math.max(1, Math.round(L * 0.1)), Hh);
      return;
    }
    const n = Math.max(6, Math.round(28 * sc));
    ctx.fillStyle = 'rgba(40,20,40,0.28)'; ctx.fillRect(Math.round(q.x - 5 * sc), Math.round(q.y - 1), Math.max(3, Math.round(10 * sc)), Math.max(1, Math.round(2 * sc)));
    for (let r = 0; r < n; r++) {
      const t = (r + 0.5) / n; let w;
      if (t < 0.2) w = 6 * Math.sqrt(Math.max(0, 1 - ((t - 0.1) / 0.1) ** 2));
      else if (t < 0.4) w = 3.2 + (t - 0.2) / 0.2 * 2;
      else if (t < 0.85) w = 5.2 + 4.8 * Math.sin(Math.PI * (t - 0.4) / 0.45);
      else w = 6.5;
      const wp = Math.max(1, Math.round(w * sc)), x0 = Math.round(q.x - wp / 2), y = Math.round(q.y - n + r);
      ctx.fillStyle = (t > 0.25 && t < 0.33) ? '#d8203a' : '#fff3e0'; ctx.fillRect(x0, y, wp, 1);
      if (wp > 2) { ctx.fillStyle = (t > 0.25 && t < 0.33) ? '#a8182c' : '#d6c6c2'; ctx.fillRect(x0 + wp - Math.max(1, Math.round(wp * 0.25)), y, Math.max(1, Math.round(wp * 0.25)), 1); }
    }
  }

  drawBall(ctx, b) {
    const g = this.proj(b.x, b.y, 0), r = Math.max(2, Math.round(R_BALL * g.s)), cy = this.proj(b.x, b.y, R_BALL).y;
    ctx.fillStyle = 'rgba(40,20,40,0.35)'; ctx.fillRect(Math.round(g.x - r), Math.round(g.y - 1), r * 2, Math.max(1, Math.round(r / 3)));
    disc(ctx, g.x, cy, r, '#8a1f78'); disc(ctx, g.x - r * 0.15, cy - r * 0.15, Math.max(1, Math.round(r * 0.8)), '#c2299a');
    disc(ctx, g.x - r * 0.35, cy - r * 0.4, Math.max(1, Math.round(r * 0.35)), '#f080d8');
    if (r >= 8) { ctx.fillStyle = '#4a0f40'; ctx.fillRect(Math.round(g.x - r * 0.3), Math.round(cy - r * 0.55), 2, 2); ctx.fillRect(Math.round(g.x + r * 0.1), Math.round(cy - r * 0.55), 2, 2); }
  }

  drawAim(ctx, b) {
    const dx = Math.sin(this.ang), dy = -Math.cos(this.ang);
    for (let L = 12; L <= 90; L += 6) {
      const x = b.x + dx * L, y = b.y + dy * L;
      if (x < 0 || x > FW || y < 0) break;
      const q = this.proj(x, y, 0), w = Math.max(2, Math.round(3.5 * q.s)), h = Math.max(1, Math.round(1.6 * q.s));
      ctx.fillStyle = L > 60 ? '#fff3e0' : '#ffd98a'; ctx.fillRect(Math.round(q.x - w / 2), Math.round(q.y), w, h);
    }
    const L0 = 94, px = -dy, py = dx;
    const P = (L, o) => this.proj(b.x + dx * L + px * o, b.y + dy * L + py * o, 0);
    this.poly(ctx, [P(L0 + 12, 0), P(L0, -7), P(L0, 7)], '#fff3e0');
  }

  drawIntro(ctx) {
    const W = view.W, cx = W / 2, px = cx - 132, py = 4, pw = 264, ph = 68;
    ctx.fillStyle = '#1d1026'; ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
    ctx.fillStyle = '#3a0ca8'; ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#5a2ad0'; ctx.fillRect(px, py, pw, 3);
    const full = BOLOS_INTRO[this.msg], shown = full.slice(0, Math.floor(this.it * INTRO_CPS));
    const lines = wrapText(ctx, full, pw - 24), n = lines.length, lh = 12, y0 = py + 5 + Math.round((ph - 12 - n * lh) / 2);
    const typed = wrapText(ctx, full, pw - 24);   // misma maquetación que el texto completo
    let left = shown.length;
    typed.forEach((l, i) => {
      const part = l.slice(0, Math.max(0, left)); left -= l.length + 1;
      if (part) drawText(ctx, part, cx, y0 + i * lh, { align: 'center', size: 8, color: i === 0 && this.msg === 0 ? '#ffd98a' : '#fff3e0', shadow: '#1d1026' });
    });
    if (shown.length >= full.length && Math.floor(this.t * 2) % 2 === 0) drawText(ctx, 'Toca', px + pw - 8, py + ph - 11, { align: 'right', size: 8, color: '#9af0b0', shadow: null });
  }

  drawFans(ctx) {
    const sheets = this.app.sheets, { fw, fh, anims } = CHAR_SHEET, win = this.phase === 'win', lose = this.phase === 'lose';
    for (const f of this.fans) {
      if (!sheets[f.who]) continue;
      const per = win ? 0.55 : 1.5, u = ((this.t + f.ph) % per) / (win ? per : 0.65);
      const air = u < 1 && !lose && this.phase !== 'intro' ? 4 * u * (1 - u) : 0, hop = air * (win ? 20 : 7);
      const g = this.proj(f.x, FAN_Y, 0), top = this.proj(f.x, FAN_Y, hop), k = g.s * 1.05;
      const a = air > 0.05 ? anims.jump : anims.idle, fr = a === anims.idle ? Math.floor(this.t * a.fps) % a.n : 0;
      ctx.fillStyle = 'rgba(40,20,40,0.3)'; ctx.fillRect(Math.round(g.x - 7 * k), Math.round(g.y - 1), Math.round(14 * k), Math.max(1, Math.round(2 * k)));
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(g.x), Math.round(top.y)); ctx.scale(f.face * k, k);
      ctx.drawImage(sheets[f.who], fr * fw, a.row * fh, fw, fh, -fw / 2, -fh, fw, fh);
      ctx.restore();
    }
    this.particles.draw(ctx, 0, 0);
  }

  draw(ctx) {
    const W = view.W, H = view.H;
    this.drawRoom(ctx);
    this.drawLane(ctx);
    if (this.phase === 'angle' || this.phase === 'power') this.drawAim(ctx, this.world.ball);
    this.drawFans(ctx);
    // objetos ordenados de lejos a cerca
    const items = [];
    this.lv.rects.forEach((r) => items.push({ k: r[1] + r[3] / 2, f: () => this.drawBox(ctx, r) }));
    this.world.pins.forEach((p, i) => items.push({ k: p.y, f: () => this.drawPin(ctx, p, i) }));
    const b = this.world.ball;
    items.push({ k: b.y, f: () => this.drawBall(ctx, b) });
    items.sort((a, c) => a.k - c.k).forEach((it) => it.f());
    if (this.phase === 'intro') { this.drawIntro(ctx); return; }

    // barra de potencia
    const bxp = 10, byp = 60, bh = 108, bw = 10;
    ctx.fillStyle = '#1d1026'; ctx.fillRect(bxp - 1, byp - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#3a2a5a'; ctx.fillRect(bxp, byp, bw, bh);
    const show = this.phase === 'power' || this.phase === 'roll' ? this.pow : 0, fh = Math.round(bh * show);
    ctx.fillStyle = show < 0.5 ? '#7fd36b' : show < 0.8 ? '#ffd24a' : '#ff5a4a';
    ctx.fillRect(bxp, byp + bh - fh, bw, fh);
    ctx.fillStyle = '#38d0ff'; for (let k = 0; k <= 4; k++) ctx.fillRect(bxp + bw + 1, byp + Math.round((bh - 1) * k / 4), 3, 1);

    if (BOTON_PRUEBA && this.phase !== 'intro') { ctx.fillStyle = 'rgba(29,16,38,0.75)'; ctx.fillRect(W - 76, 120, 76, 17); drawText(ctx, 'Ir al 10', W - 6, 125, { align: 'right', size: 8, color: '#ff8a9a', shadow: null }); ctx.fillStyle = 'rgba(29,16,38,0.75)'; ctx.fillRect(W - 76, 140, 76, 17); drawText(ctx, 'Ver vídeo', W - 6, 145, { align: 'right', size: 8, color: '#ff8a9a', shadow: null }); }   // TEMPORAL
    drawText(ctx, '< Menú', 4, 5, { size: 8, color: '#e8d8f0' });
    const hint = this.phase === 'angle' ? 'Toca para parar la flecha' : this.phase === 'power' ? 'Toca para parar la fuerza' : '';
    if (hint) drawText(ctx, hint, W / 2, H - 11, { align: 'center', size: 8, color: '#fff3e0', shadow: '#3a2a5a' });

    const box = (title, sub, col) => {
      setFont(ctx, 8);
      const bw = Math.min(W - 8, Math.max(172, Math.ceil(ctx.measureText(sub).width) + 24));   // que el texto siempre quepa
      drawBox(ctx, Math.round(W / 2 - bw / 2), 84, bw, 50, { fill: '#33203f', border: col });
      drawText(ctx, title, W / 2, 93, { align: 'center', size: 10, color: col });
      drawText(ctx, sub, W / 2, 114, { align: 'center', size: 8, color: '#fff3e0' });
    };
    if (this.fade > 0) { ctx.globalAlpha = Math.min(1, this.fade); ctx.fillStyle = '#1d1026'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (this.phase === 'win') box('¡Pleno!', this.idx + 1 < BOLOS_LEVELS.length ? 'Toca para seguir' : 'Toca para ver tu recuerdo', '#ffd98a');
    if (this.phase === 'lose') box('Sin tiros', 'Toca para repetir', '#ff8a9a');
    if (this.phase === 'end') box('¡Las 10 superadas!', 'Toca para volver', '#ffd98a');
  }
}
