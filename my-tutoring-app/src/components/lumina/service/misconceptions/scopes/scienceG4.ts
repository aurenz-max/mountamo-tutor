/**
 * Grade 4 Science: which named misconceptions the diagnoser is offered for
 * each published subskill. A subskill that is not listed has none, and its
 * diagnosis stays free text.
 *
 * Ids are checked against __fixtures__/science-g4.subskills.json by
 * scienceScopes.test.ts.
 *
 * Not listed, because no wrong belief is at stake: naming sudden events
 * (SCI004-06-b).
 */
import type { MisconceptionScope } from '../types';

export const SCIENCE_G4: MisconceptionScope = {
  subject: 'SCIENCE',
  grade: '4',
  bySubskill: {
    // Energy
    'SCI001-01-a': ['speed.farther-is-faster', 'speed.longer-time-is-faster'],
    'SCI001-01-b': ['energy.weight-only', 'energy.only-in-living-things'],
    'SCI001-01-c': ['energy.weight-only'],
    'SCI001-02-a': ['collision.striker-keeps-everything', 'energy.gone-when-it-stops'],
    'SCI001-02-b': ['collision.bigger-always-wins', 'collision.striker-keeps-everything'],
    'SCI001-02-c': ['energy.weight-only', 'energy.speed-only'],
    'SCI001-03-a': ['energy.height-does-not-matter'],
    'SCI001-03-b': ['energy.still-has-none', 'energy.only-in-living-things'],
    'SCI001-03-c': ['energy.height-does-not-matter'],
    // Circuits, conversion, sources
    'SCI001-04-a': ['circuit.one-wire-enough', 'circuit.open-means-on'],
    'SCI001-04-b': ['circuit.bulb-uses-up-current', 'circuit.one-wire-enough'],
    'SCI001-04-c': ['energy.device-makes-it', 'energy.one-output-only'],
    'SCI001-05-a': ['energy.light-sound-carry-none'],
    'SCI001-05-b': ['energy.light-sound-carry-none'],
    'SCI001-05-c': ['energy.one-output-only', 'energy.device-makes-it'],
    'SCI001-06-a': ['resource.natural-means-endless'],
    'SCI001-06-b': ['resource.renewable-does-no-harm'],
    'SCI001-06-c': ['resource.electricity-is-a-source'],
    // Waves, light, information
    'SCI002-01-a': ['wave.amplitude-bottom-to-top', 'wave.height-spacing-swapped'],
    'SCI002-01-b': ['wave.wavelength-peak-to-trough', 'wave.height-spacing-swapped'],
    'SCI002-01-c': ['wave.height-spacing-swapped', 'wave.amplitude-bottom-to-top', 'wave.wavelength-peak-to-trough'],
    'SCI002-02-a': ['wave.height-spacing-swapped', 'wave.taller-is-faster'],
    'SCI002-02-b': ['sound.louder-is-higher', 'wave.water-travels-along'],
    'SCI002-02-c': ['wave.height-spacing-swapped'],
    'SCI002-03-a': ['light.goes-around-objects', 'shadow.toward-light', 'shadow.nearer-light-smaller'],
    'SCI002-03-b': ['light.only-mirrors-reflect', 'light.bounces-straight-back', 'light.eyes-send-out'],
    'SCI002-03-c': ['light.straw-really-bends', 'light.path-never-changes'],
    'SCI002-04-a': ['signal.no-agreement-needed', 'signal.sent-as-itself'],
    'SCI002-04-b': ['code.meaning-built-in'],
    'SCI002-04-c': ['signal.sent-as-itself'],
    'SCI002-05-a': ['wave.height-spacing-swapped', 'wave.taller-is-faster'],
    'SCI002-05-b': ['wave.longer-means-more-often', 'wave.height-spacing-swapped'],
    'SCI002-05-c': ['sound.louder-is-higher', 'wave.height-spacing-swapped'],
    // Structures, senses, brain
    'SCI003-01-a': ['adapt.good-everywhere', 'structure.same-part-same-job'],
    'SCI003-01-b': ['plant.food-from-soil', 'plant.leaves-drink', 'plant.flowers-fruit-for-people'],
    'SCI003-01-c': ['adapt.good-everywhere', 'structure.same-part-same-job'],
    'SCI003-02-a': ['organ.food-stays-in-stomach', 'organ.air-stays-in-lungs', 'organ.brain-only-thinks'],
    'SCI003-02-b': ['organ.food-stays-in-stomach', 'organ.air-stays-in-lungs', 'organ.brain-only-thinks'],
    'SCI003-02-c': ['organ.food-stays-in-stomach', 'organ.air-stays-in-lungs', 'organ.brain-only-thinks'],
    'SCI003-03-a': ['plant.food-from-soil', 'plant.leaves-drink'],
    'SCI003-03-b': ['plant.flowers-fruit-for-people'],
    'SCI003-03-c': ['adapt.good-everywhere', 'adapt.body-changes-on-need'],
    'SCI003-04-a': ['sense.no-visible-organ-no-sense'],
    'SCI003-04-b': ['sense.no-visible-organ-no-sense', 'sense.animals-sense-like-people'],
    'SCI003-04-c': ['sense.animals-sense-like-people'],
    'SCI003-05-a': ['sense.organ-acts-alone'],
    'SCI003-05-b': ['behavior.same-signal-same-response', 'behavior.human-reasons'],
    'SCI003-05-c': ['behavior.same-signal-same-response', 'sense.organ-acts-alone'],
    'SCI003-06-a': ['structure.same-part-same-job', 'structure.same-job-looks-same'],
    'SCI003-06-b': ['structure.same-job-looks-same'],
    'SCI003-06-c': ['adapt.good-everywhere'],
    // Weathering, erosion, layers
    'SCI004-01-a': ['ice.water-shrinks-freezing', 'land.only-sudden-events-change-it'],
    'SCI004-01-b': ['land.only-sudden-events-change-it'],
    'SCI004-01-c': ['rock.small-grains-always-small'],
    'SCI004-02-a': ['land.breaking-is-carrying', 'land.carried-soil-is-gone'],
    'SCI004-02-b': ['glacier.never-moves', 'land.only-sudden-events-change-it'],
    'SCI004-02-c': ['deposit.faster-drops-more', 'land.carried-soil-is-gone'],
    'SCI004-03-a': ['rock.top-layer-oldest', 'rock.layers-all-at-once'],
    'SCI004-03-b': ['fossil.place-never-changed', 'fossil.is-the-real-body'],
    'SCI004-03-c': ['rock.top-layer-oldest', 'rock.layers-all-at-once'],
    // Plates, maps, surface change
    'SCI004-04-a': ['plate.only-deep-down', 'plate.continents-float-on-sea'],
    'SCI004-04-b': ['land.features-placed-by-chance', 'land.always-been-there'],
    'SCI004-04-c': ['land.always-been-there'],
    'SCI004-05-a': ['contour.close-means-high', 'contour.lines-are-real-things'],
    'SCI004-05-b': ['contour.lines-are-real-things', 'map.drawn-from-the-side'],
    'SCI004-05-c': ['contour.close-means-high', 'contour.lines-are-real-things'],
    'SCI004-06-a': ['land.only-sudden-events-change-it', 'land.always-been-there'],
    'SCI004-06-c': ['land.changes-in-a-lifetime'],
    // Resources, hazards, human impact
    'SCI005-01-a': ['resource.oil-is-dinosaurs', 'resource.natural-means-endless'],
    'SCI005-01-b': ['resource.natural-means-endless'],
    'SCI005-01-c': ['resource.renewable-does-no-harm'],
    'SCI005-02-a': ['hazard.all-from-weather'],
    'SCI005-02-b': ['hazard.over-when-it-stops'],
    'SCI005-02-c': ['hazard.protection-is-total', 'hazard.nothing-helps'],
    'SCI005-03-a': ['impact.stays-where-it-happens'],
    'SCI005-03-b': ['impact.only-what-is-seen', 'impact.stays-where-it-happens'],
    'SCI005-03-c': ['impact.stays-where-it-happens', 'impact.only-what-is-seen'],
    'SCI005-04-a': ['conserve.only-recycling'],
    'SCI005-04-b': ['design.one-feature-decides', 'conserve.natural-waste-vanishes'],
    'SCI005-04-c': ['resource.renewable-cannot-run-short'],
    'SCI005-05-a': ['resource.natural-means-endless'],
    'SCI005-05-b': ['resource.factory-things-not-natural'],
    'SCI005-05-c': ['resource.natural-means-endless', 'resource.renewable-cannot-run-short'],
  },
};
