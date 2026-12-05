# Contributing

Thanks for wanting to add to the village. Keralavatar stays small on purpose: one file, no dependencies, and output that never changes for a seed.

## Setup

```bash
npm test          # must stay green
npm run serve     # specimen sheet at http://localhost:5178
```

## Adding a character

1. Read `skills/naadan-townies/SKILL.md` for the style: gouache shapes, a charcoal line, warm tokens only, no gradients, no circle crops.
2. Add a `def('<id>', { … })` in `src/keralavatar.js` with its collection, palettes (skill tokens only), face anchors and `draw()` parts.
3. Give it a motion signature in `MOTION_OF` (it must be unique), and tag 2–3 parts with `rig()` so they move on their own pivots.
4. Check it in the specimen sheet at hero size and as 48, 32 and 20 px badges.
5. Run `npm test`, then `npm run assets` to refresh the README artwork.

## Changing existing output

Anything that changes the SVG for an existing seed is a breaking change: the golden snapshot test will fail. If it's intentional, bump `GEN` and the major version, delete `test/golden.json`, rerun the tests to write a new snapshot, and note it in `CHANGELOG.md`.

## Pull requests

Keep them focused, describe what changed visually, and attach a before/after screenshot for art changes.
