import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  CAST, EXPRESSIONS, PROPS, SPOTS, TOKENS, MOTIONS, REACTIONS, RIGS,
  fnv1a, normalizeSeed, traitsFor, generateAvatar,
} from '../src/keralavatar.js';

test('11. motion: every character has a unique signature, gated by reduced motion', () => {
  const sigs = Object.values(CAST).map((c) => c.motion.join(' '));
  assert.equal(new Set(sigs).size, sigs.length, 'motion signatures are unique');
  for (const c of Object.values(CAST)) {
    assert.ok(MOTIONS[c.motion[0]], `${c.id}: known idle archetype`);
    assert.ok(REACTIONS[c.motion[3]], `${c.id}: known reaction`);
    for (const size of [200, 32]) {
      const { svg } = generateAvatar('m-' + c.id, { character: c.id, size, animate: true });
      assert.match(svg, /@media \(prefers-reduced-motion:no-preference\)\{[^]*animation:kvi-/, `${c.id}@${size}: idle motion only without reduced motion`);
      assert.ok(svg.includes('kv-react-') && svg.includes('kv-lean-'), `${c.id}@${size}: react + lean wrappers`);
      assert.ok(!/NaN|undefined/.test(svg), `${c.id}@${size}: clean numbers`);
    }
    // parts move on their own: at least two rigs, each animated, each class on fill + ink (+ cut-out) copies
    const { svg } = generateAvatar('m-' + c.id, { character: c.id, size: 200, animate: true });
    const rigs = new Set([...svg.matchAll(/class="(kvp-[\w-]+?)"/g)].map((m) => m[1]));
    assert.ok(rigs.size >= 2, `${c.id}: at least two moving parts (got ${[...rigs].join(',') || 'none'})`);
    for (const k of rigs) {
      assert.ok(svg.includes(`@keyframes ${k}{`) && svg.includes(`animation:${k} `), `${c.id}: ${k} has keyframes and runs`);
    }
    for (const [name, [type]] of Object.entries(c.rigs || {})) assert.ok(RIGS[type], `${c.id}: rig ${name} uses known type ${type}`);
    assert.ok(!generateAvatar('m-' + c.id, { character: c.id, size: 200 }).svg.includes('kvp-'), `${c.id}: static output has no rig classes`);
  }
  assert.ok(!generateAvatar('static').svg.includes('<style'), 'animation is opt-in: default output stays static');
  assert.ok(generateAvatar('eyes', { expression: 'wide-eyed', animate: true }).svg.includes('class="kv-blink-'), 'open eyes blink');
  assert.ok(!generateAvatar('eyes', { expression: 'cozy-squint', animate: true }).svg.includes('class="kv-blink-'), 'closed eyes do not');
});

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GOLDEN = path.join(HERE, 'golden.json');
const IDS = Object.keys(CAST);
const SIZES = [200, 48, 32, 20];

// ---- helpers -------------------------------------------------------------

// Crude XML well-formedness checker: tag stack over a regex tokenizer.
function checkXml(xml) {
  const errors = [];
  const stack = [];
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[^\s=<>\/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<[^>]*>?/g;
  let m;
  let pos = 0;
  while ((m = re.exec(xml))) {
    const tok = m[0];
    if (tok.startsWith('<!--') || tok.startsWith('<![CDATA[') || tok.startsWith('<?')) continue;
    if (m[2] === undefined) { errors.push(`malformed token at ${m.index}: ${tok.slice(0, 40)}`); continue; }
    const closing = m[1] === '/', name = m[2], selfClose = m[4] === '/';
    if (closing) {
      const top = stack.pop();
      if (top !== name) errors.push(`mismatched </${name}> (expected </${top}>) at ${m.index}`);
    } else if (!selfClose) {
      stack.push(name);
      if (name === 'style') {
        const end = xml.indexOf('</style>', re.lastIndex);
        if (end === -1) { errors.push('unterminated <style>'); break; }
        re.lastIndex = end;
      }
    }
    pos = re.lastIndex;
  }
  // text outside tags must not contain stray '<'
  if (stack.length) errors.push('unclosed tags: ' + stack.join(','));
  void pos;
  return errors;
}

function ids(svg) { return [...svg.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]); }

function spotMarksContent(svg) {
  const m = /<g\b[^>]*(?:class|id)="[^"]*spot-marks[^"]*"[^>]*?(\/?)>([\s\S]*?)(?:<\/g>|$)/.exec(svg);
  if (!m) return null; // absent
  if (m[1] === '/') return '';
  return m[2];
}

function commonSvgChecks(svg, size, label) {
  assert.ok(svg.startsWith('<svg'), `${label}: starts with <svg`);
  assert.ok(!svg.includes('<circle'), `${label}: no <circle`);
  assert.ok(!svg.includes('<rect'), `${label}: no <rect`);
  assert.ok(!svg.includes('NaN'), `${label}: no NaN`);
  assert.ok(!svg.includes('undefined'), `${label}: no undefined`);
  assert.ok(/viewBox="[^"]+"/.test(svg), `${label}: viewBox present`);
  assert.ok(new RegExp(`<svg\\b[^>]*\\swidth="${size}"`).test(svg), `${label}: width=${size}`);
  assert.ok(new RegExp(`<svg\\b[^>]*\\sheight="${size}"`).test(svg), `${label}: height=${size}`);
  const errs = checkXml(svg);
  assert.deepEqual(errs, [], `${label}: well-formed XML: ${errs.join('; ')}`);
}

// ---- 1. FNV + normalisation ---------------------------------------------

test('1. FNV-1a reference vectors and normalisation', () => {
  assert.equal(fnv1a(''), 0x811c9dc5);
  assert.equal(fnv1a('a'), 0xe40c292c);
  assert.equal(normalizeSeed('  Anu '), 'anu');
  assert.equal(generateAvatar('  Anu ').svg, generateAvatar('anu').svg);
});

// ---- 2. Determinism ------------------------------------------------------

test('2. determinism over 200 seeds', () => {
  for (let i = 0; i < 200; i++) {
    const seed = 'det-' + i + '-' + (i * 7919).toString(36);
    const a = generateAvatar(seed).svg;
    const b = generateAvatar(seed).svg;
    assert.equal(a, b, `seed ${seed}`);
    const o = { size: 48, boil: true, background: 'circle' };
    assert.equal(generateAvatar(seed, o).svg, generateAvatar(seed, { ...o }).svg);
  }
});

// ---- 3. Every cast x expression x size -----------------------------------

test('3. every character x expression x size is valid SVG', () => {
  assert.ok(IDS.length >= 34, 'cast has at least 34 members, got ' + IDS.length);
  for (const id of IDS) {
    for (const e of EXPRESSIONS) {
      for (const size of SIZES) {
        const { svg } = generateAvatar('test-' + id, { character: id, expression: e, size });
        commonSvgChecks(svg, size, `${id}/${e}/${size}`);
      }
    }
  }
});

// ---- 4. Badge scale ------------------------------------------------------

test('4. badge scale: no filters, ids, text, or spot marks', () => {
  for (const id of IDS) {
    for (const size of [48, 32, 20]) {
      for (const e of EXPRESSIONS) {
        const { svg } = generateAvatar('test-' + id, { character: id, expression: e, size, label: true });
        const l = `${id}/${e}/${size}`;
        assert.ok(!svg.includes('<filter'), `${l}: no <filter`);
        assert.ok(ids(svg).every((i) => i.startsWith('kvm-')), `${l}: only occlusion-mask ids`);
        assert.equal(new Set(ids(svg)).size, ids(svg).length, `${l}: mask ids unique`);
        assert.ok(!svg.includes('<text'), `${l}: no <text`);
        const spots = spotMarksContent(svg);
        assert.ok(spots === null || spots.trim() === '', `${l}: spot-marks empty or absent`);
      }
    }
  }
});

// ---- 5. Hero id uniqueness -----------------------------------------------

test('5. hero ids are unique, including across two avatars on one page', () => {
  for (const id of IDS) {
    for (const boil of [false, true]) {
      const a = generateAvatar('hero-a-' + id, { character: id, size: 200, boil, label: true }).svg;
      const b = generateAvatar('hero-b-' + id, { character: id, size: 200, boil, label: true }).svg;
      const ia = ids(a);
      assert.equal(new Set(ia).size, ia.length, `${id}: ids unique within one avatar`);
      const all = ids(a + b);
      assert.equal(new Set(all).size, all.length, `${id}: ids unique across two avatars (${all.join(',')})`);
    }
  }
  // Also generic seeds with default pins
  const all = ids(generateAvatar('alpha').svg + generateAvatar('beta').svg);
  assert.equal(new Set(all).size, all.length);
});

// ---- 6. Pins -------------------------------------------------------------

test('6. pins are honoured', () => {
  for (const id of IDS) {
    const t = traitsFor('pin-' + id, { character: id });
    assert.equal(t.character, id);
    assert.equal(t.collection, CAST[id].collection);
  }
  for (const e of EXPRESSIONS) assert.equal(traitsFor('pin-e', { expression: e }).expression, e);
  for (const p of PROPS) assert.equal(traitsFor('pin-p', { character: 'chaya', prop: p }).prop, p);
  for (const s of SPOTS) assert.equal(traitsFor('pin-s', { spot: s }).spot, s);
  for (let i = 0; i < 3; i++) assert.equal(traitsFor('pin-pal', { palette: i }).paletteIndex, i);
  const t = generateAvatar('pin-x', { character: 'kattan', expression: EXPRESSIONS[0] }).traits;
  assert.equal(t.character, 'kattan');
  assert.equal(t.expression, EXPRESSIONS[0]);
});

test('6b. pin independence: pinning prop does not change character/palette/expression', () => {
  for (let i = 0; i < 50; i++) {
    const seed = 'indep-' + i;
    const a = traitsFor(seed);
    const b = traitsFor(seed, { prop: PROPS[1] });
    assert.equal(b.character, a.character, seed);
    assert.deepEqual(b.palette, a.palette, seed);
    assert.equal(b.expression, a.expression, seed);
  }
});

// ---- 7. Palette tokens ---------------------------------------------------

test('7. every palette colour is a skill token', () => {
  const tokens = new Set(Object.values(TOKENS).map((h) => h.toLowerCase()));
  for (const id of IDS) {
    const t = traitsFor('pal-' + id, { character: id });
    for (const hex of t.palette) assert.ok(tokens.has(hex.toLowerCase()), `${id}: ${hex} not a token`);
  }
  for (let i = 0; i < 500; i++) {
    for (const hex of traitsFor('pal' + i).palette) assert.ok(tokens.has(hex.toLowerCase()), `${hex} not a token`);
  }
});

// ---- 8. Distribution -----------------------------------------------------

test('8. distribution over 20,000 seeds', () => {
  const seen = new Set();
  let rare = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const t = traitsFor('user' + i);
    seen.add(t.character);
    if (t.rare) rare++;
  }
  for (const id of IDS) {
    if (!CAST[id].rare) assert.ok(seen.has(id), `non-rare character never appeared: ${id}`);
  }
  const frac = rare / N;
  assert.ok(frac >= 0.035 && frac <= 0.065, `rare fraction ${frac} outside [0.035, 0.065]`);
});

// ---- 9. Prop compatibility -----------------------------------------------

test('9. no character gets a prop in its noProps', () => {
  for (let i = 0; i < 2000; i++) {
    const t = traitsFor('prop' + i);
    const no = CAST[t.character].noProps || [];
    assert.ok(!no.includes(t.prop), `${t.character} got excluded prop ${t.prop}`);
  }
  for (const id of IDS) {
    const no = CAST[id].noProps || [];
    for (let i = 0; i < 40; i++) {
      const t = traitsFor(`prop-${id}-${i}`, { character: id });
      assert.ok(!no.includes(t.prop), `${id} got excluded prop ${t.prop}`);
    }
  }
});

// ---- 10. Golden snapshot -------------------------------------------------

test('10. golden snapshot of 50 fixed seeds', () => {
  let all = '';
  for (let i = 0; i < 50; i++) all += generateAvatar('golden-' + i).svg;
  const hash = fnv1a(all);
  if (!existsSync(GOLDEN)) {
    writeFileSync(GOLDEN, JSON.stringify({ gen: 1, hash }) + '\n');
    console.log(`# golden.json did not exist: wrote bootstrap hash ${hash}`);
    return;
  }
  const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
  assert.equal(g.gen, 1);
  assert.equal(hash, g.hash, 'golden hash changed: output is no longer stable for gen 1');
});
