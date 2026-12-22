function Display({ params, lumina }) {
  // Plot Mountain: a story builds. A problem appears, things get harder to a turning point, then the problem settles.
  // The story's events sit in order on cards along the bottom; above each card is a point on a tension graph. The child
  // raises or lowers each point (the up and down buttons) to show how tense that moment is, and the points join into
  // the story's shape. Where the problem asks, the child also tags events with the labels beginning, problem, turning
  // point and ending (tap a label, then a card; tap a tagged card with no label picked to take its tag off).
  // params.events: [{ id, text }] in story order, 3 to 6. params.tension: ranks per event (read by the goal only; a
  //   higher rank must sit higher; equal ranks are free). params.check: 'peak' (only the top event must be highest)
  //   or 'order'. params.heights: starting levels (0 to 5), default all 0. params.fixed: true locks the heights.
  // params.labels: { beginning, problem, turning, ending } event ids, when tagging is asked (read by the goal only).
  const events = (Array.isArray(params.events) && params.events.length ? params.events : [
    { id: 'a', text: 'Ana gets a new kite.' }, { id: 'b', text: 'The wind pulls it into a tree.' }, { id: 'c', text: 'Ana flies it in the park.' },
  ]).slice(0, 6);
  const n = events.length;
  const tension = Array.isArray(params.tension) ? params.tension : events.map(() => 1);
  const fixed = !!params.fixed;
  const LABELS = [{ k: 'beginning', text: 'beginning', color: '#86efac' }, { k: 'problem', text: 'problem', color: '#fde68a' },
    { k: 'turning', text: 'turning point', color: '#fca5a5' }, { k: 'ending', text: 'ending', color: '#93c5fd' }];
  const wantLabels = params.labels || null;

  const [h, setH] = useState(() => events.map((_, i) => (Array.isArray(params.heights) ? params.heights[i] || 0 : 0)));
  const [tags, setTags] = useState({});
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = k => { picked.current = k; setPick(k); };

  const peak = tension.indexOf(Math.max(...tension));
  const shapeOk = params.check === 'peak'
    ? h.every((v, i) => i === peak || v < h[peak])
    : tension.every((ti, i) => tension.every((tj, j) => !(ti < tj) || h[i] < h[j]));
  const labelsOk = !wantLabels || LABELS.every(l => tags[l.k] === wantLabels[l.k]);
  const goalMet = shapeOk && labelsOk;

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      story: events.map((e, i) => `${i + 1}. ${e.text} (height ${h[i]} of 5${Object.keys(tags).filter(k => tags[k] === e.id).map(k => ', tagged ' + LABELS.find(l => l.k === k).text).join('')})`).join(' '),
      labelPicked: pick ? LABELS.find(l => l.k === pick).text : 'none',
    });
  }, [h, tags, pick, goalMet]);

  const bump = (i, d) => { if (fixed) return; setH(o => o.map((v, k) => (k === i ? Math.max(0, Math.min(5, v + d)) : v))); };
  const tapCard = e => {
    lumina.say(e.text);
    if (!wantLabels) return;
    const k = picked.current;
    if (k === null) { setTags(o => Object.fromEntries(Object.entries(o).filter(([, id]) => id !== e.id))); return; }
    setTags(o => { const n2 = Object.fromEntries(Object.entries(o).filter(([kk, id]) => id !== e.id && kk !== k)); n2[k] = e.id; return n2; });
    choose(null);
  };

  const W = 700, GT = 24, LV = 36, GB = GT + 5 * LV, CW = Math.min(108, (W - 52) / n - 9);
  const cx = i => (n === 1 ? W / 2 : 26 + CW / 2 + i * ((W - 52 - CW) / (n - 1)));
  const py = i => GB - h[i] * LV;
  const BY = GB + 22, TY = BY + 46, CY = TY + (wantLabels ? 34 : 0), CH = 112;
  const H = CY + CH + (wantLabels ? 86 : 16);
  const wrap = t => {
    const out = []; let line = '';
    t.split(' ').forEach(w => { if ((line + ' ' + w).trim().length > 13 && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
    if (line) out.push(line);
    return out;
  };

  return (
    <Panel title="Plot Mountain" caption={wantLabels ? 'Set how tense each moment is, then tap a label and a card to tag it. Tap a card to hear it.' : 'Raise or lower each point to show how tense that moment of the story is. Tap a card to hear it.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x="20" y={GT - 22} width={W - 40} height={5 * LV + 36} rx="12" fill="#1e293b" />
        {[0, 1, 2, 3, 4, 5].map(l => <line key={l} x1="34" x2={W - 34} y1={GB - l * LV} y2={GB - l * LV} stroke="#334155" strokeWidth="1.5" />)}
        <text x="30" y={GT - 7} fontSize="14" fill="#94a3b8">more tense</text>
        <text x="30" y={GB + 14} fontSize="14" fill="#94a3b8">calm</text>
        <polyline points={events.map((_, i) => `${cx(i)},${py(i)}`).join(' ')} fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinejoin="round" />
        {events.map((e, i) => <g key={e.id}>
          <circle cx={cx(i)} cy={py(i)} r="11" fill="#fbbf24" stroke="#78350f" strokeWidth="2.5" />
          {fixed ? null : <>
            <g id={'up-' + e.id} onClick={() => bump(i, 1)} style={{ cursor: 'pointer' }}>
              <rect x={cx(i) - 44} y={BY} width="40" height="38" rx="8" fill="#334155" stroke="#94a3b8" />
              <text x={cx(i) - 24} y={BY + 21} textAnchor="middle" dominantBaseline="middle" fontSize="20" fill="#f8fafc">▲</text>
            </g>
            <g id={'down-' + e.id} onClick={() => bump(i, -1)} style={{ cursor: 'pointer' }}>
              <rect x={cx(i) + 4} y={BY} width="40" height="38" rx="8" fill="#334155" stroke="#94a3b8" />
              <text x={cx(i) + 24} y={BY + 21} textAnchor="middle" dominantBaseline="middle" fontSize="20" fill="#f8fafc">▼</text>
            </g>
          </>}
          {Object.keys(tags).filter(k => tags[k] === e.id).map(k => {
            const l = LABELS.find(x => x.k === k);
            return <g key={k}><rect x={cx(i) - CW / 2} y={TY} width={CW} height="28" rx="8" fill={l.color} />
              <text x={cx(i)} y={TY + 15} textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="800" fill="#0f172a">{l.text}</text></g>;
          })}
          <g id={'card-' + e.id} onClick={() => tapCard(e)} style={{ cursor: 'pointer' }}>
            <rect x={cx(i) - CW / 2} y={CY} width={CW} height={CH} rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <text x={cx(i) - CW / 2 + 8} y={CY + 18} fontSize="12" fontWeight="800" fill="#64748b">{i + 1}</text>
            {wrap(e.text).map((ln, k) => <text key={k} x={cx(i)} y={CY + 36 + k * 18} textAnchor="middle" fontSize="14.5" fill="#0f172a">{ln}</text>)}
          </g>
        </g>)}
        {wantLabels ? LABELS.map((l, k) => {
          const x = 30 + k * 162, y = H - 70, on = pick === l.k;
          return <g key={l.k} id={'label-' + l.k} onClick={() => choose(l.k)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width="150" height="52" rx="12" fill={l.color} stroke={on ? '#38bdf8' : '#0f172a'} strokeWidth={on ? 5 : 2} />
            <text x={x + 75} y={y + 27} textAnchor="middle" dominantBaseline="middle" fontSize="19" fontWeight="800" fill="#0f172a">{l.text}</text>
          </g>;
        }) : null}
      </svg>
    </Panel>
  );
}
