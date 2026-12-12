function Display({ params, lumina }) {
  // Story train (ready for kindergarten): first, next, last. An engine pulls three open cars. Three pictures of one small
  // story lie beside the track in a muddle. The child drags them into the cars, the first one behind the engine. A car
  // takes any picture; a picture put in a full car sends the other back to the grass.
  // params.story: 'chick' | 'flower' | 'apple' | 'snowman' | 'candle'. params.muddle: the pictures' places on the grass,
  // left to right, as steps 0 (first), 1, 2 (last).
  const W = 680, H = 460, TRACK = 216;
  const STORY = { chick: ['a whole egg', 'a chick peeping out of the egg', 'a chick out of the egg'], flower: ['a seed in the ground', 'a small sprout', 'a tall flower'], apple: ['a whole apple', 'an apple with a bite gone', 'an apple core'], snowman: ['one snowball', 'two snowballs, one on the other', 'a snowman with a hat'], candle: ['a tall candle', 'a half burnt candle', 'a tiny candle'] };
  const story = STORY[params.story] ? params.story : 'chick';
  const muddle = Array.isArray(params.muddle) && params.muddle.length === 3 ? params.muddle.map(Number) : [1, 0, 2];
  const CAR = i => 260 + i * 158, home = s => ({ x: 130 + muddle.indexOf(s) * 210, y: 376 });
  const [at, setAt] = useState([-1, -1, -1]); // the car each step's picture is in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at.every((c, s) => c === s));
    lumina.scene({ carsFromTheEngine: [0, 1, 2].map(c => (at.indexOf(c) < 0 ? 'empty' : STORY[story][at.indexOf(c)])), onTheGrass: muddle.filter(s => at[s] < 0).map(s => STORY[story][s]) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (s, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ s, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), s = drag.s;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const c = p.y > 282 || p.x < 170 ? -1 : [0, 1, 2].reduce((a, k) => (Math.abs(p.x - CAR(k)) < Math.abs(p.x - CAR(a)) ? k : a), 0);
    setAt(a => a.map((x, j) => (j === s ? c : x === c ? -1 : x)));
  };

  // One picture, 120 x 112 around 0,0.
  const egg = cracked => <path d={cracked ? 'M -30 10 L -20 0 L -9 10 L 2 0 L 12 10 L 22 0 L 30 10 Q 28 44 0 44 Q -28 44 -30 10 Z' : 'M 0 -38 Q 32 -18 32 12 Q 30 44 0 44 Q -30 44 -32 12 Q -32 -18 0 -38 Z'} fill="#fff7e6" stroke="#b08d57" strokeWidth="3" strokeLinejoin="round" />;
  const chick = <g><circle r="24" fill="#fde047" stroke="#a16207" strokeWidth="2.5" />{[-8, 8].map(x => <circle key={x} cx={x} cy="-4" r="3.5" fill="#1c1917" />)}<path d="M -6 4 H 6 L 0 12 Z" fill="#f97316" /></g>;
  const ground = <path d="M -57 24 Q 0 16 57 24 V 53 H -57 Z" fill="#92400e" />;
  const balls = list => list.map(([y, r]) => <g key={y}><circle cy={y} r={r} fill="#fff" stroke="#94a3b8" strokeWidth="2.5" /><path d={`M ${-r * 0.5} ${y + r * 0.62} Q ${r * 0.2} ${y + r * 0.86} ${r * 0.72} ${y + r * 0.35}`} fill="none" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" /></g>);
  const picture = s => {
    if (story === 'chick') return <g><rect x="-57" y="-53" width="114" height="106" fill="#bfdbfe" /><path d="M -57 34 H 57 V 53 H -57 Z" fill="#d9a441" />{s === 0 ? egg(false) : s === 1 ? <g><g transform="translate(0 -10)">{chick}</g>{egg(true)}</g> : <g><ellipse cx="0" cy="18" rx="27" ry="22" fill="#fde047" stroke="#a16207" strokeWidth="2.5" /><path d="M -8 38 V 48 M 8 38 V 48" stroke="#f97316" strokeWidth="5" strokeLinecap="round" /><g transform="translate(0 -16)">{chick}</g><path d="M 8 16 Q 26 10 24 28 Q 12 30 8 16 Z" fill="#facc15" stroke="#a16207" strokeWidth="2" /></g>}</g>;
    if (story === 'flower') return <g><rect x="-57" y="-53" width="114" height="106" fill="#bae6fd" />{ground}{s === 0 ? <g><ellipse cy="38" rx="17" ry="11" fill="#451a03" /><ellipse cy="38" rx="10" ry="6.5" fill="#fcd34d" stroke="#78350f" strokeWidth="2" /></g> : s === 1 ? <g><path d="M 0 26 V 0" stroke="#15803d" strokeWidth="6" strokeLinecap="round" /><path d="M 0 4 Q -24 2 -26 -16 Q -4 -16 0 4 Z M 0 4 Q 24 2 26 -16 Q 4 -16 0 4 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2" /></g> : <g><path d="M 0 26 V -22" stroke="#15803d" strokeWidth="6" /><path d="M 0 16 Q -28 12 -30 -4 Q -6 -4 0 16 Z M 0 8 Q 28 4 30 -12 Q 6 -12 0 8 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2" />{[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cy="-15" rx="9" ry="13" fill="#f472b6" stroke="#9d174d" strokeWidth="1.5" transform={`translate(0 -26) rotate(${a})`} />)}<circle cy="-26" r="9" fill="#fde047" stroke="#a16207" strokeWidth="1.5" /></g>}</g>;
    if (story === 'apple') return <g><rect x="-57" y="-53" width="114" height="106" fill="#fef3c7" /><ellipse cy="42" rx="42" ry="8" fill="#fff" stroke="#94a3b8" strokeWidth="2" /><path d="M 2 -24 Q 2 -38 10 -44" fill="none" stroke="#78350f" strokeWidth="5" strokeLinecap="round" /><path d="M 6 -34 Q 20 -48 32 -38 Q 22 -26 6 -34 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.5" />{s < 2 ? <g><path d="M 0 -22 Q 34 -36 38 0 Q 36 34 14 40 Q 0 36 -14 40 Q -36 34 -38 0 Q -34 -36 0 -22 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2.5" /><ellipse cx="-20" cy="-8" rx="6" ry="11" fill="#fff" opacity="0.55" />{s === 1 && <path d="M 44 -22 Q 22 -20 22 -8 Q 10 0 20 10 Q 16 22 44 24 Z" fill="#fef3c7" />}{s === 1 && <path d="M 34 -20 Q 22 -18 22 -8 Q 10 0 20 10 Q 18 20 35 21" fill="none" stroke="#fde68a" strokeWidth="6" />}</g> : <path d="M -20 -24 Q 0 -16 20 -24 Q 8 -4 8 8 Q 10 26 20 38 Q 0 44 -20 38 Q -10 26 -8 8 Q -8 -4 -20 -24 Z" fill="#fef9e7" stroke="#b08d57" strokeWidth="2.5" />}{s === 2 && <g><path d="M -20 -24 Q 0 -16 20 -24 L 15 -15 Q 0 -10 -15 -15 Z M -14 30 Q 0 34 14 30 L 20 38 Q 0 44 -20 38 Z" fill="#ef4444" /><ellipse cx="-2" cy="8" rx="3" ry="6" fill="#78350f" /></g>}</g>;
    if (story === 'snowman') return <g><rect x="-57" y="-53" width="114" height="106" fill="#93b8dd" /><path d="M -57 36 Q 0 28 57 36 V 53 H -57 Z" fill="#f8fafc" />{s === 0 ? balls([[20, 25]]) : s === 1 ? balls([[20, 25], [-14, 18]]) : <g>{balls([[20, 25], [-12, 17]])}<rect x="-13" y="-46" width="26" height="18" fill="#1e293b" /><rect x="-19" y="-30" width="38" height="5" rx="2" fill="#1e293b" />{[-6, 6].map(x => <circle key={x} cx={x} cy="-16" r="2.6" fill="#1c1917" />)}<path d="M 0 -11 L 16 -8 L 0 -5 Z" fill="#f97316" />{[12, 24].map(y => <circle key={y} cy={y} r="3" fill="#1c1917" />)}<path d="M -24 12 L -44 -2 M 24 12 L 44 -2" stroke="#78350f" strokeWidth="4" strokeLinecap="round" /></g>}</g>;
    const h = [66, 38, 14][s];
    return <g><rect x="-57" y="-53" width="114" height="106" fill="#312e81" /><circle cy={30 - h} r="30" fill="#fde68a" opacity="0.25" /><ellipse cy="36" rx="34" ry="9" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" /><rect x="-12" y={34 - h} width="24" height={h} rx="4" fill="#fda4af" stroke="#be123c" strokeWidth="2" /><path d={`M 0 ${34 - h} v -6`} stroke="#1c1917" strokeWidth="3" /><path d={`M 0 ${16 - h} q 9 10 0 15 q -9 -5 0 -15 Z`} fill="#fb923c" /></g>;
  };
  const card = s => {
    const held = drag && drag.s === s, inCar = at[s] >= 0, p = held ? drag : inCar ? { x: CAR(at[s]), y: 122 } : home(s);
    return <g key={s} id={'picture-' + muddle.indexOf(s)} onPointerDown={e => grab(s, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <rect x="-58" y="-52" width="124" height="116" rx="10" fill="#000" opacity="0.25" /><rect x="-62" y="-58" width="124" height="116" rx="10" fill="#fff" stroke="#64748b" strokeWidth="2.5" /><g style={{ pointerEvents: 'none' }} clipPath="url(#stCard)">{picture(s)}</g>
    </g>;
  };
  const wheel = (x, r = 19) => <g key={x} transform={`translate(${x} ${TRACK + 8})`}><circle r={r} fill="#1e293b" /><circle r={r * 0.62} fill="#cbd5e1" /><circle r={r * 0.24} fill="#1e293b" /></g>;
  const steps = [0, 1, 2].sort((a, b) => (drag && drag.s === a ? 1 : 0) - (drag && drag.s === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="stCard"><rect x="-57" y="-53" width="114" height="106" rx="7" /></clipPath>
          <linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0f5" /><stop offset="1" stopColor="#eaf8ff" /></linearGradient>
          <linearGradient id="stGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fc46a" /><stop offset="1" stopColor="#4d8a35" /></linearGradient>
          <linearGradient id="stShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#stSky)" />
          <path d="M 0 190 Q 160 130 340 172 T 680 156 V 260 H 0 Z" fill="#b6dba0" /><path d={`M 0 222 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#stGrass)" />
          <path d={`M 0 ${TRACK + 18} H ${W} V ${TRACK + 50} H 0 Z`} fill="#a8a29e" />{Array.from({ length: 18 }, (_, i) => <rect key={i} x={i * 40 + 4} y={TRACK + 27} width="22" height="14" rx="2" fill="#78350f" />)}<rect y={TRACK + 25} width={W} height="6" fill="#475569" /><rect y={TRACK + 25} width={W} height="2" fill="#cbd5e1" />
          {/* the engine, heading left */}
          <g><path d="M 60 92 q -16 -22 4 -38 q -6 -24 20 -26 q 26 -14 38 8 q 22 6 8 24 q -14 14 -34 8 Z" fill="#fff" opacity="0.9" /><rect x="50" y="98" width="26" height="46" fill="#334155" /><rect x="43" y="90" width="40" height="13" rx="4" fill="#475569" /><rect x="24" y="140" width="96" height="66" rx="26" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" /><rect x="24" y="140" width="96" height="66" rx="26" fill="url(#stShade)" /><rect x="104" y="96" width="66" height="112" rx="6" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="3" /><rect x="116" y="110" width="42" height="36" rx="5" fill="#bae6fd" stroke="#7f1d1d" strokeWidth="3" /><path d="M 94 96 H 180 L 172 82 H 102 Z" fill="#1e293b" /><circle cx="28" cy="172" r="11" fill="#fde047" stroke="#7f1d1d" strokeWidth="3" /><rect x="18" y="204" width="158" height="12" rx="4" fill="#1e293b" /><path d="M 18 204 L 2 228 H 30 Z" fill="#64748b" />{[50, 98].map(x => wheel(x))}{wheel(148, 23)}</g>
          {[0, 1, 2].map(i => <g key={i}><path d={`M ${CAR(i) - 90} 208 H ${CAR(i) - 64}`} stroke="#1e293b" strokeWidth="8" /><rect x={CAR(i) - 68} y="76" width="136" height="114" rx="8" fill="#fff" fillOpacity="0.45" stroke="#1d4ed8" strokeWidth="3" strokeDasharray="10 8" /></g>)}
        </g>
        {steps.filter(s => at[s] >= 0 && !(drag && drag.s === s)).map(card)}
        {[0, 1, 2].map(i => <g key={i} id={'car-' + i} style={{ pointerEvents: 'none' }}><rect x={CAR(i) - 72} y="60" width="144" height="152" fill="#fff" fillOpacity="0.001" /><rect x={CAR(i) - 72} y="176" width="144" height="38" rx="6" fill="#2563eb" stroke="#1e3a8a" strokeWidth="3" /><rect x={CAR(i) - 72} y="176" width="144" height="38" rx="6" fill="url(#stShade)" />{wheel(CAR(i) - 42)}{wheel(CAR(i) + 42)}</g>)}
        {steps.filter(s => at[s] < 0 || (drag && drag.s === s)).map(card)}
      </svg>
    </Panel>
  );
}
