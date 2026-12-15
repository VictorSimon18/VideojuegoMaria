// Recuerdo en vídeo a pantalla completa (se crea un <video> HTML sobre el canvas).
// Se arranca dentro del toque del jugador para que iOS permita el sonido.
import { audio } from '../audio/audio.js';

export class VideoScene {
  constructor(app, src, after) { this.app = app; this.src = src; this.after = after; this.ready = false; this.ended = false; }

  async init() {
    this.app.setControls({ show: false });
    audio.stopMusic();
    const box = document.createElement('div');
    box.id = 'recuerdo';
    box.innerHTML = '<video playsinline webkit-playsinline preload="auto"></video><p class="rec-msg hidden">Toca para continuar</p><button class="rec-skip" type="button">Saltar &gt;</button>';
    document.getElementById('app').appendChild(box);
    this.box = box;
    const v = this.video = box.querySelector('video');
    const msg = box.querySelector('.rec-msg'), skip = box.querySelector('.rec-skip');
    v.addEventListener('ended', () => { this.ended = true; msg.classList.remove('hidden'); skip.classList.add('hidden'); });
    v.addEventListener('error', () => { this.ended = true; msg.textContent = 'No se pudo cargar el vídeo. Toca para continuar'; msg.classList.remove('hidden'); });
    box.addEventListener('pointerup', (e) => {
      e.preventDefault();
      if (this.ended || e.target === skip) this.finish();
      else if (v.paused) v.play().catch(() => {});   // por si el navegador bloqueó el arranque automático
    });
    v.src = this.src;
    const p = v.play();
    if (p && p.catch) p.catch(() => { msg.textContent = 'Toca para ver el vídeo'; msg.classList.remove('hidden'); });
    this.ready = true;
  }

  finish() {
    if (this.done) return; this.done = true;
    this.video.pause(); this.video.removeAttribute('src'); this.video.load();
    this.box.remove();
    this.after();
  }

  update() {}
  draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
}
