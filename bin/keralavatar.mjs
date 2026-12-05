#!/usr/bin/env node
// keralavatar CLI: any string → the same hand-inked Kerala storybook SVG.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { generateAvatar, CAST, COLLECTIONS, EXPRESSIONS, PROPS, SPOTS, VERSION } from '../src/keralavatar.js';

const HELP = `keralavatar ${VERSION}: any string, the same hand-inked Kerala storybook avatar

Usage
  npx keralavatar <seed> [options]          print the SVG to stdout
  npx keralavatar <seed> -o anu.svg         write it to a file
  npx keralavatar --sheet [dir]             write every character (hero + badge) into dir (default ./keralavatars)
  npx keralavatar --list                    list characters, expressions, props and spot marks

Options
  --size=<px>          size in pixels (default 200; 48 or less draws a badge)
  --animate            idle motion, moving parts, blinking (respects reduced motion)
  --label              hand-lettered name under the character
  --boil               hand-drawn line boil
  --no-grain           skip the paper-grain filter
  --character=<id>     pin a character (see --list)
  --collection=<id>    pin a collection
  --expression=<name>  pin an expression
  --prop=<name>        pin a prop
  --spot=<name>        pin a spot mark
  --palette=<n>        pin a palette index
  --json               print the traits as JSON instead of the SVG
  -o, --out=<file>     write to a file instead of stdout
  -v, --version        print the version
  -h, --help           show this help

Examples
  npx keralavatar "anu.krishnan" --size=96 > anu.svg
  npx keralavatar "anu.krishnan" --character=anakutty --animate -o anakutty.svg
`;

const flags = {}, positional = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-o') { flags.out = argv[++i]; continue; }
  if (a === '-h') { flags.help = true; continue; }
  if (a === '-v') { flags.version = true; continue; }
  if (a.startsWith('--')) {
    const eq = a.indexOf('=');
    if (eq === -1) flags[a.slice(2)] = true;
    else flags[a.slice(2, eq)] = a.slice(eq + 1);
  } else positional.push(a);
}

const fail = (msg) => { process.stderr.write(`keralavatar: ${msg}\n`); process.exit(1); };
const write = (file, text) => { mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); writeFileSync(file, text); };

function options(f) {
  const o = {};
  for (const k of ['character', 'collection', 'expression', 'prop', 'spot']) if (typeof f[k] === 'string') o[k] = f[k];
  if (o.character && !CAST[o.character]) fail(`unknown character "${o.character}" (try --list)`);
  if (o.collection && !COLLECTIONS[o.collection]) fail(`unknown collection "${o.collection}" (try --list)`);
  if (o.expression && !EXPRESSIONS.includes(o.expression)) fail(`unknown expression "${o.expression}" (try --list)`);
  if (o.prop && !PROPS.includes(o.prop)) fail(`unknown prop "${o.prop}" (try --list)`);
  if (o.spot && !SPOTS.includes(o.spot)) fail(`unknown spot "${o.spot}" (try --list)`);
  if (f.palette !== undefined) o.palette = Number(f.palette);
  if (f.size !== undefined) {
    o.size = Number(f.size);
    if (!(o.size > 0)) fail(`--size must be a positive number`);
  }
  for (const k of ['animate', 'label', 'boil']) if (f[k]) o[k] = true;
  if (f['no-grain']) o.grain = false;
  return o;
}

if (flags.version) { process.stdout.write(VERSION + '\n'); process.exit(0); }

if (flags.list) {
  const lines = [];
  for (const [col, ids] of Object.entries(COLLECTIONS)) {
    lines.push(`\n${col}`);
    for (const id of ids) lines.push(`  ${id.padEnd(18)} ${CAST[id].name} · ${CAST[id].ml} · ${CAST[id].note}`);
  }
  lines.push(`\nexpressions  ${EXPRESSIONS.join(', ')}`, `props        ${PROPS.join(', ')}`, `spot marks   ${SPOTS.join(', ')}\n`);
  process.stdout.write(lines.join('\n') + '\n');
  process.exit(0);
}

if (flags.sheet) {
  const dir = flags.sheet === true ? (positional[0] || 'keralavatars') : flags.sheet;
  const o = options(flags);
  let n = 0;
  for (const id of Object.keys(CAST)) {
    write(path.join(dir, `${id}.svg`), generateAvatar(id, { ...o, character: id, size: o.size || 200 }).svg); n++;
    write(path.join(dir, `${id}-48.svg`), generateAvatar(id, { ...o, character: id, size: 48 }).svg); n++;
  }
  process.stdout.write(`Wrote ${n} SVGs (${Object.keys(CAST).length} characters, hero + 48px badge) to ${path.resolve(dir)}\n`);
  process.exit(0);
}

if (flags.help || positional.length === 0) {
  process.stdout.write(HELP);
  process.exit(flags.help ? 0 : 1);
}

const { svg, traits } = generateAvatar(positional.join(' '), options(flags));
const text = flags.json ? JSON.stringify(traits, null, 2) + '\n' : svg + '\n';
if (typeof flags.out === 'string') {
  write(flags.out, text);
  process.stderr.write(`${traits.name} (${traits.character}) → ${path.resolve(flags.out)}\n`);
} else process.stdout.write(text);
