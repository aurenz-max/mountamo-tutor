import { describe, expect, it } from 'vitest';
import { LIVE_ADAPTERS, type LiveActivityAdapter } from './activityContract';
import { lessonPrimitiveContext, lessonWorkspaceItems } from './lessonWorkspacePlan';
import { buildPulseCheckManifest } from '../../service/manifest/pulse-check-manifest';
const section = { componentId: 'counting-board', instanceId: 'one', title: 'Count', objectiveIds: ['objective'], data: {
  title: 'Count', gradeBand: 'K', objects: { type: 'blocks' }, challenges: [
    { id: 'c', type: 'count_all', count: 3, targetAnswer: 3, arrangement: 'scattered', instruction: 'Count.', hint: '', narration: '' }] } };
function exhibit(mode: unknown = 'count', part: any = section) { return { orderedComponents: [part], manifest: { layout: [
  { instanceId: part.instanceId, config: { targetEvalMode: mode } }] } } as any; }
describe('ordinary lesson workspace eligibility', () => {
  it('preserves manifest identity and explicitly disables scripted opening metadata', () => {
    const binding = lessonWorkspaceItems(exhibit()).get('one')!;
    expect(binding).toMatchObject({ objectiveId: 'objective', evalMode: 'count', planItemId: 'one' });
    expect(lessonPrimitiveContext(section as any, binding)).toMatchObject({ tutoring: null, owns_opening: true });
  });
  it.each(['count|not_a_mode', 'not_a_mode'])('does not bind an unknown mode %s', mode => {
    const data = exhibit(); data.manifest.layout[0].config.targetEvalMode = mode;
    expect(lessonWorkspaceItems(data).size).toBe(0);
  });
  it.each(['count|compare', 'mixed'])('binds a %s pin whose every mode the family binds, keeping the pin verbatim', mode => {
    expect(lessonWorkspaceItems(exhibit(mode)).get('one')).toMatchObject({ evalMode: mode, objectiveId: 'objective' });
  });
  it('binds a section with no pin as mixed: the generator chose across the family, as an Auto tester does', () => {
    for (const mode of [undefined, '']) {
      const data = exhibit(); data.manifest.layout[0].config.targetEvalMode = mode;
      expect(lessonWorkspaceItems(data).get('one')).toMatchObject({ evalMode: 'mixed' });
    }
  });

  it('leaves a blend on the scripted drill when its generated content does not match the pin', () => {
    // Shape Sorter binds every catalog mode now, but this fixture's `data` is still
    // `section`'s counting-board challenges, so validation fails and it stays scripted.
    const shapes = { ...section, componentId: 'shape-sorter' };
    expect(lessonWorkspaceItems(exhibit('identify|count', shapes)).size).toBe(0);
    expect(lessonWorkspaceItems(exhibit('mixed', shapes)).size).toBe(0);
  });
  it('leaves caregiver, objective-less and incompatible payload paths on their existing controller', () => {
    for (const patch of [{ audience: 'caregiver' }, { objectiveIds: [] }, { data: {} }]) {
      expect(lessonWorkspaceItems(exhibit('count', { ...section, ...patch })).size).toBe(0);
    }
  });
  it('binds a section spanning several objectives under its first (the final knowledge check covers them all)', () => {
    expect(lessonWorkspaceItems(exhibit('count', { ...section, objectiveIds: ['one', 'two'] })).get('one'))
      .toMatchObject({ objectiveId: 'one', evalMode: 'count' });
    const check = { componentId: 'knowledge-check', instanceId: 'final', title: 'Check', objectiveIds: ['one', 'two', 'three'],
      data: { problems: [{ type: 'true_false', id: 'tf', difficulty: 'easy', gradeLevel: '1', rationale: '', teachingNote: '',
        successCriteria: [], statement: 'A spider has eight legs', correct: true }] } };
    expect(lessonWorkspaceItems(exhibit('', check)).get('final')).toMatchObject({ objectiveId: 'one', evalMode: 'mixed' });
  });

  const train = (type: string, challenge: Record<string, unknown>) => ({ componentId: 'number-sequencer',
    instanceId: 'one', title: 'Train', objectiveIds: ['objective'], data: { title: 'Trains', gradeBand: 'K',
      challenges: [{ id: 'c', type, instruction: '', ...challenge }] } });
  const beforeAfter = train('before-after', { sequence: [7, null], correctAnswers: [8], rangeMin: 7, rangeMax: 8 });

  it('binds a spoken number-train mode when the payload matches the manifest mode', () => {
    const binding = lessonWorkspaceItems(exhibit('before_after', beforeAfter)).get('one')!;
    expect(binding).toMatchObject({ primitiveId: 'number-sequencer', evalMode: 'before_after', objectiveId: 'objective' });
  });

  it('binds the card-ordering mode: a checked arrangement is reopened by the shell, not withheld from lessons', () => {
    const cards = train('order-cards', { sequence: [7, 3, 5], correctAnswers: [3, 5, 7], rangeMin: 3, rangeMax: 7 });
    expect(lessonWorkspaceItems(exhibit('order_cards', cards)).get('one'))
      .toMatchObject({ primitiveId: 'number-sequencer', evalMode: 'order_cards' });
  });

  it('refuses a number train the adapter rejects', () => {
    const broken = train('before-after', { sequence: [7, null], correctAnswers: [9], rangeMin: 7, rangeMax: 9 });
    expect(lessonWorkspaceItems(exhibit('before_after', broken)).size).toBe(0);
  });

  it('binds the shape-naming mode from the adapter declaration, not a list kept here', () => {
    const shapes = { componentId: 'shape-sorter', instanceId: 'one', title: 'Shapes', objectiveIds: ['objective'],
      data: { title: 'Shapes', gradeBand: 'K', challenges: [{ id: 'c1', type: 'identify', ruleAttribute: 'shape',
        instruction: 'Name it.', shapes: [{ shape: 'triangle', color: 'red', size: 'medium', rotation: 0 }] }] } };
    expect(lessonWorkspaceItems(exhibit('identify', shapes)).get('one'))
      .toMatchObject({ primitiveId: 'shape-sorter', evalMode: 'identify' });
  });

  const facts = { componentId: 'di-math-facts', instanceId: 'one', title: 'Facts', objectiveIds: ['objective'],
    data: { title: 'Facts', challenges: [{ id: 'a1', challengeType: 'answer_fact', a: 2, b: 1, display: '2 + 1',
      problem: 'two plus one', answerWord: 'three', answerNumeral: 3, solvedDisplay: '2 + 1 = 3' }] } };

  it('binds a DI pack', () => {
    expect(lessonWorkspaceItems(exhibit('answer_fact', facts)).get('one'))
      .toMatchObject({ primitiveId: 'di-math-facts', evalMode: 'answer_fact', objectiveId: 'objective' });
  });

  it('every family that binds the workspace admits every one of its modes; no mode is withheld from lessons', () => {
    const bound = Object.entries(LIVE_ADAPTERS).filter(([, adapter]) => (adapter as LiveActivityAdapter).bindsTeachingWorkspace);
    expect(bound.map(([id]) => id).sort()).toEqual(['3d-shape-explorer', 'adaptation-investigator', 'addition-fact-strategies', 'addition-subtraction-scene', 'agent-canvas', 'airplane-diorama', 'analog-clock', 'angle-workshop', 'area-model', 'array-grid', 'atom-builder', 'balance-scale', 'bar-model', 'base-ten-blocks', 'bio-compare-contrast', 'body-workshop', 'buoyancy-harbor', 'calendar-explorer', 'cause-effect-chain', 'cell-builder', 'circle-explorer', 'circuit-workbench', 'classification-sorter', 'coin-counter', 'compare-objects',
      'comparison-builder', 'comparison-panel', 'concept-card-grid', 'constellation-builder', 'construction-sequence-planner', 'construction-site-diorama', 'context-clues-detective', 'coordinate-graph', 'counting-board', 'curator-brief', 'cvc-speller', 'decodable-reader', 'deep-dive', 'di-deduction', 'di-dice-roll', 'di-letter-sounds', 'di-math-facts', 'di-sentence-reading', 'di-shapes', 'di-spoken-practice',
      'di-word-problem-setup', 'di-word-reading', 'di-worked-procedure', 'digital-skills-sim', 'distribution-explorer', 'dot-cards', 'double-number-line', 'ecosystem-diorama', 'energy-of-reactions', 'equation-balancer', 'equation-builder', 'equation-workspace', 'era-explorer', 'evidence-finder', 'fact-file', 'factor-tree', 'fast-fact', 'figurative-language-finder', 'flashcard-deck', 'flight-forces-explorer', 'food-web-builder', 'formula-lab', 'foundation-explorer', 'fraction-bar', 'fraction-circles', 'function-machine', 'function-sketch','gas-laws-simulator', 'gear-train-builder', 'genre-explorer', 'gravity-drop-tower', 'habitat-diorama', 'histogram', 'how-it-works', 'hundreds-chart', 'interactive-book', 'knowledge-check', 'length-lab', 'letter-sound-link', 'letter-spotter', 'letter-workshop', 'lever-lab', 'life-cycle-sequencer', 'light-shadow-lab', 'machine-profile', 'machine-workshop', 'map-explorer', 'marble-run-park', 'math-fact-fluency', 'matrix-display', 'matter-explorer', 'measure-lab', 'measurement-tools', 'media-player', 'mission-planner', 'mixing-and-dissolving','molecule-constructor', 'multiplication-explorer', 'net-folder', 'number-bond', 'number-line', 'number-sequencer', 'number-tracer', 'open-builder', 'opinion-builder', 'oral-sentence-studio', 'orbit-mechanics-lab', 'ordinal-line', 'organism-card', 'paragraph-architect', 'parameter-explorer', 'pattern-builder', 'percent-bar', 'periodic-table', 'ph-explorer', 'phoneme-explorer',
      'phonics-blender', 'picture-card', 'picture-vocabulary', 'place-value-chart', 'planetary-explorer','poetry-lab', 'polygon-area-builder', 'practice-problem', 'practice-studio', 'propulsion-lab', 'push-pull-arena', 'race-track-lab', 'ramp-lab', 'ratio-table', 'reaction-lab', 'read-aloud-studio', 'regrouping-workbench','revision-workshop', 'rhyme-studio', 'rocket-builder', 'scale-spectrum', 'sentence-analyzer', 'sentence-builder', 'shape-builder', 'shape-composer', 'shape-sorter', 'shape-tracer', 'skid-steer-yard', 'skip-counting-runner', 'slope-triangle','solar-system-explorer', 'sorting-station', 'sound-swap', 'sound-wave-explorer', 'spatial-path', 'spatial-scene', 'species-profile', 'spelling-pattern-explorer', 'states-of-matter', 'stoichiometry-lab', 'story-bridge', 'story-map', 'story-planner', 'story-ribbon', 'story-talk', 'strategy-picker', 'syllable-clapper', 'systems-equations-visualizer', 'telescope-simulator', 'ten-frame', 'text-structure-analyzer', 'time-sequencer', 'timeline-builder', 'timeline-explorer', 'tower-stacker', 'train-yard', 'transformation-lab', 'transport-challenge', 'two-way-table', 'vehicle-comparison-lab', 'vocabulary-explorer', 'volcano-island', 'wave-tank', 'wonder-walk', 'word-builder', 'word-flip', 'word-sorter', 'word-workout', 'world-globe',
      'you-and-me']);
    // A component with no workspace binding keeps its lesson path and its catalog tutoring.
    const chart = { componentId: 'concept-card-grid', instanceId: 'one', title: 'Cards', objectiveIds: ['objective'], data: {} };
    expect(lessonWorkspaceItems(exhibit('count', chart)).size).toBe(0);
  });
  it('binds the Daily Pulse check, which has no objective blocks, under its first objective', () => {
    const manifest = buildPulseCheckManifest('Daily Pulse', 'kindergarten', [
      { id: 'SCI-E', text: 'Light', verb: 'identify', icon: '', subskillId: 'SCI-E' },
      { id: 'SCI-F', text: 'Matter', verb: 'identify', icon: '', subskillId: 'SCI-F' }]);
    const layout = manifest.layout![0];
    expect(layout.objectiveIds).toEqual(['SCI-E', 'SCI-F']);
    const check = { componentId: 'knowledge-check', instanceId: layout.instanceId, title: 'Daily Pulse', objectiveIds: layout.objectiveIds,
      data: { problems: [{ type: 'true_false', id: 'tf', statement: 'The sun gives light', correct: true, difficulty: 'easy',
        gradeLevel: 'K', rationale: '', teachingNote: '', successCriteria: [] }] } };
    expect(lessonWorkspaceItems({ orderedComponents: [check], manifest } as any).get(layout.instanceId))
      .toMatchObject({ objectiveId: 'SCI-E', evalMode: 'mixed' });
  });
});
