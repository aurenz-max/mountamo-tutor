function Display({ params, lumina }) {
  // Tree Through the Year (preschool, ready for kindergarten): one apple tree and a round year dial. The child turns
  // the dial (drag the little sun around it, or tap a part of the ring and the year rolls forward to it) and the tree
  // changes with the year, live: bare and snowy in winter, blossoms and new leaves in spring, a full green crown with
  // apples ripening to red at the end of summer, then orange leaves that fall into a pile. The seasons come in one
  // order, round and round, and each brings its own weather and its own tree.
  // params.start: where the dial points at the start, in degrees clockwise from the top (0 the middle of winter, 90
  //   the middle of spring, 180 the middle of summer, 270 the middle of fall).
  // params.want: what the friend wants: 'leaf-pile' (fallen leaves to jump in), 'snow' (snow to play in), 'apples'
  //   (red apples ripe on the tree), 'spring' (it is spring).
  // params.friend: 'bunny' | 'bear' | 'dog' | 'cat', the kit's Buddy waiting by the tree.
  // params.say: true asks the child to say which season comes next before turning the dial.
  const W = 680, H = 460, GROUND = 392;
  const norm = a => ((a % 360) + 360) % 360;
  const start = norm(Number(params.start) || 0);
  const want = ['leaf-pile', 'snow', 'apples', 'spring'].includes(params.want) ? params.want : 'snow';
  const friend = ['bunny', 'bear', 'dog', 'cat'].includes(params.friend) ? params.friend : 'bunny';
  const [deg, setDeg] = useState(start);
  const [goal, setGoal] = useState(null); // a tapped place the year is rolling forward to
  const [drag, setDrag] = useState(false);
  const svgRef = useRef(null);
  const DIAL = { x: 116, y: 330, r: 86 };

  // The year rolls forward to a tapped place, a few degrees a frame.
  useEffect(() => {
    if (goal === null) return;
    let raf = 0;
    const step = () => {
      setDeg(d => {
        const left = norm(goal - d);
        if (left < 4) { setGoal(null); return goal; }
        return norm(d + Math.min(6, left));
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [goal]);

  const angleAt = e => { const p = svgPoint(svgRef.current, e); return norm((Math.atan2(p.x - DIAL.x, -(p.y - DIAL.y)) * 180) / Math.PI); };
  const onDown = e => { e.preventDefault(); e.stopPropagation(); svgRef.current.setPointerCapture(e.pointerId); setGoal(null); setDrag(true); };
  const onMove = e => { if (drag) setDeg(angleAt(e)); };
  const onUp = e => { if (drag) { setDeg(angleAt(e)); setDrag(false); } };
  const onRing = e => { if (!drag) setGoal(angleAt(e)); };

  // What the year looks like at this point of the dial.
  const SEASONS = ['winter', 'spring', 'summer', 'fall'];
  const season = SEASONS[Math.floor(norm(deg + 45) / 90) % 4];
  const part = (() => { const p = (norm(deg + 45) % 90) / 90; return p < 0.34 ? 'early' : p < 0.67 ? 'middle' : 'late'; })();
  const inside = (a, b) => (a <= b ? deg >= a && deg <= b : deg >= a || deg <= b);
  const leaves = season === 'winter' ? 0 : season === 'spring' ? Math.min(0.75, (norm(deg - 45) / 90) * 0.9) : season === 'summer' ? 1 : Math.max(0, 1 - norm(deg - 225) / 80);
  const leafColor = season === 'spring' ? '#86efac' : season === 'summer' ? '#16a34a' : deg < 255 ? '#f59e0b' : deg < 285 ? '#ea580c' : '#b91c1c';
  const blossoms = season === 'spring' ? Math.max(0, 1 - Math.abs(deg - 85) / 50) : 0;
  const apples = inside(150, 292) ? 1 : 0;
  const red = inside(205, 292);
  const pile = inside(250, 328);
  const snow = inside(322, 40);
  const falling = inside(232, 312);
  const sky = { winter: '#24324c', spring: '#174a73', summer: '#0c3d80', fall: '#2f2b52' }[season];
  const grass = snow ? '#cbd8ec' : season === 'fall' ? '#4d441b' : '#17603a';

  const met = { 'leaf-pile': pile && season === 'fall', snow, apples: red && apples > 0, spring: season === 'spring' }[want];
  const key = (() => {
    if (!params.say) return null;
    return SEASONS[(SEASONS.indexOf(SEASONS[Math.floor(norm(start + 45) / 90) % 4]) + 1) % 4];
  })();
  useEffect(() => {
    if (!key) return;
    const i = SEASONS.indexOf(key), skip = SEASONS[(i + 1) % 4], back = SEASONS[(i + 2) % 4];
    lumina.answer(key, [
      { says: skip, because: 'thinks the seasons jump from cold to hot, skipping one' },
      { says: back, because: 'thinks the seasons go backwards' },
    ], ['spring', 'summer', 'fall', 'winter']);
  }, []);

  const treeWords = [
    leaves === 0 ? 'bare branches with no leaves' : `${leaves > 0.9 ? 'a full crown of' : 'some'} ${season === 'fall' ? 'orange and red' : season === 'spring' ? 'small new green' : 'dark green'} leaves`,
    blossoms > 0.2 ? 'pink blossoms' : null,
    apples ? (red ? 'ripe red apples' : 'small green apples') : null,
    snow ? 'snow on the branches' : null,
  ].filter(Boolean).join(', ');
  useEffect(() => {
    lumina.goal(!!met && !drag && goal === null);
    lumina.scene({
      yearDial: `points to ${part} ${season}`,
      tree: treeWords,
      ground: snow ? 'covered in snow' : pile ? 'a big pile of fallen leaves under the tree' : season === 'spring' ? 'green grass with little flowers' : 'grass',
      weather: { winter: 'cold, snow falling', spring: 'mild, a little rain', summer: 'hot and sunny', fall: 'cool and windy, leaves blowing' }[season],
      friend: `${friend} waiting by the tree`,
      turning: drag || goal !== null ? 'yes' : 'no',
    });
  }, [season, part, treeWords, pile, snow, drag, goal !== null]);

  const T = 'all .6s ease';
  // The crown: the same clumps every season; their size and colour come from the year.
  const CLUMPS = [[0, -232, 62], [-64, -206, 50], [64, -206, 50], [-96, -160, 42], [96, -160, 42], [-40, -170, 54], [40, -170, 54], [0, -150, 48], [0, -286, 40]];
  const APPLES = [[-60, -186], [36, -214], [78, -150], [-24, -140], [-86, -136], [20, -262]];
  const BLOOM = [[-70, -220], [-20, -258], [30, -240], [80, -196], [-100, -170], [50, -150], [-40, -150], [10, -196], [-60, -260], [90, -238], [100, -150], [-10, -300]];
  const tree = <g transform={`translate(430 ${GROUND})`} style={{ pointerEvents: 'none' }}>
    <ellipse cx="0" cy="4" rx="130" ry="14" fill="#0f172a" opacity="0.25" filter="url(#tySoft)" />
    {/* the trunk and its branches */}
    <path d="M -22 0 C -18 -60 -14 -110 -10 -150 L -60 -210 L -52 -216 L -4 -164 L 0 -250 L 10 -250 L 12 -170 L 66 -222 L 74 -214 L 18 -150 C 20 -100 24 -50 28 0 Z" fill="url(#tyBark)" />
    <path d="M -40 -190 L -96 -176 L -92 -168 L -36 -180 Z M 40 -190 L 104 -178 L 100 -170 L 36 -180 Z" fill="#78350f" />
    <path d="M -8 -40 q 6 -20 0 -40 M 8 -90 q -6 -20 0 -40" stroke="#451a03" strokeWidth="3" fill="none" opacity="0.5" />
    <path d="M -60 -212 L -52 -218 M 0 -252 L 10 -252 M 66 -224 L 74 -216 M -96 -178 L -92 -170 M 104 -180 L 100 -172" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity={snow ? 0.95 : 0} style={{ transition: T }} />
    <g style={{ transform: `scale(${0.25 + 0.75 * leaves})`, transformOrigin: '0px -200px', opacity: leaves > 0.02 ? 1 : 0, transition: T }}>
      {CLUMPS.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill={leafColor} stroke={Art.line(leafColor)} strokeOpacity="0.25" strokeWidth="2" style={{ transition: 'fill .8s ease' }} />)}
      {CLUMPS.map(([x, y, r], k) => <circle key={'h' + k} cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.45} fill="#fff" opacity="0.12" />)}
      {CLUMPS.map(([x, y, r], k) => <circle key={'s' + k} cx={x} cy={y} r={r} fill={Art.fill.shade} />)}
    </g>
    <g opacity={blossoms} style={{ transition: T }}>
      {BLOOM.map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}>
        {[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-6" r="6" fill="#fbcfe8" transform={`rotate(${a})`} />)}
        <circle r="3.5" fill="#f472b6" />
      </g>)}
    </g>
    <g opacity={apples} style={{ transition: T }}>
      {APPLES.map(([x, y], k) => <g key={k} transform={`translate(${x} ${y}) scale(${red ? 1 : 0.7})`} style={{ transition: T }}>
        <circle r="13" fill={red ? '#dc2626' : '#84cc16'} stroke="#7f1d1d" strokeOpacity="0.4" strokeWidth="2" style={{ transition: 'fill .8s ease' }} />
        <circle cx="-4" cy="-4" r="4" fill="#fff" opacity="0.5" />
        <path d="M 0 -12 l 2 -7" stroke="#78350f" strokeWidth="2.5" />
      </g>)}
    </g>
  </g>;

  const dial = (() => {
    const QUARTERS = [
      { s: 'winter', a: 0, fill: '#bfdbfe', icon: '❄️' },
      { s: 'spring', a: 90, fill: '#bbf7d0', icon: '🌸' },
      { s: 'summer', a: 180, fill: '#fde68a', icon: '☀️' },
      { s: 'fall', a: 270, fill: '#fdba74', icon: '🍂' },
    ];
    const pt = (a, r) => [DIAL.x + r * Math.sin((a * Math.PI) / 180), DIAL.y - r * Math.cos((a * Math.PI) / 180)];
    const wedge = (a0, a1, r0, r1) => { const [x0, y0] = pt(a0, r1), [x1, y1] = pt(a1, r1), [x2, y2] = pt(a1, r0), [x3, y3] = pt(a0, r0); return `M ${x0} ${y0} A ${r1} ${r1} 0 0 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 0 0 ${x3} ${y3} Z`; };
    const [hx, hy] = pt(deg, DIAL.r - 26);
    return <g>
      <circle cx={DIAL.x} cy={DIAL.y + 6} r={DIAL.r + 8} fill="#0f172a" opacity="0.3" filter="url(#tySoft)" style={{ pointerEvents: 'none' }} />
      <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r + 6} fill="#1e293b" stroke="#64748b" strokeWidth="3" style={{ pointerEvents: 'none' }} />
      <g id="ring" onClick={onRing} style={{ cursor: 'pointer' }}>
        {QUARTERS.map(q => <path key={q.s} d={wedge(q.a - 44, q.a + 44, 30, DIAL.r)} fill={q.fill} stroke={Art.line(q.fill)} strokeOpacity="0.2" strokeWidth="2" />)}
        {QUARTERS.map(q => { const [x, y] = pt(q.a, DIAL.r - 26); return q.s === 'spring' ? <g key="ispring" transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy="-9" rx="7" ry="9" fill="#f9a8d4" stroke="#db2777" strokeWidth="1.5" transform={`rotate(${a})`} />)}<circle r="4.5" fill="#fde047" stroke="#d97706" strokeWidth="1.5" /></g> : <Drawn key={'i' + q.s} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="38" style={{ pointerEvents: 'none', filter: q.s === 'fall' ? 'hue-rotate(-75deg) saturate(1.5)' : undefined }}>{q.icon}</Drawn>; })}
      </g>
      {/* the arrow from the middle round to the little sun on the ring */}
      <g style={{ pointerEvents: 'none' }}>
        <line x1={DIAL.x} y1={DIAL.y} x2={hx} y2={hy} stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
        <circle cx={DIAL.x} cy={DIAL.y} r="14" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
      </g>
      {Array.from({ length: 12 }, (_, k) => { const [x, y] = pt(k * 30, DIAL.r - 26); return <circle key={k} id={'month-' + k} cx={x} cy={y} r="2" fill="transparent" style={{ pointerEvents: 'none' }} />; })}
      <g id="year-handle" onPointerDown={onDown} transform={`translate(${hx} ${hy})`} style={{ cursor: 'grab', touchAction: 'none' }}>
        <circle r="36" fill="transparent" />
        <circle r="27" fill="none" stroke="#f8fafc" strokeWidth="5" />
        <circle r="27" fill="none" stroke="#0ea5e9" strokeWidth="3" strokeDasharray="6 5" />
      </g>
    </g>;
  })();

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(false)}
        style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="tyBark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#78350f" /><stop offset="0.45" stopColor="#a16207" /><stop offset="1" stopColor="#713f12" /></linearGradient>
          <radialGradient id="tyGlow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.9" /><stop offset="0.5" stopColor="#fde047" stopOpacity="0.35" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <linearGradient id="tyHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b4e72" stopOpacity="0" /><stop offset="1" stopColor="#3b4e72" stopOpacity="0.55" /></linearGradient>
          <filter id="tySoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <Art.Defs />
        <style>{`.tySnow{animation:tySnow 5s linear infinite}@keyframes tySnow{from{transform:translateY(-20px)}to{transform:translateY(420px)}}
.tyLeaf{animation:tyLeaf 4.5s ease-in infinite}@keyframes tyLeaf{0%{transform:translate(0,0) rotate(0);opacity:0}10%{opacity:1}100%{transform:translate(-70px,200px) rotate(320deg);opacity:0}}
.tyRain{animation:tyRain .9s linear infinite}@keyframes tyRain{from{transform:translateY(0);opacity:.8}to{transform:translateY(120px);opacity:0}}
.tyCloud{animation:tyDrift 26s ease-in-out infinite alternate}@keyframes tyDrift{to{transform:translateX(50px)}}
.tyRays{transform-origin:590px 70px;animation:tySpin 24s linear infinite}@keyframes tySpin{to{transform:rotate(360deg)}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill={sky} style={{ transition: 'fill .8s ease' }} />
        <rect width={W} height={GROUND} rx="14" fill="url(#tyHaze)" style={{ pointerEvents: 'none' }} />
        <g style={{ pointerEvents: 'none' }}>
          {/* the sun: high and hot in summer, low and pale in winter */}
          <g style={{ transform: `translateY(${{ winter: 70, spring: 24, summer: 0, fall: 40 }[season]}px)`, opacity: season === 'winter' ? 0.55 : 1, transition: T }}>
            <Art.Sun x={590} y={70} r={34} />
          </g>
          <g className="tyCloud"><Art.Cloud x={328} y={64} s={0.95} /></g>
          {season === 'spring' && Array.from({ length: 8 }, (_, k) => <line key={k} className="tyRain" x1={300 + k * 9} y1="92" x2={296 + k * 9} y2="104" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" style={{ animationDelay: (k * 0.11).toFixed(2) + 's' }} />)}
          <path d="M 220 330 Q 360 270 500 310 T 680 290 V 400 H 220 Z" fill={snow ? '#9fb2cd' : season === 'fall' ? '#5d6330' : '#1f6a4a'} opacity="0.8" style={{ transition: 'fill .8s ease' }} />
          <path d={`M 0 ${GROUND - 10} Q 340 ${GROUND - 24} ${W} ${GROUND - 10} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={grass} style={{ transition: 'fill .8s ease' }} />
          {!snow && Array.from({ length: 30 }, (_, k) => <path key={k} d={`M ${236 + k * 15} ${448 - (k % 3) * 5} l 4 -12 l 3 12 l 4 -9 l 2 9`} fill={season === 'fall' ? '#65a30d' : '#15803d'} />)}
          {season === 'spring' && [270, 330, 540, 610, 640].map((x, k) => <g key={k} transform={`translate(${x} ${420 + (k % 2) * 14})`}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="0" cy="-5" r="5" fill={k % 2 ? '#fde047' : '#f9a8d4'} transform={`rotate(${a})`} />)}<circle r="3" fill="#f59e0b" /></g>)}
        </g>
        {tree}
        <g opacity={pile ? 1 : 0} style={{ transition: T, pointerEvents: 'none' }}>
          {Array.from({ length: 26 }, (_, k) => <ellipse key={k} cx={346 + (k * 37) % 170} cy={GROUND + 6 - (k % 4) * 7} rx="16" ry="8" fill={['#f59e0b', '#ea580c', '#b91c1c', '#facc15'][k % 4]} transform={`rotate(${(k * 47) % 60 - 30} ${346 + (k * 37) % 170} ${GROUND + 6 - (k % 4) * 7})`} />)}
        </g>
        {snow && <g style={{ pointerEvents: 'none' }}>
          <path d={`M 230 ${GROUND - 4} Q 430 ${GROUND - 30} 640 ${GROUND - 4} Z`} fill="#fff" />
          {Array.from({ length: 18 }, (_, k) => <circle key={k} className="tySnow" cx={240 + ((k * 53) % 430)} cy={-10 - (k % 5) * 60} r={3 + (k % 3)} fill="#fff" style={{ animationDelay: (k * 0.28).toFixed(2) + 's' }} />)}
        </g>}
        {falling && <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 7 }, (_, k) => <ellipse key={k} className="tyLeaf" cx={380 + k * 22} cy={190 + (k % 3) * 20} rx="9" ry="5" fill={['#f59e0b', '#ea580c', '#b91c1c'][k % 3]} style={{ animationDelay: (k * 0.6).toFixed(1) + 's' }} />)}
        </g>}
        <g style={{ pointerEvents: 'none' }}>
          <Buddy kind={friend} x={606} y={GROUND + 4} size={0.62} mood="happy" />
        </g>
        {dial}
      </svg>
    </Panel>
  );
}
