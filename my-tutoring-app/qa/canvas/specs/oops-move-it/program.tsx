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
        <defs><clipPath id="omRim"><path d="M 220 168 Q 332 196 444 168 V 240 H 220 Z" /></clipPath><clipPath id="omQuilt"><path d="M 456 324 Q 500 306 540 317 Q 592 329 644 314 V 370 H 456 Z" /></clipPath></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={250} life={false} sun={{ x: 72, y: 62 }}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the tree, with a shaded hollow that the nest sits in */}<Art.Tree x={334} y={404} s={1.9} sway={false} /><ellipse cx="334" cy="142" rx="98" ry="82" fill="#071d12" opacity="0.5" filter={Art.filter.soft} /><Art.Prop kind="nest" x={332} y={222} w={184} />
          {/* the bed */}<Art.Shadow x={548} y={404} w={270} />{[[434, 222, 24, 180], [642, 276, 22, 126]].map(([x, y, w, h]) => <g key={x}><rect x={x} y={y} width={w} height={h} rx="7" fill="#a5642b" /><rect x={x} y={y} width={w} height={h} rx="7" fill={Art.fill.cylinder} stroke="#e8b070" strokeOpacity="0.7" strokeWidth="2" /><circle cx={x + w / 2} cy={y - 5} r={w * 0.55} fill="#b8743a" /><circle cx={x + w / 2} cy={y - 5} r={w * 0.55} fill={Art.fill.sheen} /></g>)}<rect x="456" y="306" width="188" height="70" fill="#a5642b" /><rect x="456" y="306" width="188" height="70" fill={Art.fill.shade} /><rect x="456" y="284" width="188" height="34" rx="12" fill="#e6ecf7" /><rect x="456" y="284" width="188" height="34" rx="12" fill={Art.fill.shade} /><rect x="455" y="258" width="66" height="34" rx="15" fill="#f1f5ff" /><rect x="455" y="258" width="66" height="34" rx="15" fill={Art.fill.sheen} opacity="0.7" /><path d="M 466 270 q 8 5 6 14 M 508 268 q -7 6 -4 15" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          {/* the pond */}<ellipse cx="122" cy="391" rx="120" ry="52" fill="#020617" opacity="0.4" filter={Art.filter.soft} /><ellipse cx="122" cy="386" rx="116" ry="50" fill="#7c5a34" /><ellipse cx="122" cy="386" rx="116" ry="50" fill={Art.fill.shade} /><ellipse cx="122" cy="385" rx="105" ry="43" fill="#075985" /><ellipse cx="122" cy="388" rx="105" ry="40" fill={Art.fill.water} /><path d="M 30 368 Q 66 348 128 346" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        {inn('pond').map(thing)}{inn('nest').map(thing)}{inn('bed').map(thing)}
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 19 396 Q 122 376 225 396 Q 208 428 122 428 Q 36 428 19 396 Z" fill="#1c86c0" opacity="0.6" />{[[84, 408, 30], [166, 412, 26], [122, 398, 40]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.2} fill="none" stroke="#e0f2fe" strokeOpacity="0.55" strokeWidth="2.5" />)}
          <g clipPath="url(#omRim)"><Art.Prop kind="nest" x={332} y={222} w={184} /></g>
          <g clipPath="url(#omQuilt)"><rect x="450" y="300" width="200" height="74" fill="#d9478f" />{Array.from({ length: 7 }, (_, i) => [0, 1, 2].map(k => ((i + k) % 2 ? <rect key={i + '-' + k} x={456 + i * 28} y={300 + k * 26} width="28" height="26" fill="#f7a8cf" /> : null)))}<rect x="450" y="300" width="200" height="74" fill={Art.fill.shade} /></g><path d="M 456 324 Q 500 306 540 317 Q 592 329 644 314" fill="none" stroke="#ffd3e8" strokeWidth="5" strokeLinecap="round" />
        </g>
        {Object.keys(PLACE).map(k => <rect key={k} id={'place-' + Object.keys(PLACE).indexOf(k)} x={PLACE[k].x - 8} y={PLACE[k].y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {drag && thing(drag.w)}
        {lands.w && !(drag && drag.w === lands.w) && <Art.Burst x={spot(lands.w).x} y={spot(lands.w).y + 20} kind={{ pond: 'splash', nest: 'leaves', bed: 'dust' }[at[lands.w]]} play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
