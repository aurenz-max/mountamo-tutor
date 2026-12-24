function Display({ params, lumina }) {
  // Magnet box (ready for kindergarten): guess, test, then sort. Some things on the table jump onto the magnet when it comes near
  // and some do not move. The child tries the magnet and puts things in the box. The magnet is a tool to find out: a child who
  // is sure can sort without it. params.things: 4 names. params.want: 'sticks' or 'does not stick', what belongs in the box.
  const W = 680, H = 470, PIC = { bolt: ['🔩', 1], 'safety pin': ['🧷', 1], hammer: ['🔨', 1], wrench: ['🔧', 1], scissors: ['✂️', 1], 'teddy bear': ['🧸', 0], banana: ['🍌', 0], sock: ['🧦', 0], leaf: ['🍃', 0], 'gold ring': ['💍', 0], duck: ['🦆', 0], apple: ['🍎', 0], balloon: ['🎈', 0] };
  const things = (Array.isArray(params.things) ? params.things : ['banana', 'bolt', 'teddy bear', 'hammer']).filter(t => PIC[t]).slice(0, 4), want = params.want === 'does not stick' ? 0 : 1;
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: { box: { x: 372, y: 46, w: 270, h: 170 } }, reach: 30 }), ids = things.map((_, i) => 'thing-' + i);
  const [stuck, setStuck] = useState([]);
  const [tried, setTried] = useState([]);
  const HOME = { x: 120, y: 120 }, home = i => ({ x: 340 + (i - (ids.length - 1) / 2) * 152, y: 370 }), moving = dnd.held === 'magnet' && dnd.dragging, m = moving ? dnd.pos('magnet', HOME) : HOME;
  useEffect(() => {
    if (!moving) { if (stuck.length) setStuck([]); return; }
    ids.forEach((id, i) => { if (dnd.at[id]) return; const h = home(i); if (Math.hypot(h.x - m.x, h.y - m.y - 40) > 92) return; setTried(t => (t.includes(things[i]) ? t : [...t, things[i]])); if (PIC[things[i]][1] && !stuck.includes(id)) { playDrum('tap'); setStuck(s => (s.includes(id) ? s : [...s, id])); } });
  }, [m.x, m.y, moving]);
  useEffect(() => { lumina.goal(things.every((t, i) => (PIC[t][1] === want) === (dnd.at[ids[i]] === 'box'))); lumina.scene({ inTheBox: things.filter((_, i) => dnd.at[ids[i]] === 'box'), onTheTable: things.filter((_, i) => dnd.at[ids[i]] !== 'box'), triedWithTheMagnet: tried.map(t => `${t}: ${PIC[t][1] ? 'jumped onto the magnet' : 'did not move'}`) }); }, [dnd.at, tried]);
  const list = dnd.inZone('box').filter(id => id !== 'magnet');
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="mbWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><linearGradient id="mbBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#0284c7" /></linearGradient><clipPath id="mbView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#mbView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#784923" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height="280" fill="#ead9b8" opacity="0.07" />)}<path d="M 0 276 L 16 252 H 664 L 680 276 V 470 H 0 Z" fill="url(#mbWood)" /><path d="M 0 276 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" /><rect x="40" y="184" width="160" height="14" rx="4" fill="#a86f38" stroke="#ffb56e" strokeWidth="3" /></g>
          <g {...dnd.zone('box')}><path d="M 384 96 L 372 52 H 642 L 630 96 Z" fill="#0c4a6e" stroke="#6ecaff" strokeWidth="4" strokeLinejoin="round" /><path d="M 372 96 H 642 L 626 226 H 388 Z" fill="url(#mbBox)" stroke="#0c4a6e" strokeWidth="4" strokeLinejoin="round" /><path d="M 380 112 H 634" stroke="#e0f2fe" strokeWidth="5" opacity="0.7" /></g>
          {ids.map((id, i) => { const k = list.indexOf(id), held = dnd.held === id, s = moving ? stuck.indexOf(id) : -1, at = s >= 0 ? { x: m.x + (s - (stuck.length - 1) / 2) * 60, y: Math.min(m.y + 92, H - 40) } : k >= 0 ? { x: 507 + (k - (list.length - 1) / 2) * 66, y: 160 } : home(i), p = dnd.pos(id, at), small = k >= 0 && !held;
            return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.12 : small ? 0.76 : 1})`, transition: (dnd.dragging && held) || s >= 0 ? 'none' : 'transform .25s ease-out' }}><rect x="-43" y="-43" width="86" height="86" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <circle r="46" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" style={{ pointerEvents: 'none' }} />}{k < 0 && !held && s < 0 && <ellipse cy="40" rx="36" ry="7" fill="#000" opacity="0.2" style={{ pointerEvents: 'none' }} />}<Drawn textAnchor="middle" dominantBaseline="central" fontSize="90" style={{ pointerEvents: 'none' }}>{PIC[things[i]][0]}</Drawn></g>; })}
          <g {...dnd.item('magnet')} style={{ ...dnd.item('magnet').style, transform: `translate(${m.x}px, ${m.y}px)`, transition: moving ? 'none' : 'transform .25s ease-out' }}><rect x="-54" y="-56" width="108" height="124" fill="#fff" fillOpacity="0.001" />{dnd.picked === 'magnet' && <circle r="72" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none' }}><path d="M -34 60 V -8 A 34 34 0 0 1 34 -8 V 60" fill="none" stroke="#7f1d1d" strokeWidth="36" /><path d="M -34 58 V -8 A 34 34 0 0 1 34 -8 V 58" fill="none" stroke="#ef4444" strokeWidth="29" /><path d="M -34 34 V 58 M 34 34 V 58" stroke="#e2e8f0" strokeWidth="29" /><path d="M -42 -10 A 42 42 0 0 1 -14 -46" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" /></g></g>
        </g>
      </svg>
    </Panel>
  );
}
