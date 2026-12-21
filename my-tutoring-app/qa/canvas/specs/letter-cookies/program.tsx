function Display({ params, lumina }) {
  // Letter cookies (preschool, age 3): a letter has a shape, and the same letter has the same shape. A wooden tray has
  // three letter-shaped hollows. One cookie is a letter. The child drags it to a hollow (or taps the cookie, then the
  // hollow). In the hollow of its own shape it lies flat; on another it lies crooked on top. It can be moved again.
  // params.cookie: a capital letter. params.hollows: 3 capital letters, left to right. params.icing: the cookie's colour.
  // It lies on the kit's Art.Scene table; every drop of the cookie squashes it down in a puff of flour.
  const W = 680, H = 460, hollows = (Array.isArray(params.hollows) && params.hollows.length ? params.hollows : ['T', 'O', 'S']).slice(0, 3), cookie = params.cookie || 'O', icing = params.icing || '#f9a8d4';
  const [drops, setDrops] = useState(0);
  const svgRef = useRef(null), X = [126, 340, 554], Y = 148;
  const dnd = useDragDrop({ svgRef, zones: Object.fromEntries(hollows.map((_, i) => ['hollow-' + i, { x: X[i] - 88, y: Y - 92, w: 176, h: 184 }])), reach: 40, onDrop: (_, z) => { if (z) playDrum('tap'); setDrops(d => d + 1); } });
  const z = dnd.at.cookie, at = z ? Number(z.slice(7)) : -1;

  useEffect(() => { lumina.goal(at >= 0 && hollows[at] === cookie); lumina.scene({ cookie: 'the letter ' + cookie, hollowsFromTheLeft: hollows.map(h => 'the letter ' + h), cookieIs: at < 0 ? 'on the table' : `on the hollow of the letter ${hollows[at]}` }); }, [dnd.at]);

  // one letter: its colour, its edge, and a hard shadow that makes it a hollow (above) or a thick cookie (below)
  const L = (ch, fill, edge, sw, shade) => <text y="54" textAnchor="middle" fontFamily="Verdana, 'Segoe UI', sans-serif" fontWeight="700" fontSize="148" fill={fill} stroke={edge} strokeWidth={sw} strokeLinejoin="round" style={{ paintOrder: 'stroke', filter: shade ? `drop-shadow(0 ${shade[0]}px 0 ${shade[1]})` : 'none' }}>{ch}</text>;
  const p = dnd.pos('cookie', at < 0 ? { x: 540, y: 372 } : { x: X[at], y: Y }), it = dnd.item('cookie'), held = dnd.held === 'cookie', flat = at >= 0 && hollows[at] === cookie && !dnd.dragging;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="table">
        <defs><linearGradient id="lcTray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e2ae74" /><stop offset="1" stopColor="#c58a4c" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect x="10" y="296" width="660" height="154" rx="20" fill="#bfe3ee" /><path d="M 10 316 H 670 M 10 430 H 670" stroke="#fff" strokeWidth="6" opacity="0.6" />{Array.from({ length: 8 }, (_, i) => <rect key={i} x={10 + i * 84} y="296" width="42" height="154" fill="#fff" opacity="0.18" />)}
          <rect x="22" y="44" width="644" height="232" rx="26" fill="#2b1606" opacity="0.35" filter={Art.filter.soft} /><rect x="18" y="28" width="644" height="232" rx="26" fill="url(#lcTray)" stroke="#7a4a1d" strokeWidth="5" /><rect x="18" y="28" width="644" height="232" rx="26" fill={Art.fill.shade} opacity="0.5" />{[70, 120, 178, 226].map(y => <path key={y} d={`M 40 ${y} Q 200 ${y - 10} 340 ${y} T 640 ${y}`} stroke="#a96f36" strokeWidth="2" fill="none" opacity="0.5" />)}
          {/* a rolling pin and flour */}<ellipse cx="230" cy="372" rx="190" ry="46" fill="#fff" opacity="0.55" /><Art.Shadow x={226} y={398} w={240} /><g transform="translate(220 372) rotate(-6)"><rect x="-150" y="-9" width="300" height="18" rx="9" fill="#8a5426" stroke="#4a2a10" strokeWidth="3" /><rect x="-150" y="-9" width="300" height="18" rx="9" fill={Art.fill.shade} /><rect x="-104" y="-25" width="208" height="50" rx="14" fill="#d99c5f" stroke="#7a4a1d" strokeWidth="4" /><rect x="-104" y="-25" width="208" height="50" rx="14" fill={Art.fill.shade} /><path d="M -88 -11 H 88" stroke="#f3cfa0" strokeWidth="7" strokeLinecap="round" /></g><Art.Shadow x={540} y={444} w={200} /><ellipse cx="540" cy="376" rx="92" ry="68" fill="#fff" stroke="#9db7c4" strokeWidth="4" /><ellipse cx="540" cy="376" rx="68" ry="48" fill="#eef6f9" /><ellipse cx="540" cy="376" rx="92" ry="68" fill={Art.fill.sheen} opacity="0.6" />
        </g>
        {hollows.map((h, i) => <g key={i} {...dnd.zone('hollow-' + i)} transform={`translate(${X[i]} ${Y})`} style={{ cursor: dnd.picked ? 'pointer' : 'default' }}><rect x="-88" y="-92" width="176" height="184" rx="18" fill="#b87c42" stroke="#8f5a28" strokeWidth="3" /><g style={{ pointerEvents: 'none' }}>{!(flat && at === i) && L(h, '#744619', '#744619', 13, [-4, '#573210'])}</g></g>)}
        <g {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging ? 'none' : 'transform .25s ease-out' }}><rect x="-70" y="-70" width="140" height="140" fill="transparent" />{held && !dnd.dragging && <circle r="78" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="8 6" />}<g transform={at >= 0 && !flat && !dnd.dragging ? 'translate(5 -9) rotate(-17)' : ''}><Art.Bounce play={dnd.dragging ? null : drops || null} kind="squash">{flat ? L(cookie, icing, '#744619', 13, [-4, '#573210']) : L(cookie, icing, '#b9763a', 11, [8, '#5b4636'])}</Art.Bounce></g></g>
        <Art.Burst x={p.x} y={p.y + 50} kind="dust" color="#ffffff" play={dnd.dragging ? null : drops || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
