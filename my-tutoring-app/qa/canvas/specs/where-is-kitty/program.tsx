function Display({ params, lumina }) {
  // Where is Kitty (preschool, age 3): in, on and under. A bedroom with one high bed and one open box. The child drags the
  // friend to the place the tutor names. The friend settles where it is let go: on the bed, under it, in the box, or on
  // the floor, and can be moved again. Every place takes it the same way.
  // params.who: 'kitty' | 'ball' | 'teddy'. params.place: 'on' (the bed) | 'under' (the bed) | 'in' (the box).
  // params.flip: true puts the bed on the right and the box on the left. params.cover: the bed cover's colour.
  const W = 680, H = 450, FLOOR = 250;
  const WHO = { kitty: ['🐈', 'the cat'], ball: ['⚽', 'the ball'], teddy: ['🧸', 'the teddy bear'] };
  const who = WHO[params.who] ? params.who : 'kitty';
  const want = ['on', 'under', 'in'].includes(params.place) ? params.place : 'on';
  const flip = !!params.flip, cover = params.cover || '#f472b6';
  const mx = x => (flip ? W - x : x); // everything that stands left or right goes through here
  const START = { x: mx(452), y: 384 };
  const SPOT = { on: { x: mx(226), y: 150 }, under: { x: mx(216), y: 312 }, in: { x: mx(574), y: 262 } };
  const [at, setAt] = useState({ place: 'floor', ...START });
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at.place === want);
    lumina.scene({ room: 'a high bed and an open box', who: WHO[who][1], place: { on: 'on the bed', under: 'under the bed', in: 'in the box', floor: 'on the floor' }[at.place] });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), x = mx(p.x); // x as if the bed were on the left
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    let place = 'floor';
    if (x < 400 && p.y < 236) place = 'on';
    else if (x < 392 && p.y < 362) place = 'under';
    else if (x > 470 && p.y < 372) place = 'in';
    setAt(place === 'floor' ? { place, x: Math.max(60, Math.min(W - 60, p.x)), y: Math.max(376, Math.min(396, p.y)) } : { place, ...SPOT[place] });
  };

  const friend = () => {
    const p = drag || at, s = drag ? 1.06 : at.place === 'under' ? 0.92 : 1;
    return <g id="friend" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: drag ? 'none' : 'transform .35s ease-out' }}>
      <circle r="56" fill="transparent" />
      {!drag && at.place === 'floor' && <ellipse cy="46" rx="44" ry="8" fill="#000" opacity="0.28" />}
      <text textAnchor="middle" dominantBaseline="central" fontSize="92" style={{ pointerEvents: 'none' }}>{WHO[who][0]}</text>
    </g>;
  };
  const bx = mx(574);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wkShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="wkWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cffafe" /><stop offset="1" stopColor="#a5e3ea" /></linearGradient>
          <linearGradient id="wkFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c08552" /><stop offset="1" stopColor="#8a5426" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#wkWall)" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`translate(${i * 60 + 26} ${(i % 2) * 56 + 36})`} d="M 0 -9 L 3 -3 L 9 -3 L 4 1 L 6 8 L 0 4 L -6 8 L -4 1 L -9 -3 L -3 -3 Z" fill="#fff" opacity="0.6" />)}
          <g transform={`translate(${mx(574) - 62} 34)`}><rect x="-8" y="-8" width="140" height="116" rx="6" fill="#fff" /><rect width="124" height="100" fill="#7dd3fc" /><circle cx="92" cy="28" r="14" fill="#fde047" /><path d="M 0 100 V 76 Q 34 56 70 78 T 124 72 V 100 Z" fill="#65a30d" /><path d="M 62 0 V 100 M 0 50 H 124" stroke="#fff" strokeWidth="5" /></g>
          <rect y={FLOOR - 12} width={W} height="12" fill="#f8fafc" />
          <path d={`M 0 ${FLOOR} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#wkFloor)" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} ${FLOOR} L ${(i - 4) * 150 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.4" strokeWidth="2" />)}
          {/* the space under the bed, then the far legs */}
          <g transform={flip ? `translate(${W} 0) scale(-1 1)` : ''}>
            <path d="M 46 250 H 388 V 344 L 372 356 H 62 L 46 344 Z" fill="#000" opacity="0.3" />
            {[76, 356].map(x => <rect key={x} x={x} y="230" width="14" height="92" fill="#78350f" />)}
          </g>
        </g>
        <g id="under" style={{ pointerEvents: 'none' }}><rect x={mx(216) - 110} y="262" width="220" height="90" fill="#fff" fillOpacity="0.001" /></g>
        {!drag && at.place === 'under' && friend()}
        {/* the bed: head and foot boards, mattress, pillow, cover */}
        <g id="bed" style={{ pointerEvents: 'none' }} transform={flip ? `translate(${W} 0) scale(-1 1)` : ''}>
          <rect x="36" y="92" width="24" height="262" rx="8" fill="#b45309" /><rect x="376" y="146" width="24" height="208" rx="8" fill="#b45309" /><rect x="36" y="92" width="24" height="262" rx="8" fill="url(#wkShade)" /><rect x="376" y="146" width="24" height="208" rx="8" fill="url(#wkShade)" />
          <circle cx="48" cy="88" r="15" fill="#d97706" /><circle cx="388" cy="142" r="15" fill="#d97706" />
          <path d="M 60 196 L 78 180 H 376 V 196 Z" fill="#fff" /><rect x="60" y="194" width="316" height="34" fill="#f1f5f9" /><rect x="60" y="226" width="316" height="18" fill="#92400e" />
          <path d="M 70 182 Q 70 160 96 160 H 130 Q 152 162 148 184 Q 110 192 70 182 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
          <path d="M 152 186 L 164 178 H 376 V 196 H 152 Z" fill={cover} /><path d="M 152 194 H 376 V 238 Q 264 250 152 238 Z" fill={cover} /><path d="M 152 194 H 376 V 238 Q 264 250 152 238 Z" fill="url(#wkShade)" />
          {[190, 240, 290, 340].map(x => <circle key={x} cx={x} cy="214" r="7" fill="#fff" opacity="0.7" />)}
        </g>
        {/* the open box: back and dark inside, then whoever is in it, then the front */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={bx + 4} cy="356" rx="94" ry="12" fill="#000" opacity="0.3" />
          <path d={`M ${bx - 84} 270 L ${bx - 66} 244 H ${bx + 66} L ${bx + 84} 270 Z`} fill="#5b3410" />
          <path d={`M ${bx - 66} 244 L ${bx - 96} 226 L ${bx - 112} 250 L ${bx - 84} 270 Z M ${bx + 66} 244 L ${bx + 96} 226 L ${bx + 112} 250 L ${bx + 84} 270 Z`} fill="#e0b07a" stroke="#92400e" strokeWidth="2" />
        </g>
        {!drag && at.place === 'in' && friend()}
        <g id="box" style={{ pointerEvents: 'none' }}>
          <rect x={bx - 84} y="270" width="168" height="84" fill="#d29a5b" stroke="#92400e" strokeWidth="2" /><rect x={bx - 84} y="270" width="168" height="84" fill="url(#wkShade)" /><rect x={bx - 16} y="270" width="32" height="84" fill="#f3d9a4" opacity="0.8" />
        </g>
        {(drag || at.place === 'on' || at.place === 'floor') && friend()}
      </svg>
    </Panel>
  );
}
