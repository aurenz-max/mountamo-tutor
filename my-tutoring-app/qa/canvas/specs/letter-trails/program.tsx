function Display({ params, lumina }) {
  // Preschool letter formation: a big letter on a lined card, drawn as thick grey strokes with a dashed centre guide.
  // A ladybug sits on the green start dot of the current stroke. The child drags the ladybug along the stroke; it only
  // goes forward along the stroke, and only while the finger stays near it, so a stroke can only be made from its start
  // and in its direction. A traced stroke stays in cyan (the child's own work), and the ladybug moves to the next
  // stroke's green dot. params.letter: 'c' | 'o' | 'a' | 't' | 'd'. params.guide: 'full' (grey strokes) or 'faint'.
  const W = 680, H = 450;
  const LETTER = ['c', 'o', 'a', 't', 'd'].includes(params.letter) ? params.letter : 'c';
  const FAINT = params.guide === 'faint';
  const NEAR = 40, AHEAD = 60, END = 20; // the finger must be within NEAR of the stroke; the bug moves at most AHEAD along it at once; within END of the stroke's end the stroke is done
  const TOP = 70, MID = 170, BASE = 390, R = 110, CY = 280; // the writing lines; small letters are a circle between MID and BASE

  // Each stroke is points sampled in code, with the distance along the stroke at each point.
  const strokes = useMemo(() => {
    const arc = (cx, from, sweep) => { const n = Math.ceil(Math.abs(sweep) * R * Math.PI / 180 / 3), out = []; for (let i = 0; i <= n; i++) { const a = (from + sweep * i / n) * Math.PI / 180; out.push([cx + R * Math.cos(a), CY + R * Math.sin(a)]); } return out; };
    const line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3), out = []; for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return out; };
    // Angles are on the screen (y down): -60 is 1 o'clock; a negative sweep goes counterclockwise (up and over to the left).
    const S = {
      c: [arc(350, -60, -240)],
      o: [arc(340, -60, -360)],
      a: [arc(320, -60, -360), line([320 + R, MID - 6], [320 + R, BASE])],
      t: [line([340, TOP], [340, BASE]), line([272, MID], [408, MID])],
      d: [arc(310, -60, -360), line([310 + R, TOP], [310 + R, BASE])],
    }[LETTER];
    return S.map(pts => {
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { pts, cum, len: cum[cum.length - 1], d: 'M ' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') };
    });
  }, [LETTER]);

  const [done, setDone] = useState(0);  // strokes traced
  const [prog, setProg] = useState(0);  // how far along the current stroke the bug is
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const cur = done < strokes.length ? strokes[done] : null;
  const atLen = (st, s) => { let i = 0; while (i < st.cum.length - 1 && st.cum[i] < s) i++; return i; };
  const idx = cur ? atLen(cur, prog) : 0;
  const last = strokes[strokes.length - 1];
  const bug = cur ? cur.pts[idx] : last.pts[last.pts.length - 1];
  const partial = cur && prog > 0 ? 'M ' + cur.pts.slice(0, idx + 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') : null;

  useEffect(() => {
    lumina.goal(done === strokes.length);
    lumina.scene({
      letter: LETTER,
      strokesInTheLetter: strokes.length,
      strokesTraced: done,
      ladybug: !cur ? 'at the end of the last stroke' : prog < 6 ? `on the green start dot of stroke ${done + 1}` : `part way along stroke ${done + 1}`,
      guide: FAINT ? 'only a faint thin outline and the start dot' : 'thick grey strokes with a dashed middle line',
    });
  }, [done, prog]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag || !cur) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); setDrag({ finger: e.pointerId }); };
  const onMove = e => {
    if (!drag || e.pointerId !== drag.finger || !cur) return;
    const p = point(e);
    let best = -1, bd = NEAR;
    for (let i = idx; i < cur.pts.length && cur.cum[i] <= prog + AHEAD; i++) { const d = Math.hypot(cur.pts[i][0] - p.x, cur.pts[i][1] - p.y); if (d <= bd) { bd = d; best = i; } }
    if (best < 0 || cur.cum[best] <= prog) return;
    if (cur.cum[best] >= cur.len - END) { setDone(n => n + 1); setProg(0); setDrag(null); return; }
    setProg(cur.cum[best]);
  };
  const onUp = e => { if (drag && e.pointerId === drag.finger) setDrag(null); };

  // Waypoints along every stroke, ids only, so a play can aim its drags. Never drawn.
  const ways = strokes.map((st, s) => { const n = Math.ceil(st.len / 70); return Array.from({ length: n }, (_, k) => ({ id: `way-${s + 1}-${k + 1}`, p: st.pts[atLen(st, st.len * (k + 1) / n)] })); });
  const leaves = [[70, 80, 30], [620, 60, -40], [60, 400, -20], [630, 390, 50], [110, 240, 10], [590, 230, -15]];

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ltGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4d7c0f" /><stop offset="1" stopColor="#365314" /></linearGradient>
          <linearGradient id="ltShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.12" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#ltGrass)" />
          {leaves.map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M 0 -40 Q 34 0 0 40 Q -34 0 0 -40 Z" fill="#65a30d" stroke="#3f6212" strokeWidth="2" /><path d="M 0 -36 V 36" stroke="#3f6212" strokeWidth="2" /><path d="M 0 -40 Q 34 0 0 40 Q -34 0 0 -40 Z" fill="url(#ltShade)" /></g>)}
          {/* the card, with writing lines */}
          <rect x="166" y="34" width="360" height="392" rx="16" fill="#000" opacity="0.3" transform="translate(6 8)" />
          <rect x="166" y="34" width="360" height="392" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2.5" />
          <rect x="166" y="34" width="360" height="392" rx="16" fill="url(#ltShade)" />
          <path d={`M 186 ${TOP} H 506 M 186 ${BASE} H 506`} stroke="#475569" strokeWidth="2" />
          <path d={`M 186 ${MID} H 506`} stroke="#475569" strokeWidth="2" strokeDasharray="10 8" />
          {/* the letter's strokes */}
          {strokes.map((st, s) => FAINT
            ? <path key={s} d={st.d} fill="none" stroke="#64748b" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
            : <g key={s}><path d={st.d} fill="none" stroke="#94a3b8" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" /><path d={st.d} fill="none" stroke="#cbd5e1" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" /><path d={st.d} fill="none" stroke="#0f172a" strokeWidth="3" strokeDasharray="5 9" strokeLinecap="round" /></g>)}
          {/* the child's own tracing */}
          {strokes.slice(0, done).map((st, s) => <path key={s} d={st.d} fill="none" stroke="#22d3ee" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />)}
          {partial && <path d={partial} fill="none" stroke="#22d3ee" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />}
          {cur && <g transform={`translate(${cur.pts[0][0]} ${cur.pts[0][1]})`}><circle r="29" fill="#000" opacity="0.25" cy="3" /><circle r="28" fill="#22c55e" stroke="#14532d" strokeWidth="2.5" /><circle r="28" fill="url(#ltShade)" /></g>}
          {ways.flat().map(w => <circle key={w.id} id={w.id} cx={w.p[0]} cy={w.p[1]} r="3" fill="transparent" />)}
        </g>
        {/* the ladybug */}
        <g id="bug" onPointerDown={grab} style={{ cursor: cur ? 'grab' : 'default', touchAction: 'none' }} transform={`translate(${bug[0]} ${bug[1]})`}>
          <circle r="38" fill="transparent" />
          <g transform={drag ? 'scale(1.12)' : ''}>
            <ellipse cy="4" rx="17" ry="15" fill="#000" opacity="0.3" />
            <circle cy="-15" r="8" fill="#1c1917" />
            <path d="M -4 -21 Q -9 -30 -13 -31 M 4 -21 Q 9 -30 13 -31" stroke="#1c1917" strokeWidth="2" fill="none" strokeLinecap="round" />
            {[-1, 1].map(k => <path key={k} d={`M ${k * 6} -8 L ${k * 20} -12 M ${k * 8} 0 L ${k * 22} 2 M ${k * 6} 8 L ${k * 19} 14`} stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />)}
            <ellipse rx="16" ry="18" fill="#dc2626" stroke="#450a0a" strokeWidth="2" />
            <ellipse rx="16" ry="18" fill="url(#ltShade)" />
            <path d="M 0 -18 V 18" stroke="#450a0a" strokeWidth="2" />
            {[[-8, -7, 3.5], [8, -7, 3.5], [-9, 5, 3], [9, 5, 3], [-4, 13, 2.5], [4, 13, 2.5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#1c1917" />)}
            <ellipse cx="-6" cy="-11" rx="4" ry="2.5" fill="#fff" opacity="0.55" transform="rotate(-30 -6 -11)" />
          </g>
        </g>
      </svg>
    </Panel>
  );
}
