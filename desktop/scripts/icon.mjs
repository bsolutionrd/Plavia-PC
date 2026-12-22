// Copies Plavia's real mark (app/src/assets/plavia-mark.png) into
// build/icon.png (1024) and tray.png / @2x / @3x. The PNGs are committed;
// run this again only when the logo file changes:
//
//   corepack pnpm --dir desktop icon

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const markUrl = new URL('../../app/src/assets/plavia-mark.png', import.meta.url);
const buildDir = new URL('../build/', import.meta.url);
mkdirSync(buildDir, { recursive: true });

copyFileSync(markUrl, new URL('icon.png', buildDir));
console.log('build/icon.png');

const b64 = readFileSync(markUrl).toString('base64');
for (const [scale, suffix] of [
  [1, ''],
  [2, '@2x'],
  [3, '@3x'],
]) {
  const size = 16 * scale;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <image href="data:image/png;base64,${b64}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>
</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(new URL(`tray${suffix}.png`, buildDir), png);
  console.log(`build/tray${suffix}.png`);
}
