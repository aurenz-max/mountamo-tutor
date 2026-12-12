function Display({ params, lumina }) {
  // Silly soup (preschool, age 4): a word that names a whole kind of thing. Four or five things lie on the table and the
  // cook says what goes in the pot: only food, only fruit, only things we wear. The child drags things into the pot,
  // where they float in sight, whatever they are, and can take them out again.
  // params.things: 4-5 of { pic: an emoji, name, goes: true when it belongs in }, left to right. params.cook: a Buddy kind.
  // params.soup: the soup's colour.
  const W = 680, H = 460, things = (Array.isArray(params.things) && params.things.length ? params.things : [{ pic: '🥕', name: 'carrot', goes: true }, { pic: '👟', name: 'shoe' }]).slice(0, 5);
  const [inPot, setInPot] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(things.every((t, i) => !!t.goes === inPot.includes(i))); lumina.scene({ inThePot: inPot.map(i => things[i].name), onTheTable: things.filter((_, i) => !inPot.includes(i)).map(t => t.name) }); }, [inPot]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.y < 318 && Math.abs(p.x - 372) < 200; if (to && !inPot.includes(i)) playSound('splash'); setInPot(v => (to ? [...v.filter(k => k !== i), i] : v.filter(k => k !== i))); };
  const spot = i => { const k = inPot.indexOf(i); return k < 0 ? { x: W / 2 + (i - (things.length - 1) / 2) * 128, y: 402 } : { x: 372 + (k - (inPot.length - 1) / 2) * 64, y: 156 + (k % 2 ? 9 : 0) }; };
  const thing = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><circle r="40" fill="transparent" />{!held && !inPot.includes(i) && <ellipse cy="34" rx="34" ry="7" fill="#000" opacity="0.18" />}<text textAnchor="middle" dominantBaseline="central" fontSize="66">{things[i].pic}</text></g>; };
  const idle = things.map((_, i) => i).filter(i => !drag || drag.i !== i), soup = params.soup || '#f59e0b';

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="ssWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd3c8" /><stop offset="1" stopColor="#d5f0ea" /></linearGradient><linearGradient id="ssPot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5d78a8" /><stop offset="0.35" stopColor="#8fa9d4" /><stop offset="1" stopColor="#36496f" /></linearGradient><linearGradient id="ssWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e2b27a" /><stop offset="1" stopColor="#b57a42" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ssWall)" />{Array.from({ length: 30 }, (_, i) => <rect key={i} x={(i % 10) * 68 + 3} y={Math.floor(i / 10) * 68 + 3} width="62" height="62" rx="5" fill="#fff" opacity="0.22" />)}
          <path d="M 566 58 H 668" stroke="#8a5426" strokeWidth="8" strokeLinecap="round" /><path d="M 590 62 V 92 M 640 62 V 92" stroke="#64748b" strokeWidth="5" /><ellipse cx="590" cy="112" rx="17" ry="21" fill="#94a3b8" stroke="#475569" strokeWidth="3" /><path d="M 622 94 H 658 V 118 Q 640 136 622 118 Z" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
          {/* the cook */}<Buddy kind={params.cook || 'bear'} x={98} y={326} size={1.06} mood="calm" act={inPot.length ? 'nod' : null} actKey={inPot.length} /><g transform="translate(98 176)"><path d="M -32 0 V -22 Q -58 -28 -46 -50 Q -32 -66 -14 -54 Q 0 -74 16 -54 Q 36 -66 47 -48 Q 56 -28 32 -22 V 0 Q 0 9 -32 0 Z" fill="#fff" stroke="#94a3b8" strokeWidth="3.5" strokeLinejoin="round" /><path d="M -32 -14 Q 0 -6 32 -14" fill="none" stroke="#cbd5e1" strokeWidth="3" /></g>
          <path d={`M 0 318 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#ssWood)" /><path d={`M 0 318 H ${W}`} stroke="#8a5426" strokeWidth="6" />
          {/* the pot, its back rim and the soup */}<ellipse cx="372" cy="330" rx="150" ry="13" fill="#000" opacity="0.22" /><ellipse cx="372" cy="168" rx="168" ry="42" fill="#2c3d60" stroke="#24324f" strokeWidth="5" /><ellipse cx="372" cy="176" rx="154" ry="33" fill={soup} />{[[290, 180], [452, 178], [372, 198], [330, 160], [420, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="#fff" opacity="0.45" />)}
        </g>
        {idle.filter(i => inPot.includes(i)).map(thing)}
        <g style={{ pointerEvents: 'none' }}><path d="M 204 170 Q 372 246 540 170 V 270 Q 540 328 462 328 H 282 Q 204 328 204 270 Z" fill="url(#ssPot)" stroke="#24324f" strokeWidth="5" strokeLinejoin="round" /><path d="M 204 170 Q 372 246 540 170" fill="none" stroke="#b9cbe8" strokeWidth="8" strokeLinecap="round" /><path d="M 204 220 Q 168 218 170 244 Q 172 266 204 262 M 540 220 Q 576 218 574 244 Q 572 266 540 262" fill="none" stroke="#24324f" strokeWidth="13" strokeLinecap="round" /><path d="M 238 234 Q 238 282 262 302" fill="none" stroke="#dbe7f9" strokeWidth="9" strokeLinecap="round" opacity="0.6" /></g>
        <rect id="pot" x="364" y="196" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {idle.filter(i => !inPot.includes(i)).map(thing)}{drag && thing(drag.i)}
      </svg>
    </Panel>
  );
}
