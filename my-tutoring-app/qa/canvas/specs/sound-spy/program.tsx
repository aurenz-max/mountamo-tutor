function Display({ params, lumina }) {
  // Sound spy (ready for kindergarten): I spy something that starts with a sound. Five things sit on two shelves. The child puts
  // the magnifying glass over a thing and hears its name, listens for the start, and leaves the glass on the one that fits.
  // params.things: 5 names. params.want: the one that fits. params.wall: the wall colour.
  const W = 680, H = 470, PIC = { house: '🏠', mouse: '🐭', key: '🔑', bed: '🛏️', duck: '🦆', clock: '🕐', sock: '🧦', apple: '🍎', moon: '🌙', bear: '🐻', tree: '🌳', cat: '🐱', bee: '🐝', sun: '☀️', fox: '🦊', box: '📦', leaf: '🍃', dog: '🐶', hat: '🎩', goat: '🐐', boat: '⛵', tiger: '🐯', lion: '🦁', pig: '🐷' };
  const things = (Array.isArray(params.things) ? params.things : ['house', 'key', 'mouse', 'duck', 'bed']).filter(t => PIC[t]).slice(0, 5), want = params.want || 'mouse';
  const svgRef = useRef(null), spot = i => (i < 3 ? { x: 130 + i * 150, y: 112 } : { x: 205 + (i - 3) * 150, y: 290 });
  const zones = Object.fromEntries(things.map((t, i) => ['spot-' + i, { x: spot(i).x - 44, y: spot(i).y - 46, w: 88, h: 92 }]));
  const dnd = useDragDrop({ svgRef, zones, reach: 34, onDrop: (item, z) => { if (z) lumina.say(things[Number(z.slice(5))]); } });
  const at = dnd.at.glass ? things[Number(dnd.at.glass.slice(5))] : null;
  useEffect(() => { lumina.goal(at === want); lumina.scene({ thingsOnTheShelves: things, glassIsOver: at || 'nothing yet' }); }, [at]);
  const held = dnd.held === 'glass', p = dnd.pos('glass', at ? spot(things.indexOf(at)) : { x: 574, y: 330 }), id = 'glass';
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="spWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="spView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#spView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill={params.wall || '#dcebf7'} /><rect width={W} height={H} fill="#3f4d80" style={{ mixBlendMode: 'multiply' }} />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height={H} fill="#fff" opacity="0.07" />)}<path d="M 0 426 H 680 V 470 H 0 Z" fill="#3e2815" /><path d="M 0 426 H 680" stroke="#f0c894" strokeWidth="10" />
            {[168, 346].map(y => <g key={y}><path d={`M 70 ${y + 16} v 26 l 26 -26 Z M 490 ${y + 16} v 26 l -26 -26 Z`} fill="#8a5a2b" /><rect x="40" y={y + 12} width="480" height="8" fill="#000" opacity="0.14" /><rect x="36" y={y - 6} width="488" height="20" rx="5" fill="url(#spWood)" stroke="#7a4a1f" strokeWidth="3" /></g>)}</g>
          {things.map((t, i) => <g key={t} {...dnd.zone('spot-' + i)}><rect x={spot(i).x - 44} y={spot(i).y - 46} width="88" height="92" fill="#fff" fillOpacity="0.001" /><Drawn x={spot(i).x} y={spot(i).y + 6} textAnchor="middle" dominantBaseline="central" fontSize="78" style={{ pointerEvents: 'none' }}>{PIC[t]}</Drawn></g>)}
          <g {...dnd.item('glass')} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.12 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="56" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <circle r="68" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none' }}><path d="M 40 40 L 74 74" stroke="#1e293b" strokeWidth="22" strokeLinecap="round" /><path d="M 42 42 L 73 73" stroke="#b45309" strokeWidth="14" strokeLinecap="round" /><circle r="54" fill="#e0f2fe" fillOpacity="0.22" stroke="#6ec5ff" strokeWidth="14" /><circle r="54" fill="none" stroke="#fbbf24" strokeWidth="8" /><path d="M -34 -20 Q -24 -38 -6 -40" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.9" /></g></g>
        </g>
      </svg>
    </Panel>
  );
}
