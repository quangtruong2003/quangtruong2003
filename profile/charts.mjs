import config from './config.json' with { type: 'json' };
import { shares, streaks } from './metrics.mjs';
import { group, rect, repeat, square, textWidth } from './svg.mjs';

const { padding: pad, width, halfWidth, fontSizes: f, unit } = config.design;
const number = n => n.toLocaleString('en-US');
const month = date => new Date(date).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

function dateRange(dates) {
  if (!dates.length) return 'No active days';
  const first = dates[0], last = dates.at(-1);
  const label = (date, year) => month(date) + ' ' + Number(date.slice(8)) + (year ? ', ' + date.slice(0, 4) : '');
  return first === last ? label(first, true)
    : label(first, first.slice(0, 4) !== last.slice(0, 4)) + ' – ' + label(last, true);
}

export function charts(c, text, data) {
  const levels = c.contribution;
  const sample = data.sample ? 'Sample data. ' : '';
  const label = w => data.sample ? text(w - pad, 57, 'Sample data', f.small, c.mutedForeground, 500, 'end') : '';

  function stats() {
    const values = [data.commits, data.prs, data.issues, data.stars, data.repos];
    const names = ['Commits', 'PRs', 'Issues', 'Stars', 'Repos'];
    const peak = Math.log1p(Math.max(1, ...values));
    let body = label(halfWidth) + rect(pad, 346, halfWidth - 2 * pad, 1, c.border);
    values.forEach((value, i) => {
      const center = 83 + i * 116;
      const rows = value ? Math.max(1, Math.round(8 * Math.log1p(value) / peak)) : 0;
      for (let r = 0; r < rows; r++) {
        const ink = levels[4 - Math.floor(3 * r / rows)];
        body += repeat(4, j => group(square(center - 46 + j * 24, 312 - r * 24, 20, ink),
          'drop', i * 108 + r * 88 + j * 24));
      }
      body += group(text(center, 316 - rows * 24, number(value), f.lead, c.cardForeground, 700, 'middle'),
        'fade', i * 108 + rows * 88)
        + text(center, 381, names[i], f.label, c.mutedForeground, 500, 'middle');
    });
    const alt = sample + 'Contribution year: ' + names.map((name, i) =>
      (i === 3 ? 'Public repositories: ' : '') + name + ' ' + number(values[i])).join(', ') + '.';
    return { body, alt };
  }

  function languages() {
    const parts = shares(data.languages);
    const tones = [levels[4], levels[3], levels[2], levels[4], levels[2], levels[1]];
    function swatch(x, y, i, size) {
      const s = square(x, y, size, tones[i]);
      if (i === 3) return s + `<path d="M${x+4} ${y+size-4}l${size-8} ${8-size}" stroke="${c.card}" stroke-width="3"/>`;
      if (i === 4) return s + square(x + size / 2 - 3, y + size / 2 - 3, 6, c.card);
      return s;
    }
    let body = label(halfWidth), n = 0;
    for (const [i, { name, percent }] of parts.entries()) {
      for (let j = 0; j < percent; j++, n++) {
        body += group(swatch(pad + n % 10 * 28, 100 + Math.floor(n / 10) * 28, i, 24), 'pop', n * 14);
      }
      const y = 246 + (i - (parts.length - 1) / 2) * 48;
      const size = Math.min(f.label, Math.floor(162 / textWidth(name, 1)));
      body += group(swatch(344, y - 18, i, 20) + text(380, y, name, size)
        + text(halfWidth - pad, y, percent + '%', f.label, c.mutedForeground, 500, 'end'), 'fade', i * 120);
    }
    if (!parts.length) body += text(pad, 220, 'No language data', f.body, c.mutedForeground);
    return { body, alt: sample + 'Languages by code size in public, non-fork repositories: ' +
      (parts.map(p => p.name + ' ' + p.percent + '%').join(', ') || 'No language data') };
  }

  function activity() {
    const { days } = data;
    const dates = days.map(day => day.date);
    const { current, longest } = streaks(days);
    const offset = new Date(dates[0]).getUTCDay();
    const pitch = Math.min(16, 846 / Math.ceil((days.length + offset) / 7));
    let body = label(876), previousMonth = -64;
    days.forEach((day, i) => {
      const week = Math.floor((i + offset) / 7);
      const x = +(pad + week * pitch).toFixed(2), y = 144 + (i + offset) % 7 * 16;
      if (day.date.endsWith('-01') && x - previousMonth > 48 && x < 848) {
        body += text(x, 119, month(day.date), f.small, c.mutedForeground);
        previousMonth = x;
      }
      body += group(square(x, y, 13, levels[day.level]), 'pop', week * 17 + (i % 7) * 32);
      const k = longest.indexOf(day.date);
      if (k !== -1) {
        body += group(square(x - 1, y - 1, 15, levels[4]), 'highlight',
          1230 + k * Math.min(95, 1250 / longest.length));
      }
    });
    body += text(pad, 310, 'Less', f.small, c.mutedForeground)
      + repeat(5, i => square(96 + i * 23, 293, 18, levels[i]))
      + text(222, 310, 'More', f.small, c.mutedForeground)
      + rect(896, pad, 1, 352 - pad * 2, c.border);
    const runs = [
      ['Total', number(data.total), dateRange(dates)],
      ['Current streak', current.length, dateRange(current)],
      ['Longest streak', longest.length, dateRange(longest)]
    ];
    runs.forEach(([label, value, date], i) => {
      const y = 62 + i * 108;
      const display = i === 0 ? value : value + (value === 1 ? ' day' : ' days');
      body += group(text(924, y, label, f.label, c.cardForeground, 600)
        + text(width - pad, y, display, f.body, c.cardForeground, 700, 'end')
        + text(924, y + 8 * unit, date, f.small, c.mutedForeground), 'fade', 330 + i * 240);
    });
    return { body, alt: sample + 'Contributions. ' + runs.map(([label, value, date]) => `${label}: ${value} (${date})`).join('. ') };
  }
  return { stats, languages, activity };
}
