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
  // A numeral stays a numeral; a word whose emoji shows something else takes its drawing by name.
  const THING = { pan: 'pan', bug: 'bug', cup: 'cup', mug: 'mug', zip: 'zip', mop: 'mop' };
  const picture = (p, x, y, s) => p.e === '🔟' || /^\d/.test(p.e || '') ? <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.6} fontWeight="700" fill="#1e293b" style={{ pointerEvents: 'none' }}>{p.e === '🔟' ? '10' : p.e[0]}</text>
    : <Drawn thing={THING[p.name]} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.7} style={{ pointerEvents: 'none' }}>{p.e}</Drawn>;
  const parcel = (p, x, y, s) => {
    const on = pick === p.k;
    const wide = words && !nameBig ? s * 1.25 : s;
    const posted = where[p.k] !== null, held = drag && drag.k === p.k;
    if (held) { x = drag.x; y = drag.y; }
    const hands = !pk ? { onClick: e => { e.stopPropagation(); tapParcel(p.k); } } : posted ? { style: { pointerEvents: 'none' } } : { onPointerDown: e => grab(p.k, e), style: { touchAction: 'none' } };
    return <g key={p.k} {...hands}>
      <rect style={{ cursor: pk ? (posted ? 'default' : 'grab') : 'pointer' }} id={'parcel-' + p.k} x={x - wide / 2} y={y - s / 2} width={wide} height={s} rx="8" fill={on ? '#cffafe' : '#fff7e0'} stroke={on ? '#22d3ee' : '#c08a4a'} strokeWidth={on ? 5 : 3.5} /><rect x={x - wide / 2} y={y - s / 2} width={wide} height={s} rx="8" fill={Art.fill.shade} opacity="0.6" style={{ pointerEvents: 'none' }} />
      {words
        ? <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={nameBig ? s * 0.62 : Math.max(13, s * 0.36)} fontWeight="700" fill="#1e293b" style={{ pointerEvents: 'none', fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' }}>{p.name}</text>
        : picture(p, x, y, s)}
    </g>;
  };

  // One print size for every printed parcel in a problem, so a short word never stands out by size.
  const nameBig = parcels.every((q) => !q.name || q.name.length <= 2);
  return (
    <Panel {...(pk ? {} : { title: "All-Letter Post", caption: words ? 'Tap a word, then a mailbox. Tap a posted word, then the sack, to take it back.' : 'Tap a parcel to hear it, then tap a mailbox. Tap a posted parcel, then the sack, to take it back.' })}>
      <svg ref={svgRef} onPointerMove={dragMove} onPointerUp={drop} onPointerCancel={() => setDrag(null)} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="garden" ground={BY + BH - 22} sun={false} decor={false} life={false} />
        {boxes.map((b, i) => {
          const x = bx(i);
          return <g key={b} onClick={() => post(b)}>
            <g style={{ pointerEvents: 'none' }}><Art.Shadow x={x + BW / 2} y={BY + BH + 2} w={BW * 0.8} /><rect x={x + BW / 2 - 8} y={BY + BH - 32} width="16" height="34" fill="#8a5a2b" /><rect x={x + BW / 2 - 8} y={BY + BH - 32} width="16" height="34" fill={Art.fill.cylinder} /></g>
            <rect style={{ cursor: 'pointer' }} id={'box-' + b} x={x} y={BY} width={BW} height={BH - 30} rx="14" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2.5" />
            {/* painted metal: rounded sides, a hood over the slot, a door line and its hinges */}
            <g style={{ pointerEvents: 'none' }}><rect x={x} y={BY} width={BW} height={BH - 30} rx="14" fill={Art.fill.cylinder} opacity="0.55" /><path d={`M ${x + 7} ${BY + 112} H ${x + BW - 7} V ${BY + BH - 40} H ${x + 7} Z`} fill="#0b2a6b" fillOpacity="0.45" stroke="#93c5fd" strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" /></g>
            <rect x={x + 8} y={BY + 10} width={BW - 16} height="64" rx="10" fill="#f8fafc" />
            <text x={x + BW / 2} y={BY + 44} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(50, (BW - 16) * (b.length > 1 ? 0.5 : 0.8))} fontWeight="700" fill="#0f172a" style={{ fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' }}>{b}</text>
            <rect x={x + 14} y={BY + 86} width={BW - 28} height="7" rx="3.5" fill="#0f172a" /><path d={`M ${x + 12} ${BY + 84} h ${BW - 24}`} stroke="#bfdbfe" strokeWidth="3.5" strokeLinecap="round" style={{ pointerEvents: 'none' }} />
          </g>;
        })}
        {basket && <g onClick={() => post('none')}>
          <path style={{ cursor: 'pointer' }} id="basket" d={`M${bx(n - 1)} ${BY + 90} h${BW} l-10 ${BH - 120} h${-(BW - 20)} z`} fill="#7c4a1e" stroke="#e0a860" strokeWidth="2.5" />
          <g fill="none" style={{ pointerEvents: 'none' }}>{[0, 1, 2, 3, 4, 5].map(k => { const yy = BY + 106 + k * 19, d = 3 + k * 1.7; return <path key={k} d={`M ${bx(n - 1) + d} ${yy} H ${bx(n - 1) + BW - d}`} stroke={k % 2 ? '#a9713a' : '#c98d4e'} strokeWidth="16" strokeDasharray="10 2.5" strokeDashoffset={k % 2 ? 6 : 0} />; })}<path d={`M ${bx(n - 1) - 3} ${BY + 91} H ${bx(n - 1) + BW + 3}`} stroke="#d9a05c" strokeWidth="10" strokeLinecap="round" /><path d={`M ${bx(n - 1)} ${BY + 88} H ${bx(n - 1) + BW}`} stroke="#f3cf9b" strokeWidth="2.5" strokeLinecap="round" /></g>
          <g fill="none" stroke="#e2e8f0" strokeWidth="5" style={{ pointerEvents: 'none' }}><circle cx={bx(n - 1) + BW / 2} cy={BY + 46} r="19" /><path d={`M ${bx(n - 1) + BW / 2 - 13} ${BY + 33} l 26 26`} /></g>
        </g>}
        {spots.map((b, i) => { const inside = parcels.filter(p => where[p.k] === b), f = fit(inside.length); return inside.map((p, j) => parcel(p, inX(i, j, f), inY(i, j, f), f.s)); })}
        <g id="sack" onClick={() => post(null)} style={{ cursor: pick ? 'pointer' : 'default' }}>
          <rect x="16" y={SACK_Y} width={W - 32} height={SACK_H} rx="14" fill="#4d3d29" stroke="#b99a6b" strokeWidth="3" /><rect x="16" y={SACK_Y} width={W - 32} height={SACK_H} rx="14" fill={Art.fill.shade} opacity="0.7" style={{ pointerEvents: 'none' }} /><rect x="24" y={SACK_Y + 8} width={W - 48} height={SACK_H - 16} rx="9" fill="none" stroke="#d6bb8d" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="9 6" style={{ pointerEvents: 'none' }} />
        </g>
        {sack.map((p, j) => (drag && drag.k === p.k ? null : parcel(p, sackX(j), sackY(j), PS)))}
        {drag && (() => { const j = sack.findIndex(p => p.k === drag.k); return j >= 0 ? parcel(sack[j], 0, 0, PS) : null; })()}
      </svg>
    </Panel>
  );
}
