function Display({ params, lumina }) {
  // Preschool pre-writing: a garden with a grey road from the car to the house. The child puts one finger on the car and
  // drives it. The car only goes ALONG the road: it moves to the nearest road point ahead of it that is near the finger,
  // and never more than a short way at once, so a finger that cuts across the grass leaves the car where the road turns.
  // Lifting the finger leaves the car where it is. params.road: 'straight' | 'bend' | 'zigzag' | 'pond'.
  // It lies on the kit's Art.Scene lawn (seen from above); a finger on the car squashes it and puffs dust.
  const W = 680, H = 450;
  const ROAD = ['straight', 'bend', 'zigzag', 'pond'].includes(params.road) ? params.road : 'straight';
  const NEAR = 45, AHEAD = 80, END = 24; // the finger must be within NEAR of the road; the car moves at most AHEAD along it at once; within END of the house it rolls in

  // The road as points sampled every 3 units, with the distance along the road at each point.
  const road = useMemo(() => {
    let raw = [];
    const line = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let i = raw.length ? 1 : 0; i <= n; i++) raw.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    if (ROAD === 'straight') line([80, 300], [530, 300]);
    else if (ROAD === 'bend') { const P = [[80, 380], [310, -30], [530, 360]]; for (let i = 0; i <= 260; i++) { const t = i / 260, u = 1 - t; raw.push([u * u * P[0][0] + 2 * u * t * P[1][0] + t * t * P[2][0], u * u * P[0][1] + 2 * u * t * P[1][1] + t * t * P[2][1]]); } }
    else if (ROAD === 'zigzag') { const C = [[70, 370], [180, 150], [290, 370], [400, 150], [510, 370]]; for (let k = 1; k < C.length; k++) line(C[k - 1], C[k]); }
    else { const cx = 320, cy = 240, r = 150; for (let i = 0; i <= 300; i++) { const a = (100 + i) * Math.PI / 180; raw.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } }
    const cum = [0];
    for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    return { pts: raw, cum, len: cum[cum.length - 1], d: 'M ' + raw.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ') };
  }, [ROAD]);
  const end = road.pts[road.pts.length - 1];
  const HOUSE = ROAD === 'pond' ? { x: 518, y: 380 } : ROAD === 'zigzag' ? { x: 590, y: 352 } : ROAD === 'bend' ? { x: 596, y: 330 } : { x: 600, y: 278 };

  const [prog, setProg] = useState(0);   // how far along the road the car is
  const [drag, setDrag] = useState(null); // { finger, off }
  const [puff, setPuff] = useState({ n: 0, x: 0, y: 0 }); // juice: each touch on the car, where it was touched
  const svgRef = useRef(null);
  const atLen = s => { const { pts, cum } = road; let i = 0; while (i < cum.length - 1 && cum[i] < s) i++; return i; };
  const idx = atLen(prog);
  const car = road.pts[idx];
  const nb = road.pts[Math.min(road.pts.length - 1, idx + 3)], pb = road.pts[Math.max(0, idx - 3)];
  const heading = Math.atan2(nb[1] - pb[1], nb[0] - pb[0]) * 180 / Math.PI;
  const there = prog >= road.len - 6;

  useEffect(() => {
    lumina.goal(prog >= road.len - 6);
    lumina.scene({
      road: { straight: 'a straight road', bend: 'a road with one big bend', zigzag: 'a zigzag road', pond: 'a road round a pond' }[ROAD],
      car: prog < 8 ? 'at the start of the road' : prog >= road.len - 6 ? 'at the house' : prog < road.len / 2 ? 'part way along the road, nearer the start' : 'part way along the road, nearer the house',
      fingerOnTheCar: !!drag,
    });
  }, [prog, !!drag]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); setDrag({ finger: e.pointerId, off: false }); setPuff(f => ({ n: f.n + 1, x: car[0], y: car[1] })); };
  const onMove = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), { pts, cum } = road;
    let best = -1, bd = NEAR;
    for (let i = idx; i < pts.length && cum[i] <= prog + AHEAD; i++) { const d = Math.hypot(pts[i][0] - p.x, pts[i][1] - p.y); if (d <= bd) { bd = d; best = i; } }
    // Near the house counts as there: a young finger often lifts a little before the end, so the car rolls the last bit.
    if (best >= 0 && cum[best] > prog) setProg(cum[best] >= road.len - END ? road.len : cum[best]);
    const off = best < 0;
    if (off !== drag.off) setDrag(d => (d ? { ...d, off } : d));
  };
  const onUp = e => { if (drag && e.pointerId === drag.finger) setDrag(null); };

  // Marks on the road, ids only, so a play can aim its drags. Never drawn.
  const nMarks = Math.ceil(road.len / 130), marks = Array.from({ length: nMarks }, (_, k) => road.pts[atLen(road.len * (k + 1) / nMarks)]);
  const flowers = [[40, 70, '#f472b6'], [130, 430, '#fbbf24'], [250, 60, '#fb7185'], [420, 430, '#f472b6'], [640, 70, '#fbbf24'], [470, 40, '#818cf8'], [30, 230, '#fbbf24'], [650, 430, '#fb7185']];

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="trWater" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#0369a1" /></radialGradient>
          <style>{`.trWait{animation:trWait .5s ease-in-out infinite}@keyframes trWait{50%{transform:translate(0,-2px)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="lawn" decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          {flowers.map(([x, y, c], i) => <g key={i} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="0" cy="-7" rx="5" ry="7" fill={c} transform={`rotate(${a})`} />)}<circle r="4.5" fill="#fef08a" /></g>)}
          {/* a hedge along the top */}
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 60 + 10} cy="6" r="34" fill="#365314" />)}
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 60 + 10} cy="6" r="34" fill={Art.fill.sheen} />)}
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 60 + 22} cy="0" r="18" fill="#4d7c0f" opacity="0.7" />)}
          <rect y="36" width={W} height="14" fill="#000" opacity="0.1" filter={Art.filter.soft} />
          {ROAD === 'pond' && <g>
            <ellipse cx="320" cy="246" rx="100" ry="90" fill="#000" opacity="0.18" />
            <ellipse cx="320" cy="240" rx="98" ry="88" fill="url(#trWater)" stroke="#a3e635" strokeWidth="5" /><ellipse cx="320" cy="240" rx="95" ry="85" fill={Art.fill.water} opacity="0.6" />
            <ellipse cx="290" cy="215" rx="26" ry="16" fill="#16a34a" /><path d="M 290 215 L 314 207 L 312 221 Z" fill="#0369a1" />
            <ellipse cx="355" cy="275" rx="20" ry="13" fill="#16a34a" /><circle cx="350" cy="270" r="6" fill="#f9a8d4" />
            <path d="M 250 260 q 16 -6 32 0 M 330 200 q 14 -5 28 0" stroke="#e0f2fe" strokeWidth="2.5" fill="none" opacity="0.7" />
            <text x="340" y="235" fontSize="34" textAnchor="middle">🦆</text>
          </g>}
          {/* the road: kerb, surface, shine, dashed centre line */}
          <path d={road.d} fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="66" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 5)" />
          <path d={road.d} fill="none" stroke="#a8a29e" strokeWidth="64" strokeLinecap="round" strokeLinejoin="round" />
          <path d={road.d} fill="none" stroke="#57534e" strokeWidth="54" strokeLinecap="round" strokeLinejoin="round" />
          <path d={road.d} fill="none" stroke="#78716c" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
          <path d={road.d} fill="none" stroke="#fef3c7" strokeWidth="3.5" strokeDasharray="12 12" strokeLinecap="round" />
          {/* the house at the end of the road */}
          <g id="house" transform={`translate(${HOUSE.x} ${HOUSE.y})`}>
            <Art.Shadow x={0} y={44} w={120} />
            <rect x="-42" y="-14" width="84" height="58" fill="#fde68a" stroke="#92400e" strokeWidth="2" /><rect x="-42" y="-14" width="84" height="58" fill={Art.fill.shade} />
            <path d="M -54 -12 L 0 -58 L 54 -12 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.5" strokeLinejoin="round" /><path d="M -54 -12 L 0 -58 L 54 -12 Z" fill={Art.fill.shade} />
            <rect x="22" y="-52" width="12" height="22" fill="#78350f" />
            <rect x="-12" y="10" width="24" height="34" rx="3" fill="#7c2d12" /><circle cx="6" cy="28" r="2.5" fill="#fbbf24" />
            <rect x="-34" y="0" width="16" height="16" fill="#bae6fd" stroke="#92400e" strokeWidth="2" /><rect x="18" y="0" width="16" height="16" fill="#bae6fd" stroke="#92400e" strokeWidth="2" />
          </g>
          {marks.map((m, i) => <circle key={i} id={'mark-' + (i + 1)} cx={m[0]} cy={m[1]} r="3" fill="transparent" />)}
          {there || prog > 0 ? null : <circle cx={road.pts[0][0]} cy={road.pts[0][1]} r="40" fill="none" stroke="#e2e8f0" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="6 6" />}
        </g>
        {/* the car, seen from above, turned the way the road goes */}
        <g id="car" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none' }} transform={`translate(${car[0]} ${car[1]})`}>
          <circle r="40" fill="transparent" />
          <g transform={`rotate(${heading})`}><g className={drag && drag.off ? 'trWait' : ''}><Art.Bounce play={puff.n || null} kind="squash">
            <rect x="-29" y="-15" width="60" height="34" rx="10" fill="#000" opacity="0.3" />
            {[[-17, -17], [17, -17], [-17, 17], [17, 17]].map(([x, y]) => <rect key={x + ',' + y} x={x - 7} y={y - 4} width="14" height="8" rx="3" fill="#111827" />)}
            <rect x="-30" y="-16" width="60" height="32" rx="10" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
            <rect x="-30" y="-16" width="60" height="32" rx="10" fill={Art.fill.sheen} />
            <path d="M 6 -12 Q 16 0 6 12 L -2 11 Q 4 0 -2 -11 Z" fill="#bae6fd" stroke="#1e3a8a" strokeWidth="1.5" />
            <path d="M -14 -11 Q -20 0 -14 11 L -19 10 Q -24 0 -19 -10 Z" fill="#93c5fd" />
            <circle cx="28" cy="-10" r="3" fill="#fef9c3" /><circle cx="28" cy="10" r="3" fill="#fef9c3" />
            <rect x="-28" y="-12" width="3" height="5" fill="#ef4444" /><rect x="-28" y="7" width="3" height="5" fill="#ef4444" />
          </Art.Bounce></g></g>
        </g>
        {puff.n > 0 && <Art.Burst x={puff.x} y={puff.y} kind="dust" play={puff.n} size={0.8} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
