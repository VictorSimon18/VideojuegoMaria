// Menú de modo: juego principal (5 niveles) o minijuego de bolos.
import { view } from '../engine/view.js';
import { input } from '../engine/input.js';
import { makeBackground } from '../art/backgrounds.js';
import { Particles } from '../art/particles.js';
import { THEMES } from '../../levels/themes.js';
import { drawText, drawBox } from '../ui/text.js';
import { audio } from '../audio/audio.js';

// foto: imagen de la tarjeta; fy = punto vertical (0..1) del que centrar el recorte
const MODES = [
  { id: 'main', lines: ['Juego principal', 'Los 5 niveles'], foto: 'assets/menu/principal.jpg', fy: 0.4 },
  { id: 'bolos', lines: ['Minijuego', 'de bolos'], foto: 'assets/menu/bolos.jpg', fy: 0.58 },
];
const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

export class ModeScene {
  constructor(app) { this.app = app; this.t = 0; this.leaving = 0; this.sel = 0; this.prevL = false; this.prevR = false; }

  async init() {
    this.bg = makeBackground(THEMES.azara);
    this.particles = new Particles();
    this.app.setControls({ show: false });
    this.fotos = await Promise.all(MODES.map((m) => loadImg(m.foto)));
  }

  card(i) {
    const w = 140, h = 116, cx = view.W * (i === 0 ? 0.27 : 0.73);
    return { x: Math.round(cx - w / 2), y: 34, w, h };
  }

  pick(i) {
    if (this.leaving) return;
    this.sel = i; this.leaving = 0.5; audio.sfx('select');
    this.particles.burstHearts(this.card(i).x + 70, 90, 8, '#ff9ac4');
  }

  onPointer(x, y) {
    MODES.forEach((_, i) => {
      const c = this.card(i);
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) this.pick(i);
    });
  }

  update(dt) {
    this.t += dt; this.particles.update(dt);
    if (Math.random() < 0.06) this.particles.add({ kind: 'petal', x: Math.random() * (view.W + 40), y: -4, vx: -10, vy: 14 + Math.random() * 12, life: 9, sway: Math.random() * 6, color: '#ffd0dc' });
    if (!this.leaving) {
      if (input.left && !this.prevL) { this.sel = 0; audio.sfx('select'); }
      if (input.right && !this.prevR) { this.sel = 1; audio.sfx('select'); }
      if (input.consumeJump()) this.pick(this.sel);
    }
    this.prevL = input.left; this.prevR = input.right;
    if (this.leaving) {
      this.leaving -= dt;
      if (this.leaving <= 0) {
        this.leaving = 0;
        if (MODES[this.sel].id === 'main') this.app.go(new this.app.SelectScene(this.app));
        else this.app.openBolos();
      }
    }
  }

  draw(ctx) {
    const W = view.W, H = view.H, t = this.t;
    this.bg.draw(ctx, 120 + t * 10, 0, W, H, t);
    ctx.fillStyle = 'rgba(29,16,38,0.55)'; ctx.fillRect(0, 0, W, H);
    this.particles.draw(ctx, 0, 0);
    drawText(ctx, 'Elige a qué jugar', W / 2, 14, { align: 'center', size: 10, color: '#fff3e0' });
    MODES.forEach((m, i) => {
      const c = this.card(i), sel = this.sel === i;
      const lift = sel ? Math.round(Math.sin(t * 5) * 1.5) - 2 : 0;
      drawBox(ctx, c.x, c.y + lift, c.w, c.h, { fill: sel ? '#5a2f63' : '#33203f', border: sel ? '#ff6f9c' : '#7a5a8a' });
      const px = c.x + 4, py = c.y + 4 + lift, pw = c.w - 8, ph = 76, im = this.fotos[i];
      ctx.fillStyle = '#1d1026'; ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
      if (im) {   // recorte tipo "cover" centrado en m.fy
        const k = Math.max(pw / im.width, ph / im.height), sw = pw / k, sh = ph / k;
        const sy = Math.max(0, Math.min(im.height - sh, im.height * m.fy - sh / 2));
        if (!sel) ctx.globalAlpha = 0.75;
        ctx.drawImage(im, (im.width - sw) / 2, sy, sw, sh, px, py, pw, ph);
        ctx.globalAlpha = 1;
      }
      m.lines.forEach((l, k) => drawText(ctx, l, c.x + c.w / 2, c.y + 86 + k * 12 + lift, { align: 'center', size: 8, color: k === 0 ? (sel ? '#ffd98a' : '#e8d8f0') : '#fff3e0' }));
    });
    if (this.leaving) { ctx.globalAlpha = 1 - this.leaving / 0.5; ctx.fillStyle = '#1d1026'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
}
