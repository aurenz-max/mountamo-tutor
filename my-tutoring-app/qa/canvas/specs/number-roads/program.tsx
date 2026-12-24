function Display({ params, lumina }) {
  // Number roads (ready for kindergarten): how a numeral is written. A big numeral is a road seen from above. A little car waits
  // at the start of the road. The child drives it along with a finger. It only goes forward, and only while the finger is near the
  // road, so a numeral can only be made from its start and in its direction. The part driven is painted.
  // params.digit: 1-5. params.guide: 'road' or 'thin' (a thin line and the start only).
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // A leafy tree seen from above, r to its edge: lobes of leaves, darker below and right, lit from the upper left.
  const topTree = (x, y, r, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${r / 34})`} style={{ pointerEvents: 'none' }}>
      <ellipse cx="9" cy="13" rx="36" ry="33" fill="#020617" opacity="0.45" filter={Art.filter.soft} />
      {[[25, 10, '#14532d', '#2f9e55'], [17, 9, '#1c7038', '#4cc06b'], [8, 8, '#2b8f47', '#7ddc8a']].map(([d, q, c, l], k) => <g key={k} transform={`translate(${-k * 2.6} ${-k * 3})`}>{Array.from({ length: 11 - k * 3 }, (_, i) => { const a = (i / (11 - k * 3)) * 6.283 + k * 0.5 + x; return <path key={i} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${(a * 180) / Math.PI})`} d={`M ${-q} 0 Q ${-q * 0.6} ${-q} ${q * 0.2} ${-q * 0.85} Q ${q * 1.1} ${-q * 0.6} ${q} 0 Q ${q * 1.1} ${q * 0.6} ${q * 0.2} ${q * 0.85} Q ${-q * 0.6} ${q} ${-q} 0 Z`} fill={c} stroke={l} strokeWidth="1.1" />; })}</g>)}
      <circle cx="-7" cy="-9" r="6" fill="#4cb866" /><path d="M -13 -13 q 5 -6 11 -4 M -21 -5 q 1 -7 6 -11" stroke="#c4f7c5" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7" />
    </g>
  );

  const W = 680, H = 460, digit = [1, 2, 3, 4, 5].includes(Number(params.digit)) ? Number(params.digit) : 1, thin = params.guide === 'thin';
  const NEAR = 42, AHEAD = 60, END = 20;
  const strokes = useMemo(() => {
    const line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
    const arc = (cx, cy, r, from, sweep) => { const n = Math.ceil((Math.abs(sweep) * r * Math.PI) / 540); return Array.from({ length: n + 1 }, (_, i) => { const t = ((from + (sweep * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }); };
    // Angles are on the screen: 0 is to the right, 90 is down.
    const S = { 1: [line([340, 64], [340, 396])], 2: [[...arc(340, 152, 88, 190, 195), ...line([422, 188], [254, 392]), ...line([254, 392], [434, 392])]], 3: [[...arc(336, 142, 80, 205, 245), ...arc(336, 310, 88, -90, 240)]],
      4: [[...line([306, 64], [248, 280]), ...line([248, 280], [448, 280])], line([398, 64], [398, 396])], 5: [[...line([276, 66], [270, 206]), ...arc(332, 296, 106, -124, 264)], line([276, 66], [426, 66])] }[digit];
    return S.map(pts => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1], d: 'M ' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') }; });
  }, [digit]);
  const [done, setDone] = useState(0);
  const [prog, setProg] = useState(0);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null), cur = strokes[done] || null, idxAt = (st, s) => { let i = 0; while (i < st.cum.length - 1 && st.cum[i] < s) i++; return i; };
  const idx = cur ? idxAt(cur, prog) : 0, last = strokes[strokes.length - 1], car = cur ? cur.pts[idx] : last.pts[last.pts.length - 1];
  const a = cur ? cur.pts[idx] : last.pts[last.pts.length - 6], b = cur ? cur.pts[Math.min(idx + 5, cur.pts.length - 1)] : last.pts[last.pts.length - 1], turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  useEffect(() => { lumina.goal(done === strokes.length); lumina.scene({ numeral: digit, roadsInTheNumeral: strokes.length, roadsDriven: done, car: !cur ? 'at the end of the last road' : prog < 6 ? `at the start of road ${done + 1}` : `part way along road ${done + 1}` }); }, [done, prog]);
  const grab = e => { if (drag || !cur) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); setDrag(e.pointerId); };
  const move = e => {
    if (drag === null || e.pointerId !== drag || !cur) return;
    const p = svgPoint(svgRef.current, e); let best = -1, bd = NEAR;
    for (let i = idx; i < cur.pts.length && cur.cum[i] <= prog + AHEAD; i++) { const d = Math.hypot(cur.pts[i][0] - p.x, cur.pts[i][1] - p.y); if (d <= bd) { bd = d; best = i; } }
    if (best < 0 || cur.cum[best] <= prog) return;
    if (cur.cum[best] >= cur.len - END) { setDone(n => n + 1); setProg(0); setDrag(null); return; }
    setProg(cur.cum[best]);
  };
  const up = e => { if (e.pointerId === drag) setDrag(null); };
  // Points along each road, ids only, so a play can aim at them. Never drawn.
  const ways = strokes.flatMap((st, s) => { const n = Math.ceil(st.len / 60); return Array.from({ length: n }, (_, k) => ({ id: `way-${s + 1}-${k + 1}`, p: st.pts[idxAt(st, (st.len * (k + 1)) / n)] })); });
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="nrView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#nrView)" style={{ pointerEvents: 'none' }}>
          <Art.Scene w={W} h={H} place="lawn" decor={false} />
          {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M ${18 + ((i * i * 37 + i * 97) % 640)} ${24 + ((i * i * 53 + i * 31) % 420)} l -4 -9 m 4 9 l 0 -12 m 0 12 l 5 -8`} stroke="#5fbf6a" strokeWidth="2" strokeLinecap="round" opacity="0.6" />)}
          {[[80, 100], [130, 340], [590, 120], [560, 360], [60, 230], [626, 250]].map(([x, y]) => topTree(x, y, 37, x))}
          {strokes.map((st, s) => (thin ? <path key={s} d={st.d} fill="none" stroke="#94a3b8" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" /> : <g key={s} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={st.d} stroke="#020617" strokeOpacity="0.4" strokeWidth="66" transform="translate(4 6)" /><path d={st.d} stroke="#aab6ca" strokeWidth="61" /></g>))}
          {!thin && strokes.map((st, s) => <path key={s} d={st.d} fill="none" stroke="#3a4456" strokeWidth="54" strokeLinecap="round" strokeLinejoin="round" />)}
          {!thin && strokes.map((st, s) => <g key={s} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={st.d} stroke="#4c586e" strokeWidth="44" /><path d={st.d} stroke="#64718a" strokeWidth="40" strokeDasharray="1 9" opacity="0.35" /></g>)}
          {!thin && strokes.map((st, s) => <path key={s} d={st.d} fill="none" stroke="#f8fafc" strokeWidth="4" strokeDasharray="14 14" strokeLinecap="round" />)}
          {strokes.slice(0, done).map((st, s) => <path key={s} d={st.d} fill="none" stroke="#facc15" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />)}
          {cur && prog > 0 && <path d={'M ' + cur.pts.slice(0, idx + 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ')} fill="none" stroke="#facc15" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />}
          {cur && <circle cx={cur.pts[0][0]} cy={cur.pts[0][1]} r="34" fill="#22c55e" stroke="#6effa3" strokeWidth="3" opacity="0.9" />}
          {ways.map(w => <circle key={w.id} id={w.id} cx={w.p[0]} cy={w.p[1]} r="3" fill="#fff" fillOpacity="0.001" />)}
        </g>
        <g id="car" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none' }} transform={`translate(${car[0]} ${car[1]})`}><circle r="42" fill="#fff" fillOpacity="0.001" /><g transform={`rotate(${turn})`} style={{ pointerEvents: 'none' }}>
          <rect x="-29" y="-14" width="62" height="38" rx="13" fill="#020617" opacity="0.45" />{[[-20, -21], [13, -21], [-20, 15], [13, 15]].map(([x, y], i) => <rect key={i} x={x} y={y} width="13" height="6" rx="2.5" fill="#0b1224" stroke="#8ea3c7" strokeWidth="1" />)}
          {paint('#d62828', <path d="M -28 -13 Q -29 -18 -22 -18 H 20 Q 31 -17 32 -8 V 8 Q 31 17 20 18 H -22 Q -29 18 -28 13 Z" />)}<path d="M 14 -14 Q 27 -12 28 -5 M 14 14 Q 27 12 28 5" stroke="#7f1212" strokeWidth="1.6" fill="none" />
          <path d="M 13 -14 Q 19 0 13 14 L 5 10 V -10 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="1.4" strokeLinejoin="round" /><path d="M -23 -12 Q -26 0 -23 12 L -15 9 V -9 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="1.2" strokeLinejoin="round" /><path d="M -13 -14 H 3 L 2 -11 H -12 Z M -13 14 H 3 L 2 11 H -12 Z" fill="#17466b" />
          <rect x="-15" y="-10" width="20" height="20" rx="4" fill="#ef4444" stroke="#ffb3b3" strokeWidth="1.2" /><path d="M -12 -7 H 2" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" /><path d="M 9 -17 l 3 -5 h 4 l -2 5 Z M 9 17 l 3 5 h 4 l -2 -5 Z" fill="#d62828" stroke="#ffb3b3" strokeWidth="0.8" /><ellipse cx="29" cy="-11" rx="2.6" ry="4" fill="#fff7c2" /><ellipse cx="29" cy="11" rx="2.6" ry="4" fill="#fff7c2" /><path d="M -28 -13 v 6 M -28 7 v 6" stroke="#fecaca" strokeWidth="2.4" /></g></g>
      </svg>
    </Panel>
  );
}
