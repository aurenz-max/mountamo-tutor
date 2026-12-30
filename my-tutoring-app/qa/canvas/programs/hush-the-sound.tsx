// Hush the sound (K science). A bell or a drum on the left, a bunny on the right. Sound goes out from the bell in rings, and the
// bunny hears what is left of it. The child plays the drum softly or hard, or puts something round the bell: thick soft stuff soaks
// up sound, thin stuff and stuff with holes lets it through. (No hard covers: a real lid over a bell blocks sound too.) Tap the bell to hear it now. Any choice that does the job is right.
// params.source: 'bell' | 'drum'. params.covers: 2 to 5 keys of COVERS (none for a drum round). params.layers: how many fit round it (1 to 3).
// params.loud: how loud the bell is, 5 (as it comes) to 7. params.job: 'sleep' (the bunny sleeps on) | 'wake' (the bunny hears it and gets up, with a cover on). params.title: the Panel's title.
// params.say: { choices } cover names; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 440, COVERS = { pillow: ['pillow', 'pillow', 3], foam: ['foam', 'sponge', 2.5], scarf: ['wool scarf', 'scarf', 2.5], coat: ['thick coat', 'coat', 3], paper: ['paper', 'paper', 0.3], net: ['net', 'net', 0], leaf: ['leaf', 'leaf', 0.2] };
  const covers = (Array.isArray(params.covers) ? params.covers : []).filter(c => COVERS[c]).slice(0, 5), drum = params.source === 'drum', layers = Math.max(1, Math.min(3, Number(params.layers) || 1)), job = params.job === 'wake' ? 'wake' : 'sleep', bell = Math.max(5, Math.min(7, Number(params.loud) || 5));
  const svgRef = useRef(null), [hit, setHit] = useState(null), [run, setRun] = useState(0), [quiet, setQuiet] = useState(0);
  const dnd = useDragDrop({ svgRef, zones: { wrap: { x: 40, y: 50, w: 250, h: 230 } }, reach: 30, onDrop: (c, z) => { setRun(0); if (z) { const on = dnd.inZone('wrap').filter(o => o !== c); if (on.length >= layers) dnd.move(on[0], null); playSound('pop', { loud: 0.3 }); } } });
  useEffect(() => { if (dnd.lifted) lumina.say(COVERS[dnd.lifted][0]); }, [dnd.lifted]);
  const on = dnd.inZone('wrap').filter(c => !(dnd.dragging && dnd.held === c)), base = drum ? { soft: 1, medium: 3, hard: 5 }[hit] || 0 : bell, level = Math.max(0, base - on.reduce((s, c) => s + COVERS[c][2], 0)), loud = level > 2.6;
  const ring = h => { if (h) { setHit(h); setQuiet(n => (h === 'soft' ? Math.min(3, n + 1) : 0)); } const b = h ? { soft: 1, medium: 3, hard: 5 }[h] : bell, l = Math.min(1, Math.max(0.3, h ? b : level) / 5); setRun(r => r + 1); if (drum) playDrum('big', { loud: l }); else [0, 220, 440, 660].forEach(d => setTimeout(() => playNote('E5', { voice: 'bell', loud: l * 0.8 }), d)); };
  const now = on.join() + hit + run + quiet;
  useEffect(() => {
    lumina.goal(job === 'sleep' ? (drum ? quiet >= 3 && !loud : !loud) : on.length > 0 && loud);
    lumina.scene({ sound: drum ? 'a drum' : 'a bell that keeps ringing', ...(drum ? { lastHit: hit || 'not played yet', hitsSinceBunnyLastWoke: quiet } : { roundTheBell: on.map(c => COVERS[c][0]), howManyFit: layers }), theBunny: run ? (loud ? 'heard the sound and is awake' : 'is still asleep') : 'is asleep; the sound was not played since the last change', onTheTray: covers.filter(c => !on.includes(c)).map(c => COVERS[c][0]) });
  }, [now]);
  useEffect(() => { const q = params.say; if (!q || !Array.isArray(q.choices)) return; const best = covers.filter(c => q.choices.includes(COVERS[c][0])).sort((a, b) => (COVERS[b][2] - COVERS[a][2]) * (job === 'sleep' ? 1 : -1))[0]; if (best) lumina.answer(COVERS[best][0], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  const pic = (name, x, y, s) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>;
  const netArt = <g stroke="#e2e8f0" strokeWidth="2.5" fill="none"><rect x="-32" y="-28" width="64" height="56" rx="8" />{[-16, 0, 16].map(d => <path key={d} d={`M ${d} -28 V 28 M -32 ${d} H 32`} />)}</g>;
  const SX = 166, gap = Math.min(120, (W - 30) / Math.max(1, covers.length)), rings = run ? Math.min(8, Math.round(level * 1.4)) : 0;
  const cover = (c, i) => { const held = dnd.held === c, k = on.indexOf(c), home = k >= 0 ? { x: SX + [0, -74, 74][k] * (on.length > 1 ? 1 : 0) + (on.length === 2 ? (k ? 0 : 60) : 0), y: 196 } : { x: W / 2 + (i - (covers.length - 1) / 2) * gap, y: 380 }, q = dnd.pos(c, home), big = k >= 0 ? (on.length === 1 ? 1.9 : 1.45) : 1;
    return <g key={c} {...dnd.item(c)} aria-label={COVERS[c][0]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .25s ease-out' }}><circle r="44" fill="#fff" fillOpacity={held ? 0.16 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" /><g style={{ pointerEvents: 'none' }} transform={`scale(${big})`}>{c === 'net' ? netArt : pic(COVERS[c][1], 0, 0, 72)}</g></g>; };
  return (
    <Panel title={params.title || 'Hush the Sound'} caption={drum ? 'Tap a hand to play the drum: soft, medium or hard.' : 'Drag something onto the bell. Tap the sound button to hear it.'}>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`@keyframes hsRing{0%{opacity:0}25%{opacity:1}100%{opacity:.75}}@keyframes hsShake{25%{transform:rotate(4deg)}75%{transform:rotate(-4deg)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="hsClip"><rect x="8" y="8" width={W - 16} height="302" rx="16" /></clipPath>
        <g clipPath="url(#hsClip)" style={{ pointerEvents: 'none' }}><rect width={W} height="312" fill={job === 'wake' ? '#4f6fa8' : '#2b2f63'} /><rect width={W} height="312" fill={Art.fill.shade} opacity="0.4" /><rect x="430" y="34" width="86" height="78" rx="6" fill={job === 'wake' ? '#7cc4f5' : '#0a0f2e'} stroke="#c7b8f5" strokeWidth="5" />{job === 'wake' ? <Art.Sun x={474} y={72} r={15} /> : <Art.Moon x={474} y={70} r={18} />}<rect y="262" width={W} height="50" fill="#6d4526" /><path d={`M 0 262 H ${W}`} stroke="#d9a066" strokeWidth="3" />
          <rect x="90" y="246" width="152" height="18" rx="4" fill="#a86a30" stroke="#f0b574" strokeWidth="2" />
          <g key={'s' + run} style={run ? { animation: 'hsShake .15s linear 8', transformOrigin: `${SX}px 240px` } : undefined}>{drum ? pic('drum', SX, 190, 130) : pic('bell', SX, 186, 136)}</g></g>
        <rect {...dnd.zone('wrap')} x="40" y="50" width="250" height="230" rx="18" fill="transparent" stroke="#fff" strokeOpacity={dnd.held ? 0.75 : 0} strokeWidth="3" strokeDasharray="9 7" />
        <g style={{ pointerEvents: 'none' }}>{Array.from({ length: rings }, (_, k) => <path key={k + '-' + run} d={`M ${SX + 96 + k * 30} ${168 - 26 - k * 6} Q ${SX + 124 + k * 34} 168 ${SX + 96 + k * 30} ${168 + 26 + k * 6}`} stroke="#c4b5fd" strokeWidth={3 + level * 0.8} fill="none" strokeLinecap="round" style={{ animation: `hsRing .6s ${k * 0.1}s ease-out both` }} />)}
          {drum && [0, 1, 2].map(k => <circle key={k} cx={SX - 34 + k * 34} cy="70" r="11" fill={k < quiet ? '#c4b5fd' : '#1b2a4c'} stroke="#c4b5fd" strokeWidth="3" />)}
          <Buddy kind="bunny" x={560} y={276} size={0.88} mood={run && loud ? 'surprised' : 'sleepy'} act={run && loud ? 'jump' : 'sleep'} actKey={run} /></g>
        {!drum && covers.map((c, i) => (dnd.held === c ? null : on.includes(c) ? cover(c, i) : null))}
        <rect x="8" y="320" width={W - 16} height="112" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {!drum && <g id="ring" role="button" aria-label="play the bell" onClick={() => ring()} style={{ cursor: 'pointer' }}><rect x="306" y="226" width="84" height="76" rx="16" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" /><path d="M 324 256 h 12 l 16 -14 v 44 l -16 -14 h -12 Z" fill="#fbbf24" /><path d="M 362 252 q 8 12 0 24 M 370 244 q 14 20 0 40" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" /></g>}
        {drum && ['soft', 'medium', 'hard'].map((h, i) => <g key={h} id={'hit-' + h} role="button" aria-label={h} onClick={() => { ring(h); lumina.say(h); }} style={{ cursor: 'pointer' }}><rect x={118 + i * 156} y="330" width="136" height="92" rx="16" fill={hit === h ? '#e2e8f0' : '#1b2a4c'} stroke={hit === h ? '#fff' : '#fbbf24'} strokeWidth="3" /><g style={{ pointerEvents: 'none' }}>{pic('hand-down', 118 + i * 156 + 48, 372, 30 + i * 14)}<path d={`M ${118 + i * 156 + 98} ${372 - 8 - i * 8} v ${20 + i * 14} m ${-7 - i * 2} ${-8 - i * 2} l ${7 + i * 2} ${8 + i * 2} l ${7 + i * 2} ${-8 - i * 2}`} stroke={hit === h ? '#b45309' : '#fbbf24'} strokeWidth={4 + i * 2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g></g>)}
        {!drum && covers.map((c, i) => (dnd.held === c || on.includes(c) ? null : cover(c, i)))}{!drum && covers.map((c, i) => (dnd.held === c ? cover(c, i) : null))}
      </svg>
    </Panel>
  );
}
