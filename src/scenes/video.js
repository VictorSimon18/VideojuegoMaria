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
    const say = (t) => { msg.textContent = t; msg.classList.remove('hidden'); };
    v.addEventListener('ended', () => { this.ended = true; say('Toca para continuar'); skip.classList.add('hidden'); });
    v.addEventListener('error', () => { this.ended = true; const c = v.error ? v.error.code : '?'; console.error('Vídeo: error', c, v.currentSrc); say(`No se pudo cargar el vídeo (error ${c}). Toca para continuar`); });
    v.addEventListener('playing', () => { if (!v.muted) msg.classList.add('hidden'); else say('Toca para activar el sonido'); });
    box.addEventListener('pointerup', (e) => {
      e.preventDefault();
      if (this.ended || e.target === skip) { this.finish(); return; }
      if (v.paused) v.play().catch((er) => console.warn('Vídeo: play bloqueado', er));
      else if (v.muted) { v.muted = false; msg.classList.add('hidden'); }   // si hubo que arrancarlo sin sonido
    });
    v.src = this.src;
    const p = v.play();
    if (p && p.catch) p.catch((er) => {
      console.warn('Vídeo: el navegador bloqueó el arranque con sonido', er);
      v.muted = true;   // plan B: arrancar sin sonido y activarlo con un toque
      v.play().catch((er2) => { console.warn('Vídeo: tampoco sin sonido', er2); v.muted = false; say('Toca para ver el vídeo'); });
    });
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
