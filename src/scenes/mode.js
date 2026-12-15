// Menú de modo: juego principal (5 niveles) o minijuego de bolos.
import { view } from '../engine/view.js';
import { input } from '../engine/input.js';
import { makeBackground } from '../art/backgrounds.js';
import { Particles } from '../art/particles.js';
import { THEMES } from '../../levels/themes.js';
import { drawText, drawBox, wrapText, drawLines } from '../ui/text.js';
import { audio } from '../audio/audio.js';

const MODES = [
  { id: 'main', name: 'Juego principal', desc: 'Los 5 niveles' },
  { id: 'bolos', name: 'Minijuego de bolos', desc: 'A tirar bolos' },
];

export class ModeScene {
  constructor(app) { this.app = app; this.t = 0; this.leaving = 0; this.sel = 0; this.prevL = false; this.prevR = false; }

  async init() {
    this.bg = makeBackground(THEMES.azara);
    this.particles = new Particles();
    this.app.setControls({ show: false });
  }

  card(i) {
    const w = 140, h = 100, cx = view.W * (i === 0 ? 0.27 : 0.73);
    return { x: Math.round(cx - w / 2), y: 40, w, h };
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
      drawLines(ctx, wrapText(ctx, m.name, c.w - 14), c.x + c.w / 2, c.y + 22 + lift, { align: 'center', size: 8, color: sel ? '#ffd98a' : '#e8d8f0', gap: 4 });
      drawText(ctx, m.desc, c.x + c.w / 2, c.y + 66 + lift, { align: 'center', size: 8, color: '#fff3e0' });
    });
    if (this.leaving) { ctx.globalAlpha = 1 - this.leaving / 0.5; ctx.fillStyle = '#1d1026'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
}
