function Display({ params, lumina }) {
  // Day or night (ready for kindergarten): what happens in the day and what at night. Two big windows: light outside one,
  // dark outside the other. Two to four pictures lie on the rug. The child drags each into a window. A window takes any
  // picture, and a picture can be moved again.
  // params.cards: 2-4 of CARD's names, left to right. params.windows: ['day', 'night'] in either order.
  const W = 680, H = 460;
  const CARD = { sun: ['☀️', 'day', 'the sun'], moon: ['🌙', 'night', 'the moon'], owl: ['🦉', 'night', 'an owl awake'], bus: ['🚌', 'day', 'the school bus'], kite: ['🪁', 'day', 'flying a kite'], asleep: ['', 'night', 'a child fast asleep'], slide: ['', 'day', 'children on a slide'], bat: ['🦇', 'night', 'a bat out flying'], rooster: ['🐓', 'day', 'a rooster crowing'] };
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['moon', 'sun']).filter(c => CARD[c]).slice(0, 4);
  const windows = params.windows && params.windows[0] === 'night' ? ['night', 'day'] : ['day', 'night'];
  const WX = [176, 504];
  const home = i => ({ x: W / 2 + (i - (cards.length - 1) / 2) * 146, y: 384 });
  const [at, setAt] = useState(() => cards.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(cards.every((c, i) => at[i] >= 0 && windows[at[i]] === CARD[c][1]));
    lumina.scene({ windows: windows.map(w => (w === 'day' ? 'light outside' : 'dark outside')), onTheRug: cards.filter((c, i) => at[i] < 0).map(c => CARD[c][2]), inTheWindows: [0, 1].map(w => cards.filter((c, i) => at[i] === w).map(c => CARD[c][2])) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const w = p.y > 312 ? -1 : p.x < W / 2 ? 0 : 1;
    setAt(a => a.map((x, j) => (j === i ? w : x)));
  };
  const spot = i => { const same = at.map((x, j) => (x === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i), n = same.length; return n < 3 ? { x: WX[at[i]] + (k - (n - 1) / 2) * 122, y: 158 } : { x: WX[at[i]] + (k % 2 ? 60 : -60), y: k < 2 ? 106 : 224 }; };

  const picture = c => {
    if (c === 'asleep') return <g><rect x="-44" y="4" width="88" height="26" rx="5" fill="#f8fafc" stroke="#64748b" strokeWidth="2" /><rect x="-50" y="-26" width="9" height="66" rx="3" fill="#92400e" /><rect x="42" y="-4" width="9" height="44" rx="3" fill="#92400e" /><ellipse cx="-26" cy="0" rx="16" ry="9" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" /><circle cx="-24" cy="-6" r="14" fill="#d9a074" stroke="#ffad6e" strokeWidth="2" /><path d="M -38 -8 Q -36 -22 -22 -21 Q -10 -20 -11 -8 Q -20 -15 -38 -8 Z" fill="#3b2314" /><path d="M -32 -4 q 3 3 6 0 M -21 -4 q 3 3 6 0" fill="none" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" /><path d="M -8 -6 Q 14 -18 42 0 V 30 H -8 Z" fill="#818cf8" stroke="#6e7bff" strokeWidth="2" /><path d="M 2 -36 h 11 l -11 12 h 11 M 22 -48 h 13 l -13 14 h 13" fill="none" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></g>;
    if (c === 'slide') return <g><path d="M -22 40 V -24 M -38 40 V -24 M -38 -8 H -22 M -38 8 H -22 M -38 24 H -22" stroke="#64748b" strokeWidth="4" strokeLinecap="round" /><path d="M -24 -26 Q 0 18 44 36" fill="none" stroke="#ef4444" strokeWidth="10" strokeLinecap="round" /><circle cx="4" cy="-22" r="11" fill="#d9a074" stroke="#ffad6e" strokeWidth="2" /><path d="M -7 -25 Q -4 -35 5 -34 Q 15 -32 15 -23 Q 4 -29 -7 -25 Z" fill="#3b2314" /><path d="M 2 -12 L 10 6 L 26 12" fill="none" stroke="#22c55e" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /><path d="M 6 -6 L 20 -16" stroke="#d9a074" strokeWidth="5" strokeLinecap="round" /></g>;
    return <text textAnchor="middle" dominantBaseline="central" fontSize="78">{CARD[c][0]}</text>;
  };
  const card = i => {
    const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? spot(i) : home(i);
    return <g key={i} id={'card-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <rect x="-52" y="-48" width="112" height="106" rx="12" fill="#000" opacity="0.22" /><rect x="-56" y="-54" width="112" height="108" rx="12" fill="#fff7ed" stroke="#cbd5e1" strokeWidth="3" /><g style={{ pointerEvents: 'none' }}>{picture(cards[i])}</g>
    </g>;
  };
  const list = cards.map((_, i) => i), isHeld = i => !!drag && drag.i === i;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="dnDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d6fd8" /><stop offset="1" stopColor="#8fd3ff" /></linearGradient>
          <linearGradient id="dnNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1030" /><stop offset="1" stopColor="#312e81" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="#69401f" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${i * 60 + 12} 0 V 310`} stroke="#fff" strokeOpacity="0.07" strokeWidth="16" />)}
          <rect y="300" width={W} height="12" fill="#394b6e" /><path d={`M 0 312 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#342415" /><ellipse cx="340" cy="392" rx="318" ry="56" fill="#1f695b" stroke="#99f6e4" strokeWidth="2.5" /><ellipse cx="340" cy="392" rx="298" ry="47" fill="none" stroke="#0d9488" strokeWidth="4" strokeDasharray="12 9" />
        </g>
        {windows.map((w, i) => <g key={w} id={'window-' + w} style={{ pointerEvents: 'none' }} transform={`translate(${WX[i]} 158)`}>
          <rect x="-146" y="-140" width="292" height="284" rx="10" fill="#fffaf0" stroke="#cbd5e1" strokeWidth="4" /><rect x="-130" y="-124" width="260" height="252" fill={w === 'day' ? 'url(#dnDay)' : 'url(#dnNight)'} />
          {w === 'day' ? <g fill="#fff" opacity="0.9"><ellipse cx="-68" cy="-90" rx="38" ry="11" /><circle cx="-74" cy="-98" r="14" /><ellipse cx="72" cy="-70" rx="32" ry="10" /><circle cx="78" cy="-78" r="12" /></g> : <g fill="#fef9c3">{[[-104, -98], [-44, -80], [14, -104], [70, -84], [110, -40], [-112, -26], [-70, 20], [36, -8], [96, 26]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M 0 -6 L 1.6 -1.6 L 6 0 L 1.6 1.6 L 0 6 L -1.6 1.6 L -6 0 L -1.6 -1.6 Z" />)}</g>}
          <path d="M -130 96 Q -60 64 10 92 T 130 82 V 128 H -130 Z" fill={w === 'day' ? '#84cc16' : '#1e293b'} /><path d="M 88 92 V 54" stroke={w === 'day' ? '#92400e' : '#0f172a'} strokeWidth="9" /><circle cx="88" cy="42" r="24" fill={w === 'day' ? '#4d9a3a' : '#0f172a'} />
          <rect x="-156" y="136" width="312" height="14" rx="4" fill="#fffaf0" stroke="#cbd5e1" strokeWidth="3" />
        </g>)}
        {list.filter(i => at[i] >= 0 && !isHeld(i)).map(card)}{list.filter(i => at[i] < 0 && !isHeld(i)).map(card)}{drag && card(drag.i)}
      </svg>
    </Panel>
  );
}
