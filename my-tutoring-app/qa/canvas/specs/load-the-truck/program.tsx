function Display({ params, lumina }) {
  // Load the truck (ready for kindergarten): listen to a description with two parts, such as big and red, and find what fits
  // all of it. Boxes of two sizes, three colours, plain or striped, stand on the ground. The child drags them onto the truck.
  // params.boxes: 4 or 5 of { size: 'big' | 'small', color: 'red' | 'blue' | 'yellow', stripes: true | false }.
  // params.want: the numbers of the boxes that fit, from 0.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );
  // A lorry's cab facing right: raked windscreen, door, lamp and bumper. (x, y) is its top left corner.
  const cab = (x, y, w, h, color = '#2563eb') => (
    <g transform={`translate(${x} ${y})`}>
      {paint(color, <path d={`M 0 ${h} V 6 Q 0 0 6 0 H ${w * 0.62} Q ${w * 0.7} 0 ${w * 0.74} 5 L ${w * 0.88} ${h * 0.46} L ${w * 0.96} ${h * 0.52} Q ${w} ${h * 0.55} ${w} ${h * 0.62} V ${h} Z`} />)}
      <path d={`M ${w * 0.2} ${h * 0.46} V ${h * 0.14} H ${w * 0.6} Q ${w * 0.65} ${h * 0.14} ${w * 0.67} ${h * 0.18} L ${w * 0.78} ${h * 0.46} Z`} fill="#17466b" stroke="#a5dcff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M ${w * 0.27} ${h * 0.42} L ${w * 0.4} ${h * 0.18} H ${w * 0.5} L ${w * 0.37} ${h * 0.42} Z`} fill="#e0f2fe" opacity="0.45" />
      <path d={`M ${w * 0.16} ${h * 0.1} V ${h * 0.92} M ${w * 0.56} ${h * 0.46} V ${h * 0.92}`} stroke="#0b1224" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <rect x={w * 0.4} y={h * 0.55} width={w * 0.11} height={Math.max(1.6, h * 0.045)} rx="1" fill="#e2e8f0" />
      <circle cx={w * 0.92} cy={h * 0.7} r={h * 0.075} fill="#fff3b0" stroke="#fde68a" strokeWidth="1" />
      <rect x={w * 0.8} y={h * 0.88} width={w * 0.26} height={h * 0.12} rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />
    </g>
  );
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
            <rect x="40" y="250" width="560" height="12" rx="3" fill="#475a7d" stroke="#8ea3c7" strokeWidth="1.4" />{cab(514, 92, 138, 172, '#1f8a55')}<rect x="505" y="118" width="8" height="106" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" /><Art.Glow x={650} y={212} r={30} color="#fff3b0" />
            <path d="M 26 224 L 38 210 H 508 L 508 224 Z" fill="#a9692f" stroke="#f0b574" strokeWidth="1.6" strokeLinejoin="round" />{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M ${70 + i * 41} 211 l -8 12`} stroke="#5b330f" strokeWidth="1.6" />)}
            {paint('#64748b', <rect x="24" y="224" width="490" height="26" rx="3" />)}{Array.from({ length: 9 }, (_, i) => <rect key={i} x={44 + i * 54} y="231" width="20" height="8" rx="2" fill={i % 2 ? '#dc2626' : '#f1f5f9'} opacity="0.85" />)}
            {[112, 210, 572].map(x => <path key={x} d={`M ${x - 40} 270 A 40 40 0 0 1 ${x + 40} 270`} fill="none" stroke="#0b1224" strokeWidth="9" />)}{[112, 210, 572].map(x => tyre(x, 276, 32, x))}
          </g>
          <rect id="bed" x="262" y="150" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {all.filter(i => !(drag && drag.i === i)).map(box)}{drag && box(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
