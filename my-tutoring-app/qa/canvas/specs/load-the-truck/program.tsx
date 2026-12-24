function Display({ params, lumina }) {
  // Load the truck (ready for kindergarten): listen to a description with two parts, such as big and red, and find what fits
  // all of it. Boxes of two sizes, three colours, plain or striped, stand on the ground. The child drags them onto the truck.
  // params.boxes: 4 or 5 of { size: 'big' | 'small', color: 'red' | 'blue' | 'yellow', stripes: true | false }.
  // params.want: the numbers of the boxes that fit, from 0.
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
      <rect x="-40" y={s / 2 - 80} width="80" height="84" fill="#fff" fillOpacity="0.001" />{k < 0 && !held && <ellipse cx="5" cy={s / 2 + 1} rx={s * 0.6} ry="7" fill="#000" opacity="0.25" />}
      <path d={`M ${-s / 2} ${-s / 2} l 11 -11 h ${s} l -11 11 Z`} fill={c} stroke={Art.line(c)} strokeWidth="2.5" strokeLinejoin="round" /><path d={`M ${-s / 2} ${-s / 2} l 11 -11 h ${s} l -11 11 Z`} fill="#fff" opacity="0.4" /><path d={`M ${s / 2} ${-s / 2} l 11 -11 v ${s} l -11 11 Z`} fill={d} stroke={Art.line(d)} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x={-s / 2} y={-s / 2} width={s} height={s} fill={c} stroke={Art.line(c)} strokeWidth="3" />{b.stripes && [0.18, 0.5, 0.82].map(t => <rect key={t} x={-s / 2 + s * t - s * 0.07} y={-s / 2 + 2} width={s * 0.14} height={s - 4} fill="#fff" opacity="0.92" />)}
    </g>;
  };
  const wheel = x => <g key={x} transform={`translate(${x} 276)`}><circle r="32" fill="#1f2937" /><circle r="18" fill="#cbd5e1" stroke="#64748b" strokeWidth="3" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={Math.cos(a * 0.01745) * 10} cy={Math.sin(a * 0.01745) * 10} r="2.6" fill="#475569" />)}</g>;
  const all = boxes.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="ltSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="ltCab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#122d1f" /></linearGradient><clipPath id="ltView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#ltView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#ltSky)" /><path d="M 0 190 Q 170 150 340 180 T 680 168 V 470 H 0 Z" fill="#153423" />
            <rect y="268" width="680" height="62" fill="#1d2a41" /><path d="M 0 320 H 680" stroke="#fff" strokeWidth="4" strokeDasharray="34 26" opacity="0.7" /><rect y="330" width="680" height="140" fill="#5d412a" /><path d="M 0 330 H 680" stroke="#9a948a" strokeWidth="7" />
            <ellipse cx="338" cy="308" rx="312" ry="9" fill="#000" opacity="0.25" />
            <path d="M 516 96 H 590 Q 610 98 618 118 L 640 176 Q 652 182 652 196 V 262 H 516 Z" fill="url(#ltCab)" stroke="#14532d" strokeWidth="4" strokeLinejoin="round" /><path d="M 532 112 H 586 Q 598 114 604 128 L 620 172 H 532 Z" fill="#e0f2fe" stroke="#6ec5ff" strokeWidth="3.5" strokeLinejoin="round" /><path d="M 532 190 V 250 M 544 206 h 18" stroke="#14532d" strokeWidth="3.5" strokeLinecap="round" /><circle cx="642" cy="224" r="9" fill="#fef9c3" stroke="#fff36e" strokeWidth="2.5" />
            <path d="M 26 224 L 38 212 H 516 L 508 224 Z" fill="#cbd5e1" stroke="#cbd5e1" strokeWidth="3" strokeLinejoin="round" /><rect x="26" y="224" width="490" height="28" rx="4" fill="#94a3b8" stroke="#6eaaff" strokeWidth="3" />{[60, 160, 260, 360, 460].map(x => <circle key={x} cx={x} cy="238" r="4" fill="#475569" />)}{[112, 210, 572].map(wheel)}
          </g>
          <rect id="bed" x="262" y="150" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {all.filter(i => !(drag && drag.i === i)).map(box)}{drag && box(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
