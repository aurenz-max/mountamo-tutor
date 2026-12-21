function Display({ params, lumina }) {
  // Clause Train: two complete thoughts are two train cars. A linking word between them couples them into one
  // sentence and says how they relate: and adds, but contrasts, so gives a result, because gives a reason. With and,
  // but and so, a comma goes before the link; with because in the middle, no comma. Two cars touching with nothing
  // between them is a run-on. Each row's gap has a comma hook and a coupler hook. The child taps a tile in the tray
  // (a link word or the comma; tiles are never used up) and then a hook; tapping a filled hook with no tile picked
  // empties it. Tapping a car reads the row's sentence as it stands.
  // params.rows: [{ id, a, b, accept: [[comma (true|false), link]] }], up to 3; accept is read by the goal only.
  // params.links: the coupler tiles offered. params.distinct: true when every row must be joined a different way.
  const rows = (Array.isArray(params.rows) && params.rows.length ? params.rows : [
    { id: 'a', a: 'I fed the cat', b: 'I gave it water', accept: [[true, 'and']] },
  ]).slice(0, 3);
  const links = Array.isArray(params.links) && params.links.length ? params.links : ['and', 'but', 'so', 'because'];

  const [joint, setJoint] = useState(() => Object.fromEntries(rows.map(r => [r.id, { comma: false, link: '' }])));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = t => { picked.current = t; setPick(t); };

  const okRow = r => (r.accept || []).some(([c, l]) => joint[r.id].comma === c && joint[r.id].link === l);
  const keys = rows.map(r => (joint[r.id].comma ? ',' : '') + joint[r.id].link);
  const goalMet = rows.every(okRow) && (!params.distinct || new Set(keys).size === rows.length);
  const sentence = r => r.a + (joint[r.id].comma ? ',' : '') + (joint[r.id].link ? ' ' + joint[r.id].link : '') + ' ' + r.b + '.';

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      rows: rows.map((r, i) => `row ${i + 1}: "${sentence(r)}"${joint[r.id].link ? '' : ' (no link yet)'}`).join('; '),
      tilePicked: pick === null ? 'none' : pick,
      ...(params.distinct ? { mustDiffer: 'each row joined a different way' } : {}),
    });
  }, [joint, pick, goalMet]);

  const tapTile = t => { if (t !== ',') lumina.say(t); choose(picked.current === t ? null : t); };
  const tapHook = (id, kind) => {
    const t = picked.current;
    if (t === null) { setJoint(o => ({ ...o, [id]: kind === 'comma' ? { ...o[id], comma: false } : { ...o[id], link: '' } })); return; }
    if ((kind === 'comma') !== (t === ',')) return;
    setJoint(o => ({ ...o, [id]: kind === 'comma' ? { ...o[id], comma: true } : { ...o[id], link: t } }));
  };

  const W = 700, RH = 120, TOP = 12, FS = 21;
  const H = TOP + rows.length * RH + 96;
  const carW = t => Math.max(120, t.length * FS * 0.55 + 30);
  const car = (x, y, w, text, id, fill) => <g onClick={() => lumina.say(sentence(rows.find(r => r.id === id)))} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={w} height="54" rx="8" fill={fill} stroke="#0f172a" strokeWidth="2" />
    <circle cx={x + 24} cy={y + 60} r="9" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
    <circle cx={x + w - 24} cy={y + 60} r="9" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
    <text x={x + w / 2} y={y + 29} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="700" fill="#0f172a">{text}</text>
  </g>;

  return (
    <Panel title="Clause Train" caption="Tap a tile, then a hook between the cars. Tap a car to hear the sentence.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {rows.map((r, i) => {
          const y = TOP + i * RH + 30, wa = carW(r.a), wb = carW(r.b + '.');
          const gap = 156, total = wa + gap + wb, sc = Math.min(1, (W - 20) / total);
          const j = joint[r.id];
          return <g key={r.id} transform={`translate(${(W - total * sc) / 2}, ${y * (1 - sc)}) scale(${sc})`}>
            <line x1="0" y1={y + 72} x2={total} y2={y + 72} stroke="#475569" strokeWidth="4" />
            {car(0, y, wa, r.a, r.id, '#bae6fd')}
            <g id={'comma-' + r.id} onClick={() => tapHook(r.id, 'comma')} style={{ cursor: 'pointer' }}>
              <rect x={wa + 6} y={y + 6} width="36" height="42" rx="8" fill={j.comma ? '#fde68a' : '#0f172a'} stroke={j.comma ? '#b45309' : '#64748b'}
                strokeWidth="2.5" strokeDasharray={j.comma ? '' : '6 5'} />
              {j.comma ? <text x={wa + 24} y={y + 32} textAnchor="middle" dominantBaseline="middle" fontSize="34" fontWeight="800" fill="#422006">,</text> : null}
            </g>
            <g id={'link-' + r.id} onClick={() => tapHook(r.id, 'link')} style={{ cursor: 'pointer' }}>
              <rect x={wa + 48} y={y + 6} width="102" height="42" rx="21" fill={j.link ? '#fde68a' : '#0f172a'} stroke={j.link ? '#b45309' : '#64748b'}
                strokeWidth="2.5" strokeDasharray={j.link ? '' : '6 5'} />
              {j.link ? <text x={wa + 99} y={y + 28} textAnchor="middle" dominantBaseline="middle" fontSize={j.link.length > 5 ? 18 : 22} fontWeight="800" fill="#422006">{j.link}</text> : null}
            </g>
            {car(wa + gap, y, wb, r.b + '.', r.id, '#bbf7d0')}
          </g>;
        })}
        {[...links, ','].map((t, k) => {
          const n = links.length + 1, tw = 108, x = (W - n * (tw + 12)) / 2 + k * (tw + 12), y = H - 78, on = pick === t;
          return <g key={t} id={t === ',' ? 'tile-comma' : 'tile-' + t} onClick={() => tapTile(t)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width={tw} height="56" rx="28" fill="#fde68a" stroke={on ? '#38bdf8' : '#b45309'} strokeWidth={on ? 5 : 2} />
            <text x={x + tw / 2} y={y + (t === ',' ? 24 : 30)} textAnchor="middle" dominantBaseline="middle" fontSize={t === ',' ? 40 : 22} fontWeight="800" fill="#422006">{t}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
