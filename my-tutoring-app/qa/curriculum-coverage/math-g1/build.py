# Builds audit.json from snapshot.json + families_src.py + the routes below. No model call.
# Specialist reads: one read-only agent, 2026-12-07 (paths relative to src/components/lumina/service/).
import json, hashlib, collections
from families_src import FAMILIES

snap = json.load(open('snapshot.json', encoding='utf-8'))
sha = hashlib.sha256(open('snapshot.json', 'rb').read()).hexdigest()
SUB = {}
for u in snap['curriculum']:
    for s in u['skills']:
        for ss in s['subskills']:
            SUB[ss['id']] = dict(unit=u['title'], skill=s['id'] + ' ' + s['description'], text=ss['description'])

CV = 'canvas-check cleared in /canvas-eval (qa/canvas/eval/ledger.json)'
# route, target, executor, level, why; per-member overrides in lv: id -> (level, why[, route, target]).
R = {
 'A01': dict(route='specialist', target='ten-frame/operate (add)', executor=None, level=2,
   why='math/generate-ten-frame.ts L684-692: G1 window from the objective, else 20; add starts empty, child places both addends; key from add-sub-20 item space (math/tenFrameItemSpace.ts L26-33). Sum is spoken; placement not scored. Panel math-g1-2026-11-10 read OPS001-01-a.'),
 'A02': dict(route='specialist', target='ten-frame/operate (subtract)', executor=None, level=2,
   why='ten-frame subtract starts filled to startCount and the child removes counters (same files as A01). A result of 0 is dropped (catalog math.ts L1588).',
   lv={'OPS001-02-b': (1, 'Difference as the gap between two sets: operate removes from one set; no two-set gap task read.')}),
 'A03': dict(route='specialist', target='math-fact-fluency/equation_solve; di-math-facts', executor=None, level=2,
   why='math/generate-math-fact-fluency.ts L444 (G1 within 10), L231 (key recomputed in code); no timer, response time recorded silently (L482). di-math-facts answer_fact/subtraction_fact (diMathFactsModes.ts L52-79).'),
 'A04': dict(route='specialist', target='number-line/jump', executor=None, level=2,
   why='math/generate-number-line.ts L1254, L1287: hops of 1-5 within 0-20 at G1, landing computed in code. The start is given, so choosing the larger addend is not asked.',
   lv={'OPS001-03-a': (2, 'count-on canvas: tap only the loose counters after the counted pile, 5 problems to 3+18; ' + CV, 'canvas-existing', 'count-on')}),
 'A05': dict(route='canvas-new', target='full-box-first (hopper entry)', executor='/canvas-primitive', level=0,
   why='No make-ten bridging anywhere: ten-frame make_ten asks only the complement to 10, strategy-picker make-ten fits sums 8-10 (strategyPickerLevers.ts L55), number-bond G1 wholes cap at 10 (generate-number-bond.ts L555-567).'),
 'A06': dict(route='add-mode', target='strategy-picker (think-addition strategy)', executor='/add-eval-modes strategy-picker', level=0,
   why='math/generate-strategy-picker.ts L225-232: the only subtraction strategy is counting-back; no think-addition; compare phase has no wrong answers (catalog L2915); numbers cap at 10.'),
 'A07': dict(route='specialist', target='addition-subtraction-scene/act_out, solve_story', executor=None, level=2,
   why='math/generate-addition-subtraction-scene.ts L477, L686-687: G1 range 10, raised to 20 when the objective names it; result-unknown stories in act_out and solve_story.'),
 'A08': dict(route='canvas-new', target='bus-stop (built)', executor='/canvas-primitive', level=2,
   why='bus-stop (add-to, change then start unknown) and snack-jar (take-from, amount taken then start unknown): ' + CV + '. addition-subtraction-scene solve_story also holds change-unknown (addSubSceneItemSpace.ts L71-72).'),
 'A09': dict(route='canvas-new', target='party-chairs (built)', executor='/canvas-primitive', level=2,
   why='party-chairs: missing part within 10, no sign given (pilot). number-bond missing_part caps G1 wholes at 10, so within 20 is blocked there.',
   lv={'OPS001-10-a': (2, 'undo-it: build the inverse machine to find an unknown start; ' + CV + '. equation-builder missing-operand also fits (generate-equation-builder.ts L1448-1455).', 'canvas-new', 'undo-it')}),
 'A10': dict(route='specialist', target='number-bond/decompose', executor=None, level=2,
   why='number-bond decompose at G1, wholes to 10 (generate-number-bond.ts L555-567); the K audit read the same mode (math-k OA4).'),
 'A11': dict(route='canvas-new', target='sticker-compare (built)', executor='/canvas-primitive', level=2,
   why='sticker-compare: compare stories with the bigger or smaller amount unknown, support removed across 4 problems; ' + CV + '.',
   lv={'OPS001-07-a': (2, 'tape-diagram solve_comparison: G1 range 1-20 (generate-tape-diagram.ts L98), compare-20 space has difference with key in code (tapeDiagramItemSpace.ts L11-29); typed answer to a printed problem. comparison-builder compare_groups asks only more/fewer/same.', 'specialist', 'tape-diagram/solve_comparison')}),
 'A12': dict(route='canvas-new', target='ten-first (built, user played 11-10)', executor='/canvas-primitive', level=3,
   why='Panel math-g1-2026-11-10: ten-first canvas-check 4/4, user played and approved. No catalog primitive has three addends.',
   lv={'OPS001-08-a': (2, 'two-ways: add three numbers two first, then again another two first; ' + CV + '.')}),
 'A13': dict(route='canvas-new', target='two-ways (built)', executor='/canvas-primitive', level=2,
   why='Panel math-g1-2026-11-10-b: two-ways rebuilt, canvas-check passes; ' + CV + '.',
   lv={'OPS001-09-a': (1, 'No mode targets 3+5 = 5+3: regrouping-workbench has no commutative mode; equation-builder rewrite accepts subtraction forms too (generate-equation-builder.ts L1082-1096).', 'canvas-new', 'apple-scales (hopper entry)')}),
 'A14': dict(route='specialist', target='number-bond/fact_family', executor=None, level=2,
   why='number-bond fact_family works at G1 (catalog L2368), wholes to 10.'),
 'A15': dict(route='canvas-new', target='same-on-both-sides (built)', executor='/canvas-primitive', level=2,
   why='same-on-both-sides: fill a balance pan until both sides of an equation are the same, 6 problems incl. 5 = 5 and 6 + _ = 4 + 7; ' + CV + '. balance-scale one_step also fits 11-b (balanceScaleItemSpace.ts L6).',
   lv={'OPS001-11-c': (0, 'No mode asks a child to judge two sums equal without totalling (agent read of equation-builder and balance-scale).', 'canvas-new', 'apple-scales (hopper entry)')}),
 'B01': dict(route='specialist', target='number-sequencer/count_from, fill_missing', executor=None, level=1,
   why='number-sequencer: G1 range 1-100, to 120 when the objective asks; count-from both ways and fill-missing (agent read, no line recorded). hundreds-chart stops at 100 and has no backward task.'),
 'B02': dict(route='repair', target='hundreds-chart (board to 120)', executor='/eval-test eval-fix hundreds-chart', level=1,
   why='math/generate-hundreds-chart.ts L388: CHART_WINDOW_MAX = 100, so 101-120 cannot be located.'),
 'B03': dict(route='canvas-new', target='ring-the-tens (built)', executor='/canvas-primitive', level=2,
   why='Panel math-g1-2026-11-10: ring-the-tens canvas-check 4/4 after the user play; apple-orchard has the same objective. ' + CV + '.'),
 'B04': dict(route='specialist', target='base-ten-blocks/build_number', executor=None, level=2,
   why='Panel math-g1-2026-11-10-b read build_number (standard form, contract R4). Cap: G1 default range 1-20, values over 20 clamped unless the manifest passes numberRange (generate-base-ten-blocks.ts L600, L756).',
   lv={'NBT001-03-a': (2, 'ten-for-one: group loose cubes into tens and say how many, incl. 40; ' + CV + '.', 'canvas-new', 'ten-for-one'),
       'NBT001-03-b': (2, 'egg-orders: pack the tens and ones a written number names; ' + CV + '.', 'canvas-new', 'egg-orders')}),
 'B05': dict(route='specialist', target='place-value-chart/identify', executor=None, level=2,
   why='place-value-chart identify: a 2-digit number, child says the tens or ones place and value (catalog L469).',
   lv={'NBT001-03-c': (2, 'egg-orders: which written number names a set of tens and ones; ' + CV + '.', 'canvas-new', 'egg-orders'),
       'NBT001-02-c': (1, 'Moving blocks into tens/ones columns: place-value-chart build not read at G1.')}),
 'B06': dict(route='specialist', target='comparison-builder/compare_numbers', executor=None, level=2,
   why='comparison-builder compare_numbers goes to 100 at G1 (generate-comparison-builder.ts L733-737). place-value-chart compare is 4-digit places, not < > =.',
   lv={'NBT001-04-b': (1, 'Ordering three two-digit numbers: number-line order reaches 120 only when the objective names it; number-sequencer order-cards not read.'),
       'NBT001-04-c': (0, 'No mode asks which place decided the comparison; biggest-place-first is a G2 canvas.', 'canvas-new', None)}),
 'B07': dict(route='canvas-new', target='market-crates (hopper entry)', executor='/canvas-primitive', level=1,
   why='base-ten-blocks operate draws from add-sub-100 at random (generate-base-ten-blocks.ts L840-866); nothing targets +1-digit without regrouping or + a multiple of 10. regrouping-workbench add_regroup at G1 is 2-digit + 2-digit, addends 10-49 (generate-regrouping-workbench.ts L375).'),
 'B08': dict(route='canvas-new', target='parcel-tower (hopper entry)', executor='/canvas-primitive', level=0,
   why='No ten-more/ten-less task: hundreds-chart has none; base-ten-blocks nothing targets 10 less.'),
 'B09': dict(route='canvas-new', target='crate-sale (hopper entry)', executor='/canvas-primitive', level=1,
   why='base-ten-blocks operate may draw decade subtraction at random; number-line hops are 1-5 at K-2. Nothing targets 70 - 30.'),
 'C01': dict(route='specialist', target='compare-objects/compare_two, order_three', executor=None, level=2,
   why='compare-objects order_three is a hands answer at K-1 (catalog L3661); the K audit read compare_two (math-k MD2).'),
 'C02': dict(route='specialist', target='length-lab/indirect', executor=None, level=2,
   why='math/generate-length-lab.ts L740-781: indirect is G1, clues and key rebuilt in code. It reasons from two read clues; the child does not move a reference object.'),
 'C03': dict(route='specialist', target='length-lab/tile_and_count', executor=None, level=2,
   why='math/generate-length-lab.ts L677: key is the object length in units; child tiles same-size units.'),
 'C04': dict(route='canvas-new', target='fair-measure (built, user played 11-10)', executor='/canvas-primitive', level=3,
   why='Panel math-g1-2026-11-10-b: user played fair-measure and approved; ' + CV + '.'),
 'C05': dict(route='repair', target='analog-clock (G1 band to hours and half hours)', executor='/eval-test eval-fix analog-clock', level=1,
   why='AnalogClock.tsx L138: the hour hand sits halfway at half past. But the G1 band uses quarter hours (generate-analog-clock.ts L344, L661): only a whole-hours lesson narrows the grid.'),
 'C06': dict(route='canvas-new', target='station-clocks (hopper entry)', executor='/canvas-primitive', level=1,
   why='analog-clock read and match are 4-option picks or spoken; nothing types 3:00 or 7:30, and the quarter-hour band applies (C05).'),
 'C07': dict(route='specialist', target='sorting-station/sort_attribute, say_rule', executor=None, level=2,
   why='math/generate-sorting-station.ts L128: up to 4 groups at G1; sort_attribute and say_rule; sort-it-again (K canvas) re-sorts by a chosen rule.'),
 'C08': dict(route='specialist', target='sorting-station/count_compare', executor=None, level=2,
   why='sorting-station counts each group after a sort.',
   lv={'MEAS001-06-b': (0, 'How many more/fewer from a G1 chart: count_compare asks only more/fewer/same (catalog L2591); bar-model graph_word_problem is G2-3 with scaled axes (generate-bar-model.ts L1642-1661).', 'canvas-new', None),
       'MEAS001-06-c': (0, 'Total of two categories and the most: same gap as 06-b.', 'canvas-new', None)}),
 'C09': dict(route='specialist', target='coin-counter/identify', executor=None, level=2,
   why='math/generate-coin-counter.ts L205, L25: G1 pool penny, nickel, dime, quarter; identify picks the named coin.',
   lv={'MEAS001-07-b': (1, 'Coin to value has no task of its own in coin-counter.', 'add-mode', 'coin-counter (match coin to value)')}),
 'C10': dict(route='specialist', target='coin-counter/count-like', executor=None, level=2,
   why='Panel math-g1-2026-11-10: count-like at G1 is built for MEAS001-07-c; re-taps rejected; typed total.'),
 'D01': dict(route='canvas-new', target='sheep-pens (hopper entry)', executor='/canvas-primitive', level=0,
   why='shape-sorter has no open vs closed; its sort rule can be colour (catalog L2711), against the defining-attribute lesson.',
   lv={'GEOM001-01-b': (2, 'shape-sorter count: spoken sides or corners (catalog L2697).', 'specialist', 'shape-sorter/count'),
       'GEOM001-01-c': (1, 'Defining vs non-defining is only implicit through varied rotation (generate-shape-sorter.ts L386, L418).')}),
 'D02': dict(route='specialist', target='3d-shape-explorer/identify_3d, faces_properties, match_real_world', executor=None, level=2,
   why='Spoken at K-1 for all three modes (catalog L2726-2790).'),
 'D03': dict(route='specialist', target='shape-composer/compose-match, decompose', executor=None, level=2,
   why='math/generate-shape-composer.ts L147-152: G1 hexagon, trapezoid, rhombus for compose-match and decompose. window-fixer (K-1 canvas) fills a hole two ways.'),
 'D04': dict(route='canvas-new', target='block-copy (hopper entry)', executor='/canvas-primitive', level=0,
   why='No catalog task composes solids into a structure; open-builder uses side-view toy blocks, not named solids (catalog creation.ts L15).'),
 'D05': dict(route='canvas-new', target='share-the-cake (hopper entry)', executor='/canvas-primitive', level=0,
   why='fraction-circles and fraction-bar allow G1 (K-2 band) but are pre-cut and use 1/2 notation (generate-fraction-circles.ts L50-52, generate-fraction-bar.ts L425); the child never partitions.'),
 'D06': dict(route='canvas-new', target='puzzle-plates (hopper entry)', executor='/canvas-primitive', level=1,
   why='fraction-bar compare can pair 1/2 and 1/4 at G1, answered with a symbol; no half/fourth/quarter words and no rebuild of the whole.'),
 'E01': dict(route='specialist', target='pattern-builder/identify_core, extend, fill_gap, create', executor=None, level=2,
   why='AB, AAB, ABB, ABC repeating patterns through copy, fill-gap, extend, create at K-1 (generate-pattern-builder.ts L696-698). bead-string (K canvas) finds the core and a missing bead.'),
 'E02': dict(route='add-mode', target='pattern-builder (keyless translate)', executor='/add-eval-modes pattern-builder', level=1,
   why='Panel math-g1-2026-11-10: translate always shows a key and scores exact tokens; the keyless action does not exist.'),
 'E03': dict(route='canvas-new', target='stair-builder (hopper entry)', executor='/canvas-primitive', level=0,
   why='generate-pattern-builder.ts L696-698 forces repeating patterns at K-1, so growing patterns and find_rule never reach G1; skip-counting-runner predict is skip counts only.'),
 'E04': dict(route='specialist', target='hundreds-chart/highlight_sequence, complete_sequence', executor=None, level=2,
   why='math/generate-hundreds-chart.ts L361: skip counting by 2s, 5s, 10s at G1 to 100.',
   lv={'PTRN001-04-c': (1, 'Describing column patterns: identify_pattern not read at G1.')}),
 'E05': dict(route='canvas-new', target='domino-doubles (hopper entry)', executor='/canvas-primitive', level=1,
   why='math-fact-fluency answers facts one at a time; no task uses one fact to reach the next. number-line hops do not pair doubles.'),
 'E06': dict(route='canvas-new', target='zero-machine (built, user played 11-10)', executor='/canvas-primitive', level=3,
   why='Panel math-g1-2026-11-10-b: user played zero-machine and approved. function-machine bands start at 3-4 and its pool has no x + 0.'),
}

subskills, fams = [], []
for f in FAMILIES:
    r = R[f['id']]
    fams.append(dict(key=f['id'], name=f['name'], subskillIds=f['members'], kind='knowledge' if f['id'] in ('A03', 'C09') else 'action',
                     action=f['action'], evidence=f['evidence'], access=f['access'], route=r['route'], target=r['target'],
                     routeWhy=r['why'], executor=r['executor']))
    for m in f['members']:
        o = r.get('lv', {}).get(m)
        lvl, why = (o[0], o[1]) if o else (r['level'], r['why'][:240])
        route = o[2] if o and len(o) > 2 else r['route']
        s = SUB[m]
        subskills.append(dict(id=m, unit=s['unit'], skill=s['skill'], text=s['text'], family=f['id'], route=route, level=lvl, levelWhy=why))
subskills.sort(key=lambda x: x['id'])

# Built canvases (counted by demand.mjs once the spec exists) and the build list.
built = [('count-on', ['OPS001-03-a']), ('bus-stop', ['OPS001-05-b']), ('snack-jar', ['OPS001-05-d']),
         ('party-chairs', ['OPS001-06-b']), ('undo-it', ['OPS001-10-a']), ('sticker-compare', ['OPS001-07-b', 'OPS001-07-c']),
         ('ten-first', ['OPS001-08-b']), ('two-ways', ['OPS001-08-a', 'OPS001-09-b']), ('same-on-both-sides', ['OPS001-11-a', 'OPS001-11-b']),
         ('ring-the-tens', ['NBT001-01-d']), ('apple-orchard', ['NBT001-01-d']), ('ten-for-one', ['NBT001-03-a']),
         ('egg-orders', ['NBT001-03-b', 'NBT001-03-c']), ('fair-measure', ['MEAS001-02-c']), ('window-fixer', ['GEOM001-03-a', 'GEOM001-03-c']),
         ('zero-machine', ['PTRN001-05-c'])]
canvases = [dict(canvas=c, built=True, subskillIds=ids) for c, ids in built]
toBuild = [('full-box-first', ['A05'], 'new program'), ('sheep-pens', ['D01'], 'new program'), ('block-copy', ['D04'], 'new program'),
           ('share-the-cake', ['D05'], 'new program'), ('stair-builder', ['E03'], 'new program'), ('parcel-tower', ['B08'], 'new program'),
           ('market-crates', ['B07'], 'new program'), ('crate-sale', ['B09'], 'new program'), ('puzzle-plates', ['D06'], 'new program'),
           ('station-clocks', ['C06'], 'new program'), ('domino-doubles', ['E05'], 'new program'), ('apple-scales', ['A15'], 'new program')]
fm = {f['id']: f['members'] for f in FAMILIES}
for i, (c, fs, cost) in enumerate(toBuild, 1):
    canvases.append(dict(rank=i, canvas=c + ' (hopper entry)', families=fs, cost=cost, subskillIds=[m for f in fs for m in fm[f]]))

convergence = [
 dict(id='CV1', strand='Base ten to 120: count, build, add, ten more/less, subtract tens (B01, B02, B04, B07, B08, B09)',
   families=['B01', 'B02', 'B04', 'B07', 'B08', 'B09'], subskillIds=[m for f in ['B01', 'B02', 'B04', 'B07', 'B08', 'B09'] for m in fm[f]],
   signals=['open value space: every two-digit number to 120, with code-computable keys',
            'frequency: 19 of 111 subskills (17%), daily practice in Grade 1',
            'same world, six families: rods and units (base-ten-blocks) and the chart (hundreds-chart) already draw it',
            'G1 ceilings below the standard: base-ten-blocks clamps to 20 without a manifest range (L600, L756), hundreds-chart stops at 100 (L388), no ten-more/ten-less task'],
   target='Raise the G1 ceilings and add targeted modes on the existing specialists: base-ten-blocks G1 range to 120 with add_ones / add_tens / ten_less / subtract_tens item-space tiers; hundreds-chart board to 120 with ten_more_less and count_back',
   executor='/add-eval-modes base-ten-blocks, hundreds-chart (+ /eval-test eval-fix for the ceilings)',
   absorbs='market-crates, crate-sale, parcel-tower (hopper entries) would then duplicate; egg-orders, ten-for-one and ring-the-tens stay as worlds the specialists do not draw',
   acceptance=['47 + 6 asks a trade of ten ones and keys 53', '70 - 30 removes three rods and keys 40',
               '10 less than 64 keys 54 with one rod removed and no ones counted', 'hundreds-chart locates 117']),
]

audit = dict(scope='math-g1', subject='MATHEMATICS', grade='1', auditedAt='2026-12-07', snapshotSha256=sha,
  method='Main session wrote action, evidence and access for all 111 subskills into 45 families and routed them from the live catalog (manifest/catalog/math.ts), the canvas specs and the eval ledger; one read-only agent read 20 candidate specialists\' generators for G1 fit (paths and lines in routeWhy). Two G1 panels (math-g1-2026-11-10, -b) carried over. Level 2 rests on a generator read or a canvas cleared by /canvas-eval. No generation, no play.',
  modelSpendUsd=0, subskills=subskills, families=fams, canvases=canvases, convergence=convergence)
json.dump(audit, open('audit.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

c = collections.Counter(s['level'] for s in subskills)
print('levels', dict(sorted(c.items())), 'L2+', sum(v for k, v in c.items() if k >= 2), 'L3+', sum(v for k, v in c.items() if k >= 3), 'of', len(subskills))
byu = collections.defaultdict(lambda: [0, 0])
for s in subskills: byu[s['unit']][1] += 1; byu[s['unit']][0] += s['level'] >= 2
print('by unit', dict(byu))
byr = collections.defaultdict(lambda: [0, 0])
for s in subskills: byr[s['route']][1] += 1; byr[s['route']][0] += s['level'] >= 2
print('by route', dict(byr))
