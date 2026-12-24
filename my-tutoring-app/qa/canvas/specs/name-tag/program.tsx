function Display({ params, lumina }) {
  // Name on the gate (ready for kindergarten): a name is the same letters in the same order, every time. A pet sits by its
  // gate. Its name is shown on plates over the gate, or only in a bubble over the pet. The child drags letter blocks into the
  // places on the gate, left to right. A block can go in any place and be taken out again.
  // params.name: 3-5 letters, the first one big. params.blocks: the letters on the blocks, in the order they lie (may hold
  // one that does not belong). params.pet: an emoji. params.plates: true shows each letter right over its place.
  const W = 680, H = 450;
  const name = String(params.name || 'Sam').slice(0, 5).split(''), blocks = (Array.isArray(params.blocks) && params.blocks.length ? params.blocks : ['m', 'S', 'a']).slice(0, 6).map(String);
  const pet = params.pet || '🐶', plates = params.plates !== false;
  const [at, setAt] = useState(() => blocks.map(() => -1)); // the place each block is in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const inPlace = k => { const b = at.indexOf(k); return b < 0 ? 'empty' : blocks[b]; };
    lumina.goal(name.every((l, k) => inPlace(k) === l));
    lumina.scene({ nameIsShown: plates ? 'on plates right over the places' : 'in the bubble over the pet', nameLetters: name, lettersOnTheGate: name.map((_, k) => inPlace(k)), blocksOnTheGrass: blocks.filter((b, i) => at[i] < 0) });
  }, [at]);

  const FONT = "'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif", PAINT = ['#f87171', '#60a5fa', '#fbbf24', '#c084fc', '#fb923c', '#2dd4bf'];
  const CX = name.length > 4 ? 426 : 436, PITCH = name.length > 4 ? 84 : 88, gx = k => CX + (k - (name.length - 1) / 2) * PITCH, GY = 206;
  const home = i => ({ x: 340 + (i - (blocks.length - 1) / 2) * 106, y: 382 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    let k = -1; if (Math.abs(p.y - GY) < 84) name.forEach((_, j) => { const d = Math.abs(p.x - gx(j)); if (d < 62 && (k < 0 || d < Math.abs(p.x - gx(k)))) k = j; });
    setAt(a => a.map((v, j) => (j === i ? k : k >= 0 && v === k ? -1 : v)));
  };
  const letter = (l, size, y) => <text y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="700" fontFamily={FONT} fill="#1e293b" style={{ pointerEvents: 'none' }}>{l}</text>;
  const block = i => {
    const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? { x: gx(at[i]), y: GY } : home(i);
    return <g key={i} id={'block-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>
      {at[i] < 0 && !held && <ellipse cx="4" cy="44" rx="44" ry="8" fill="#000" opacity="0.22" />}
      <path d="M -38 -32 L -30 -42 H 46 L 38 -32 Z" fill="#fff" /><path d="M -38 -32 L -30 -42 H 46 L 38 -32 Z" fill={PAINT[i]} opacity="0.5" /><path d="M 38 -32 L 46 -42 V 32 L 38 42 Z" fill={PAINT[i]} /><path d="M 38 -32 L 46 -42 V 32 L 38 42 Z" fill="#000" opacity="0.3" />
      <rect x="-38" y="-32" width="76" height="74" rx="8" fill={PAINT[i]} stroke="#334155" strokeWidth="2" /><rect x="-30" y="-24" width="60" height="58" rx="5" fill="#fffdf5" />{letter(blocks[i], 50, 3)}
    </g>;
  };
  const all = blocks.map((_, i) => i), gw = name.length * PITCH + 22;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ntSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="ntWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401f" /><stop offset="1" stopColor="#482d15" /></linearGradient>
          <clipPath id="ntView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#ntView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#ntSky)" />
            <path d="M 0 190 Q 160 150 340 180 T 680 170 V 450 H 0 Z" fill="#153423" /><path d="M 0 292 Q 200 280 400 290 T 680 286 V 450 H 0 Z" fill="#153423" />
            {[20, 66, 112, 158].map(x => <path key={x} d={`M ${x - 17} 300 V 176 L ${x} 158 L ${x + 17} 176 V 300 Z`} fill="#fffaf0" stroke="#a8a29e" strokeWidth="2.5" strokeLinejoin="round" />)}<rect y="206" width="186" height="14" fill="#fffaf0" stroke="#a8a29e" strokeWidth="2" />
            {/* the gate: two posts and a board with one place for each letter */}
            {[-1, 1].map(s => <g key={s} transform={`translate(${CX + s * (gw / 2 + 4)} 0)`}><ellipse cy="306" rx="20" ry="6" fill="#000" opacity="0.2" /><rect x="-12" y="122" width="24" height="184" rx="4" fill="url(#ntWood)" stroke="#6b3f1a" strokeWidth="2.5" /><circle cy="116" r="14" fill="#e0b07a" stroke="#ffbb6e" strokeWidth="2.5" /></g>)}
            <rect x={CX - gw / 2} y="148" width={gw} height="118" rx="8" fill="url(#ntWood)" stroke="#6b3f1a" strokeWidth="3" /><path d={`M ${CX - gw / 2 + 8} 156 H ${CX + gw / 2 - 8}`} stroke="#f3cf9d" strokeWidth="4" strokeLinecap="round" />
            {name.map((l, k) => <g key={k} transform={`translate(${gx(k)} 0)`}><rect x="-41" y={GY - 43} width="82" height="90" rx="9" fill="#5b3413" fillOpacity="0.55" stroke="#fde9c8" strokeWidth="2.5" strokeDasharray="7 6" />
              {plates && <g transform="translate(0 86)"><path d="M -14 34 V 62 M 14 34 V 62" stroke="#64748b" strokeWidth="3" /><rect x="-37" y="-38" width="74" height="74" rx="10" fill="#fffdf5" stroke="#64748b" strokeWidth="3" />{letter(l, 50, 2)}</g>}</g>)}
            <ellipse cx="96" cy="300" rx="62" ry="9" fill="#000" opacity="0.22" /><Drawn x="96" y="234" textAnchor="middle" dominantBaseline="central" fontSize="128">{pet}</Drawn>
            {!plates && <g transform="translate(124 62)"><path d="M -18 38 L -26 92 L 12 38 Z" fill="#fef3c7" stroke="#ffe26e" strokeWidth="4" strokeLinejoin="round" /><rect x={-name.length * 19 - 14} y="-38" width={name.length * 38 + 28} height="78" rx="18" fill="#fef3c7" stroke="#ffe26e" strokeWidth="4" />{name.map((l, k) => <g key={k} transform={`translate(${(k - (name.length - 1) / 2) * 38} 0)`}>{letter(l, 48, 1)}</g>)}</g>}
          </g>
          {name.map((_, k) => <rect key={k} id={'place-' + k} x={gx(k) - 8} y={GY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {all.filter(i => !(drag && drag.i === i)).map(block)}{drag && block(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
