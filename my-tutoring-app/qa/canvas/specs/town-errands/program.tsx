function Display({ params, lumina }) {
  // A town map seen from above: roads and five buildings. Errand cards wait on a tray, each a picture of a job to do
  // (a letter to send, a book to give back). The child drags each errand to the building that does that job.
  // params.buildings: [{ id, kind, pic, name, shape }] in map order (three along the top road side, the rest below).
  // params.key: true draws every building as a plain block with its shape, and a key at the side (shape = picture).
  // params.errands: [{ id, pic, name, goes: <building kind> }] (goes is never drawn or put in the scene).
  const buildings = (Array.isArray(params.buildings) ? params.buildings : [
    { id: 'post', kind: 'post', pic: '📮', name: 'the post office', shape: 'circle' },
    { id: 'lib', kind: 'library', pic: '📚', name: 'the library', shape: 'square' },
  ]).slice(0, 5);
  const useKey = params.key === true;
  const errands = (Array.isArray(params.errands) ? params.errands : [{ id: 'letter', pic: '✉️', name: 'a letter to send', goes: 'post' }]).slice(0, 4);

  const [at, setAt] = useState({}); // errand id -> building id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = errands.every(e => (buildings.find(b => b.id === at[e.id]) || {}).kind === e.goes);
  const SHAPE_NAME = { circle: 'a pink circle', triangle: 'a yellow triangle', square: 'a blue square', star: 'a purple star', diamond: 'an orange diamond' };

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      map: buildings.map(b => (useKey ? 'a block marked with ' + SHAPE_NAME[b.shape] : b.name) + ': ' + (errands.filter(e => at[e.id] === b.id).map(e => e.name).join(' and ') || 'no errand here')),
      ...(useKey ? { key: buildings.map(b => SHAPE_NAME[b.shape] + ' means ' + b.name) } : {}),
      errandsOnTray: errands.filter(e => !at[e.id]).map(e => e.name),
    });
  }, [at, goalMet]);

  const W = 680, MX = 16, MY = 12, MW = useKey ? 484 : 648, MH = 244, TY = 268, H = 362, BW = 96, BH = 70;
  const bxy = k => (k < 3 ? { x: MX + MW * (1 + 2 * k) / 6, y: MY + 52 } : { x: MX + MW * (k === 3 ? 2 : 4) / 6, y: MY + MH - 52 });
  const trayXY = k => ({ x: W / 2 + (k - (errands.length - 1) / 2) * 104, y: TY + 46 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const k = buildings.findIndex((_, i) => { const c = bxy(i); return Math.abs(p.x - c.x) <= BW / 2 + 14 && Math.abs(p.y - c.y) <= BH / 2 + 14; });
    setAt(m => { const next = { ...m }; if (k >= 0) next[id] = buildings[k].id; else delete next[id]; return next; });
  };

  const shape = (s, x, y, r) => s === 'circle' ? <circle cx={x} cy={y} r={r} fill="#f472b6" />
    : s === 'triangle' ? <polygon points={`${x},${y - r} ${x + r},${y + r * 0.85} ${x - r},${y + r * 0.85}`} fill="#facc15" />
    : s === 'square' ? <rect x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} fill="#38bdf8" />
    : s === 'star' ? <polygon points={Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r * 1.1; return (x + q * Math.cos(a)) + ',' + (y + q * Math.sin(a)); }).join(' ')} fill="#a78bfa" />
    : <polygon points={`${x},${y - r * 1.1} ${x + r},${y} ${x},${y + r * 1.1} ${x - r},${y}`} fill="#fb923c" />;

  const building = (b, k) => {
    const c = bxy(k), up = k < 3;
    return <g key={b.id} id={'bldg-' + b.id}>
      <rect x={c.x - 9} y={up ? c.y + BH / 2 : MY + MH / 2} width="18" height={up ? MY + MH / 2 - c.y - BH / 2 : c.y - BH / 2 - MY - MH / 2} fill="#475569" />
      <rect x={c.x - BW / 2} y={c.y - BH / 2} width={BW} height={BH} rx="8" fill={useKey ? '#334155' : '#1e3a5f'} stroke="#94a3b8" strokeWidth="2.5" />
      {useKey ? shape(b.shape, c.x, c.y, 18) : <text x={c.x} y={c.y + 3} textAnchor="middle" dominantBaseline="middle" fontSize="44" style={{ pointerEvents: 'none' }}>{b.pic}</text>}
    </g>;
  };
  const errand = (e, k) => {
    const held = drag && drag.id === e.id, bi = buildings.findIndex(b => b.id === at[e.id]);
    const stack = bi >= 0 ? errands.filter(q => at[q.id] === at[e.id]).findIndex(q => q.id === e.id) : 0;
    const p = held ? drag : bi >= 0 ? { x: bxy(bi).x + BW / 2 - 6 - stack * 30, y: bxy(bi).y + (bi < 3 ? -BH / 2 + 4 : BH / 2 - 4) } : trayXY(k);
    const small = bi >= 0 && !held;
    return <g key={e.id} id={'errand-' + e.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={ev => grab(e.id, ev)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={small ? -24 : -34} y={small ? -24 : -34} width={small ? 48 : 68} height={small ? 48 : 68} rx="12" fill="#fef3c7" stroke="#ca8a04" strokeWidth="2.5" />
      <text y="2" textAnchor="middle" dominantBaseline="middle" fontSize={small ? 30 : 42}>{e.pic}</text>
    </g>;
  };
  const order = errands.map((e, k) => [e, k]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Town Errands" caption="Drag an errand card onto a building on the map. Drag it back to the tray to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x={MX} y={MY} width={MW} height={MH} rx="14" fill="#1a2e1f" stroke="#475569" strokeWidth="2" />
        <rect x={MX} y={MY + MH / 2 - 11} width={MW} height="22" fill="#475569" />
        <line x1={MX + 10} y1={MY + MH / 2} x2={MX + MW - 10} y2={MY + MH / 2} stroke="#e2e8f0" strokeWidth="2" strokeDasharray="12 10" />
        {buildings.map(building)}
        {useKey && <g id="map-key">
          <rect x="512" y={MY} width="152" height={MH} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          {buildings.map((b, k) => <g key={b.id}>
            {shape(b.shape, 548, MY + 30 + k * 46, 13)}
            <text x="590" y={MY + 31 + k * 46} textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">=</text>
            <text x="632" y={MY + 32 + k * 46} textAnchor="middle" dominantBaseline="middle" fontSize="32">{b.pic}</text>
          </g>)}
        </g>}
        <rect x="16" y={TY} width={W - 32} height="90" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {order.map(([e, k]) => errand(e, k))}
      </svg>
    </Panel>
  );
}
