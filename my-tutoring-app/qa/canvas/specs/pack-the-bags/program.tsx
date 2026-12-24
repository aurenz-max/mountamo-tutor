function Display({ params, lumina }) {
  // Two or three open bags, each marked by a picture of where it goes or what it holds, and a pile of things beside
  // them. The child taps a thing, then a bag, to pack it (tap a packed thing, then the pile, to take it out).
  // params.bags: [{ id, mark, name }] mark is an emoji (or null: a bag with no picture, known only by what is in it).
  // params.things: [{ k, e, name }]. params.start: { thing: bag } things already packed.
  // params.belongs: { thing: bag } where each thing goes under this problem's rule (read by the goal only).
  // Nothing shows whether a thing is in the right bag: the lesson's Check does that.
  const bags = (Array.isArray(params.bags) && params.bags.length ? params.bags : [{ id: 'eat', mark: '🍽️', name: 'things we eat' }, { id: 'play', mark: '⚽', name: 'things we play with' }]).slice(0, 3);
  const things = (Array.isArray(params.things) && params.things.length ? params.things : [{ k: 'apple', e: '🍎', name: 'apple' }, { k: 'kite', e: '🪁', name: 'kite' }]).slice(0, 9);
  const belongs = params.belongs && typeof params.belongs === 'object' ? params.belongs : {};
  const start = params.start && typeof params.start === 'object' ? params.start : {};

  const [where, setWhere] = useState(() => { const w = {}; for (const t of things) w[t.k] = start[t.k] || null; return w; });
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = k => { picked.current = k; setPick(k); };

  const goalMet = things.every(t => where[t.k] === (belongs[t.k] || null));
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      bags: bags.map(b => `${b.mark ? `bag marked ${b.name}` : 'a bag with no picture'}: ${things.filter(t => where[t.k] === b.id).map(t => t.name).join(', ') || 'empty'}`).join('; '),
      inThePile: things.filter(t => !where[t.k]).map(t => t.name).join(', ') || 'nothing',
    });
  }, [where, goalMet]);

  // Holding one thing and tapping another that is already packed: the tap means that bag (a full bag is mostly things).
  const tapThing = k => { const h = picked.current; if (h && h !== k && where[k]) { tapBag(where[k]); return; } choose(h === k ? null : k); };
  const tapBag = id => { const k = picked.current; if (!k) return; setWhere(W => ({ ...W, [k]: id })); choose(null); };
  const tapPile = () => { const k = picked.current; if (!k) return; setWhere(W => ({ ...W, [k]: null })); choose(null); };

  const W = 680;
  const n = bags.length, BW = n === 3 ? 196 : 250, BG = 20, BH = 230;
  const bx = i => (W - (n * BW + (n - 1) * BG)) / 2 + i * (BW + BG);
  const BY = 20, PILE_Y = BY + BH + 30, PILE_H = 170;
  const H = PILE_Y + PILE_H + 14;
  const pile = things.filter(t => !where[t.k]);
  const PC = 5;
  const pileX = j => { const row = Math.floor(j / PC), inRow = Math.min(PC, pile.length - row * PC); return W / 2 + ((j % PC) - (inRow - 1) / 2) * 118; };
  const pileY = j => PILE_Y + 46 + Math.floor(j / PC) * 80;
  // Up to 6 things: two rows of 56. 7 to 9: three rows of 42, so the third row stays inside the bag.
  const tight = c => c > 6;
  const slotX = (i, j, c) => { const m = tight(c) ? 40 : 34; return bx(i) + m + (j % 3) * ((BW - 2 * m) / 2); };
  const slotY = (i, j, c) => tight(c) ? BY + 120 + Math.floor(j / 3) * 44 : BY + 118 + Math.floor(j / 3) * 62;

  const item = (t, x, y, s) => {
    const on = pick === t.k;
    return <g key={t.k} onClick={e => { e.stopPropagation(); tapThing(t.k); }}>
      <rect style={{ cursor: 'pointer' }} id={'thing-' + t.k} x={x - s / 2} y={y - s / 2} width={s} height={s} rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
      <Drawn x={x} y={y} textAnchor="middle" dominantBaseline="central" lift fontSize={s * 0.74} style={{ pointerEvents: 'none' }}>{t.e}</Drawn>
    </g>;
  };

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

  return (
    <Panel title="Pack the Bags" caption="Tap a thing, then a bag to pack it. Tap a packed thing, then the pile, to take it out.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {bags.map((b, i) => {
          const x = bx(i);
          return <g key={b.id} onClick={() => tapBag(b.id)}>
            <path d={`M${x + BW * 0.3} ${BY + 76} q${BW * 0.2} -46 ${BW * 0.4} 0`} stroke="#8b5527" strokeWidth="9" fill="none" /><path d={`M${x + BW * 0.3} ${BY + 76} q${BW * 0.2} -46 ${BW * 0.4} 0`} stroke="#ffcb8a" strokeWidth="4" strokeDasharray="7 6" fill="none" />
            <path style={{ cursor: 'pointer' }} id={'bag-' + b.id} d={`M${x} ${BY + 76} h${BW} l-14 ${BH - 76} h${-(BW - 28)} z`} fill="#3f2a14" stroke="#d97706" strokeWidth="2.5" />
            <g style={{ pointerEvents: 'none' }}>{basketArt(b.id, x, BY + 76, BW, BH - 76, 14)}</g>
            <circle cx={x + BW / 2} cy={BY + 30} r="30" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            {b.mark ? <Drawn lift x={x + BW / 2} y={BY + 30} textAnchor="middle" dominantBaseline="central" fontSize="42">{b.mark}</Drawn> : <text x={x + BW / 2} y={BY + 30} textAnchor="middle" dominantBaseline="central" fontSize="30" fill="#94a3b8">?</text>}
          </g>;
        })}
        {bags.map((b, i) => { const inBag = things.filter(t => where[t.k] === b.id), c = inBag.length; return inBag.map((t, j) => item(t, slotX(i, j, c), slotY(i, j, c), tight(c) ? 42 : 56)); })}
        <g id="pile" onClick={tapPile} style={{ cursor: pick ? 'pointer' : 'default' }}>
          <rect x="20" y={PILE_Y} width={W - 40} height={PILE_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {pile.map((t, j) => item(t, pileX(j), pileY(j), 68))}
      </svg>
    </Panel>
  );
}
