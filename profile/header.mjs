import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import config from './config.json' with { type: 'json' };
import { group, icon, rect, repeat, square, textWidth } from './svg.mjs';

// Seven 5-bit rows per letter.
const alphabet = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [15,16,16,16,16,16,15],
  D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
  G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17], I: [31,4,4,4,4,4,31],
  J: [31,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,25,21,19,19,17], O: [14,17,17,17,17,17,14],
  P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
  S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14],
  V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,21,10], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31], ' ': []
};
const { design: d, name, username, role, location } = config;
const pixels = await sharp(fileURLToPath(new URL(config.photo, import.meta.url)))
  .resize(40, 40, { fit: 'cover', position: 'top' }).removeAlpha().greyscale().raw().toBuffer();

function portrait(c, dark) {
  const pitch = (420 - 2 * d.padding + 1) / 40;
  const size = +(pitch - 1).toFixed(3);
  const palette = dark ? c.portrait : [...c.portrait].reverse();
  return repeat(1600, i => {
    const row = Math.floor(i / 40), col = i % 40;
    const x = +(d.padding + col * pitch).toFixed(2), y = +(d.padding + row * pitch).toFixed(2);
    const v = pixels[i];
    if (v >= 232) return square(x, y, size, c.muted);
    const index = [34, 67, 100, 135, 166, 193].filter(t => v >= t).length;
    return group(square(x, y, size, palette[index]), 'pop', 11 * (row + col) + i % 59);
  });
}

function wordmark(c, left, width) {
  const letters = name.normalize('NFD').replace(/\p{Mark}/gu, '').toUpperCase().replaceAll('Đ', 'D');
  if (!/^[A-Z ]{1,8}$/.test(letters)) throw new Error('Use 1–8 letters for the pixel name.');
  const cols = Math.max(39, letters.length * 6 + 3);
  const step = Math.floor((width + 3) / cols);
  const start = (cols - letters.length * 6 + 1) / 2;
  let seed = 819;
  let grid = '', noise = '', word = '';
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < cols; col++) {
      seed = (seed * 16807) % 2147483647;
      const x = left + col * step, y = d.padding + Math.floor((21 - step) * 5.5) + row * step;
      const cell = color => square(x, y, step - 3, color);
      grid += cell(c.muted);
      const pos = col - start;
      const bits = alphabet[letters[Math.floor(pos / 6)]]?.[row - 2];
      if (pos >= 0 && pos % 6 < 5 && bits & (16 >> (pos % 6))) {
        word += group(cell('inherit'), 'letter', 300 + col * 26 + row * 9);
      }
      if (seed % 5 < 3) noise += group(cell(c.contribution[1 + seed % 4]), 'random', col * 24);
    }
  }
  return grid + noise + `<g fill="${c.contribution[4]}">${word}</g>`;
}

export function header(c, dark, text) {
  const left = 432, width = d.width - d.padding - left;
  const handle = '@' + username;
  const divider = Math.round(left + 44 + textWidth(handle, d.fontSizes.body) + 32);
  const size = Math.min(d.fontSizes.lead, Math.floor(width / textWidth(role, 1)));
  return portrait(c, dark) + wordmark(c, left, width)
    + group(text(left, 316, role, size, c.cardForeground, 600), 'fade', 690)
    + group(icon('GitHub', left, 348, 28, c.primary)
      + text(left + 44, 371, handle, d.fontSizes.body, c.mutedForeground)
      + rect(divider, 350, 2, 24, c.border)
      + icon('pin', divider + 28, 347, 28, c.primary)
      + text(divider + 68, 371, location, d.fontSizes.body, c.mutedForeground), 'fade', 840);
}
