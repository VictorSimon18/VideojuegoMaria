// Recuerdo desbloqueado: foto tipo polaroid + texto corto. La foto se lee de assets/memories/nivelN.jpg
// (si no existe, se muestra un hueco bonito con el nombre del archivo que falta).
import { view } from '../engine/view.js';
import { input } from '../engine/input.js';
import { makeBackground } from '../art/backgrounds.js';
import { Particles } from '../art/particles.js';
import { HEART_7, drawPattern } from '../art/pixel.js';
import { THEMES } from '../../levels/themes.js';
import { drawText, drawBox, wrapText, drawLines } from '../ui/text.js';
import { audio } from '../audio/audio.js';

export class MemoryScene {
  constructor(app, levelNum, next) { this.app = app; this.n = levelNum; this.next = next; this.t = 0; this.leaving = false; this.page = 0; this.pageT = 0; this.pages = null; }

  async init() {
    this.def = this.app.story.levels[this.n - 1];
    this.bg = makeBackground(THEMES[this.def.theme]);
    this.particles = new Particles();
    this.app.setControls({ show: false });
    this.photo = await new Promise((res) => {
      const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null);
      img.src = this.def.memory.photo;
    });
    audio.playMusic({ bpm: 84, root: 60, seed: 7, mode: 'major' }, 'menu');
    audio.sfx('egg');
    this.particles.burstHearts(view.W * 0.3, 80, 14, '#ff9ac4');
  }

  onPointer() { this.close(); }
  /** Un texto con varios párrafos (\n) es una carta: primero la foto y después las páginas de texto. */
  get letter() { return this.def.memory.text.includes('\n'); }

  close() {
    if (this.pageT < 0.8 || this.leaving) return;
    audio.sfx('select');
    if (this.letter && this.page < (this.pages ? this.pages.length : 1)) { this.page++; this.pageT = 0; return; }
    this.leaving = true; this.next();
  }

  update(dt) {
    this.t += dt; this.pageT += dt; this.particles.update(dt);
    if (Math.random() < 0.1) this.particles.add({ kind: 'heart', x: Math.random() * view.W, y: view.H + 4, vx: 0, vy: -(14 + Math.random() * 14), life: 9, sway: Math.random() * 6, color: '#ff9ac4' });
    if (input.consumeJump()) this.close();
  }

  draw(ctx) {
    const W = view.W, H = view.H, t = this.t;
    this.bg.draw(ctx, 200, 0, W, H, t);
    ctx.fillStyle = 'rgba(29,16,38,0.62)'; ctx.fillRect(0, 0, W, H);
    this.particles.draw(ctx, 0, 0);
    drawText(ctx, '¡Recuerdo desbloqueado!', W / 2, 8, { align: 'center', size: 10, color: '#ffd98a' });

    if (this.letter && this.page > 0) { this.drawLetter(ctx); return; }

    // polaroid
    const textual = !!this.def.memory.text && !this.letter;   // sin texto (o antes de la carta): solo la foto, grande y centrada
    const pw = textual ? 116 : 156, ph = textual ? 128 : 134, px = textual ? Math.round(W * 0.27 - pw / 2) : Math.round((W - pw) / 2);
    const py = (textual ? 28 : 24) + Math.round(Math.sin(t * 2) * 1);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + 3, py + 4, pw, ph);
    ctx.fillStyle = '#fff6ea'; ctx.fillRect(px, py, pw, ph);
    const ax = px + 8, ay = py + 8, aw = pw - 16, ah = textual ? 92 : ph - 32;
    if (this.photo) {
      const r = Math.max(aw / this.photo.width, ah / this.photo.height), sw = aw / r, sh = ah / r;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.photo, (this.photo.width - sw) / 2, (this.photo.height - sh) * 0.3, sw, sh, ax, ay, aw, ah);
      ctx.imageSmoothingEnabled = false;
    } else {
      ctx.fillStyle = '#e88aa8'; ctx.fillRect(ax, ay, aw, ah);
      ctx.fillStyle = '#f4a8bf'; for (let i = 0; i < 6; i++) ctx.fillRect(ax + 6 + i * 16, ay + 6 + (i % 2) * 8, 6, 6);
      ctx.save(); ctx.translate(ax + aw / 2 - 11, ay + 12); ctx.scale(3, 3); drawPattern(ctx, HEART_7, { X: '#fff6ea', L: '#ffffff' }, 0, 0); ctx.restore();
      drawText(ctx, 'Tu foto aquí', ax + aw / 2, ay + 52, { align: 'center', size: 8, color: '#fff6ea', shadow: '#a02255' });
      drawText(ctx, `nivel${this.n}.jpg`, ax + aw / 2, ay + 66, { align: 'center', size: 8, color: '#fff6ea', shadow: '#a02255' });
    }
    if (!textual) { if (this.pageT > 0.8 && Math.floor(t * 2) % 2 === 0) drawText(ctx, 'Toca para continuar', W / 2, 166, { align: 'center', size: 8 }); return; }
    drawText(ctx, this.def.memory.title, px + pw / 2, py + ph - 20, { align: 'center', size: 8, color: '#6b4434', shadow: null });

    // texto del recuerdo
    const tx = Math.round(W * 0.27 + pw / 2 + 14), tw = W - tx - 10 - view.safe.r;
    drawBox(ctx, tx, 30, tw, 118, { fill: '#fff3e0', border: '#6b4434' });
    drawText(ctx, this.def.name, tx + 8, 38, { size: 8, color: '#c23a6e', shadow: null });
    drawLines(ctx, wrapText(ctx, this.def.memory.text, tw - 16).slice(0, 9), tx + 8, 54, { size: 8, color: '#5a3426', shadow: null, gap: 4 });
    if (this.pageT > 0.8 && Math.floor(t * 2) % 2 === 0) drawText(ctx, 'Toca para continuar', W / 2, 164, { align: 'center', size: 8 });
  }

  /** Reparte los párrafos en páginas de hasta MAX píxeles de alto, sin cortar un párrafo si cabe entero. */
  paginate(ctx, width) {
    const LINE = 12, GAP = 8, MAX = 120, pages = [[]];
    let used = 0;
    for (const par of this.def.memory.text.split('\n')) {
      const lines = wrapText(ctx, par, width);
      if (used && used + GAP + lines.length * LINE > MAX) { pages.push([]); used = 0; }
      if (used) used += GAP;
      for (const l of lines) {
        if (used + LINE > MAX) { pages.push([]); used = 0; }
        pages[pages.length - 1].push({ text: l, y: used });
        used += LINE;
      }
    }
    return pages;
  }

  drawLetter(ctx) {
    const W = view.W, x = 10 + view.safe.l, w = W - x - 10 - view.safe.r;
    this.pages = this.paginate(ctx, w - 20);
    const i = Math.min(this.page, this.pages.length) - 1;
    drawBox(ctx, x, 24, w, 136, { fill: '#fff3e0', border: '#6b4434' });
    for (const l of this.pages[i]) drawText(ctx, l.text, x + 10, 32 + l.y, { size: 8, color: '#5a3426', shadow: null });
    drawText(ctx, `${i + 1}/${this.pages.length}`, x + w - 8, 148, { align: 'right', size: 8, color: '#c23a6e', shadow: null });
    if (this.pageT > 0.8 && Math.floor(this.t * 2) % 2 === 0) drawText(ctx, 'Toca para continuar', W / 2, 166, { align: 'center', size: 8 });
  }
}
