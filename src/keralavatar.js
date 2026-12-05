/*!
 * keralavatar — deterministic Kerala storybook SVG avatars.
 * Zero dependencies, isomorphic (browser, Node, edge). MIT.
 * Our flavour of blobatar: any string → the same hand-inked naadan character.
 */

export const VERSION = '1.0.0';
export const GEN = 1;

export const TOKENS = {
  paper: '#FDFDFB', ink: '#1C1C1C', laterite: '#D96236', ochre: '#E2B252',
  sage: '#739166', monsoon: '#768B9E', chethi: '#E38C7A', rule: '#E5E1D8',
};
const WARM_STOCK = '#F7F4EC';

export const EXPRESSIONS = ['cozy-squint', 'wide-eyed', 'blinking', 'sleepy-chill', 'cheerful-grin'];
export const PROPS = ['none', 'thorthu-headband', 'nettipattam-band', 'chethi-flower', 'mullappoo-string', 'wire-glasses', 'olakkuda-tilt', 'kasavu-ribbon'];
export const SPOTS = ['appooppanthadi', 'manjadikkuru', 'kanikkonna-sprig', 'monsoon-dashes', 'steam-curls', 'ink-stars'];
export const BACKGROUNDS = ['none', 'circle', 'squircle', 'square'];
const RARE_SPOT = 'kanikkonna-sprig';

/* ───────────── hashing ───────────── */

const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
function utf8(str) {
  if (enc) return enc.encode(str);
  const s = unescape(encodeURIComponent(str)); const b = [];
  for (let i = 0; i < s.length; i++) b.push(s.charCodeAt(i));
  return b;
}

/** FNV-1a 32-bit over UTF-8 bytes. */
export function fnv1a(input) {
  const bytes = utf8(String(input));
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function normalizeSeed(seed) {
  let s = String(seed ?? '');
  if (s.normalize) s = s.normalize('NFC');
  return s.trim().toLowerCase();
}

/* ───────────── path helpers ───────────── */

const r = (n) => Math.round(n * 10) / 10;
const K = 0.5523;

/** Organic 4-anchor ellipse; j = per-quadrant radius multipliers [right, bottom, left, top]. */
function blob(cx, cy, rx, ry, j = [1, 0.97, 1.02, 0.99]) {
  const R = rx * j[0], B = ry * j[1], L = rx * j[2], T = ry * j[3];
  return `M${r(cx + R)} ${r(cy)}C${r(cx + R)} ${r(cy + K * B)} ${r(cx + K * R)} ${r(cy + B)} ${r(cx)} ${r(cy + B)}` +
    `C${r(cx - K * L)} ${r(cy + B)} ${r(cx - L)} ${r(cy + K * B)} ${r(cx - L)} ${r(cy)}` +
    `C${r(cx - L)} ${r(cy - K * T)} ${r(cx - K * L)} ${r(cy - T)} ${r(cx)} ${r(cy - T)}` +
    `C${r(cx + K * R)} ${r(cy - T)} ${r(cx + R)} ${r(cy - K * T)} ${r(cx + R)} ${r(cy)}Z`;
}

const JIT = [1, 0.86, 1.12, 0.94, 1.07, 0.9, 1.15, 0.97, 0.88, 1.05];

/** Scalloped outline (clouds, fritters). */
function bumpy(cx, cy, rx, ry, n, amp) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    if (i === 0) { d += `M${r(x)} ${r(y)}`; continue; }
    const m = a - Math.PI / n, k = 1 + (amp * JIT[i % JIT.length]) / Math.min(rx, ry);
    d += `Q${r(cx + Math.cos(m) * rx * k)} ${r(cy + Math.sin(m) * ry * k)} ${r(x)} ${r(y)}`;
  }
  return d + 'Z';
}

/** Shaggy grass outline (kummatti). */
function spiky(cx, cy, rx, ry, n, len) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, m = a + Math.PI / n;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const t = len * JIT[i % JIT.length];
    const tx = cx + Math.cos(m - 0.05) * (rx + t), ty = cy + Math.sin(m - 0.05) * (ry + t);
    d += `${i ? 'L' : 'M'}${r(x)} ${r(y)}Q${r(cx + Math.cos(m - 0.12) * (rx + t * 0.6))} ${r(cy + Math.sin(m - 0.12) * (ry + t * 0.6))} ${r(tx)} ${r(ty)}`;
  }
  return d + 'Z';
}

/* Part constructors. fill slots: 'c0' 'c1' 'c2' or a TOKENS name. */
const F = (d, fill, o = {}) => ({ d, fill, ink: true, ...o });           // gouache + ink outline
const FO = (d, fill, o = {}) => ({ d, fill, ink: false, ...o });         // gouache only
const I = (d, o = {}) => ({ d, fill: null, ink: true, ...o });           // ink only
const S = (d, color, sw, o = {}) => ({ d, stroke: color, sw, ink: false, ...o }); // coloured stroke in the gouache layer
const DOT = (d, o = {}) => ({ d, fill: null, ink: true, solid: TOKENS.ink, noStroke: true, ...o });

const GROUND = I('M64 178C86 175 116 176 138 179', { fine: true, ground: true });
/** Tag parts as one moving rig (an ear, a tail, a wisp of steam); untagged parts stay put. */
const rig = (name, ...ps) => ps.flat().map((p) => (p.rig ? p : { ...p, rig: name }));

/** Grow bounds b=[x0,y0,x1,y1] by every point (anchors + control points) of path d. */
function pathBounds(d, b) {
  const tk = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
  let i = 0, cmd = 'M', x = 0, y = 0, sx = 0, sy = 0;
  const num = () => +tk[i++];
  const add = (px, py) => { if (px < b[0]) b[0] = px; if (py < b[1]) b[1] = py; if (px > b[2]) b[2] = px; if (py > b[3]) b[3] = py; };
  const ARGS = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, Z: 0 };
  while (i < tk.length) {
    if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++];
    const U = cmd.toUpperCase(), rel = cmd !== U, n = ARGS[U];
    if (n === undefined) { i++; continue; }
    if (U === 'Z') { x = sx; y = sy; continue; }
    if (i + n > tk.length) break;
    const v = []; for (let k = 0; k < n; k++) v.push(num());
    if (U === 'H') x = rel ? x + v[0] : v[0];
    else if (U === 'V') y = rel ? y + v[0] : v[0];
    else {
      for (let k = 0; k < n - 2; k += 2) add(rel ? x + v[k] : v[k], rel ? y + v[k + 1] : v[k + 1]);
      x = rel ? x + v[n - 2] : v[n - 2]; y = rel ? y + v[n - 1] : v[n - 1];
    }
    add(x, y);
    if (U === 'M') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
  }
  return b;
}

/** Tight bounds of a character's drawing (ground scribbles excluded), padded for the stroke. */
function contentBounds(parts, sw) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of parts) if (!p.ground) pathBounds(p.d, b);
  const m = sw / 2 + 1;
  return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
}

/**
 * Keyline framing: every avatar gets the same optical weight and sits centred.
 * The square side follows the larger of (longest edge × edge pad) and (√area × area pad),
 * so wide boats and tall palms read as heavy as round fritters.
 */
const FRAME = { badge: [1.06, 1.24], hero: [1.3, 1.52] };
function frameBox([x0, y0, x1, y1], kind) {
  const w = x1 - x0, h = y1 - y0, [edge, area] = FRAME[kind];
  const V = Math.max(Math.max(w, h) * edge, Math.sqrt(w * h) * area);
  return [r((x0 + x1) / 2 - V / 2), r((y0 + y1) / 2 - V / 2), r(V)];
}

/* ───────────── cast ───────────── */

export const CAST = {};
function def(id, spec) {
  CAST[id] = {
    id, rare: false, eyesSolo: false, ground: true, noProps: [], ...spec,
  };
}

/* A · naadan-fauna */
def('anakutty', {
  collection: 'naadan-fauna', name: 'Anakutty', ml: 'ആനക്കുട്ടി', note: 'chubby baby elephant',
  palettes: [['monsoon', 'chethi', 'ochre'], ['sage', 'chethi', 'laterite'], ['ochre', 'laterite', 'sage'], ['chethi', 'monsoon', 'ochre']],
  face: { x: 100, y: 92, gap: 18, mx: 122, my: 121 }, top: { x: 100, y: 60, w: 58 }, side: { x: 140, y: 64 }, neck: { x: 100, y: 134 },
    draw: () => [
    F(blob(100, 148, 36, 24), 'c0'),
    F(blob(80, 166, 12, 8), 'c0'), F(blob(121, 166, 12, 8, [1, 1, 0.95, 1]), 'c0'),
    I('M74 169q2-3 4 0M80 170q2-3 4 0M116 170q2-3 4 0M122 169q2-3 4 0', { fine: true }),
    ...rig('ear-l', F(blob(54, 94, 26, 31, [0.95, 1.05, 1, 1]), 'c0'), FO(blob(56, 97, 15, 19), 'c1', { op: 0.6 })),
    ...rig('ear-r', F(blob(147, 92, 27, 32, [1, 1, 0.95, 1.05]), 'c0'), FO(blob(145, 95, 16, 20), 'c1', { op: 0.6 })),
    F(blob(100, 96, 42, 38, [1, 1.02, 0.98, 1]), 'c0'),
    ...rig('trunk', F('M90 116C88 134 89 150 101 156C112 160 121 152 118 144C116 139 109 140 109 145C104 142 103 132 105 117Z', 'c0'),
      I('M92 128q5 2 10 0M93 138q5 2 10 0', { fine: true })),
    ...rig('tuft', I('M97 59c1-6 5-9 9-7', { w: 0.9 })),
  ],
  rigs: { 'ear-l': ['flap', 9, 76, 92], 'ear-r': ['flap', -9, 125, 90, 1, 0.06], trunk: ['wag', 7, 97, 118, 1, 0.2], tuft: ['wag', 14, 98, 60, 0.5, 0.3] },
});

def('vezhambal', {
  collection: 'naadan-fauna', name: 'Vezhambal', ml: 'വേഴാമ്പൽ', note: 'Malabar great hornbill',
  palettes: [['monsoon', 'ochre', 'laterite'], ['sage', 'ochre', 'laterite'], ['monsoon', 'laterite', 'ochre']],
  eyesSolo: true, face: { x: 134, y: 80, s: 0.9, mouth: false }, top: { x: 124, y: 62, w: 36 }, side: { x: 114, y: 66 }, neck: { x: 118, y: 104 },
  ground: false,   draw: () => [
    I('M30 170C70 165 130 167 176 171'), I('M150 169c6-6 12-8 18-8', { fine: true }),
    ...rig('tail', F('M60 126C42 136 30 152 32 168C46 162 58 150 70 136Z', 'paper'), I('M38 155C46 151 54 145 60 139')),
    I('M90 148L88 166M104 150L104 166M82 167h12M98 167h12'),
    F(blob(88, 120, 40, 32, [1, 1, 1, 1.05]), 'c0'),
    FO(blob(98, 134, 22, 13), 'paper', { op: 0.8 }),
    ...rig('wing', F('M62 108C80 98 106 104 114 122C102 136 78 136 64 124Z', 'c0'),
      FO('M68 126C82 132 100 132 110 126L108 130C96 138 80 138 68 130Z', 'paper'),
      I('M76 110q10 6 18 18M86 106q10 6 16 16', { fine: true })),
    F(blob(128, 82, 23, 21), 'c0'), FO(blob(124, 95, 11, 5), 'paper', { op: 0.8 }),
    F('M132 66C146 54 172 58 184 76C170 74 152 72 140 76Z', 'c2'),
    F('M146 80C162 76 182 86 190 106C174 100 158 96 144 92Z', 'c1'),
    I('M150 87C164 88 176 94 186 102', { fine: true }),
  ],
  rigs: { tail: ['wag', 6, 66, 130, 1, 0.25], wing: ['flap', -8, 110, 114, 0.5, 0.1] },
});

def('malayannan', {
  collection: 'naadan-fauna', name: 'Malayannan', ml: 'മലയണ്ണാൻ', note: 'Malabar giant squirrel',
  palettes: [['laterite', 'ochre', 'monsoon'], ['laterite', 'paper', 'ochre'], ['chethi', 'ochre', 'laterite']],
  face: { x: 86, y: 80, gap: 11, mx: 68, my: 96, s: 0.9 }, top: { x: 84, y: 62, w: 40 }, side: { x: 100, y: 62 }, neck: { x: 86, y: 106 },
    draw: () => [
    ...rig('tail', F('M118 158C164 160 186 124 176 90C168 62 138 50 124 68C114 82 128 100 144 94C152 118 142 140 116 146Z', 'c0'),
      I('M160 76q6 6 8 14M168 108q-2 10-8 18M150 140q-8 6-16 8', { fine: true })),
    F(blob(80, 166, 11, 7), 'c0'), F(blob(106, 166, 11, 7), 'c0'),
    F(blob(92, 130, 30, 36), 'c0'), F(blob(86, 138, 17, 24), 'c1'),
    ...rig('paw', F(blob(76, 116, 7, 6), 'c0')),
    ...rig('ear-l', F('M64 70C60 60 60 50 64 46C70 52 74 58 76 64Z', 'c0')), ...rig('ear-r', F('M94 62C96 52 100 46 106 44C108 52 106 60 102 66Z', 'c0')),
    F(blob(82, 84, 27, 23, [1, 1, 1.05, 1]), 'c0'),
    F(blob(64, 92, 11, 9), 'c1'), DOT(blob(55, 90, 2.6, 2)),
  ],
  rigs: { tail: ['wag', 5, 124, 150, 1.5, 0.15], paw: ['bob', 1.6, 76, 116, 0.5], 'ear-l': ['flick', -12, 70, 66], 'ear-r': ['flick', 12, 100, 64, 1, 0.05] },
});

def('karimeen', {
  collection: 'naadan-fauna', name: 'Karimeen', ml: 'കരിമീൻ', note: 'pearl spot fish',
  palettes: [['sage', 'monsoon', 'ochre'], ['monsoon', 'sage', 'chethi'], ['sage', 'ochre', 'laterite']],
  eyesSolo: true, face: { x: 50, y: 92, mx: 42, my: 106, s: 0.85 }, top: { x: 56, y: 76, w: 28 }, side: { x: 62, y: 74 }, neck: { x: 60, y: 124 },
  ground: false,   draw: () => [
    ...rig('tail', F('M146 100C158 84 170 76 182 72C178 90 178 110 182 128C170 122 158 114 146 100Z', 'c0')),
    ...rig('fin-d', F('M70 72C84 50 116 48 134 72Z', 'c0')), ...rig('fin-v', F('M80 128C90 142 110 144 118 130Z', 'c0')),
    F('M36 100C56 62 108 52 140 84C146 90 150 95 152 100C148 106 144 110 138 116C108 148 56 138 36 100Z', 'c0'),
    FO('M44 106C64 128 108 134 134 116C110 124 70 124 44 106Z', 'c1', { op: 0.7 }),
    I('M74 72C68 90 68 112 74 128M94 64C88 86 88 116 94 134M114 66C108 88 108 114 114 130M131 79C127 92 127 106 131 120', { w: 0.8 }),
    ...[[84, 92], [102, 84], [100, 106], [120, 96], [122, 112], [84, 112]].map(([x, y]) => FO(blob(x, y, 2.3, 2.3), 'paper', { fine: true })),
    I('M58 84C52 94 52 106 58 114'),
    ...rig('ripple', I('M44 160C60 154 76 166 92 160M110 166C124 160 140 170 156 164', { fine: true })),
  ],
  rigs: { tail: ['wag', 10, 148, 100, 0.5], 'fin-d': ['wag', 4, 100, 72, 1, 0.25], 'fin-v': ['wag', -6, 99, 130, 1, 0.3], ripple: ['drift', 4, 100, 162, 1.5] },
});

def('thavala', {
  collection: 'naadan-fauna', name: 'Thavala', ml: 'തവള', note: 'frog under a chembu leaf',
  palettes: [['ochre', 'paper', 'laterite'], ['monsoon', 'paper', 'ochre'], ['laterite', 'ochre', 'sage'], ['chethi', 'paper', 'sage']],
  face: { x: 98, y: 112, gap: 18, my: 132 }, top: { x: 98, y: 100, w: 60 }, side: { x: 128, y: 100 }, neck: { x: 98, y: 128 },
  noProps: ['olakkuda-tilt', 'thorthu-headband', 'nettipattam-band'],
    draw: () => [
    ...rig('leaf', I('M104 78C108 100 114 120 118 142'),
      F('M28 80C36 42 88 22 130 32C162 40 180 62 178 86C152 74 128 80 104 78C80 76 54 70 28 80Z', 'sage'),
      I('M104 78C100 60 98 46 96 32M104 78C86 62 64 54 44 60M104 78C124 62 146 56 164 62', { fine: true })),
    F(blob(58, 164, 16, 8), 'c0'), ...rig('toe', F(blob(140, 164, 16, 8, [1, 1, 1, 0.9]), 'c0')),
    F(blob(98, 140, 42, 28, [1.02, 1, 1, 1]), 'c0'), F(blob(98, 151, 24, 13), 'c1'),
    F(blob(80, 112, 13, 12), 'c0'), F(blob(116, 112, 13, 12, [1, 1, 1, 1.05]), 'c0'),
    ...rig('hand', F(blob(118, 140, 8, 6), 'c0')),
  ],
  rigs: { leaf: ['wag', 3, 118, 142, 1.5, 0.3], toe: ['flick', -10, 128, 168, 1, 0.4], hand: ['bob', 2, 118, 140, 0.5, 0.15] },
});

def('thathamma', {
  collection: 'naadan-fauna', name: 'Thathamma', ml: 'തത്തമ്മ', note: 'Malabar parrot',
  palettes: [['sage', 'monsoon', 'chethi'], ['sage', 'ochre', 'chethi'], ['sage', 'laterite', 'ochre']],
  eyesSolo: true, face: { x: 118, y: 70, s: 0.9, mouth: false }, top: { x: 110, y: 54, w: 34 }, side: { x: 100, y: 60 }, neck: { x: 110, y: 98 },
  ground: false,   draw: () => [
    I('M36 158C80 152 130 154 172 160'),
    ...rig('tail', F('M80 138C72 158 66 176 64 194C76 184 86 166 94 146Z', 'c1')),
    F(blob(94, 114, 32, 38), 'c0'),
    ...rig('wing', F('M72 98C88 90 108 104 108 128C94 140 74 130 72 98Z', 'c1')),
    I('M92 150l-2 9M104 150l2 9'),
    F(blob(112, 74, 24, 22), 'c0'),
    ...rig('beak', F('M130 68C144 64 152 78 144 92C140 88 136 86 130 86Z', 'laterite')),
    S('M93 91C102 101 118 101 131 91', 'c2', 3.5), I('M92 93C102 104 118 104 132 93', { w: 0.7 }),
  ],
  rigs: { tail: ['wag', 7, 88, 142, 1, 0.2], wing: ['flap', -9, 90, 98, 1, 0.1], beak: ['flick', 7, 132, 74, 1.5, 0.5] },
});

def('minnaminni', {
  collection: 'naadan-fauna', name: 'Minnaminni', ml: 'മിന്നാമിന്നി', note: 'glowing firefly (rare)', rare: true,
  palettes: [['monsoon', 'ochre', 'sage'], ['sage', 'ochre', 'monsoon']],
  face: { x: 100, y: 78, gap: 6, s: 0.55, my: 85 }, top: { x: 100, y: 64, w: 22 }, side: { x: 110, y: 68 }, neck: { x: 100, y: 92 },
  ground: false,
  draw: () => [
    ...rig('glow', FO(blob(100, 118, 54, 48), 'ochre', { op: 0.4 }), FO(blob(100, 130, 30, 26), 'ochre', { op: 0.6 })),
    ...rig('antenna', I('M95 68C92 56 86 50 79 50M105 68C108 54 116 48 123 50')),
    ...rig('wing-l', F('M97 92C76 68 54 72 56 90C60 104 82 106 97 98Z', 'paper', { op: 0.85 })),
    ...rig('wing-r', F('M103 92C124 66 146 72 146 90C142 104 120 106 103 98Z', 'paper', { op: 0.85 })),
    F(blob(100, 110, 16, 24), 'c0'), ...rig('glow', F(blob(100, 136, 13, 12), 'ochre')),
    F(blob(100, 78, 15, 14), 'c0'),
    ...rig('rays', I('M74 142l-6 4M126 142l6 4M100 158v8M70 120l-8 0M130 120l8 0', { fine: true })),
  ],
  rigs: { 'wing-l': ['wag', 16, 97, 95, 0.25], 'wing-r': ['wag', -16, 103, 95, 0.25], glow: ['pulse', 0.08, 100, 132, 1.2],
    antenna: ['wag', 6, 100, 68, 0.6, 0.2], rays: ['twinkle', 0.75, 100, 130, 0.6] },
});

def('naadan-poocha', {
  collection: 'naadan-fauna', name: 'Naadan Poocha', ml: 'നാടൻ പൂച്ച', note: 'sleepy verandah cat',
  palettes: [['ochre', 'laterite', 'chethi'], ['monsoon', 'laterite', 'ochre'], ['paper', 'laterite', 'ochre'], ['chethi', 'laterite', 'sage']],
  face: { x: 68, y: 118, gap: 11, my: 130, s: 0.9 }, top: { x: 68, y: 98, w: 40 }, side: { x: 82, y: 96 }, neck: { x: 72, y: 142 },
  ground: false,   draw: () => [
    FO('M18 164C70 158 140 158 184 164L182 182C130 178 70 178 20 182Z', 'c1', { op: 0.75 }),
    I('M18 164C70 158 140 158 184 164', { fine: true }),
    F(blob(106, 138, 54, 28, [1, 1, 1, 1.1]), 'c0'),
    ...rig('tail', F('M152 150C142 166 104 172 78 162C88 156 112 156 138 146Z', 'c0')),
    I('M114 112C118 118 118 124 114 130M130 112C134 118 134 124 130 130M146 117C150 123 150 129 146 135', { w: 0.8 }),
    ...rig('ear-l', F('M46 108C44 96 48 86 54 82C58 90 62 96 64 100Z', 'c0')), ...rig('ear-r', F('M74 98C78 90 84 84 90 84C90 92 90 100 88 106Z', 'c0')),
    F(blob(68, 120, 27, 22), 'c0'), F(blob(90, 152, 10, 6), 'c0'),
    ...rig('whisker', I('M42 124l-12-2M42 128l-12 3M94 124l12-2M94 128l12 3', { fine: true })),
  ],
  rigs: { tail: ['wag', 4, 150, 150, 0.8, 0.1], 'ear-l': ['flick', -12, 56, 104, 1.3], 'ear-r': ['flick', 10, 82, 102, 1.3, 0.37],
    whisker: ['wag', 3, 68, 126, 0.6, 0.2] },
});

/* B · chayakkada */
const GLASS = 'M64 62C88 58 112 58 136 62L127 152C109 157 91 157 73 152Z';
def('chaya', {
  collection: 'chayakkada', name: 'Chaya', ml: 'ചായ', note: 'steaming glass of tea',
  palettes: [['ochre', 'monsoon', 'chethi'], ['ochre', 'sage', 'laterite'], ['chethi', 'monsoon', 'ochre']],
  face: { x: 100, y: 116, gap: 14 }, top: { x: 100, y: 64, w: 66 }, side: { x: 132, y: 72 }, neck: { x: 100, y: 150 },
  ground: false,   draw: ({ variant }) => {
    const meter = variant === 'meter-chaya';
    return [
      F('M42 156C66 170 134 170 158 156C150 148 50 148 42 156Z', 'c1'),
      I('M54 156C80 162 120 162 146 156', { fine: true }),
      F(GLASS, 'paper', { op: 0.6 }),
      FO('M69 84C89 89 111 89 131 84L127 152C109 157 91 157 73 152Z', 'c0'),
      ...rig('foam', F('M69 84C77 78 89 82 97 78C105 82 117 77 131 84C111 91 89 91 69 84Z', 'paper')),
      I('M64 62C88 68 112 68 136 62'),
      I('M84 66L86 150M116 66L114 150', { fine: true, w: 0.6 }),
      ...(meter ? [
        ...rig('pour', S('M22 6C46 14 72 26 94 38', 'c0', 6)),
        ...rig('froth', F('M62 64C56 40 76 28 90 38C98 22 124 26 126 42C142 44 142 62 136 64Z', 'paper')),
      ] : rig('steam', I('M88 52C80 42 96 36 88 24M110 54C118 44 104 36 112 24'))),
    ];
  },
  rigs: { steam: ['rise', 5, 100, 54, 0.9], foam: ['wag', 2.5, 100, 84, 1, 0.3], pour: ['bob', 2, 60, 22, 0.3], froth: ['pulse', 0.05, 100, 60, 0.7] },
});

def('kattan', {
  collection: 'chayakkada', name: 'Kattan', ml: 'കട്ടൻ', note: 'black tea with mint',
  palettes: [['laterite', 'sage', 'ochre'], ['laterite', 'sage', 'chethi']],
  face: { x: 100, y: 80, gap: 13, s: 0.95 }, top: { x: 100, y: 58, w: 66 }, side: { x: 132, y: 66 }, neck: { x: 100, y: 150 },
    draw: () => [
    F('M64 58C88 54 112 54 136 58L127 156C109 161 91 161 73 156Z', 'paper', { op: 0.6 }),
    FO('M68 100C89 104 111 104 132 100L127 156C109 161 91 161 73 156Z', 'c0'),
    FO('M68 100C89 104 111 104 132 100L127 156C109 161 91 161 73 156Z', 'ink', { op: 0.4 }),
    I('M68 100C89 104 111 104 132 100'), I('M64 58C88 64 112 64 136 58'),
    ...rig('mint', F('M114 100C120 86 136 84 144 92C136 100 124 104 114 100Z', 'c1'), I('M116 99C124 95 132 92 140 92', { fine: true })),
    ...rig('leaf', F(blob(152, 168, 8, 4.5), 'c1'), I('M146 168h12', { fine: true })),
    ...rig('steam', I('M92 46C84 36 100 30 92 18M110 48C118 38 104 30 114 18')),
    I('M56 168C80 165 120 165 140 168'),
  ],
  rigs: { steam: ['rise', 5, 100, 48, 0.8], mint: ['wag', 8, 114, 100, 1, 0.2], leaf: ['flick', 14, 146, 168, 1.5, 0.5] },
});

def('pazhampori', {
  collection: 'chayakkada', name: 'Pazhampori', ml: 'പഴംപൊരി', note: 'golden banana fritter',
  palettes: [['ochre', 'laterite', 'chethi'], ['ochre', 'chethi', 'laterite']],
  face: { x: 104, y: 108, gap: 18, s: 1.05 }, top: { x: 104, y: 74, w: 70 }, side: { x: 150, y: 80 }, neck: { x: 104, y: 146 },
  ground: false,
  draw: () => [
    F('M18 158C58 144 142 144 186 154C152 172 58 176 18 158Z', 'sage'),
    I('M24 158C70 154 140 154 180 155', { fine: true }),
    F('M32 118C32 88 74 70 118 72C156 74 178 96 172 118C166 140 128 150 92 148C56 146 32 140 32 118Z', 'c0'),
    ...rig('glaze', FO('M44 132C76 146 132 146 164 126C152 142 122 152 90 150C64 148 48 142 44 132Z', 'c1', { op: 0.55 })),
    ...rig('blister', I('M56 100q3-3 6 0M146 98q3-3 6 0M70 134q3-3 6 0M136 132q3-3 6 0M118 84q3-3 6 0M76 86q3-3 6 0', { fine: true })),
    ...rig('steam', I('M88 64C82 56 94 52 88 44M116 64C122 56 110 52 116 44', { fine: true })),
  ],
  rigs: { blister: ['twinkle', 0.75, 100, 110, 0.7], glaze: ['drift', 2.5, 100, 140, 1.5, 0.3], steam: ['rise', 5, 100, 64, 1.2] },
});

def('parippuvada', {
  collection: 'chayakkada', name: 'Parippuvada', ml: 'പരിപ്പുവട', note: 'lentil fritter with curry leaf',
  palettes: [['laterite', 'ochre', 'sage'], ['ochre', 'laterite', 'sage'], ['chethi', 'ochre', 'laterite']],
  face: { x: 100, y: 124, gap: 18 }, top: { x: 100, y: 92, w: 70 }, side: { x: 146, y: 98 }, neck: { x: 100, y: 162 },
    draw: () => [
    ...rig('leaf', F('M98 90C90 70 96 52 112 42C118 58 114 76 98 90Z', 'sage'), I('M99 86C102 72 106 58 110 48', { fine: true })),
    F(bumpy(100, 126, 62, 40, 14, 4), 'c0'),
    ...[[62, 118], [80, 104], [126, 104], [144, 130], [120, 152], [76, 148], [100, 98]].map(([x, y]) => FO(blob(x, y, 3, 3), 'c1', { fine: true })),
    ...rig('crumb', I('M70 130l4-2M136 112l4 2M96 150l4-2M56 126l3 3M140 146l3-3', { fine: true })),
    GROUND,
  ],
  rigs: { leaf: ['wag', 9, 98, 90, 1, 0.2], crumb: ['twinkle', 0.7, 100, 130, 0.8] },
});

def('karikku', {
  collection: 'chayakkada', name: 'Karikku', ml: 'കരിക്ക്', note: 'tender coconut with straw',
  palettes: [['sage', 'laterite', 'ochre'], ['sage', 'chethi', 'ochre'], ['ochre', 'laterite', 'sage']],
  face: { x: 100, y: 112, gap: 20, s: 1.05 }, top: { x: 100, y: 70, w: 84 }, side: { x: 144, y: 76 }, neck: { x: 100, y: 164 },
    draw: () => [
    ...rig('straw', F('M106 62L117 22L134 12L137 17L121 26L112 63Z', 'c1'), I('M110 50l6-2M113 38l6-2', { fine: true })),
    F('M44 114C44 72 74 50 100 50C130 50 158 72 158 114C158 148 132 170 100 170C68 170 44 148 44 114Z', 'c0'),
    F('M66 60C82 50 120 50 136 60C120 70 82 70 66 60Z', 'paper'),
    ...rig('sheen', I('M66 60C62 70 60 80 60 90M136 60C142 70 144 80 144 90', { fine: true })),
    GROUND,
  ],
  rigs: { straw: ['wag', 6, 109, 62, 1, 0.25], sheen: ['twinkle', 0.6, 100, 76, 1.4] },
});

def('puttu-kutty', {
  collection: 'chayakkada', name: 'Puttu Kutty', ml: 'പുട്ടുകുറ്റി', note: 'steaming puttu cylinder',
  palettes: [['monsoon', 'ochre', 'chethi'], ['ochre', 'monsoon', 'laterite'], ['sage', 'ochre', 'chethi']],
  face: { x: 98, y: 112, gap: 16 }, top: { x: 98, y: 70, w: 64 }, side: { x: 126, y: 70 }, neck: { x: 98, y: 150 },
  noProps: ['olakkuda-tilt'],   draw: () => [
    ...rig('steam', F('M112 40C104 28 116 16 128 22C134 10 154 12 156 26C170 24 176 40 164 46C150 50 124 50 112 40Z', 'paper'),
      F(blob(98, 30, 9, 7), 'paper')),
    ...rig('lid', F(blob(96, 46, 6, 5), 'c0'), F('M72 62C74 48 118 48 122 62Z', 'c0')),
    F('M66 64C66 58 128 58 130 64L134 158C134 166 64 166 62 158Z', 'c0'),
    I('M65 84C86 90 110 90 131 84M63 140C86 146 112 146 133 140'),
    ...rig('shine', FO('M74 92L78 134L84 134L80 92Z', 'paper', { op: 0.5 })),
    GROUND,
  ],
  rigs: { steam: ['rise', 4, 130, 40, 1.2], lid: ['rattle', 2.4, 97, 62, 1.5, 0.2], shine: ['drift', 2, 79, 112, 2] },
});

def('kindi', {
  collection: 'chayakkada', name: 'Kindi', ml: 'കിണ്ടി', note: 'brass spouted vessel',
  palettes: [['ochre', 'laterite', 'chethi'], ['laterite', 'ochre', 'chethi'], ['monsoon', 'ochre', 'chethi']],
  face: { x: 96, y: 118, gap: 16 }, top: { x: 98, y: 54, w: 50 }, side: { x: 120, y: 60 }, neck: { x: 98, y: 90 },
    draw: () => [
    F('M136 112C150 104 164 90 172 76C177 77 180 80 178 85C170 100 158 118 140 130Z', 'c0'),
    F('M74 160C88 168 108 168 122 160L118 150L78 150Z', 'c0'),
    F(blob(98, 122, 46, 38, [1.02, 1, 1, 1]), 'c0'),
    F('M84 88C86 74 84 64 80 58L118 58C114 64 112 74 114 88Z', 'c0'),
    ...rig('lid', F('M74 57C84 50 114 50 124 57C114 64 84 64 74 57Z', 'c0')),
    ...rig('shine', FO('M64 110C68 98 76 92 84 90C78 98 72 108 70 120Z', 'paper', { op: 0.6 })),
    I('M56 130C80 142 116 142 142 130', { fine: true }),
    ...rig('drop', F(blob(178, 92, 2.6, 3.6), 'monsoon', { w: 0.7 })),
    GROUND,
  ],
  rigs: { lid: ['rattle', 1.4, 99, 57, 1.2, 0.3], shine: ['drift', 3, 74, 105, 1.5], drop: ['drip', 12, 178, 90, 0.8] },
});

def('meen-chatti', {
  collection: 'chayakkada', name: 'Meen Chatti', ml: 'മീൻചട്ടി', note: 'clay fish-curry pot',
  palettes: [['laterite', 'ochre', 'sage'], ['laterite', 'chethi', 'ochre'], ['chethi', 'laterite', 'ochre']],
  face: { x: 100, y: 130, gap: 20, s: 1.05 }, top: { x: 98, y: 70, w: 70 }, side: { x: 146, y: 80 }, neck: { x: 100, y: 160 },
    draw: () => [
    F('M36 104C36 90 164 90 164 104C168 140 140 164 100 164C60 164 32 140 36 104Z', 'c0'),
    F('M32 100C60 90 140 90 168 100C140 110 60 110 32 100Z', 'c0'),
    FO('M40 99C52 92 72 90 84 92C72 97 56 99 40 99Z', 'c1'),
    ...rig('lid', F('M48 86C60 62 132 54 150 76C120 82 80 86 48 86Z', 'c0'), F(blob(98, 64, 7, 5), 'c0')),
    ...rig('steam', I('M140 58C132 48 148 42 140 30M156 64C150 56 162 50 156 40')),
    ...rig('bubble', I('M60 140l2 2M140 136l2-2M80 152l2 1M122 154l2-1', { fine: true })),
    GROUND,
  ],
  rigs: { lid: ['rattle', 2.6, 98, 86, 2], steam: ['rise', 5, 148, 60, 2.2, 0.3], bubble: ['twinkle', 0.7, 100, 146, 1.5] },
});

/* C · naadan-transit */
def('kettuvallam', {
  collection: 'naadan-transit', name: 'Kettuvallam', ml: 'കെട്ടുവള്ളം', note: 'thatched houseboat',
  palettes: [['laterite', 'ochre', 'monsoon'], ['ochre', 'sage', 'laterite'], ['monsoon', 'ochre', 'chethi']],
  face: { x: 100, y: 133, gap: 20, s: 0.85, my: 141 }, top: { x: 102, y: 62, w: 50 }, side: { x: 140, y: 72 }, neck: { x: 40, y: 128 },
  ground: false,   draw: () => [
    ...rig('ripple', I('M16 166C34 160 52 170 70 164M84 168C104 162 124 172 144 166M150 160C164 156 176 162 188 158')),
    ...rig('smoke', I('M128 58C122 50 134 46 128 38', { fine: true })),
    F('M40 122C40 76 70 62 102 62C136 62 162 78 164 120Z', 'c1'),
    I('M56 121C56 90 74 76 100 74M84 121C82 96 90 82 104 74M128 121C130 98 128 84 120 76M150 120C150 100 142 86 130 78', { fine: true }),
    ...rig('lamp', F('M94 98C94 92 110 92 110 98L110 110L94 110Z', 'c2')),
    F('M10 110C24 166 176 168 192 106C172 124 28 126 10 110Z', 'c0'),
    ...rig('wake', I('M22 134C40 148 64 154 76 155M124 155C138 154 162 148 180 132', { fine: true })),
  ],
  rigs: { ripple: ['drift', 5, 100, 164, 1], wake: ['drift', -2, 100, 145, 1, 0.5], smoke: ['rise', 5, 128, 58, 0.8], lamp: ['twinkle', 0.35, 102, 104, 0.7] },
});

def('anavandi', {
  collection: 'naadan-transit', name: 'Anavandi', ml: 'ആനവണ്ടി', note: 'red-and-yellow KSRTC bus',
  palettes: [['laterite', 'ochre', 'monsoon']],
  face: { x: 100, y: 121, gap: 34, mouth: false, cheeks: false }, top: { x: 100, y: 38, w: 92 }, side: { x: 150, y: 40 }, neck: { x: 100, y: 156 },
    draw: () => [
    F('M44 44C44 34 156 34 156 44L160 150C160 158 40 158 40 150Z', 'c0'),
    F('M66 40L134 40L134 52L66 52Z', 'paper'), ...rig('sign', I('M74 46q4-3 8 0t8 0t8 0t8 0t8 0', { fine: true, w: 0.6 })),
    F('M54 58L146 58L143 100L57 100Z', 'c2', { op: 0.85 }), I('M100 58L100 100'),
    ...rig('wiper-l', I('M70 96l14-12')), ...rig('wiper-r', I('M116 96l14-12')),
    F('M41 112L159 112L159.6 130L40.6 130Z', 'c1'),
    ...rig('lamp', F(blob(66, 121, 11, 11), 'paper'), F(blob(134, 121, 11, 11), 'paper')),
    I('M84 142L116 142'), I('M86 148L114 148', { fine: true }),
    F(blob(64, 160, 12, 8), 'ink'), F(blob(136, 160, 12, 8), 'ink'),
    F('M38 150C60 156 140 156 162 150L162 156C140 162 60 162 38 156Z', 'c2'),
  ],
  rigs: { 'wiper-l': ['wag', 22, 70, 96, 4], 'wiper-r': ['wag', 22, 116, 96, 4], sign: ['drift', 2, 100, 46, 5], lamp: ['twinkle', 0.3, 100, 121, 3] },
});

def('auto', {
  collection: 'naadan-transit', name: 'Auto', ml: 'ഓട്ടോ', note: 'autorickshaw with garland',
  palettes: [['ochre', 'ink', 'chethi'], ['sage', 'ochre', 'chethi'], ['ochre', 'sage', 'laterite']],
  face: { x: 100, y: 92, gap: 17, s: 0.95, my: 103 }, top: { x: 100, y: 40, w: 96 }, side: { x: 152, y: 50 }, neck: { x: 100, y: 152 },
    draw: () => [
    ...rig('mirror-l', I('M38 86l-12-8'), F(blob(24, 76, 5, 4), 'paper')), ...rig('mirror-r', I('M162 86l12-8'), F(blob(176, 76, 5, 4), 'paper')),
    F('M46 46C70 32 130 32 154 46L168 122L150 124L139 62L61 62L50 124L32 122Z', 'c1', { op: 0.92 }),
    F('M61 62L139 62L148 114L52 114Z', 'monsoon', { op: 0.45 }),
    ...rig('garland', I('M64 66C84 74 116 74 136 66', { fine: true, w: 0.6 }),
      [[72, 69], [86, 72], [100, 73], [114, 72], [128, 69]].map(([x, y]) => FO(blob(x, y, 2.8, 2.8), 'c2', { fine: true }))),
    F('M50 114L150 114L142 156C120 163 80 163 58 156Z', 'c0'),
    ...rig('lamp', F(blob(100, 130, 9, 8.5), 'paper')),
    I('M64 146C86 150 114 150 136 146', { fine: true }),
    F(blob(100, 168, 14, 8), 'ink'),
    F('M82 162C86 150 114 150 118 162Z', 'c0'),
  ],
  rigs: { garland: ['wag', 4, 100, 62, 6], 'mirror-l': ['wag', 5, 38, 86, 2], 'mirror-r': ['wag', -5, 162, 86, 2, 0.5], lamp: ['pulse', 0.1, 100, 130, 5] },
});

def('chundan-vallam', {
  collection: 'naadan-transit', name: 'Chundan Vallam', ml: 'ചുണ്ടൻ വള്ളം', note: 'snake boat on ink ripples',
  palettes: [['monsoon', 'laterite', 'ochre'], ['laterite', 'ochre', 'sage'], ['sage', 'laterite', 'ochre']],
  face: { x: 128, y: 133, gap: 11, s: 0.8, my: 142 }, top: { x: 178, y: 46, w: 18 }, side: { x: 176, y: 60 }, neck: { x: 60, y: 140 },
  ground: false,   draw: () => [
    ...rig('ripple', I('M12 168C30 160 48 172 66 164M78 170C98 162 118 174 138 166M146 172C160 166 174 174 188 168')),
    ...rig('oar', I('M50 140l-10 22M70 143l-10 22M90 143l-10 22M110 140l-10 22', { fine: true })),
    ...rig('parasol', F('M72 112C76 98 100 96 106 112Z', 'c1'), I('M89 112L89 128')),
    F('M12 124C60 128 112 124 144 110C162 100 170 84 172 56C180 58 185 62 185 68C184 112 170 144 140 154C100 166 40 160 12 124Z', 'c0'),
    ...rig('bell', F(blob(178, 54, 6, 6), 'ochre')),
    I('M24 136C60 148 92 150 108 150M150 142C162 132 170 118 174 100', { fine: true }),
  ],
  rigs: { oar: ['row', 16, 80, 141, 0.5], ripple: ['drift', 5, 100, 168, 1], parasol: ['wag', 6, 89, 128, 1, 0.2], bell: ['bob', 1.5, 178, 54, 0.5, 0.3] },
});

def('odu-veedu', {
  collection: 'naadan-transit', name: 'Odu Veedu', ml: 'ഓടുവീട്', note: 'clay-tile gable house',
  palettes: [['laterite', 'paper', 'ochre'], ['laterite', 'ochre', 'sage'], ['chethi', 'paper', 'ochre']],
  face: { x: 100, y: 135, gap: 34, s: 0.8, mouth: false, cheeks: false }, top: { x: 100, y: 42, w: 30 }, side: { x: 112, y: 52 }, neck: { x: 100, y: 120 },
    draw: () => [
    ...rig('smoke', I('M140 52C134 44 146 40 140 30', { fine: true })),
    F('M134 76L134 56L146 56L146 88Z', 'c1'),
    F('M46 110L154 110L152 166L48 166Z', 'c1'),
    ...rig('door', F('M88 128C88 122 112 122 112 128L112 166L88 166Z', 'monsoon')),
    ...rig('window', F('M54 124L78 124L78 146L54 146Z', 'paper'), F('M122 124L146 124L146 146L122 146Z', 'paper')),
    F('M16 114C48 102 78 66 100 32C122 66 152 102 184 114C150 118 50 118 16 114Z', 'c0'),
    I('M40 104C80 108 120 108 160 104M58 90C86 94 114 94 142 90M74 76C90 79 110 79 126 76', { fine: true }),
    F('M84 72L100 46L116 72Z', 'c2'), I('M92 64L108 64M100 54L100 70', { fine: true }),
    I('M80 170L120 170'),
  ],
  rigs: { door: ['open', 0.45, 88, 147, 1.2], smoke: ['rise', 6, 140, 52, 0.6], window: ['twinkle', 0.3, 100, 135, 0.9, 0.4] },
});

def('thengu', {
  collection: 'naadan-transit', name: 'Thengu', ml: 'തെങ്ങ്', note: 'leaning coconut palm',
  palettes: [['ochre', 'sage', 'laterite'], ['monsoon', 'sage', 'ochre'], ['laterite', 'sage', 'ochre']],
  face: { x: 103, y: 124, gap: 8, s: 0.8, my: 134 }, top: { x: 128, y: 58, w: 20 }, side: { x: 118, y: 70 }, neck: { x: 102, y: 140 },
  noProps: ['olakkuda-tilt'],   draw: () => [
    FO('M48 178C70 162 130 162 152 178Z', 'sage', { op: 0.6 }),
    F('M84 178C88 140 100 100 122 66L132 70C112 104 102 142 102 178Z', 'c0'),
    I('M88 160l13 0M91 144l12 2M96 104l10 3M106 90l10 4', { fine: true }),
    ...rig('frond-1', F('M126 66C106 46 78 42 52 54C78 56 102 60 126 70Z', 'c1'), I('M120 64C100 54 80 52 62 54', { fine: true })),
    ...rig('frond-2', F('M128 64C124 40 136 22 160 16C148 34 140 50 132 66Z', 'c1'), I('M134 60C140 44 148 32 156 22', { fine: true })),
    ...rig('frond-3', F('M130 66C150 50 176 52 194 70C172 68 152 70 132 72Z', 'c1'), I('M140 66C156 60 172 62 186 68', { fine: true })),
    ...rig('frond-4', F('M126 68C110 78 92 96 86 118C102 100 116 86 130 74Z', 'c1')),
    ...rig('nuts', F(blob(120, 80, 8, 8), 'c2'), F(blob(134, 83, 8, 8), 'c2'), F(blob(126, 92, 8, 8), 'c2')),
  ],
  rigs: { 'frond-1': ['wag', 5, 127, 68, 0.6], 'frond-2': ['wag', 4, 129, 66, 0.6, 0.15], 'frond-3': ['wag', 5, 131, 69, 0.6, 0.3],
    'frond-4': ['wag', 4, 128, 71, 0.6, 0.45], nuts: ['wag', 5, 127, 76, 0.6, 0.3] },
});

/* D · storybook-utsavam */
def('pulikali', {
  collection: 'storybook-utsavam', name: 'Pulikali', ml: 'പുലികളി', note: 'painted Onam tiger cub',
  palettes: [['ochre', 'ink', 'chethi'], ['ochre', 'laterite', 'chethi'], ['laterite', 'ink', 'ochre']],
  face: { x: 100, y: 72, gap: 14, my: 94, s: 0.9 }, top: { x: 100, y: 50, w: 50 }, side: { x: 126, y: 52 }, neck: { x: 100, y: 104 },
    draw: () => [
    ...rig('tail', F('M136 142C156 142 170 126 164 110C162 104 156 104 156 110C160 124 152 134 134 134Z', 'c0')),
    F(blob(80, 168, 14, 8), 'c0'), F(blob(120, 168, 14, 8), 'c0'),
    F(blob(100, 132, 44, 38), 'c0'), F(blob(100, 140, 25, 23), 'paper', { op: 0.85 }),
    S('M60 116C66 120 68 124 66 130M58 138C64 142 66 146 64 152M140 116C134 120 132 124 134 130M142 138C136 142 134 146 136 152', 'c1', 4),
    ...rig('ear-l', F(blob(74, 52, 10, 10), 'c0')), ...rig('ear-r', F(blob(126, 52, 10, 10), 'c0')),
    F(blob(100, 76, 34, 29), 'c0'),
    S('M92 50C94 56 94 60 92 64M108 50C106 56 106 60 108 64M70 70C76 72 78 76 76 80M130 70C124 72 122 76 124 80', 'c1', 4),
    F(blob(100, 89, 13, 9), 'paper'), DOT(blob(100, 83, 3.6, 2.6)),
  ],
  rigs: { tail: ['wag', 10, 136, 138, 1, 0.2], 'ear-l': ['flick', -14, 80, 58, 2], 'ear-r': ['flick', 14, 120, 58, 2, 0.3] },
});

def('kummatti', {
  collection: 'storybook-utsavam', name: 'Kummatti', ml: 'കുമ്മാട്ടി', note: 'shaggy grass-draped folk mask',
  palettes: [['ochre', 'sage', 'laterite'], ['laterite', 'sage', 'ochre'], ['chethi', 'sage', 'laterite']],
  face: { x: 100, y: 94, gap: 12, my: 112 }, top: { x: 100, y: 68, w: 44 }, side: { x: 126, y: 74 }, neck: { x: 100, y: 134 },
  ground: false,
  draw: () => [
    ...rig('grass', F(spiky(100, 112, 58, 62, 26, 14), 'c1')),
    ...rig('strands', I('M60 140l-14 16M140 140l14 16M100 178v10M52 100l-16-4M148 100l16-4M70 60l-8-12M130 60l8-12', { fine: true })),
    F(blob(100, 98, 30, 34, [1, 1.05, 1, 1]), 'c0'),
    FO(blob(100, 72, 3.5, 6), 'c2'),
    ...rig('brow', I('M80 84q8-6 14 0M106 84q8-6 14 0')),
  ],
  rigs: { grass: ['wag', 2.5, 100, 112, 0.5], strands: ['twinkle', 0.65, 100, 112, 0.7, 0.3], brow: ['raise', 2.5, 100, 84, 1.5] },
});

def('maveli', {
  collection: 'storybook-utsavam', name: 'Maveli', ml: 'മാവേലി', note: 'plump king under an olakkuda',
  palettes: [['chethi', 'sage', 'laterite'], ['ochre', 'laterite', 'sage'], ['laterite', 'ochre', 'sage']],
  face: { x: 100, y: 94, gap: 10, my: 117, s: 0.85 }, top: { x: 100, y: 60, w: 40 }, side: { x: 124, y: 86 }, neck: { x: 100, y: 122 },
  noProps: ['olakkuda-tilt', 'thorthu-headband', 'nettipattam-band'],   draw: () => [
    ...rig('umbrella', I('M112 30L142 126')),
    F(blob(100, 138, 46, 34), 'paper'),
    FO('M56 150C80 160 120 160 144 150L141 158C118 168 82 168 59 158Z', 'ochre'),
    I('M56 150C80 160 120 160 144 150', { fine: true }),
    F(blob(142, 126, 8, 7), 'c0'),
    F(blob(100, 96, 26, 24), 'c0'),
    ...rig('crown', F('M80 78L84 58L92 66L100 52L108 66L116 58L120 78Z', 'ochre'), FO(blob(100, 70, 3, 3), 'laterite')),
    ...rig('mustache', DOT('M86 107C90 102 97 103 100 106C103 103 110 102 114 107C109 111 103 109 100 109C97 109 91 111 86 107Z')),
    ...rig('umbrella', F('M40 54C52 18 118 2 160 26C132 34 82 46 40 54Z', 'c1'), I('M100 14L62 48M100 14L100 42M100 14L138 32', { fine: true })),
  ],
  rigs: { umbrella: ['wag', 3, 140, 126, 1, 0.25], crown: ['bob', 1.2, 100, 78, 1, 0.3], mustache: ['flick', 5, 100, 106, 1.4] },
});

def('chenda', {
  collection: 'storybook-utsavam', name: 'Chenda', ml: 'ചെണ്ട', note: 'drum with crossed sticks',
  palettes: [['ochre', 'laterite', 'monsoon'], ['laterite', 'ochre', 'sage'], ['sage', 'laterite', 'ochre']],
  face: { x: 102, y: 112, gap: 16 }, top: { x: 99, y: 62, w: 60 }, side: { x: 146, y: 64 }, neck: { x: 105, y: 160 },
  noProps: ['olakkuda-tilt'],   draw: () => [
    ...rig('stick-l', F('M58 18L132 58L128 63L54 23Z', 'c2')), ...rig('stick-r', F('M142 16L72 60L68 55L138 11Z', 'c2')),
    F('M50 66L58 154C60 168 154 160 152 146L148 58Z', 'c0'),
    S('M56 78L72 152L88 74L104 156L120 72L136 152L146 70', 'c1', 2.2, { op: 0.65, fine: true }),
    F('M50 66C50 52 146 44 148 58C150 72 54 80 50 66Z', 'paper'),
    I('M58 154C70 146 146 138 152 146', { fine: true }),
    ...rig('beat', I('M30 82C24 92 24 102 30 112M20 76C12 92 12 108 20 120M170 76C176 86 176 96 170 106M180 70C188 86 188 102 180 114')),
  ],
  rigs: { 'stick-l': ['tap', 9, 56, 20], 'stick-r': ['tap', -9, 140, 14, 1, 0.5], beat: ['pulse', 0.1, 100, 96, 0.5] },
});

def('muthukuda', {
  collection: 'storybook-utsavam', name: 'Muthukuda', ml: 'മുത്തുക്കുട', note: 'tasseled festival parasol',
  palettes: [['laterite', 'ochre', 'chethi'], ['ochre', 'laterite', 'sage'], ['chethi', 'ochre', 'laterite'], ['sage', 'ochre', 'chethi']],
  face: { x: 100, y: 96, gap: 18 }, top: { x: 100, y: 60, w: 40 }, side: { x: 140, y: 80 }, neck: { x: 100, y: 130 },
  noProps: ['olakkuda-tilt', 'thorthu-headband'],   draw: () => [
    I('M100 112L100 178'), F(blob(100, 170, 4, 7), 'c1'),
    F('M34 112C38 62 162 62 166 112C130 118 70 118 34 112Z', 'c0'),
    S('M62 78C54 90 52 100 50 112M82 70C78 84 76 98 76 114M118 70C122 84 124 98 124 114M138 78C146 90 148 100 150 112', 'c1', 4, { fine: true }),
    F('M70 72C72 46 128 46 130 72C110 76 90 76 70 72Z', 'c1'),
    ...rig('finial', F(blob(100, 40, 6, 7), 'ochre')),
    I('M34 112C70 118 130 118 166 112'),
    ...rig('tassel', [42, 58, 74, 90, 110, 126, 142, 158].map((x) => I(`M${x} ${x < 60 || x > 140 ? 113 : 116}v7`, { fine: true })),
      [42, 58, 74, 90, 110, 126, 142, 158].map((x) => F(blob(x, x < 60 || x > 140 ? 124 : 127, 3, 4), 'c2', { fine: true }))),
  ],
  rigs: { tassel: ['row', 12, 100, 114, 1, 0.2], finial: ['bob', 1.5, 100, 40, 0.5, 0.1] },
});

def('kathakali-spot', {
  collection: 'storybook-utsavam', name: 'Kathakali Spot', ml: 'കഥകളി', note: 'green face with brush chutti',
  palettes: [['sage', 'ochre', 'laterite'], ['sage', 'laterite', 'ochre']],
  face: { x: 100, y: 96, gap: 16, my: 120 }, top: { x: 100, y: 46, w: 80 }, side: { x: 140, y: 104 }, neck: { x: 100, y: 160 },
  noProps: ['olakkuda-tilt', 'thorthu-headband', 'nettipattam-band'],   draw: () => [
    ...rig('crown', F('M54 70C56 34 144 34 146 70C120 64 80 64 54 70Z', 'c1'),
      FO(blob(76, 54, 6, 6), 'c2'), FO(blob(100, 47, 7, 7), 'c2'), FO(blob(124, 54, 6, 6), 'c2'),
      I('M60 62C86 56 114 56 140 62', { fine: true })),
    F(blob(100, 106, 38, 44), 'c0'),
    F('M58 104C58 150 142 150 142 104C150 140 140 166 100 170C60 166 50 140 58 104Z', 'paper'),
    ...rig('chutti', I('M64 136l-6 4M76 150l-4 6M100 158v7M124 150l4 6M136 136l6 4', { fine: true })),
    ...rig('brow', I('M76 82C84 76 92 78 96 82M104 82C108 78 116 76 124 82')),
    I('M72 94l-10-4M128 94l10-4'),
    FO(blob(100, 121, 9, 4.5), 'laterite', { op: 0.8 }),
    FO(blob(100, 72, 2.6, 5), 'c1'),
  ],
  rigs: { crown: ['wag', 2.5, 100, 70, 1, 0.2], brow: ['raise', 3, 100, 82, 1.5], chutti: ['twinkle', 0.6, 100, 150, 0.8] },
});

/* E · malabar-portraits */
const BACKDROPS = ['ochre-blob', 'palm-frond', 'rain'];
function backdrop(v) {
  if (v === 'palm-frond') return [
    FO('M30 150C40 96 90 50 160 34C120 64 80 104 56 156Z', 'sage', { op: 0.45, fine: true }),
    I('M40 146C66 100 106 62 150 40', { fine: true, w: 0.6 }),
  ];
  if (v === 'rain') return [
    FO(blob(100, 92, 66, 60, [1, 0.95, 1.05, 1]), 'monsoon', { op: 0.3, fine: true }),
    I('M40 40l-8 16M56 30l-8 16M150 36l-8 16M166 50l-8 16M44 80l-8 16M160 84l-8 16', { fine: true, w: 0.7 }),
  ];
  return [FO(blob(108, 92, 66, 60, [1, 0.95, 1.05, 1]), 'c2', { op: 0.5, fine: true })];
}
function portrait(hairBack, hairFront, extra = [], drape = false) {
  return ({ variant }) => [
    ...rig('backdrop', backdrop(variant)),
    ...rig('hairback', hairBack),
    F('M34 196C38 156 68 142 100 142C132 142 162 156 166 196Z', 'c1'),
    ...(drape
      ? [FO('M38 186C60 170 90 162 116 160L118 166C92 168 64 176 42 192Z', 'ochre'), I('M38 186C60 170 90 162 116 160', { fine: true })]
      : [I('M86 146L94 162L100 150L106 162L114 146')]),
    F('M88 122L112 122L114 146C106 152 94 152 86 146Z', 'c0'),
    F(blob(68, 100, 6, 9), 'c0'), F(blob(132, 98, 6, 9), 'c0'),
    F(blob(100, 96, 32, 38, [1, 1, 1, 1.02]), 'c0'),
    ...rig('hair', hairFront),
    I('M100 100q-3 8 2 9', { fine: true }),
    ...extra,
  ];
}
const P_RIGS = { backdrop: ['drift', 3, 100, 100, 2], hair: ['bob', 1.2, 100, 70, 1, 0.2], hairback: ['bob', 2, 100, 48, 1, 0.35] };
const HAIR = { fill: 'ink', op: 0.85 };
const P_COMMON = {
  collection: 'malabar-portraits',
  palettes: [['ochre', 'monsoon', 'sage'], ['chethi', 'sage', 'ochre'], ['laterite', 'monsoon', 'ochre'], ['ochre', 'laterite', 'monsoon'], ['chethi', 'monsoon', 'ochre']],
  face: { x: 100, y: 96, gap: 13, my: 115, s: 0.9 }, top: { x: 100, y: 62, w: 58 }, side: { x: 128, y: 76 }, neck: { x: 100, y: 146 },
  ground: false, rigs: P_RIGS };
const hair = (d) => ({ d, fill: HAIR.fill, op: HAIR.op, ink: true });
def('portrait-curls', { ...P_COMMON, name: 'Churul', ml: 'ചുരുൾ', note: 'loose ink curls',
  draw: portrait([], [hair(bumpy(100, 66, 37, 19, 11, 5)), hair(blob(70, 82, 7, 9)), hair(blob(130, 80, 7, 9)),
    I('M86 62q4-5 8 0M104 58q4-5 8 0M118 66q4-5 8 0', { fine: true })]) });
def('portrait-bun', { ...P_COMMON, name: 'Kondakettu', ml: 'കൊണ്ടകെട്ട്', note: 'hair bun and pottu',
  draw: portrait([hair(blob(100, 48, 16, 13))], [hair('M68 90C66 64 82 56 100 56C120 56 134 66 132 90C124 76 112 70 100 70C88 70 76 78 68 90Z')],
    [DOT(blob(100, 80, 2.6, 2.6), { solid: TOKENS.laterite })], true),
  rigs: { ...P_RIGS, hairback: ['bob', 2.2, 100, 52, 1, 0.35] } });
def('portrait-mustache', { ...P_COMMON, name: 'Meesha', ml: 'മീശ', note: 'proud mustache',
  draw: portrait([], [hair('M68 88C66 64 82 58 100 58C120 58 134 66 132 88C128 78 120 72 108 72C96 76 80 78 68 88Z')],
    rig('mustache', DOT('M86 110C90 104 97 105 100 108C103 105 110 104 114 110C109 114 103 112 100 112C97 112 91 114 86 110Z'))),
  face: { ...P_COMMON.face, my: 119 }, rigs: { ...P_RIGS, mustache: ['flick', 6, 100, 109, 1.3] } });
def('portrait-crop', { ...P_COMMON, name: 'Mudi', ml: 'മുടി', note: 'side-part crop, collared shirt',
  draw: portrait([], [hair('M68 92C64 66 80 54 102 56C124 56 136 70 132 92C130 80 124 74 116 72C104 72 90 70 80 76C74 80 70 86 68 92Z'),
    I('M88 60C92 64 94 68 94 72', { fine: true })]) });
def('portrait-braid', { ...P_COMMON, name: 'Pinnal', ml: 'പിന്നൽ', note: 'long hair and side braid',
  draw: portrait([hair('M64 96C60 60 80 52 100 52C122 52 140 62 136 96L140 150C126 156 120 150 118 140L120 96C112 78 88 76 80 96L82 140C80 150 72 156 60 150Z')],
    [hair('M68 90C70 66 86 58 100 58C116 58 130 66 132 90C122 76 108 72 96 74C84 76 74 82 68 90Z'),
      ...rig('braid', hair(blob(140, 154, 7, 8)), hair(blob(141, 168, 7, 8)), hair(blob(142, 181, 6, 7)), FO(blob(142, 190, 4, 3), 'ochre'))], [], true),
  rigs: { ...P_RIGS, hairback: ['wag', 1.2, 100, 56, 1, 0.3], braid: ['wag', 6, 140, 146, 1, 0.4] } });
def('portrait-specs', { ...P_COMMON, name: 'Kannada', ml: 'കണ്ണട', note: 'round spectacles, tilak',
  noProps: ['wire-glasses'],
  draw: portrait([], [hair('M66 98C62 84 64 74 70 68C74 80 74 90 72 100Z'), hair('M134 96C138 84 136 74 130 68C126 80 126 90 128 98Z'),
    I('M84 62c6-4 12-4 16-2', { fine: true })],
    [...rig('specs', I(blob(87, 96, 9, 8) + blob(113, 96, 9, 8) + 'M96 95Q100 91 104 95M78 94L68 92M122 94L132 92', { w: 0.8 })),
      FO(blob(100, 76, 2.4, 5), 'laterite')]),
  rigs: { ...P_RIGS, specs: ['raise', 1.5, 100, 96, 1.6, 0.5] } });

/* ───────────── motion ───────────── */

/** Idle archetypes: keyframes take an amplitude multiplier a. Units are viewBox user units. */
const n2 = (x) => r(x * 100) / 100;
export const MOTIONS = {
  bob: { o: '50% 100%', kf: (a) => `0%,100%{transform:translateY(0)}50%{transform:translateY(${n2(-4 * a)}px)}` },
  sway: { o: '50% 100%', kf: (a) => `0%,100%{transform:rotate(${n2(-3 * a)}deg)}50%{transform:rotate(${n2(3 * a)}deg)}` },
  squish: { o: '50% 100%', kf: (a) => `0%,100%{transform:scale(1,1)}50%{transform:scale(${n2(1 + 0.04 * a)},${n2(1 - 0.04 * a)})}` },
  hop: { o: '50% 100%', kf: (a) => `0%,55%,100%{transform:translateY(0) scale(1,1)}64%{transform:translateY(0) scale(${n2(1 + 0.07 * a)},${n2(1 - 0.07 * a)})}76%{transform:translateY(${n2(-12 * a)}px) scale(${n2(1 - 0.04 * a)},${n2(1 + 0.05 * a)})}88%{transform:translateY(0) scale(${n2(1 + 0.04 * a)},${n2(1 - 0.04 * a)})}` },
  rock: { o: '50% 80%', kf: (a) => `0%,100%{transform:rotate(${n2(-3.5 * a)}deg) translateY(0)}25%,75%{transform:rotate(0deg) translateY(${n2(-2 * a)}px)}50%{transform:rotate(${n2(3.5 * a)}deg) translateY(0)}` },
  glide: { o: '50% 50%', kf: (a) => `0%,100%{transform:translate(${n2(-4 * a)}px,0) rotate(${n2(2 * a)}deg)}50%{transform:translate(${n2(4 * a)}px,${n2(-2 * a)}px) rotate(${n2(-2 * a)}deg)}` },
  flutter: { o: '50% 50%', kf: (a) => `0%,100%{transform:translate(0,0) rotate(0deg)}25%{transform:translate(${n2(3 * a)}px,${n2(-4 * a)}px) rotate(${n2(4 * a)}deg)}50%{transform:translate(${n2(-2 * a)}px,${n2(-7 * a)}px) rotate(${n2(-3 * a)}deg)}75%{transform:translate(${n2(-3 * a)}px,${n2(-2 * a)}px) rotate(${n2(2 * a)}deg)}` },
  breathe: { o: '50% 100%', kf: (a) => `0%,100%{transform:scale(1,1)}50%{transform:scale(${n2(1 + 0.02 * a)},${n2(1 + 0.05 * a)})}` },
  lean: { o: '40% 100%', kf: (a) => `0%,100%{transform:rotate(${n2(-1.5 * a)}deg)}50%{transform:rotate(${n2(4 * a)}deg)}` },
  nod: { o: '50% 90%', kf: (a) => `0%,100%{transform:rotate(${n2(-2 * a)}deg) translateY(0)}35%{transform:rotate(${n2(2 * a)}deg) translateY(${n2(-1.5 * a)}px)}70%{transform:rotate(0deg) translateY(0)}` },
  twitch: { o: '50% 100%', ease: 'linear', kf: (a) => `0%,58%,74%,100%{transform:rotate(0deg)}62%{transform:rotate(${n2(-4 * a)}deg)}66%{transform:rotate(${n2(4 * a)}deg)}70%{transform:rotate(${n2(-2 * a)}deg)}` },
  beat: { o: '50% 100%', kf: (a) => `0%,22%,50%,72%,100%{transform:scale(1,1)}8%,58%{transform:scale(${n2(1 + 0.05 * a)},${n2(1 - 0.06 * a)})}` },
  rumble: { o: '50% 100%', ease: 'steps(1)', kf: (a) => `0%{transform:translateY(0)}25%{transform:translateY(${n2(-1.2 * a)}px)}50%{transform:translateY(${n2(-0.4 * a)}px)}75%{transform:translateY(${n2(-1 * a)}px)}` },
  peck: { o: '50% 100%', kf: (a) => `0%,62%,92%,100%{transform:rotate(0deg)}72%,84%{transform:rotate(${n2(7 * a)}deg)}78%{transform:rotate(${n2(2 * a)}deg)}` },
  wobble: { o: '50% 60%', kf: (a) => `0%,100%{transform:rotate(${n2(-5 * a)}deg)}50%{transform:rotate(${n2(5 * a)}deg)}` },
  steam: { o: '50% 100%', kf: (a) => `0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(${n2(-1.5 * a)}px) scale(${n2(1 - 0.015 * a)},${n2(1 + 0.025 * a)})}` },
  shake: { o: '50% 50%', ease: 'linear', kf: (a) => `0%,40%,72%,100%{transform:translateX(0) rotate(0deg)}48%{transform:translateX(${n2(-3 * a)}px) rotate(${n2(-4 * a)}deg)}56%{transform:translateX(${n2(3 * a)}px) rotate(${n2(4 * a)}deg)}64%{transform:translateX(${n2(-2 * a)}px) rotate(${n2(-2 * a)}deg)}` },
  swing: { o: '50% 100%', kf: (a) => `0%,100%{transform:rotate(${n2(-6 * a)}deg)}50%{transform:rotate(${n2(6 * a)}deg)}` },
};

/** Click / poke reactions. */
export const REACTIONS = {
  jump: { o: '50% 100%', kf: '0%,100%{transform:translateY(0) scale(1,1)}15%{transform:translateY(0) scale(1.12,.86)}45%{transform:translateY(-22px) scale(.92,1.1) rotate(-4deg)}75%{transform:translateY(0) scale(1.08,.92)}' },
  spin: { o: '50% 50%', kf: '0%{transform:rotate(0deg) scale(1)}20%{transform:rotate(-20deg) scale(.95)}80%{transform:rotate(375deg) scale(1.05)}100%{transform:rotate(360deg) scale(1)}' },
  shake: { o: '50% 100%', kf: '0%,100%{transform:translateX(0) rotate(0deg)}15%{transform:translateX(-8px) rotate(-6deg)}30%{transform:translateX(8px) rotate(6deg)}45%{transform:translateX(-6px) rotate(-4deg)}60%{transform:translateX(5px) rotate(3deg)}75%{transform:translateX(-2px) rotate(0deg)}' },
  zoom: { o: '50% 100%', kf: '0%,100%{transform:translateX(0) rotate(0deg)}30%{transform:translateX(-10px) rotate(-3deg)}60%{transform:translateX(16px) rotate(2deg)}' },
  pop: { o: '50% 100%', kf: '0%,100%{transform:scale(1,1)}30%{transform:scale(1.22,.85)}55%{transform:scale(.9,1.15)}80%{transform:scale(1.05,.97)}' },
};

/**
 * Part rigs: how one tagged part (ear, tail, steam, lid…) moves on its own pivot.
 * A character lists its rigs as name → [type, amount, pivotX, pivotY, durationMultiplier?, phaseLag?].
 * Amount is degrees for turns, user units for moves, a 0–1 fraction for twinkle/pulse/open.
 * Phase lag (0–1 of a cycle) lets parts trail the body: overlapping action and follow-through.
 */
export const RIGS = {
  flap: (a) => `0%,100%{transform:rotate(0deg)}22%{transform:rotate(${n2(a)}deg)}40%{transform:rotate(${n2(-a * 0.35)}deg)}58%{transform:rotate(0deg)}`,
  wag: (a) => `0%,100%{transform:rotate(${n2(-a)}deg)}50%{transform:rotate(${n2(a)}deg)}`,
  flick: (a) => `0%,70%,100%{transform:rotate(0deg)}76%{transform:rotate(${n2(a)}deg)}83%{transform:rotate(${n2(-a * 0.4)}deg)}90%{transform:rotate(0deg)}`,
  tap: (a) => `0%,100%{transform:rotate(0deg)}30%{transform:rotate(${n2(-a)}deg)}40%{transform:rotate(${n2(a * 0.25)}deg)}48%{transform:rotate(0deg)}`,
  rise: (a) => `0%,100%{transform:translateY(0) skewX(0deg);opacity:1}50%{transform:translateY(${n2(-a)}px) skewX(7deg);opacity:.4}`,
  drip: (a) => `0%,55%{transform:translateY(0) scale(.2);opacity:0}70%{transform:translateY(0) scale(1);opacity:1}100%{transform:translateY(${n2(a)}px) scale(.8,1.2);opacity:0}`,
  bob: (a) => `0%,100%{transform:translateY(0)}50%{transform:translateY(${n2(-a)}px)}`,
  raise: (a) => `0%,62%,100%{transform:translateY(0)}70%,86%{transform:translateY(${n2(-a)}px)}`,
  drift: (a) => `0%,100%{transform:translateX(${n2(-a)}px)}50%{transform:translateX(${n2(a)}px)}`,
  rattle: (a) => `0%,58%,100%{transform:translateY(0) rotate(0deg)}64%{transform:translateY(${n2(-a)}px) rotate(-3deg)}70%{transform:translateY(0) rotate(2deg)}76%{transform:translateY(${n2(-a * 0.6)}px) rotate(-1deg)}82%{transform:translateY(0) rotate(0deg)}`,
  row: (a) => `0%,100%{transform:skewX(${n2(-a)}deg)}50%{transform:skewX(${n2(a)}deg)}`,
  open: (a) => `0%,55%,100%{transform:scaleX(1)}68%,84%{transform:scaleX(${n2(1 - a)})}`,
  pulse: (a) => `0%,100%{transform:scale(1)}50%{transform:scale(${n2(1 + a)})}`,
  twinkle: (a) => `0%,100%{opacity:1}50%{opacity:${n2(1 - a)}}`,
};
/** Whole-body idle is kept small, like breathing, so the parts carry the motion. */
const BODY_AMP = 0.45;

/** Every character's own signature: [idle archetype, amplitude, seconds, reaction]. */
const MOTION_OF = {
  anakutty: ['sway', 1, 3.2, 'jump'], vezhambal: ['peck', 1, 3, 'pop'], malayannan: ['twitch', 1, 2.2, 'jump'],
  karimeen: ['glide', 1, 2.8, 'zoom'], thavala: ['hop', 1, 2.6, 'jump'], thathamma: ['peck', 0.7, 2.1, 'shake'],
  minnaminni: ['flutter', 1, 1.7, 'pop'], 'naadan-poocha': ['breathe', 1, 4.2, 'pop'],
  chaya: ['steam', 1, 3, 'shake'], kattan: ['wobble', 0.5, 4, 'shake'], pazhampori: ['squish', 1, 2.2, 'spin'],
  parippuvada: ['wobble', 1, 2.6, 'spin'], karikku: ['sway', 1.4, 2.4, 'jump'], 'puttu-kutty': ['steam', 1.3, 2.2, 'pop'],
  kindi: ['wobble', 0.6, 3.4, 'shake'], 'meen-chatti': ['bob', 0.6, 1.4, 'shake'],
  kettuvallam: ['rock', 0.8, 4.2, 'zoom'], anavandi: ['rumble', 1, 0.6, 'zoom'], auto: ['rumble', 1.4, 0.45, 'zoom'],
  'chundan-vallam': ['rock', 1.2, 2.8, 'zoom'], 'odu-veedu': ['breathe', 0.6, 5, 'pop'], thengu: ['lean', 1, 4.6, 'shake'],
  pulikali: ['sway', 2, 1.2, 'jump'], kummatti: ['shake', 1, 1.6, 'spin'], maveli: ['bob', 0.8, 3.4, 'pop'],
  chenda: ['beat', 1, 1, 'shake'], muthukuda: ['swing', 1, 3, 'spin'], 'kathakali-spot': ['nod', 1.6, 2.4, 'shake'],
  'portrait-curls': ['nod', 1, 3.2, 'jump'], 'portrait-bun': ['nod', 0.8, 3.8, 'pop'], 'portrait-mustache': ['bob', 0.6, 2.8, 'jump'],
  'portrait-crop': ['nod', 1.2, 2.6, 'pop'], 'portrait-braid': ['sway', 0.8, 3.6, 'pop'], 'portrait-specs': ['nod', 0.6, 4.2, 'shake'],
};
for (const [id, m] of Object.entries(MOTION_OF)) CAST[id].motion = m;

export const COLLECTIONS = {};
for (const c of Object.values(CAST)) (COLLECTIONS[c.collection] ||= []).push(c.id);
const COLLECTION_IDS = Object.keys(COLLECTIONS);

/* ───────────── traits ───────────── */

const pick = (arr, h) => arr[h % arr.length];

export function traitsFor(seed, pins = {}) {
  const s = normalizeSeed(seed);
  const gen = pins.gen || GEN;
  const h = (key) => fnv1a(`${gen}:${key}:${s}`);
  const rare = h('rare') % 100 < 5;
  const rareKind = h('rare-kind') % 3; // 0 firefly, 1 meter pour, 2 sprig only

  let character = CAST[pins.character] ? pins.character : null;
  let collection = character ? CAST[character].collection
    : COLLECTIONS[pins.collection] ? pins.collection : pick(COLLECTION_IDS, h('collection'));
  if (!character) {
    if (rare && rareKind === 0 && !pins.collection) { character = 'minnaminni'; collection = 'naadan-fauna'; }
    else if (rare && rareKind === 1 && !pins.collection) { character = 'chaya'; collection = 'chayakkada'; }
    else character = pick(COLLECTIONS[collection].filter((id) => !CAST[id].rare), h('character'));
  }
  const c = CAST[character];
  const pIdx = Number.isInteger(+pins.palette) && pins.palette !== '' && pins.palette != null && c.palettes[+pins.palette]
    ? +pins.palette : h('palette') % c.palettes.length;
  const tokens = c.palettes[pIdx];
  const palette = [0, 1, 2].map((i) => TOKENS[tokens[i] || 'chethi']);

  const expression = EXPRESSIONS.includes(pins.expression) ? pins.expression : pick(EXPRESSIONS, h('expression'));
  const prop = PROPS.includes(pins.prop) ? pins.prop : pick(PROPS.filter((p) => !c.noProps.includes(p)), h('prop'));
  const spot = SPOTS.includes(pins.spot) ? pins.spot : rare ? RARE_SPOT : pick(SPOTS.filter((x) => x !== RARE_SPOT), h('spot'));
  const dx = 1.5 + (h('dx') % 1001) / 1000;
  const dy = 1.5 + (h('dy') % 1001) / 1000;
  let variant = pins.variant || null;
  if (!variant && character === 'chaya' && rare) variant = 'meter-chaya';
  if (!variant && collection === 'malabar-portraits') variant = pick(BACKDROPS, h('backdrop'));

  const [motion, , , reaction] = c.motion;
  return { seed: s, gen, collection, character, name: c.name, ml: c.ml, paletteIndex: pIdx, paletteTokens: tokens.slice(),
    palette, expression, prop, spot, dx: r(dx * 100) / 100, dy: r(dy * 100) / 100, rare, variant, motion, reaction };
}

/* ───────────── layers ───────────── */

function expressionParts(c, expr, pal) {
  const f = c.face, s = f.s || 1;
  const eyes = c.eyesSolo ? [[f.x, f.y]] : [[f.x - f.gap, f.y], [f.x + f.gap, f.y]];
  const mx = f.mx ?? f.x, my = f.my ?? f.y + 15 * s;
  const fill = [], ink = fill; // one ordered list: cheeks (gouache only) then ink marks
  if (f.cheeks !== false) for (const [ex, ey] of eyes) {
    const off = c.eyesSolo ? -3 : ex < f.x ? -5 : 5;
    fill.push(FO(blob(ex + off * s, ey + 10 * s, 5 * s, 3.2 * s), TOKENS.chethi, { op: 0.75 }));
  }
  const smile = `M${r(mx - 5 * s)} ${r(my)}Q${r(mx)} ${r(my + 5 * s)} ${r(mx + 5 * s)} ${r(my)}`;
  for (const [ex, ey] of eyes) {
    const from = ink.length;
    if (expr === 'cozy-squint') ink.push(I(`M${r(ex - 5 * s)} ${r(ey + 1.5 * s)}Q${r(ex)} ${r(ey - 4.5 * s)} ${r(ex + 5 * s)} ${r(ey + 1.5 * s)}`));
    else if (expr === 'wide-eyed') {
      ink.push(DOT(blob(ex, ey, 4 * s, 5 * s)));
      ink.push({ ...DOT(blob(ex + 1.3 * s, ey - 1.6 * s, 1.3 * s, 1.3 * s)), solid: TOKENS.paper });
    } else if (expr === 'blinking') {
      ink.push(I(`M${r(ex - 5 * s)} ${r(ey)}Q${r(ex)} ${r(ey + 4.5 * s)} ${r(ex + 5 * s)} ${r(ey)}`));
      ink.push(I(`M${r(ex - 4 * s)} ${r(ey + 2.4 * s)}l${r(-2 * s)} ${r(2.4 * s)}M${r(ex + 4 * s)} ${r(ey + 2.4 * s)}l${r(2 * s)} ${r(2.4 * s)}`, { w: 0.6, fine: true }));
    } else if (expr === 'sleepy-chill') {
      ink.push(I(`M${r(ex - 5.5 * s)} ${r(ey - 0.5 * s)}L${r(ex + 5.5 * s)} ${r(ey + 0.5 * s)}`));
      ink.push(DOT(`M${r(ex - 3.6 * s)} ${r(ey)}C${r(ex - 3.6 * s)} ${r(ey + 4.6 * s)} ${r(ex + 3.6 * s)} ${r(ey + 4.6 * s)} ${r(ex + 3.6 * s)} ${r(ey)}Z`));
    } else ink.push(DOT(blob(ex, ey, 3 * s, 3.8 * s)));
    // tag this eye's marks so the renderer can wrap them for gaze + blink
    const open = expr !== 'cozy-squint' && expr !== 'blinking';
    for (let k = from; k < ink.length; k++) ink[k] = { ...ink[k], eye: [r(ex), r(ey)], blink: open };
  }
  if (f.mouth !== false) {
    if (expr === 'wide-eyed') ink.push({ ...I(blob(mx, my + 1 * s, 2.6 * s, 3.2 * s)), solid: TOKENS.chethi });
    else if (expr === 'sleepy-chill') ink.push(I(`M${r(mx - 6 * s)} ${r(my)}C${r(mx - 2 * s)} ${r(my + 2.5 * s)} ${r(mx + 2 * s)} ${r(my - 2 * s)} ${r(mx + 6 * s)} ${r(my)}`));
    else if (expr === 'cheerful-grin') {
      ink.push(DOT(`M${r(mx - 8 * s)} ${r(my - 1 * s)}C${r(mx - 6 * s)} ${r(my + 10 * s)} ${r(mx + 6 * s)} ${r(my + 10 * s)} ${r(mx + 8 * s)} ${r(my - 1 * s)}Q${r(mx)} ${r(my + 1.5 * s)} ${r(mx - 8 * s)} ${r(my - 1 * s)}Z`));
      ink.push({ ...DOT(blob(mx, my + 5 * s, 3.4 * s, 2 * s)), solid: TOKENS.chethi });
    } else ink.push(I(smile));
  }
  return fill;
}

function propParts(c, prop, pal) {
  const t = c.top, sd = c.side, n = c.neck, f = c.face;
  const fill = [], ink = fill; // one ordered list, split into layers by the renderer
  if (prop === 'thorthu-headband') {
    const x0 = t.x - t.w / 2, x1 = t.x + t.w / 2, y = t.y;
    const band = `M${r(x0)} ${r(y + 2)}C${r(x0 + t.w * 0.3)} ${r(y - 3)} ${r(x1 - t.w * 0.3)} ${r(y - 3)} ${r(x1)} ${r(y + 1)}L${r(x1)} ${r(y + 9)}C${r(x1 - t.w * 0.3)} ${r(y + 5)} ${r(x0 + t.w * 0.3)} ${r(y + 5)} ${r(x0)} ${r(y + 10)}Z`;
    fill.push(F(band, TOKENS.paper));
    for (let i = 1; i < 5; i++) { const x = x0 + (t.w * i) / 5; fill.push(S(`M${r(x)} ${r(y + 1)}l0 6`, TOKENS.laterite, 2.2)); }
    ink.push(F(`M${r(x1)} ${r(y + 4)}C${r(x1 + 8)} ${r(y)} ${r(x1 + 14)} ${r(y + 4)} ${r(x1 + 16)} ${r(y + 12)}C${r(x1 + 10)} ${r(y + 12)} ${r(x1 + 6)} ${r(y + 10)} ${r(x1)} ${r(y + 8)}Z`, TOKENS.paper));
  } else if (prop === 'nettipattam-band') {
    const x = t.x, y = t.y + 2;
    const d = `M${r(x - 15)} ${r(y)}C${r(x - 6)} ${r(y - 4)} ${r(x + 6)} ${r(y - 5)} ${r(x + 15)} ${r(y - 2)}L${r(x + 11)} ${r(y + 14)}C${r(x + 7)} ${r(y + 21)} ${r(x + 3)} ${r(y + 26)} ${r(x - 1)} ${r(y + 30)}C${r(x - 5)} ${r(y + 25)} ${r(x - 9)} ${r(y + 19)} ${r(x - 12)} ${r(y + 13)}Z`;
    const tr = `rotate(-9 ${r(x)} ${r(y)})`;
    fill.push(F(d, TOKENS.ochre, { tr }));
    for (const [ax, ay] of [[-7, 4], [0, 3], [7, 3], [-3, 12], [4, 12], [0, 21]]) fill.push(FO(blob(x + ax, y + ay, 2.2, 2.2), TOKENS.laterite, { tr }));
    ink.push({ ...I(blob(x - 1, y + 34, 2.6, 3)), solid: TOKENS.laterite, tr });
  } else if (prop === 'chethi-flower') {
    const { x, y } = sd;
    fill.push(F(`M${x - 2} ${y + 4}C${x - 12} ${y + 10} ${x - 16} ${y + 18} ${x - 14} ${y + 22}C${x - 6} ${y + 18} ${x - 2} ${y + 12} ${x - 2} ${y + 4}Z`, TOKENS.sage, { w: 0.8 }));
    for (const [ax, ay] of [[0, -5], [5, 0], [0, 5], [-5, 0], [4, -4]]) fill.push(F(blob(x + ax, y + ay, 4, 4), TOKENS.laterite, { w: 0.7 }));
    ink.push(DOT(blob(x, y, 1.8, 1.8), { solid: TOKENS.ochre }));
  } else if (prop === 'mullappoo-string') {
    const { x, y } = sd;
    ink.push(I(`M${x} ${y}C${x + 10} ${y + 10} ${x + 12} ${y + 24} ${x + 8} ${y + 38}`, { w: 0.5, fine: true }));
    for (const [ax, ay] of [[0, 0], [6, 6], [10, 14], [11, 23], [10, 31], [8, 38]]) fill.push(F(blob(x + ax, y + ay, 3.4, 4.2), TOKENS.paper, { w: 0.7 }));
  } else if (prop === 'wire-glasses') {
    const s = f.s || 1;
    const eyes = c.eyesSolo ? [[f.x, f.y]] : [[f.x - f.gap, f.y], [f.x + f.gap, f.y]];
    let d = eyes.map(([ex, ey]) => blob(ex, ey, 8.5 * s, 8 * s, [1, 1, 1, 1])).join('');
    if (eyes.length === 2) d += `M${r(eyes[0][0] + 8.5 * s)} ${r(f.y)}Q${r(f.x)} ${r(f.y - 4 * s)} ${r(eyes[1][0] - 8.5 * s)} ${r(f.y)}`;
    else d += `M${r(f.x + 8.5 * s)} ${r(f.y)}l${r(-1 * s)} ${r(12 * s)}`;
    ink.push(I(d, { w: 0.75 }));
  } else if (prop === 'olakkuda-tilt') {
    const cx = Math.min(164, Math.max(36, t.x + 8)), cy = Math.max(30, t.y - 24);
    const canopy = `M${cx - 30} ${cy + 10}C${cx - 24} ${cy - 12} ${cx + 20} ${cy - 20} ${cx + 32} ${cy - 2}C${cx + 12} ${cy + 2} ${cx - 10} ${cy + 6} ${cx - 30} ${cy + 10}Z`;
    ink.push(I(`M${cx + 2} ${cy - 8}L${cx + 14} ${cy + 26}`));
    fill.push(F(canopy, TOKENS.ochre));
    ink.push(I(`M${cx + 2} ${cy - 8}L${cx - 20} ${cy + 8}M${cx + 2} ${cy - 8}L${cx} ${cy + 5}M${cx + 2} ${cy - 8}L${cx + 20} ${cy + 1}`, { fine: true, w: 0.6 }));
  } else if (prop === 'kasavu-ribbon') {
    const { x, y } = n;
    const L = `M${x} ${y}C${x - 14} ${y - 10} ${x - 18} ${y + 8} ${x} ${y + 2}Z`, R = `M${x} ${y}C${x + 14} ${y - 10} ${x + 18} ${y + 8} ${x} ${y + 2}Z`;
    const tails = `M${x - 1} ${y + 2}L${x - 7} ${y + 14}L${x - 3} ${y + 12}L${x - 1} ${y + 16}ZM${x + 1} ${y + 2}L${x + 7} ${y + 14}L${x + 3} ${y + 12}L${x + 1} ${y + 16}Z`;
    for (const d of [tails, L, R]) { fill.push(F(d, TOKENS.paper, { w: 0.8 })); fill.push(S(d, TOKENS.ochre, 2.2)); }
    ink.push(DOT(blob(x, y + 1, 2.6, 2.6), { solid: TOKENS.ochre }));
  }
  return fill;
}

/** Spot marks sit in the frame's two upper corners, drawn around 0,0 and scaled with the frame. */
function spotParts(spot, h, [vx, vy, V]) {
  const out = [], k = r((V / 200) * 100) / 100;
  const anchors = [[vx + V * 0.1, vy + V * 0.11], [vx + V * 0.86, vy + V * 0.13]];
  anchors.forEach(([ax, ay], i) => {
    const tr = `translate(${r(ax + (((h >>> (i * 4)) % 7) - 3) * k)} ${r(ay + (((h >>> (i * 4 + 8)) % 5) - 2) * k)}) scale(${k})`;
    const from = out.length;
    drawSpot(spot, out);
    for (let j = from; j < out.length; j++) out[j] = { ...out[j], tr };
  });
  return out;
}
function drawSpot(spot, out) {
  const x = 0, y = 0;
  {
    if (spot === 'appooppanthadi') {
      let d = '';
      for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; d += `M${x} ${y}l${r(Math.cos(a) * 8)} ${r(Math.sin(a) * 8)}`; }
      out.push(I(d + `M${x} ${y}l1 7`, { w: 0.5 }), DOT(blob(x, y + 1, 1.6, 1.8)));
    } else if (spot === 'manjadikkuru') {
      for (const [ax, ay] of [[0, 0], [7, 3], [2, 8]]) {
        out.push({ ...I(blob(x + ax, y + ay, 3.2, 3)), solid: TOKENS.laterite, w: 0.6 });
        out.push({ ...DOT(blob(x + ax - 1, y + ay - 1, 0.9, 0.9)), solid: TOKENS.paper });
      }
    } else if (spot === 'kanikkonna-sprig') {
      out.push(I(`M${x} ${y - 4}C${x + 4} ${y + 4} ${x + 2} ${y + 14} ${x - 2} ${y + 22}`, { w: 0.7 }));
      for (const [ax, ay] of [[2, 4], [3, 11], [0, 18], [-2, 24]]) out.push({ ...I(blob(x + ax + 3, y + ay, 3, 2.6)), solid: TOKENS.ochre, w: 0.6 });
    } else if (spot === 'monsoon-dashes') {
      out.push(I(`M${x} ${y}l-5 10M${x + 7} ${y + 2}l-5 10M${x + 14} ${y - 1}l-5 10`, { w: 0.8 }));
    } else if (spot === 'steam-curls') {
      out.push(I(`M${x} ${y + 12}C${x - 5} ${y + 7} ${x + 5} ${y + 3} ${x} ${y - 4}M${x + 8} ${y + 10}C${x + 3} ${y + 5} ${x + 13} ${y + 1} ${x + 8} ${y - 6}`, { w: 0.8 }));
    } else if (spot === 'ink-stars') {
      const star = (sx, sy, k) => `M${sx} ${r(sy - k)}Q${sx} ${sy} ${r(sx + k)} ${sy}Q${sx} ${sy} ${sx} ${r(sy + k)}Q${sx} ${sy} ${r(sx - k)} ${sy}Q${sx} ${sy} ${sx} ${r(sy - k)}Z`;
      out.push(DOT(star(x, y, 5)), DOT(star(x + 10, y + 8, 3)));
    }
  }
}

/* ───────────── render ───────────── */

const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const BG_RADIUS = { circle: 0.5, squircle: 0.32 };

function bgPath(kind, [x, y, s]) {
  if (kind === 'square') return `M${x} ${y}H${x + s}V${y + s}H${x}Z`;
  if (kind === 'circle') return blob(x + s / 2, y + s / 2, s / 2, s / 2, [1, 1, 1, 1]);
  const k = s * BG_RADIUS.squircle; // squircle: cubic corners
  return `M${r(x + k)} ${y}H${r(x + s - k)}C${r(x + s)} ${y} ${x + s} ${y} ${x + s} ${r(y + k)}V${r(y + s - k)}C${x + s} ${y + s} ${x + s} ${y + s} ${r(x + s - k)} ${y + s}H${r(x + k)}C${x} ${y + s} ${x} ${y + s} ${x} ${r(y + s - k)}V${r(y + k)}C${x} ${y} ${x} ${y} ${r(x + k)} ${y}Z`;
}

function partSvg(p, layer, pal, sw, cls = '') {
  const tr = (p.tr ? ` transform="${p.tr}"` : '') + cls;
  if (layer === 'fill') {
    if (p.stroke) {
      const col = p.stroke in TOKENS ? TOKENS[p.stroke] : /^c\d$/.test(p.stroke) ? pal[+p.stroke[1]] : p.stroke;
      return `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${p.sw}"${p.op ? ` opacity="${p.op}"` : ''}${tr}/>`;
    }
    const col = /^c\d$/.test(p.fill) ? pal[+p.fill[1]] : p.fill in TOKENS ? TOKENS[p.fill] : p.fill;
    return `<path d="${p.d}" fill="${col}"${p.op ? ` opacity="${p.op}"` : ''}${tr}/>`;
  }
  const attrs = [];
  if (p.solid) attrs.push(`fill="${p.solid}"`);
  if (p.noStroke) attrs.push('stroke="none"');
  else if (p.w) attrs.push(`stroke-width="${r(sw * p.w * 100) / 100}"`);
  return `<path d="${p.d}"${attrs.length ? ' ' + attrs.join(' ') : ''}${tr}/>`;
}

export function generateAvatar(seed, options = {}) {
  const o = { size: 200, label: false, boil: false, background: 'none', grain: true, animate: false, ...options };
  const anim = !!o.animate;
  const size = Math.max(8, Math.min(1024, Math.round(+o.size || 200)));
  const traits = traitsFor(seed, o);
  const c = CAST[traits.character];
  const badge = size <= 48;
  const label = o.label && !badge;
  const sw = badge ? (size <= 24 ? 3.2 : size <= 36 ? 3 : 2.8) : 2.4;
  const pal = traits.palette;
  const uid = o.id ? String(o.id).replace(/[^\w-]/g, '') : 'kv' + fnv1a(JSON.stringify([traits, size, !!o.boil, !!label, o.background, o.grain, anim])).toString(36);
  const keep = (p) => !(badge && p.fine);

  const base = c.draw({ variant: traits.variant, palette: pal });
  if (c.ground && !badge) base.push(GROUND);
  const parts = [...base, ...expressionParts(c, traits.expression, pal),
    ...(traits.prop === 'none' ? [] : propParts(c, traits.prop, pal))].filter(keep);
  const fills = parts.filter((p) => p.fill || p.stroke);
  const inks = parts.filter((p) => p.ink);

  const box = frameBox(contentBounds(parts, sw), badge ? 'badge' : 'hero');
  const spots = badge ? [] : spotParts(traits.spot, fnv1a('spot-pos:' + traits.seed), box);
  const vbH = label ? r(box[2] * 1.16) : box[2];
  const height = label ? Math.round(size * 1.16) : size;
  const vb = `${box[0]} ${box[1]} ${box[2]} ${vbH}`;
  const title = o.title ?? `${c.name} — keralavatar`;

  let defs = '';
  if (!badge) {
    const wob = (id, seedN) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${seedN}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    const s0 = (fnv1a(traits.seed) % 97) + 1;
    defs += wob(`ink-wobble-${uid}`, s0);
    if (o.boil) defs += wob(`ink-wobble-b-${uid}`, s0 + 1) + wob(`ink-wobble-c-${uid}`, s0 + 2);
    if (o.grain) defs += `<filter id="paper-grain-${uid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0.11  0 0 0 0 0.09  0 0 0 0 0.06  0.42 0 0 0 -0.12" result="a"/><feComposite in="a" in2="SourceGraphic" operator="in" result="t"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="t"/></feMerge></filter>`;
  }
  // A rigged part carries the same class on its gouache fill, its ink line and its occlusion cut-out,
  // so all three copies move together and no hidden line flashes through.
  const rigs = anim && c.rigs ? c.rigs : {};
  const rigOf = (p) => (p.rig && !p.tr && rigs[p.rig] && RIGS[rigs[p.rig][0]] ? p.rig : null);
  const cls = (p) => (rigOf(p) ? ` class="kvp-${uid}-${rigOf(p)}"` : '');
  let css = '';
  if (o.boil && !badge) css += `@keyframes kvb-${uid}{0%{filter:url(#ink-wobble-${uid})}33.3%{filter:url(#ink-wobble-b-${uid})}66.6%{filter:url(#ink-wobble-c-${uid})}}@media (prefers-reduced-motion:no-preference){.ink-${uid}{animation:kvb-${uid} 720ms steps(1) infinite}}`;
  if (anim) {
    const [mName, amp, dur, rName] = c.motion;
    const mo = MOTIONS[mName], re = REACTIONS[rName];
    const ph = fnv1a('phase:' + traits.seed);
    const delay = n2(-((ph % 1000) / 1000) * dur);
    const blinkDur = n2(3.6 + (ph % 7) * 0.45);
    const play = 'animation-play-state:var(--kv-play,running)';
    const frac = (ph % 1000) / 1000;
    const used = [...new Set(parts.map(rigOf).filter(Boolean))];
    let rigKf = '', rigRun = '';
    for (const name of used) {
      const [type, a, px, py, dm = 1, lag = 0] = rigs[name];
      const rd = n2(dur * dm), k = `kvp-${uid}-${name}`;
      rigKf += `@keyframes ${k}{${RIGS[type](a)}}`;
      rigRun += `.${k}{transform-box:view-box;transform-origin:${px}px ${py}px;animation:${k} ${rd}s ease-in-out ${n2(-(frac + lag) * rd)}s infinite;${play}}`;
    }
    css += rigKf + `.kv-gaze-${uid}{transform:translate(calc(var(--kv-gx,0) * 1px),calc(var(--kv-gy,0) * 1px))}` +
      `.kv-lean-${uid}{transform-box:fill-box;transform-origin:50% 100%;transform:rotate(calc(var(--kv-lean,0) * 1deg))}` +
      `@keyframes kvi-${uid}{${mo.kf(amp * BODY_AMP)}}@keyframes kvk-${uid}{0%,90%,97%,100%{transform:scaleY(1)}93.5%{transform:scaleY(.1)}}` +
      `@keyframes kvr-${uid}{${re.kf}}@keyframes kvs-${uid}{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(-3px);opacity:.7}}` +
      `@media (prefers-reduced-motion:no-preference){` +
      `.kv-gaze-${uid}{transition:transform .15s ease-out}.kv-lean-${uid}{transition:transform .35s ease-out}` +
      `.kv-body-${uid}{transform-box:fill-box;transform-origin:${mo.o};animation:kvi-${uid} ${dur}s ${mo.ease || 'ease-in-out'} ${delay}s infinite;${play}}` +
      `.kv-blink-${uid}{animation:kvk-${uid} ${blinkDur}s linear ${delay}s infinite;${play}}` +
      `.kv-spots-${uid}{animation:kvs-${uid} ${n2(dur * 1.3 + 1)}s ease-in-out ${delay}s infinite;${play}}` +
      rigRun +
      `.kv-poke .kv-react-${uid}{transform-box:fill-box;transform-origin:${re.o};animation:kvr-${uid} .3s cubic-bezier(.23,1,.32,1)}}`;
  }
  const style = css ? `<style>${css}</style>` : '';

  const bg = BACKGROUNDS.includes(o.background) && o.background !== 'none'
    ? `<path class="kv-bg" d="${bgPath(o.background, [box[0], box[1], box[2]])}" fill="${esc(o.backgroundColor || WARM_STOCK)}"/>` : '';
  // Occlusion: an opaque shape hides the ink of every shape drawn before it, via nested masks.
  let masks = '', inkBody = '', mi = 0;
  const [vx, vy, vs] = box, pad = 20;
  for (const p of inks) {
    const occludes = p.fill && !p.see && (p.op == null || p.op >= 0.85);
    if (occludes && inkBody) {
      const mid = `kvm-${uid}-${mi++}`;
      masks += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="${vx - pad}" y="${vy - pad}" width="${vs + pad * 2}" height="${vbH + pad * 2}"><path d="M${vx - pad} ${vy - pad}h${vs + pad * 2}v${vbH + pad * 2}h${-(vs + pad * 2)}Z" fill="#fff"/><path d="${p.d}" fill="#000"${p.tr ? ` transform="${p.tr}"` : ''}${cls(p)}/></mask>`;
      inkBody = `<g mask="url(#${mid})">${inkBody}</g>`;
    }
    let s = partSvg(p, 'ink', pal, sw, cls(p));
    if (anim && p.eye) {
      const blinkAttr = p.blink ? ` class="kv-blink-${uid}" style="transform-origin:${p.eye[0]}px ${p.eye[1]}px"` : '';
      s = `<g class="kv-gaze-${uid}"><g${blinkAttr}>${s}</g></g>`;
    }
    inkBody += s;
  }
  if (masks) defs += masks;
  const inkG = inkBody ? `<g class="charcoal-ink ink-${uid}" fill="none" stroke="${TOKENS.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${badge ? '' : ` filter="url(#ink-wobble-${uid})"`}>${inkBody}</g>` : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${size}" height="${height}" overflow="visible" role="img" aria-label="${esc(title)}" data-keralavatar="${esc(traits.character)}">` +
    `<title>${esc(title)}</title>` +
    (defs ? `<defs>${defs}</defs>` : '') + style + bg +
    (anim ? `<g class="kv-lean-${uid}"><g class="kv-react-${uid}"><g class="kv-body-${uid}">` : '') +
    `<g class="gouache-fill" transform="translate(${traits.dx} ${traits.dy})" opacity="0.9"${!badge && o.grain ? ` filter="url(#paper-grain-${uid})"` : ''}>${fills.map((p) => partSvg(p, 'fill', pal, sw, cls(p))).join('')}</g>` +
    inkG + (anim ? '</g></g></g>' : '') +
    (spots.length ? `<g class="spot-marks${anim ? ` kv-spots-${uid}` : ''}" fill="none" stroke="${TOKENS.ink}" stroke-width="${r(sw * 0.8 * 10) / 10}" stroke-linecap="round" stroke-linejoin="round" filter="url(#ink-wobble-${uid})">${spots.map((p) => partSvg(p, 'ink', pal, sw * 0.8)).join('')}</g>` : '') +
    (label ? `<text x="${r(box[0] + box[2] / 2)}" y="${r(box[1] + box[2] * 1.11)}" text-anchor="middle" font-family="Caveat, 'Segoe Print', 'Comic Sans MS', cursive" font-size="${r(box[2] * 0.12)}" fill="${TOKENS.ink}">${esc(c.name.toUpperCase())}</text>` : '') +
    `</svg>`;
  return { svg, traits, uri: toDataUri(svg) };
}

export function toDataUri(svg, { base64 = false } = {}) {
  if (!base64) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const bytes = utf8(svg); let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
  return 'data:image/svg+xml;base64,' + b64;
}

/** '?character=chaya&boil=true&size=128' → options */
export function parseQuery(search = '') {
  const q = new URLSearchParams(String(search).replace(/^\?/, ''));
  const o = {};
  for (const k of ['collection', 'character', 'expression', 'prop', 'spot', 'background', 'variant', 'title']) if (q.has(k)) o[k] = q.get(k);
  if (q.has('palette')) o.palette = +q.get('palette');
  const sz = q.get('s') || q.get('size'); if (sz) o.size = +sz;
  for (const k of ['boil', 'label', 'grain', 'animate']) if (q.has(k)) o[k] = !/^(0|false|no)$/i.test(q.get(k));
  if (q.has('gen')) o.gen = +q.get('gen');
  return o;
}
