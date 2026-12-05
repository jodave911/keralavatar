---
name: naadan-townies
description: Design and build deterministic Kerala-aesthetic SVG avatars and warm editorial minimalism UIs inspired by Town.com and Blobatar. Use when generating storybook ink-and-gouache character avatars, Kerala cultural mascots or portraits, zero-dependency seed-hashed SVG avatar libraries, or print-inspired warm-paper landing pages and avatar workbenches.
license: MIT
metadata:
  version: "1.1.0"
  aesthetic: "warm-editorial-minimalism-kerala-storybook"
---

# Naadan Townies — Kerala Storybook Avatar & Editorial UI Skill

Build deterministic, zero-dependency SVG avatar systems and print-inspired interfaces that pair **Warm Editorial Minimalism** (uncoated paper, charcoal ink, hairline rules, highlighter accents) with **Kerala Storybook Ink-and-Gouache Spot Illustrations**.

The reference implementation lives in this repository: `src/keralavatar.js` (engine), `test/keralavatar.test.mjs` (test suite), `index.html` (specimen workbench).

## 1. Visual Language & Design Tokens

Never default to dark mode, glassmorphism, drop shadows, or pure `#FFFFFF` backgrounds. Treat the viewport as an art-directed print spread where illustrations float unboxed directly on warm paper.

### Kerala Pigment Palette

| Token | Hex | Role |
|---|---|---|
| `--paper` | `#FDFDFB` | Primary uncoated paper canvas (alt warm stock: `#F7F4EC`) |
| `--ink` | `#1C1C1C` | Lamp-black outlines, primary type, hand-lettered labels, solid CTAs |
| `--laterite` | `#D96236` | Primary vivid accent (Kerala red clay tile / laterite earth) |
| `--ochre` | `#E2B252` | Turmeric / *kasavu* gouache fill and highlighter-pen text spans |
| `--sage` | `#739166` | Matte banana-leaf botanical wash |
| `--monsoon` | `#768B9E` | Overcast backwater slate blue for cool balance |
| `--chethi` | `#E38C7A` | Muted ixora / hibiscus blush for cheeks and tiny floral props |
| `--rule` | `#E5E1D8` | `1px` hairline stationery borders and dividers |

### Typography & Print Chrome

*   **Headlines:** Bookish Slab Serif (`Zilla Slab` or equivalent), tight tracking, high editorial contrast.
*   **UI Chrome & Subcopy:** Crisp utilitarian monospace (`IBM Plex Mono`, `ABC Diatype Mono`, or system mono) for labels, trait badges, seed inputs, and metadata.
*   **Mascot Captions:** Loose hand-lettered ink script (`Caveat` or hand-drawn SVG paths) placed directly beside or beneath the unboxed illustration (e.g., `ANAKUTTY`, `CHAYA`).
*   **Micro-Details:**
    *   Use translucent ochre (`rgba(226, 178, 82, 0.35)`) highlighter-pen backgrounds behind emphasized inline phrases.
    *   Use `1px solid var(--rule)` borders and generous whitespace; forbid card containers and box shadows around illustrations.
    *   Use solid charcoal (`#1C1C1C`) primary buttons with warm paper text—no gradients or glows.
    *   Where layout calls for editorial copy, support inline mixed-media rhythm (display text interrupted by small unboxed character spots or flat-backdrop portraits).

---

## 2. Cultural Collections & Modular Trait Taxonomy

Every avatar is deterministically assembled from hand-authored organic paths grouped into four Kerala storybook collections. Keep silhouettes plump, slightly asymmetric, and legible at 32px without clipping hero views inside boxes or circles.

### Collection A: `naadan-fauna` (Monsoon & Backwater Mascots)
*   **Cast:** `anakutty` (baby elephant), `vezhambal` (Malabar great hornbill), `malayannan` (Malabar giant squirrel), `karimeen` (pearl spot fish), `thavala` (frog under a *chembu* taro leaf), `thathamma` (Malabar green parrot), `minnaminni` (glowing firefly), `naadan-poocha` (sleepy verandah cat).

### Collection B: `chayakkada` (Living Kitchen & Tea-Shop Objects)
*   **Cast:** `chaya` (steaming glass tumbler & saucer), `kattan` (black tea with mint/cardamom), `pazhampori` (golden banana fritter), `parippuvada` (crunchy lentil fritter with curry leaf tuft), `karikku` (tender green coconut with straw), `puttu-kutty` (steaming puttu cylinder), `kindi` (brass spouted vessel), `meen-chatti` (laterite clay pot).

### Collection C: `naadan-transit` (Backwaters, Roads & Architecture)
*   **Cast:** `kettuvallam` (thatched houseboat with prow eyes), `anavandi` (red-and-yellow KSRTC bus front), `auto` (yellow-and-black autorickshaw), `chundan-vallam` (snake boat stern on ink ripples), `odu-veedu` (laterite clay-tile roof gable), `thengu` (leaning coconut palm).

### Collection D: `storybook-utsavam` (Softened Folk & Festival Miniatures)
*   **Cast:** `pulikali` (painted Onam tiger cub), `kummatti` (shaggy grass-draped folk mask), `maveli` (plump king with tilted *olakkuda*), `chenda` (tilted drum with crossed sticks), `muthukuda` (tasseled festive parasol), `kathakali-spot` (minimalist head with loose brush *chutti*).

### Optional Collection E: `malabar-portraits` (Personal User Busts)
*   **Cast:** Unboxed head-and-shoulders editorial portraits with loose-ink hair, curls, buns, mustaches, collared shirts, or *kasavu* shoulder drapes.

### Shared Modular Layers (Applied Across All Collections)
*   **Expressions:** `cozy-squint`, `wide-eyed`, `blinking`, `sleepy-chill`, `cheerful-grin`.
*   **Wearable Props:** `none`, `thorthu-headband`, `nettipattam-band`, `chethi-flower`, `mullappoo-string`, `wire-glasses`, `olakkuda-tilt`, `kasavu-ribbon`.
*   **Unboxed Floating Spot Marks:** `appooppanthadi` (floating seed fluff), `manjadikkuru` (lucky red seed dots), `kanikkonna-sprig` (yellow blossom), `monsoon-dashes` (diagonal rain ticks), `steam-curls`, `ink-stars`.
*   **Deterministic Rarity (Optional):** Reserve `minnaminni` (firefly glow), `meter-chaya` (high foam pour), and `kanikkonna-sprig` for ~5% of FNV-1a hashes to reward exploration without breaking determinism.

---

## 3. Deterministic SVG Engine Specification

Follow Blobatar's zero-dependency, deterministic architecture so any string (username, email, UUID) always maps to the same character without backend storage.

### Step 1: Deterministic Hash (FNV-1a 32-bit)
Hash the normalized input seed (`seed.trim().toLowerCase()`) using FNV-1a, then derive independent trait indices using bit-shifts or a lightweight Mulberry32 PRNG seeded from the hash:

```ts
export function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
```

Derive traits in fixed order so trait changes remain stable:

1. `collection` (if not pinned)
2. `character`
3. `palette` (2–3 harmonious Kerala pigments from the token table)
4. `expression`
5. `prop`
6. `spotAccent`
7. `washOffset` (`dx`, `dy` between `1.5px` and `2.5px`)

The reference engine hashes each trait from its own salted key (`fnv1a(seed + ':' + trait)`), so pinning one trait never reshuffles the others.

Support trait pinning / overrides so callers can lock any field via props or URL query params (e.g., `?collection=naadan-fauna&character=chaya&prop=wire-glasses&boil=true&size=128`).

### Step 2: Two-Layer Off-Register Gouache + Ink Pipeline
Never render flat geometric `<circle>` or `<rect>` primitives. Author organic cubic/quadratic `<path>` geometry and stack layers in strict order:

1. **`<defs>` Filters** (namespaced per SVG instance ID to avoid DOM collisions):
   * **Ink Wobble:** `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" />` piped into `<feDisplacementMap scale="1.4" />` so lines carry subtle dip-pen tremor.
   * **Paper Grain (optional at hero scale):** Low-opacity `<feTurbulence>` noise overlay clipped to fills for matte colored-pencil/gouache texture.
2. **`<g class="gouache-fill">` (Bottom Layer):**
   * Apply `transform="translate(dx, dy)"` (`1.5px`–`2.5px` off-register print shift) and `opacity="0.9"`.
   * Fill with warm Kerala pigments—no harsh gradients.
3. **`<g class="charcoal-ink">` (Top Layer):**
   * `fill="none"`, `stroke="#1C1C1C"`, `stroke-width="2.4"` (normalized to a `0 0 200 200` viewBox), `stroke-linecap="round"`, `stroke-linejoin="round"`.
   * Apply the ink wobble filter here.
4. **`<g class="spot-marks">` (Unboxed Accents):**
   * Loose floating details (steam wisps, rain dashes, jasmine buds) outside the main body mass.

### Step 3: Multi-Scale Legibility & Motion

* **Keyline framing (equal optical size):** Never hand-place each character in a fixed 200-unit canvas. Measure the drawing's true bounds (anchors + control points, stroke-padded, ground scribbles excluded) and frame a square viewBox around its centre with side `max(longestEdge × edgePad, √area × areaPad)`. Wide boats, tall palms and round fritters then carry the same visual weight, so grids of avatars read as evenly spaced. Reference pads: badge `1.06 / 1.24`, hero `1.30 / 1.52`. Spot marks anchor to the frame's upper corners and scale with it.
* **Layout spacing:** Put every grid, row and stack of avatars on one 8px scale (8 · 16 · 24 · 32 · 48). Equal gaps only look equal once the avatars themselves are optically equal.

* **Hero Scale (`>= 120px`):** Render unboxed on warm paper with subtle grain, spot marks, and optional hand-lettered label underneath.
* **Avatar Badge Scale (`20px`–`48px`):** Automatically thicken ink stroke slightly (`2.8`–`3.2` in viewBox units), drop fine texture filters and text labels, and center the primary silhouette so it stays legible. Badges stay free and unboxed too: no circle crop, no tinted disc, no container; the SVG keeps `overflow="visible"` so nothing is clipped.
* **Idle motion (opt-in `animate`):** Every character carries its own motion signature `[archetype, amplitude, seconds, reaction]`, unique across the cast. Examples: Anakutty sways, Thavala hops, the buses rumble, boats rock, the Muthukuda swings, the Chenda beats. Each avatar's cycle offset is derived from its seed so walls of avatars never move in lockstep; open eyes blink on a seeded rhythm. All motion is pure CSS inside the SVG, scoped by instance id, honours `animation-play-state: var(--kv-play)` (host pages pause off-screen avatars) and is wrapped in `@media (prefers-reduced-motion: no-preference)`.
* **Interaction hooks:** Animated SVGs expose CSS custom properties so a host page can drive them without re-rendering: `--kv-gx` / `--kv-gy` move the pupils (gaze, in viewBox units), `--kv-lean` tilts the body (degrees), and adding class `kv-poke` to the `<svg>` plays the character's reaction (`jump`, `spin`, `shake`, `zoom`, `pop`).
* **Storybook Line-Boil Animation (Optional):** Toggle a subtle `240ms` stepped SVG displacement seed swap (`steps(1)`) or gentle eye blink to evoke hand-drawn animation. Respect `prefers-reduced-motion: reduce`.

## 4. Implementation Workflow

When asked to create or extend this system:

1. **Set up tokens first:** Define the warm paper, charcoal ink, Kerala pigment variables, and Slab + Mono + Script font pairings.
2. **Build the pure SVG generator module (`generateAvatar(seed, overrides)`):** Keep it zero-dependency and isomorphic (works in browser, React, SSR, and edge `/avatar/:seed` routes returning `image/svg+xml` or Base64/UTF-8 data URIs).
3. **Verify dual-scale clarity:** Always inspect generated characters at both hero scale (`200px+` unboxed) and badge scale (`48px`, `32px`, `20px`).
4. **Include export hooks:** Provide standalone `.svg` download and inline data-URI copy when building a workbench or editor UI.

## 5. Guardrails & Anti-Patterns

* **Cultural respect:** Abstract ritual and folk elements (Kathakali, Utsavam, Mukhathezhuthu) into affectionate, stylized folk-art motifs rather than depicting literal sacred deities for generic user profiles.
* **No SaaS cliché styling:** Reject neon accents, dark-mode glows, rounded glass cards behind mascots, and overly polished corporate vector gradients.
* **No SVG filter ID collisions:** Always scope `<filter id="ink-wobble-${uniqueId}">` when rendering multiple avatars on the same page (such as a specimen sheet or comment thread).
* **Keep paths hand-authored:** Avoid constructing characters purely from perfect circles and symmetric mirrors; introduce gentle organic asymmetry in curves and line endings.
