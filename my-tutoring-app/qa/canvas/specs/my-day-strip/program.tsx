function Display({ params, lumina }) {
  // A day strip: a row of places under the sky of that part of the day (morning, day, evening, night). Picture cards
  // of a day wait in a tray. Clue cards above say the order with first, last, before and after. The child taps a card,
  // then a place on the strip (or the tray to take it back).
  // params.cards: card keys. params.skies: the sky over each place, left to right. params.clues: [a, 'before'|'after', b]
  // or ['first'|'last', a]. params.parts: { card: sky } a card that belongs to a part of the day. params.start: { card: place }
  // cards already on the strip. params.who: whose day it is (a name on the strip).
  // Nothing shows whether the order is right: the lesson's Check does that.
  const CARD = {
    wake: { e: '⏰', w: 'wake up' }, breakfast: { e: '🥣', w: 'breakfast' }, school: { e: '🏫', w: 'school' },
    lunch: { e: '🥪', w: 'lunch' }, play: { e: '⚽', w: 'play' }, bath: { e: '🛁', w: 'bath' }, bed: { e: '🛏️', w: 'bed' },
    dinner: { e: '🍝', w: 'dinner' }, sleep: { e: '😴', w: 'sleep' }, shop: { e: '🛒', w: 'shop' }, work: { e: '🏭', w: 'work' },
  };
  const SKY = {
    morning: { fill: '#9a3412', top: '#fdba74', sun: '🌅', w: 'morning' },
    day: { fill: '#0369a1', top: '#7dd3fc', sun: '☀️', w: 'day' },
    evening: { fill: '#6b21a8', top: '#f0abfc', sun: '🌇', w: 'evening' },
    night: { fill: '#1e1b4b', top: '#312e81', sun: '🌙', w: 'night' },
  };
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['wake', 'school', 'bed']).filter(c => CARD[c]).slice(0, 5);
  const n = cards.length;
  const skies = (Array.isArray(params.skies) && params.skies.length === n ? params.skies : cards.map((_, i) => (i === n - 1 ? 'night' : i === 0 ? 'morning' : 'day'))).map(s => (SKY[s] ? s : 'day'));
  const clues = Array.isArray(params.clues) ? params.clues : [];
  const parts = params.parts && typeof params.parts === 'object' ? params.parts : {};
  const start = params.start && typeof params.start === 'object' ? params.start : {};
  const who = params.who ? String(params.who) : '';

  const [place, setPlace] = useState(() => { const p = {}; for (const c of cards) p[c] = start[c] !== undefined ? Number(start[c]) : null; return p; });
  const [pick, setPick] = useState(null);

  const cardAt = k => cards.find(c => place[c] === k) || null;
  const clueHolds = cl => {
    if (cl[0] === 'first') return place[cl[1]] === 0;
    if (cl[0] === 'last') return place[cl[1]] === n - 1;
    const a = place[cl[0]], b = place[cl[2]];
    if (a === null || b === null) return false;
    return cl[1] === 'before' ? a < b : a > b;
  };
  const goalMet = cards.every(c => place[c] !== null)
    && clues.every(clueHolds)
    && cards.every(c => !parts[c] || skies[place[c]] === parts[c]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      whoseDay: who || 'a child',
      belongsUnder: cards.filter(c => parts[c]).map(c => `${CARD[c].w}: ${SKY[parts[c]] ? SKY[parts[c]].w : parts[c]} sky`).join('; ') || 'only the clues say',
      clues: clues.map(cl => (cl[0] === 'first' || cl[0] === 'last' ? `${cl[0]}: ${CARD[cl[1]].w}` : `${CARD[cl[0]].w} ${cl[1]} ${CARD[cl[2]].w}`)).join('; ') || 'none',
      stripLeftToRight: skies.map((s, k) => `${SKY[s].w}: ${cardAt(k) ? CARD[cardAt(k)].w : 'empty'}`).join('; '),
      inTray: cards.filter(c => place[c] === null).map(c => CARD[c].w).join(', ') || 'nothing',
    });
  }, [place, goalMet]);

  const tapCard = c => setPick(p => (p === c ? null : c));
  const tapSlot = k => {
    if (!pick) { const c = cardAt(k); if (c) setPick(c); return; }
    setPlace(P => {
      const Q = { ...P }, here = cards.find(c => P[c] === k);
      if (here && here !== pick) Q[here] = P[pick];
      Q[pick] = k;
      return Q;
    });
    setPick(null);
  };
  const tapTray = () => { if (pick) { setPlace(P => ({ ...P, [pick]: null })); setPick(null); } };

  const W = 680;
  const SW = 112, SG = 14;
  const sx = k => (W - (n * SW + (n - 1) * SG)) / 2 + k * (SW + SG);
  const CLUE_Y = 18, SKY_Y = clues.length ? 92 : 30, SLOT_Y = SKY_Y + 66, SLOT_H = 104;
  const TRAY_Y = SLOT_Y + SLOT_H + 28, TRAY_H = 120;
  const H = TRAY_Y + TRAY_H + 16;
  const trayCards = cards.filter(c => place[c] === null);
  const trayX = j => W / 2 + (j - (trayCards.length - 1) / 2) * 120;

  const face = (c, x, y, w, h, id) => {
    const on = pick === c;
    return <g key={c} id={id} onClick={e => { e.stopPropagation(); place[c] === null ? tapCard(c) : tapSlot(place[c]); }} style={{ cursor: 'pointer' }}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
      <text x={x} y={y - 10} textAnchor="middle" dominantBaseline="central" fontSize="38" style={{ pointerEvents: 'none' }}>{CARD[c].e}</text>
      <text x={x} y={y + 30} textAnchor="middle" fontSize="15" fill="#cbd5e1" style={{ pointerEvents: 'none' }}>{CARD[c].w}</text>
    </g>;
  };
  const clueW = cl => (cl[0] === 'first' || cl[0] === 'last' ? 120 : 152); // four pair clues fit the 680 stage
  const clueXs = (() => { const ws = clues.map(clueW), tot = ws.reduce((a, b) => a + b, 0) + Math.max(0, ws.length - 1) * 12; let x = (W - tot) / 2; return ws.map(w => { const at = x; x += w + 12; return at; }); })();

  return (
    <Panel title={who ? `${who}'s Day` : 'My Day'} caption="Tap a card, then a place on the day strip. Tap the tray to take a card back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {clues.map((cl, j) => {
          const x = clueXs[j], w = clueW(cl), y = CLUE_Y;
          const one = cl[0] === 'first' || cl[0] === 'last';
          return <g key={'c' + j} id={'clue-' + j}>
            <rect x={x} y={y} width={w} height="56" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {one
              ? <g><text x={x + 38} y={y + 34} textAnchor="middle" fontSize="16" fill="#e2e8f0">{cl[0]}</text>
                <text x={x + 90} y={y + 30} textAnchor="middle" dominantBaseline="central" fontSize="30">{CARD[cl[1]].e}</text></g>
              : <g><text x={x + 30} y={y + 30} textAnchor="middle" dominantBaseline="central" fontSize="30">{CARD[cl[0]].e}</text>
                <text x={x + w / 2} y={y + 34} textAnchor="middle" fontSize="16" fill="#e2e8f0">{cl[1]}</text>
                <text x={x + w - 30} y={y + 30} textAnchor="middle" dominantBaseline="central" fontSize="30">{CARD[cl[2]].e}</text></g>}
          </g>;
        })}
        <rect x={sx(0) - 10} y={SLOT_Y - 8} width={n * SW + (n - 1) * SG + 20} height={SLOT_H + 16} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {skies.map((s, k) => {
          const x = sx(k), S = SKY[s], c = cardAt(k);
          return <g key={'s' + k}>
            <rect x={x} y={SKY_Y} width={SW} height="56" rx="10" fill={S.fill} />
            <rect x={x} y={SKY_Y} width={SW} height="14" rx="7" fill={S.top} opacity="0.5" />
            <text x={x + SW / 2} y={SKY_Y + 32} textAnchor="middle" dominantBaseline="central" fontSize="30">{S.sun}</text>
            <g id={'slot-' + k} onClick={() => tapSlot(k)} style={{ cursor: 'pointer' }}>
              <rect x={x} y={SLOT_Y} width={SW} height={SLOT_H} rx="12" fill="#0f172a" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            </g>
            {c && face(c, x + SW / 2, SLOT_Y + SLOT_H / 2, SW - 10, SLOT_H - 10, 'card-' + c)}
          </g>;
        })}
        <g id="tray" onClick={tapTray}>
          <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {trayCards.map((c, j) => face(c, trayX(j), TRAY_Y + TRAY_H / 2, 104, 100, 'card-' + c))}
      </svg>
    </Panel>
  );
}
