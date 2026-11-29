function Display({ params, lumina }) {
  // Two word rails. Each rail holds three letter tiles and one place after them for an e tile. A child beside the
  // rail shows a picture of the thing they want. The learner slides an e on or off so each word says that thing.
  // params.rails: [{ id, word (three letters), e (true: the e is on at the start),
  //   short: { pic, name }, long: { pic, name } (what the word means without and with the e),
  //   want: 'short' | 'long' (which one the child's bubble shows) }]
  // params.window: true draws, above each word, the picture of the word as it is spelled now.
  const rails = (Array.isArray(params.rails) ? params.rails : [
    { id: 'a', word: 'pin', e: false, short: { pic: '📌', name: 'a pin' }, long: { pic: '🌲', name: 'a pine tree' }, want: 'long' },
    { id: 'b', word: 'cub', e: false, short: { pic: '🐻', name: 'a bear cub' }, long: { pic: '🧊', name: 'an ice cube' }, want: 'short' },
  ]).slice(0, 2);
  const showWindow = params.window === true;

  const [on, setOn] = useState(() => { const m = {}; rails.forEach(r => { m[r.id] = !!r.e; }); return m; });
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = rails.every(r => on[r.id] === (r.want === 'long'));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      rails: rails.map((r, i) => 'rail ' + (i + 1) + ': the tiles spell "' + r.word + (on[r.id] ? 'e' : '') + '"; the child beside it shows a picture of ' + (r.want === 'long' ? r.long : r.short).name
        + (showWindow ? '; the window over the word shows ' + (on[r.id] ? r.long : r.short).name : '')),
      tray: 'an e tile',
    });
  }, [on, goalMet]);

  const W = 680, RH = 132, TRAY_Y = 14 + rails.length * (RH + 10), H = TRAY_Y + 86, T = 64;
  const railY = i => 14 + i * (RH + 10);
  const tileX = k => 150 + k * (T + 8);
  const slot = i => ({ x: tileX(3), y: railY(i) + 34 });
  const TRAY = { x: W / 2 - T / 2, y: TRAY_Y + 11 };

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (from, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ from, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const i = rails.findIndex((_, k) => p.y >= railY(k) && p.y <= railY(k) + RH && p.x >= 130 && p.x <= 520);
    const hit = i >= 0 ? rails[i].id : null;
    setOn(m => { const n = { ...m }; if (d.from && d.from !== hit) n[d.from] = false; if (hit) n[hit] = true; return n; });
  };

  const drawing = (pic, x, y, size) => pic === 'cape'
    ? <g transform={`translate(${x}, ${y}) scale(${size / 56})`}><path d="M -10 -24 Q 0 -16 10 -24 L 26 24 Q 0 14 -26 24 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" /><path d="M -10 -24 Q 0 -30 10 -24" fill="none" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" /></g>
    : <text x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={size} style={{ pointerEvents: 'none' }}>{pic}</text>;
  const tile = (x, y, text, amber) => <g>
    <rect x={x} y={y} width={T} height={T} rx="10" fill={amber ? '#fde68a' : '#f8fafc'} stroke={amber ? '#ca8a04' : '#94a3b8'} strokeWidth="2.5" />
    <text x={x + T / 2} y={y + T / 2 + 3} textAnchor="middle" dominantBaseline="middle" fontSize="40" fontWeight="700" fill="#0f172a" style={{ pointerEvents: 'none' }}>{text}</text>
  </g>;
  const grabbable = (id, from, body) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(from, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{body}</g>;

  const railPic = (r, i) => {
    const y = railY(i), s = slot(i), held = drag && drag.from === r.id, want = r.want === 'long' ? r.long : r.short, now = on[r.id] ? r.long : r.short;
    return <g key={r.id}>
      <rect id={'rail-' + r.id} x="16" y={y} width={W - 32} height={RH} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      {showWindow && <g id={'window-' + r.id}>
        <rect x="30" y={y + 20} width="96" height="92" rx="12" fill="#0f172a" stroke="#94a3b8" strokeWidth="3" />
        {drawing(now.pic, 78, y + 66, 56)}
      </g>}
      <rect x="138" y={y + 104} width="300" height="8" rx="4" fill="#64748b" />
      {String(r.word).slice(0, 3).split('').map((c, k) => <g key={k}>{tile(tileX(k), y + 34, c)}</g>)}
      <rect id={'slot-' + r.id} x={s.x} y={s.y} width={T} height={T} rx="10" fill="none" stroke="#fde68a" strokeWidth="2.5" strokeDasharray="7 6" />
      {on[r.id] && grabbable('e-on-' + r.id, r.id, held ? tile(drag.x - T / 2, drag.y - T / 2, 'e', true) : tile(s.x, s.y, 'e', true))}
      <text x="618" y={y + 92} textAnchor="middle" dominantBaseline="middle" fontSize="50">{i % 2 ? '👦' : '👧'}</text>
      <path d={`M 596 ${y + 62} l -14 -12 l 18 2 Z`} fill="#f8fafc" />
      <rect x="486" y={y + 8} width="104" height="58" rx="20" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
      <g id={'want-' + r.id}>{drawing(want.pic, 538, y + 37, 44)}</g>
    </g>;
  };

  return (
    <Panel title="E on the End" caption="Drag the e tile onto the end of a word. Drag it off to take it away.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {rails.map(railPic)}
        <rect x={W / 2 - 90} y={TRAY_Y} width="180" height="86" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {grabbable('tray-e', null, drag && !drag.from ? tile(drag.x - T / 2, drag.y - T / 2, 'e', true) : tile(TRAY.x, TRAY.y, 'e', true))}
      </svg>
    </Panel>
  );
}
