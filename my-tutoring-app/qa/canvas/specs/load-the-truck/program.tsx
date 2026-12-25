function Display({ params, lumina }) {
  // Load the truck (ready for kindergarten): listen to a description with two parts, such as big and red, and find what fits
  // all of it. Boxes of two sizes, three colours, plain or striped, stand on the ground. The child drags them onto the truck.
  // params.boxes: 4 or 5 of { size: 'big' | 'small', color: 'red' | 'blue' | 'yellow', stripes: true | false }.
  // params.want: the numbers of the boxes that fit, from 0.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  // ---------- drawn parts (the night look) ----------
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );

  const PIC = { 'pine-tree': [0.819, 1.300] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 470, COL = { red: ['#ef4444', '#991b1b'], blue: ['#3b82f6', '#1e3a8a'], yellow: ['#facc15', '#a16207'] };
  const boxes = (Array.isArray(params.boxes) ? params.boxes : [{ size: 'big', color: 'red' }, { size: 'small', color: 'red' }, { size: 'big', color: 'blue' }, { size: 'small', color: 'blue' }]).filter(b => b && COL[b.color]).slice(0, 5), want = (Array.isArray(params.want) ? params.want : [0]).map(Number);
  const [on, setOn] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const name = b => `${b.size} ${b.color} box${b.stripes ? ' with stripes' : ''}`;
  useEffect(() => { lumina.goal(boxes.every((_, i) => on.includes(i) === want.includes(i))); lumina.scene({ onTheTruck: on.map(i => name(boxes[i])), onTheGround: boxes.filter((_, i) => !on.includes(i)).map(name) }); }, [on]);

  const side = b => (b.size === 'big' ? 96 : 60);
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i, there = p.y < 290; setDrag(null); playSound(there ? 'boing' : 'pop');
    setOn(s => (there ? (s.includes(i) ? s : [...s, i]) : s.filter(x => x !== i)));
  };
  const box = i => {
    const b = boxes[i], s = side(b), held = drag && drag.i === i, k = on.indexOf(i), [c, d] = COL[b.color], gap = 98;
    const p = held ? drag : k >= 0 ? { x: 88 + k * gap, y: 224 - s / 2 } : { x: 340 + (i - (boxes.length - 1) / 2) * 130, y: 436 - s / 2 };
    return <g key={i} id={'box-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>
      <rect x="-40" y={s / 2 - 80} width="80" height="84" fill="#fff" fillOpacity="0.001" />{k < 0 && !held && <Art.Shadow x={6} y={s / 2 + 1} w={s * 1.35} />}
      <path d={`M ${-s / 2} ${-s / 2} l 11 -11 h ${s} l -11 11 Z`} fill={c} stroke={Art.line(c)} strokeWidth="2.5" strokeLinejoin="round" /><path d={`M ${-s / 2} ${-s / 2} l 11 -11 h ${s} l -11 11 Z`} fill="#fff" opacity="0.4" /><path d={`M ${s / 2} ${-s / 2} l 11 -11 v ${s} l -11 11 Z`} fill={d} stroke={Art.line(d)} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} fill={c} stroke={Art.line(c)} strokeWidth="3" />{b.stripes && [0.18, 0.5, 0.82].map(t => <rect key={t} x={-s / 2 + s * t - s * 0.07} y={-s / 2 + 2} width={s * 0.14} height={s - 4} fill="#fff" opacity="0.92" />)}<rect x={-s / 2} y={-s / 2} width={s} height={s} fill="url(#ltLight)" /><path d={`M ${-s / 2 + 2} ${s / 2 - 3} V ${-s / 2 + 2} H ${s / 2 - 2}`} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" />
    </g>;
  };
  const all = boxes.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <defs><linearGradient id="ltLight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.26" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.26" /></linearGradient><clipPath id="ltView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#ltView)">
          <g style={{ pointerEvents: 'none' }}>
            {night(W, H, 262, 22)}{[[60, 74], [196, 58], [330, 66], [452, 54]].map(([x, w]) => <g key={x}>{pic('pine-tree', '🌲', x, 262, w)}</g>)}
            <rect y="258" width="680" height="72" fill="#1d2637" /><rect y="258" width="680" height="72" fill={Art.fill.shade} opacity="0.6" /><path d="M 0 259 H 680" stroke="#4b5a78" strokeWidth="2.5" /><path d="M 0 319 H 680" stroke="#f1f5f9" strokeWidth="4" strokeDasharray="34 26" opacity="0.6" />
            <rect y="330" width="680" height="140" fill="#333b4d" /><rect y="330" width="680" height="140" fill={Art.fill.shade} opacity="0.7" /><path d="M 170 338 L 130 470 M 340 338 V 470 M 510 338 L 550 470 M 0 398 H 680" stroke="#1f2636" strokeWidth="2" /><rect y="326" width="680" height="9" fill="#8794ab" /><rect y="326" width="680" height="3" fill="#dbe4f2" />
            <ellipse cx="338" cy="308" rx="312" ry="9" fill="#000" opacity="0.25" />
            {/* the kit's flatbed and its green cab, standing on one spot */}
            <Machine part="loader/flatbed" x={526} y={298} s={60} /><Machine part="loader/flat-cab-green" x={526} y={298} s={60} /><Machine part="loader/wheel" pin="hub" x={568} y={278} s={62} />
            <Art.Glow x={650} y={256} r={26} color="#fff3b0" />
          </g>
          <rect id="bed" x="262" y="150" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {all.filter(i => !(drag && drag.i === i)).map(box)}{drag && box(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
