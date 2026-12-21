// build-hero-images.cjs
// გაშვება: node build-hero-images.cjs
//
// Hero სლაიდების ფოტოების გენერაცია ./src/assets/hero-masters-დან (საუკეთესო ხარისხის ორიგინალები)
// ./public-ში:
//   bgN-960.webp, bgN-1440.webp   — ჰორიზონტალური (დესკტოპი / ტაბლეტი)
//   bgN-p640.webp, bgN-p<max>.webp — ვერტიკალური 3:4 ჭრილი ტელეფონებისთვის
// ორიგინალს (bgN.webp) ხელახლა არ ვაკოდირებთ, რომ ხარისხი არ დაიკარგოს.
// ახალი, უკეთესი ორიგინალის დასამატებლად: ჩადე hero-masters-ში იგივე სახელით (jpg/png/webp) და გაუშვი სკრიპტი.

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SRC = './src/assets/hero-masters';
const OUT = './public';
const LANDSCAPE = [960, 1440];
const PORTRAIT = [640, 960];
const PORTRAIT_RATIO = 3 / 4;     // width / height
const FOCUS_X = 0.5;              // ჰორიზონტალური ცენტრი (CSS object-position-ის მსგავსად)
const WEBP = { quality: 86, effort: 6, smartSubsample: true };

const kb = (f) => Math.round(fs.statSync(f).size / 1024) + 'KB';

async function run() {
  const files = fs.readdirSync(SRC).filter((f) => /\.(webp|jpe?g|png)$/i.test(f));
  for (const file of files) {
    const base = path.basename(file, path.extname(file));
    const input = path.join(SRC, file);
    const { width: W, height: H } = await sharp(input).metadata();
    console.log(`\n${file}: ${W}x${H}`);

    // ორიგინალი: webp ბაიტების უცვლელი ასლი, სხვა ფორმატი — მაღალი ხარისხით
    const master = path.join(OUT, `${base}.webp`);
    if (/\.webp$/i.test(file)) fs.copyFileSync(input, master);
    else await sharp(input).webp({ ...WEBP, quality: 88 }).toFile(master);

    for (const w of LANDSCAPE) {
      const out = path.join(OUT, `${base}-${w}.webp`);
      if (w >= W) fs.copyFileSync(master, out);
      else await sharp(input).resize({ width: w }).webp(WEBP).toFile(out);
      console.log(`  ${out} ${kb(out)}`);
    }

    // ვერტიკალური ჭრილი სრული სიმაღლით
    const cw = Math.min(W, Math.round(H * PORTRAIT_RATIO));
    const left = Math.round((W - cw) * FOCUS_X);
    const widths = [...new Set(PORTRAIT.map((w) => Math.min(w, cw)))];
    for (const w of widths) {
      const out = path.join(OUT, `${base}-p${w}.webp`);
      let img = sharp(input).extract({ left, top: 0, width: cw, height: H });
      if (w < cw) img = img.resize({ width: w });
      await img.webp(WEBP).toFile(out);
      console.log(`  ${out} ${kb(out)}`);
    }
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
