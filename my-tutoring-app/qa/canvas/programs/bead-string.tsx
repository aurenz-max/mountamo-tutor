function Display({ params, lumina }) {
  // A string of beads in a repeating pattern with some empty knots, and a bowl of loose beads. The child threads a
  // bead onto each empty knot. Nothing shows whether a bead is the right one.
  // params.core: the part that repeats, as colour names (['red', 'blue']).
  // params.length: how many knots the string has. params.gaps: the knot numbers (from 0) that start empty.
  // params.copy: true draws a full model string above and leaves every knot of the work string empty.
  // params.bowl: the colours in the bowl.
  // A bead name can also give a shape and a size: 'red-square', 'blue-triangle', 'big-green', 'small-yellow-square'.
  // params.make: every knot starts empty, with no model, and the child makes their own pattern whose part that repeats
  //   is params.make beads long (2 for AB, 3 for ABC), with that many different beads; any such string meets the goal.
  const HEX = { red: '#ef4444', blue: '#3b82f6', green: '#22c55e', yellow: '#facc15' };
  const look = name => { const w = String(name).split('-'); const colour = w.find(x => HEX[x]); if (!colour) return null; return { hex: HEX[colour], shape: w.includes('square') ? 'square' : w.includes('triangle') ? 'triangle' : 'circle', size: w.includes('small') ? 0.62 : 1 }; };
  const make = [2, 3].includes(Number(params.make)) ? Number(params.make) : 0;
  const core = (Array.isArray(params.core) && params.core.length ? params.core : ['red', 'blue']).filter(c => look(c));
  const length = Math.max(3, Math.min(8, Number(params.length) || 6));
  const copy = params.copy === true;
  const want = Array.from({ length }, (_, i) => core[i % core.length]);
  const gaps = copy || make ? want.map((_, i) => i) : (Array.isArray(params.gaps) ? params.gaps : [length - 1]).filter(i => i >= 0 && i < length);
  const bowl = (Array.isArray(params.bowl) ? params.bowl : ['red', 'blue', 'green']).filter(c => look(c));

  const [put, setPut] = useState({}); // knot number -> colour threaded by the child
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  // A made pattern: every knot filled, the first `make` beads all different, and each bead the same as the one `make` before it.
  const madeOk = make > 0 && gaps.every(i => put[i]) && new Set(gaps.slice(0, make).map(i => put[i])).size === make && gaps.every(i => i < make || put[i] === put[i - make]);
  const goalMet = make ? madeOk : gaps.every(i => put[i] === want[i]);

  useEffect(() => {
    if (!copy && !make && gaps.length === 1) {
      const g = gaps[0], beside = want[g > 0 ? g - 1 : g + 1];
      lumina.answer(want[g], beside !== want[g] ? [{ says: beside, because: 'copied the bead next to the empty knot' }] : []);
    }
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    const row = want.map((c, i) => (gaps.includes(i) ? put[i] || 'empty' : c));
    if (make) { lumina.scene({ string: row.join(', '), bowl: bowl.join(', '), task: `make your own pattern whose repeating part is ${make} beads` }); return; }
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

  const bead = (x, y, colour, r0) => { const L = look(colour), r = r0 * L.size; return <g>
    <ellipse cx={x + 4} cy={y + r * 0.5} rx={r} ry={r * 0.72} fill="#000" opacity="0.38" style={{ pointerEvents: 'none' }} />
    {L.shape === 'circle' ? <g><circle cx={x} cy={y} r={r} fill={L.hex} /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} style={{ pointerEvents: 'none' }} /><circle cx={x} cy={y} r={r - 1.2} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.8" style={{ pointerEvents: 'none' }} /></g>
      : L.shape === 'square' ? <g><rect x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} rx="4" fill={L.hex} /><rect x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} rx="4" fill={Art.fill.sheen} stroke="#fff" strokeOpacity="0.45" strokeWidth="1.8" style={{ pointerEvents: 'none' }} /></g>
      : <g><path d={`M ${x} ${y - r * 1.05} L ${x + r * 1.05} ${y + r * 0.8} L ${x - r * 1.05} ${y + r * 0.8} Z`} fill={L.hex} strokeLinejoin="round" /><path d={`M ${x} ${y - r * 1.05} L ${x + r * 1.05} ${y + r * 0.8} L ${x - r * 1.05} ${y + r * 0.8} Z`} fill={Art.fill.sheen} stroke="#fff" strokeOpacity="0.45" strokeWidth="1.8" strokeLinejoin="round" style={{ pointerEvents: 'none' }} /></g>}
    {[-1, 1].map(k => <ellipse key={k} cx={x + k * (r - 3)} cy={y + (L.shape === 'triangle' ? r * 0.3 : 0)} rx="2.6" ry="6" fill="#1a1208" fillOpacity="0.75" style={{ pointerEvents: 'none' }} />)}
  </g>; };
  // A twisted cotton cord with a knot at each end, lying on the table.
  const cord = y => <g strokeLinecap="round" style={{ pointerEvents: 'none' }}><path d={`M ${kx(0) - 48} ${y + 5} H ${kx(length - 1) + 54}`} stroke="#000" strokeOpacity="0.4" strokeWidth="6" /><path d={`M ${kx(0) - 50} ${y} H ${kx(length - 1) + 50}`} stroke="#e3cfa4" strokeWidth="6" /><path d={`M ${kx(0) - 50} ${y} H ${kx(length - 1) + 50}`} stroke="#8f7443" strokeWidth="6" strokeDasharray="2 7" strokeLinecap="butt" />{[kx(0) - 50, kx(length - 1) + 50].map(x => <circle key={x} cx={x} cy={y} r="6.5" fill="#e3cfa4" stroke="#8f7443" strokeWidth="1.5" />)}</g>;
  const grabbable = (id, what, body) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(what, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{body}</g>;

  const knot = i => {
    const x = kx(i);
    if (!gaps.includes(i)) return <g key={i} id={'given-' + i}>{bead(x, SY, want[i], R)}</g>;
    const held = drag && drag.from === i;
    return <g key={i}>
      <circle id={'knot-' + i} cx={x} cy={SY} r={R} fill="#1c1208" fillOpacity="0.8" stroke="#f5e6c8" strokeWidth="2.5" strokeDasharray="7 6" />
      <circle cx={x} cy={SY} r="6" fill="#e3cfa4" style={{ pointerEvents: 'none' }} />
      {put[i] && grabbable('bead-' + i, { colour: put[i], from: i }, held ? bead(drag.x, drag.y, put[i], R) : bead(x, SY, put[i], R))}
    </g>;
  };

  return (
    <Panel title="Bead String" caption="Drag a bead from the bowl onto an empty knot. Drag a bead back to the bowl to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="table" life={false} decor={false} />
        {copy && <g id="model-string">
          {cord(MY)}
          {want.map((c, i) => <g key={i}>{bead(kx(i), MY, c, R)}</g>)}
        </g>}
        {cord(SY)}
        {want.map((_, i) => knot(i))}
        {/* a wooden bowl seen from above */}
        <g id="bowl"><ellipse cx={W / 2 + 6} cy={BY + 8} rx="214" ry="56" fill="#000" opacity="0.45" /><ellipse cx={W / 2} cy={BY} rx="212" ry="55" fill={Art.fill.woodLight} /><ellipse cx={W / 2} cy={BY} rx="211" ry="54" fill="none" stroke="#ffe2b8" strokeOpacity="0.7" strokeWidth="2" /><ellipse cx={W / 2} cy={BY + 1} rx="194" ry="44" fill="#3a2211" /><ellipse cx={W / 2} cy={BY + 1} rx="194" ry="44" fill={Art.fill.shade} opacity="0.6" /></g>
        {bowl.map((c, k) => grabbable('bowl-' + c, { colour: c }, bead(bx(k), BY, c, R)))}
        {drag && drag.from === undefined && <g style={{ pointerEvents: 'none' }}>{bead(drag.x, drag.y, drag.colour, R)}</g>}
      </svg>
    </Panel>
  );
}
