function Display({ params, lumina }) {
  // Which is heavier? (ready for kindergarten): heavy and light on a balance. Two or three things stand on a shelf. The
  // child puts them on the two pans, and the heavy side sinks. Bear stands by the right pan and wants the heaviest thing on
  // his side, or the lightest. Things can be swapped as often as wanted.
  // params.things: 2-3 of { pic, weight, size }, left to right, all weights different; pic 'box' is a wrapped box that does
  // not show what is in it. params.want: 'heaviest' | 'lightest'.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;

  const PIC = { 'teddy-bear': [0.998, 1.213] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 470, CX = 250, BY = 96, ARM = 150;
  const things = (Array.isArray(params.things) && params.things.length > 1 ? params.things : [{ pic: '🪨', weight: 5 }, { pic: '🎈', weight: 1 }]).slice(0, 3);
  const best = things.reduce((a, t, i) => ((params.want === 'lightest' ? t.weight < things[a].weight : t.weight > things[a].weight) ? i : a), 0);
  const [at, setAt] = useState(() => things.map(() => 'shelf')); // 'shelf' | 'left' | 'right'
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const load = s => things.reduce((a, t, i) => a + (at[i] === s && !(drag && drag.i === i) ? Number(t.weight) : 0), 0);
  const l = load('left'), r = load('right'), tilt = l === r ? 0 : (r > l ? 1 : -1) * Math.min(15, 6 + Math.abs(r - l) * 3);
  const say = t => (t.pic === 'box' ? `the ${t.colour || 'red'} box` : t.pic);

  useEffect(() => { lumina.goal(at[best] === 'right' && at.includes('left')); lumina.scene({ farPan: things.filter((t, i) => at[i] === 'left').map(say), bearsPan: things.filter((t, i) => at[i] === 'right').map(say), balance: tilt === 0 ? 'level' : tilt > 0 ? "Bear's side is down" : "Bear's side is up", onTheShelf: things.filter((t, i) => at[i] === 'shelf').map(say) }); }, [at, tilt]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const to = p.y > 352 ? 'shelf' : p.x < CX ? 'left' : 'right';
    setAt(a => a.map((v, j) => (j === i ? to : v === to && to !== 'shelf' ? 'shelf' : v))); // a pan holds one thing
  };
  const rad = tilt * Math.PI / 180, end = s => ({ x: CX + s * ARM * Math.cos(rad), y: BY + s * ARM * Math.sin(rad) });
  const PAN = { left: end(-1), right: end(1) };
  const spot = i => (at[i] === 'shelf' ? { x: W / 2 + (i - (things.length - 1) / 2) * 190, y: 398 } : { x: PAN[at[i]].x, y: PAN[at[i]].y + 126 });
  const thing = i => {
    const t = things[i], held = drag && drag.i === i, p = held ? drag : spot(i), s = Number(t.size) || 1;
    return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .45s ease-in-out' }}><circle r="46" fill="transparent" />
      {t.pic === 'box' ? <g>{present(t.colour)}</g> : <Drawn y={40 - 40 * s} textAnchor="middle" dominantBaseline="central" fontSize={82 * s}>{t.pic}</Drawn>}</g>;
  };
  // A present: front, side and lid in one paper, with a gold ribbon. Every box is the same box, so only the balance tells.
  const present = colour => { const c = { red: '#dc2f3c', blue: '#2f6fdc', green: '#1f9d57' }[colour] || '#dc2f3c'; return <g><Art.Shadow x={2} y={40} w={92} />{paint(c, <path d="M -38 -22 H 26 V 40 H -38 Z" />)}<path d="M 26 -22 L 40 -30 V 31 L 26 40 Z" fill={c} stroke={Art.line(c)} strokeWidth="1.4" strokeLinejoin="round" /><path d="M 26 -22 L 40 -30 V 31 L 26 40 Z" fill="#000" opacity="0.34" />
    <path d="M -12 -22 H 1 V 40 H -12 Z" fill="#f5c542" /><path d="M -12 -22 H -8 V 40 H -12 Z" fill="#fff3c4" opacity="0.7" /><path d="M 31 -25 L 35.5 -27.5 V 34 L 31 37 Z" fill="#b98514" />{paint(c, <path d="M -42 -34 H 28 V -20 H -42 Z" />)}<path d="M 28 -34 L 43 -42 V -29 L 28 -20 Z" fill={c} stroke={Art.line(c)} strokeWidth="1.4" strokeLinejoin="round" /><path d="M 28 -34 L 43 -42 V -29 L 28 -20 Z" fill="#000" opacity="0.3" /><path d="M -42 -34 L -27 -42 H 43 L 28 -34 Z" fill={c} stroke={Art.line(c)} strokeWidth="1.4" strokeLinejoin="round" /><path d="M -42 -34 L -27 -42 H 43 L 28 -34 Z" fill="#fff" opacity="0.28" />
    <path d="M -13 -34 H 2 V -20 H -13 Z" fill="#f5c542" /><path d="M -13 -34 L 1 -42 H 15 L 2 -34 Z" fill="#ffe08a" /><g fill="#f5c542" stroke="#fff0b8" strokeWidth="1.6" strokeLinejoin="round"><path d="M 1 -39 Q -28 -64 -30 -47 Q -28 -36 1 -39 Z" /><path d="M 1 -39 Q 30 -64 32 -47 Q 30 -36 1 -39 Z" /><circle cx="1" cy="-40" r="6" /></g><path d="M -6 -43 Q -20 -54 -25 -48 M 8 -43 Q 22 -54 27 -48" fill="none" stroke="#a8740c" strokeWidth="2" strokeLinecap="round" /></g>; };
  const all = things.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="whBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0b0" /><stop offset="0.4" stopColor="#e8b73a" /><stop offset="1" stopColor="#8a5c0c" /></linearGradient><linearGradient id="whPost" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a5c0c" /><stop offset="0.35" stopColor="#fff0b0" /><stop offset="0.6" stopColor="#e0ab2e" /><stop offset="1" stopColor="#6f4707" /></linearGradient><linearGradient id="whPan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a87413" /><stop offset="0.3" stopColor="#ffe48f" /><stop offset="1" stopColor="#7a4f08" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Scene w={W} h={H} place="room" ground={326} window={false} />
          <path d={`M 0 326 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={Art.fill.wood} /><path d={`M 0 326 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#0b0705" opacity="0.62" /><rect y="318" width={W} height="16" fill={Art.fill.wood} /><path d={`M 0 319 H ${W}`} stroke="#ffd9a8" strokeWidth="2" /><rect y="334" width={W} height="10" fill="#000" opacity="0.35" /><rect x="36" y="450" width="608" height="9" fill="#000" opacity="0.4" /><rect x="36" y="438" width="608" height="14" rx="3" fill={Art.fill.woodLight} stroke="#ffd9a8" strokeWidth="1" />
          {/* the balance */}
          <Art.Shadow x={CX} y={328} w={200} /><path d={`M ${CX - 74} 326 Q ${CX - 66} 312 ${CX - 34} 308 Q ${CX - 14} 304 ${CX - 12} 288 H ${CX + 12} Q ${CX + 14} 304 ${CX + 34} 308 Q ${CX + 66} 312 ${CX + 74} 326 Z`} fill="url(#whPost)" stroke="#fff0b8" strokeWidth="1.8" /><path d={`M ${CX - 7} ${BY} L ${CX - 10} 290 H ${CX + 10} L ${CX + 7} ${BY} Z`} fill="url(#whPost)" stroke="#fff0b8" strokeWidth="1.8" />{[140, 270].map(y => <rect key={y} x={CX - 14} y={y} width="28" height="9" rx="4" fill="url(#whPost)" stroke="#fff0b8" strokeWidth="1.4" />)}
          <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: `${CX}px ${BY}px`, transition: 'transform .45s ease-in-out' }}><rect x={CX - ARM - 8} y={BY - 8} width={2 * ARM + 16} height="16" rx="8" fill="url(#whBrass)" stroke="#fff0b8" strokeWidth="1.8" /></g><circle cx={CX} cy={BY} r="16" fill="url(#whBrass)" stroke="#fff0b8" strokeWidth="2" /><circle cx={CX} cy={BY} r="6" fill="#7a4f08" /><circle cx={CX - 5} cy={BY - 6} r="3" fill="#fff" opacity="0.8" />
          {['left', 'right'].map(s => <g key={s} style={{ transform: `translate(${PAN[s].x}px, ${PAN[s].y}px)`, transition: 'transform .45s ease-in-out' }}><path d="M 0 0 L -64 166 M 0 0 L 64 166" stroke="#8a5c0c" strokeWidth="3.6" /><path d="M 0 0 L -64 166 M 0 0 L 64 166" stroke="#ffe08a" strokeWidth="2.4" strokeDasharray="5 3" /><path d="M -74 164 H 74 Q 62 192 0 192 Q -62 192 -74 164 Z" fill="url(#whPan)" stroke="#fff0b8" strokeWidth="1.8" /><ellipse cy="165" rx="74" ry="6" fill="#8a5c0c" stroke="#fff0b8" strokeWidth="1.8" /><path d="M -56 174 Q -36 184 -10 186" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" /><circle r="6" fill="#7a4f08" stroke="#fff0b8" strokeWidth="1.4" /></g>)}
          {/* Bear by his pan */}
          <Art.Shadow x={574} y={328} w={170} />{pic('teddy-bear', '🧸', 574, 332, 172)}
        </g>
        <rect id="pan-left" x={CX - ARM - 8} y="216" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} /><rect id="pan-right" x={CX + ARM - 8} y="216" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(thing)}{drag && thing(drag.i)}
      </svg>
    </Panel>
  );
}
