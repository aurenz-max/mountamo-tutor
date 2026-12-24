function Display({ params, lumina }) {
  // Picture cards from one short picture story, and a web: one ring in the middle and rings around it. The child
  // drags the card the story is all about into the middle and the cards that are parts of it around it, and leaves
  // a card from another story in the pile. All cards and rings look alike.
  // params.cards: [{ id, pics: [emoji...], name, role: 'main' | 'detail' | 'stray' }]  role is never drawn or in the scene
  // params.rings: how many rings around the middle (2-4). params.start: { <ring id>: <card id> } cards already on the web.
  const cards = (Array.isArray(params.cards) ? params.cards : [
    { id: 'party', pics: ['🎂', '🎈', '🎁', '🧒'], name: 'a birthday party with a cake, a balloon and a present', role: 'main' },
    { id: 'cake', pics: ['🎂'], name: 'cake', role: 'detail' },
  ]).slice(0, 6);
  const nRings = Math.max(2, Math.min(4, Number(params.rings) || cards.filter(c => c.role === 'detail').length));
  const start = params.start && typeof params.start === 'object' ? params.start : {};

  const [on, setOn] = useState(start); // ring id -> card id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const CX = 452, CY = 160;
  const OUT = nRings === 2 ? [[300, 160], [604, 160]] : nRings === 3 ? [[304, 78], [600, 78], [452, 296]] : [[304, 70], [600, 70], [304, 262], [600, 262]];
  const rings = [{ id: 'middle', x: CX, y: CY }, ...OUT.map((p, k) => ({ id: 'around-' + (k + 1), x: p[0], y: p[1] }))];
  const ringOf = id => Object.keys(on).find(r => on[r] === id);
  const roleAt = r => { const c = cards.find(x => x.id === on[r]); return c ? c.role : null; };
  const goalMet = roleAt('middle') === 'main'
    && cards.filter(c => c.role === 'detail').every(c => { const r = ringOf(c.id); return r && r !== 'middle'; })
    && cards.filter(c => c.role === 'stray').every(c => !ringOf(c.id));

  useEffect(() => {
    lumina.goal(goalMet);
    const nm = id => (cards.find(c => c.id === id) || {}).name;
    lumina.scene({
      cardInTheMiddle: on.middle ? nm(on.middle) : 'empty',
      cardsAround: rings.slice(1).map(r => (on[r.id] ? nm(on[r.id]) : 'empty ring')),
      cardsInThePile: cards.filter(c => !ringOf(c.id)).map(c => c.name),
    });
  }, [on, goalMet]);

  const W = 680, H = 356, S = 84;
  const pileXY = i => ({ x: 62 + (i % 2) * 96, y: 62 + Math.floor(i / 2) * 100 });
  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const hit = rings.find(r => Math.hypot(p.x - r.x, p.y - r.y) < 62);
    setOn(m => {
      const n = {};
      Object.keys(m).forEach(r => { if (m[r] !== id) n[r] = m[r]; });
      if (hit) n[hit.id] = id; // a card already on that ring goes back to the pile
      return n;
    });
  };

  const cardPic = (c, i) => {
    const held = drag && drag.id === c.id, r = ringOf(c.id), ring = rings.find(x => x.id === r);
    const p = held ? drag : ring ? ring : pileXY(i), four = c.pics.length > 1;
    return <g key={c.id} id={'card-' + c.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(c.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={-S / 2} y={-S / 2} width={S} height={S} rx="14" fill={held ? '#334155' : '#1e293b'} stroke="#64748b" strokeWidth="2" />
      {four
        ? c.pics.slice(0, 4).map((e, k) => <Drawn lift key={k} x={(k % 2) * 40 - 20} y={Math.floor(k / 2) * 39 - 19} textAnchor="middle" dominantBaseline="middle" fontSize="33">{e}</Drawn>)
        : <Drawn y="3" textAnchor="middle" dominantBaseline="middle" lift fontSize="60">{c.pics[0]}</Drawn>}
    </g>;
  };
  const order = cards.map((c, i) => [c, i]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Story Web" caption="Drag a card onto a ring. Drag it back to the pile to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect id="pile" x="8" y="8" width="204" height={H - 16} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {rings.slice(1).map(r => <line key={'l' + r.id} x1={CX} y1={CY} x2={r.x} y2={r.y} stroke="#475569" strokeWidth="3" />)}
        {rings.map(r => <circle key={r.id} id={'ring-' + r.id} cx={r.x} cy={r.y} r={r.id === 'middle' ? 66 : 56} fill="#0f172a" stroke={r.id === 'middle' ? '#64748b' : '#475569'} strokeWidth={r.id === 'middle' ? 4 : 2.5} strokeDasharray="6 5" />)}
        {order.map(([c, i]) => cardPic(c, i))}
      </svg>
    </Panel>
  );
}
