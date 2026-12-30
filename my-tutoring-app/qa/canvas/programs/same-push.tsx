// Same push (K science). Lanes side by side, each with its own ground: ice, wood, grass, a rug. The same push starts a toy on every
// lane, and it slides far on slick ground and stops soon on rough ground. The child first puts a flag on the lane they think the toy
// goes farthest (or stops soonest) on, then pushes; or picks the ground that makes the toy stop at the bone. Push as often as they like.
// params.lanes: 2 to 4 keys of GROUNDS. params.find: 'farthest' | 'shortest' | 'stop' (stop: exactly at the mark). params.mark: for stop, the
// ground whose length the mark stands at. params.toy: 'box' | 'sled' | 'car'. params.pushes: how many pushes the child has (0 for none: they know already).
// params.title: the Panel's title. params.say: { choices }; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  // spoken name, how far one push goes (0 to 1), colour
  const GROUNDS = { ice: ['ice', 0.95, '#bfe9ff'], wood: ['wood', 0.62, '#a86a30'], grass: ['grass', 0.3, '#3f9a4f'], rug: ['rug', 0.2, '#b4456b'], tile: ['tile', 0.72, '#cbd5e1'], sand: ['sand', 0.12, '#e3b566'], gravel: ['gravel', 0.16, '#7c8798'] };
  const given = (Array.isArray(params.lanes) ? params.lanes : []).filter(g => GROUNDS[g]).slice(0, 4), lanes = given.length >= 2 ? given : ['ice', 'rug'];
  const find = ['farthest', 'shortest', 'stop'].includes(params.find) ? params.find : 'farthest', mark = GROUNDS[params.mark] ? params.mark : lanes[0], toy = ['box', 'sled', 'car'].includes(params.toy) ? params.toy : 'box';
  const max = params.pushes == null ? 9 : Math.max(0, Number(params.pushes) || 0);
  const W = 680, LH = lanes.length > 3 ? 84 : 98, X0 = 176, X1 = 560, H = lanes.length * LH + 92;
  const [flag, setFlag] = useState(null), [run, setRun] = useState(0), [there, setThere] = useState(false);
  const best = find === 'stop' ? mark : [...lanes].sort((a, b) => (GROUNDS[b][1] - GROUNDS[a][1]) * (find === 'farthest' ? 1 : -1))[0];
  const now = [flag, run, there].join();
  useEffect(() => {
    lumina.goal(flag === best);
    lumina.scene({ lanes: lanes.map(g => `the ${GROUNDS[g][0]} lane${there ? `: the ${toy} slid ${Math.round(GROUNDS[g][1] * 10)} steps` : ''}`), theSamePushOnEveryLane: true, pushes: run, theFlagIsOn: flag ? `the ${GROUNDS[flag][0]} lane` : 'no lane', ...(find === 'stop' ? { theBoneIs: `${Math.round(GROUNDS[mark][1] * 10)} steps along every lane` } : {}) });
  }, [now]);
  useEffect(() => { const q = params.say; if (q && Array.isArray(q.choices)) lumina.answer(GROUNDS[best][0], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  useEffect(() => { if (!run) return; const t = setTimeout(() => setThere(true), 1500); return () => clearTimeout(t); }, [run]);
  const canPush = run < max && (run === 0 || there);
  const push = () => { if (!canPush) return; setThere(false); setRun(r => r + 1); playSound('whoosh', { loud: 0.5 }); };

  const skin = (g, y) => { const w = X1 + 34 - 130, h = LH - 12; return <g><rect x="130" y={y} width={w} height={h} rx="10" fill={GROUNDS[g][2]} /><rect x="130" y={y} width={w} height={h} rx="10" fill={Art.fill.shade} opacity="0.45" />
    {g === 'ice' && [170, 300, 420, 530].map((x, k) => <path key={x} d={`M ${x} ${y + 16 + (k % 2) * 34} l 34 -8 m -22 14 l 14 -4`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />)}
    {g === 'wood' && [0.34, 0.67].map(f => <path key={f} d={`M 134 ${y + h * f} H ${130 + w - 4}`} stroke="#5f3413" strokeWidth="2.5" />)}{g === 'wood' && [220, 390, 520].map((x, k) => <ellipse key={x} cx={x} cy={y + h * (0.17 + 0.33 * k)} rx="12" ry="4" fill="none" stroke="#6b3f1a" strokeWidth="2" />)}
    {g === 'tile' && <g stroke="#8794a8" strokeWidth="2.5">{Array.from({ length: 9 }, (_, k) => <path key={k} d={`M ${176 + k * 46} ${y + 2} V ${y + h - 2}`} />)}<path d={`M 132 ${y + h / 2} H ${128 + w}`} /></g>}
    {g === 'grass' && Array.from({ length: 34 }, (_, k) => <path key={k} d={`M ${142 + (k * 53) % (w - 26)} ${y + 24 + (k * 17) % (h - 26)} l 3 -14 l 4 12 l 5 -15 l 3 17`} stroke="#8be28f" strokeWidth="2.5" fill="none" strokeLinejoin="round" />)}
    {g === 'rug' && Array.from({ length: 60 }, (_, k) => <path key={k} d={`M ${142 + (k * 37) % (w - 26)} ${y + 12 + (k * 23) % (h - 20)} q 5 -9 10 0`} stroke={k % 2 ? '#fbcfe8' : '#f9a8d4'} strokeWidth="3" fill="none" strokeLinecap="round" />)}
    {(g === 'sand' || g === 'gravel') && Array.from({ length: 70 }, (_, k) => <circle key={k} cx={140 + (k * 41) % (w - 20)} cy={y + 8 + (k * 29) % (h - 14)} r={g === 'sand' ? 2.2 : 4 + (k % 3)} fill={g === 'sand' ? '#a9742a' : ['#a8b2c1', '#5b6678', '#c3cbd6'][k % 3]} />)}</g>; };
  const pic = (name, x, y, s, more) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle" {...more}>⬜</Drawn>;
  return (
    <Panel title={params.title || 'Same Push'} caption={max ? 'Tap a flag to choose a lane. Tap the hand to push them all the same.' : 'Tap a flag to choose a lane. Tap a lane to hear its name.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        {lanes.map((g, i) => { const y = 10 + i * LH, m = y + (LH - 12) / 2, d = GROUNDS[g][1] * (X1 - X0); return <g key={g}>
          <g id={'lane-' + g} role="button" aria-label={GROUNDS[g][0]} onClick={() => lumina.say(GROUNDS[g][0])} style={{ cursor: 'pointer' }}>{skin(g, y)}<rect x="14" y={y} width="108" height={LH - 12} rx="10" fill="#1b2a4c" stroke="#8fb4e8" strokeWidth="2" /><text x="68" y={m + 7} fontSize="20" fontWeight="700" fill="#e2e8f0" textAnchor="middle">{GROUNDS[g][0]}</text></g>
          <g style={{ pointerEvents: 'none' }}><path d={`M ${X0 + 28} ${y} v ${LH - 12}`} stroke="#fff" strokeWidth="4" strokeDasharray="8 6" />
            {find === 'stop' && <g transform={`translate(${X0 + GROUNDS[mark][1] * (X1 - X0)} ${m + 16})`}>{pic('bone', 0, 0, 46, { lift: true })}</g>}
            <g key={g + '-' + run} style={{ transform: `translateX(${run ? d : 0}px)`, animation: run ? `sp${g} 1.4s cubic-bezier(.1,.7,.3,1) both` : 'none' }}><g transform={toy === 'car' ? `translate(${2 * X0} 0) scale(-1 1)` : ''}>{pic(toy, X0, m - 4, toy === 'box' ? 50 : 64)}</g></g><style>{`@keyframes sp${g}{from{transform:translateX(0)}to{transform:translateX(${d}px)}}`}</style></g>
          <g id={'flag-' + g} role="button" aria-label={'flag for the ' + GROUNDS[g][0] + ' lane'} onClick={() => { setFlag(f => (f === g ? null : g)); playSound('pop', { loud: 0.35 }); }} style={{ cursor: 'pointer' }}><rect x="604" y={y} width="64" height={LH - 12} rx="12" fill="#1b2a4c" stroke={flag === g ? '#fff' : '#8fb4e8'} strokeWidth={flag === g ? 4 : 2} strokeDasharray={flag === g ? 'none' : '8 6'} /><g style={{ pointerEvents: 'none', opacity: flag === g ? 1 : 0.28 }}><path d={`M 624 ${m + 24} V ${m - 24}`} stroke="#fef3c7" strokeWidth="5" strokeLinecap="round" /><path d={`M 626 ${m - 24} L 656 ${m - 12} L 626 ${m} Z`} fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.5" /></g></g></g>; })}
        {max > 0 && <g id="push" role="button" aria-label="push" onClick={push} opacity={canPush ? 1 : 0.4} style={{ cursor: 'pointer' }}><rect x="130" y={H - 74} width="220" height="64" rx="16" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" />{pic('hand', 178, H - 44, 46)}<path d={`M 214 ${H - 42} h 96 m -18 -15 l 18 15 l -18 15`} stroke="#fbbf24" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>}
      </svg>
    </Panel>
  );
}
