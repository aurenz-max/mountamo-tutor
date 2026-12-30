function Display({ params, lumina }) {
  // Two scenes, long ago on the left and today on the right, each with a column of places, and a shelf between them
  // for things people have both then and now. Each row across is one job (light, getting about...), drawn only as a
  // dashed line joining the two places. The child taps a card, then a place (or the tray to take it back).
  // params.cards: card keys. params.pairs: [old, new] cards that do the same job and must share a row.
  // params.start: { card: 'old-0' | 'new-1' | 'both-0' } cards already placed. params.rows: places per scene (2-3).
  // Nothing shows whether a card is in the right place: the lesson's Check does that.
  const CARD = {
    candle: { e: '🕯️', w: 'candle', era: 'old' }, lamp: { e: '💡', w: 'light bulb', era: 'new' },
    horse: { e: '🐎', w: 'horse', era: 'old' }, car: { e: '🚗', w: 'car', era: 'new' },
    oillamp: { e: '🪔', w: 'oil lamp', era: 'old' },
    bread: { e: '🍞', w: 'bread', era: 'both' }, shoes: { e: '👟', w: 'shoes', era: 'both' }, apple: { e: '🍎', w: 'apple', era: 'both' },
    phone: { e: '📱', w: 'phone', era: 'new' }, quill: { e: '🪶', w: 'feather pen', era: 'old' }, computer: { e: '💻', w: 'computer', era: 'new' },
    ship: { e: '⛵', w: 'sail boat', era: 'old' }, plane: { e: '✈️', w: 'plane', era: 'new' },
    // School long ago and today.
    bus: { e: '🚌', w: 'school bus', era: 'new' }, pencil: { e: '✏️', w: 'pencil', era: 'new' }, book: { e: '📖', w: 'book', era: 'both' }, bell: { e: '🔔', w: 'school bell', era: 'both' },
  };
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['candle', 'lamp', 'horse', 'car']).filter(c => CARD[c]).slice(0, 7);
  const pairs = Array.isArray(params.pairs) ? params.pairs.filter(p => Array.isArray(p) && CARD[p[0]] && CARD[p[1]]) : [];
  const start = params.start && typeof params.start === 'object' ? params.start : {};
  const R = Math.max(2, Math.min(3, Number(params.rows) || 3));
  const SHELF = 2;

  const [place, setPlace] = useState(() => { const p = {}; for (const c of cards) p[c] = start[c] || null; return p; });
  const [pick, setPick] = useState(null);

  const sideOf = s => (s ? s.split('-')[0] : null);
  const rowOf = s => (s ? Number(s.split('-')[1]) : -1);
  const goalMet = cards.every(c => place[c] && sideOf(place[c]) === CARD[c].era)
    && pairs.every(([a, b]) => rowOf(place[a]) === rowOf(place[b]));

  const cardAt = s => cards.find(c => place[c] === s) || null;
  useEffect(() => {
    lumina.goal(goalMet);
    const col = side => Array.from({ length: R }, (_, k) => { const c = cardAt(side + '-' + k); return `row ${k + 1}: ${c ? CARD[c].w : 'empty'}`; }).join(', ');
    lumina.scene({
      longAgoScene: col('old'),
      todayScene: col('new'),
      bothShelf: Array.from({ length: SHELF }, (_, k) => cardAt('both-' + k)).filter(Boolean).map(c => CARD[c].w).join(', ') || 'empty',
      inTray: cards.filter(c => !place[c]).map(c => CARD[c].w).join(', ') || 'nothing',
    });
  }, [place, goalMet]);

  const tapCard = c => setPick(p => (p === c ? null : c));
  const tapSpot = s => {
    if (!pick) { const c = cardAt(s); if (c) setPick(c); return; }
    setPlace(P => { const Q = { ...P }, here = cards.find(c => P[c] === s); if (here && here !== pick) Q[here] = P[pick]; Q[pick] = s; return Q; });
    setPick(null);
  };
  const tapTray = () => { if (pick) { setPlace(P => ({ ...P, [pick]: null })); setPick(null); } };

  const W = 680, TOP = 16, ROWH = 104, SCENE_H = 52 + R * ROWH;
  const OLD_X = 20, NEW_X = 440, SCENE_W = 220, SHELF_X = 270, SHELF_W = 140;
  const SPOT_W = 104, SPOT_H = 92;
  const spotXY = s => {
    const side = sideOf(s), k = rowOf(s);
    if (side === 'both') return { x: SHELF_X + SHELF_W / 2, y: TOP + 74 + k * (ROWH + 20) + SPOT_H / 2 + 30 };
    const x0 = side === 'old' ? OLD_X : NEW_X;
    return { x: x0 + SCENE_W / 2, y: TOP + 52 + k * ROWH + SPOT_H / 2 };
  };
  const TRAY_Y = TOP + Math.max(SCENE_H, 60 + SHELF * (ROWH + 20) + 40) + 18, TRAY_H = 118;
  const H = TRAY_Y + TRAY_H + 14;
  const tray = cards.filter(c => !place[c]);
  const trayX = j => W / 2 + (j - (tray.length - 1) / 2) * Math.min(96, 620 / Math.max(1, tray.length));

  const face = (c, x, y, w, h) => {
    const on = pick === c;
    return <g key={c} id={'card-' + c} onClick={e => { e.stopPropagation(); place[c] ? tapSpot(place[c]) : tapCard(c); }} style={{ cursor: 'pointer' }}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
      <Drawn x={x} y={y - 12} textAnchor="middle" dominantBaseline="central" lift fontSize="45" style={{ pointerEvents: 'none' }}>{CARD[c].e}</Drawn>
      <text x={x} y={y + 30} textAnchor="middle" fontSize="14" fill="#cbd5e1" style={{ pointerEvents: 'none' }}>{CARD[c].w}</text>
    </g>;
  };
  const spot = s => {
    const p = spotXY(s), c = cardAt(s);
    return <g key={s}>
      <g id={'spot-' + s} onClick={() => tapSpot(s)} style={{ cursor: 'pointer' }}>
        <rect x={p.x - SPOT_W / 2} y={p.y - SPOT_H / 2} width={SPOT_W} height={SPOT_H} rx="12" fill="#0f172a" fillOpacity="0.35" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />
      </g>
      {c && face(c, p.x, p.y, SPOT_W - 8, SPOT_H - 8)}
    </g>;
  };

  return (
    <Panel title="Then and Now" caption="Tap a card, then a place. Tap the tray to take a card back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x={OLD_X} y={TOP} width={SCENE_W} height={SCENE_H} rx="14" fill="#2c2620" stroke="#c9b79c" strokeWidth="2" />
        <rect x={NEW_X} y={TOP} width={SCENE_W} height={SCENE_H} rx="14" fill="#152a5c" stroke="#8fb4ff" strokeWidth="2" />
        <text x={OLD_X + SCENE_W / 2} y={TOP + 32} textAnchor="middle" fontSize="20" fontWeight="600" fill="#e7e5e4">long ago</text>
        <text x={NEW_X + SCENE_W / 2} y={TOP + 32} textAnchor="middle" fontSize="20" fontWeight="600" fill="#dbeafe">today</text>
        {Array.from({ length: R }, (_, k) => {
          const a = spotXY('old-' + k), b = spotXY('new-' + k);
          return <path key={'r' + k} d={`M${a.x + SPOT_W / 2} ${a.y} H${b.x - SPOT_W / 2}`} stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 6" />;
        })}
        <rect x={SHELF_X} y={TOP + 60} width={SHELF_W} height={SHELF * (ROWH + 20) + 40} rx="14" fill="#6b4425" /><rect x={SHELF_X} y={TOP + 60} width={SHELF_W} height={SHELF * (ROWH + 20) + 40} rx="14" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" />{[0.33, 0.66].map(f => <path key={f} d={`M ${SHELF_X + SHELF_W * f} ${TOP + 63} v ${SHELF * (ROWH + 20) + 34}`} stroke="#4a2a12" strokeWidth="1.5" />)}
        <text x={SHELF_X + SHELF_W / 2} y={TOP + 88} textAnchor="middle" fontSize="18" fontWeight="600" fill="#fef3c7">both</text>
        {Array.from({ length: R }, (_, k) => spot('old-' + k))}
        {Array.from({ length: R }, (_, k) => spot('new-' + k))}
        {Array.from({ length: SHELF }, (_, k) => spot('both-' + k))}
        <g id="tray" onClick={tapTray}>
          <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {tray.map((c, j) => face(c, trayX(j), TRAY_Y + TRAY_H / 2, 88, 98))}
      </svg>
    </Panel>
  );
}
