function Display({ params, lumina }) {
  // A short family story, an empty family tree of linked circles (parents above their children, brothers and sisters
  // side by side under one parent) and face cards in a tray. The child taps a face, then a circle (or the tray).
  // params.story: lines of the story. params.people: { name: { face, parent, grown } } (parent is a name in the story or absent; a grown-up's face is drawn larger than a child's).
  // params.slots: [generation 0-2, column 0-3, parent slot index or -1], one circle per person.
  // Nothing shows whether a person is in the right circle: the lesson's Check does that.
  const people = params.people && typeof params.people === 'object' && Object.keys(params.people).length
    ? params.people : { Sam: { face: '👨' }, Mia: { face: '👧', parent: 'Sam' } };
  const names = Object.keys(people).slice(0, 5);
  const slots = (Array.isArray(params.slots) && params.slots.length === names.length ? params.slots : names.map((_, i) => [i, 0, i - 1]))
    .map(s => ({ gen: Number(s[0]) || 0, col: Number(s[1]) || 0, parent: Number(s[2]) }));
  const story = (Array.isArray(params.story) ? params.story : ['Mia lives with her dad, Sam.']).map(String).slice(0, 4);

  const [at, setAt] = useState(() => { const a = {}; for (const n of names) a[n] = null; return a; });
  const [pick, setPick] = useState(null);

  const whoIn = k => names.find(n => at[n] === k) || null;
  const goalMet = names.every(n => at[n] !== null) && names.every(n => {
    const par = people[n].parent;
    const up = slots[at[n]].parent;
    if (!par || !people[par]) return up < 0;
    return up >= 0 && whoIn(up) === par;
  });

  useEffect(() => {
    lumina.goal(goalMet);
    const rel = k => { const p = slots[k].parent; return p >= 0 ? `under circle ${p + 1}` : 'at the top'; };
    lumina.scene({
      story: story.join(' '),
      circles: slots.map((s, k) => `circle ${k + 1} (${rel(k)}): ${whoIn(k) || 'empty'}`).join('; '),
      inTray: names.filter(n => at[n] === null).join(', ') || 'nobody',
    });
  }, [at, goalMet]);

  const tapCard = n => setPick(p => (p === n ? null : n));
  const tapSlot = k => {
    if (!pick) { const n = whoIn(k); if (n) setPick(n); return; }
    setAt(A => { const B = { ...A }, here = names.find(n => A[n] === k); if (here && here !== pick) B[here] = A[pick]; B[pick] = k; return B; });
    setPick(null);
  };
  const tapTray = () => { if (pick) { setAt(A => ({ ...A, [pick]: null })); setPick(null); } };

  const W = 680;
  const STORY_H = 26 + story.length * 26;
  const TREE_X = 20, TREE_W = 470, GEN_H = 116;
  const maxGen = Math.max(...slots.map(s => s.gen));
  const TREE_Y = STORY_H + 30;
  const TREE_H = (maxGen + 1) * GEN_H + 10;
  const maxCol = Math.max(...slots.map(s => s.col));
  const colW = Math.min(150, (TREE_W - 40) / (maxCol + 1));
  const slotXY = k => ({ x: TREE_X + TREE_W / 2 + (slots[k].col - maxCol / 2) * colW, y: TREE_Y + 60 + slots[k].gen * GEN_H });
  const TRAY_X = 510, TRAY_W = 150;
  const H = Math.max(TREE_Y + TREE_H, TREE_Y + names.length * 86 + 10) + 16;
  const tray = names.filter(n => at[n] === null);
  const R = 34;

  const face = (n, x, y) => {
    const on = pick === n;
    return <g key={n} id={'person-' + n} onClick={e => { e.stopPropagation(); at[n] === null ? tapCard(n) : tapSlot(at[n]); }} style={{ cursor: 'pointer' }}>
      <circle cx={x} cy={y} r={R - 4} fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
      <Drawn x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={people[n].grown ? 56 : 42} style={{ pointerEvents: 'none' }}>{people[n].face || '🙂'}</Drawn>
      <rect x={x - 34} y={y + R - 2} width="68" height="24" rx="8" fill="#0f172a" stroke="#475569" />
      <text x={x} y={y + R + 15} textAnchor="middle" fontSize="16" fill="#e2e8f0" style={{ pointerEvents: 'none' }}>{n}</text>
    </g>;
  };

  return (
    <Panel title="Family Tree" caption="Tap a person, then a circle. Tap the tray to take someone back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect id="story" x="20" y="12" width={W - 40} height={STORY_H} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {story.map((l, i) => <text key={'l' + i} x="40" y={42 + i * 26} fontSize="18" fill="#e2e8f0">{l}</text>)}
        <rect x={TREE_X} y={TREE_Y} width={TREE_W} height={TREE_H} rx="14" fill="#12301f" stroke="#4d8a63" strokeWidth="2" />
        {slots.map((s, k) => {
          if (s.parent < 0 || !slots[s.parent]) return null;
          const a = slotXY(s.parent), b = slotXY(k), mid = (a.y + b.y) / 2 + 6;
          const d = `M${a.x} ${a.y + R + 22} V${mid} H${b.x} V${b.y - R}`; return <g key={'e' + k} fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke="#7a4c22" strokeWidth="9" /><path d={d} stroke="#c98a4b" strokeWidth="3.5" /></g>;
        })}
        {slots.map((s, k) => {
          const p = slotXY(k), n = whoIn(k);
          return <g key={'s' + k}>
            <g id={'slot-' + k} onClick={() => tapSlot(k)} style={{ cursor: 'pointer' }}>
              <circle cx={p.x} cy={p.y} r={R} fill="#0f172a" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />
            </g>
            {n && face(n, p.x, p.y)}
          </g>;
        })}
        <g id="tray" onClick={tapTray}>
          <rect x={TRAY_X} y={TREE_Y} width={TRAY_W} height={H - TREE_Y - 16} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {tray.map((n, j) => face(n, TRAY_X + TRAY_W / 2, TREE_Y + 44 + j * 86))}
      </svg>
    </Panel>
  );
}
