// Part of the whole, not part to the rest (3.NF.A.1, frac.part-to-rest). A lighthouse is stacked from equal rings, red
// or white, so the whole is something the child makes: a child who reads 2/3 as "2 red and 3 not red" stacks five
// rings, and no other reading of the fraction ends there. Nothing is counted or named on screen.
// params.top / params.bottom: the order card. params.start: rings already stacked, bottom first ('rwwww').
// params.scaffold: a scaffold with `bottom` equal floors can be raised to the top ring, to test the tower.
// params.name: the tower is finished and the child sets the two numbers on its sign instead.
function Display({ params, lumina }) {
  const top = Number(params.top) || 2, bottom = Number(params.bottom) || 3;
  const naming = !!params.name, hasScaffold = !!params.scaffold;
  const MAX = 8;
  const [rings, setRings] = useState(() => String(params.start || '').split('').filter(c => c === 'r' || c === 'w').slice(0, MAX));
  const [up, setUp] = useState(false);
  const [sign, setSign] = useState({ top: 0, bottom: 0 });
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const red = rings.filter(c => c === 'r').length, all = rings.length;

  useEffect(() => {
    if (naming) lumina.answer(`${red}/${all}`, [
      { says: `${red}/${all - red}`, because: 'put the white rings on the bottom, not all the rings' },
      { says: `${all}/${red}`, because: 'put all the rings on top and the red rings on the bottom' },
    ]);
  }, []);
  useEffect(() => {
    if (naming) {
      lumina.goal(sign.bottom > 0 && sign.top > 0 && sign.top * all === red * sign.bottom);
      lumina.scene({ redRings: red, whiteRings: all - red, numberOnTopOfSign: sign.top || 'blank', numberOnBottomOfSign: sign.bottom || 'blank' });
      return;
    }
    lumina.goal(all > 0 && red * bottom === top * all);
    // The scaffold is in the scene only where there is one, so on the other problems a stack is told by its rings alone.
    lumina.scene({ orderCard: `${top}/${bottom} red`, redRings: red, whiteRings: all - red, ...(hasScaffold ? { scaffoldRaised: up, equalFloorsInScaffold: bottom } : {}) });
  }, [rings, up, sign]);

  // ---------- geometry ----------
  const CX = 322, RW = 116, RH = 32, BASE = 392, ARC = 8;
  const topY = BASE - all * RH;
  const DOCK = { r: { x: 524, y: 338 }, w: { x: 618, y: 338 } };
  const add = c => setRings(a => (a.length < MAX ? [...a, c] : a));
  const full = all >= MAX;

  const down = (c, e) => { if (full) return; e.currentTarget.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setDrag({ c, x0: p.x, y0: p.y, x: p.x, y: p.y }); };
  const move = e => { if (!drag) return; const p = svgPoint(svgRef.current, e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : d)); };
  const drop = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), tapped = Math.hypot(p.x - drag.x0, p.y - drag.y0) < 10;
    if (tapped || Math.abs(p.x - CX) < 130) add(drag.c);
    setDrag(null);
  };

  // One ring: a drum seen from a little above. Every ring is the same size.
  const ring = (cx, y, c, key, w = RW, h = RH) => {
    const a = `${w / 2},${ARC}`, l = cx - w / 2, fill = c === 'r' ? '#dc2626' : '#f1f5f9';
    const body = `M${l},${y} v${h} a${a} 0 0 0 ${w},0 v${-h} a${a} 0 0 1 ${-w},0 z`;
    return (
      <g key={key}>
        <path d={body} fill={fill} />
        <path d={body} fill="url(#lhDrum)" />
        <ellipse cx={cx} cy={y} rx={w / 2} ry={ARC} fill={c === 'r' ? '#f87171' : '#ffffff'} />
        <path d={body} fill="none" stroke="#0f172a" strokeWidth="1.5" strokeOpacity="0.75" />
        {[-0.3, 0.3].map(t => <path key={t} d={`M${cx + t * w},${y + ARC * 0.85} v${h}`} stroke="#0f172a" strokeOpacity="0.18" strokeWidth="1.5" />)}
      </g>
    );
  };

  const lampRoom = (
    <g transform={`translate(${CX}, ${topY})`}>
      <ellipse cx="0" cy="-34" rx="74" ry="30" fill="url(#lhGlow)" />
      <path d="M-14,-46 L-330,-84 L-330,-8 L-14,-26 Z" fill="url(#lhBeamL)" />
      <path d="M14,-46 L370,-84 L370,-8 L14,-26 Z" fill="url(#lhBeamR)" />
      <path d="M-64,-8 v7 a64,9 0 0 0 128,0 v-7 z" fill="#475569" />
      <ellipse cx="0" cy="-8" rx="64" ry="9" fill="#64748b" />
      <path d="M-28,-54 v44 a28,5 0 0 0 56,0 v-44 z" fill="#fde68a" />
      <circle cx="0" cy="-34" r="11" fill="#fffbeb" />
      {[-28, -14, 0, 14, 28].map(x => <line key={x} x1={x} x2={x} y1="-54" y2={Math.abs(x) === 28 ? -10 : -6} stroke="#334155" strokeWidth="2.5" />)}
      {[-60, -40, -20, 0, 20, 40, 60].map(x => <line key={'r' + x} x1={x} x2={x} y1={-24 + (60 - Math.abs(x)) / 10} y2={-6 + (60 - Math.abs(x)) / 10} stroke="#94a3b8" strokeWidth="2" />)}
      <path d="M-60,-24 q60,14 120,0" fill="none" stroke="#cbd5e1" strokeWidth="2.5" />
      <path d="M-36,-54 q36,9 72,0 q-8,-20 -36,-26 q-28,6 -36,26 z" fill="#334155" />
      <path d="M-36,-54 q36,9 72,0 q-8,-20 -36,-26 q-28,6 -36,26 z" fill="url(#lhDrum)" />
      <line x1="0" x2="0" y1="-80" y2="-92" stroke="#94a3b8" strokeWidth="3" /><circle cx="0" cy="-93" r="3.5" fill="#94a3b8" />
    </g>
  );

  // The scaffold always reaches from the stone base to the top ring, whatever was stacked, in `bottom` equal floors.
  const scaffold = up && all > 0 ? (
    <g pointerEvents="none">
      {[-1, 1].map(s => [74, 108].map(d => <line key={s + '-' + d} x1={CX + s * d} x2={CX + s * d} y1={BASE + 8} y2={topY} stroke="#d97706" strokeWidth="4" />))}
      {Array.from({ length: bottom }, (_, i) => {
        const y0 = BASE - (i * all * RH) / bottom, y1 = BASE - ((i + 1) * all * RH) / bottom;
        return [-1, 1].map(s => <line key={i + '-' + s} x1={CX + s * 74} x2={CX + s * 108} y1={s * (i % 2 ? -1 : 1) > 0 ? y0 : y1} y2={s * (i % 2 ? -1 : 1) > 0 ? y1 : y0} stroke="#b45309" strokeWidth="2" />);
      })}
      {Array.from({ length: bottom + 1 }, (_, i) => {
        const y = BASE - (i * all * RH) / bottom;
        return (
          <g key={i}>
            {[-1, 1].map(s => <rect key={s} x={s < 0 ? CX - 116 : CX + 64} y={y - 3} width="52" height="6" rx="1.5" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />)}
            <path d={`M${CX - 64},${y} a64,${ARC + 2} 0 0 0 128,0`} fill="none" stroke="#78350f" strokeWidth="6" />
            <path d={`M${CX - 64},${y} a64,${ARC + 2} 0 0 0 128,0`} fill="none" stroke="#fbbf24" strokeWidth="3.5" />
          </g>
        );
      })}
    </g>
  ) : null;

  const supply = c => {
    const at = DOCK[c];
    return (
      <g key={c} id={c === 'r' ? 'red-ring' : 'white-ring'} opacity={full ? 0.35 : 1} style={{ cursor: full ? 'default' : 'grab', touchAction: 'none' }}
        onPointerDown={e => down(c, e)} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
        <rect x={at.x - 45} y={at.y - 62} width="90" height="86" fill="transparent" />
        {ring(at.x, at.y - 16, c, 'a', 80, 26)}
        {ring(at.x, at.y - 42, c, 'b', 80, 26)}
      </g>
    );
  };

  const frac = (x, y, a, b, size) => (
    <g>
      <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="800" fill="#e2e8f0">{a}</text>
      <line x1={x - size * 0.5} x2={x + size * 0.5} y1={y + size * 0.24} y2={y + size * 0.24} stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
      <text x={x} y={y + size * 1.12} textAnchor="middle" fontSize={size} fontWeight="800" fill="#e2e8f0">{b}</text>
    </g>
  );
  const dial = (id, x, y, part, d) => {
    const v = sign[part], can = d > 0 ? v < 9 : v > 0;
    return (
      <g id={id} opacity={can ? 1 : 0.35} style={{ cursor: can ? 'pointer' : 'default' }} onPointerDown={can ? () => setSign(s => ({ ...s, [part]: s[part] + d })) : undefined}>
        <circle cx={x} cy={y} r="23" fill="#334155" stroke="#64748b" strokeWidth="2" />
        <text x={x} y={y + 9} textAnchor="middle" fontSize="28" fill="#e2e8f0">{d > 0 ? '+' : '−'}</text>
      </g>
    );
  };

  return (
    <Panel title="Lighthouse Builder" caption={naming ? 'Tap plus or minus to change a number on the sign.' : `Tap a ring or drag it to the tower. Tap the hook to lift the top ring off.${hasScaffold ? ' Tap the scaffold to raise or lower it.' : ''}`}>
      <svg ref={svgRef} viewBox="0 0 680 460" onPointerMove={move} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="lhSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f172a" /><stop offset="0.75" stopColor="#1e3a5f" /><stop offset="1" stopColor="#35597f" /></linearGradient>
          <linearGradient id="lhSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d5b7a" /><stop offset="1" stopColor="#0b2e45" /></linearGradient>
          <linearGradient id="lhDrum" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.42" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.55" stopColor="#000" stopOpacity="0.04" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></linearGradient>
          <radialGradient id="lhGlow"><stop offset="0" stopColor="#fde68a" stopOpacity="0.65" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
          <linearGradient id="lhBeamR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fde68a" stopOpacity="0.4" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></linearGradient>
          <linearGradient id="lhBeamL" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#fde68a" stopOpacity="0.4" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></linearGradient>
        </defs>
        <rect width="680" height="460" fill="#0f172a" />
        <rect width="680" height="372" fill="url(#lhSky)" />
        {[[40, 24], [196, 46], [232, 18], [420, 60], [452, 22], [516, 30], [640, 20], [210, 120], [438, 140], [186, 190]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2} fill="#e2e8f0" opacity="0.8" />)}
        <path d="M0,372 q70,-34 150,-14 q60,-26 120,4 q80,-12 140,4 q90,-30 180,-4 q50,-12 90,0 v14 z" fill="#1b3350" />
        <rect y="370" width="680" height="90" fill="url(#lhSea)" />
        {[[30, 390, 60], [130, 436, 80], [420, 440, 70], [470, 384, 40], [70, 412, 40], [600, 446, 50]].map(([x, y, w], i) => <path key={i} d={`M${x},${y} q${w / 4},-5 ${w / 2},0 t${w / 2},0`} fill="none" stroke="#7dd3fc" strokeOpacity="0.4" strokeWidth="2" />)}
        {/* the rock and the stone base: never part of the ring stack */}
        <path d="M196,460 Q206,424 236,414 L252,404 L392,404 L420,418 Q446,432 454,460 Z" fill="#475569" />
        <path d="M236,414 L252,404 L392,404 L420,418 Q340,430 236,414 Z" fill="#64748b" />
        <path d="M262,434 l26,10 m40,-14 l30,14 m24,-16 l22,18" stroke="#334155" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d={`M${CX - 68},${BASE} v16 a68,9 0 0 0 136,0 v-16 z`} fill="#94a3b8" /><path d={`M${CX - 68},${BASE} v16 a68,9 0 0 0 136,0 v-16 z`} fill="url(#lhDrum)" />
        <ellipse cx={CX} cy={BASE} rx="68" ry="9" fill="#cbd5e1" />

        <g id="tower">
          <rect x={CX - 110} y="96" width="220" height={BASE - 96} fill="transparent" />
          {!all ? <path d={`M${CX - RW / 2},${BASE - RH} v${RH} a${RW / 2},${ARC} 0 0 0 ${RW},0 v${-RH} a${RW / 2},${ARC} 0 0 0 ${-RW},0 a${RW / 2},${ARC} 0 0 0 ${RW},0`} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" /> : null}
          {rings.map((c, i) => ring(CX, BASE - (i + 1) * RH, c, i))}
          {all ? lampRoom : null}
        </g>
        {scaffold}

        {naming ? (
          <g>
            <rect x="476" y="96" width="186" height="216" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="569" y="124" textAnchor="middle" fontSize="16" fill="#cbd5e1">red part of the rings</text>
            {['top', 'bottom'].map((part, i) => {
              const y = 170 + i * 90;
              return (
                <g key={part}>
                  {dial(part + '-minus', 510, y, part, -1)}
                  <rect x="543" y={y - 28} width="52" height="56" rx="10" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
                  <text x="569" y={y + 14} textAnchor="middle" fontSize="40" fontWeight="800" fill="#e2e8f0">{sign[part] || ''}</text>
                  {dial(part + '-plus', 628, y, part, 1)}
                </g>
              );
            })}
            <line x1="540" x2="598" y1="215" y2="215" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
            <rect x="563" y="312" width="12" height="64" fill="#78350f" />
          </g>
        ) : (
          <g>
            {/* the order card */}
            <rect x="24" y="30" width="132" height="158" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="90" y="56" textAnchor="middle" fontSize="16" fill="#cbd5e1">Order</text>
            {frac(90, 98, top, bottom, 42)}
            <text x="90" y="176" textAnchor="middle" fontSize="16" fill="#fca5a5">red</text>

            {/* the barge with the rings, and its crane */}
            <path d="M462,364 h212 l-14,34 h-184 z" fill="#7c4a21" /><path d="M462,364 h212 l-3,8 h-206 z" fill="#b7793f" />
            <path d="M472,382 h192" stroke="#5b3413" strokeWidth="2" />
            <line x1="667" x2="667" y1="364" y2="150" stroke="#64748b" strokeWidth="8" /><line x1="669" x2="520" y1="152" y2="152" stroke="#94a3b8" strokeWidth="7" />
            <line x1="664" x2="620" y1="196" y2="154" stroke="#64748b" strokeWidth="4" />
            {supply('r')}{supply('w')}
            <g id="hook" opacity={all ? 1 : 0.35} style={{ cursor: all ? 'pointer' : 'default' }} onPointerDown={all ? () => setRings(a => a.slice(0, -1)) : undefined}>
              <rect x="476" y="152" width="132" height="84" fill="transparent" />
              <line x1="542" x2="542" y1="154" y2="180" stroke="#cbd5e1" strokeWidth="3" />
              <rect x="531" y="176" width="22" height="12" rx="3" fill="#facc15" />
              <path d="M542,188 v7 a9,9 0 1 1 -9,9" fill="none" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
              <text x="542" y="233" textAnchor="middle" fontSize="15" fill="#e2e8f0">lift one off</text>
            </g>
            {hasScaffold ? (
              <g id="scaffold" opacity={all ? 1 : 0.35} style={{ cursor: all ? 'pointer' : 'default' }} onPointerDown={all ? () => setUp(u => !u) : undefined}>
                <rect x="24" y="262" width="132" height="92" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
                <path d="M62,324 V278 M118,324 V278 M54,280 H126 M54,302 H126 M54,324 H126 M62,302 L118,280 M62,324 L118,302" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                <text x="90" y="345" textAnchor="middle" fontSize="15" fill="#e2e8f0">scaffold</text>
              </g>
            ) : null}
          </g>
        )}
        {drag && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) >= 10 ? <g pointerEvents="none">{ring(drag.x, drag.y - RH / 2, drag.c, 'held')}</g> : null}
      </svg>
    </Panel>
  );
}
