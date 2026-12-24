function Display({ params, lumina }) {
  // A street of neighbours. Each one holds some goods on their porch and thinks of one thing they need (a picture in a
  // thought bubble). Drag one good onto another neighbour's good to TRADE (the two swap owners). Drag a good onto
  // another neighbour's house to GIVE it (for a neighbour who has nothing to trade). Nothing says who is done.
  // params.goods: { kind: emoji }. params.neighbours: [{ id, pic, name, need, has: [kind] }]. params.story: for the tutor.
  const goods = params.goods || { bread: '🍞', milk: '🥛' };
  const nbrs = (Array.isArray(params.neighbours) ? params.neighbours : [
    { id: 'ana', pic: '👩', name: 'Ana', need: 'milk', has: ['bread'] },
    { id: 'ben', pic: '👨', name: 'Ben', need: 'bread', has: ['milk'] },
  ]).slice(0, 4);
  const story = params.story || 'neighbours trading';
  const W = 680, H = 470, colW = W / nbrs.length;

  const start = () => {
    const o = {};
    nbrs.forEach(n => (n.has || []).forEach((k, i) => { o[n.id + '-' + k + '-' + i] = n.id; }));
    return o;
  };
  const [owner, setOwner] = useState(start);
  const [drag, setDrag] = useState(null);
  const [last, setLast] = useState(null);
  const svgRef = useRef(null);
  const kindOf = id => id.split('-')[1];
  const nameOf = nid => nbrs.find(n => n.id === nid).name;
  const holds = nid => Object.keys(owner).filter(id => owner[id] === nid);
  const goalMet = nbrs.every(n => holds(n.id).some(id => kindOf(id) === n.need));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      story,
      neighbours: nbrs.map(n => ({ name: n.name, thinksOf: n.need, porch: holds(n.id).map(kindOf) })),
      lastMove: last,
    });
  }, [owner, last, goalMet]);

  const colX = i => colW * i + colW / 2;
  const HOUSE_Y = 150, PORCH_Y = 360;
  const slotAt = (i, k, n) => ({ x: colX(i) + (k - (n - 1) / 2) * 62, y: PORCH_Y });
  const pos = {};
  nbrs.forEach((n, i) => { const h = holds(n.id); h.forEach((id, k) => { pos[id] = slotAt(i, k, h.length); }); });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id, from = owner[id];
    setDrag(null);
    const hit = Object.keys(pos).find(o => o !== id && owner[o] !== from && Math.abs(pos[o].x - p.x) < 30 && Math.abs(pos[o].y - p.y) < 32);
    if (hit) {
      const to = owner[hit];
      setOwner(w => ({ ...w, [id]: to, [hit]: from }));
      setLast(nameOf(from) + ' traded ' + kindOf(id) + ' to ' + nameOf(to) + ' for ' + kindOf(hit));
      return;
    }
    const col = Math.floor(p.x / colW);
    if (col >= 0 && col < nbrs.length && p.y > 40 && p.y < H - 20 && nbrs[col].id !== from) {
      const to = nbrs[col].id;
      setOwner(w => ({ ...w, [id]: to }));
      setLast(nameOf(from) + ' gave ' + kindOf(id) + ' to ' + nameOf(to) + ' and got nothing back');
    }
  };

  // A house front: a lit wall with boards, and a roof laid in rows of tiles.
  const wallArt = (x, y, w, h, color) => <g><rect x={x} y={y} width={w} height={h} rx="4" fill={color} /><path d={Array.from({ length: Math.ceil(h / 14) - 1 }, (_, k) => `M ${x + 2} ${y + 14 * (k + 1)} H ${x + w - 2}`).join(' ')} stroke="#0b1428" strokeOpacity="0.35" strokeWidth="1.2" /><rect x={x} y={y} width={w} height={h} rx="4" fill={Art.fill.shade} stroke={Art.line(color)} strokeWidth="1.8" /></g>;
  const roofArt = (id, cx, top, half, h, color) => { const d = `M ${cx - half} ${top + h} L ${cx} ${top} L ${cx + half} ${top + h} Z`; return <g><clipPath id={'roof-' + id}><path d={d} /></clipPath><path d={d} fill={color} />
    <g clipPath={`url(#roof-${id})`}><path d={Array.from({ length: Math.ceil(h / 11) }, (_, r) => `M ${cx - half - (r % 2) * 9} ${top + r * 11} ${Array.from({ length: Math.ceil(half * 2 / 18) + 1 }, () => 'q 9 9 18 0').join(' ')}`).join(' ')} fill="none" stroke="#0b0f1c" strokeOpacity="0.4" strokeWidth="1.8" /></g>
    <path d={d} fill={Art.fill.shade} stroke={Art.line(color)} strokeWidth="2" strokeLinejoin="round" /></g>; };
  const house = (n, i) => {
    const x = colX(i);
    return <g key={n.id}>
      <rect id={'house-' + n.id} x={x - 58} y={HOUSE_Y} width="116" height="130" fill="#27406b" />{wallArt(x - 58, HOUSE_Y, 116, 130, '#2c4875')}{roofArt(n.id, x, HOUSE_Y - 60, 70, 62, '#a8402a')}
      {/* the window the neighbour looks out of, with the lamp on behind them, and a door */}
      <rect x={x - 32} y={HOUSE_Y + 8} width="64" height="52" rx="4" fill="#5a3f18" /><rect x={x - 32} y={HOUSE_Y + 8} width="64" height="52" rx="4" fill={Art.fill.glow} opacity="0.7" /><rect x={x - 32} y={HOUSE_Y + 8} width="64" height="52" rx="4" fill="none" stroke="#e6edf9" strokeWidth="3" />
      <rect x={x - 20} y={HOUSE_Y + 70} width="40" height="60" rx="3" fill="#8a4d24" /><rect x={x - 20} y={HOUSE_Y + 70} width="40" height="60" rx="3" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="1.8" /><rect x={x - 13} y={HOUSE_Y + 77} width="26" height="19" rx="2" fill="none" stroke="#5e3214" strokeWidth="2" /><rect x={x - 13} y={HOUSE_Y + 101} width="26" height="22" rx="2" fill="none" stroke="#5e3214" strokeWidth="2" /><circle cx={x + 14} cy={HOUSE_Y + 101} r="2.6" fill="#ffd970" />
      <Drawn x={x} y={HOUSE_Y + 34} textAnchor="middle" dominantBaseline="middle" lift fontSize="50">{n.pic}</Drawn>
      {/* thought bubble: what this neighbour needs */}
      <circle cx={x + 30} cy={HOUSE_Y - 66} r="5" fill="#1c2b4d" stroke="#dbe6fb" strokeWidth="1.5" />
      <circle cx={x + 40} cy={HOUSE_Y - 80} r="8" fill="#1c2b4d" stroke="#dbe6fb" strokeWidth="1.8" />
      <ellipse cx={x + 48} cy={HOUSE_Y - 112} rx="34" ry="26" fill="#1c2b4d" stroke="#dbe6fb" strokeWidth="2" />
      <Drawn lift x={x + 48} y={HOUSE_Y - 112} textAnchor="middle" dominantBaseline="middle" fontSize="37">{goods[n.need]}</Drawn>
      <text x={x} y={HOUSE_Y + 152} textAnchor="middle" fontSize="18" fill="#cbd5e1">{n.name}</text>
      <rect x={x - 80} y={PORCH_Y - 36} width="160" height="72" rx="12" fill="#5b3a20" /><path d={`M ${x - 78} ${PORCH_Y - 12} h 156 M ${x - 78} ${PORCH_Y + 12} h 156`} stroke="#2d1a0c" strokeWidth="2" /><rect x={x - 80} y={PORCH_Y - 36} width="160" height="72" rx="12" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" strokeDasharray="6 5" />
    </g>;
  };

  const good = id => {
    const held = drag && drag.id === id && drag.x !== undefined;
    const p = held ? { x: drag.x, y: drag.y } : pos[id];
    return <g key={id} id={'good-' + id} transform={`translate(${p.x}, ${p.y}) scale(${held ? 1.15 : 1})`}
      style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <circle r="27" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      <Drawn lift y="0" textAnchor="middle" dominantBaseline="middle" fontSize="44">{goods[kindOf(id)]}</Drawn>
    </g>;
  };

  const ids = Object.keys(owner);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <Art.Scene w={W} h={H} place="lawn" time="day" ground={HOUSE_Y + 110} sun={false} clouds={0} life={false} decor={false} />
        <rect x="0" y={PORCH_Y + 46} width={W} height="40" fill="#36455f" /><path d={`M 0 ${PORCH_Y + 46} h ${W} M 0 ${PORCH_Y + 86} h ${W}`} stroke="#a9b9d6" strokeWidth="2" /><path d={`M 0 ${PORCH_Y + 66} h ${W} ` + Array.from({ length: 24 }, (_, k) => `M ${k * 30 + (k % 2) * 6} ${PORCH_Y + 47 + (k % 2) * 20} v 18`).join(' ')} stroke="#1d293d" strokeWidth="1.5" />
        {nbrs.map(house)}
        {ids.filter(id => !(drag && drag.id === id)).map(good)}
        {ids.filter(id => drag && drag.id === id).map(good)}
      </svg>
    </Panel>
  );
}
