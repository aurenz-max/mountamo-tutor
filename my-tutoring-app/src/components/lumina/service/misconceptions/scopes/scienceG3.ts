/**
 * Grade 3 Science: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Ids are checked against __fixtures__/science-g3.subskills.json by
 * scienceScopes.test.ts.
 *
 * Not listed, because no wrong belief is at stake: push strength and motion
 * (SCI001-02-b), labelling and extending motion patterns (SCI001-04-a, -b),
 * ordering mammal stages (SCI002-01-c), recording weather (SCI004-01-a) and
 * the steps of hazard formation (SCI004-04-c).
 */
import type { MisconceptionScope } from '../types';

export const SCIENCE_G3: MisconceptionScope = {
  subject: 'SCIENCE',
  grade: '3',
  bySubskill: {
    // Forces and motion
    'SCI001-01-a': ['force.motion-needs-forward-force', 'force.still-means-no-force'],
    'SCI001-01-b': ['force.still-means-no-force', 'force.bigger-one-wins'],
    'SCI001-01-c': ['force.opposite-pushes-add', 'force.bigger-one-wins'],
    'SCI001-02-a': ['force.only-starts-motion'],
    'SCI001-02-c': ['friction.smooth-has-none'],
    'SCI001-03-a': ['gravity.misses-light-things', 'gravity.only-while-falling'],
    'SCI001-03-b': ['fall.heavier-faster', 'gravity.misses-light-things'],
    'SCI001-03-c': ['fall.steady-speed'],
    'SCI001-04-c': ['speed.ahead-is-faster'],
    // Magnets and static electricity
    'SCI001-05-a': ['magnet.all-metals'],
    'SCI001-05-b': ['force.needs-touch'],
    'SCI001-05-c': ['magnet.full-pull-then-none'],
    'SCI001-06-a': ['magnet.always-attract', 'magnet.same-poles-attract'],
    'SCI001-06-b': ['static.is-magnetism', 'force.needs-touch'],
    'SCI001-06-c': ['static.is-magnetism', 'magnet.all-metals'],
    // Life cycles
    'SCI002-01-a': ['lifecycle.line-not-loop', 'plant.fruit-not-from-flower', 'pollen.same-as-seed'],
    'SCI002-01-b': ['lifecycle.pupa-is-dead', 'lifecycle.stages-are-different-animals'],
    'SCI002-02-a': ['living.only-things-that-move', 'lifecycle.line-not-loop'],
    'SCI002-02-b': ['lifecycle.young-are-small-adults', 'lifecycle.stages-are-different-animals'],
    'SCI002-02-c': ['lifecycle.only-birds-lay-eggs', 'seed.not-living'],
    // Traits
    'SCI002-03-a': ['heredity.young-must-match', 'heredity.one-parent-only', 'heredity.changes-in-life-passed-on'],
    'SCI002-03-b': ['species.difference-means-other-kind'],
    'SCI002-03-c': ['heredity.only-animals', 'heredity.always-halfway'],
    'SCI002-04-a': ['heredity.changes-in-life-passed-on', 'behavior.all-learned'],
    'SCI002-04-b': ['behavior.all-learned', 'behavior.all-inborn'],
    'SCI002-04-c': ['behavior.all-inborn'],
    'SCI002-05-a': ['heredity.environment-changes-nothing'],
    'SCI002-05-b': ['adapt.body-changes-on-need', 'heredity.environment-changes-nothing'],
    'SCI002-05-c': ['adapt.good-everywhere', 'adapt.body-changes-on-need'],
    // Food webs, habitats, adaptation
    'SCI003-01-a': ['chain.ordered-by-size'],
    'SCI003-01-b': ['plant.food-from-soil'],
    'SCI003-01-c': ['chain.arrow-points-to-food'],
    'SCI003-02-a': ['habitat.picked-by-liking', 'habitat.harsh-means-empty'],
    'SCI003-02-b': ['needs.same-for-all', 'needs.air-left-out'],
    'SCI003-02-c': ['web.only-the-eater-is-affected', 'web.predators-do-harm'],
    'SCI003-03-a': ['habitat.change-hits-all-alike', 'habitat.can-always-move'],
    'SCI003-03-b': ['habitat.change-hits-all-alike'],
    'SCI003-03-c': ['habitat.change-hits-all-alike', 'habitat.can-always-move', 'adapt.body-changes-on-need'],
    'SCI003-04-a': ['adapt.good-everywhere', 'adapt.body-changes-on-need'],
    'SCI003-04-b': ['adapt.only-animals', 'adapt.good-everywhere'],
    'SCI003-04-c': ['adapt.body-changes-on-need', 'select.strongest-survive', 'select.survivors-change-nothing'],
    // Fossils and decomposers
    'SCI003-05-a': ['fossil.place-never-changed'],
    'SCI003-05-b': ['fossil.all-lived-together'],
    'SCI003-05-c': ['fossil.place-never-changed'],
    'SCI003-06-a': ['decompose.fungi-are-plants'],
    'SCI003-06-b': ['decompose.rots-to-nothing'],
    'SCI003-06-c': ['decompose.rots-to-nothing'],
    // Weather, climate, hazards
    'SCI004-01-b': ['weather.one-day-is-typical'],
    'SCI004-01-c': ['weather.one-day-is-typical'],
    'SCI004-02-a': ['season.summer-is-closer', 'season.same-everywhere'],
    'SCI004-02-b': ['season.daylight-never-changes'],
    'SCI004-02-c': ['weather.season-decides-every-day'],
    'SCI004-03-a': ['climate.same-as-weather'],
    'SCI004-03-b': ['climate.dry-means-hot'],
    'SCI004-03-c': ['climate.equator-is-closer'],
    'SCI004-04-a': ['hazard.storms-are-all-one'],
    'SCI004-04-b': ['hazard.no-danger-until-seen'],
    'SCI004-05-a': ['hazard.protection-is-total', 'build.heavier-is-stronger'],
    'SCI004-05-b': ['build.heavier-is-stronger', 'hazard.protection-is-total'],
    'SCI004-05-c': ['test.failure-means-useless', 'test.change-many-at-once'],
    // Engineering design
    'SCI005-01-a': ['design.solution-as-problem'],
    'SCI005-01-b': ['design.good-is-a-criterion'],
    'SCI005-01-c': ['design.limits-are-optional'],
    'SCI005-02-a': ['design.picture-not-plan'],
    'SCI005-02-b': ['design.only-one-answer'],
    'SCI005-02-c': ['design.picture-not-plan'],
    'SCI005-03-a': ['design.looks-decide', 'design.one-feature-decides'],
    'SCI005-03-b': ['design.best-has-no-weakness'],
    'SCI005-03-c': ['design.looks-decide', 'design.one-feature-decides'],
    'SCI005-04-a': ['test.change-many-at-once'],
    'SCI005-04-b': ['test.expected-beats-result'],
    'SCI005-04-c': ['test.failure-means-useless', 'test.change-many-at-once'],
  },
};
