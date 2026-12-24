function Display({ params, lumina }) {
  // A night sky over a hill, East on the left and West on the right. A star pattern or the Moon sits on its path
  // across the sky: up from the East edge, over the top, down to the West edge and under the ground. Through the night
  // everything in the sky moves the same way the Sun does, East to West, and sets under the West edge.
  // Path angle `a`: 0 = the East edge of the ground, 90 = top of the sky, 180 = the West edge; above 180 it has set.
  // params.thing: 'orion' | 'moon'; params.startAt: where it is at the time the ask names;
  // params.want: 'later' (moved on West, still up), 'earlier' (back toward the East, still up), 'set' (under the West edge).
  const thing = params?.thing === 'moon' ? 'moon' : 'orion';
  const startAt = typeof params?.startAt === 'number' ? params.startAt : 40;
  // params.sunCue: draw the last glow of sunset just over the West edge, where the Sun went down (a cue from the world
  // for which way the sky turns, for children who cannot read East and West yet).
  const sunCue = params?.sunCue === true;
  const want = params?.want === 'earlier' || params?.want === 'set' ? params.want : 'later';

  // One pair of edges for the goal, the scene words and the fade: below RISE_AT it is still under the East ground,
  // above SET_AT it has gone under the West ground; between them it is up.
  const RISE_AT = 5, SET_AT = 178;
  const W = 680, H = 500, CX = 340, GY = 340, R = 250;
  const [at, setAt] = useState(startAt);
  const rad = (d) => (d * Math.PI) / 180;
  const pathPt = (a) => ({ x: CX - R * Math.cos(rad(a)), y: GY - R * Math.sin(rad(a)) });
  const name = thing === 'moon' ? 'the Moon' : 'Orion';

  const whereWords = (a) => {
    if (a > SET_AT) return 'under the ground past the West edge (it has set)';
    if (a < RISE_AT) return 'under the ground at the East edge (not up yet)';
    if (a < 22) return 'low in the East, near the ground';
    if (a > 158) return 'low in the West, near the ground';
    if (a < 70) return 'part way up in the East';
    if (a > 110) return 'part way up in the West';
    return 'high in the sky';
  };

  useEffect(() => {
    const moved = at - startAt;
    const up = at >= RISE_AT && at <= SET_AT;
    const met = want === 'later' ? moved >= 30 && up
      : want === 'earlier' ? moved <= -30 && up
      : at > SET_AT;
    lumina.goal(met);
    lumina.scene({
      view: 'the night sky over a hill; East on the left, West on the right; a dashed path goes up from the East edge, over the sky and down past the West edge',
      [thing === 'moon' ? 'moon' : 'orion']: whereWords(at),
      sunsetGlow: sunCue ? 'an orange glow low over the West edge, where the Sun went down this evening' : undefined,
      startMark: 'a dashed outline where ' + name + ' was at the time in the ask: ' + whereWords(startAt),
    });
  }, [at]);

  const moveIt = (p) => {
    if (Math.abs(Math.hypot(p.x - CX, p.y - GY) - R) > 80) return;
    let a = (Math.atan2(GY - p.y, CX - p.x) * 180) / Math.PI;
    if (a < -90) a += 360;
    setAt(Math.max(2, Math.min(205, a)));
  };

  const ORION = [[-26, -40], [24, -36], [-11, 0], [0, 3], [11, 6], [-24, 40], [27, 43]];
  const LINKS = [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]];
  const drawThing = (ghost) => thing === 'moon' ? (
    <g>
      {ghost ? <circle r="30" fill="none" stroke="#a9c4f0" strokeWidth="2.5" strokeDasharray="6 5" /> : <g><circle r="54" fill={Art.fill.glow} opacity="0.5" /><g><circle r="30" fill="#d9dfe8" /><g fill="#a9b4c6"><ellipse cx="-10" cy="-10" rx="10" ry="8" /><ellipse cx="6" cy="-13" rx="7" ry="5" /><ellipse cx="-13" cy="5" rx="7" ry="9" /><ellipse cx="8" cy="4" rx="5" ry="4" /></g><g fill="#c3ccd9" stroke="#f8fafc" strokeWidth="1"><circle cx="12" cy="15" r="4" /><circle cx="-2" cy="20" r="3" /><circle cx="20" cy="-2" r="2.6" /></g><circle r="30" fill={Art.fill.sheen} stroke="#fffbea" strokeWidth="1.8" /></g></g>}
    </g>
  ) : (
    <g>
      <rect x="-42" y="-54" width="84" height="108" rx="14" fill={ghost ? 'none' : '#22365e'} fillOpacity={ghost ? 0 : 0.3} stroke={ghost ? '#a9c4f0' : 'none'} strokeWidth="2" strokeDasharray={ghost ? '6 5' : undefined} />
      {!ghost && LINKS.map(([i, j], k) => <line key={k} x1={ORION[i][0]} y1={ORION[i][1]} x2={ORION[j][0]} y2={ORION[j][1]} stroke="#a9c4f0" strokeOpacity="0.6" strokeWidth="1.5" />)}
      {!ghost && ORION.map(([x, y], k) => <g key={k}><circle cx={x} cy={y} r="13" fill={Art.fill.glow} opacity="0.55" /><path d={`M ${x} ${y - 8} L ${x + 1.8} ${y - 1.8} L ${x + 8} ${y} L ${x + 1.8} ${y + 1.8} L ${x} ${y + 8} L ${x - 1.8} ${y + 1.8} L ${x - 8} ${y} L ${x - 1.8} ${y - 1.8} Z`} fill="#fffbe0" /><circle cx={x} cy={y} r="3.6" fill="#fffbe0" /></g>)}
    </g>
  );

  const spots = [];
  for (let a = 5; a <= 205; a += 5) spots.push({ a, ...pathPt(a) });
  const here = pathPt(at), start = pathPt(startAt);
  const set = at > SET_AT || at < RISE_AT;

  return (
    <Panel title="Night Sky Path" caption={'Drag ' + name + ' along its path.'}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        <Art.Sky w={W} h={GY + 30} time="night" />
        {sunCue && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id="sunset-glow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#fb923c" stopOpacity="0.75" />
                <stop offset="0.5" stopColor="#f97316" stopOpacity="0.3" />
                <stop offset="1" stopColor="#f97316" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx={W - 70} cy={GY + 4} rx="190" ry="120" fill="url(#sunset-glow)" />
          </g>
        )}
        {[[60, 90], [210, 30], [300, 150], [640, 110], [500, 110], [230, 250], [420, 230], [120, 140], [580, 200]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={1.5 + (k % 3) * 0.5} fill="#e8f1ff" opacity="0.8" />
        ))}

        <g transform={'translate(' + start.x + ' ' + start.y + ')'} pointerEvents="none">{drawThing(true)}</g>

        <path d={'M -4 ' + GY + ' Q 170 ' + (GY - 30) + ' 340 ' + (GY - 6) + ' T 684 ' + (GY - 2) + ' L 684 ' + (H + 4) + ' L -4 ' + (H + 4) + ' Z'} fill="#12392f" stroke="#46a886" strokeWidth="2.5" />
        <g pointerEvents="none">
          <path d={'M -4 ' + (GY + 66) + ' Q 200 ' + (GY + 30) + ' 420 ' + (GY + 62) + ' T 684 ' + (GY + 50) + ' L 684 ' + (H + 4) + ' L -4 ' + (H + 4) + ' Z'} fill="#0e2d28" stroke="#2f7f68" strokeWidth="1.6" />
          <path d={[40, 130, 210, 300, 380, 470, 250, 90].map((x, k) => 'M ' + x + ' ' + (GY + 100 + (k * 23) % 50) + ' l -5 -10 m 5 10 v -14 m 0 14 l 6 -9').join(' ')} stroke="#46a886" strokeOpacity="0.6" strokeWidth="2" fill="none" strokeLinecap="round" />
          {[[262, 0.8], [292, 1.05], [322, 0.7]].map(([x, s], k) => <g key={k} transform={'translate(' + x + ' ' + (GY + 52) + ') scale(' + s + ')'}><rect x="-3" y="-8" width="6" height="12" fill="#5b3a1e" /><path d="M 0 -62 L 13 -38 H 7 L 19 -20 H 11 L 24 -4 H -24 L -11 -20 H -19 L -7 -38 H -13 Z" fill="#174a3a" stroke="#4fb592" strokeWidth="1.6" strokeLinejoin="round" /></g>)}
        </g>
        <text x="22" y="36" fill="#e2e8f0" fontSize="20" fontWeight="700">East</text>
        <text x={W - 22} y="36" fill="#e2e8f0" fontSize="20" fontWeight="700" textAnchor="end">West</text>

        <path d={'M ' + pathPt(2).x + ' ' + pathPt(2).y + ' A ' + R + ' ' + R + ' 0 1 1 ' + pathPt(205).x + ' ' + pathPt(205).y} fill="none" stroke="#a9c4f0" strokeOpacity="0.65" strokeWidth="2.5" strokeDasharray="6 5" />
        <Handle id="sky-thing" x={here.x} y={here.y} r={36} onDrag={moveIt} onDrop={moveIt}>
          <g opacity={set ? 0.5 : 1}>{drawThing(false)}</g>
        </Handle>
        {spots.map((s) => <circle key={s.a} id={'spot-' + s.a} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}
      </svg>
    </Panel>
  );
}
