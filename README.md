<p align="center">
  <img src="assets/banner.svg" alt="Keralavatar: seven hand-inked Kerala storybook characters (a coconut palm, a baby elephant, a glass of tea, a kathakali face, an autorickshaw, a pulikali tiger and a snake boat) standing on an ink line" width="100%">
</p>

<p align="center">
  <b>Any string in. The same hand-inked Kerala storybook character out, every time.</b><br>
  Deterministic SVG avatars in charcoal ink over off-register gouache. One file, zero dependencies.
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#the-cast">The cast</a> ·
  <a href="#for-ai-coding-agents-skills">Agent skills</a> ·
  <a href="#api">API</a> ·
  <a href="https://jodave911.github.io/keralavatar/"><b>Live site ↗</b></a>
</p>

<p align="center">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-1C1C1C?style=flat-square">
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-739166?style=flat-square">
  <img alt="34 characters" src="https://img.shields.io/badge/characters-34-D96236?style=flat-square">
  <img alt="runs everywhere" src="https://img.shields.io/badge/runs-browser%20·%20node%20·%20edge-768B9E?style=flat-square">
</p>

---

Give it a username, an email or a user id and you get back one of 34 *naadan* characters: a baby elephant, a glass of chaya, a KSRTC bus, a kathakali face. Each comes with its own palette, expression, prop and little spot marks. The same seed always draws the same face, at every size, on every machine, so you never store an image.

<p align="center"><img src="assets/same-seed.svg" alt="Four seeds, each drawn as a large avatar and as 48, 32 and 20 pixel badges: anu.krishnan is a pearl spot fish, rahul@example.com a portrait with curls, meera_1997 a frog under a leaf, user-48213 a glass of black tea" width="100%"></p>

## Install

```bash
npm i keralavatar
```

Or skip installing entirely:

```bash
npx keralavatar "anu.krishnan" > anu.svg
```

Or import it from a CDN in a plain HTML page:

```html
<script type="module">
  import { generateAvatar } from 'https://cdn.jsdelivr.net/npm/keralavatar/src/keralavatar.js';
  document.querySelector('#me').innerHTML = generateAvatar('anu.krishnan', { size: 64 }).svg;
</script>
```

## Use it

```js
import { generateAvatar } from 'keralavatar';

const { svg, uri, traits } = generateAvatar('anu.krishnan', { size: 96 });

img.src = uri;           // data URI, ready for <img>
el.innerHTML = svg;      // or inline the SVG
traits.name;             // "Karimeen"
traits.ml;               // "കരിമീൻ"
```

<details>
<summary><b>React</b></summary>

```jsx
import { generateAvatar } from 'keralavatar';
import { useMemo } from 'react';

export function Avatar({ seed, size = 40 }) {
  const { uri, traits } = useMemo(() => generateAvatar(seed, { size }), [seed, size]);
  return <img src={uri} width={size} height={size} alt={traits.name} />;
}
```
</details>

<details>
<summary><b>An <code>/avatar/&lt;seed&gt;.svg</code> route</b></summary>

```js
import { generateAvatar, parseQuery } from 'keralavatar';

app.get('/avatar/:seed.svg', (req, res) => {
  const { svg } = generateAvatar(req.params.seed, parseQuery(req.url.split('?')[1]));
  res.type('image/svg+xml')
     .set('Cache-Control', 'public, max-age=31536000, immutable')  // output never changes for a seed
     .send(svg);
});
```

`/avatar/anu.svg?size=64&animate=true&character=chaya` works out of the box.
</details>

<details>
<summary><b>Command line</b></summary>

```bash
npx keralavatar "anu.krishnan"                          # SVG to stdout
npx keralavatar "anu.krishnan" --size=128 -o anu.svg    # to a file
npx keralavatar "anu.krishnan" --animate --label        # moving, with a hand-lettered name
npx keralavatar "anu.krishnan" --character=anakutty     # pin any trait
npx keralavatar "anu.krishnan" --json                   # just the traits
npx keralavatar --list                                  # every character, expression, prop
npx keralavatar --sheet ./avatars                       # the whole cast, hero + badge
```
</details>

## The cast

Thirty-four characters in five collections, each drawn as gouache shapes with a charcoal line laid slightly off-register, like a hand-pulled print.

<p align="center">
  <img src="assets/cast-naadan-fauna.svg" alt="Naadan fauna: Anakutty the baby elephant, Vezhambal the hornbill, Malayannan the giant squirrel, Karimeen the pearl spot fish, Thavala the frog, Thathamma the parrot, Minnaminni the firefly, Naadan Poocha the cat" width="100%">
  <img src="assets/cast-chayakkada.svg" alt="Chayakkada: Chaya, Kattan, Pazhampori, Parippuvada, Karikku, Puttu Kutty, Kindi, Meen Chatti" width="100%">
  <img src="assets/cast-naadan-transit.svg" alt="Naadan transit: Kettuvallam the houseboat, Anavandi the KSRTC bus, the Auto, Chundan Vallam the snake boat, Odu Veedu the tiled house, Thengu the coconut palm" width="100%">
  <img src="assets/cast-storybook-utsavam.svg" alt="Storybook utsavam: Pulikali, Kummatti, Maveli, Chenda, Muthukuda, Kathakali Spot" width="100%">
  <img src="assets/cast-malabar-portraits.svg" alt="Malabar portraits: Churul, Kondakettu, Meesha, Mudi, Pinnal, Kannada" width="100%">
</p>

About one seed in twenty is **rare**: a glowing firefly, a meter-chaya mid-pour, or a golden kanikkonna sprig.

### Layers

On top of the character, every seed also picks an expression, a prop, a spot mark and a palette. You can pin any of them and leave the rest to the hash.

<p align="center"><img src="assets/layers.svg" alt="The baby elephant in five expressions (cozy squint, wide-eyed, blinking, sleepy chill, cheerful grin), and a tender coconut wearing seven props (headband, nettipattam, chethi flower, jasmine string, wire glasses, palm-leaf umbrella, kasavu ribbon)" width="100%"></p>

### Motion

Pass `animate: true` and each character comes alive in its own way. The elephant flaps its ears and swings its trunk, steam curls off the chaya, the bus wipers sweep, the drumsticks lift and strike. Eyes blink, parts trail the body a beat behind, and a click plays a short reaction. All of it is plain CSS inside the SVG, scoped to that avatar, and it stays perfectly still for anyone who has asked their system for reduced motion.

| Hook (on the `<svg>`) | What it does |
|---|---|
| `--kv-gx`, `--kv-gy` | eyes look toward a point (about ±3) |
| `--kv-lean` | body leans, in degrees (about ±5) |
| `--kv-play: paused` | freezes everything, handy for off-screen avatars |
| class `kv-poke` | plays the 300 ms click reaction |

The [specimen sheet](https://jodave911.github.io/keralavatar/) wires these up: the big avatar watches your pointer and reacts when you click it.

## For AI coding agents (skills)

This repo ships two [Agent Skills](https://skills.sh) that work in Claude Code, Cursor, Codex and about 70 other agents:

| Skill | Teaches your agent to… |
|---|---|
| **`keralavatar`** | drop Keralavatar into an app: profile pictures, comment threads, an avatar route, animation hooks |
| **`naadan-townies`** | design new characters in this style and build warm, print-inspired avatar UIs |

```bash
npx skills add jodave911/keralavatar                         # pick from the list
npx skills add jodave911/keralavatar --skill keralavatar     # just one
npx skills add jodave911/keralavatar --skill '*' -a claude-code
```

Then ask your agent something like *"give every user in the comments a Keralavatar"*.

## API

```ts
generateAvatar(seed: string, options?: Options): { svg: string; uri: string; traits: Traits }
traitsFor(seed: string, pins?: Pins): Traits          // traits only, no drawing
toDataUri(svg: string, { base64?: boolean }): string
parseQuery(search: string): Options                   // '?size=64&animate=true' → options
```

| Option | Default | |
|---|---|---|
| `size` | `200` | Pixels. At **48 or less** it draws a badge: bolder lines, no filters, no fine detail. |
| `animate` | `false` | Idle motion, moving parts, blinking and the interaction hooks above. |
| `label` | `false` | Hand-lettered name under the character. |
| `boil` | `false` | A jittery hand-drawn line boil. |
| `grain` | `true` | Paper grain on the gouache layer. |
| `background` | `'none'` | `circle`, `squircle` and `square` exist, but the characters are designed to float free. |
| `id` | hashed | Set it when the same seed appears twice on one page. |
| `title` | name | Accessible name. |
| `character`, `collection`, `expression`, `prop`, `spot`, `palette` | hashed | Pin a trait. Everything else stays seeded. |

Also exported: `CAST`, `COLLECTIONS`, `EXPRESSIONS`, `PROPS`, `SPOTS`, `TOKENS`, `MOTIONS`, `REACTIONS`, `RIGS`, `VERSION`, `GEN`, `fnv1a`, `normalizeSeed`.

## How it works

1. **Seed → traits.** The seed is normalised (NFC, trimmed, lower-cased) and hashed with FNV-1a. Each trait has its own salted hash, so pinning one trait never reshuffles the others.
2. **Character → parts.** Each character is a short list of hand-drawn paths: gouache shapes and ink lines. Expression, prop and spot marks are layered on top.
3. **Two layers, off-register.** Gouache fills are nudged a couple of units off the ink and grained. The charcoal ink sits on top with a faint wobble filter.
4. **Occlusion.** Nested masks hide the ink lines of whatever sits behind an opaque shape, the way paint covers pencil.
5. **Optical framing.** Every character is framed by its real ink bounds, so a tall palm and a round fritter both sit with the same breathing room.
6. **Versioned.** Output is frozen per `GEN`. A golden snapshot test keeps it that way.

## Develop

```bash
npm test              # 12 checks: determinism, valid SVG at every size, badge rules, ids, motion, golden snapshot
npm run serve         # specimen sheet at http://localhost:5178, plus /avatar/<seed>.svg
npm run assets        # rebuild the README artwork in assets/
```

New characters are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and the `naadan-townies` skill for the style rules.

## Credits

Inspired by the seed-hashed simplicity of [Blobatar](https://blobatar.dev). The art draws on Kerala's everyday visual culture: chayakkada counters, KSRTC buses, Onam's pulikali and Maveli, kathakali chutti, and the monsoon.

## Author

Made by **Joshua David Zoe**.

<p>
  <a href="https://github.com/jodave911"><img alt="GitHub: jodave911" src="https://img.shields.io/badge/GitHub-jodave911-1C1C1C?style=flat-square&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/joshua-david-zoe/"><img alt="LinkedIn: Joshua David Zoe" src="https://img.shields.io/badge/LinkedIn-Joshua%20David%20Zoe-768B9E?style=flat-square&logo=linkedin&logoColor=white"></a>
  <a href="mailto:joshuadavidzoe.work@gmail.com"><img alt="Email: joshuadavidzoe.work@gmail.com" src="https://img.shields.io/badge/Email-joshuadavidzoe.work%40gmail.com-D96236?style=flat-square&logo=gmail&logoColor=white"></a>
</p>

Ideas, new characters or just a hello: open an issue or write to [joshuadavidzoe.work@gmail.com](mailto:joshuadavidzoe.work@gmail.com).

## Licence

[MIT](LICENSE). Use it, change it, ship it.
