// build-gallery-images.cjs
// გაშვება: node build-gallery-images.cjs
// გალერეის ფოტოებისთვის (public/galN.webp) ქმნის მსუბუქ ვერსიებს public/gallery/-ში:
//   galN-160.webp — lightbox-ის ქვედა ზოლი
//   galN-400.webp, galN-800.webp — ბარათები (srcSet)
// ორიგინალი (public/galN.webp) უცვლელი რჩება და lightbox-ში სრულ ზომაზე იხსნება.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SRC = './public';
const OUT = './public/gallery';
const WIDTHS = [160, 400, 800];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(SRC).filter((f) => /^gal\d+\.webp$/.test(f));
  let total = 0;
  for (const f of files) {
    const base = path.basename(f, '.webp');
    for (const w of WIDTHS) {
      const out = path.join(OUT, `${base}-${w}.webp`);
      await sharp(path.join(SRC, f))
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: w <= 160 ? 60 : 74, effort: 6 })
        .toFile(out);
      if (w === 400) total += fs.statSync(out).size;
    }
  }
  console.log(`${files.length} ფოტო; ბარათების (400w) ჯამი: ${Math.round(total / 1024)}KB`);
})().catch((e) => { console.error(e); process.exit(1); });
