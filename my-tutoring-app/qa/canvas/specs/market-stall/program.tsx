function Display({ params, lumina }) {
  // A market stall under the day's sky. Three tasks on one world:
  //  stock:   drag things from the crate onto the stall's shelf (params.start may pre-fill it with yesterday's stock).
  //  restock: yesterday's shelf shows what sold (faded places) and what was left; fill the wagon for tomorrow.
  //  price:   each row shows what is left, its price in coins and the buyers waiting; tap - or + to change a price.
  //  compare: two shops sell the same thing at different prices; drag one into the basket and its coins leave the purse.
  // Nothing on screen says which things fit the day or which price is right. The sky, the sales and the queue do.
  // params.task, params.weather (rain | sun | hot | snow), params.slots, params.kinds [{ id, pic, name, count, fits }],
  // params.start [kind ids], params.yesterday [{ id, morning, left }], params.rows [{ id, pic, name, left, buyers, price, move }],
  // params.item { pic, name }, params.shops [{ id, sign, name, price }], params.coins, params.story (for the tutor).
  const task = ['stock', 'restock', 'price', 'compare'].includes(params.task) ? params.task : 'stock';
  const weather = ['rain', 'sun', 'hot', 'snow'].includes(params.weather) ? params.weather : 'sun';
  const story = params.story || 'a day at the market stall';
  const slots = Math.max(1, Math.min(4, Number(params.slots) || 3));
  const kinds = (Array.isArray(params.kinds) ? params.kinds : [
    { id: 'umbrella', pic: '☂️', name: 'umbrella', fits: true },
    { id: 'shades', pic: '🕶️', name: 'sunglasses', fits: false },
  ]).slice(0, 6).map(k => ({ ...k, count: k.count == null ? 99 : Math.max(0, Number(k.count) || 0) }));
  const kindOf = id => kinds.find(k => k.id === id);
  const startSlots = Array.from({ length: slots }, (_, i) => (Array.isArray(params.start) && kindOf(params.start[i]) ? params.start[i] : null));
  const yesterday = (Array.isArray(params.yesterday) ? params.yesterday : []).slice(0, 3).map(r => ({
    ...r, morning: Math.max(1, Math.min(5, Number(r.morning) || 4)), left: Math.max(0, Math.min(5, Number(r.left) || 0)),
  }));
  const rows = (Array.isArray(params.rows) ? params.rows : [
    { id: 'umbrella', pic: '☂️', name: 'umbrella', left: 4, buyers: 0, price: 3, move: 'down' },
  ]).slice(0, 2).map(r => ({
    ...r, left: Math.max(0, Math.min(6, Number(r.left) || 0)), buyers: Math.max(0, Math.min(6, Number(r.buyers) || 0)),
    price: Math.max(1, Math.min(5, Number(r.price) || 2)),
  }));
  const item = params.item && params.item.pic ? params.item : { pic: '🖍️', name: 'crayons' };
  const shops = (Array.isArray(params.shops) ? params.shops : [
    { id: 'toys', sign: '🧸', name: 'toy shop', price: 4 },
    { id: 'food', sign: '🥕', name: 'grocery shop', price: 2 },
  ]).slice(0, 2).map(s => ({ ...s, price: Math.max(1, Math.min(5, Number(s.price) || 2)) }));
  const coins = Math.max(1, Math.min(8, Number(params.coins) || 5));

  const W = 680;
  const H = task === 'compare' ? 470 : task === 'price' ? 440 : task === 'restock' ? 544 : 490;
  const SLOT = 96, SGAP = 18;
  const SLOTS_Y = task === 'restock' ? 304 : 162;
  const slotsW = slots * SLOT + (slots - 1) * SGAP;
  const SLOTS_RECT = { x: (W - slotsW) / 2 - 30, y: SLOTS_Y - 14, w: slotsW + 60, h: SLOT + 28 };
  const CRATE_Y = task === 'restock' ? 438 : 312;
  const CRATE_H = task === 'restock' ? 104 : 128;

  const [shelf, setShelf] = useState(startSlots);
  const [prices, setPrices] = useState(rows.map(r => r.price));
  const [bought, setBought] = useState(null);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const placed = id => shelf.filter(s => s === id).length;
  const avail = k => k.count - placed(k.id);
  const cheapest = Math.min(...shops.map(s => s.price));
  const shopOf = id => shops.find(s => s.id === id);
  const purse = coins - (bought ? shopOf(bought).price : 0);
  const goalMet = task === 'compare' ? !!bought && shopOf(bought).price === cheapest
    : task === 'price'
    // 'same' is a scarce thing whose price must not drop: keeping it or raising it are both right.
    ? rows.every((r, i) => (r.move === 'up' ? prices[i] > r.price : r.move === 'down' ? prices[i] < r.price : prices[i] >= r.price))
    : shelf.every(s => s && kindOf(s) && kindOf(s).fits);

  const weatherWords = { rain: 'rainy and wet', sun: 'sunny', hot: 'very hot and sunny', snow: 'snowy and cold' }[weather];
  useEffect(() => {
    lumina.goal(goalMet);
    const scene = { situation: story, sky: weatherWords + (task === 'restock' ? ' (tomorrow)' : '') };
    if (task === 'compare') {
      scene.shops = shops.map(s => s.name + ' sells ' + item.name + ' for ' + s.price + (s.price === 1 ? ' coin' : ' coins'));
      scene.purse = purse + ' of ' + coins + ' coins left';
      scene.basket = bought ? item.name + ' from the ' + shopOf(bought).name : 'empty';
    } else if (task === 'price') {
      scene.stall = rows.map((r, i) => r.name + ': ' + r.left + ' left, price ' + prices[i] + (prices[i] === 1 ? ' coin' : ' coins') +
        (prices[i] !== r.price ? ' (was ' + r.price + ')' : '') + ', ' + r.buyers + (r.buyers === 1 ? ' buyer waiting' : ' buyers waiting'));
    } else {
      if (task === 'restock') scene.yesterday = yesterday.map(r => { const k = kindOf(r.id); return (k ? k.name : r.id) + ': ' + r.morning + ' in the morning, ' + r.left + ' left at the end of the day'; });
      scene[task === 'restock' ? 'wagon' : 'shelf'] = shelf.map(s => (s ? kindOf(s).name : 'empty'));
      scene.crate = kinds.filter(k => avail(k) > 0).map(k => k.name);
    }
    lumina.scene(scene);
  }, [shelf, prices, bought, goalMet]);

  const pointOf = e => svgPoint(svgRef.current, e);
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const grab = (d, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag(d); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    if (d.from === 'shop') {
      const inBasket = inRect(p, BASKET_RECT);
      if (inBasket && d.shop !== bought) setBought(d.shop);
      else if (!inBasket && d.shop === bought) setBought(null);
      return;
    }
    const into = inRect(p, SLOTS_RECT);
    if (d.from === 'crate' && into) {
      const k = kindOf(d.kind), free = shelf.indexOf(null);
      if (k && avail(k) > 0 && free >= 0) setShelf(s => s.map((v, i) => (i === free ? d.kind : v)));
    } else if (d.from === 'slot' && !into) {
      setShelf(s => s.map((v, i) => (i === d.slot ? null : v)));
    }
  };
  const nudge = (i, by) => setPrices(ps => ps.map((v, j) => (j === i ? Math.max(1, Math.min(5, v + by)) : v)));

  // ---- the sky ----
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
  // A shop awning: striped canvas in folds with a scalloped edge, lit from above.
  const awningArt = (x, y, w, h, n, color) => { const s = w / n; return <g>
    {Array.from({ length: n }, (_, k) => { const d = `M ${x + k * s} ${y} h ${s} v ${h} q ${-s / 2} ${s * 0.42} ${-s} 0 z`; return <g key={k}><path d={d} fill={k % 2 ? '#e8e2d4' : color} /><path d={d} fill={Art.fill.shade} /></g>; })}
    <path d={`M ${x} ${y + h} ${Array.from({ length: n }, () => `q ${s / 2} ${s * 0.42} ${s} 0`).join(' ')}`} fill="none" stroke={Art.line(color)} strokeWidth="1.8" />
    <rect x={x - 3} y={y - 4} width={w + 6} height="7" rx="3.5" fill={Art.fill.wood} stroke="#ffcb8a" strokeWidth="1" />
  </g>; };
  const sky = () => {
    const bg = { rain: '#22304a', sun: '#1f68b8', hot: '#6b2a17', snow: '#2c3d5c' }[weather];
    const cloud = (cx, cy, fill) => { const d = `M ${cx - 45} ${cy + 28} q -22 -2 -14 -22 q 6 -14 24 -12 q 8 -30 36 -28 q 24 2 29 22 q 28 -4 32 20 q 1 20 -20 20 z`; return <g><path d={d} fill={fill} /><path d={d} fill={Art.fill.shade} stroke="#f1f5fd" strokeWidth="1.5" /></g>; };
    return <g>
      <rect x="0" y="0" width={W} height="100" rx="8" fill={bg} /><path d="M 0 100 V 88 q 90 -22 190 -4 q 120 -24 240 0 q 130 -20 250 2 V 100 Z" fill={weather === 'sun' ? '#226e4c' : '#12313f'} stroke="#4fa3b8" strokeOpacity="0.5" strokeWidth="1.2" />
      {(weather === 'sun' || weather === 'hot') && <g>
        <circle cx="590" cy="50" r={weather === 'hot' ? 50 : 40} fill={Art.fill.glow} opacity="0.5" /><circle cx="590" cy="50" r={weather === 'hot' ? 34 : 26} fill="#facc15" /><circle cx="590" cy="50" r={weather === 'hot' ? 34 : 26} fill={Art.fill.sheen} stroke="#fff3b0" strokeWidth="1.5" />
        {Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2, r0 = weather === 'hot' ? 42 : 34; return <line key={k} x1={590 + Math.cos(a) * r0} y1={50 + Math.sin(a) * r0} x2={590 + Math.cos(a) * (r0 + 12)} y2={50 + Math.sin(a) * (r0 + 12)} stroke="#facc15" strokeWidth="4" strokeLinecap="round" />; })}
        {weather === 'hot' && [0, 1, 2].map(k => <path key={k} d={`M ${90 + k * 140} 80 q 10 -12 20 0 t 20 0 t 20 0 t 20 0`} fill="none" stroke="#fdba74" strokeWidth="3" />)}
      </g>}
      {weather === 'rain' && <g>{cloud(160, 36, '#94a3b8')}{cloud(470, 30, '#94a3b8')}
        {Array.from({ length: 16 }, (_, k) => <line key={k} x1={90 + k * 34} y1={66 + (k % 3) * 8} x2={84 + k * 34} y2={82 + (k % 3) * 8} stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round" />)}</g>}
      {weather === 'snow' && <g>{cloud(160, 36, '#e2e8f0')}{cloud(470, 30, '#e2e8f0')}
        {Array.from({ length: 16 }, (_, k) => <circle key={k} cx={90 + k * 34} cy={74 + (k % 3) * 8} r="4" fill="#f8fafc" />)}</g>}
    </g>;
  };

  // ---- the stall ----
  const awning = () => <g>
    <rect x="96" y="138" width="8" height={(task === 'price' ? H : CRATE_Y) - 150} fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1" /><rect x="576" y="138" width="8" height={(task === 'price' ? H : CRATE_Y) - 150} fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1" />
    {awningArt(90, 108, 500, 30, 10, '#dc2626')}
  </g>;

  const slotAt = i => ({ x: (W - slotsW) / 2 + i * (SLOT + SGAP) + SLOT / 2, y: SLOTS_Y + SLOT / 2 });
  const card = (k, held) => <g>
    <rect x="-44" y="-44" width="88" height="88" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
    <Drawn lift y="2" textAnchor="middle" fontSize="58" dominantBaseline="middle">{k.pic}</Drawn>
  </g>;

  const shelfArea = () => <g id="slots">
    {task === 'restock'
      ? <g><rect x={SLOTS_RECT.x} y={SLOTS_RECT.y} width={SLOTS_RECT.w} height={SLOTS_RECT.h} rx="14" fill="#9c2f2a" /><rect x={SLOTS_RECT.x} y={SLOTS_RECT.y} width={SLOTS_RECT.w} height={SLOTS_RECT.h} rx="14" fill={Art.fill.shade} stroke="#ffb3a6" strokeWidth="2" />
        <circle cx={SLOTS_RECT.x + 40} cy={SLOTS_RECT.y + SLOTS_RECT.h + 4} r="15" fill="#10161f" stroke="#7b8aa5" strokeWidth="4" /><circle cx={SLOTS_RECT.x + 40} cy={SLOTS_RECT.y + SLOTS_RECT.h + 4} r="6" fill={Art.fill.metal} stroke="#e2ebf8" strokeWidth="1" />
        <circle cx={SLOTS_RECT.x + SLOTS_RECT.w - 40} cy={SLOTS_RECT.y + SLOTS_RECT.h + 4} r="15" fill="#10161f" stroke="#7b8aa5" strokeWidth="4" /><circle cx={SLOTS_RECT.x + SLOTS_RECT.w - 40} cy={SLOTS_RECT.y + SLOTS_RECT.h + 4} r="6" fill={Art.fill.metal} stroke="#e2ebf8" strokeWidth="1" />
        <line x1={SLOTS_RECT.x + SLOTS_RECT.w} y1={SLOTS_RECT.y + 20} x2={SLOTS_RECT.x + SLOTS_RECT.w + 40} y2={SLOTS_RECT.y - 10} stroke="#aebdd6" strokeWidth="5" strokeLinecap="round" /></g>
      : <g><rect x={SLOTS_RECT.x} y={SLOTS_RECT.y} width={SLOTS_RECT.w} height={SLOTS_RECT.h} rx="8" fill="#2a180d" stroke="#8a5a30" strokeWidth="1.5" />{[1, 2].map(k => <path key={k} d={`M ${SLOTS_RECT.x + 3} ${SLOTS_RECT.y + k * SLOTS_RECT.h / 3} h ${SLOTS_RECT.w - 6}`} stroke="#4c2e17" strokeWidth="2" />)}
        <rect x={SLOTS_RECT.x - 10} y={SLOTS_RECT.y + SLOTS_RECT.h} width={SLOTS_RECT.w + 20} height="14" rx="4" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1.5" /></g>}
    {shelf.map((s, i) => { const p = slotAt(i); return s ? null : <rect key={i} x={p.x - 44} y={p.y - 44} width="88" height="88" rx="12" fill="none" stroke="#a8a29e" strokeWidth="2" strokeDasharray="6 6" />; })}
  </g>;

  const slotItem = i => {
    const s = shelf[i]; if (!s) return null;
    const held = drag && drag.from === 'slot' && drag.slot === i && drag.x !== undefined;
    const p = held ? { x: drag.x, y: drag.y } : slotAt(i);
    return <g key={'slot' + i} id={'slot-' + i} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab({ from: 'slot', slot: i, kind: s }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{card(kindOf(s))}</g>;
  };

  const CW = 92, CGAP = 12, cx0 = (W - (kinds.length * CW + (kinds.length - 1) * CGAP)) / 2;
  const crateAt = i => ({ x: cx0 + i * (CW + CGAP) + CW / 2, y: CRATE_Y + CRATE_H / 2 });
  const crate = () => <g id="crate">
    <rect x="30" y={CRATE_Y} width={W - 60} height={CRATE_H} rx="8" fill="#6b4425" /><rect x="30" y={CRATE_Y} width={W - 60} height={CRATE_H} rx="8" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" />
    {[1, 2].map(r => <line key={r} x1="30" y1={CRATE_Y + r * CRATE_H / 3} x2={W - 30} y2={CRATE_Y + r * CRATE_H / 3} stroke="#2c1a0c" strokeWidth="4" />)}{[38, W - 38].map(x => [1, 3, 5].map(q => <circle key={x + "-" + q} cx={x} cy={CRATE_Y + q * CRATE_H / 6} r="2.5" fill="#d7dfec" />))}
  </g>;
  const crateItem = (k, i) => {
    if (avail(k) <= 0) return null;
    const held = drag && drag.from === 'crate' && drag.kind === k.id && drag.x !== undefined;
    const home = crateAt(i), many = k.count > 1;
    return <g key={k.id}>
      {held && many && <g transform={`translate(${home.x}, ${home.y})`}>{card(k)}</g>}
      <g id={'stack-' + k.id} transform={`translate(${held ? drag.x : home.x}, ${held ? drag.y : home.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => grab({ from: 'crate', kind: k.id }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        {many && !held && <rect x="-38" y="-50" width="88" height="88" rx="12" fill="#334155" stroke="#475569" strokeWidth="2" />}
        {card(k)}
      </g>
    </g>;
  };

  // ---- yesterday's shelf: one row per thing; a faded place is one that sold ----
  const yesterdayRows = () => <g id="yesterday">
    <rect x="120" y="144" width="440" height={yesterday.length * 46 + 8} rx="10" fill="#1d150f" stroke="#8a5a30" strokeWidth="2" />
    {yesterday.map((r, ri) => { const k = kindOf(r.id) || { pic: '?' }; const y = 168 + ri * 46; return <g key={r.id} id={'row-' + r.id}>
      {Array.from({ length: r.morning }, (_, j) => { const x = 170 + j * 76, sold = j >= r.left; return <g key={j} transform={`translate(${x}, ${y})`}>
        <rect x="-26" y="-21" width="52" height="42" rx="8" fill={sold ? 'none' : '#292524'} stroke="#78716c" strokeWidth="2" strokeDasharray={sold ? '5 5' : 'none'} />
        <Drawn y="3" textAnchor="middle" dominantBaseline="middle" lift={!sold} fontSize="34" opacity={sold ? 0.18 : 1}>{k.pic}</Drawn></g>; })}
    </g>; })}
  </g>;

  // ---- prices ----
  const btn = (id, x, y, label, on, act) => <g id={id} transform={`translate(${x}, ${y})`} style={{ cursor: on ? 'pointer' : 'default' }} opacity={on ? 1 : 0.3} onClick={on ? act : undefined}>
    <rect x="-24" y="-24" width="48" height="48" rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
    <text y="2" textAnchor="middle" dominantBaseline="middle" fontSize="32" fill="#f8fafc" fontWeight="700">{label}</text></g>;
  const priceRow = (r, i) => { const y = 214 + i * 124, n = prices[i]; return <g key={r.id} id={'row-' + r.id}>
    <rect x="30" y={y - 54} width={W - 60} height="108" rx="12" fill="#1d150f" stroke="#8a5a30" strokeWidth="2" />
    {Array.from({ length: r.left }, (_, j) => <Drawn key={j} x={72 + (j % 3) * 46} y={y - 22 + Math.floor(j / 3) * 46} textAnchor="middle" dominantBaseline="middle" lift fontSize="33">{r.pic}</Drawn>)}
    {r.left === 0 && <rect x="50" y={y - 40} width="130" height="80" rx="10" fill="none" stroke="#78716c" strokeWidth="2" strokeDasharray="6 6" />}
    {btn('down-' + r.id, 236, y, '−', n > 1, () => nudge(i, -1))}
    <g id={'price-' + r.id}><path d={`M 272 ${y - 30} L 420 ${y - 30} L 420 ${y + 30} L 272 ${y + 30} L 262 ${y} Z`} fill="#3a2a16" stroke="#ffd98a" strokeWidth="2" />
      {Array.from({ length: n }, (_, k) => coinArt(346 + (k - (n - 1) / 2) * 27, y, 12, k))}</g>
    {btn('up-' + r.id, 452, y, '+', n < 5, () => nudge(i, 1))}
    {/* The queue has six places, so a row with nobody waiting shows six empty places beside a full one. */}
    {Array.from({ length: Math.max(6, r.buyers) }, (_, j) => <circle key={'q' + j} cx={516 + (j % 3) * 40} cy={y - 22 + Math.floor(j / 3) * 46} r="17" fill="none" stroke="#78716c" strokeWidth="2" strokeDasharray="5 5" />)}
    <g id={'buyers-' + r.id}>{Array.from({ length: r.buyers }, (_, j) => <Drawn key={j} x={516 + (j % 3) * 40} y={y - 22 + Math.floor(j / 3) * 46} textAnchor="middle" dominantBaseline="middle" fontSize="37">🧒</Drawn>)}</g>
  </g>; };

  // ---- two shops, one basket ----
  const BASKET_RECT = { x: 250, y: 330, w: 380, h: 120 };
  const shopX = i => (i === 0 ? 70 : 380);
  const shopHome = i => ({ x: shopX(i) + 115, y: 214 });
  const compareScene = () => <g>
    <g id="purse">
      {purseArt(30, 342, 190, 96)}
      {Array.from({ length: purse }, (_, k) => coinArt(59 + (k % 4) * 44, 370 + Math.floor(k / 4) * 38, 15, k))}
    </g>
    <g id="basket">
      <path d={`M ${BASKET_RECT.x + 70} ${BASKET_RECT.y + 20} Q ${BASKET_RECT.x + BASKET_RECT.w / 2} ${BASKET_RECT.y - 40} ${BASKET_RECT.x + BASKET_RECT.w - 70} ${BASKET_RECT.y + 20}`} fill="none" stroke="#8b5527" strokeWidth="9" /><path d={`M ${BASKET_RECT.x + 70} ${BASKET_RECT.y + 20} Q ${BASKET_RECT.x + BASKET_RECT.w / 2} ${BASKET_RECT.y - 40} ${BASKET_RECT.x + BASKET_RECT.w - 70} ${BASKET_RECT.y + 20}`} fill="none" stroke="#ffcb8a" strokeWidth="4" strokeDasharray="7 6" />
      {basketArt('market', BASKET_RECT.x, BASKET_RECT.y + 20, BASKET_RECT.w, BASKET_RECT.h - 20, 30)}
    </g>
    {shops.map((s, i) => { const x = shopX(i), n = s.price; return <g key={s.id} id={'shop-' + s.id}>
            <rect x={x} y="142" width="230" height="160" rx="10" fill="#1d150f" stroke="#8a5a30" strokeWidth="2" /><ellipse cx={x + 115} cy="205" rx="105" ry="55" fill={Art.fill.glow} opacity="0.2" />
      {awningArt(x, 112, 230, 26, 9, i === 0 ? '#7c3aed' : '#16a34a')}
      <circle cx={x + 115} cy="106" r="26" fill="#1a2744" stroke="#ffd98a" strokeWidth="2.5" /><Drawn lift x={x + 115} y="106" textAnchor="middle" dominantBaseline="middle" fontSize="36">{s.sign}</Drawn>
      {bought === s.id && <rect x={x + 71} y="170" width="88" height="88" rx="12" fill="none" stroke="#78716c" strokeWidth="2" strokeDasharray="6 6" />}
      <g transform={`translate(${x + 115}, 282)`}><path d="M -66 -16 L 66 -16 L 66 16 L -66 16 L -76 0 Z" fill="#3a2a16" stroke="#ffd98a" strokeWidth="2" />
        {Array.from({ length: n }, (_, k) => coinArt((k - (n - 1) / 2) * 24, 0, 11, k))}</g>
    </g>; })}
    {shops.map((s, i) => {
      const held = drag && drag.from === 'shop' && drag.shop === s.id && drag.x !== undefined;
      const p = held ? { x: drag.x, y: drag.y } : bought === s.id ? { x: BASKET_RECT.x + BASKET_RECT.w / 2, y: BASKET_RECT.y + 64 } : shopHome(i);
      return <g key={'it' + s.id} id={'item-' + s.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => grab({ from: 'shop', shop: s.id }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{card(item)}</g>;
    })}
  </g>;

  return (
    <Panel title="Market Stall" caption={task === 'compare' ? 'Drag a box from a shop into the basket.' : task === 'price' ? 'Tap − or + to change a price.' : task === 'restock' ? 'Drag a thing from the crate into the wagon, or out again.' : 'Drag a thing from the crate onto the shelf, or back to the crate.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        {sky()}
        {task !== 'compare' && awning()}
        {task === 'compare' ? compareScene() : task === 'price' ? rows.map(priceRow) : <g>
          {task === 'restock' && yesterdayRows()}
          {shelfArea()}
          {crate()}
          {shelf.map((_, i) => (drag && drag.from === 'slot' && drag.slot === i ? null : slotItem(i)))}
          {kinds.map((k, i) => (drag && drag.from === 'crate' && drag.kind === k.id ? null : crateItem(k, i)))}
          {drag && drag.from === 'slot' && slotItem(drag.slot)}
          {drag && drag.from === 'crate' && crateItem(kindOf(drag.kind), kinds.findIndex(k => k.id === drag.kind))}
        </g>}
      </svg>
    </Panel>
  );
}
