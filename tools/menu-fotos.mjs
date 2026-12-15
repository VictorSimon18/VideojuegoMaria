// Reduce las fotos del menú de modo a assets/menu/*.jpg.  node tools/menu-fotos.mjs origen_principal origen_bolos
import { chromium } from 'playwright';
import fs from 'node:fs';
const [a, b] = process.argv.slice(2);
const br = await chromium.launch(); const page = await br.newPage();
for (const [src, name] of [[a, 'principal'], [b, 'bolos']]) {
  const ext = src.split('.').pop().toLowerCase(), mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const data = `data:${mime};base64,` + fs.readFileSync(src).toString('base64');
  const out = await page.evaluate(async (data) => {
    const img = new Image(); img.src = data; await img.decode();
    const k = Math.min(1, 700 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  }, data);
  fs.writeFileSync(`assets/menu/${name}.jpg`, Buffer.from(out.split(',')[1], 'base64'));
  console.log(name, '<-', src);
}
await br.close();
