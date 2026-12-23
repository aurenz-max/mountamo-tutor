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
          <linearGradient id="rpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#dbeafe" /></linearGradient>
          <linearGradient id="rpGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#65a30d" /><stop offset="1" stopColor="#3f6212" /></linearGradient>
          <linearGradient id="rpWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8894b" /><stop offset="1" stopColor="#8a5426" /></linearGradient>
          <pattern id="rpCheck" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#fef2f2" /><rect width="20" height="20" fill="#ef4444" opacity="0.75" /><rect x="20" y="20" width="20" height="20" fill="#ef4444" opacity="0.75" /><rect width="40" height="20" fill="#ef4444" opacity="0.18" /></pattern>
          <style>{`.rpHop{animation:rpHop .55s ease-out}@keyframes rpHop{0%{transform:translateY(0)}35%{transform:translateY(-26px)}65%{transform:translateY(0)}82%{transform:translateY(-8px)}100%{transform:translateY(0)}}.rpPlop{animation:rpPlop .4s ease-out;transform-box:fill-box;transform-origin:50% 50%}@keyframes rpPlop{40%{transform:scale(1.06)}100%{transform:scale(1)}}`}</style>
        </defs>
        {/* the garden: sky, hills, a fence, grass, a wooden board at the left and a picnic blanket at the right */}
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#rpSky)" />
          <circle cx="610" cy="46" r="22" fill="#fde047" /><circle cx="610" cy="46" r="32" fill="#fde047" opacity="0.25" />
          {[[150, 40], [420, 58]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.9"><ellipse cx={x} cy={y} rx="36" ry="13" /><ellipse cx={x + 22} cy={y - 8} rx="22" ry="13" /><ellipse cx={x - 18} cy={y - 5} rx="17" ry="10" /></g>)}
          <path d={`M 0 ${GRASS} Q 140 ${GRASS - 50} 300 ${GRASS - 12} T ${W} ${GRASS - 22} V ${GRASS + 20} H 0 Z`} fill="#84cc16" opacity="0.7" />
          {Array.from({ length: 18 }, (_, i) => <g key={i}><rect x={i * 40 + 8} y={GRASS - 44} width="18" height="56" rx="3" fill="#fef3c7" stroke="#a16207" strokeOpacity="0.4" /><path d={`M ${i * 40 + 8} ${GRASS - 40} l 9 -10 l 9 10`} fill="#fef3c7" /></g>)}
          <rect y={GRASS - 30} width={W} height="8" fill="#fde68a" /><rect y={GRASS - 8} width={W} height="8" fill="#fde68a" />
          <path d={`M 0 ${GRASS} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#rpGrass)" />
          {Array.from({ length: 30 }, (_, i) => <path key={i} d={`M ${(i * 53) % W} ${GRASS + 20 + ((i * 37) % 260)} l 3 -9 l 3 9`} fill="none" stroke="#a3e635" strokeWidth="2" opacity="0.6" />)}
          <rect x="18" y={rowY(0) - 70} width="276" height={rowY(keys.length - 1) - rowY(0) + 140} rx="14" fill="#000" opacity="0.22" transform="translate(5 6)" />
          <rect x="18" y={rowY(0) - 70} width="276" height={rowY(keys.length - 1) - rowY(0) + 140} rx="14" fill="url(#rpWood)" stroke="#5b3410" strokeWidth="2.5" />
          {keys.map((_, k) => k > 0 && <path key={k} d={`M 30 ${(rowY(k - 1) + rowY(k)) / 2} H 282`} stroke="#5b3410" strokeWidth="2" opacity="0.5" />)}
          {[34, 278].map(x => [rowY(0) - 56, rowY(keys.length - 1) + 56].map(y => <circle key={x + '-' + y} cx={x} cy={y} r="4" fill="#fcd34d" stroke="#78350f" />))}
          <path d={`M 316 ${H - 30} L 340 ${GRASS + 18} H 656 L 670 ${H - 30} Z`} fill="#000" opacity="0.2" transform="translate(4 6)" />
          <path d={`M 316 ${H - 30} L 340 ${GRASS + 18} H 656 L 670 ${H - 30} Z`} fill="url(#rpCheck)" stroke="#b91c1c" strokeWidth="2" />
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
      </svg>
    </Panel>
  );
}
