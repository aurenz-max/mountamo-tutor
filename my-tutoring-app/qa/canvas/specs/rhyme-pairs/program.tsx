function Display({ params, lumina }) {
  // Rhyme pairs (preschool, age 4). In a garden, picture cards stand on a wooden board at the left, each with an empty
  // dashed place beside it. More picture cards lie on a picnic blanket at the right. The child taps any picture to hear
  // its name (the live tutor says it) and drags a blanket card onto a board row to pair it with that picture; dragged
  // away it goes back to the blanket. A row holds one card: a new card sends the old one back.
  // params.keys: [{ name, emoji, rhyme }] the board pictures (1-3) and the name of the blanket card that rhymes with
  // each. params.loose: [{ name, emoji }] the blanket cards (2-5). Nothing tells right from wrong before Check.
  const W = 680, H = 440, GRASS = 150;
  const keys = (Array.isArray(params.keys) && params.keys.length ? params.keys : [{ name: 'cat', emoji: '🐱', rhyme: 'hat' }]).slice(0, 3);
  const loose = (Array.isArray(params.loose) && params.loose.length ? params.loose : [{ name: 'dog', emoji: '🐶' }, { name: 'hat', emoji: '🎩' }]).slice(0, 5);
  const KEYX = 86, SPOTX = 206;
  const rowY = k => (keys.length === 1 ? 260 : keys.length === 2 ? [196, 330][k] : [130, 250, 370][k]);

  const [placed, setPlaced] = useState(() => keys.map(() => null)); // per board row: the blanket card index on it, or null
  const [drag, setDrag] = useState(null); // { who, finger, x, y, x0, y0 }; who is 'k<n>' or a card index
  const [bounce, setBounce] = useState(null); // { who, n }
  const [plop, setPlop] = useState(null); // { k, n } the row a card just landed on
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(keys.every((key, k) => placed[k] !== null && loose[placed[k]].name === key.rhyme));
    lumina.scene({
      pairs: keys.map((key, k) => key.name + ' with ' + (placed[k] === null ? 'nothing' : loose[placed[k]].name)).join('; '),
      onTheBlanket: loose.filter((c, i) => !placed.includes(i)).map(c => c.name).join(', ') || 'nothing',
    });
  }, [placed]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (who, e) => {
    if (drag) return;
    e.preventDefault(); e.stopPropagation();
    svgRef.current.setPointerCapture(e.pointerId);
    const p = point(e);
    setDrag({ who, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y });
  };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), who = drag.who;
    setDrag(null);
    const isKey = typeof who === 'string';
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) {
      // A tap: the picture hops and the tutor says its name. Nothing else.
      lumina.say(isKey ? keys[Number(who.slice(1))].name : loose[who].name);
      setBounce(b => ({ who, n: (b ? b.n : 0) + 1 }));
      return;
    }
    if (isKey) return; // the board pictures stay on the board
    // Let go over a board row (the picture or its place): the card pairs with that row. Anywhere else: back to the blanket.
    let row = -1, best = 999;
    if (p.x > 0 && p.x < 300) keys.forEach((_, k) => { const d = Math.abs(p.y - rowY(k)); if (d < best && d < 72) { best = d; row = k; } });
    if (row >= 0) setPlop(o => ({ k: row, n: (o ? o.n : 0) + 1 }));
    setPlaced(pl => pl.map((c, k) => (k === row ? who : c === who ? null : c)));
  };

  const home = i => {
    const n = loose.length;
    if (n <= 3) return { x: 490 + (i - (n - 1) / 2) * 112, y: 262 };
    if (n === 4) return { x: [434, 546][i % 2], y: [200, 320][Math.floor(i / 2)] };
    return i < 3 ? { x: 378 + i * 112, y: 196 } : { x: 434 + (i - 3) * 112, y: 322 };
  };
  const hop = who => bounce && bounce.who === who && !(drag && drag.who === who);
  const card = (emoji, hopping, n) => <g key={hopping ? 'h' + n : 'still'} className={hopping ? 'rpHop' : ''}>
    <rect x="-44" y="-44" width="88" height="88" rx="16" fill="#fffaf0" stroke="#64748b" strokeWidth="2.5" />
    <rect x="-44" y="-44" width="88" height="88" rx="16" fill="url(#rpShade)" />
    <Drawn y="3" textAnchor="middle" dominantBaseline="central" fontSize="54" style={{ pointerEvents: 'none' }}>{emoji}</Drawn>
  </g>;
  const looseEl = i => {
    const held = drag && drag.who === i, k = placed.indexOf(i);
    const p = held ? drag : k >= 0 ? { x: SPOTX, y: rowY(k) } : home(i);
    return <g key={i} id={'pic-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.06 : 1})`, transition: held ? 'none' : 'transform .35s cubic-bezier(.4,1.5,.6,1)' }}>
      <circle r="50" fill="transparent" />
      {!held && <ellipse cy="48" rx="38" ry="7" fill="#000" opacity="0.28" />}
      {card(loose[i].emoji, hop(i), bounce ? bounce.n : 0)}
    </g>;
  };
  const order = loose.map((_, i) => i).sort((a, b) => (drag && drag.who === a ? 1 : 0) - (drag && drag.who === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="rpShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <pattern id="rpCheck" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#5a1f2c" /><rect width="20" height="20" fill="#a82a34" opacity="0.75" /><rect x="20" y="20" width="20" height="20" fill="#a82a34" opacity="0.75" /><rect width="40" height="20" fill="#ef4444" opacity="0.18" /></pattern>
          <style>{`.rpHop{animation:rpHop .55s ease-out}@keyframes rpHop{0%{transform:translateY(0)}35%{transform:translateY(-26px)}65%{transform:translateY(0)}82%{transform:translateY(-8px)}100%{transform:translateY(0)}}.rpPlop{animation:rpPlop .4s ease-out;transform-box:fill-box;transform-origin:50% 50%}@keyframes rpPlop{40%{transform:scale(1.06)}100%{transform:scale(1)}}`}</style>
        </defs>
        {/* the garden, a wooden board at the left and a picnic blanket at the right */}
        <Art.Scene w={W} h={H} place="garden" ground={GRASS} sun={{ x: 606, y: 62 }} clouds={2} life={false} decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x="18" y={rowY(0) - 70} width="276" height={rowY(keys.length - 1) - rowY(0) + 140} rx="14" fill="#000" opacity="0.22" transform="translate(5 6)" />
          <rect x="18" y={rowY(0) - 70} width="276" height={rowY(keys.length - 1) - rowY(0) + 140} rx="14" fill="#5d3b20" stroke="#b98550" strokeWidth="2.5" />
          {/* its planks: grain, and a lit upper edge */}
          {Array.from({ length: Math.round((rowY(keys.length - 1) - rowY(0) + 140) / 46) }, (_, r) => { const y = rowY(0) - 70 + r * 46; return <g key={r} fill="none">{r > 0 && <path d={`M 20 ${y} H 292`} stroke="#2a180a" strokeWidth="3" />}{r > 0 && <path d={`M 20 ${y + 2.5} H 292`} stroke="#a87545" strokeWidth="1.2" opacity="0.6" />}<path d={`M 26 ${y + 15} q 80 ${r % 2 ? 7 : -5} 150 1 t 112 2 M 26 ${y + 31} q 60 ${r % 2 ? -5 : 6} 130 0 t 130 1`} stroke="#2a180a" strokeWidth="1.6" opacity="0.55" /></g>; })}
          <rect x="18" y={rowY(0) - 70} width="276" height={rowY(keys.length - 1) - rowY(0) + 140} rx="14" fill={Art.fill.shade} opacity="0.6" />
          {[34, 278].map(x => [rowY(0) - 56, rowY(keys.length - 1) + 56].map(y => <circle key={x + '-' + y} cx={x} cy={y} r="5" fill="#94a3b8" stroke="#e2e8f0" />))}
          <path d={`M 316 ${H - 30} L 340 ${GRASS + 18} H 656 L 670 ${H - 30} Z`} fill="#000" opacity="0.2" transform="translate(4 6)" />
          <path d={`M 316 ${H - 30} L 340 ${GRASS + 18} H 656 L 670 ${H - 30} Z`} fill="url(#rpCheck)" stroke="#e0565c" strokeWidth="2" />
          {/* the cloth lies in soft folds */}
          <path d={`M 316 ${H - 30} L 340 ${GRASS + 18} H 656 L 670 ${H - 30} Z`} fill={Art.fill.shade} opacity="0.55" />
          <g fill="none" strokeLinecap="round"><path d={`M 420 ${GRASS + 20} q -14 120 4 ${H - GRASS - 52} M 560 ${GRASS + 20} q 18 120 2 ${H - GRASS - 52}`} stroke="#000" strokeOpacity="0.28" strokeWidth="9" /><path d={`M 427 ${GRASS + 20} q -14 120 4 ${H - GRASS - 52} M 567 ${GRASS + 20} q 18 120 2 ${H - GRASS - 52}`} stroke="#fff" strokeOpacity="0.14" strokeWidth="5" /></g>
          <path d={`M 318 ${H - 30} H 668`} stroke="#ffb0a8" strokeWidth="5" strokeDasharray="2 7" opacity="0.7" />
        </g>
        {/* each board row: a picture to tap, and a dashed place beside it */}
        {keys.map((key, k) => {
          const who = 'k' + k;
          return <g key={who}>
            <g id={'spot-' + k} className={plop && plop.k === k ? 'rpPlop' : ''} key={'s' + (plop && plop.k === k ? plop.n : 0)} style={{ pointerEvents: 'none' }}>
              <rect x={SPOTX - 48} y={rowY(k) - 48} width="96" height="96" rx="16" fill="#000" fillOpacity="0.18" stroke="#fef3c7" strokeWidth="3" strokeDasharray="6 5" />
            </g>
            <path d={`M ${KEYX + 48} ${rowY(k)} H ${SPOTX - 52}`} stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" style={{ pointerEvents: 'none' }} />
            <g id={'key-' + k} onPointerDown={e => grab(who, e)} style={{ cursor: 'pointer', touchAction: 'none', transform: `translate(${KEYX}px, ${rowY(k)}px)` }}>
              <circle r="50" fill="transparent" />
              {card(key.emoji, hop(who), bounce ? bounce.n : 0)}
            </g>
          </g>;
        })}
        {order.map(looseEl)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
