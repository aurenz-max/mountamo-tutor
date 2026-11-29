function Display({ params, lumina }) {
  // A string of beads in a repeating pattern with some empty knots, and a bowl of loose beads. The child threads a
  // bead onto each empty knot. Nothing shows whether a bead is the right one.
  // params.core: the part that repeats, as colour names (['red', 'blue']).
  // params.length: how many knots the string has. params.gaps: the knot numbers (from 0) that start empty.
  // params.copy: true draws a full model string above and leaves every knot of the work string empty.
  // params.bowl: the colours in the bowl.
  const HEX = { red: '#ef4444', blue: '#3b82f6', green: '#22c55e', yellow: '#facc15' };
  const core = (Array.isArray(params.core) && params.core.length ? params.core : ['red', 'blue']).filter(c => HEX[c]);
  const length = Math.max(3, Math.min(8, Number(params.length) || 6));
  const copy = params.copy === true;
  const want = Array.from({ length }, (_, i) => core[i % core.length]);
  const gaps = copy ? want.map((_, i) => i) : (Array.isArray(params.gaps) ? params.gaps : [length - 1]).filter(i => i >= 0 && i < length);
  const bowl = (Array.isArray(params.bowl) ? params.bowl : ['red', 'blue', 'green']).filter(c => HEX[c]);

  const [put, setPut] = useState({}); // knot number -> colour threaded by the child
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = gaps.every(i => put[i] === want[i]);

  useEffect(() => {
    if (!copy && gaps.length === 1) {
      const g = gaps[0], beside = want[g > 0 ? g - 1 : g + 1];
      lumina.answer(want[g], beside !== want[g] ? [{ says: beside, because: 'copied the bead next to the empty knot' }] : []);
    }
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    const row = want.map((c, i) => (gaps.includes(i) ? put[i] || 'empty' : c));
    lumina.scene(copy
      ? { topString: want.join(', '), bottomString: row.join(', '), bowl: bowl.join(', ') }
      : { string: row.join(', '), bowl: bowl.join(', ') });
  }, [put, goalMet]);

  const W = 680, H = 360, R = 27, GAP = 78, SY = copy ? 176 : 124, MY = 62, BY = 290;
  const kx = i => W / 2 + (i - (length - 1) / 2) * GAP;
  const bx = k => W / 2 + (k - (bowl.length - 1) / 2) * 110;

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const near = gaps.filter(i => Math.abs(p.y - SY) <= 52 && Math.abs(p.x - kx(i)) <= GAP / 2).sort((a, b) => Math.abs(p.x - kx(a)) - Math.abs(p.x - kx(b)))[0];
    setPut(m => { const n = { ...m }; if (d.from !== undefined) delete n[d.from]; if (near !== undefined) n[near] = d.colour; return n; });
  };

  const bead = (x, y, colour, r) => <g>
    <circle cx={x} cy={y} r={r} fill={HEX[colour]} stroke="#0f172a" strokeWidth="3" />
    <circle cx={x - r * 0.32} cy={y - r * 0.34} r={r * 0.22} fill="#ffffff" opacity="0.55" style={{ pointerEvents: 'none' }} />
  </g>;
  const grabbable = (id, what, body) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(what, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{body}</g>;

  const knot = i => {
    const x = kx(i);
    if (!gaps.includes(i)) return <g key={i} id={'given-' + i}>{bead(x, SY, want[i], R)}</g>;
    const held = drag && drag.from === i;
    return <g key={i}>
      <circle id={'knot-' + i} cx={x} cy={SY} r={R} fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="7 6" />
      <circle cx={x} cy={SY} r="5" fill="#94a3b8" style={{ pointerEvents: 'none' }} />
      {put[i] && grabbable('bead-' + i, { colour: put[i], from: i }, held ? bead(drag.x, drag.y, put[i], R) : bead(x, SY, put[i], R))}
    </g>;
  };

  return (
    <Panel title="Bead String" caption="Drag a bead from the bowl onto an empty knot. Drag a bead back to the bowl to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {copy && <g id="model-string">
          <line x1={kx(0) - 50} y1={MY} x2={kx(length - 1) + 50} y2={MY} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
          {want.map((c, i) => <g key={i}>{bead(kx(i), MY, c, R)}</g>)}
        </g>}
        <line x1={kx(0) - 50} y1={SY} x2={kx(length - 1) + 50} y2={SY} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
        {want.map((_, i) => knot(i))}
        <path id="bowl" d={`M ${W / 2 - 210} ${BY - 40} H ${W / 2 + 210} Q ${W / 2 + 190} ${BY + 54} ${W / 2 + 110} ${BY + 54} H ${W / 2 - 110} Q ${W / 2 - 190} ${BY + 54} ${W / 2 - 210} ${BY - 40} Z`} fill="#1e293b" stroke="#475569" strokeWidth="2.5" />
        {bowl.map((c, k) => grabbable('bowl-' + c, { colour: c }, bead(bx(k), BY, c, R)))}
        {drag && drag.from === undefined && <g style={{ pointerEvents: 'none' }}>{bead(drag.x, drag.y, drag.colour, R)}</g>}
      </svg>
    </Panel>
  );
}
