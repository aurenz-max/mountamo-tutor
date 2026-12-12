/**
 * Grade 2 Science: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Ids are checked against __fixtures__/science-g2.subskills.json by
 * scienceScopes.test.ts.
 *
 * Not listed, because no wrong belief is at stake: naming material properties
 * (SCI001-01-b) and ordering build steps (SCI004-03-a).
 */
import type { MisconceptionScope } from '../types';

export const SCIENCE_G2: MisconceptionScope = {
  subject: 'SCIENCE',
  grade: '2',
  bySubskill: {
    // Matter and materials
    'SCI001-01-a': ['matter.gas-is-nothing', 'matter.solid-means-hard', 'matter.liquid-means-watery'],
    'SCI001-01-c': ['magnet.all-metals', 'float.heavy-sinks'],
    'SCI001-02-a': ['build.heavier-is-stronger'],
    'SCI001-02-b': ['material.strongest-is-best', 'material.usual-is-right'],
    'SCI001-03-a': ['change.new-look-is-new-stuff', 'change.melting-is-dissolving', 'change.only-water-freezes'],
    'SCI001-03-b': ['change.only-water-freezes'],
    'SCI001-04-a': ['change.new-look-is-new-stuff', 'matter.unseen-is-gone'],
    'SCI001-04-b': ['change.cooling-undoes-any-heating'],
    // Plants, animals, habitats
    'SCI002-01-a': ['plant.food-from-soil', 'needs.air-left-out', 'plant.light-optional'],
    'SCI002-01-b': ['needs.people-must-provide'],
    'SCI002-01-c': ['plant.light-optional', 'plant.more-is-better'],
    'SCI002-02-a': ['plant.fruit-not-from-flower'],
    'SCI002-02-b': ['pollen.same-as-seed', 'pollen.helped-on-purpose', 'plant.flowers-fruit-for-people'],
    'SCI002-03-a': ['habitat.only-animals-count', 'habitat.picked-by-liking'],
    'SCI002-03-b': ['habitat.harsh-means-empty', 'habitat.picked-by-liking'],
    'SCI002-04-a': ['adapt.good-everywhere', 'adapt.body-changes-on-need'],
    'SCI002-04-b': ['web.linked-only-by-eating'],
    // Land and water
    'SCI003-01-a': ['land.only-sudden-events-change-it', 'land.carried-soil-is-gone'],
    'SCI003-01-b': ['land.only-sudden-events-change-it', 'land.carried-soil-is-gone'],
    'SCI003-01-c': ['erosion.wall-always-best'],
    'SCI003-02-a': ['map.drawn-from-the-side', 'map.island-floats'],
    'SCI003-02-b': ['water.ice-does-not-count', 'water.none-underground'],
    'SCI003-03-a': ['land.only-sudden-events-change-it', 'land.always-been-there'],
    'SCI003-03-b': ['land.changes-in-a-lifetime'],
    // Design and testing
    'SCI004-01-a': ['design.picture-not-plan'],
    'SCI004-01-b': ['build.base-does-not-matter'],
    'SCI004-01-c': ['build.heavier-is-stronger'],
    'SCI004-02-a': ['build.more-sides-stronger', 'build.heavier-is-stronger'],
    'SCI004-02-b': ['design.looks-decide', 'build.heavier-is-stronger'],
  },
};
