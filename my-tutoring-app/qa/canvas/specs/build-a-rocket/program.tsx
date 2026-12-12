function Display({ params, lumina }) {
  // Build a rocket (preschool, age 3): the piece with the same shape. One piece of a rocket is gone and a dark hole shows
  // where it was. Two or three pieces lie below. The child drags one to the rocket and it sits over the hole: one of
  // another shape leaves dark showing or sticks out. Any piece goes on, and a piece can be swapped.
  // params.gone: 'circle' (the window) | 'triangle' (the nose) | 'rectangle' (the middle) | 'fin' (a triangle on its side).
  // params.pieces: 2-3 of 'circle' | 'triangle' | 'rectangle' | 'square' | 'fin', left to right. params.colours: one each.
  const W = 680, H = 470, RX = 340;
  const gone = params.gone || 'circle', pieces = (Array.isArray(params.pieces) && params.pieces.length ? params.pieces : ['circle', 'triangle']).slice(0, 3);
  const SHAPE = { circle: 'M -40 0 A 40 40 0 1 1 40 0 A 40 40 0 1 1 -40 0 Z', triangle: 'M 0 -46 L 60 42 H -60 Z', rectangle: 'M -60 -34 H 60 V 34 H -60 Z', square: 'M -40 -40 H 40 V 40 H -40 Z', fin: 'M -34 -46 L 42 44 H -34 Z' };
  const COL = { red: ['#f87171', '#991b1b'], blue: ['#60a5fa', '#1e40af'], yellow: ['#fcd34d', '#92400e'], green: ['#4ade80', '#166534'], white: ['#f1f5f9', '#475569'] };
  const colours = Array.isArray(params.colours) ? params.colours : ['blue', 'red', 'yellow'];
  const HOLE = { circle: { x: RX, y: 130 }, triangle: { x: RX, y: 52 }, rectangle: { x: RX, y: 222 }, fin: { x: RX + 94, y: 248 } }[gone];
  const [on, setOn] = useState(-1);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(on >= 0 && pieces[on] === gone); lumina.scene({ holeInTheRocket: { circle: 'where the window goes', triangle: 'at the nose', rectangle: 'in the middle', fin: 'where the fin goes' }[gone], pieceOnIt: on < 0 ? 'none yet' : `a ${colours[on]} ${pieces[on] === 'fin' ? 'triangle on its side' : pieces[on]}`, piecesBelow: pieces.filter((_, i) => i !== on).map(p => (p === 'fin' ? 'triangle on its side' : p)) }); }, [on]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setOn(o => (p.y < 326 ? i : o === i ? -1 : o)); };
  const solid = (s, c, at) => <g transform={`translate(${at.x} ${at.y})`}><path d={SHAPE[s]} fill={COL[c][0]} stroke={COL[c][1]} strokeWidth="4" strokeLinejoin="round" /><path d={SHAPE[s]} fill="url(#brShine)" /></g>;
  const hole = s => <g transform={`translate(${HOLE.x} ${HOLE.y})`}><path d={SHAPE[s]} fill="#111a33" stroke="#fff" strokeWidth="3.5" strokeDasharray="8 7" strokeLinejoin="round" /></g>;
  const part = (s, c, at) => (gone === s ? hole(s) : solid(s, c, at));
  const piece = i => { const held = drag && drag.i === i, p = held ? drag : on === i ? HOLE : { x: W / 2 + (i - (pieces.length - 1) / 2) * 190, y: 402 }; return <g key={i} id={'piece-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><rect x="-62" y="-50" width="124" height="100" fill="transparent" />{held && <path d={SHAPE[pieces[i]]} transform="translate(7 12)" fill="#000" opacity="0.28" />}{solid(pieces[i], colours[i], { x: 0, y: 0 })}</g>; };
  const all = pieces.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="brSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b1f4b" /><stop offset="1" stopColor="#5b5aa8" /></linearGradient><linearGradient id="brShine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.16" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#brSky)" />{Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 167) % 664 + 8} cy={(i * 59) % 270 + 12} r={1.6 + (i % 3)} fill="#fff" opacity="0.85" />)}
          <circle cx="104" cy="92" r="46" fill="#f3ead2" /><circle cx="90" cy="80" r="9" fill="#d8cba6" /><circle cx="118" cy="104" r="13" fill="#d8cba6" /><circle cx="112" cy="70" r="5" fill="#d8cba6" /><g transform="translate(570 108)"><circle r="32" fill="#f59e6b" /><path d="M -30 -8 Q 0 2 30 -10 M -31 8 Q 0 18 30 6" fill="none" stroke="#d9743c" strokeWidth="6" /><ellipse rx="56" ry="13" fill="none" stroke="#fde68a" strokeWidth="6" transform="rotate(-14)" /></g>
          <path d={`M 0 322 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#9aa6c4" /><path d={`M 0 322 H ${W}`} stroke="#dbe3f4" strokeWidth="7" /><rect x="222" y="304" width="236" height="20" rx="6" fill="#475569" />
          {/* the rocket: nose, upper body with the window, middle, tail with two fins */}
          <path d="M 306 288 H 374 L 388 308 H 292 Z" fill="#64748b" stroke="#1e293b" strokeWidth="3.5" />
          {gone !== 'triangle' && solid('triangle', 'red', { x: RX, y: 52 })}<rect x="280" y="94" width="120" height="94" fill="#f1f5f9" stroke="#475569" strokeWidth="4" /><rect x="280" y="94" width="120" height="94" fill="url(#brShine)" />
          {gone !== 'circle' && solid('circle', 'blue', { x: RX, y: 141 })}{gone !== 'rectangle' && solid('rectangle', 'yellow', { x: RX, y: 222 })}<rect x="280" y="256" width="120" height="34" fill="#f1f5f9" stroke="#475569" strokeWidth="4" /><g transform={`translate(${RX - 94} 248) scale(-1 1)`}><path d={SHAPE.fin} fill="#f87171" stroke="#991b1b" strokeWidth="4" strokeLinejoin="round" /></g>{gone !== 'fin' && solid('fin', 'red', { x: RX + 94, y: 248 })}{hole(gone)}
        </g>
        <rect id="hole" x={HOLE.x - 8} y={HOLE.y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(piece)}{drag && piece(drag.i)}
      </svg>
    </Panel>
  );
}
