function Display({ params, lumina }) {
  // A year drawn as a ring of twelve month wedges, January at the top, going round clockwise, with the four seasons
  // shaded behind them. Four ways to work it (params.mode):
  //   'seasons': tap a season card, then a quarter of the ring. params.given: seasons already in place.
  //   'months': tap a month card, then a wedge. params.given: month numbers (0 = January) already written in.
  //   'events': tap an event card, then a wedge. params.events: [emoji, word, season].
  //            A fourth item, a month number (0 = January), asks for that month's wedge, not only its season.
  //   'count': 'now' points at params.now; params.mark (emoji) sits on month params.target; tap wedges to put a
  //            footprint on each month you pass on the way. Footprints are the child's own counting marks.
  // params.shade: draw the season colours behind the wedges.
  // Nothing shows whether the ring is right: the lesson's Check does that.
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const SHORT = MONTH.map(m => m.slice(0, 3));
  const SEASON = { winter: { e: '❄️', c: '#bae6fd', q: 0 }, spring: { e: '🌷', c: '#86efac', q: 1 }, summer: { e: '☀️', c: '#fde047', q: 2 }, autumn: { e: '🍂', c: '#fdba74', q: 3 } };
  const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
  const seasonOf = k => SEASONS[Math.floor(((k + 1) % 12) / 3)];
  const mode = ['seasons', 'months', 'events', 'count'].includes(params.mode) ? params.mode : 'months';
  const given = Array.isArray(params.given) ? params.given : [];
  const shade = !!params.shade;
  const events = Array.isArray(params.events) ? params.events.filter(e => Array.isArray(e) && SEASON[e[2]]) : [];
  const now = Number(params.now) || 0, target = Number(params.target) || 0;
  const markE = params.mark ? String(params.mark) : '🎂';
  const showMonths = mode !== 'months' && mode !== 'seasons' ? true : false;

  // What the child moves: season cards, month cards, event cards, or footprints.
  const cardsInit = mode === 'seasons' ? SEASONS.filter(s => !given.includes(s))
    : mode === 'months' ? MONTH.map((_, k) => k).filter(k => !given.includes(k))
    : mode === 'events' ? events.map((_, i) => i) : [];
  const [place, setPlace] = useState(() => cardsInit.map(() => null)); // quarter or wedge index
  const [steps, setSteps] = useState([]);
  const [pick, setPick] = useState(null);

  const forward = []; for (let k = (now + 1) % 12; ; k = (k + 1) % 12) { forward.push(k); if (k === target) break; if (forward.length > 12) break; }
  const sayAnswer = mode === 'count' ? forward.length : null;
  useEffect(() => {
    if (mode !== 'count') return;
    const back = (now - target + 12) % 12;
    const rules = Array.isArray(params.misrules) ? params.misrules : [{ says: back, because: 'counts back the other way round the year' }];
    lumina.answer(sayAnswer, rules);
  }, []);

  const placedAt = slot => cardsInit.findIndex((_, i) => place[i] === slot);
  const goalMet = mode === 'seasons' ? cardsInit.every((s, i) => place[i] === SEASON[s].q)
    : mode === 'months' ? cardsInit.every((k, i) => place[i] === k)
    : mode === 'events' ? events.every((e, i) => place[i] !== null && (Number.isInteger(e[3]) ? place[i] === e[3] : seasonOf(place[i]) === e[2]))
    : steps.length === forward.length && forward.every(k => steps.includes(k));

  // An autumn leaf, orange and brown: the library's leaf is a green one, which would show the wrong season.
  const autumnLeaf = (x, y, s) => <g transform={`translate(${x}, ${y}) scale(${s / 40}) rotate(28)`} style={{ pointerEvents: 'none' }}><path d="M 0 19 C -17 10 -17 -8 0 -20 C 17 -8 17 10 0 19 Z" fill="#d9691e" /><path d="M 0 19 C -17 10 -17 -8 0 -20 C 17 -8 17 10 0 19 Z" fill={Art.fill.shade} stroke="#ffc58a" strokeWidth="1.8" /><path d="M 0 26 V -14 M 0 9 L -9 2 M 0 9 L 9 2 M 0 0 L -9 -7 M 0 0 L 9 -7 M 0 -8 L -5 -12 M 0 -8 L 5 -12" fill="none" stroke="#7a3410" strokeWidth="1.7" strokeLinecap="round" /></g>;
  const seasonPic = (e, x, y, s) => (e === '🍂' ? autumnLeaf(x, y, s) : <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s} style={{ pointerEvents: 'none' }}>{e}</Drawn>);
  const cardWord = i => (mode === 'seasons' ? cardsInit[i] : mode === 'months' ? MONTH[cardsInit[i]] : events[i][1]);
  useEffect(() => {
    lumina.goal(goalMet);
    const wedgeText = k => {
      const bits = [];
      if (showMonths || given.includes(k) && mode === 'months') bits.push(MONTH[k]);
      if (mode === 'months') { const i = placedAt(k); if (i >= 0) bits.push(MONTH[cardsInit[i]] + ' (placed)'); }
      if (mode === 'events') cardsInit.forEach((_, i) => { if (place[i] === k) bits.push(events[i][1]); });
      if (mode === 'count') { if (k === now) bits.push('now'); if (k === target) bits.push(markE === '🎂' ? 'birthday cake' : 'the special day'); if (steps.includes(k)) bits.push('footprint'); }
      return bits.join(', ');
    };
    const sc = {
      ring: 'twelve wedges, one per month, going round clockwise from the top',
      seasonColours: shade ? 'winter at the top, spring on the right, summer at the bottom, autumn on the left' : 'not shown',
    };
    if (mode === 'seasons') sc.quarters = [0, 1, 2, 3].map(q => { const g = SEASONS.find(s => given.includes(s) && SEASON[s].q === q); const i = placedAt(q); return `${['top', 'right', 'bottom', 'left'][q]}: ${g || (i >= 0 ? cardsInit[i] : 'empty')}`; }).join('; ');
    else sc.wedgesFromTheTop = Array.from({ length: 12 }, (_, k) => `${k + 1}: ${wedgeText(k) || 'empty'}`).join('; ');
    sc.cardsInTray = cardsInit.filter((_, i) => place[i] === null).map((_, i) => i).length ? cardsInit.map((_, i) => i).filter(i => place[i] === null).map(cardWord).join(', ') : 'none';
    if (mode === 'count') { sc.footprints = steps.length; delete sc.cardsInTray; }
    lumina.scene(sc);
  }, [place, steps, goalMet]);

  const CX = 240, CY = 262, RO = 214, RI = 92;
  const W = 680, H = 500;
  const ang = k => (-90 + k * 30) * Math.PI / 180;
  const pt = (a, r) => [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  const wedgePath = (a0, a1, ro, ri) => {
    const [x0, y0] = pt(a0, ro), [x1, y1] = pt(a1, ro), [x2, y2] = pt(a1, ri), [x3, y3] = pt(a0, ri);
    const big = a1 - a0 > Math.PI ? 1 : 0;
    return `M${x0} ${y0} A${ro} ${ro} 0 ${big} 1 ${x1} ${y1} L${x2} ${y2} A${ri} ${ri} 0 ${big} 0 ${x3} ${y3} Z`;
  };
  const half = 15 * Math.PI / 180;

  const tapCard = i => setPick(p => (p === i ? null : i));
  const tapSlot = s => {
    if (mode === 'count') { setSteps(S => (S.includes(s) ? S.filter(x => x !== s) : [...S, s])); return; }
    if (pick === null) { const i = placedAt(s); if (i >= 0) setPick(i); return; }
    if (mode === 'seasons' && SEASONS.some(g => given.includes(g) && SEASON[g].q === s)) return;
    if (mode === 'months' && given.includes(s)) return;
    setPlace(P => P.map((v, i) => (i === pick ? s : mode !== 'events' && v === s ? P[pick] : v)));
    setPick(null);
  };
  const tapTray = () => { if (pick !== null) { setPlace(P => P.map((v, i) => (i === pick ? null : v))); setPick(null); } };

  const TX = 470, TW = 196;
  // The tray is never in answer order: odd-numbered cards first, then the even ones. Card ids keep their meaning.
  const trayOrder = cardsInit.map((_, i) => i).filter(i => i % 2 === 1).concat(cardsInit.map((_, i) => i).filter(i => i % 2 === 0));
  const tray = trayOrder.filter(i => place[i] === null);
  const cardH = mode === 'events' ? 70 : 46;
  const perCol = mode === 'months' && cardsInit.length > 4 ? 2 : 1;
  const cardPos = j => ({ x: TX + 12 + (j % perCol) * (TW - 24) / perCol, y: 52 + Math.floor(j / perCol) * (cardH + 10), w: (TW - 24) / perCol - (perCol > 1 ? 6 : 0) });
  const card = (i, x, y, w, h) => {
    const on = pick === i;
    return <g key={'k' + i} id={'card-' + i} onClick={e => { e.stopPropagation(); tapCard(i); }} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
      {mode === 'events'
        ? <g><Drawn lift x={x + 30} y={y + h / 2} textAnchor="middle" dominantBaseline="central" fontSize="38">{events[i][0]}</Drawn>
          <text x={x + 56} y={y + h / 2 + 5} fontSize="15" fill="#e2e8f0">{events[i][1]}</text></g>
        : mode === 'seasons'
          ? <g>{seasonPic(SEASON[cardsInit[i]].e, x + 28, y + h / 2, 32)}
            <text x={x + 52} y={y + h / 2 + 6} fontSize="17" fill="#e2e8f0">{cardsInit[i]}</text></g>
          : <text x={x + w / 2} y={y + h / 2 + 6} textAnchor="middle" fontSize={perCol > 1 ? 15 : 18} fill="#e2e8f0">{MONTH[cardsInit[i]]}</text>}
    </g>;
  };

  return (
    <Panel title="Year Wheel" caption={mode === 'count' ? 'Tap a month to put a footprint on it. Tap again to take it off.' : 'Tap a card, then a place on the ring. Tap the tray to take a card back.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {mode === 'seasons'
          ? [0, 1, 2, 3].map(q => {
            const a0 = ang(q * 3) - 3 * half, a1 = ang(q * 3) + 3 * half;
            const g = SEASONS.find(s => given.includes(s) && SEASON[s].q === q), i = placedAt(q), s = g || (i >= 0 ? cardsInit[i] : null);
            const [lx, ly] = pt(ang(q * 3), (RO + RI) / 2);
            return <g key={'q' + q}>
              <path id={'slot-' + q} d={wedgePath(a0, a1, RO, RI)} fill={s ? '#1e293b' : '#0f172a'} stroke="#94a3b8" strokeWidth="2" strokeDasharray={s ? 'none' : '6 5'} onClick={() => tapSlot(q)} style={{ cursor: 'pointer' }} />
              {s && <g onClick={() => tapSlot(q)} style={{ cursor: 'pointer' }}>
                {seasonPic(SEASON[s].e, lx, ly - 16, 42)}
                <text x={lx} y={ly + 22} textAnchor="middle" fontSize="16" fill={pick === i && !g ? '#22d3ee' : '#e2e8f0'}>{s}</text></g>}
            </g>;
          })
          : Array.from({ length: 12 }, (_, k) => {
            const a = ang(k), [lx, ly] = pt(a, mode === 'count' && k === target ? RO - 26 : RO - 34), [ex, ey] = pt(a, RI + 42);
            const [mx, my] = pt(a, RI + 58), [fx, fy] = k === target ? pt(a, RI + 25) : [ex, ey]; // cake outward, footprint beside it
            const i = mode === 'months' ? placedAt(k) : -1;
            const label = mode === 'months' ? (given.includes(k) ? SHORT[k] : i >= 0 ? SHORT[cardsInit[i]] : null) : SHORT[k];
            const evs = mode === 'events' ? cardsInit.map((_, j) => j).filter(j => place[j] === k) : [];
            return <g key={'w' + k} id={'wedge-' + k} onClick={() => tapSlot(k)} style={{ cursor: 'pointer' }}>
              <path d={wedgePath(a - half, a + half, RO, RI)} fill={shade ? SEASON[seasonOf(k)].c : '#1e293b'} fillOpacity={shade ? 0.28 : 1} stroke="#475569" strokeWidth="2" />
              {label
                ? <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight={given.includes(k) || mode !== 'months' ? 400 : 600} fill={mode === 'months' && i >= 0 && pick === i ? '#22d3ee' : '#e2e8f0'}>{label}</text>
                : <circle cx={lx} cy={ly} r="16" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />}
              {evs.map((j, n) => <Drawn lift key={'e' + j} x={ex + n * 14} y={ey} textAnchor="middle" dominantBaseline="central" fontSize="36">{events[j][0]}</Drawn>)}
              {mode === 'count' && k === target && <Drawn lift x={mx} y={my} textAnchor="middle" dominantBaseline="central" fontSize="32">{markE}</Drawn>}
              {mode === 'count' && steps.includes(k) && <g><circle cx={fx} cy={fy} r="15" fill="#f1f5f9" />
                {[[-5, 2.5], [5, -2.5]].map(([a, b]) => <g key={a} fill="#1c2b4d"><ellipse cx={fx + a} cy={fy + b - 2.5} rx="3.4" ry="4.6" /><ellipse cx={fx + a} cy={fy + b + 5} rx="2.5" ry="2.8" /></g>)}</g>}
            </g>;
          })}
        <circle cx={CX} cy={CY} r={RI - 6} fill="#0f172a" stroke="#475569" strokeWidth="2" />
        {(() => { // the way round: a bright arrow from the top round to the right
          const R = RO + 16, s0 = -112 * Math.PI / 180, s1 = -46 * Math.PI / 180;
          const [x0, y0] = pt(s0, R), [x1, y1] = pt(s1, R);
          const tx = -Math.sin(s1), ty = Math.cos(s1), nx = Math.cos(s1), ny = Math.sin(s1);
          return <g><path d={`M${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`} fill="none" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <path d={`M${x1 + tx * 20} ${y1 + ty * 20} L${x1 + nx * 12} ${y1 + ny * 12} L${x1 - nx * 12} ${y1 - ny * 12} Z`} fill="#e2e8f0" /></g>; })()}
        {mode === 'events' && shade && SEASONS.map(sn => { const [sx, sy] = pt(ang(SEASON[sn].q * 3), RI - 40); return <g key={'s' + sn}>{seasonPic(SEASON[sn].e, sx, sy, 34)}</g>; })}
        {mode === 'count' && (() => { const [px, py] = pt(ang(now), RI + 6); return <g>
          <path d={`M${CX} ${CY} L${px} ${py}`} stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
          <circle cx={CX} cy={CY} r="8" fill="#22d3ee" />
          <text x={CX} y={CY + 30} textAnchor="middle" fontSize="16" fill="#e2e8f0">now</text></g>; })()}
        {mode !== 'count' && <g id="tray" onClick={tapTray}>
          <rect x={TX} y="36" width={TW} height={H - 56} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>}
        {tray.map((i, j) => { const p = cardPos(j); return card(i, p.x, p.y, p.w, cardH); })}
      </svg>
    </Panel>
  );
}
