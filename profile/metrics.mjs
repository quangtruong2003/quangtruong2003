// Sum-preserving rounding gives each percentage point exactly one square.
export function shares(languages) {
  const sorted = Object.entries(languages).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((n, [, size]) => n + size, 0);
  if (sorted.length > 6) {
    sorted.push(['Other', sorted.splice(5).reduce((n, [, size]) => n + size, 0)]);
  }
  const parts = sorted.map(([name, size]) => {
    const exact = 100 * size / total;
    return { name, percent: Math.floor(exact), remainder: exact % 1 };
  });
  const left = 100 - parts.reduce((n, part) => n + part.percent, 0);
  for (const part of [...parts].sort((a, b) => b.remainder - a.remainder).slice(0, left)) {
    part.percent++;
  }
  return parts.filter(part => part.percent);
}

export function streaks(days) {
  let current = [], longest = [];
  for (const day of days) {
    if (day.count) {
      current.push(day.date);
      if (current.length > longest.length) longest = current;
    } else if (day !== days.at(-1)) {
      // An unfinished day doesn't break yesterday's active streak.
      current = [];
    }
  }
  return { current, longest };
}

export function sampleData() {
  const days = Array.from({ length: 365 }, (_, i) => {
    const level = (i * 23 + i * i * 7) % 31 % 5;
    return { date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10), level, count: level };
  });
  return {
    sample: true, days, total: days.reduce((n, day) => n + day.count, 0),
    commits: 480, prs: 39, issues: 16, stars: 72, repos: 15,
    languages: { TypeScript: 32, PHP: 25, Rust: 20, Swift: 11, Java: 8, Other: 4 }
  };
}
