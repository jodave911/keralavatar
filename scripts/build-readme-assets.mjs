// Builds the README artwork in assets/ straight from the engine, so the pictures never drift from the code.
// Each sheet is one SVG on warm paper; the avatars inside are the real animated output (they play on GitHub,
// and stay still for readers who ask for reduced motion).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateAvatar, CAST, COLLECTIONS, EXPRESSIONS, PROPS, TOKENS } from '../src/keralavatar.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets');
mkdirSync(OUT, { recursive: true });

const PAPER = '#F7F4EC', SOFT = '#6B6257', INK = TOKENS.ink, RULE = TOKENS.rule;
const SERIF = `'Zilla Slab', Georgia, 'Times New Roman', serif`;
const MONO = `'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
const HAND = `Caveat, 'Segoe Print', 'Comic Sans MS', cursive`;
const ML = `Manjari, 'Noto Sans Malayalam', 'Nirmala UI', Kartika, sans-serif`;
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

let n = 0;
/** Place a real avatar at (x, y), top-left, size px. */
function avatar(seed, x, y, size, opts = {}) {
  const { svg, traits } = generateAvatar(seed, { size, animate: size > 20, id: `r${n++}`, ...opts });
  return { svg: svg.replace('<svg xmlns="http://www.w3.org/2000/svg" ', `<svg xmlns="http://www.w3.org/2000/svg" x="${x}" y="${y}" `), traits };
}
const text = (x, y, s, { size = 16, font = SERIF, fill = INK, anchor = 'middle', weight = 400, ls = 0 } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls ? ` letter-spacing="${ls}"` : ''}>${esc(s)}</text>`;
const sheet = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}">` +
  `<title>${esc(title)}</title><rect width="${w}" height="${h}" rx="16" fill="${PAPER}"/>${body}</svg>`;
// a hand-inked rule: slightly wavy, like the ground line under the characters
const inkRule = (x0, x1, y, wob = 2) => {
  let d = `M${x0} ${y}`;
  for (let x = x0, i = 0; x < x1; x += 80, i++) d += `Q${x + 40} ${y + (i % 2 ? wob : -wob)} ${Math.min(x + 80, x1)} ${y}`;
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;
};
const save = (name, svg) => { writeFileSync(path.join(OUT, name), svg); console.log(`assets/${name}  ${(svg.length / 1024).toFixed(0)} KB`); };

/* 1 · banner */
{
  const W = 1280, H = 440;
  const row = ['thengu', 'anakutty', 'chaya', 'kathakali-spot', 'auto', 'pulikali', 'chundan-vallam'];
  // frames overlap a little: each viewBox carries its own breathing room, so the characters never touch
  const S = 204, gap = (W - 40 * 2 - S * row.length) / (row.length - 1);
  let body = text(64, 104, 'Keralavatar', { size: 76, anchor: 'start', weight: 600 }) +
    text(66, 148, 'any string → the same hand-inked naadan character, every time', { size: 21, font: MONO, fill: SOFT, anchor: 'start' }) +
    text(W - 64, 104, '34 characters · zero dependencies · MIT', { size: 18, font: MONO, fill: SOFT, anchor: 'end' });
  row.forEach((id, i) => { body += avatar('banner-' + id, Math.round(40 + i * (S + gap)), 176, S, { character: id, prop: 'none' }).svg; });
  body += inkRule(48, W - 48, 384, 3);
  body += text(W / 2, 418, 'ink & gouache · Kerala storybook · seed-hashed SVG', { size: 26, font: HAND, fill: SOFT });
  save('banner.svg', sheet(W, H, 'Keralavatar: Kerala storybook avatars', body));
}

/* 1b · social card (1200×630, static so the PNG snapshot is crisp) and favicon */
{
  const W = 1200, H = 630;
  const row = ['anakutty', 'chaya', 'kathakali-spot', 'auto', 'pulikali'];
  const S = 232, step = (W - 48 * 2 - S) / (row.length - 1);
  let body = text(72, 132, 'Keralavatar', { size: 104, anchor: 'start', weight: 600 }) +
    text(76, 190, 'any string → the same hand-inked naadan character', { size: 27, font: MONO, fill: SOFT, anchor: 'start' });
  row.forEach((id, i) => { body += avatar('card-' + id, Math.round(48 + i * step), 236, S, { character: id, prop: 'none', animate: false, spot: 'ink-stars' }).svg; });
  body += inkRule(56, W - 56, 500, 3);
  body += text(72, 572, '34 characters · zero dependencies · MIT', { size: 24, font: MONO, fill: SOFT, anchor: 'start' });
  body += text(W - 72, 572, 'jodave911.github.io/keralavatar', { size: 24, font: MONO, anchor: 'end' });
  save('social-card.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${PAPER}"/>${body}</svg>`);
  // favicon: the baby elephant as a badge, floating free on a transparent tab
  save('favicon.svg', generateAvatar('favicon', { character: 'anakutty', size: 64, expression: 'cheerful-grin', prop: 'none', palette: 0, id: 'fav' }).svg);
}

/* 2 · cast sheets, one per collection */
const COL_NAMES = {
  'naadan-fauna': ['Naadan fauna', 'monsoon creatures, round and soft'],
  chayakkada: ['Chayakkada', 'the village tea shop counter'],
  'naadan-transit': ['Naadan transit', 'boats, buses, houses and palms'],
  'storybook-utsavam': ['Storybook utsavam', 'festival characters'],
  'malabar-portraits': ['Malabar portraits', 'people, in the same ink'],
};
for (const [col, ids] of Object.entries(COLLECTIONS)) {
  const W = 1280, cell = Math.min(176, (W - 64) / ids.length), S = 128, top = 88;
  const H = top + S + 104;
  const x0 = (W - cell * ids.length) / 2;
  const [title, sub] = COL_NAMES[col];
  let body = text(48, 56, title, { size: 32, anchor: 'start', weight: 600 }) +
    text(48 + title.length * 20 + 24, 56, sub, { size: 17, font: MONO, fill: SOFT, anchor: 'start' }) +
    text(W - 48, 56, `${ids.length} characters`, { size: 15, font: MONO, fill: SOFT, anchor: 'end' }) +
    `<path d="M48 72H${W - 48}" stroke="${RULE}" stroke-width="2"/>`;
  ids.forEach((id, i) => {
    const cx = x0 + cell * i + cell / 2, c = CAST[id];
    body += avatar('cast-' + id, Math.round(cx - S / 2), top, S, { character: id, prop: 'none', expression: 'cheerful-grin' }).svg;
    body += text(cx, top + S + 30, c.name, { size: 19, weight: 600 });
    body += text(cx, top + S + 54, c.ml, { size: 16, font: ML, fill: SOFT });
    body += text(cx, top + S + 78, id, { size: 13, font: MONO, fill: SOFT });
  });
  save(`cast-${col}.svg`, sheet(W, H, `${title}: ${ids.map((i) => CAST[i].name).join(', ')}`, body));
}

/* 3 · same seed, same face, at every size */
{
  const seeds = ['anu.krishnan', 'rahul@example.com', 'meera_1997', 'user-48213'];
  const W = 1280, col = W / seeds.length, H = 352;
  let body = '';
  seeds.forEach((seed, i) => {
    const cx = col * i + col / 2;
    const { traits } = generateAvatar(seed);
    body += text(cx, 52, `"${seed}"`, { size: 18, font: MONO });
    body += avatar(seed, Math.round(cx - 80), 76, 160).svg;
    let bx = cx - (48 + 32 + 20 + 32) / 2;
    for (const s of [48, 32, 20]) { body += avatar(seed, Math.round(bx), Math.round(272 - s / 2), s).svg; bx += s + 16; }
    body += text(cx, 328, `${traits.name} · ${traits.expression}`, { size: 15, font: MONO, fill: SOFT });
    if (i) body += `<path d="M${col * i} 32V320" stroke="${RULE}" stroke-width="2"/>`;
  });
  save('same-seed.svg', sheet(W, H, 'Same seed, same character, at 160, 48, 32 and 20 pixels', body));
}

/* 4 · the layers: expressions and props on one character */
{
  const W = 1280, S = 112, H = 432;
  let body = text(48, 52, 'Expressions', { size: 26, anchor: 'start', weight: 600 });
  const ec = (W - 96) / EXPRESSIONS.length;
  EXPRESSIONS.forEach((e, i) => {
    const cx = 48 + ec * i + ec / 2;
    body += avatar('layers', Math.round(cx - S / 2), 68, S, { character: 'anakutty', expression: e, prop: 'none', spot: 'steam-curls' }).svg;
    body += text(cx, 68 + S + 24, e, { size: 14, font: MONO, fill: SOFT });
  });
  body += `<path d="M48 232H${W - 48}" stroke="${RULE}" stroke-width="2"/>` + text(48, 272, 'Props', { size: 26, anchor: 'start', weight: 600 });
  const props = PROPS.filter((p) => p !== 'none'), pc = (W - 96) / props.length, PS = 96;
  props.forEach((p, i) => {
    const cx = 48 + pc * i + pc / 2;
    body += avatar('layers', Math.round(cx - PS / 2), 290, PS, { character: 'karikku', expression: 'cozy-squint', prop: p, spot: 'ink-stars' }).svg;
    body += text(cx, 290 + PS + 24, p, { size: 13, font: MONO, fill: SOFT });
  });
  save('layers.svg', sheet(W, H, 'Five expressions and seven props', body));
}
