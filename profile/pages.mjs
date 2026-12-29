import { writeFile } from 'node:fs/promises';
import config from './config.json' with { type: 'json' };
import { escape, fontFace } from './svg.mjs';

export async function writePages(rows, details) {
  function markup(theme) {
    return rows.map(row => {
      const width = { 1: 100, 2: 49, 4: 23 }[row.length];
      const images = row.map(id => {
        const { alt, url } = details[id];
        const file = (theme ? '' : 'profile/') + 'cards/' + id;
        const img = `<img src="${file}-${theme ?? 'light'}.svg" width="${width}%" alt="${escape(alt)}">`;
        // Some browsers do not pass emulated motion preferences to image documents.
        const still = '(prefers-reduced-motion: reduce)';
        const dark = '(prefers-color-scheme: dark)';
        const source = (query, suffix) => `<source media="${query}" srcset="${file}-${suffix}">`;
        const sources = theme ? source(still, theme + '.svg#still')
          : source(dark + ' and ' + still, 'dark.svg#still') + source(still, 'light.svg#still') + source(dark, 'dark.svg');
        const picture = `<picture>${sources}${img}</picture>`;
        return url ? `<a href="${escape(url)}">${picture}</a>` : picture;
      });
      return `<p align="center">\n  ${images.join('\n  ')}\n</p>`;
    }).join('\n\n');
  }
  await writeFile(new URL('../README.md', import.meta.url), markup() + '\n');

  const { light, dark } = config.themes;
  const { design: d } = config;
  const preview = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>@${escape(config.username)} · README preview</title>
<style>
${await fontFace('@' + config.username + ' / README Light Dark')}
body{margin:0;background:${light.background};color:${light.cardForeground};font:14px '${d.font}',monospace}
body:has(#dark:target){background:${dark.background};color:${dark.cardForeground}}
nav,main{max-width:896px;margin:auto;padding:0 16px}
nav{display:flex;align-items:center;gap:8px;margin:24px auto}
strong{margin-right:auto}
nav a{padding:8px 14px;border-radius:${d.tileRadius}px;color:inherit;border:1px solid ${light.ring};text-decoration:none}
body:not(:has(#dark:target)) [href="#light"]{background:${light.primary};color:${light.primaryForeground}}
body:has(#dark:target) [href="#dark"]{background:${dark.primary};color:${dark.primaryForeground}}
main{display:none;padding-bottom:20px;scroll-margin-top:100px}
#light, #dark:target{display:block}
body:has(#dark:target) #light{display:none}
p{margin:0 0 16px;font-size:8px;line-height:0}
img{vertical-align:middle}
a:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media(max-width:500px){strong{font-size:12px}nav a{padding:6px}}
</style></head>
<body>
<nav><strong>@${escape(config.username)} / README</strong><a href="#light">Light</a><a href="#dark">Dark</a></nav>
<main id="light">${markup('light')}</main>
<main id="dark">${markup('dark')}</main>
</body></html>\n`;
  await writeFile(new URL('preview.html', import.meta.url), preview);
}
