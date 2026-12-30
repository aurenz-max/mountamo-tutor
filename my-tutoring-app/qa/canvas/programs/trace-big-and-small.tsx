function Display({ params, lumina }) {
  // Trace big and small letters: each letter is made the same way every time, from its start dot, stroke by stroke. The
  // ladybug only goes forward along the current stroke while the finger stays near it, so a stroke can only be made from
  // its start and in its direction. A traced stroke stays cyan (the child's own work). A letter says its name when done.
  // params.letters: the letters to trace, in order, big (A to Z) or small (a to z), up to 7. params.title: the title.
  // params.guide: 'full' (thick grey strokes) or 'faint' (a thin outline). params.numbers: true numbers each stroke's
  // start dot.
  const W = 680, H = 520;
  const ALL = 'abcdefghijklmnopqrstuvwxyz';
  const letters = (Array.isArray(params.letters) ? params.letters : ['s', 'a', 't']).map(String).filter(l => ALL.includes(l.toLowerCase()) && l.length === 1).slice(0, 7);
  const FAINT = params.guide === 'faint', NUMS = params.numbers === true;
  const NEAR = 40, AHEAD = 60, END = 18;
  const TOP = 110, MID = 210, BASE = 350, DESC = 450, CX = 340, R = 70, CY = (MID + BASE) / 2;

  const make = L => {
    const arc = (cx, cy, r, from, sweep) => { const n = Math.max(2, Math.ceil(Math.abs(sweep) * r * Math.PI / 180 / 3)), out = []; for (let i = 0; i <= n; i++) { const a = (from + sweep * i / n) * Math.PI / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; };
    const line = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), out = []; for (let i = 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return out; };
    const join = (...parts) => parts.reduce((acc, p) => acc.concat(acc.length ? p.slice(1) : p), []);
    const poly = (...ps) => join(...ps.slice(1).map((p, i) => line(ps[i], p)));
    const dot = (x, y) => line([x, y], [x, y + 8]);
    const c = CX, r = R, CM = (TOP + BASE) / 2;
    const oval = (cx, cy, rx, ry, from, sweep) => Array.from({ length: 91 }, (_, i) => { const a = (from + sweep * i / 90) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    // Angles are on the screen (y down): -60 is 1 o'clock; a negative sweep goes counterclockwise.
    const S = {
      a: [arc(c, CY, r, -60, -360), line([c + r, MID], [c + r, BASE])],
      b: [line([c - r, TOP], [c - r, BASE]), arc(c, CY, r, 180, 360)],
      c: [arc(c, CY, r, -60, -240)],
      d: [arc(c, CY, r, -60, -360), line([c + r, TOP], [c + r, BASE])],
      e: [join(line([c - r, CY], [c + r, CY]), arc(c, CY, r, 0, -300))],
      f: [join(arc(c + 30, TOP + 40, 40, -30, -150), line([c - 10, TOP + 40], [c - 10, BASE])), line([c - 60, MID], [c + 40, MID])],
      g: [arc(c, CY, r, -60, -360), join(line([c + r, MID], [c + r, DESC - 40]), arc(c + r - 40, DESC - 40, 40, 0, 150))],
      h: [line([c - 60, TOP], [c - 60, BASE]), join(arc(c, MID + 60, 60, 180, 180), line([c + 60, MID + 60], [c + 60, BASE]))],
      i: [line([c, MID], [c, BASE]), dot(c, MID - 50)],
      j: [join(line([c + 20, MID], [c + 20, DESC - 40]), arc(c - 20, DESC - 40, 40, 0, 150)), dot(c + 20, MID - 50)],
      k: [line([c - 50, TOP], [c - 50, BASE]), poly([c + 50, MID], [c - 50, CY + 5], [c + 55, BASE])],
      l: [line([c, TOP], [c, BASE])],
      m: [line([c - 90, MID], [c - 90, BASE]), join(arc(c - 45, MID + 45, 45, 180, 180), line([c, MID + 45], [c, BASE])), join(arc(c + 45, MID + 45, 45, 180, 180), line([c + 90, MID + 45], [c + 90, BASE]))],
      n: [line([c - 60, MID], [c - 60, BASE]), join(arc(c, MID + 60, 60, 180, 180), line([c + 60, MID + 60], [c + 60, BASE]))],
      o: [arc(c, CY, r, -60, -360)],
      p: [line([c - r, MID], [c - r, DESC]), arc(c, CY, r, 180, 360)],
      q: [arc(c, CY, r, -60, -360), line([c + r, MID], [c + r, DESC])],
      r: [line([c - 40, MID], [c - 40, BASE]), arc(c + 10, MID + 50, 50, 180, 140)],
      s: [join(arc(c, CY - 35, 35, -30, -240), arc(c, CY + 35, 35, -90, 240))],
      t: [line([c, TOP + 30], [c, BASE]), line([c - 50, MID], [c + 50, MID])],
      u: [join(line([c - 60, MID], [c - 60, BASE - 60]), arc(c, BASE - 60, 60, 180, -180), line([c + 60, BASE - 60], [c + 60, MID])), line([c + 60, MID], [c + 60, BASE])],
      v: [poly([c - 60, MID], [c, BASE], [c + 60, MID])],
      w: [poly([c - 90, MID], [c - 45, BASE], [c, MID + 30], [c + 45, BASE], [c + 90, MID])],
      x: [line([c - 60, MID], [c + 60, BASE]), line([c + 60, MID], [c - 60, BASE])],
      y: [line([c - 60, MID], [c, BASE]), line([c + 60, MID], [c - 30, DESC])],
      z: [poly([c - 60, MID], [c + 60, MID], [c - 60, BASE], [c + 60, BASE])],
      A: [line([c, TOP], [c - 80, BASE]), line([c, TOP], [c + 80, BASE]), line([c - 50, 260], [c + 50, 260])],
      B: [line([c - 60, TOP], [c - 60, BASE]), join(line([c - 60, TOP], [c, TOP]), arc(c, TOP + 60, 60, -90, 180), line([c, CM], [c - 60, CM])), join(line([c - 60, CM], [c + 5, CM]), arc(c + 5, CM + 60, 60, -90, 180), line([c + 5, BASE], [c - 60, BASE]))],
      C: [oval(c, CM, 90, 120, -45, -270)],
      D: [line([c - 65, TOP], [c - 65, BASE]), join(line([c - 65, TOP], [c - 20, TOP]), oval(c - 20, CM, 90, 120, -90, 180), line([c - 20, BASE], [c - 65, BASE]))],
      E: [line([c - 55, TOP], [c - 55, BASE]), line([c - 55, TOP], [c + 60, TOP]), line([c - 55, CM], [c + 45, CM]), line([c - 55, BASE], [c + 60, BASE])],
      F: [line([c - 55, TOP], [c - 55, BASE]), line([c - 55, TOP], [c + 60, TOP]), line([c - 55, CM], [c + 45, CM])],
      G: [join(oval(c, CM, 90, 120, -45, -315), line([c + 90, CM], [c + 20, CM]))],
      H: [line([c - 70, TOP], [c - 70, BASE]), line([c + 70, TOP], [c + 70, BASE]), line([c - 70, CM], [c + 70, CM])],
      I: [line([c, TOP], [c, BASE]), line([c - 50, TOP], [c + 50, TOP]), line([c - 50, BASE], [c + 50, BASE])],
      J: [join(line([c + 40, TOP], [c + 40, BASE - 55]), arc(c - 15, BASE - 55, 55, 0, 160))],
      K: [line([c - 60, TOP], [c - 60, BASE]), poly([c + 60, TOP], [c - 60, CM + 10], [c + 70, BASE])],
      L: [poly([c - 50, TOP], [c - 50, BASE], [c + 60, BASE])],
      M: [line([c - 90, TOP], [c - 90, BASE]), poly([c - 90, TOP], [c, BASE - 50], [c + 90, TOP], [c + 90, BASE])],
      N: [line([c - 70, TOP], [c - 70, BASE]), poly([c - 70, TOP], [c + 70, BASE], [c + 70, TOP])],
      O: [oval(c, CM, 90, 120, -60, -360)],
      P: [line([c - 60, TOP], [c - 60, BASE]), join(line([c - 60, TOP], [c, TOP]), arc(c, TOP + 62, 62, -90, 180), line([c, TOP + 124], [c - 60, TOP + 124]))],
      Q: [oval(c, CM, 90, 120, -60, -360), line([c + 20, BASE - 60], [c + 90, BASE + 10])],
      R: [line([c - 60, TOP], [c - 60, BASE]), join(line([c - 60, TOP], [c, TOP]), arc(c, TOP + 62, 62, -90, 180), line([c, TOP + 124], [c - 60, TOP + 124])), line([c - 10, TOP + 124], [c + 70, BASE])],
      S: [join(arc(c, CM - 60, 60, -30, -240), arc(c, CM + 60, 60, -90, 240))],
      T: [line([c, TOP], [c, BASE]), line([c - 75, TOP], [c + 75, TOP])],
      U: [join(line([c - 70, TOP], [c - 70, BASE - 70]), arc(c, BASE - 70, 70, 180, -180), line([c + 70, BASE - 70], [c + 70, TOP]))],
      V: [poly([c - 80, TOP], [c, BASE], [c + 80, TOP])],
      W: [poly([c - 100, TOP], [c - 50, BASE], [c, TOP + 40], [c + 50, BASE], [c + 100, TOP])],
      X: [line([c - 75, TOP], [c + 75, BASE]), line([c + 75, TOP], [c - 75, BASE])],
      Y: [line([c - 70, TOP], [c, CM]), poly([c + 70, TOP], [c, CM], [c, BASE])],
      Z: [poly([c - 70, TOP], [c + 70, TOP], [c - 70, BASE], [c + 70, BASE])],
    }[L] || [];
    return S.map(pts => {
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { pts, cum, len: cum[cum.length - 1], d: 'M ' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') };
    });
  };

  const [li, setLi] = useState(0);     // letters finished
  const [done, setDone] = useState(0); // strokes traced in the current letter
  const [prog, setProg] = useState(0);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const finished = li >= letters.length;
  const strokes = useMemo(() => make(letters[Math.min(li, letters.length - 1)]), [li]);
  const cur = !finished && done < strokes.length ? strokes[done] : null;
  const atLen = (st, s) => { let i = 0; while (i < st.cum.length - 1 && st.cum[i] < s) i++; return i; };
  const idx = cur ? atLen(cur, prog) : 0;
  const last = strokes[strokes.length - 1];
  const bug = cur ? cur.pts[idx] : last.pts[last.pts.length - 1];
  const partial = cur && prog > 0 ? 'M ' + cur.pts.slice(0, idx + 1).map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') : null;

  useEffect(() => {
    lumina.goal(finished);
    lumina.scene({
      letters: letters.join(' '),
      lettersTraced: finished ? letters.length : li,
      nowTracing: finished ? 'all done' : `${letters[li]}, stroke ${done + 1} of ${strokes.length}`,
      ladybug: !cur ? 'at the end' : prog < 6 ? `on the green start dot of stroke ${done + 1}` : `part way along stroke ${done + 1}`,
      guide: FAINT ? 'a faint thin outline and the start dots' : 'thick grey strokes with a dashed middle line',
    });
  }, [li, done, prog]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag || !cur) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); setDrag({ finger: e.pointerId }); };
  const finish = () => {
    setProg(0); setDrag(null);
    if (done + 1 >= strokes.length) { setDone(0); setLi(n => n + 1); lumina.say((letters[li] === letters[li].toLowerCase() ? 'small ' : 'big ') + letters[li].toLowerCase()); } else setDone(n => n + 1);
  };
  const onMove = e => {
    if (!drag || e.pointerId !== drag.finger || !cur) return;
    const p = point(e);
    let best = -1, bd = NEAR;
    for (let i = idx; i < cur.pts.length && cur.cum[i] <= prog + AHEAD; i++) { const d = Math.hypot(cur.pts[i][0] - p.x, cur.pts[i][1] - p.y); if (d <= bd) { bd = d; best = i; } }
    if (best < 0 || cur.cum[best] <= prog) return;
    if (cur.cum[best] >= cur.len - END) {
      finish();
      return;
    }
    setProg(cur.cum[best]);
  };
  const onUp = e => { if (!drag || e.pointerId !== drag.finger) return; setDrag(null); if (cur && cur.len < 30) finish(); }; // a tap makes a dot

  // Waypoints along each stroke of the current letter (ids only, never drawn), so a play can aim its drags: a dot has
  // one, a very long stroke twenty-four, any other twelve.
  const ways = finished ? [] : strokes.map((st, s) => { const n = st.len < 30 ? 1 : st.len > 680 ? 24 : 12; return Array.from({ length: n }, (_, k) => ({ id: `way-${s + 1}-${k + 1}`, p: st.pts[atLen(st, k + 1 === n ? st.len : (st.len - END - 2) * (k + 1) / n)] })); });
  const chipW = 64, chipX = i => W / 2 + (i - (letters.length - 1) / 2) * (chipW + 10) - chipW / 2;
  const font = { fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' };

  return (
    <Panel title={params.title || 'Big and Small'} caption="Drag the ladybug from the green dot along each stroke.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <g style={{ pointerEvents: 'none' }}>
          {/* a lawn at night, seen from above, with the slate lying on it */}
          <Art.Scene w={W} h={H} place="lawn" time="night" decor={false} life={false} />
          {/* the letters of this group, the ones already traced in cyan */}
          {letters.map((l, i) => <g key={i}>
            <rect x={chipX(i)} y={12} width={chipW} height={56} rx="12" fill={i < li ? '#164e63' : i === li ? '#1e293b' : '#0f172a'} stroke={i === li ? '#f8fafc' : '#475569'} strokeWidth={i === li ? 3 : 2} />
            <text x={chipX(i) + chipW / 2} y={42} textAnchor="middle" dominantBaseline="central" fontSize="34" fontWeight="700" fill={i < li ? '#22d3ee' : '#e2e8f0'} style={font}>{l}</text>
          </g>)}
          {/* the card, with writing lines */}
          <rect x="146" y="88" width="388" height="430" rx="20" fill="#000" opacity="0.35" /><rect x="141" y="75" width="398" height="442" rx="22" fill={Art.fill.wood} stroke="#d6a56a" strokeWidth="2" />
          <rect x="150" y="84" width="380" height="424" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2.5" />
          <path d={`M 170 ${TOP} H 510 M 170 ${BASE} H 510`} stroke="#64748b" strokeWidth="2" />
          <path d={`M 170 ${MID} H 510`} stroke="#64748b" strokeWidth="2" strokeDasharray="10 8" />
          <path d={`M 170 ${DESC} H 510`} stroke="#475569" strokeWidth="1.5" strokeDasharray="4 8" />
          {!finished && strokes.map((st, s) => FAINT
            ? <path key={s} d={st.d} fill="none" stroke="#94a3b8" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
            : <g key={s}><path d={st.d} fill="none" stroke="#94a3b8" strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" /><path d={st.d} fill="none" stroke="#cbd5e1" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" /><path d={st.d} fill="none" stroke="#0f172a" strokeWidth="3" strokeDasharray="5 9" strokeLinecap="round" /></g>)}
          {!finished && strokes.slice(0, done).map((st, s) => <path key={s} d={st.d} fill="none" stroke="#22d3ee" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />)}
          {partial && <path d={partial} fill="none" stroke="#22d3ee" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />}
          {cur && <circle cx={cur.pts[0][0]} cy={cur.pts[0][1]} r="22" fill="#22c55e" stroke="#14532d" strokeWidth="2.5" />}
          {NUMS && !finished && strokes.map((st, s) => s >= done && !strokes.slice(done, s).some(o => Math.hypot(o.pts[0][0] - st.pts[0][0], o.pts[0][1] - st.pts[0][1]) < 30) && <g key={'n' + s}>
            <circle cx={st.pts[0][0] - 30} cy={st.pts[0][1] - 26} r="14" fill="#f8fafc" />
            <text x={st.pts[0][0] - 30} y={st.pts[0][1] - 25} textAnchor="middle" dominantBaseline="central" fontSize="18" fontWeight="700" fill="#0f172a">{s + 1}</text>
          </g>)}
          {finished && <text x={340} y={CY} textAnchor="middle" dominantBaseline="central" fontSize={letters.length > 5 ? 48 : 64} fontWeight="700" fill="#22d3ee" style={font}>{letters.join(' ')}</text>}
          {ways.flat().map(w => <circle key={w.id} id={w.id} cx={w.p[0]} cy={w.p[1]} r="3" fill="transparent" />)}
        </g>
        <g id="bug" onPointerDown={grab} style={{ cursor: cur ? 'grab' : 'default', touchAction: 'none' }} transform={finished ? 'translate(470 400)' : `translate(${bug[0]} ${bug[1]})`}>
          <circle r="36" fill="transparent" />
          <g transform={drag ? 'scale(1.12)' : ''}>
            {/* a ladybug seen from above: legs, feelers, a black head with white cheeks, and a domed red back */}
            <path d="M -13 -7 L -21 -12 M -15 2 L -23 3 M -13 10 L -20 16 M 13 -7 L 21 -12 M 15 2 L 23 3 M 13 10 L 20 16 M -4 -20 Q -6 -27 -11 -28 M 4 -20 Q 6 -27 11 -28" stroke="#e2e8f0" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <ellipse cy="-14" rx="9.5" ry="8" fill="#1c1917" stroke="#e2e8f0" strokeWidth="1.2" /><circle cx="-5" cy="-16" r="2.4" fill="#fff" /><circle cx="5" cy="-16" r="2.4" fill="#fff" />
            {['#dc2626', Art.fill.sheen].map(f => <ellipse key={f} cy="2" rx="16" ry="16.5" fill={f} />)}<ellipse cy="2" rx="16" ry="16.5" fill="none" stroke="#fca5a5" strokeWidth="1.5" />
            <path d="M 0 -14 V 18" stroke="#450a0a" strokeWidth="2" />
            {[[-7, -5, 3.2], [7, -5, 3.2], [-9, 5, 2.8], [9, 5, 2.8], [-5, 12, 2.2], [5, 12, 2.2]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#1c1917" />)}
          </g>
        </g>
      </svg>
    </Panel>
  );
}
