function Display({ params, lumina }) {
  // Copy the tower (ready for kindergarten): look at a picture of a building and make the same one. The plan hangs on a board.
  // The child drags blocks from the ground onto the building place; a block lands on top of whatever stands in that column,
  // and can be taken off again. The same building a step to the left or right is still the same building.
  // params.plan: 3 columns, each a list of colours from the ground up. params.blocks: the colours of the blocks on the ground.
  const W = 680, H = 470, B = 76, COL = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e' };
  const plan = (Array.isArray(params.plan) ? params.plan : [['red', 'blue'], ['yellow'], []]).slice(0, 3).map(c => (Array.isArray(c) ? c : []).filter(x => COL[x]).slice(0, 3));
  const blocks = (Array.isArray(params.blocks) ? params.blocks : ['blue', 'yellow', 'red']).filter(x => COL[x]).slice(0, 6);
  const [stacks, setStacks] = useState([[], [], []]); // block numbers, from the ground up
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const trim = cols => { const a = [...cols]; while (a.length && !a[0].length) a.shift(); while (a.length && !a[a.length - 1].length) a.pop(); return JSON.stringify(a); };
    const built = stacks.map(s => s.map(i => blocks[i]));
    lumina.goal(trim(built) === trim(plan));
    lumina.scene({ planFromLeftToRight: plan.map(c => (c.length ? c.join(' then ') + ' on top' : 'empty')), builtFromLeftToRight: built.map(c => (c.length ? c.join(' then ') + ' on top' : 'empty')), blocksOnTheGround: blocks.filter((b, i) => !stacks.some(s => s.includes(i))) });
  }, [stacks]);

  const GX = 486, GY = 318, cx = k => GX + (k - 1) * (B + 6), home = i => ({ x: 340 + (i - (blocks.length - 1) / 2) * 106, y: 410 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    const k = p.x > 330 && p.y < 362 ? Math.max(0, Math.min(2, Math.round((p.x - GX) / (B + 6)) + 1)) : -1;
    setStacks(s => { const out = s.map(c => c.filter(x => x !== i)); if (k >= 0 && out[k].length < 3) out[k] = [...out[k], i]; return out; });
  };
  const brick = (c, s) => <g style={{ pointerEvents: 'none' }}>
    <path d={`M ${-s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} h ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill={COL[c]} /><path d={`M ${-s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} h ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill="#fff" opacity="0.45" />
    <path d={`M ${s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} v ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill={COL[c]} /><path d={`M ${s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} v ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill="#000" opacity="0.32" />
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.05} fill={COL[c]} stroke="#1e293b" strokeOpacity="0.55" strokeWidth="2.5" /><rect x={-s / 2 + s * 0.14} y={-s / 2 + s * 0.14} width={s * 0.72} height={s * 0.72} rx={s * 0.08} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth={s * 0.05} />
  </g>;
  const block = i => {
    const k = stacks.findIndex(s => s.includes(i)), held = drag && drag.i === i, p = held ? drag : k >= 0 ? { x: cx(k), y: GY - B / 2 - stacks[k].indexOf(i) * B } : home(i);
    return <g key={i} id={'block-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-in' }}>
      {k < 0 && !held && <ellipse cx="6" cy={B / 2 + 2} rx="46" ry="7" fill="#000" opacity="0.25" />}<rect x={-B / 2} y={-B / 2 - 9} width={B + 9} height={B + 9} fill="#fff" fillOpacity="0.001" />{brick(blocks[i], B)}</g>;
  };
  // Lower blocks first, so a block's top face is covered by the one that stands on it.
  const order = blocks.map((_, i) => i).sort((a, b) => Math.max(...stacks.map(s => s.indexOf(a))) - Math.max(...stacks.map(s => s.indexOf(b)))).filter(i => !(drag && drag.i === i));
  const S = 54, used = plan.map((c, k) => (c.length ? k : -1)).filter(k => k >= 0), mid = used.length ? (used[0] + used[used.length - 1]) / 2 : 1;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ctSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fd6f7" /><stop offset="1" stopColor="#f3f8ee" /></linearGradient>
          <linearGradient id="ctDirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8b17c" /><stop offset="1" stopColor="#b88a52" /></linearGradient>
          <clipPath id="ctView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#ctView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#ctSky)" />
            <path d="M 0 250 Q 150 216 330 240 T 680 226 V 470 H 0 Z" fill="#a9d08a" /><path d="M 0 312 H 680 V 470 H 0 Z" fill="url(#ctDirt)" /><path d="M 0 312 H 680" stroke="#8a6236" strokeWidth="3" opacity="0.6" />
            {/* a fence of orange and white boards behind the building place */}
            {[0, 1, 2, 3].map(k => <g key={k} transform={`translate(${338 + k * 86} 262)`}><rect x="36" y="-6" width="8" height="62" fill="#64748b" /><rect x="0" y="0" width="80" height="22" rx="3" fill="#fff" stroke="#9a3412" strokeWidth="2" />{[0, 1, 2].map(q => <path key={q} d={`M ${6 + q * 27} 22 l 12 -22 h 12 l -12 22 Z`} fill="#f97316" />)}</g>)}
            <path d={`M ${GX - 134} ${GY - 4} l 12 -12 H ${GX + 146} l -12 12 Z`} fill="#e2e8f0" stroke="#64748b" strokeWidth="2" strokeLinejoin="round" /><rect x={GX - 134} y={GY - 4} width="268" height="20" rx="3" fill="#b6c0cc" stroke="#64748b" strokeWidth="2" />
            {/* the plan on its board */}
            <path d="M 60 340 L 84 60 M 262 340 L 238 60" stroke="#7a4a1f" strokeWidth="12" strokeLinecap="round" /><rect x="36" y="38" width="250" height="250" rx="12" fill="#000" opacity="0.18" /><rect x="30" y="30" width="250" height="250" rx="12" fill="#1d4e89" stroke="#7a4a1f" strokeWidth="8" />
            {[1, 2, 3, 4].map(q => <path key={q} d={`M ${30 + q * 50} 36 V 274 M 36 ${30 + q * 50} H 274`} stroke="#fff" strokeOpacity="0.13" strokeWidth="2" />)}<path d="M 56 248 H 254" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
            {plan.map((c, k) => c.map((x, r) => <g key={k + '-' + r} transform={`translate(${152 + (k - mid) * (S + 5)} ${245 - S / 2 - r * S})`}>{brick(x, S)}</g>))}
          </g>
          {[0, 1, 2].map(k => <rect key={k} id={'col-' + k} x={cx(k) - 8} y={GY - B - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {order.map(block)}{drag && block(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
