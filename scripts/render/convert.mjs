/**
 * Turns Blender renders into the web images in public/images.
 *   node scripts/render/convert.mjs RENDER_DIR
 * Needs `sharp` (installed alongside Next.js, or npm install --no-save sharp).
 */
import { mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2];
const SCENES = {
  santa: [360, 480, 800],
  tree: [480],
  gifts: [640],
  "wrap-box": [160, 320],
  parcel: [640, 960],
  "under-tree": [640, 960],
};
const out = { scenes: "public/images/scenes", products: "public/images/products" };
Object.values(out).forEach((d) => mkdirSync(d, { recursive: true }));

for (const file of readdirSync(src).filter((f) => f.endsWith(".png"))) {
  const name = path.basename(file, ".png");
  const scene = SCENES[name];
  for (const w of scene ?? [320, 640]) {
    await sharp(path.join(src, file))
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: scene ? 80 : 78, alphaQuality: 85, effort: 6 })
      .toFile(`${scene ? out.scenes : out.products}/${name}-${w}.webp`);
  }
}
await sharp(path.join(src, "under-tree.png"))
  .resize({ width: 1200, height: 630, fit: "cover" })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(`${out.scenes}/share.jpg`);
