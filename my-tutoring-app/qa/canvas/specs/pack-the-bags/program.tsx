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
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s * 0.6} style={{ pointerEvents: 'none' }}>{t.e}</text>
    </g>;
  };

  return (
    <Panel title="Pack the Bags" caption="Tap a thing, then a bag to pack it. Tap a packed thing, then the pile, to take it out.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {bags.map((b, i) => {
          const x = bx(i);
          return <g key={b.id} onClick={() => tapBag(b.id)}>
            <path d={`M${x + BW * 0.3} ${BY + 76} q${BW * 0.2} -46 ${BW * 0.4} 0`} stroke="#a16207" strokeWidth="7" fill="none" />
            <path style={{ cursor: 'pointer' }} id={'bag-' + b.id} d={`M${x} ${BY + 76} h${BW} l-14 ${BH - 76} h${-(BW - 28)} z`} fill="#3f2a14" stroke="#d97706" strokeWidth="2.5" />
            <path d={`M${x} ${BY + 76} h${BW}`} stroke="#fbbf24" strokeWidth="3" opacity="0.5" />
            <circle cx={x + BW / 2} cy={BY + 30} r="30" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <text x={x + BW / 2} y={BY + 30} textAnchor="middle" dominantBaseline="central" fontSize={b.mark ? 34 : 30} fill="#94a3b8">{b.mark || '?'}</text>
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
