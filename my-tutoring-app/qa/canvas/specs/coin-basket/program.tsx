function Display({ params, lumina }) {
  // A shop shelf, a purse of coins and a basket. Drag a thing into the basket to buy it: its coins leave the purse.
  // A thing that costs more coins than are left will not go in. Drag it out of the basket to put it back and get the
  // coins back. Nothing says which things are needed: the situation in the ask does.
  // params.coins: coins in the purse. params.items: [{ id, pic, name, price, need }]. params.story: the situation, for the tutor.
  const coins = Math.max(1, Math.min(10, Number(params.coins) || 5));
  const items = (Array.isArray(params.items) ? params.items : [
    { id: 'bread', pic: '🍞', name: 'bread', price: 2, need: true },
    { id: 'toy', pic: '🚗', name: 'toy car', price: 3, need: false },
  ]).slice(0, 6).map(it => ({ ...it, price: Math.max(1, Math.min(5, Number(it.price) || 1)) }));
  const story = params.story || 'shopping';
  const W = 680, H = 500, SHELF_Y = 120, BASKET = { x: 150, y: 340, w: 380, h: 140 };

  const [inBasket, setInBasket] = useState([]);
  const [bounce, setBounce] = useState(null);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const spent = inBasket.reduce((s, id) => s + items.find(i => i.id === id).price, 0);
  const left = coins - spent;
  const goalMet = items.filter(i => i.need).every(i => inBasket.includes(i.id));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      situation: story,
      purse: left + ' of ' + coins + ' coins left',
      shelf: items.filter(i => !inBasket.includes(i.id)).map(i => i.name + ' (' + i.price + (i.price === 1 ? ' coin)' : ' coins)')),
      basket: inBasket.map(id => items.find(i => i.id === id).name),
      lastTry: bounce ? 'the ' + items.find(i => i.id === bounce).name + ' costs more coins than are left in the purse, so it stayed on the shelf' : null,
    });
  }, [inBasket, bounce, goalMet]);

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 20 && p.y <= r.y + r.h;
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id, it = items.find(i => i.id === id);
    setDrag(null);
    const wasIn = inBasket.includes(id), dropIn = inRect(p, BASKET);
    if (dropIn && !wasIn) {
      if (it.price <= left) { setInBasket(b => [...b, id]); setBounce(null); } else setBounce(id);
    } else if (!dropIn && wasIn) { setInBasket(b => b.filter(x => x !== id)); setBounce(null); }
  };

  const CARD = 96, gap = 14, x0 = (W - (items.length * CARD + (items.length - 1) * gap)) / 2;
  const shelfAt = i => ({ x: x0 + i * (CARD + gap) + CARD / 2, y: SHELF_Y + 70 });
  const basketAt = k => ({ x: BASKET.x + 60 + (k % 4) * 88, y: BASKET.y + 52 + Math.floor(k / 4) * 60 });
  const coinArt = (x, y, r, k) => <g key={k} style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r} fill="#f5b524" /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} /><circle cx={x} cy={y} r={r - 1} fill="none" stroke="#ffe59a" strokeWidth="2" /><circle cx={x} cy={y} r={r * 0.62} fill="none" stroke="#a45f0c" strokeWidth={Math.max(1, r * 0.09)} /></g>;
  // A leather purse: stitched, with a metal frame and clasp along the top.
  const purseArt = (x, y, w, h) => <g>
    <path d={`M ${x + 18} ${y} H ${x + w - 18} Q ${x + w + 3} ${y + h * 0.5} ${x + w - 6} ${y + h - 14} Q ${x + w - 10} ${y + h} ${x + w - 26} ${y + h} H ${x + 26} Q ${x + 10} ${y + h} ${x + 6} ${y + h - 14} Q ${x - 3} ${y + h * 0.5} ${x + 18} ${y} Z`} fill="#6d2c1b" />
    <path d={`M ${x + 18} ${y} H ${x + w - 18} Q ${x + w + 3} ${y + h * 0.5} ${x + w - 6} ${y + h - 14} Q ${x + w - 10} ${y + h} ${x + w - 26} ${y + h} H ${x + 26} Q ${x + 10} ${y + h} ${x + 6} ${y + h - 14} Q ${x - 3} ${y + h * 0.5} ${x + 18} ${y} Z`} fill={Art.fill.shade} stroke="#e58a63" strokeWidth="2.5" />
    <path d={`M ${x + 16} ${y + h - 9} H ${x + w - 16}`} stroke="#f0a880" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="6 5" />
    <rect x={x + 12} y={y - 4} width={w - 24} height="9" rx="4.5" fill={Art.fill.gold} stroke="#ffe59a" strokeWidth="1" />
    <circle cx={x + w / 2 - 6} cy={y - 7} r="6" fill={Art.fill.gold} stroke="#ffe59a" strokeWidth="1" /><circle cx={x + w / 2 + 6} cy={y - 7} r="6" fill={Art.fill.gold} stroke="#ffe59a" strokeWidth="1" />
  </g>;
  // A woven basket: strands bent over and under upright canes, clipped to its shape, under a wooden rim.
  const basketArt = (id, x, y, w, h, ins) => { const d = `M ${x} ${y} H ${x + w} L ${x + w - ins} ${y + h - 12} Q ${x + w - ins - 2} ${y + h} ${x + w - ins - 16} ${y + h} H ${x + ins + 16} Q ${x + ins + 2} ${y + h} ${x + ins} ${y + h - 12} Z`;
    return <g>
      <clipPath id={'weave-' + id}><path d={d} /></clipPath>
      <path d={d} fill="#4a2a12" />
      <g clipPath={`url(#weave-${id})`}>{Array.from({ length: Math.ceil(w / 22) }, (_, c) => <path key={'v' + c} d={`M ${x + 11 + c * 22} ${y} v ${h}`} stroke="#7a4c22" strokeWidth="5" />)}
        {[0, 1].map(o => <path key={o} fill={o ? '#c48f52' : '#a9743b'} d={Array.from({ length: Math.ceil(h / 9) }, (_, r) => r).filter(r => r % 2 === o).map(r => Array.from({ length: Math.ceil(w / 44) + 1 }, (_, c) => `M ${x + c * 44 - o * 22 - 11} ${y + r * 9 + 5} q 22 -11 44 0 q -22 10 -44 0 z`).join(' ')).join(' ')} />)}</g>
      <path d={d} fill={Art.fill.shade} /><path d={d} fill="none" stroke="#e0a563" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x={x - 6} y={y - 7} width={w + 12} height="15" rx="7.5" fill="#b97a3f" /><rect x={x - 6} y={y - 7} width={w + 12} height="15" rx="7.5" fill={Art.fill.shade} stroke="#ffcb8a" strokeWidth="1.5" />
    </g>; };
  const coinRow = (n, cx, y, r) => Array.from({ length: n }, (_, k) => coinArt(cx + (k - (n - 1) / 2) * (r * 2 + 3), y, r, k));

  const itemPic = (it, i) => {
    const held = drag && drag.id === it.id && drag.x !== undefined;
    const k = inBasket.indexOf(it.id);
    const p = held ? { x: drag.x, y: drag.y } : k >= 0 ? basketAt(k) : shelfAt(i);
    const small = k >= 0 && !held;
    return <g key={it.id} id={'item-' + it.id} transform={`translate(${p.x}, ${p.y}) scale(${held ? 1.1 : small ? 0.8 : 1})`}
      style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(it.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x="-44" y="-50" width="88" height="100" rx="12" fill="#1e293b" stroke={bounce === it.id ? '#94a3b8' : '#475569'} strokeWidth="2" />
      <Drawn lift y="-10" textAnchor="middle" fontSize="60" dominantBaseline="middle">{it.pic}</Drawn>
      {k < 0 && <g>{coinRow(it.price, 0, 38, 7)}</g>}
    </g>;
  };

  return (
    <Panel title="Coin Basket" caption="Drag a thing into the basket to buy it. Drag it back to the shelf to get its coins back.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        {/* purse */}
        <g id="purse">
          {purseArt(20, 16, Math.max(150, coins * 30 + 60), 70)}
          {Array.from({ length: left }, (_, k) => coinArt(52 + k * 30, 50, 13, k))}
        </g>
        {/* shelf */}
        <rect x="20" y={SHELF_Y + 128} width={W - 40} height="14" rx="4" fill="#8a5226" /><rect x="20" y={SHELF_Y + 128} width={W - 40} height="14" rx="4" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="1.5" />{[70, W - 92].map(q => <path key={q} d={`M ${q} ${SHELF_Y + 142} v 22 q 0 -14 22 -22 z`} fill="#6b3f1d" stroke="#e0a563" strokeWidth="1.2" />)}
        {/* basket */}
        <g id="basket">
          {[['#8a5226', 10], ['#e0a563', 2.5]].map(([q, w]) => <path key={q} d={`M ${BASKET.x + 60} ${BASKET.y} Q ${BASKET.x + BASKET.w / 2} ${BASKET.y - 70} ${BASKET.x + BASKET.w - 60} ${BASKET.y}`} fill="none" stroke={q} strokeWidth={w} />)}
          {basketArt('shop', BASKET.x, BASKET.y, BASKET.w, BASKET.h, 30)}
        </g>
        {items.map((it, i) => (inBasket.includes(it.id) ? null : itemPic(it, i)))}
        {items.map((it, i) => (inBasket.includes(it.id) ? itemPic(it, i) : null))}
      </svg>
    </Panel>
  );
}
