function Display({ params, lumina }) {
  // Silly soup (preschool, age 4): a word that names a whole kind of thing. Four or five things lie on the table and the
  // cook says what goes in the pot: only food, only fruit, only things we wear. The child drags things into the pot,
  // where they float in sight, whatever they are, and can take them out again.
  // params.things: 4-5 of { pic: an emoji, name, goes: true when it belongs in }, left to right. params.cook: a Buddy kind.
  // params.soup: the soup's colour. It stands in the kit's Art.Scene (a kitchen); a thing dropped in the pot splashes and
  // one put on the table puffs dust, whatever the thing is.
  const W = 680, H = 460, things = (Array.isArray(params.things) && params.things.length ? params.things : [{ pic: '🥕', name: 'carrot', goes: true }, { pic: '👟', name: 'shoe' }]).slice(0, 5);
  const [inPot, setInPot] = useState([]);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, pot: false });
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(things.every((t, i) => !!t.goes === inPot.includes(i))); lumina.scene({ inThePot: inPot.map(i => things[i].name), onTheTable: things.filter((_, i) => !inPot.includes(i)).map(t => t.name) }); }, [inPot]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.y < 318 && Math.abs(p.x - 372) < 200; if (to && !inPot.includes(i)) playSound('splash'); setLand(l => ({ n: l.n + 1, x: to ? 372 : p.x, y: to ? 170 : 430, pot: to })); setInPot(v => (to ? [...v.filter(k => k !== i), i] : v.filter(k => k !== i))); };
  const spot = i => { const k = inPot.indexOf(i); return k < 0 ? { x: W / 2 + (i - (things.length - 1) / 2) * 128, y: 402 } : { x: 372 + (k - (inPot.length - 1) / 2) * 64, y: 156 + (k % 2 ? 9 : 0) }; };
  const thing = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><circle r="40" fill="transparent" />{!held && !inPot.includes(i) && <Art.Shadow x={0} y={34} w={70} />}<Drawn textAnchor="middle" dominantBaseline="central" fontSize="66">{things[i].pic}</Drawn></g>; };
  const idle = things.map((_, i) => i).filter(i => !drag || drag.i !== i), soup = params.soup || '#f59e0b';

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="ssPot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5d78a8" /><stop offset="0.35" stopColor="#8fa9d4" /><stop offset="1" stopColor="#36496f" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="kitchen" ground={318} window={{ x: 404, y: 18, w: 120, h: 90 }}>
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 566 58 H 668" stroke="#8a5426" strokeWidth="8" strokeLinecap="round" /><path d="M 590 62 V 92 M 640 62 V 92" stroke="#64748b" strokeWidth="5" /><ellipse cx="590" cy="112" rx="17" ry="21" fill="#94a3b8" stroke="#6eaaff" strokeWidth="3" /><path d="M 622 94 H 658 V 118 Q 640 136 622 118 Z" fill="#94a3b8" stroke="#6eaaff" strokeWidth="3" />
          {/* the cook */}<Buddy kind={params.cook || 'bear'} x={98} y={326} size={1.06} mood="calm" act={inPot.length ? 'nod' : null} actKey={inPot.length} /><g transform="translate(98 176)"><path d="M -32 0 V -22 Q -58 -28 -46 -50 Q -32 -66 -14 -54 Q 0 -74 16 -54 Q 36 -66 47 -48 Q 56 -28 32 -22 V 0 Q 0 9 -32 0 Z" fill="#fff" stroke="#94a3b8" strokeWidth="3.5" strokeLinejoin="round" /><path d="M -32 -14 Q 0 -6 32 -14" fill="none" stroke="#cbd5e1" strokeWidth="3" /></g>
          <path d={`M 0 318 H ${W} V ${H} H 0 Z`} fill={Art.fill.woodLight} /><path d={`M 0 318 H ${W}`} stroke="#8a5426" strokeWidth="6" />
          {/* the pot, its back rim and the soup */}<Art.Shadow x={372} y={330} w={320} /><ellipse cx="372" cy="168" rx="168" ry="42" fill="#2c3d60" stroke="#6e9dff" strokeWidth="5" /><ellipse cx="372" cy="176" rx="154" ry="33" fill={soup} />{[[290, 180], [452, 178], [372, 198], [330, 160], [420, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="#fff" opacity="0.45" />)}
        </g>
        {idle.filter(i => inPot.includes(i)).map(thing)}
        <g style={{ pointerEvents: 'none' }}><path d="M 204 170 Q 372 246 540 170 V 270 Q 540 328 462 328 H 282 Q 204 328 204 270 Z" fill="url(#ssPot)" stroke="#24324f" strokeWidth="5" strokeLinejoin="round" /><path d="M 204 170 Q 372 246 540 170" fill="none" stroke="#b9cbe8" strokeWidth="8" strokeLinecap="round" /><path d="M 204 220 Q 168 218 170 244 Q 172 266 204 262 M 540 220 Q 576 218 574 244 Q 572 266 540 262" fill="none" stroke="#24324f" strokeWidth="13" strokeLinecap="round" /><path d="M 238 234 Q 238 282 262 302" fill="none" stroke="#dbe7f9" strokeWidth="9" strokeLinecap="round" opacity="0.6" /></g>
        <rect id="pot" x="364" y="196" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {idle.filter(i => !inPot.includes(i)).map(thing)}{drag && thing(drag.i)}
        <Art.Burst x={land.x} y={land.y} kind={land.pot ? 'splash' : 'dust'} color={land.pot ? soup : undefined} play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
