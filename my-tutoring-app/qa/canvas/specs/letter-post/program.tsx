function Display({ params, lumina }) {
  // A row of mailboxes, each with one letter on its door, and a "not here" basket. Parcels in a sack each carry one
  // picture and no word. The child says each picture's name to themselves and posts it in the box of the letter that
  // makes its first sound (tap a parcel, then a box or the basket; tap a posted parcel, then the sack, to take it back).
  // params.boxes: the letters on the boxes, as printed ('s', 'B'). params.parcels: [{ k, e, name }].
  // params.goes: { parcel: letter | 'none' } where each parcel belongs (read by the goal only).
  // Nothing shows whether a parcel is in the right box: the lesson's Check does that.
  const boxes = (Array.isArray(params.boxes) && params.boxes.length ? params.boxes : ['s', 'a', 't']).map(String).slice(0, 4);
  const parcels = (Array.isArray(params.parcels) && params.parcels.length ? params.parcels : [{ k: 'sun', e: '☀️', name: 'sun' }, { k: 'tent', e: '⛺', name: 'tent' }]).slice(0, 8);
  const goes = params.goes && typeof params.goes === 'object' ? params.goes : {};

  const [where, setWhere] = useState(() => Object.fromEntries(parcels.map(p => [p.k, null])));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = k => { picked.current = k; setPick(k); };

  const goalMet = parcels.every(p => where[p.k] !== null && where[p.k] === (goes[p.k] ?? null));
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      boxes: boxes.map(b => `box ${b}: ${parcels.filter(p => where[p.k] === b).map(p => p.name).join(', ') || 'empty'}`).join('; '),
      notHereBasket: parcels.filter(p => where[p.k] === 'none').map(p => p.name).join(', ') || 'empty',
      inTheSack: parcels.filter(p => where[p.k] === null).map(p => p.name).join(', ') || 'nothing',
    });
  }, [where, goalMet]);

  const tapParcel = k => choose(picked.current === k ? null : k);
  const post = to => { const k = picked.current; if (!k) return; setWhere(W => ({ ...W, [k]: to })); choose(null); };

  const W = 680;
  const n = boxes.length, SPOTS = n + 1, BW = 118, GAP = 16;
  const bx = i => (W - (SPOTS * BW + (SPOTS - 1) * GAP)) / 2 + i * (BW + GAP);
  const BY = 20, BH = 250, SACK_Y = BY + BH + 26, SACK_H = 168;
  const H = SACK_Y + SACK_H + 14;
  const sack = parcels.filter(p => where[p.k] === null);
  const PC = 5;
  const sackX = j => { const row = Math.floor(j / PC), inRow = Math.min(PC, sack.length - row * PC); return W / 2 + ((j % PC) - (inRow - 1) / 2) * 112; };
  const sackY = j => SACK_Y + 44 + Math.floor(j / PC) * 80;
  // Inside a box or the basket: 2 across at full size up to 4 parcels; more shrink to 3 across so all stay inside.
  const fit = cnt => cnt <= 4 ? { cols: 2, step: 58, row: 52, s: 48, top: BY + 142 } : cnt <= 6 ? { cols: 3, step: 36, row: 40, s: 34, top: BY + 140 } : { cols: 3, step: 34, row: 34, s: 30, top: BY + 132 };
  const inX = (i, j, f) => bx(i) + BW / 2 + ((j % f.cols) - (f.cols - 1) / 2) * f.step;
  const inY = (i, j, f) => f.top + Math.floor(j / f.cols) * f.row;

  const parcel = (p, x, y, s) => {
    const on = pick === p.k;
    return <g key={p.k} onClick={e => { e.stopPropagation(); tapParcel(p.k); }}>
      <rect style={{ cursor: 'pointer' }} id={'parcel-' + p.k} x={x - s / 2} y={y - s / 2} width={s} height={s} rx="8" fill={on ? '#5b4a2e' : '#7c5a2c'} stroke={on ? '#22d3ee' : '#d6b37a'} strokeWidth={on ? 3 : 2} />
      <path d={`M${x - s / 2} ${y} h${s} M${x} ${y - s / 2} v${s}`} stroke="#d6b37a" strokeWidth="1.5" opacity="0.5" style={{ pointerEvents: 'none' }} />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.62} style={{ pointerEvents: 'none' }}>{p.e}</text>
    </g>;
  };

  return (
    <Panel title="Letter Post" caption="Tap a parcel, then a mailbox or the basket. Tap a posted parcel, then the sack, to take it back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {boxes.map((b, i) => {
          const x = bx(i);
          return <g key={b} onClick={() => post(b)}>
            <rect x={x + BW / 2 - 6} y={BY + BH - 30} width="12" height="30" fill="#475569" />
            <rect style={{ cursor: 'pointer' }} id={'box-' + b} x={x} y={BY} width={BW} height={BH - 30} rx="16" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2.5" />
            <rect x={x + 10} y={BY + 10} width={BW - 20} height="70" rx="10" fill="#f8fafc" />
            <text x={x + BW / 2} y={BY + 47} textAnchor="middle" dominantBaseline="central" fontSize="54" fontWeight="700" fill="#0f172a" fontFamily="Arial, sans-serif">{b}</text>
            <rect x={x + 16} y={BY + 92} width={BW - 32} height="8" rx="4" fill="#0f172a" />
          </g>;
        })}
        <g onClick={() => post('none')}>
          <path style={{ cursor: 'pointer' }} id="basket" d={`M${bx(n)} ${BY + 90} h${BW} l-12 ${BH - 120} h${-(BW - 24)} z`} fill="#3f2a14" stroke="#d97706" strokeWidth="2.5" />
          <path d={`M${bx(n) + 6} ${BY + 110} h${BW - 12} M${bx(n) + 10} ${BY + 140} h${BW - 20} M${bx(n) + 14} ${BY + 170} h${BW - 28}`} stroke="#d97706" strokeWidth="1.5" opacity="0.5" />
          <text x={bx(n) + BW / 2} y={BY + 58} textAnchor="middle" fontSize="40">🚫</text>
        </g>
        {[...boxes, 'none'].map((b, i) => { const inside = parcels.filter(p => where[p.k] === b), f = fit(inside.length); return inside.map((p, j) => parcel(p, inX(i, j, f), inY(i, j, f), f.s)); })}
        <g id="sack" onClick={() => post(null)} style={{ cursor: pick ? 'pointer' : 'default' }}>
          <rect x="20" y={SACK_Y} width={W - 40} height={SACK_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {sack.map((p, j) => parcel(p, sackX(j), sackY(j), 66))}
      </svg>
    </Panel>
  );
}
