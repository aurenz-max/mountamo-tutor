# Builds audit.json and REPORT.md for la-g1 / la-g2 from snapshot.json + families_src.py. No model call.
# Usage: python la-build.py la-g1
import json, hashlib, sys, os, importlib.util, collections
scope = sys.argv[1]; grade = scope.split('-g')[1]
spec = importlib.util.spec_from_file_location('fam', os.path.join(scope, 'families_src.py'))
fam = importlib.util.module_from_spec(spec); spec.loader.exec_module(fam)
F = fam.FAMILIES
raw = open(os.path.join(scope, 'snapshot.json'), 'rb').read()
sha = hashlib.sha256(raw).hexdigest(); snap = json.loads(raw)
SUB, UNITS = {}, []
for u in snap['curriculum']:
    UNITS.append(u['title'])
    for s in u['skills']:
        for ss in s['subskills']:
            SUB[ss['id']] = dict(unit=u['title'], skill=s['id'] + ' ' + s['description'], text=ss['description'], difficulty=ss.get('difficulty_range'))
members = [m for f in F for m in f['members']]
assert sorted(members) == sorted(SUB), 'every subskill in exactly one family'
assert len(set(members)) == len(members)

CONVERGE = {
 '1': [
  dict(strand='Phonics, sight words and spelling by sound (LA001-01, -02, -07; LA002-02; LA005-08; LA006-07)',
       subskills=['LA001-01-a','LA001-01-b','LA001-02-a','LA001-02-b','LA001-07-a','LA001-07-b','LA005-08-a','LA002-02-a','LA002-02-b','LA006-07-a','LA006-07-b'],
       families=['P01','P04','W03','S01'],
       absorbs=['blend-tiles','short-a-words','short-e-words','short-i-words','short-o-words','short-u-words','make-a-word','sound-boxes','e-on-the-end','crossword-build'],
       signals=['open value space (words)','voice (read the word)','tracked below the subskill (per pattern)','frequency (daily practice)'],
       target='existing specialists: phonics-blender, cvc-speller, spelling-pattern-explorer, word-workout; a sight-word mode is the one gap',
       executor='/add-eval-modes word-workout (sight words); /primitive add-word-space where a mode lacks one',
       acceptance='The canvases\' proofs and misses (e.g. blend-tiles cl+ap, short-vowel bins, crossword cak for cake) become the specialists\' acceptance items; the canvases keep serving until the specialist reaches level 2 on the same subskills.'),
  dict(strand='Oral reading and speaking (LA003-01..03, LA007)', subskills=['LA003-01-a','LA003-01-b','LA003-02-a','LA003-02-b','LA003-03-a','LA007-02-a','LA007-03-a','LA007-05-a','LA007-07-a'],
       families=['R01','R02','R03','L02'], absorbs=[], signals=['voice','levers and named misses'],
       target='existing specialists: read-aloud-studio, reading-repair-studio, oral-sentence-studio, story-ribbon', executor='none (already native); verify with /eval-test',
       acceptance='Level 2 needs a generator or component read per mode; not done in this audit.'),
 ],
 '2': [
  dict(strand='Vowel teams, digraphs, irregular words (LA001-01, -02, -04, -05-a)', subskills=['LA001-01-a','LA001-01-b','LA001-01-c','LA001-02-a','LA001-02-b','LA001-04-a','LA001-05-a'],
       families=['P01','P02','P05'], absorbs=[], signals=['open value space','voice','tracked below the subskill','frequency'],
       target='existing specialists: spelling-pattern-explorer, phonics-blender, decodable-reader', executor='/eval-test (verify grade 2 range); no new canvases',
       acceptance='Grade 2 vowel-team and diphthong items generated with keys from the word library.'),
  dict(strand='Writing process (LA002)', subskills=['LA002-01-a','LA002-01-b','LA002-01-c','LA002-02-a','LA002-02-b','LA002-02-c','LA002-03-a','LA002-03-b','LA002-03-c','LA002-04-a','LA002-04-b'],
       families=['W01','W02','W03','W04'], absorbs=[], signals=['open value space (free text)','levers and named misses'],
       target='existing specialists: opinion-builder, paragraph-architect, story-planner, revision-workshop', executor='/eval-test at grade 2',
       acceptance='Each mode run at grade 2 with the curriculum example as topic.'),
 ],
}
TOP = {
 '1': [
  dict(rank=1, canvas='noun-sort', family='G01', action='drag nouns into person, place, thing', subskills=2, how='new program on the mailbox sort (all-letter-post) with word cards'),
  dict(rank=2, canvas='capital-fix', family='G08', action='tap and fix missing capitals', subskills=2, how='new program'),
  dict(rank=3, canvas='pronoun-swap', family='G04', action='swap a noun for its pronoun', subskills=2, how='new program'),
  dict(rank=4, canvas='grocery-commas', family='G07', action='drag commas into dates and lists', subskills=1, how='hopper entry; new program'),
  dict(rank=5, canvas='story-train (grade 1 problems)', family='R05', action='order events, tag first/next/then/last', subskills=3, how='new params on a built K canvas'),
 ],
 '2': [
  dict(rank=1, canvas='contraction-press (possessive problems)', family='G06', action="add 's or s' to show ownership", subskills=1, how='new params on a built canvas'),
  dict(rank=2, canvas='collective-corral', family='G01', action='drag animals into their group names', subskills=1, how='new program on a sort'),
  dict(rank=3, canvas='mirror-words', family='G03', action='match reflexive pronoun to who did it', subskills=1, how='new program'),
  dict(rank=4, canvas='guide-words', family='V03', action='find a word in alphabetical order', subskills=1, how='new program'),
  dict(rank=5, canvas='two-views', family='T03', action="sort each character's view of one event", subskills=1, how='new program'),
  dict(rank=6, canvas='feature-finder', family='I02', action='use caption, bold, index to find a fact', subskills=1, how='new program'),
 ],
}
subs, fams = [], []
for f in F:
    lv = f.get('lv', {})
    for m in f['members']:
        o = lv.get(m)
        level, why, route, target = f['level'], f['why'], f['route'], f['target']
        if o:
            level, why = o[0], o[1]
            if len(o) > 2: route = o[2]
            if len(o) > 3: target = o[3]
        subs.append(dict(id=m, unit=SUB[m]['unit'], skill=SUB[m]['skill'], family=f['id'], route=route, target=target, level=level, why=why))
    fams.append({k: v for k, v in f.items() if k != 'lv'})
audit = dict(scope=scope, subject='LANGUAGE_ARTS', grade=grade, auditedAt='2026-12-21', snapshotSha256=sha, modelSpendUSD=0,
             subskills=subs, families=fams, convergence=CONVERGE[grade], canvasesToBuild=TOP[grade])
json.dump(audit, open(os.path.join(scope, 'audit.json'), 'w'), indent=1, ensure_ascii=False)

n = len(subs); l2 = sum(s['level'] >= 2 for s in subs); l3 = sum(s['level'] >= 3 for s in subs)
cnt = collections.Counter(s['level'] for s in subs)
R = []
R.append(f'# Grade {grade} Language Arts to Lumina audit\n')
R.append(f'Scope: `LANGUAGE_ARTS`, grade {grade}. {len(UNITS)} units, {n} subskills, grouped into {len(F)} families.')
R.append(f'Snapshot `snapshot.json` (fetched 2026-12-21 from the backend on Chris\'s PC; sha256 `{sha[:12]}`). Model spend: $0 (no generation).')
R.append('Records and routes: `audit.json`, rebuilt with `python la-build.py ' + scope + '` from `families_src.py`. No grade ' + grade + ' LA panel existed to carry over.\n')
R.append('## Score\n')
R.append(f'**{l2} of {n} at level 2+** ({round(100*l2/n)}%). {l3} at level 3, 0 at level 4. Level 1: {cnt[1]}. Level 0: {cnt[0]}.\n')
R.append('Level 2 here means a canvas that passed `canvas-check` with its screenshots read during the literacy roadmap. Every specialist route is level 1: the catalog text was read, no generator or component was read for this audit, so those are routed, not covered.\n')
R.append('| Unit | Level 2+ | Level 1 | Level 0 | Subskills |\n|---|---|---|---|---|')
for u in UNITS:
    us = [s for s in subs if s['unit'] == u]
    R.append(f"| {u} | {sum(s['level']>=2 for s in us)} | {sum(s['level']==1 for s in us)} | {sum(s['level']==0 for s in us)} | {len(us)} |")
R.append('\n| Route | Level 2+ | Subskills |\n|---|---|---|')
for r in ['specialist', 'canvas-existing', 'canvas-new', 'native', 'add-mode', 'repair', 'ambiguous']:
    rs = [s for s in subs if s['route'] == r]
    if rs: R.append(f"| {r} | {sum(s['level']>=2 for s in rs)} | {len(rs)} |")
R.append('\n## Canvases to build\n')
R.append('Not built in this run: 14 literacy canvases already wait on Chris\'s play (roadmap LR-5 to LR-15), and the audit skill says the user\'s play is the limit on throughput. Each new one is a hopper entry for `/canvas-primitive`.\n')
R.append('| Rank | Canvas | Family | Action | Subskills | Cost |\n|---|---|---|---|---|---|')
for t in TOP[grade]:
    R.append(f"| {t['rank']} | {t['canvas']} | {t['family']} | {t['action']} | {t['subskills']} | {t['how']} |")
R.append('\n## Converge\n')
for c in CONVERGE[grade]:
    R.append(f"- **{c['strand']}**: signals {', '.join(c['signals'])}. Target: {c['target']}. Executor: {c['executor']}." + (f" Absorbs: {', '.join(c['absorbs'])}." if c['absorbs'] else ''))
R.append('\n## Modes to add, native gaps, existing canvases to extend\n')
for f in F:
    if f['route'] in ('add-mode', 'native', 'canvas-existing', 'repair'):
        R.append(f"- {f['id']} {f['name']} ({', '.join(f['members'])}): {f['route']} -> {f['target']}" + (f" ({f['executor']})" if f['executor'] else ''))
R.append('\n## Not verified\n')
R.append('- No generation run (`/eval-test`) for any specialist route, so none is above level 1.')
R.append('- No play by Chris on any grade ' + grade + ' canvas; no voice path tested.')
R.append('- Canvases built for grades 3-5 (sentence-telescope, root-tree, join-the-clauses, plot-mountain, prove-it, clue-words) fit some grade ' + grade + ' actions but were not counted: their problems and serves target older grades.')
open(os.path.join(scope, 'REPORT.md'), 'w').write('\n'.join(R) + '\n')
print(scope, f'{l2}/{n} at level 2+, L1 {cnt[1]}, L0 {cnt[0]}')
