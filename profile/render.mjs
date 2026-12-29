import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import config from './config.json' with { type: 'json' };
import { header } from './header.mjs';
import { charts } from './charts.mjs';
import { sampleData } from './metrics.mjs';
import { canvas, group, icon, rect, repeat, square, textWidth } from './svg.mjs';
import { writePages } from './pages.mjs';

const { design: d, themes, username, about, stack, projects, links } = config;
const { width, halfWidth: half, padding: pad, fontSizes: f, unit: u } = d;
const cards = new URL('cards/', import.meta.url);
await mkdir(cards, { recursive: true });
let data;
try {
  data = JSON.parse(await readFile(new URL('data/github.json', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (data?.username !== username) data = sampleData();

const rows = [
  ['header'], ['about'], ['stack'], ['stats', 'languages'], ['streak'], ['projects'],
  ['project-1', 'project-2'], ['project-3', 'project-4'], links.map((_, i) => 'link-' + (i + 1)), ['footer']
];
const details = {};

for (const [mode, c] of Object.entries(themes)) {
  const { svg, text } = canvas(c);
  const { stats, languages, activity } = charts(c, text, data);
  const muted = c.mutedForeground;
  const shades = c.contribution;
  async function card(id, w, h, body, alt, url) {
    details[id] = { alt, url };
    await writeFile(new URL(`${id}-${mode}.svg`, cards), await svg(w, h, body, alt));
  }

  // The symbols are six-square-wide pixel drawings on the same baseline.
  function heading(label, pattern) {
    const glyph = pattern.split('/').map((row, y) => repeat(row.length, x =>
      row[x] === '1' ? group(square(pad + x * 6, pad + y * 6, 5, c.primary), 'pop', (x + y) * 55) : ''
    )).join('');
    return glyph + text(pad + 52, pad + 28, label, f.title, c.cardForeground, 700);
  }

  function log() {
    let body = heading('git log --graph', '100000/010000/001000/010000/100111');
    body += rect(pad, 88, width - 2 * pad, d.borderWidth, c.border);
    about.forEach(({ message, date }, i) => {
      const y = 133 + i * 56;
      const hash = createHash('sha1').update(message).digest('hex').slice(0, 7);
      const head = '(HEAD -> main)';
      const tick = i * 335;
      if (i) body += group(rect(46, y - 56, u, 56, c.ring), 'branch', tick - 325);
      const marker = square(38, y - 10, 20, c.primary)
        + (i ? square(43, y - 5, 10, c.card) : '');
      const badge = rect(222, y - 20, 194, 40, c.secondary, d.tileRadius)
        + text(319, y + 7, head, f.small, c.secondaryForeground, 600, 'middle');
      const x = i ? 222 : 436;
      const space = width - pad - textWidth(date, f.label) - 24 - x;
      const size = Math.min(f.body, Math.floor(space / textWidth(message, 1)));
      body += group(marker, 'pop', tick)
        + group(text(90, y + 8, hash, f.label, muted) + (i ? '' : badge)
          + text(x, y + 8, message, size)
          + text(width - pad, y + 8, date, f.label, muted, 500, 'end'), 'fade', tick + 60);
    });
    return body;
  }

  function tech() {
    const gap = 4 * u, side = (width - 2 * pad - 7 * gap) / 8;
    return heading('Tech stack', '001100/011110/110011/001100/110011/011110')
      + stack.map((name, i) => {
        const x = pad + i % 8 * (side + gap), y = 96 + Math.floor(i / 8) * (side + gap);
        const size = Math.min(f.small, Math.floor((side - 12) / textWidth(name, 1)));
        return group(rect(x, y, side, side, c.secondary, d.tileRadius, c.border)
          + icon(name, x + side / 2 - 28, y + 21, 56, c.secondaryForeground)
          + text(x + side / 2, y + 112, name, size, c.secondaryForeground, 600, 'middle'),
        'flip', i * 85);
      }).join('');
  }

  function project(repo, i) {
    const right = half - pad;
    let body = group(icon('repo', pad, 32, 32, c.primary) +
      text(pad + 48, 58, repo.name, Math.min(f.lead, Math.floor(460 / textWidth(repo.name, 1))), c.cardForeground, 700)
      + icon('arrow', right - 28, 32, 28, muted), 'fade', 90 * i);
    const lines = [''];
    for (const word of repo.description.split(' ')) {
      const next = (lines.at(-1) + ' ' + word).trim();
      if (textWidth(next, f.label) <= right - pad) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    body += group(lines.map((line, j) => text(pad, 108 + 32 * j, line, f.label, muted)).join(''), 'fade', 220);
    body += group(`<circle cx="${pad + 9}" cy="195" r="9" fill="${c.portrait[6-i]}"/>`
      + text(pad + 30, 203, repo.language, f.label), 'pop', 310);
    let x = right;
    for (const [index, tag] of [...repo.tags].reverse().entries()) {
      const w = Math.ceil(textWidth(tag, f.small)) + 24;
      x -= w;
      body += group(rect(x, 175, w, 40, c.secondary, d.tileRadius, c.border)
        + text(x + w / 2, 202, tag, f.small, c.secondaryForeground, 500, 'middle'), 'flip', 700 - index * 140);
      x -= 10;
    }
    return body;
  }

  function link(label, i) {
    const start = Math.round((294 - textWidth(label, f.body) - 48) / 2);
    return group(icon(label, start, 28, 32, c.primary), 'pop', 170 * i)
      + group(text(start + 48, 53, label, f.body, c.cardForeground, 600), 'fade', 170 * i + 100);
  }

  function footer() {
    return heading('git push origin main', '100000/010000/001000/010000/100111')
      + repeat(27, i => {
        const x = 480 + i * 17;
        return square(x, 41, 13, c.muted) + group(square(x, 41, 13, c.primary), 'pop', i * 50);
      })
      + group(text(width - pad, 56, 'Everything up-to-date', f.label, muted, 500, 'end'), 'fade', 1480);
  }

  await card('header', width, 420, header(c, mode === 'dark', text),
    `${config.name} (@${username}) — ${config.role} · ${config.location}`);
  await card('about', width, 120 + about.length * 56, log(),
    about.map(a => a.date + ': ' + a.message).join('. '));
  await card('stack', width, 112 + Math.ceil(stack.length / 8) * 154, tech(), 'Tech stack: ' + stack.join(', '));
  const statistics = stats();
  await card('stats', half, 408, heading('GitHub stats', '000011/000011/011011/011011/111011') + statistics.body, statistics.alt);
  const langs = languages();
  await card('languages', half, 408, heading('Languages', '110011/110011/000000/110011/110011') + langs.body, langs.alt);
  const streak = activity();
  await card('streak', width, 352, heading('Contributions', '010010/111111/100001/101101/100001/111111') + streak.body, streak.alt);
  await card('projects', width, 96, heading('Selected projects', '110000/111111/100001/100001/111111'), 'Selected projects');
  for (const [i, repo] of projects.entries()) {
    await card('project-' + (i + 1), half, 248, project(repo, i),
      `${repo.name} — ${repo.description} ${repo.language}, ${repo.tags.join(', ')}`, repo.url);
  }
  for (const [i, item] of links.entries()) {
    await card('link-' + (i + 1), 294, 88, link(item.label, i), item.label, item.url);
  }
  await card('footer', width, 96, footer(), 'git push origin main — Everything up-to-date');
}
await writePages(rows, details);
console.log(`Rendered ${rows.flat().length} cards in both themes using ${data.sample ? 'sample' : 'GitHub'} data.`);
