/**
 * Grade 1 Science: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Ids are checked against __fixtures__/science-g1.subskills.json by
 * scienceScopes.test.ts.
 *
 * Not listed, because no wrong belief is at stake: naming parts or phases,
 * matching devices to purposes, loud-or-quiet prediction (SCI001-01-c),
 * biomimicry (SCI002-04), sorting litters, day/night sorting and sequencing
 * (SCI003-02-b to -d), moon names, constellation finding, season ordering,
 * operating construction machines (SCI005-02) and ordering build steps.
 */
import type { MisconceptionScope } from '../types';

export const SCIENCE_G1: MisconceptionScope = {
  subject: 'SCIENCE',
  grade: '1',
  bySubskill: {
    // Vibrations and sound
    'SCI001-01-a': ['sound.no-movement-needed'],
    'SCI001-01-b': ['sound.no-movement-needed', 'wave.height-spacing-swapped'],
    'SCI001-01-d': ['sound.no-movement-needed'],
    'SCI001-02-a': ['sound.louder-is-higher', 'wave.height-spacing-swapped'],
    'SCI001-02-b': ['sound.louder-is-higher', 'wave.height-spacing-swapped'],
    'SCI001-02-c': ['sound.louder-is-higher'],
    'SCI001-02-d': ['sound.louder-is-higher'],
    'SCI001-03-a': ['sound.only-through-air'],
    'SCI001-03-b': ['sound.only-through-air'],
    'SCI001-03-c': ['sound.same-at-any-distance'],
    // Light, materials, shadows
    'SCI001-04-a': ['light.eyes-get-used-to-dark'],
    'SCI001-04-b': ['light.bright-means-source'],
    'SCI001-04-c': ['light.bright-means-source'],
    'SCI001-04-d': ['light.eyes-get-used-to-dark'],
    'SCI001-05-a': ['light.some-light-means-transparent', 'light.thin-lets-light-through'],
    'SCI001-05-b': ['light.some-light-means-transparent', 'light.thin-lets-light-through'],
    'SCI001-05-c': ['shadow.always-dark', 'light.thin-lets-light-through'],
    'SCI001-06-a': ['shadow.part-of-object'],
    'SCI001-06-b': ['shadow.one-shape-per-object'],
    'SCI001-06-c': ['shadow.size-fixed', 'shadow.nearer-light-smaller'],
    'SCI001-06-d': ['shadow.toward-light'],
    // Signals
    'SCI001-07-c': ['signal.no-agreement-needed', 'signal.stronger-always-better'],
    'SCI001-07-d': ['signal.stronger-always-better'],
    // Body parts and survival
    'SCI002-01-c': ['structure.same-part-same-job', 'structure.same-job-looks-same'],
    'SCI002-02-b': ['plant.food-from-soil', 'plant.flowers-fruit-for-people'],
    'SCI002-02-c': ['structure.same-job-looks-same'],
    'SCI002-03-a': ['adapt.good-everywhere', 'adapt.body-changes-on-need'],
    'SCI002-03-b': ['adapt.good-everywhere', 'adapt.only-animals'],
    'SCI002-03-c': ['habitat.picked-by-liking', 'adapt.body-changes-on-need'],
    'SCI002-05-a': ['young.every-parent-raises', 'behavior.human-reasons'],
    'SCI002-05-b': ['behavior.human-reasons'],
    'SCI002-05-c': ['behavior.human-reasons'],
    // Parents, young, siblings
    'SCI002-06-a': ['heredity.young-must-match'],
    'SCI002-06-b': ['heredity.young-must-match', 'heredity.changes-in-life-passed-on'],
    'SCI002-06-c': ['heredity.young-must-match'],
    'SCI002-07-a': ['heredity.young-must-match'],
    'SCI002-07-b': ['heredity.only-animals', 'heredity.young-must-match'],
    'SCI002-07-c': ['heredity.young-must-match'],
    'SCI002-08-a': ['heredity.siblings-identical'],
    'SCI002-08-b': ['heredity.siblings-identical'],
    // Needs and groups
    'SCI002-09-a': ['needs.people-must-provide', 'needs.air-left-out'],
    'SCI002-09-b': ['plant.food-from-soil', 'needs.air-left-out'],
    'SCI002-09-c': ['plant.light-optional', 'plant.more-is-better', 'needs.air-left-out'],
    'SCI002-09-d': ['habitat.picked-by-liking', 'needs.same-for-all'],
    'SCI002-10-a': ['classify.by-where-or-how-it-moves', 'classify.one-feature-is-enough'],
    'SCI002-10-b': ['classify.one-feature-is-enough'],
    'SCI002-10-c': ['classify.by-where-or-how-it-moves', 'classify.one-feature-is-enough'],
    // Sun, moon, stars, daylight
    'SCI003-01-a': ['sky.sun-goes-up-and-back'],
    'SCI003-01-b': ['sky.sun-goes-up-and-back'],
    'SCI003-01-c': ['sky.sun-circles-earth', 'sky.sun-goes-up-and-back'],
    'SCI003-01-d': ['sky.sun-goes-up-and-back'],
    'SCI003-02-a': ['sky.sun-circles-earth', 'sky.sun-gets-covered'],
    'SCI003-03-a': ['moon.really-changes-shape', 'moon.something-covers-it'],
    'SCI003-03-c': ['moon.starts-over-after-full'],
    'SCI003-03-d': ['moon.starts-over-after-full'],
    'SCI003-04-a': ['star.gone-by-day'],
    'SCI003-04-b': ['star.never-moves'],
    'SCI003-04-d': ['star.same-all-year'],
    'SCI003-05-a': ['season.daylight-never-changes'],
    'SCI003-05-b': ['season.daylight-never-changes', 'season.sun-path-same-height'],
    'SCI003-05-d': ['season.daylight-never-changes'],
    // Machines and building
    'SCI005-01-a': ['lever.heavier-side-always-down'],
    'SCI005-01-b': ['machine.makes-load-lighter'],
    'SCI005-01-c': ['ramp.short-is-easier', 'machine.makes-load-lighter'],
    'SCI005-01-d': ['wheel.small-is-easier'],
    'SCI005-03-a': ['build.heavier-is-stronger'],
    'SCI005-03-b': ['build.base-does-not-matter'],
    'SCI005-03-c': ['build.more-sides-stronger'],
    'SCI005-03-d': ['build.ground-does-not-matter'],
    'SCI005-04-b': ['gear.all-turn-same-way', 'gear.bigger-turns-faster'],
    'SCI005-04-c': ['map.drawn-from-the-side'],
  },
};
