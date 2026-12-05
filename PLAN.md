# Keralavatar — build plan

Our own flavour of [blobatar](https://blobatar.dev/): any string → the same hand-inked Kerala storybook
character, every time, with no server and no dependencies. Blobatar gives a soft geometric blob with two
capsule eyes; keralavatar gives a cast of 34 *naadan* characters drawn as two off-register print layers
(gouache fill + charcoal ink), per the `naadan-townies` skill.

## What we keep from blobatar, and what we change

| Blobatar idea | Keralavatar take |
|---|---|
| `blobatar(name, options)` → SVG string | `generateAvatar(seed, options)` → `{ svg, traits, uri }` |
| NFC + trim + lowercase normalisation, UTF-8 hashing | Same (FNV-1a 32-bit over UTF-8 bytes) |
| Each trait addressed by string key, not a sequential stream | `fnv1a(gen + ':' + trait + ':' + seed)` per trait, so pinning one never reshuffles others |
| Generations (`gen=1`) freeze output across major versions | `gen` option, current `1`; golden snapshot test guards it |
| `background`: none / circle / squircle / square | Same four, painted with organic paths, never `<circle>`/`<rect>` |
| Expressions as named values | 5 named expressions from the skill |
| `/avatar/:name?size=&expression=` endpoint | `scripts/serve.mjs` serves `/avatar/:seed.svg` with the same pin params |
| No ids unless needed | Badge scale emits no `<defs>`; hero ids are namespaced per instance |
| Golden render file + histogram over 20k seeds | `test/` asserts determinism, cast coverage and ~5% rarity over 20k seeds |
| Editor + wall | `index.html` specimen workbench: playground + full cast sheet + live test bench |

## File layout

```
keralavatar/
├── skills/naadan-townies/SKILL.md   skill (merged taxonomy, section 2 replaced)
├── PLAN.md                      this file
├── package.json                 "type": "module", scripts: test, serve, render
├── src/keralavatar.js           zero-dep isomorphic engine (ESM, browser + Node + edge)
├── scripts/generate-svg.mjs     CLI: render one seed, or the whole cast to ./out
├── scripts/serve.mjs            zero-dep static server + /avatar/:seed.svg route
├── test/keralavatar.test.mjs    node:test suite
└── index.html                   specimen workbench (published as the artifact)
```

## Engine API (`src/keralavatar.js`)

```js
export const VERSION, GEN                    // '1.0.0', 1
export const TOKENS                          // { paper, ink, laterite, ochre, sage, monsoon, chethi, rule }
export const COLLECTIONS                     // { 'naadan-fauna': [...ids], chayakkada, 'naadan-transit', 'storybook-utsavam', 'malabar-portraits' }
export const CAST                            // { [id]: { id, name, ml, collection, rare?, ... } }
export const EXPRESSIONS, PROPS, SPOTS       // string arrays
export function fnv1a(str) -> uint32         // over UTF-8 bytes
export function normalizeSeed(seed) -> string  // NFC, trim, lowercase
export function traitsFor(seed, pins?) -> { collection, character, palette:[hex,hex,hex], paletteIndex,
                                            expression, prop, spot, dx, dy, rare, variant }
export function generateAvatar(seed, options?) -> { svg, traits, uri }
export function toDataUri(svg, { base64 }?) -> string
export function parseQuery(search) -> options   // '?character=chaya&boil=true&size=128'
```

Options: `collection, character, expression, prop, spot, palette (index)` — pins; `size` (default 200);
`label` (hand-lettered caption, hero only); `boil` (line-boil animation); `background`
(`'none'|'circle'|'squircle'|'square'`); `grain` (default true at hero); `id` (instance id override);
`title`; `gen`.

### Trait derivation (fixed order, each from its own salted hash)
1. `rare` = `h('rare') % 100 < 5`
2. `collection` (pinned, else implied by a pinned character, else hashed over the 5 collections)
3. `character` within the collection; rare-only cast (`minnaminni`) only when `rare`
4. `palette` from the character's tested pigment combos
5. `expression`, 6. `prop` (skipping props a character can't wear), 7. `spot` (`kanikkonna-sprig` only when rare)
8. `dx`, `dy` ∈ [1.5, 2.5]
9. `variant`: `meter-chaya` when character is `chaya` and `rare`

### Render pipeline
`<svg viewBox>` → `<defs>` (ink-wobble ×1 or ×3 for boil, paper-grain; ids suffixed per instance) →
optional background path → `g.gouache-fill` (translate dx,dy, opacity .9, grain) → `g.charcoal-ink`
(stroke #1C1C1C 2.4, round caps/joins, wobble) → `g.spot-marks` → optional `<text>` label.

Badge mode (`size <= 48`): viewBox crops to the character's own square box, stroke 2.8–3.2, no filters,
no fine detail, no spot marks, no label, no ids at all.

## Cast (34)

- **naadan-fauna** anakutty, vezhambal, malayannan, karimeen, thavala, thathamma, minnaminni (rare), naadan-poocha
- **chayakkada** chaya (+ rare meter-chaya pour), kattan, pazhampori, parippuvada, karikku, puttu-kutty, kindi, meen-chatti
- **naadan-transit** kettuvallam, anavandi, auto, chundan-vallam, odu-veedu, thengu
- **storybook-utsavam** pulikali, kummatti, maveli, chenda, muthukuda, kathakali-spot
- **malabar-portraits** portrait-curls, portrait-bun, portrait-mustache, portrait-crop, portrait-braid, portrait-specs

## Test matrix

Automated (`npm test`, node:test):
1. FNV-1a reference vectors (`''` → 0x811c9dc5, `'a'` → 0xe40c292c) and normalisation (`'  Anu '` ≡ `'anu'`).
2. Determinism: same seed+options → byte-identical SVG; 200 random seeds.
3. Every cast member × every expression renders at sizes 200, 48, 32, 20: well-formed XML (tag balance),
   no `<circle>`, `<rect>`, `NaN`, `undefined`; viewBox present; width/height = size.
4. Badge scale: no `<filter`, no `id=`, no `spot-marks` content, no `<text`.
5. Hero scale: every `id="…"` unique, and unique across two different avatars on one page.
6. Pins: each pin is honoured; pinning `prop` doesn't change `character`/`palette` (independence).
7. Every palette colour is a skill token.
8. Distribution over 20,000 seeds: every non-rare character appears; rare rate in 3.5–6.5%.
9. Prop compatibility: no character gets a prop it lists as excluded.
10. Golden snapshot: hash of 50 fixed seeds' SVGs matches the committed value (`gen` guard).

Visual (workbench, browser pane):
- Every character at hero 200px unboxed + 48/32/20 badges in a circular crop.
- Every expression on one character; every prop; every spot mark.
- A "comment thread" of 12 seeds on one page (filter-id collision check).
- In-page test bench re-runs the structural checks live and shows pass/fail per character.

## Acceptance
- `npm test` green; workbench shows 34/34 characters passing; each is recognisable at 32px.
- Workbench copies SVG and data URI; downloads are offered locally (artifact frame blocks downloads).
