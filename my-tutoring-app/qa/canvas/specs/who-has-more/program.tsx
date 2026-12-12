function Display({ params, lumina }) {
  // Who has more (preschool, age 4). Two teddies each have some blocks. The child pins a ribbon on the teddy with more, or
  // lays it on the cushion between them when both have the same many. The ribbon stays wherever it is put. Blocks differ in
  // size, so the bigger pile to look at is not always more.
  // params.left / params.right: { n: 1-5, size: 'big' | 'small', colour }.
  const W = 680, H = 450;
  const side = (s, d) => ({ n: Math.max(1, Math.min(5, Number(s && s.n) || d)), size: s && s.size === 'big' ? 50 : 34, colour: (s && s.colour) || '#3b82f6', big: !!(s && s.size === 'big') });
  const L = side(params.left, 4), R = side(params.right, 1);
  const more = L.n > R.n ? 'left' : R.n > L.n ? 'right' : 'middle';
  const PLACE = { left: { x: 170, y: 158 }, right: { x: 510, y: 158 }, middle: { x: 340, y: 222 } }, HOME = { x: 340, y: 388 };
  const [at, setAt] = useState(null);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at === more);
    lumina.scene({ leftTeddyHas: `${L.n} ${L.big ? 'big' : 'small'} blocks`, rightTeddyHas: `${R.n} ${R.big ? 'big' : 'small'} blocks`, ribbonIsOn: at === null ? 'the table' : at === 'middle' ? 'the cushion between them' : `the ${at} teddy` });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e);
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    setAt(p.x < 262 ? 'left' : p.x > 418 ? 'right' : p.y < 310 ? 'middle' : null);
  };

  // Where blocks lie on a mat, loosely, never on top of each other.
  const LIE = { 1: [[0, 0]], 2: [[-34, 4], [34, -4]], 3: [[-60, 6], [0, -8], [60, 6]], 4: [[-62, -18], [8, -22], [-28, 26], [56, 22]], 5: [[-68, -18], [0, -24], [66, -16], [-34, 26], [36, 26]] };
  const block = (b, i, [x, y]) => { const s = b.size / 2, d = b.size * 0.22; return <g key={i} transform={`translate(${x} ${y})`} stroke="#1e293b" strokeOpacity="0.55" strokeWidth="2" strokeLinejoin="round"><ellipse cy={s + 2} rx={s * 1.2} ry="5" fill="#000" opacity="0.25" stroke="none" /><path d={`M ${-s} ${-s} l ${d} ${-d} h ${b.size} l ${-d} ${d} Z`} fill={b.colour} /><path d={`M ${-s} ${-s} l ${d} ${-d} h ${b.size} l ${-d} ${d} Z`} fill="#fff" opacity="0.4" /><path d={`M ${s} ${-s} l ${d} ${-d} v ${b.size} l ${-d} ${d} Z`} fill={b.colour} /><path d={`M ${s} ${-s} l ${d} ${-d} v ${b.size} l ${-d} ${d} Z`} fill="#000" opacity="0.3" /><rect x={-s} y={-s} width={b.size} height={b.size} fill={b.colour} /><circle r={s * 0.42} fill="#fff" opacity="0.35" stroke="none" /></g>; };
  const p = drag || (at ? PLACE[at] : HOME);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c4b5fd" /><stop offset="1" stopColor="#e4dcff" /></linearGradient>
          <linearGradient id="wmFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d6b48c" /><stop offset="1" stopColor="#a67c4e" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#wmWall)" />
          {Array.from({ length: 13 }, (_, i) => <circle key={i} cx={i * 56 + 6} cy={(i % 2) * 70 + 34} r="8" fill="#fff" opacity="0.4" />)}
          <rect y="188" width={W} height="11" fill="#faf5ff" /><path d={`M 0 198 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#wmFloor)" />
          {[[170, L, 'left'], [510, R, 'right']].map(([x, b, k]) => <g key={k}>
            <g id={'teddy-' + k}><ellipse cx={x} cy="212" rx="84" ry="12" fill="#000" opacity="0.25" /><text x={x} y="128" textAnchor="middle" dominantBaseline="central" fontSize="172">🧸</text></g>
            <ellipse cx={x} cy="296" rx="138" ry="64" fill="#000" opacity="0.14" /><ellipse cx={x} cy="290" rx="138" ry="64" fill="#ecfeff" /><ellipse cx={x} cy="290" rx="126" ry="56" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="11 8" />
            <g transform={`translate(${x} 290)`}>{LIE[b.n].map((q, i) => block(b, i, q))}</g>
          </g>)}
          <g id="middle"><ellipse cx="340" cy="262" rx="62" ry="9" fill="#000" opacity="0.25" /><path d="M 284 224 Q 278 198 300 204 Q 340 196 380 204 Q 402 198 396 224 Q 404 258 380 254 Q 340 262 300 254 Q 276 258 284 224 Z" fill="#f9a8d4" stroke="#be185d" strokeWidth="3" /><path d="M 300 214 Q 340 208 380 214" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" /></g>
          <ellipse cx="340" cy="430" rx="74" ry="13" fill="#f8fafc" />
        </g>
        <g id="ribbon" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${drag ? 1.1 : at ? 0.92 : 1})`, transition: drag ? 'none' : 'transform .35s ease-out' }}>
          <circle r="46" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}><path d="M -16 14 L -28 52 L -14 44 L -4 54 L 2 18 Z M 16 14 L 28 52 L 14 44 L 4 54 L -2 18 Z" fill="#b45309" stroke="#78350f" strokeWidth="2" /><path d={Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, r = i % 2 ? 29 : 36; return `${i ? 'L' : 'M'} ${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join(' ') + ' Z'} fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" strokeLinejoin="round" /><circle r="22" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" /><path d="M 0 -14 L 4 -5 L 14 -4 L 6 3 L 9 13 L 0 8 L -9 13 L -6 3 L -14 -4 L -4 -5 Z" fill="#d97706" /></g>
        </g>
      </svg>
    </Panel>
  );
}
