function Display({ params, lumina }) {
  // Number roads (ready for kindergarten): how a numeral is written. A big numeral is a road seen from above. A little car waits
  // at the start of the road. The child drives it along with a finger. It only goes forward, and only while the finger is near the
  // road, so a numeral can only be made from its start and in its direction. The part driven is painted.
  // params.digit: 1-5. params.guide: 'road' or 'thin' (a thin line and the start only).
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
        <defs><linearGradient id="nrGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6d98a" /><stop offset="1" stopColor="#7cbf5e" /></linearGradient><clipPath id="nrView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#nrView)" style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#nrGrass)" />
          {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M ${18 + ((i * i * 37 + i * 97) % 640)} ${24 + ((i * i * 53 + i * 31) % 420)} l -4 -9 m 4 9 l 0 -12 m 0 12 l 5 -8`} stroke="#4d9a3a" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />)}
          {[[80, 100], [130, 340], [590, 120], [560, 360], [60, 230], [626, 250]].map(([x, y], i) => <g key={i}><ellipse cx={x + 6} cy={y + 8} rx="36" ry="33" fill="#000" opacity="0.15" /><circle cx={x} cy={y} r="33" fill="#3f9142" /><circle cx={x - 9} cy={y - 10} r="19" fill="#5cb85c" /></g>)}
          {strokes.map((st, s) => (thin ? <path key={s} d={st.d} fill="none" stroke="#4b5563" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" /> : <g key={s}><path d={st.d} fill="none" stroke="#374151" strokeWidth="60" strokeLinecap="round" strokeLinejoin="round" /></g>))}
          {!thin && strokes.map((st, s) => <g key={s}><path d={st.d} fill="none" stroke="#6b7280" strokeWidth="52" strokeLinecap="round" strokeLinejoin="round" /></g>)}
          {!thin && strokes.map((st, s) => <path key={s} d={st.d} fill="none" stroke="#f8fafc" strokeWidth="4" strokeDasharray="14 14" strokeLinecap="round" />)}
          {strokes.slice(0, done).map((st, s) => <path key={s} d={st.d} fill="none" stroke="#facc15" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />)}
          {cur && prog > 0 && <path d={'M ' + cur.pts.slice(0, idx + 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ')} fill="none" stroke="#facc15" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />}
          {cur && <circle cx={cur.pts[0][0]} cy={cur.pts[0][1]} r="34" fill="#22c55e" stroke="#14532d" strokeWidth="3" opacity="0.9" />}
          {ways.map(w => <circle key={w.id} id={w.id} cx={w.p[0]} cy={w.p[1]} r="3" fill="#fff" fillOpacity="0.001" />)}
        </g>
        <g id="car" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none' }} transform={`translate(${car[0]} ${car[1]})`}><circle r="42" fill="#fff" fillOpacity="0.001" /><g transform={`rotate(${turn})`} style={{ pointerEvents: 'none' }}>
          <rect x="-28" y="-15" width="60" height="38" rx="12" fill="#000" opacity="0.25" />{[[-18, -20], [14, -20], [-18, 14], [14, 14]].map(([x, y], i) => <rect key={i} x={x} y={y} width="14" height="7" rx="3" fill="#111827" />)}<rect x="-30" y="-18" width="60" height="36" rx="12" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" /><rect x="-12" y="-13" width="26" height="26" rx="7" fill="#b91c1c" /><path d="M 14 -11 Q 21 0 14 11 L 9 8 V -8 Z" fill="#bae6fd" /><circle cx="27" cy="-10" r="3.5" fill="#fef9c3" /><circle cx="27" cy="10" r="3.5" fill="#fef9c3" /></g></g>
      </svg>
    </Panel>
  );
}
