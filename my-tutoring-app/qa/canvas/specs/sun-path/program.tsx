function Display({ params, lumina }) {
  // A park seen from the side: a tree on the ground, East on the left, West on the right, and the sky above. The Sun
  // moves only along its path across the sky (a half circle from the East edge of the ground to the West edge).
  // Path angle `a`: 0 = on the ground at the East edge, 90 = top of the sky, 180 = on the ground at the West edge.
  // The tree's shadow falls on the ground on the side away from the Sun, long when the Sun is low, short when high.
  // params.sunAt: where the Sun starts on its path (omit to start with the Sun in the box, off the sky);
  // params.want: 'shadow' (put the Sun where it casts the shadow drawn at params.shadowAt), 'morning', 'noon', 'evening';
  // params.liveShadow: the tree casts its shadow as the Sun moves (false: only the photo shadow is drawn).
  const want = typeof params?.want === 'string' ? params.want : 'morning';
  const startAt = typeof params?.sunAt === 'number' ? params.sunAt : null;
  const shadowAt = typeof params?.shadowAt === 'number' ? params.shadowAt : 140;
  const liveShadow = params?.liveShadow !== false;
  // params.match (shadow problems): 'near' (default, within 15 degrees of the shadow's Sun), 'side' (the Sun anywhere on the
  // side opposite the shadow), 'sideHigh' (opposite side and above halfway: a short shadow means a high Sun).
  const match = params?.match === 'side' || params?.match === 'sideHigh' ? params.match : 'near';

  const W = 680, H = 500, CX = 340, GY = 380, R = 290, TREE = 130;
  const [sunAt, setSunAt] = useState(startAt);
  const rad = (d) => (d * Math.PI) / 180;
  const pathPt = (a) => ({ x: CX - R * Math.cos(rad(a)), y: GY - R * Math.sin(rad(a)) });
  const clampA = (a) => Math.max(8, Math.min(172, a));

  // Shadow on the ground: from the tree's foot to a tip, away from the Sun. Drawn as a flat wedge just below the
  // horizon line so it reads as lying on the grass.
  const shadowLen = (a) => {
    const elev = Math.min(a, 180 - a);
    return Math.min(300, TREE / Math.tan(rad(Math.max(elev, 1))));
  };
  const shadowPath = (a) => {
    const L = Math.max(14, shadowLen(a));
    const dir = a < 90 ? 1 : a > 90 ? -1 : 0;
    if (dir === 0) return 'M ' + (CX - 22) + ' ' + (GY + 14) + ' Q ' + CX + ' ' + (GY + 30) + ' ' + (CX + 22) + ' ' + (GY + 14) + ' Q ' + CX + ' ' + (GY + 4) + ' ' + (CX - 22) + ' ' + (GY + 14) + ' Z';
    const tip = CX + dir * L;
    return 'M ' + (CX - dir * 10) + ' ' + (GY + 3) + ' L ' + tip + ' ' + (GY + 12) + ' L ' + tip + ' ' + (GY + 34) + ' L ' + (CX - dir * 10) + ' ' + (GY + 24) + ' Z';
  };

  const sideWord = (a) => (a < 80 ? 'the East side' : a > 100 ? 'the West side' : 'the middle');
  const heightWord = (a) => { const e = Math.min(a, 180 - a); return e < 30 ? 'low, near the ground' : e < 62 ? 'part way up' : 'high'; };
  const sunWords = (a) => (a === null ? 'in the box, not in the sky yet' : Math.abs(a - 90) <= 10 ? 'at the top of the sky' : heightWord(a) + ' in the sky on ' + sideWord(a));
  const shadowWords = (a) => {
    if (Math.abs(a - 90) <= 4) return 'a tiny shadow right under the tree';
    const L = shadowLen(a);
    return (L > 160 ? 'a long' : L > 70 ? 'a middle-sized' : 'a short') + ' shadow pointing ' + (a < 90 ? 'West' : 'East');
  };

  useEffect(() => {
    let met = false;
    if (sunAt !== null) {
      if (want === 'shadow') {
        const sameSide = shadowAt < 90 ? sunAt <= 75 : sunAt >= 105;
        const elev = Math.min(sunAt, 180 - sunAt);
        met = match === 'side' ? sameSide : match === 'sideHigh' ? sameSide && elev >= 45 : Math.abs(sunAt - shadowAt) <= 15;
      }
      else if (want === 'morning') met = sunAt <= 55;
      else if (want === 'noon') met = Math.abs(sunAt - 90) <= 18;
      else if (want === 'evening') met = sunAt >= 125;
    }
    lumina.goal(met);
    lumina.scene({
      view: 'a park from the side: a tree on the grass, East on the left, West on the right, the Sun path across the sky',
      sun: sunWords(sunAt),
      treeShadow: liveShadow && sunAt !== null ? shadowWords(sunAt) : undefined,
      photoShadow: want === 'shadow' ? (liveShadow ? 'a dashed outline on the grass: ' : 'the shadow in the photo: ') + shadowWords(shadowAt) : undefined,
    });
  }, [sunAt]);

  const moveSun = (p) => {
    // Only a point near the path moves the Sun: a tap on the Sun in its box leaves it in the box.
    if (Math.abs(Math.hypot(p.x - CX, p.y - GY) - R) > 70) return;
    const a = (Math.atan2(GY - p.y, CX - p.x) * 180) / Math.PI;
    setSunAt(clampA(a < -90 ? 180 : a < 0 ? 0 : a));
  };

  const spots = [];
  for (let a = 10; a <= 170; a += 5) spots.push({ a, ...pathPt(a) });
  const sunP = sunAt === null ? { x: 70, y: 66 } : pathPt(sunAt);
  const pathD = 'M ' + (CX - R) + ' ' + GY + ' A ' + R + ' ' + R + ' 0 0 1 ' + (CX + R) + ' ' + GY;

  return (
    <Panel title="Sun Over the Park" caption="Drag the Sun along its path in the sky.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y="0" width={W} height={GY} fill="#1e3a5f" fillOpacity="0.55" />
        <path d={pathD} fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="6 5" />

        <rect x="0" y={GY} width={W} height={H - GY} fill="#166534" />
        <line x1="0" y1={GY} x2={W} y2={GY} stroke="#4ade80" strokeWidth="3" />
        <text x="24" y={GY + 74} fill="#e2e8f0" fontSize="22" fontWeight="700">East</text>
        <text x={W - 24} y={GY + 74} fill="#e2e8f0" fontSize="22" fontWeight="700" textAnchor="end">West</text>

        {want === 'shadow' && (
          <path id="photo-shadow" d={shadowPath(shadowAt)} fill={liveShadow ? 'none' : '#052e16'} fillOpacity={liveShadow ? 0 : 0.85}
            stroke={liveShadow ? '#e2e8f0' : '#052e16'} strokeWidth="2.5" strokeDasharray={liveShadow ? '6 5' : undefined} />
        )}
        {liveShadow && sunAt !== null && <path id="tree-shadow" d={shadowPath(sunAt)} fill="#052e16" fillOpacity="0.85" />}

        <rect x={CX - 9} y={GY - 70} width="18" height="72" rx="4" fill="#92400e" />
        <circle cx={CX} cy={GY - 92} r="44" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
        <circle cx={CX - 26} cy={GY - 70} r="26" fill="#22c55e" stroke="#15803d" strokeWidth="3" />
        <circle cx={CX + 26} cy={GY - 70} r="26" fill="#22c55e" stroke="#15803d" strokeWidth="3" />

        {startAt === null && (
          <rect x="22" y="18" width="96" height="96" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray={sunAt === null ? undefined : '6 5'} />
        )}

        {spots.map((s) => <circle key={s.a} id={'spot-' + s.a} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}

        <Handle id="sun" x={sunP.x} y={sunP.y} r={30} onDrag={moveSun} onDrop={moveSun}>
          <circle cx="0" cy="0" r="40" fill="#fbbf24" fillOpacity="0.18" />
          <circle cx="0" cy="0" r="30" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
        </Handle>
      </svg>
    </Panel>
  );
}
