import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import sharp from 'sharp';
import config from './config.json' with { type: 'json' };
import { shares, streaks } from './metrics.mjs';

test('language rounding fills 100 squares, including the grouped tail', () => {
  for (const count of [1, 3, 6, 7, 29]) {
    const parts = shares(Object.fromEntries(Array.from({ length: count }, (_, i) => ['L' + i, 1])));
    assert.equal(parts.reduce((sum, p) => sum + p.percent, 0), 100);
    if (count > 6) assert.equal(parts.at(-1).name, 'Other');
  }
  assert.deepEqual(shares({}), []);
});

test('an unfinished day preserves yesterday’s streak, a missed day ends it', () => {
  const runs = counts => streaks(counts.map((count, date) => ({ date, count })));
  assert.deepEqual(runs([1, 2, 0, 1, 0]), { longest: [0, 1], current: [3] });
  assert.deepEqual(runs([1, 0, 0]), { longest: [0], current: [] });
  assert.deepEqual(runs([0, 0]), { longest: [], current: [] });
  assert.deepEqual(runs([0, 2, 3]), { longest: [1, 2], current: [1, 2] });
});

test('both themes use self-contained, parseable SVGs with the configured palette', async () => {
  const cards = new URL('cards/', import.meta.url);
  const paths = (await readdir(cards)).filter(file => file.endsWith('.svg'));
  assert.equal(paths.length, 32);
  for (const file of paths) {
    const mode = file.endsWith('-dark.svg') ? 'dark' : 'light';
    const colors = new Set(Object.values(config.themes[mode]).flat());
    const src = await readFile(new URL(file, cards), 'utf8');
    const meta = await sharp(Buffer.from(src)).metadata();
    assert.equal(meta.format, 'svg');
    assert.ok(paths.includes(file.replace('-dark.svg', '-light.svg')));
    assert.match(src, /url\(data:font\/woff2;base64,d09GM/);
    assert.match(src, /prefers-reduced-motion:no-preference/);
    assert.doesNotMatch(src, /<(?:script|foreignObject|image|a |animate)|@import|href=|url\((?!data:font)|\b(?:NaN|undefined)\b/i, file);
    for (const hex of src.match(/#[a-f0-9]{6}/gi)) assert.ok(colors.has(hex), file + ' ' + hex);
  }
});

test('README contains all alt texts, pairs, individual links and theme sources', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  assert.equal(readme.match(/<picture>/g).length, 16);
  assert.equal(readme.match(/<img [^>]*alt="[^"]+"/g).length, 16);
  assert.equal(readme.match(/width="49%"/g).length, 6);
  assert.equal(readme.match(/width="23%"/g).length, 4);
  for (const { url } of [...config.projects, ...config.links]) assert.ok(readme.includes('href="' + url + '"'));
  for (const [, file] of readme.matchAll(/<img src="(.+?)-light.svg"/g)) {
    assert.ok(readme.includes('srcset="' + file + '-dark.svg"'));
  }
});
