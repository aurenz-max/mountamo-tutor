function Display({ params, lumina }) {
  // Roll or stay (ready for kindergarten): round things roll down a hill and things with flat sides stay put. The child drops things at the
  // top of the ramp to see, then puts the ones that were asked for in the wagon. A child who is sure can go straight to the wagon.
  // params.things: 4 names. params.want: 'rolls' or 'stays', what belongs in the wagon.
  const W = 680, H = 480, PIC = { ball: ['⚽', 1], orange: ['🍊', 1], basketball: ['🏀', 1], 'ball of yarn': ['🧶', 1], 'tennis ball': ['🎾', 1], box: ['📦', 0], book: ['📕', 0], brick: ['🧱', 0], present: ['🎁', 0], 'teddy bear': ['🧸', 0], 'ice cube': ['🧊', 0], cheese: ['🧀', 0] };
  const things = (Array.isArray(params.things) ? params.things : ['box', 'ball', 'book', 'orange']).filter(t => PIC[t]).slice(0, 4), want = params.want === 'stays' ? 0 : 1;
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: { ramp: { x: 26, y: 30, w: 140, h: 100 }, wagon: { x: 490, y: 130, w: 176, h: 150 } }, reach: 34 }), ids = things.map((_, i) => 'thing-' + i);
  const [tried, setTried] = useState([]);
  const ramp = dnd.inZone('ramp'), wagon = dnd.inZone('wagon');
  useEffect(() => { ramp.forEach(id => { const t = things[ids.indexOf(id)]; if (!tried.includes(t)) { playSound(PIC[t][1] ? 'whoosh' : 'pop'); setTried(l => [...l, t]); } }); lumina.goal(things.every((t, i) => (PIC[t][1] === want) === (dnd.at[ids[i]] === 'wagon'))); lumina.scene({ inTheWagon: things.filter((_, i) => dnd.at[ids[i]] === 'wagon'), notInTheWagon: things.filter((_, i) => dnd.at[ids[i]] !== 'wagon'), triedOnTheRamp: tried.map(t => `${t}: ${PIC[t][1] ? 'rolled to the bottom' : 'stayed at the top'}`) }); }, [dnd.at, tried]);
  // One thing on the ramp at a time: the newest. Others go back to the grass.
  const onRamp = ramp[ramp.length - 1] || null;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="rsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fd6f7" /><stop offset="1" stopColor="#f0f8ee" /></linearGradient><linearGradient id="rsGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6d98a" /><stop offset="1" stopColor="#6fb552" /></linearGradient><linearGradient id="rsWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e0b06f" /><stop offset="1" stopColor="#a86f38" /></linearGradient><clipPath id="rsView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#rsView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#rsSky)" /><path d="M 0 210 Q 170 170 340 200 T 680 186 V 480 H 0 Z" fill="#bfe3a4" /><path d="M 0 276 H 680 V 480 H 0 Z" fill="url(#rsGrass)" /><ellipse cx="200" cy="296" rx="200" ry="12" fill="#000" opacity="0.16" /></g>
          <g {...dnd.zone('ramp')}><rect x="26" y="30" width="140" height="100" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}><path d="M 34 124 V 290 M 150 142 V 290 M 270 222 V 290" stroke="#7a4a1f" strokeWidth="14" strokeLinecap="round" /><path d="M 34 216 H 258" stroke="#7a4a1f" strokeWidth="9" /><path d="M 22 112 H 128 L 388 278 L 388 294 H 372 L 124 134 H 22 Z" fill="url(#rsWood)" stroke="#7a4a1f" strokeWidth="4" strokeLinejoin="round" /><path d="M 26 118 H 127 L 380 280" stroke="#fff" strokeWidth="4" fill="none" opacity="0.5" /></g></g>
          <g {...dnd.zone('wagon')}><rect x="490" y="130" width="176" height="168" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}><ellipse cx="578" cy="302" rx="94" ry="10" fill="#000" opacity="0.18" /><path d="M 486 192 H 670 L 658 274 H 498 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="5" strokeLinejoin="round" /><path d="M 494 208 H 662" stroke="#fff" strokeWidth="5" opacity="0.5" />{[530, 626].map(x => <g key={x} transform={`translate(${x} 280)`}><circle r="24" fill="#1f2937" /><circle r="13" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" /></g>)}</g></g>
          {ids.map((id, i) => { const t = PIC[things[i]], held = dnd.held === id, w = wagon.indexOf(id), r = id === onRamp, at = w >= 0 ? { x: 578 + (w - (wagon.length - 1) / 2) * 50, y: 196 } : r ? (t[1] ? { x: 420, y: 262 } : { x: 78, y: 74 }) : { x: 340 + (i - (ids.length - 1) / 2) * 152, y: 400 }, p = dnd.pos(id, at), rolled = r && t[1] && !held;
            return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.12 : w >= 0 ? 0.74 : 1})`, transition: dnd.dragging && held ? 'none' : `transform ${rolled ? 1.1 : 0.25}s ${rolled ? 'ease-in' : 'ease-out'}` }}><rect x="-43" y="-43" width="86" height="86" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <circle r="47" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none', transform: `rotate(${rolled ? 720 : 0}deg)`, transition: rolled ? 'transform 1.1s ease-in' : 'none' }}><text textAnchor="middle" dominantBaseline="central" fontSize="74">{t[0]}</text></g></g>; })}
        </g>
      </svg>
    </Panel>
  );
}
