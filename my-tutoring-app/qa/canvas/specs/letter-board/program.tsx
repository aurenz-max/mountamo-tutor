function Display({ params, lumina }) {
  // Letter board (ready for kindergarten): a letter stands for the sound a word starts with. A big letter hangs on the wall
  // beside a cork board. The child pins up the picture, or the pictures, that start with it. A tap says a picture's name, and
  // the child listens for the start. params.letter: one big letter. params.pictures: 4 names.
  const W = 680, H = 470;
  const PIC = { moon: '🌙', spoon: '🥄', cat: '🐱', dog: '🐶', snake: '🐍', cake: '🎂', ball: '⚽', fish: '🐟', bear: '🐻', pear: '🍐', duck: '🦆', sun: '☀️', turtle: '🐢', apple: '🍎', monkey: '🐵', pig: '🐷', frog: '🐸', tiger: '🐯', lion: '🦁', key: '🔑' };
  const letter = String(params.letter || 'M').slice(0, 1).toUpperCase(), pictures = (Array.isArray(params.pictures) ? params.pictures : ['cat', 'moon', 'spoon', 'dog']).filter(p => PIC[p]).slice(0, 4);
  const [on, setOn] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  useEffect(() => { lumina.goal(pictures.every((p, i) => (p[0].toUpperCase() === letter) === on.includes(i))); lumina.scene({ letterOnTheWall: letter, picturesOnTheBoard: on.map(i => pictures[i]), picturesOnTheTable: pictures.filter((_, i) => !on.includes(i)) }); }, [on]);
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { lumina.say(pictures[i]); return; }
    setOn(s => (p.y < 290 ? (s.includes(i) ? s : [...s, i]) : s.filter(x => x !== i)));
  };
  const card = i => {
    const held = drag && drag.i === i, k = on.indexOf(i), n = on.length, p = held ? drag : k >= 0 ? (n < 4 ? { x: 452 + (k - (n - 1) / 2) * 126, y: 152 } : { x: 452 + ((k % 4) - 1.5) * 98, y: 152 }) : { x: 340 + (i - (pictures.length - 1) / 2) * 150, y: 386 };
    return <g key={i} id={'picture-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>
      <g transform={k >= 0 && !held && n > 3 ? 'scale(0.78)' : undefined}><rect x="-52" y="-50" width="112" height="112" rx="12" fill="#000" opacity="0.2" /><rect x="-58" y="-57" width="116" height="114" rx="12" fill="#fffdf5" stroke="#78716c" strokeWidth="3" /><Drawn y="4" textAnchor="middle" dominantBaseline="central" fontSize="86" style={{ pointerEvents: 'none' }}>{PIC[pictures[i]]}</Drawn>{k >= 0 && !held && <g style={{ pointerEvents: 'none' }}><circle cy="-52" r="9" fill="#2563eb" stroke="#6e9bff" strokeWidth="2.5" /><circle cx="-3" cy="-55" r="3" fill="#fff" opacity="0.7" /></g>}</g></g>;
  };
  const all = pictures.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="lbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="lbView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#lbView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#24547b" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height="300" fill="#c5dcee" opacity="0.07" />)}
            <path d="M 70 54 L 120 18 L 170 54" stroke="#64748b" strokeWidth="4" fill="none" /><circle cx="120" cy="18" r="6" fill="#475569" /><rect x="34" y="60" width="180" height="192" rx="16" fill="#000" opacity="0.16" /><rect x="28" y="52" width="180" height="192" rx="16" fill="#fff8e1" stroke="#ffdd6e" strokeWidth="8" /><text x="118" y="154" textAnchor="middle" dominantBaseline="central" fontSize="148" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#7c2d12">{letter}</text>
            <rect x="240" y="38" width="428" height="230" rx="10" fill="#000" opacity="0.16" /><rect x="236" y="32" width="430" height="230" rx="10" fill="#c99a63" stroke="#ffbc6e" strokeWidth="10" />{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={254 + ((i * 83) % 394)} cy={48 + ((i * 47) % 198)} r="2.4" fill="#8a5a2b" opacity="0.5" />)}
            <path d="M 0 326 L 18 300 H 662 L 680 326 V 470 H 0 Z" fill="url(#lbWood)" /><path d="M 0 326 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
          </g>
          <rect id="board" x="444" y="144" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {all.filter(i => !(drag && drag.i === i)).map(card)}{drag && card(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
