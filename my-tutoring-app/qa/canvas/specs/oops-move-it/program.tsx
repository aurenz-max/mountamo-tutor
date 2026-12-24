function Display({ params, lumina }) {
  // Oops, move it! (preschool, age 3): change what is wrong, leave what is right. A pond, a tree with a nest and a bed. A
  // fish, a bird and a teddy are in them already, and one, two or all three are in a silly place. The child drags a thing
  // to another place and it stays there, silly or not.
  // params.at: where each starts, { fish, bird, teddy }, each 'pond' | 'nest' | 'bed'.
  // It stands in the kit's Art.Scene meadow (no birds or butterfly); a thing let go pops in with a splash, leaves or dust
  // by the place it lands in, silly or not.
  const W = 680, H = 460, WHO = ['fish', 'bird', 'teddy'], HOME = { fish: 'pond', bird: 'nest', teddy: 'bed' };
  const PLACE = { pond: { x: 122, y: 362 }, nest: { x: 332, y: 142 }, bed: { x: 548, y: 284 } };
  const [at, setAt] = useState(() => Object.fromEntries(WHO.map(w => [w, (params.at || {})[w] || HOME[w]])));
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, w: null });
  const svgRef = useRef(null);
  const SAY = { pond: 'in the pond', nest: 'in the nest', bed: 'in the bed' };

  useEffect(() => { lumina.goal(WHO.every(w => at[w] === HOME[w])); lumina.scene(Object.fromEntries(WHO.map(w => [w, SAY[at[w]]]))); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (w, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ w, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), w = drag.w; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = Object.keys(PLACE).reduce((a, k) => (Math.hypot(p.x - PLACE[k].x, p.y - PLACE[k].y) < Math.hypot(p.x - PLACE[a].x, p.y - PLACE[a].y) ? k : a), 'pond'); setAt(a => ({ ...a, [w]: to })); setLands(l => ({ n: l.n + 1, w })); };
  const PIC = { fish: '🐟', bird: '🐦', teddy: '🧸' };
  const spot = w => { const same = WHO.filter(v => at[v] === at[w]), k = same.indexOf(w), p = PLACE[at[w]]; return { x: p.x + (k - (same.length - 1) / 2) * 84, y: p.y }; };
  const thing = w => { const held = drag && drag.w === w, p = held ? drag : spot(w); return <g key={w} id={'thing-' + WHO.indexOf(w)} onPointerDown={e => grab(w, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><circle r="46" fill="transparent" /><Art.Bounce play={!held && lands.w === w ? lands.n : null} kind="pop-in"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="84">{PIC[w]}</Drawn></Art.Bounce></g>; };
  const inn = k => WHO.filter(w => at[w] === k && !(drag && drag.w === w));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="omLeaf" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#86cf63" /><stop offset="1" stopColor="#3a8a3c" /></radialGradient><linearGradient id="omWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7ed0f2" /><stop offset="1" stopColor="#2f8fc4" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={250} life={false} sun={{ x: 72, y: 62 }}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the tree */}<Art.Shadow x={334} y={402} w={180} /><path d="M 306 400 Q 320 330 308 240 H 358 Q 348 330 366 400 Z" fill="#8a5426" stroke="#ffb16e" strokeWidth="3.5" /><path d="M 306 400 Q 320 330 308 240 H 358 Q 348 330 366 400 Z" fill={Art.fill.cylinder} /><g fill="url(#omLeaf)" stroke="#2c6b2e" strokeWidth="3"><circle cx="238" cy="186" r="62" /><circle cx="428" cy="186" r="62" /><circle cx="276" cy="112" r="66" /><circle cx="392" cy="108" r="66" /><circle cx="334" cy="206" r="72" /></g><g fill={Art.fill.sheen} opacity="0.5"><circle cx="238" cy="186" r="62" /><circle cx="428" cy="186" r="62" /><circle cx="276" cy="112" r="66" /><circle cx="392" cy="108" r="66" /></g><circle cx="334" cy="140" r="76" fill="#4fa04a" />
          <path d="M 262 152 Q 332 136 402 152 L 396 172 H 268 Z" fill="#5c3a17" />
          {/* the bed */}<Art.Shadow x={548} y={404} w={270} /><rect x="434" y="222" width="24" height="180" rx="9" fill="#a8682f" stroke="#ffb26e" strokeWidth="3.5" /><rect x="434" y="222" width="24" height="180" rx="9" fill={Art.fill.cylinder} /><rect x="642" y="276" width="22" height="126" rx="9" fill="#a8682f" stroke="#ffb26e" strokeWidth="3.5" /><rect x="642" y="276" width="22" height="126" rx="9" fill={Art.fill.cylinder} /><rect x="456" y="306" width="188" height="66" fill="#c98343" stroke="#ffb36e" strokeWidth="3.5" /><rect x="456" y="306" width="188" height="66" fill={Art.fill.wood} opacity="0.6" /><rect x="456" y="284" width="188" height="32" rx="12" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><ellipse cx="486" cy="276" rx="32" ry="17" fill="#e0e7ff" stroke="#94a3b8" strokeWidth="3" />
          {/* the pond */}<ellipse cx="122" cy="386" rx="116" ry="50" fill="#9a7a45" /><ellipse cx="122" cy="384" rx="104" ry="42" fill="url(#omWater)" /><ellipse cx="122" cy="384" rx="104" ry="42" fill={Art.fill.water} opacity="0.5" />
        </g>
        {inn('pond').map(thing)}{inn('nest').map(thing)}{inn('bed').map(thing)}
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 24 396 Q 122 376 220 396 Q 206 426 122 426 Q 38 426 24 396 Z" fill="#5ab6e0" opacity="0.6" /><path d="M 44 406 q 14 -8 28 0 t 28 0 M 136 412 q 14 -8 28 0 t 28 0" fill="none" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />
          <path d="M 254 160 Q 332 180 410 160 Q 404 214 332 216 Q 260 214 254 160 Z" fill="#b98545" stroke="#ffbe6e" strokeWidth="4" strokeLinejoin="round" /><path d="M 266 176 L 320 206 M 300 172 L 366 208 M 398 176 L 340 206 M 360 172 L 296 206 M 264 188 H 400" stroke="#5c3a17" strokeWidth="3" opacity="0.65" />
          <path d="M 458 322 Q 500 304 540 316 Q 592 328 642 312 V 366 H 458 Z" fill="#f472b6" stroke="#ff6eba" strokeWidth="3.5" strokeLinejoin="round" />{[[490, 344], [544, 346], [600, 344]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#fce7f3" />)}
        </g>
        {Object.keys(PLACE).map(k => <rect key={k} id={'place-' + Object.keys(PLACE).indexOf(k)} x={PLACE[k].x - 8} y={PLACE[k].y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {drag && thing(drag.w)}
        {lands.w && !(drag && drag.w === lands.w) && <Art.Burst x={spot(lands.w).x} y={spot(lands.w).y + 20} kind={{ pond: 'splash', nest: 'leaves', bed: 'dust' }[at[lands.w]]} play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
