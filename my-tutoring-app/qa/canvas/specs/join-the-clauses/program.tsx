function Display({ params, lumina }) {
  // Clause Train: two complete thoughts are two train cars. A linking word between them couples them into one
  // sentence and says how they relate: and adds, but contrasts, so gives a result, because gives a reason. With and,
  // but and so, a comma goes before the link; with because in the middle, no comma. Two cars touching with nothing
  // between them is a run-on. Each row's gap has a comma hook and a coupler hook. The child taps a tile in the tray
  // (a link word or the comma; tiles are never used up) and then a hook; tapping a filled hook with no tile picked
  // empties it. Tapping a car reads the row's sentence as it stands.
  // params.rows: [{ id, a, b, accept: [[comma (true|false), link]] }], up to 3; accept is read by the goal only.
  // params.links: the coupler tiles offered. params.distinct: true when every row must be joined a different way.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );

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
    <rect x={x + 6} y={y + 50} width={w - 12} height="9" rx="2" fill="#334155" stroke="#8ea3c7" strokeWidth="1.2" />
    {paint(fill, <rect x={x} y={y} width={w} height="54" rx="6" />, { over: 'url(#jcLight)' })}<path d={`M ${x + 4} ${y + 7} H ${x + w - 4} M ${x + 4} ${y + 47} H ${x + w - 4}`} stroke="#fff" strokeOpacity="0.35" strokeWidth="1.6" />
    {[x + 8, x + w - 8].flatMap(cx => [y + 14, y + 40].map(cy => <circle key={cx + '-' + cy} cx={cx} cy={cy} r="1.8" fill="#fff" opacity="0.5" />))}
    {[x + 24, x + w - 24].map(cx => tyre(cx, y + 60, 10.5, cx))}
    <text x={x + w / 2} y={y + 29} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="700" fill="#ffffff">{text}</text>
  </g>;

  return (
    <Panel title="Clause Train" caption="Tap a tile, then a hook between the cars. Tap a car to hear the sentence.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <defs><linearGradient id="jcLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="0.3" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.32" /></linearGradient><linearGradient id="jcBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1b8" /><stop offset="0.5" stopColor="#fbd768" /><stop offset="1" stopColor="#dda52e" /></linearGradient></defs>
        <Art.Sky w={W} h={H} time="night" /><Art.Stars w={W} h={H - 100} n={26} seed={4} dots />
        {rows.map((r, i) => {
          const y = TOP + i * RH + 30, wa = carW(r.a), wb = carW(r.b + '.');
          const gap = 156, total = wa + gap + wb, sc = Math.min(1, (W - 20) / total);
          const j = joint[r.id];
          return <g key={r.id} transform={`translate(${(W - total * sc) / 2}, ${y * (1 - sc)}) scale(${sc})`}>
            <path d={`M -8 ${y + 77} H ${total + 8}`} stroke="#6b4423" strokeWidth="7" strokeDasharray="12 8" /><path d={`M -8 ${y + 72} H ${total + 8}`} stroke="#64748b" strokeWidth="5" /><path d={`M -8 ${y + 70.5} H ${total + 8}`} stroke="#e2e8f0" strokeWidth="1.6" />
            {car(0, y, wa, r.a, r.id, '#1f5f96')}
            <g id={'comma-' + r.id} onClick={() => tapHook(r.id, 'comma')} style={{ cursor: 'pointer' }}>
              <rect x={wa + 6} y={y + 6} width="36" height="42" rx="8" fill={j.comma ? 'url(#jcBrass)' : '#0b1224'} stroke={j.comma ? '#fff3c4' : '#94a3b8'}
                strokeWidth="2.5" strokeDasharray={j.comma ? '' : '6 5'} />
              {j.comma ? <text x={wa + 24} y={y + 32} textAnchor="middle" dominantBaseline="middle" fontSize="34" fontWeight="800" fill="#422006">,</text> : null}
            </g>
            <g id={'link-' + r.id} onClick={() => tapHook(r.id, 'link')} style={{ cursor: 'pointer' }}>
              <rect x={wa + 48} y={y + 6} width="102" height="42" rx="21" fill={j.link ? 'url(#jcBrass)' : '#0b1224'} stroke={j.link ? '#fff3c4' : '#94a3b8'}
                strokeWidth="2.5" strokeDasharray={j.link ? '' : '6 5'} />
              {j.link ? <text x={wa + 99} y={y + 28} textAnchor="middle" dominantBaseline="middle" fontSize={j.link.length > 5 ? 18 : 22} fontWeight="800" fill="#422006">{j.link}</text> : null}
            </g>
            {car(wa + gap, y, wb, r.b + '.', r.id, '#1d6b4a')}
          </g>;
        })}
        {[...links, ','].map((t, k) => {
          const n = links.length + 1, tw = 108, x = (W - n * (tw + 12)) / 2 + k * (tw + 12), y = H - 78, on = pick === t;
          return <g key={t} id={t === ',' ? 'tile-comma' : 'tile-' + t} onClick={() => tapTile(t)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width={tw} height="56" rx="28" fill="url(#jcBrass)" stroke={on ? '#38bdf8' : '#fff3c4'} strokeWidth={on ? 5 : 2} />
            <text x={x + tw / 2} y={y + (t === ',' ? 24 : 30)} textAnchor="middle" dominantBaseline="middle" fontSize={t === ',' ? 40 : 22} fontWeight="800" fill="#422006">{t}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
