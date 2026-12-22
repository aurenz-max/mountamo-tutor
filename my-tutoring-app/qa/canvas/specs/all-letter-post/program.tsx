function Display({ params, lumina }) {
  // All-Letter Post: every letter of the alphabet, one letter group per problem, so each letter sound gets a mailbox.
  // A row of mailboxes, each with a letter on its door. Parcels in a sack each carry one picture (or, with
  // params.words, one printed word). The child posts each parcel in the box where it belongs (tap a parcel, then a box;
  // tap a posted parcel, then the sack, to take it back). Built from Letter Post, widened to a whole letter group.
  // params.boxes: the letters on the boxes, 2 to 7 ('s', 'qu'). params.parcels: [{ k, e, name }], up to 14.
  // params.goes: { parcel: letter | [letters] } where each parcel belongs (read by the goal only; a list when more than
  // one box is right, as for a /k/ picture and the c and k boxes).
  // params.basket: true adds a "not here" basket. params.words: true prints the word on each parcel, no picture.
  // Nothing shows whether a parcel is in the right box: the lesson's Check does that.
  const boxes = (Array.isArray(params.boxes) && params.boxes.length ? params.boxes : ['s', 'a', 't']).map(String).slice(0, 7);
  const parcels = (Array.isArray(params.parcels) && params.parcels.length ? params.parcels : [{ k: 'sun', e: '☀️', name: 'sun' }, { k: 'tent', e: '⛺', name: 'tent' }]).slice(0, 14);
  const goes = params.goes && typeof params.goes === 'object' ? params.goes : {};
  const basket = params.basket === true;
  const words = params.words === true;
  // params.pk: true is the preschool form: drag a parcel onto a box (a tap says its name), bigger parcels, no title or
  // caption, and a posted parcel stays put (the lesson's Start over undoes).
  const pk = params.pk === true;
  const svgRef = useRef(null);
  const [drag, setDrag] = useState(null);

  const [where, setWhere] = useState(() => Object.fromEntries(parcels.map(p => [p.k, null])));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = k => { picked.current = k; setPick(k); };
  const fits = (p, b) => { const g = goes[p.k] ?? 'none'; return Array.isArray(g) ? g.includes(b) : g === b; };

  const goalMet = parcels.every(p => where[p.k] !== null && fits(p, where[p.k]));
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      boxes: boxes.map(b => `box ${b}: ${parcels.filter(p => where[p.k] === b).map(p => p.name).join(', ') || 'empty'}`).join('; '),
      ...(basket ? { notHereBasket: parcels.filter(p => where[p.k] === 'none').map(p => p.name).join(', ') || 'empty' } : {}),
      inTheSack: parcels.filter(p => where[p.k] === null).map(p => p.name).join(', ') || 'nothing',
      parcelsShow: words ? 'printed words' : 'pictures',
    });
  }, [where, goalMet]);

  const tapParcel = k => { choose(picked.current === k ? null : k); const p = parcels.find(q => q.k === k); if (p && !words && picked.current === k) lumina.say(p.name); };
  const post = to => { const k = picked.current; if (!k) return; setWhere(W => ({ ...W, [k]: to })); choose(null); };

  const W = 700;
  const spots = [...boxes, ...(basket ? ['none'] : [])];
  const n = spots.length, GAP = 10;
  const BW = Math.min(118, Math.floor((W - 20 - (n - 1) * GAP) / n));
  const bx = i => (W - (n * BW + (n - 1) * GAP)) / 2 + i * (BW + GAP);
  const BY = 16, BH = 250;
  const PS0 = words ? 74 : pk ? 72 : 64, PITCH = words ? PS0 * 1.25 + 12 : PS0 + 18;
  const PC = Math.max(1, Math.floor((W - 48) / PITCH));
  const sack = parcels.filter(p => where[p.k] === null);
  const rows = Math.max(1, Math.ceil(parcels.length / PC));
  const PS = PS0;
  const SACK_Y = BY + BH + 20, SACK_H = 30 + rows * (PS + 14);
  const H = SACK_Y + SACK_H + 12;
  const sackX = j => { const row = Math.floor(j / PC), inRow = Math.min(PC, sack.length - row * PC); return W / 2 + ((j % PC) - (inRow - 1) / 2) * PITCH; };
  const sackY = j => SACK_Y + 15 + PS / 2 + Math.floor(j / PC) * (PS + 14);
  // Inside a box: 2 across up to 4 parcels, then 3 across and smaller, so all stay inside.
  const fit = cnt => { const cols = cnt <= 4 ? 2 : 3; const s = Math.min(cols === 2 ? 46 : 32, (BW - 10) / cols - 4); return { cols, s, step: s + 4, row: s + 6, top: BY + 120 }; };
  const inX = (i, j, f) => bx(i) + BW / 2 + ((j % f.cols) - (f.cols - 1) / 2) * f.step;
  const inY = (i, j, f) => f.top + f.s / 2 + Math.floor(j / f.cols) * f.row;

  const grab = (k, e) => { if (drag) return; e.preventDefault(); e.stopPropagation(); svgRef.current.setPointerCapture(e.pointerId); const q = svgPoint(svgRef.current, e); setDrag({ k, id: e.pointerId, x: q.x, y: q.y, x0: q.x, y0: q.y }); };
  const dragMove = e => { if (!drag || e.pointerId !== drag.id) return; const q = svgPoint(svgRef.current, e); setDrag(d => (d ? { ...d, x: q.x, y: q.y } : null)); };
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const q = svgPoint(svgRef.current, e), k = drag.k; setDrag(null);
    if (Math.abs(q.x - drag.x0) + Math.abs(q.y - drag.y0) < 12) { const p = parcels.find(r => r.k === k); if (p) lumina.say(p.name); choose(k); return; }
    const i = spots.findIndex((_, j) => q.x >= bx(j) - GAP / 2 && q.x <= bx(j) + BW + GAP / 2 && q.y >= BY - 10 && q.y <= BY + BH);
    if (i >= 0) setWhere(Wh => ({ ...Wh, [k]: spots[i] }));
  };
  const parcel = (p, x, y, s) => {
    const on = pick === p.k;
    const wide = words && !nameBig ? s * 1.25 : s;
    const posted = where[p.k] !== null, held = drag && drag.k === p.k;
    if (held) { x = drag.x; y = drag.y; }
    const hands = !pk ? { onClick: e => { e.stopPropagation(); tapParcel(p.k); } } : posted ? { style: { pointerEvents: 'none' } } : { onPointerDown: e => grab(p.k, e), style: { touchAction: 'none' } };
    return <g key={p.k} {...hands}>
      <rect style={{ cursor: pk ? (posted ? 'default' : 'grab') : 'pointer' }} id={'parcel-' + p.k} x={x - wide / 2} y={y - s / 2} width={wide} height={s} rx="8" fill={on ? '#5b4a2e' : '#7c5a2c'} stroke={on ? '#22d3ee' : '#d6b37a'} strokeWidth={on ? 3 : 2} />
      {words
        ? <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={nameBig ? s * 0.62 : Math.max(13, s * 0.36)} fontWeight="700" fill="#fef3c7" style={{ pointerEvents: 'none', fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' }}>{p.name}</text>
        : <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.62} style={{ pointerEvents: 'none' }}>{p.e}</text>}
    </g>;
  };

  // One print size for every printed parcel in a problem, so a short word never stands out by size.
  const nameBig = parcels.every((q) => !q.name || q.name.length <= 2);
  return (
    <Panel {...(pk ? {} : { title: "All-Letter Post", caption: words ? 'Tap a word, then a mailbox. Tap a posted word, then the sack, to take it back.' : 'Tap a parcel to hear it, then tap a mailbox. Tap a posted parcel, then the sack, to take it back.' })}>
      <svg ref={svgRef} onPointerMove={dragMove} onPointerUp={drop} onPointerCancel={() => setDrag(null)} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {boxes.map((b, i) => {
          const x = bx(i);
          return <g key={b} onClick={() => post(b)}>
            <rect x={x + BW / 2 - 6} y={BY + BH - 30} width="12" height="30" fill="#475569" />
            <rect style={{ cursor: 'pointer' }} id={'box-' + b} x={x} y={BY} width={BW} height={BH - 30} rx="14" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2.5" />
            <rect x={x + 8} y={BY + 10} width={BW - 16} height="64" rx="10" fill="#f8fafc" />
            <text x={x + BW / 2} y={BY + 44} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(50, (BW - 16) * (b.length > 1 ? 0.5 : 0.8))} fontWeight="700" fill="#0f172a" style={{ fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' }}>{b}</text>
            <rect x={x + 14} y={BY + 86} width={BW - 28} height="7" rx="3.5" fill="#0f172a" />
          </g>;
        })}
        {basket && <g onClick={() => post('none')}>
          <path style={{ cursor: 'pointer' }} id="basket" d={`M${bx(n - 1)} ${BY + 90} h${BW} l-10 ${BH - 120} h${-(BW - 20)} z`} fill="#3f2a14" stroke="#d97706" strokeWidth="2.5" />
          <text x={bx(n - 1) + BW / 2} y={BY + 58} textAnchor="middle" fontSize="36">🚫</text>
        </g>}
        {spots.map((b, i) => { const inside = parcels.filter(p => where[p.k] === b), f = fit(inside.length); return inside.map((p, j) => parcel(p, inX(i, j, f), inY(i, j, f), f.s)); })}
        <g id="sack" onClick={() => post(null)} style={{ cursor: pick ? 'pointer' : 'default' }}>
          <rect x="16" y={SACK_Y} width={W - 32} height={SACK_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {sack.map((p, j) => (drag && drag.k === p.k ? null : parcel(p, sackX(j), sackY(j), PS)))}
        {drag && (() => { const j = sack.findIndex(p => p.k === drag.k); return j >= 0 ? parcel(sack[j], 0, 0, PS) : null; })()}
      </svg>
    </Panel>
  );
}
