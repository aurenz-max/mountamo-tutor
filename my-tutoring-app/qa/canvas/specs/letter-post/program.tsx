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

  // A numeral stays a numeral; a word whose emoji shows something else takes its drawing by name.
  const THING = { pan: 'pan', bug: 'bug', cup: 'cup', mug: 'mug', zip: 'zip', mop: 'mop' };
  const picture = (p, x, y, s) => p.e === '🔟' || /^\d/.test(p.e || '') ? <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.6} fontWeight="700" fill="#1e293b" style={{ pointerEvents: 'none' }}>{p.e === '🔟' ? '10' : p.e[0]}</text>
    : <Drawn thing={THING[p.name]} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.7} style={{ pointerEvents: 'none' }}>{p.e}</Drawn>;
  const parcel = (p, x, y, s) => {
    const on = pick === p.k;
    return <g key={p.k} onClick={e => { e.stopPropagation(); tapParcel(p.k); }}>
      <rect style={{ cursor: 'pointer' }} id={'parcel-' + p.k} x={x - s / 2} y={y - s / 2} width={s} height={s} rx="8" fill={on ? '#cffafe' : '#fff7e0'} stroke={on ? '#22d3ee' : '#c08a4a'} strokeWidth={on ? 5 : 3.5} /><rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx="8" fill={Art.fill.shade} opacity="0.6" style={{ pointerEvents: 'none' }} />
      {picture(p, x, y, s)}
    </g>;
  };

  return (
    <Panel title="Letter Post" caption="Tap a parcel, then a mailbox or the basket. Tap a posted parcel, then the sack, to take it back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="garden" ground={BY + BH - 22} sun={false} decor={false} life={false} />
        {boxes.map((b, i) => {
          const x = bx(i);
          return <g key={b} onClick={() => post(b)}>
            <g style={{ pointerEvents: 'none' }}><Art.Shadow x={x + BW / 2} y={BY + BH + 2} w={BW * 0.8} /><rect x={x + BW / 2 - 8} y={BY + BH - 32} width="16" height="34" fill="#8a5a2b" /><rect x={x + BW / 2 - 8} y={BY + BH - 32} width="16" height="34" fill={Art.fill.cylinder} /></g>
            <rect style={{ cursor: 'pointer' }} id={'box-' + b} x={x} y={BY} width={BW} height={BH - 30} rx="16" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2.5" />
            {/* painted metal: rounded sides, a hood over the slot, a door line and its hinges */}
            <g style={{ pointerEvents: 'none' }}><rect x={x} y={BY} width={BW} height={BH - 30} rx="14" fill={Art.fill.cylinder} opacity="0.55" /><path d={`M ${x + 7} ${BY + 112} H ${x + BW - 7} V ${BY + BH - 40} H ${x + 7} Z`} fill="#0b2a6b" fillOpacity="0.45" stroke="#93c5fd" strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" /></g>
            <rect x={x + 10} y={BY + 10} width={BW - 20} height="70" rx="10" fill="#f8fafc" />
            <text x={x + BW / 2} y={BY + 47} textAnchor="middle" dominantBaseline="central" fontSize="54" fontWeight="700" fill="#0f172a" fontFamily="Arial, sans-serif">{b}</text>
            <rect x={x + 16} y={BY + 92} width={BW - 32} height="8" rx="4" fill="#0f172a" /><path d={`M ${x + 12} ${BY + 90} h ${BW - 24}`} stroke="#bfdbfe" strokeWidth="3.5" strokeLinecap="round" style={{ pointerEvents: 'none' }} />
          </g>;
        })}
        <g onClick={() => post('none')}>
          <path style={{ cursor: 'pointer' }} id="basket" d={`M${bx(n)} ${BY + 90} h${BW} l-12 ${BH - 120} h${-(BW - 24)} z`} fill="#7c4a1e" stroke="#e0a860" strokeWidth="2.5" />
          <g fill="none" style={{ pointerEvents: 'none' }}>{[0, 1, 2, 3, 4, 5].map(k => { const yy = BY + 106 + k * 19, d = 3 + k * 1.7; return <path key={k} d={`M ${bx(n) + d} ${yy} H ${bx(n) + BW - d}`} stroke={k % 2 ? '#a9713a' : '#c98d4e'} strokeWidth="16" strokeDasharray="10 2.5" strokeDashoffset={k % 2 ? 6 : 0} />; })}<path d={`M ${bx(n) - 3} ${BY + 91} H ${bx(n) + BW + 3}`} stroke="#d9a05c" strokeWidth="10" strokeLinecap="round" /><path d={`M ${bx(n)} ${BY + 88} H ${bx(n) + BW}`} stroke="#f3cf9b" strokeWidth="2.5" strokeLinecap="round" /></g>
          <g fill="none" stroke="#e2e8f0" strokeWidth="5" style={{ pointerEvents: 'none' }}><circle cx={bx(n) + BW / 2} cy={BY + 46} r="19" /><path d={`M ${bx(n) + BW / 2 - 13} ${BY + 33} l 26 26`} /></g>
        </g>
        {[...boxes, 'none'].map((b, i) => { const inside = parcels.filter(p => where[p.k] === b), f = fit(inside.length); return inside.map((p, j) => parcel(p, inX(i, j, f), inY(i, j, f), f.s)); })}
        <g id="sack" onClick={() => post(null)} style={{ cursor: pick ? 'pointer' : 'default' }}>
          <rect x="20" y={SACK_Y} width={W - 40} height={SACK_H} rx="14" fill="#4d3d29" stroke="#b99a6b" strokeWidth="3" /><rect x="20" y={SACK_Y} width={W - 40} height={SACK_H} rx="14" fill={Art.fill.shade} opacity="0.7" style={{ pointerEvents: 'none' }} /><rect x="28" y={SACK_Y + 8} width={W - 56} height={SACK_H - 16} rx="9" fill="none" stroke="#d6bb8d" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="9 6" style={{ pointerEvents: 'none' }} />
        </g>
        {sack.map((p, j) => parcel(p, sackX(j), sackY(j), 66))}
      </svg>
    </Panel>
  );
}
