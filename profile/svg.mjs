import { readFile } from 'node:fs/promises';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
import config from './config.json' with { type: 'json' };

const d = config.design;
const font = await readFile(new URL(import.meta.resolve(
  '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'
)));
const subsets = new Map();
export async function fontFace(value) {
  const chars = [...new Set(value)].sort().join('');
  if (!subsets.has(chars)) {
    const woff = await subsetFont(font, chars, { targetFormat: 'woff2', keepFeatures: [], noHinting: true });
    subsets.set(chars, woff.toString('base64'));
  }
  return `@font-face{font-family:'${d.font}';font-weight:100 800;src:url(data:font/woff2;base64,${subsets.get(chars)}) format('woff2')}`;
}

export const escape = str => String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const repeat = (length, draw) => Array.from({ length }, (_, i) => draw(i)).join('');
export const group = (body, effect, ms = 0) =>
  `<g class="${effect}"${effect === 'random' ? ' opacity="0"' : ''} style="animation-delay:${Math.round(ms)}ms">${body}</g>`;
export const rect = (x, y, w, h, fill, r = d.squareRadius, stroke) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"` +
  (stroke ? ` stroke="${stroke}" stroke-width="${d.borderWidth}"` : '') + '/>';
export const square = (x, y, size, fill) => rect(x, y, size, size, fill);
export const textWidth = (value, size) => [...String(value)].length * size * 0.6;

const lineIcons = {
  LinkedIn: 'M4 9h3v12H4z M4 3h3v3H4z M11 9h3v1.5Q16 8 19 9.5Q21 10.5 21 14v7h-3v-7a2 2 0 0 0-4 0v7h-3z',
  Email: 'M2 5h20v14H2z M2 6l10 8L22 6',
  Portfolio: 'M3 3h18v18H3z M3 8h18 M8 8v13',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  arrow: 'M5 19L19 5M6 5h13v13',
  repo: 'M5 18V5q0-2 2-2h12v18H7a2.5 2.5 0 0 1 0-5h12 M10 3v8l2.5-2L15 11V3',
  code: 'M8 5l-7 7 7 7m8-14 7 7-7 7'
};
export function icon(name, x, y, size, ink) {
  const key = name.toLowerCase().replaceAll('.', 'dot').replaceAll(' ', '');
  const logo = icons['si' + (key === 'java' ? 'Openjdk' : key[0].toUpperCase() + key.slice(1))];
  const path = lineIcons[name] ?? (logo ? null : lineIcons.code);
  const drawing = path
    ? `<path d="${path}" stroke="${ink}" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`
    : `<path fill="${ink}" d="${logo.path}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${size / 24})">${drawing}</g>`;
}

// Base attributes describe the completed card, including in static image viewers.
function animationCSS(c) {
  return `@media (prefers-reduced-motion:no-preference){
  :where(g)[class]{transform-box:fill-box;transform-origin:center;animation:pop ${d.motion.seconds}s ${d.motion.easing} infinite backwards}
  .fade{animation-name:fade}
  .flip{animation-name:flip}
  .drop{animation-name:drop}
  .branch{animation-name:branch;transform-origin:top}
  .letter{animation-name:letter}
  .random{animation-name:random}
  .highlight{animation-name:highlight}
  #still:target g{animation:none}
}
@keyframes pop{0%,85%,100%{opacity:0;transform:scale(.5)}3%,81%{opacity:1;transform:scale(1)}}
@keyframes fade{0%,85%,100%{opacity:0}4%,81%{opacity:1}}
@keyframes flip{0%,85%,100%{opacity:0;transform:scaleX(.16)}5%,81%{opacity:1;transform:scaleX(1)}}
@keyframes drop{0%{opacity:0;transform:translateY(-14px)}4%,81%{opacity:1;transform:translateY(0)}85%,100%{opacity:0}}
@keyframes branch{0%,85%,100%{transform:scaleY(0)}4%,81%{transform:scaleY(1)}}
@keyframes letter{0%,85%,100%{opacity:0;transform:scale(.65)}3%,81%{opacity:1;transform:scale(1)}
  3%,10%,16%{fill:${c.contribution[4]}}13%{fill:${c.contribution[2]}}}
@keyframes random{0%,100%{opacity:1}6%,92%{opacity:0}}
@keyframes highlight{0%,76%,100%{opacity:0}2%,72%{opacity:1}}`;
}

export function canvas(c) {
  const glyphs = new Set();
  function text(x, y, value, size = d.fontSizes.body, color = c.cardForeground, weight = 500, anchor = 'start') {
    for (const char of String(value)) glyphs.add(char);
    return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${escape(value)}</text>`;
  }

  async function svg(width, height, body, alt) {
    const face = await fontFace(glyphs);
    glyphs.clear();
    const b = d.borderWidth;
    return `<svg xmlns="http://www.w3.org/2000/svg" id="still" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
<title>${escape(alt)}</title>
<style>
${face}
text{font-family:'${d.font}',monospace;font-variant-ligatures:none}
${animationCSS(c)}
</style>
${rect(b / 2, b / 2, width - b, height - b, c.card, d.cardRadius, c.border)}
${body}
</svg>\n`;
  }
  return { text, svg };
}
