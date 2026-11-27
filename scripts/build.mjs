// Copies the static site into dist/ and injects Open Graph / Twitter tags (from config.json) into dist/index.html.
// Usage: node scripts/build.mjs [baseUrl]   e.g. https://owner.github.io/repo/
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';

const baseUrl = (process.argv[2] || '').replace(/\/?$/, '/');
const config = JSON.parse(readFileSync('config.json', 'utf8'));
const brand = config.brand || {};

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of ['index.html', 'provider.html', 'setup.html', 'config.json']) cpSync(f, `dist/${f}`);
for (const d of ['assets', 'src']) cpSync(d, `dist/${d}`, { recursive: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const abs = (p) => (p && baseUrl ? new URL(p, baseUrl).href : '');
const image = brand.thumbnail || brand.logo || '';
if (!brand.thumbnail && brand.logo?.endsWith('.svg')) {
  console.warn('Note: link previews (WhatsApp) ignore SVG. Set brand.thumbnail to a PNG or JPG for a preview image.');
}
const tags = [
  ['og:type', 'website'],
  ['og:title', brand.title || ''],
  ['og:description', brand.description || brand.tagline || ''],
  ['og:url', baseUrl],
  ['og:image', abs(image)],
].filter(([, v]) => v);
const meta = [
  `<meta name="description" content="${esc(brand.description || brand.tagline || '')}">`,
  ...tags.map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`),
  `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
  brand.logo && existsSync(brand.logo) ? `<link rel="icon" href="${esc(brand.logo)}">` : '',
].filter(Boolean).join('\n  ');

let html = readFileSync('dist/index.html', 'utf8');
html = html.replace(/<title>.*?<\/title>/, `<title>${esc(brand.title || 'Book an appointment')}</title>`);
html = html.replace('<!--og-->', meta);
writeFileSync('dist/index.html', html);
console.log(`Built dist/ (${tags.length} OG tags, base ${baseUrl || 'n/a'})`);
