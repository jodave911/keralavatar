---
name: keralavatar
description: Add Keralavatar avatars to an app, site, README or CLI workflow. Keralavatar turns any string (username, email, id) into the same hand-inked Kerala storybook SVG character every time, with zero dependencies. Use when a project needs default profile pictures, user avatars, placeholder identicons, comment-thread faces, animated mascots, or an /avatar/<seed>.svg route, and the user wants Keralavatar or a warm, illustrated, non-generic avatar style.
---

# Keralavatar: using the avatars

Keralavatar is a deterministic avatar library: `generateAvatar(seed)` always returns the same SVG for the same seed. It is one ES module with no dependencies and runs in browsers, Node 18+, Deno, Bun and edge runtimes.

For *designing new characters* or extending the art style, use the companion `naadan-townies` skill instead.

## Install

```bash
npm i keralavatar                    # library
npx keralavatar "anu.krishnan" > anu.svg   # one-off from the command line
```

No build step? Import it straight from a CDN:

```html
<script type="module">
  import { generateAvatar } from 'https://cdn.jsdelivr.net/npm/keralavatar/src/keralavatar.js';
  document.querySelector('#me').innerHTML = generateAvatar('anu.krishnan', { size: 64 }).svg;
</script>
```

## Core API

```js
import { generateAvatar, traitsFor, toDataUri, parseQuery } from 'keralavatar';

const { svg, uri, traits } = generateAvatar('anu.krishnan', { size: 96 });
// svg    → '<svg …>…</svg>' string
// uri    → 'data:image/svg+xml;…' for <img src> or CSS background
// traits → { character, name, ml, collection, expression, prop, spot, palette, rare, … }
```

The seed is normalised (NFC, trimmed, lower-cased), so `"  Anu "` and `"anu"` give the same face. Use a stable id: a username or user id, not a display name that changes.

### Options

| option | default | notes |
|---|---|---|
| `size` | `200` | Pixels. At 48 or smaller it switches to **badge mode**: thicker lines, no filters, no fine details. |
| `animate` | `false` | Adds idle motion, blinking, moving parts and hooks for gaze and poke (see below). |
| `label` | `false` | Hand-lettered name under the character (hero sizes only). |
| `boil` | `false` | Hand-drawn "line boil" wobble. |
| `grain` | `true` | Paper-grain filter on the colour layer. |
| `background` | `'none'` | `none`, `circle`, `squircle`, `square`. **Keep `none`**: the characters are designed to float free, uncropped. |
| `id` | hashed | Set a unique id when the *same seed* appears twice on one page. |
| `title` | character name | Accessible name (`<title>` and `aria-label`). |
| pins | hashed | `character`, `collection`, `expression`, `prop`, `spot`, `palette` (index) force a trait while everything else stays seeded. |

Valid values are exported as `CAST`, `COLLECTIONS`, `EXPRESSIONS`, `PROPS`, `SPOTS`, `BACKGROUNDS`.

## Recipes

**React**

```jsx
import { generateAvatar } from 'keralavatar';
import { useMemo } from 'react';

export function Avatar({ seed, size = 40 }) {
  const { uri, traits } = useMemo(() => generateAvatar(seed, { size }), [seed, size]);
  return <img src={uri} width={size} height={size} alt={traits.name} />;
}
```

Use `<img src={uri}>` for lists and comment threads (cheap, isolated). Use inline `svg` (`dangerouslySetInnerHTML`) only when you need animation hooks.

**Server route** (`/avatar/<seed>.svg?size=64`)

```js
import { generateAvatar, parseQuery } from 'keralavatar';

app.get('/avatar/:seed.svg', (req, res) => {
  const { svg } = generateAvatar(req.params.seed, parseQuery(req.url.split('?')[1]));
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=31536000, immutable').send(svg);
});
```

Output never changes for a given seed and options within a `GEN`, so cache it forever.

**Command line**

```bash
npx keralavatar "anu.krishnan" --size=128 --animate > anu.svg
npx keralavatar --list                 # every character id
npx keralavatar --sheet ./avatars      # the whole cast into a folder
```

## Animation (`animate: true`)

The SVG brings its own scoped CSS. Each character has a signature idle, 2–3 parts that move on their own (ears, tails, steam, lids, oars), blinking eyes, and a reaction. All of it sits behind `prefers-reduced-motion: no-preference`, so it stays still for users who ask for less motion.

Hooks you can drive from your page, set on the `<svg>` element:

| hook | effect |
|---|---|
| `--kv-gx`, `--kv-gy` (numbers, user units, about ±3) | eyes look in that direction |
| `--kv-lean` (degrees, about ±5) | body leans |
| `--kv-play: paused` | pause everything (use an IntersectionObserver for off-screen avatars) |
| class `kv-poke` | plays the 300 ms click reaction; remove it after about 350 ms |

```js
svg.classList.remove('kv-poke'); void svg.getBoundingClientRect(); svg.classList.add('kv-poke');
setTimeout(() => svg.classList.remove('kv-poke'), 360);
```

If a page animates many avatars for more than five seconds, give users a pause control. Setting `animation-play-state: paused` on `svg *` is enough.

## Rules

- Never crop the characters into circles or boxes, and don't add tinted discs behind them. They float free on the page. Leave a little breathing room; the viewBox is already optically framed.
- Lay avatars out on an 8px spacing scale. Good badge sizes are 20, 32 and 48; hero sizes are 96 to 240.
- Always give an accessible name: the default `<title>` is the character's name, or pass `title`.
- Don't hand-edit the generated SVG. Pin traits through options instead, so output stays deterministic.
