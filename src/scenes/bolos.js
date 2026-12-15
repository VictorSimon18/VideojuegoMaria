// Minijuego de bolos (en construcción: de momento solo la pantalla provisional).
import { view } from '../engine/view.js';
import { input } from '../engine/input.js';
import { drawText } from '../ui/text.js';
import { audio } from '../audio/audio.js';

export class BolosScene {
  constructor(app) { this.app = app; this.t = 0; this.ready = false; }

  async init() { this.app.setControls({ show: false }); this.ready = true; }

  back() { audio.sfx('select'); this.app.go(new this.app.ModeScene(this.app)); }
  onPointer() { this.back(); }

  update(dt) {
    this.t += dt;
    if (input.consumeJump() || input.consumePause()) this.back();
  }

  draw(ctx) {
    const W = view.W, H = view.H;
    ctx.fillStyle = '#2a1a3a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c98f55'; ctx.fillRect(0, 120, W, H - 120);   // pista
    // diez bolos en triángulo
    for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) {
      const x = W / 2 + (i - r / 2) * 16, y = 70 + r * 12;
      ctx.fillStyle = '#fff3e0'; ctx.fillRect(x - 3, y, 6, 9);
      ctx.fillStyle = '#e04a6a'; ctx.fillRect(x - 3, y + 3, 6, 1);
    }
    drawText(ctx, 'Minijuego de bolos', W / 2, 20, { align: 'center', size: 10, color: '#fff3e0' });
    drawText(ctx, 'En construcción', W / 2, 40, { align: 'center', size: 8, color: '#ffd98a' });
    if (Math.floor(this.t * 1.6) % 2 === 0) drawText(ctx, 'Toca para volver', W / 2, 150, { align: 'center', size: 8 });
  }
}
