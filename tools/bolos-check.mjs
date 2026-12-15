// Comprueba que cada nivel de bolos se puede ganar. Uso: node tools/bolos-check.mjs
import { BOLOS_LEVELS } from '../levels/bolos.js';
import { simulateShot } from '../src/bolos/fisica.js';

BOLOS_LEVELS.forEach((lv, i) => {
  let total = 0, all = 0, best = 0;
  const angs = new Set();
  for (let a = -80; a <= 80; a += 1) for (let p = 0.1; p <= 1.001; p += 0.05) {
    const n = simulateShot(lv, a * Math.PI / 180, p);
    total++; best = Math.max(best, n);
    if (n === lv.pins.length) { all++; angs.add(a); }
  }
  console.log(`Nivel ${i + 1} (${lv.name}): ${lv.pins.length} bolo(s), mejor tiro ${best}/${lv.pins.length}, tiros que lo ganan de golpe ${all}/${total} (${angs.size} angulos distintos)`);
});
