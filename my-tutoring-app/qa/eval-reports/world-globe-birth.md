# Birth certificate: world-globe (2026-12-24)

A native primitive, asked for by the user (not a canvas): world, continent, country and state geography on a real globe.

- **Map:** Natural Earth 1:50m outlines and NASA's Blue Marble, both public domain. `scripts/globe/build-atlas.mjs` writes `globe/atlas.json` (344 places, 297 asked) and `globe/shapes.json`, and records every change to the source and why. Disputed places are drawn and named when tapped, never asked for.
- **Modes:** find_place, true_size (spoken or tapped), place_piece, name_place (spoken), mystery_place, fly_in, neighbors. Betas -1.0 to 2.0, not calibrated.
- **Teaching:** easy and medium sessions open with a tour of the places about to be asked. Every right answer flies to the place and shows one checked fact.
- **Generator:** code owns every ask and key. The model picks the region, writes facts and clues; a second call that never sees the answers guesses each riddle and judges each sentence, and what fails is replaced by a fact read off the map.
- **Tutor:** boss card, seven in-item levers, spoken misses. No live session has been run.

## Verification

- 21 real generations (kindergarten to grade 6, continents, countries, regions, US states, Canadian provinces). With no network it still builds a playable session from map facts.
- All seven modes played in Chrome through the offline lever bench: drag, tap, tour, wrong and right answers.
- `test:primitive`, `globeModel.test.ts`, `WorldGlobe.workspace.test.tsx`, `typecheck:lumina`.

## Owed

| Check | Why |
|---|---|
| Live tutor drive (user): `cd backend/tests/tutor_live && python run_live_runtime.py --primitive world-globe --mode name_place` | Whether a spoken place name is heard and judged well, and how the tour sounds |
| A child playing on a tablet | Finger size of small countries, spin feel |
