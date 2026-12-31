/**
 * Renders public/og-image.png (1200×630), the link preview for LinkedIn and others.
 *
 *   node scripts/og-image.mjs
 *
 * No dependency: the colors, radii and shadows are read from src/styles/tokens.css
 * (Tailwind's `@theme` block, copied into `:root`), the font is the Figtree already
 * installed, and the page is screenshotted with the Chrome installed on this machine
 * (CHROME=/path/to/chrome to use another one).
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
// Only concrete values (skip the `--color-*: initial` resets).
const vars = [...tokens.matchAll(/^\s*(--(?:color|radius|shadow)-[\w-]+):\s*([^;]+);/gm)]
  .map(([, name, value]) => `  ${name}: ${value.trim()};`)
  .join('\n');
const font = pathToFileURL(
  join(root, 'node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2'),
).href;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<style>
@font-face { font-family: 'Figtree'; src: url('${font}') format('woff2'); font-weight: 300 900; }
:root {
${vars}
}
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { font-family: 'Figtree', system-ui, sans-serif; background: var(--color-bg); color: var(--color-text);
  display: grid; grid-template-columns: 560px 1fr; gap: 40px; padding: 72px 72px 64px; position: relative; }
body::before { content: ''; position: absolute; right: -160px; top: -200px; width: 720px; height: 720px;
  border-radius: var(--radius-full); background: var(--color-primary-soft); }
.copy, .art { position: relative; }
.copy { display: flex; flex-direction: column; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 20px; }
.brand h1 { font-size: 88px; font-weight: 700; letter-spacing: -0.02em; color: var(--color-primary-strong); }
.tagline { font-size: 40px; line-height: 1.2; font-weight: 600; margin-top: 28px; }
.sub { font-size: 24px; line-height: 1.45; color: var(--color-text-secondary); margin-top: 20px; }
.pills { display: flex; gap: 12px; }
.pill { font-size: 20px; font-weight: 600; padding: 10px 18px; border-radius: var(--radius-full);
  background: var(--color-surface); color: var(--color-primary-strong); box-shadow: var(--shadow-1); }
.desk { position: absolute; left: 0; top: 40px; width: 470px; height: 330px; border-radius: var(--radius-lg);
  background: var(--color-surface); box-shadow: var(--shadow-2); padding: 22px; display: grid;
  grid-template-columns: 70px 1fr; gap: 16px; }
.side { border-radius: var(--radius-md); background: var(--color-surface-subtle); }
.cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; align-content: start; }
.ev { height: 52px; border-radius: var(--radius-sm); margin-bottom: 10px; border-left: 5px solid; }
.sage { background: var(--color-motive-sage-soft); border-color: var(--color-motive-sage); }
.apricot { background: var(--color-motive-apricot-soft); border-color: var(--color-motive-apricot); }
.lavender { background: var(--color-motive-lavender-soft); border-color: var(--color-motive-lavender); }
.sky { background: var(--color-motive-sky-soft); border-color: var(--color-motive-sky); }
.gap { height: 52px; margin-bottom: 10px; }
.phone { position: absolute; right: 0; top: 120px; width: 200px; height: 400px; border-radius: 36px;
  background: var(--color-surface); border: 8px solid var(--color-text); box-shadow: var(--shadow-2);
  padding: 30px 14px; display: flex; flex-direction: column; gap: 12px; }
.card { border-radius: var(--radius-md); background: var(--color-primary-soft); padding: 14px; }
.line { height: 10px; border-radius: var(--radius-full); background: var(--color-primary); opacity: .8; margin-bottom: 8px; }
.line.short { width: 60%; opacity: .45; }
.slots { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.slot { height: 34px; border-radius: var(--radius-sm); border: 2px solid var(--color-primary); }
.slot.on { background: var(--color-primary); }
</style></head>
<body>
  <div class="copy">
    <div>
      <div class="brand">
        <svg width="84" height="84" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--color-primary)"/><path d="M16 7c-5 4-7 8-7 12a7 7 0 0 0 14 0c0-4-2-8-7-12Zm0 6v12" fill="none" stroke="var(--color-surface)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <h1>Salvia</h1>
      </div>
      <p class="tagline">Book on the phone, see it on the practice agenda.</p>
      <p class="sub">A B2B2C healthcare prototype: a desktop app for the practice and a mobile app for patients, in sync.</p>
    </div>
    <div class="pills"><span class="pill">Salvia Pro</span><span class="pill">Salvia app</span><span class="pill">Accessible design system</span></div>
  </div>
  <div class="art">
    <div class="desk">
      <div class="side"></div>
      <div class="cols">
        <div><div class="ev sage"></div><div class="gap"></div><div class="ev apricot"></div><div class="ev sage"></div></div>
        <div><div class="gap"></div><div class="ev lavender"></div><div class="ev lavender"></div><div class="gap"></div></div>
        <div><div class="ev sky"></div><div class="ev sage"></div><div class="gap"></div><div class="ev apricot"></div></div>
      </div>
    </div>
    <div class="phone">
      <div class="card"><div class="line"></div><div class="line short"></div></div>
      <div class="slots"><div class="slot"></div><div class="slot on"></div><div class="slot"></div><div class="slot"></div><div class="slot"></div><div class="slot"></div></div>
    </div>
  </div>
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'salvia-og-'));
const page = join(dir, 'og.html');
writeFileSync(page, html);
const out = join(root, 'public/og-image.png');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
execFileSync(chrome, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1200,630',
  `--screenshot=${out}`,
  '--virtual-time-budget=2000',
  pathToFileURL(page).href,
]);
console.log(`Wrote ${out}`);
