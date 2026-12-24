function Display({ params, lumina }) {
  // A hill seen from the side under a sky. The Sun moves along its path: up over the sky, and down past either edge
  // of the ground (drawn faint under the grass) for night. The sky is dark when the Sun is down and bright blue when it
  // is up. The stars never move or go away: they are always drawn at their places, and only the bright sky hides them.
  // Path angle `a`: 0 = the East edge of the ground, 90 = top of the sky, 180 = the West edge; below 0 or above 180 the
  // Sun is under the ground.
  // params.sunAt: where the Sun starts; params.want: 'night' (make the star pattern show) or 'pin' (with the Sun up,
  // put the pin where params.find is); params.patterns: [{ name, kind: 'dipper' | 'orion', x, y }].
  const want = params?.want === 'pin' ? 'pin' : 'night';
  const startAt = typeof params?.sunAt === 'number' ? params.sunAt : 90;
  const patterns = Array.isArray(params?.patterns) && params.patterns.length ? params.patterns : [{ name: 'Big Dipper', kind: 'dipper', x: 470, y: 110 }];
  const find = typeof params?.find === 'string' ? params.find : patterns[0].name;

  const W = 680, H = 500, CX = 340, GY = 340, R = 280;
  const [sunAt, setSunAt] = useState(startAt);
  const [pin, setPin] = useState(null);
  const rad = (d) => (d * Math.PI) / 180;
  const pathPt = (a) => ({ x: CX - R * Math.cos(rad(a)), y: GY - R * Math.sin(rad(a)) });
  const elev = sunAt >= 0 && sunAt <= 180 ? Math.min(sunAt, 180 - sunAt) : sunAt < 0 ? sunAt : 180 - sunAt;
  const up = elev >= 8;
  // 0 night, 1 full day. The patterns show fully only once the Sun is 5 degrees under the ground; just above that they
  // are a faint glimmer (a quarter or less), so a Sun at the edge does not look like a night that Check refuses.
  const t = elev <= -5 ? 0 : Math.max(0, Math.min(1, 0.75 + (elev + 5) / 8));
  const starAlpha = 1 - t;
  // The patterns count as seen only when drawn in full: the goal, the drawing and the scene use this one line.
  const starsShow = elev <= -5;
  const mix = (a, b) => Math.round(a + (b - a) * t);
  const sky = 'rgb(' + mix(2, 28) + ',' + mix(6, 110) + ',' + mix(23, 196) + ')';

  const SHAPES = {
    dipper: [[-70, -20], [-40, -14], [-12, -2], [14, 8], [22, 40], [60, 46], [64, 12]],
    orion: [[-34, -50], [30, -46], [-14, 0], [0, 4], [14, 8], [-30, 50], [34, 54]],
  };
  const LINKS = { dipper: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]], orion: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]] };

  const COLS = 8, ROWS = 5, CW = W / COLS, CH = (GY - 20) / ROWS;
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ id: 'cell-' + r + '-' + c, x: c * CW, y: r * CH, cx: c * CW + CW / 2, cy: r * CH + CH / 2 });
  const GONE = { x: 250, y: GY + 40, w: 180, h: 92 };

  const placeWords = (p) => {
    if (p === 'gone') return 'on the card that says the stars are gone';
    const across = p.x < W / 3 ? 'left' : p.x > (2 * W) / 3 ? 'right' : 'middle';
    const height = p.y < GY / 3 ? 'top' : p.y > (2 * GY) / 3 ? 'low' : 'middle';
    return 'in the sky, ' + height + ' ' + across;
  };
  const sunWords = elev < 0 ? 'under the ground: it is night' : !up ? 'right at the edge of the ground' : elev < 35 ? 'low in the sky: it is day' : 'high in the sky: it is day';

  useEffect(() => {
    const target = patterns.find((p) => p.name === find) || patterns[0];
    let met = false;
    // A pin counts when it lands on the pattern: inside the box round its stars, with a margin a K finger needs.
    const onPattern = (p) => { const pts = SHAPES[target.kind].map(([dx, dy]) => [target.x + dx, target.y + dy]); const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return p.x >= Math.min(...xs) - 24 && p.x <= Math.max(...xs) + 24 && p.y >= Math.min(...ys) - 24 && p.y <= Math.max(...ys) + 24; };
    if (want === 'night') met = starsShow;
    // A pin can only go down while the Sun is up; once placed it stays right if the child makes night again to check.
    else met = pin !== null && pin !== 'gone' && onPattern(pin);
    lumina.goal(met);
    lumina.scene({
      view: 'a hill from the side under the sky, with a tree, a house, a pine tree and a cow on it from East to West; the Sun moves along its path over the sky and under the ground',
      sun: sunWords,
      sky: elev < 0 ? 'dark' : up ? 'bright blue' : 'getting light',
      starsSeen: starsShow ? patterns.map((p) => p.name) : [],
      pin: want === 'pin' ? (pin === null ? 'not placed' : placeWords(pin)) : undefined,
    });
  }, [sunAt, pin]);

  const moveSun = (p) => {
    let a = (Math.atan2(GY - p.y, CX - p.x) * 180) / Math.PI;
    if (a < -90) a += 360;
    setSunAt(Math.max(-25, Math.min(205, a)));
  };

  const spots = [];
  for (let a = -25; a <= 205; a += 5) spots.push({ a, ...pathPt(a) });
  const sunP = pathPt(sunAt);
  const pinOn = want === 'pin' && up;

  return (
    <Panel title="Day and Night Sky" caption={want === 'pin' ? 'Drag the Sun along its path. When it is up, tap to put the pin.' : 'Drag the Sun along its path.'}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y="0" width={W} height={GY + 30} fill={sky} />

        {starAlpha > 0.02 && patterns.map((p) => (
          <g key={p.name} opacity={starAlpha} pointerEvents="none">
            {LINKS[p.kind].map(([i, j], k) => (
              <line key={k} x1={p.x + SHAPES[p.kind][i][0]} y1={p.y + SHAPES[p.kind][i][1]} x2={p.x + SHAPES[p.kind][j][0]} y2={p.y + SHAPES[p.kind][j][1]} stroke="#94a3b8" strokeOpacity="0.5" strokeWidth="1.5" />
            ))}
            {SHAPES[p.kind].map(([dx, dy], k) => <circle key={k} cx={p.x + dx} cy={p.y + dy} r="5" fill="#fef9c3" />)}
            <text x={p.x} y={p.y + 82} fill="#e2e8f0" fontSize="16" fontWeight="600" textAnchor="middle">{p.name}</text>
          </g>
        ))}
        {[[60, 40], [210, 60], [300, 200], [620, 230], [560, 40], [230, 290], [400, 270]].map(([x, y], k) => (
          <circle key={'s' + k} cx={x} cy={y} r="2.5" fill="#fef9c3" opacity={starAlpha} pointerEvents="none" />
        ))}

        {pinOn && cells.map((c) => (
          <rect key={c.id} id={c.id} x={c.x} y={c.y} width={CW} height={CH} fill="transparent" style={{ cursor: 'pointer' }} onClick={(e) => { const svg = e.currentTarget.ownerSVGElement; const m = svg && svg.getScreenCTM(); if (!m) { setPin({ x: c.cx, y: c.cy }); return; } const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); setPin({ x: q.x, y: q.y }); }} />
        ))}

        <path d={'M 0 ' + GY + ' Q 170 ' + (GY - 34) + ' 340 ' + (GY - 8) + ' T 680 ' + (GY - 4) + ' L 680 ' + H + ' L 0 ' + H + ' Z'} fill="#166534" />
        {/* Landmarks on the hill, the same by day and by night, so a child can remember a place in the sky as over one of them. */}
        {[['🌳', 90, GY - 12], ['🏡', 250, GY - 20], ['🐄', 590, GY - 2]].map(([e, x, y]) => (
          <Drawn key={e} x={x} y={y} fontSize="58" textAnchor="middle" pointerEvents="none">{e}</Drawn>
        ))}
        <Art.Tree x={430} y={GY + 3} s={0.3} kind="pine" sway={false} />
        <text x="22" y={H - 12} fill="#e2e8f0" fontSize="20" fontWeight="700">East</text>
        <text x={W - 22} y={H - 12} fill="#e2e8f0" fontSize="20" fontWeight="700" textAnchor="end">West</text>
        <path d={'M ' + pathPt(-25).x + ' ' + pathPt(-25).y + ' A ' + R + ' ' + R + ' 0 1 1 ' + pathPt(205).x + ' ' + pathPt(205).y} fill="none" stroke={up ? '#0f172a' : '#64748b'} strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="6 5" pointerEvents="none" />

        {want === 'pin' && (
          <g id="gone-card" style={{ cursor: pinOn ? 'pointer' : 'default' }} opacity={pinOn ? 1 : 0.4} onClick={() => { if (pinOn) setPin('gone'); }}>
            <rect x={GONE.x} y={GONE.y} width={GONE.w} height={GONE.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {[[36, 50, 13], [56, 34, 8], [58, 58, 7]].map(([x, y, r]) => <path key={x} transform={`translate(${GONE.x + x} ${GONE.y + y}) scale(${r})`} d="M 0 -1 L 0.25 -0.25 L 1 0 L 0.25 0.25 L 0 1 L -0.25 0.25 L -1 0 L -0.25 -0.25 Z" fill="#fde047" />)}
            <line x1={GONE.x + 22} y1={GONE.y + 24} x2={GONE.x + 66} y2={GONE.y + 68} stroke="#fb7185" strokeWidth="4" />
            <text x={GONE.x + 120} y={GONE.y + 42} fill="#e2e8f0" fontSize="18" fontWeight="600" textAnchor="middle">Stars</text>
            <text x={GONE.x + 120} y={GONE.y + 66} fill="#e2e8f0" fontSize="18" fontWeight="600" textAnchor="middle">gone</text>
          </g>
        )}

        {spots.map((s) => <circle key={s.a} id={'spot-' + s.a} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}

        {pin !== null && (
          <g transform={`translate(${pin === 'gone' ? GONE.x + GONE.w - 24 : pin.x} ${pin === 'gone' ? GONE.y + 30 : pin.y})`} pointerEvents="none"><path d="M 0 0 Q -13 -17 -13 -26 A 13 13 0 1 1 13 -26 Q 13 -17 0 0 Z" fill="#ef4444" stroke="#ff9a9a" strokeWidth="2" /><circle cy="-26" r="5" fill="#fff" /></g>
        )}

        <Handle id="sun" x={sunP.x} y={sunP.y} r={30} onDrag={moveSun} onDrop={moveSun}>
          <g opacity={elev < 0 ? 0.55 : 1}>
            <circle cx="0" cy="0" r="40" fill="#fbbf24" fillOpacity="0.2" />
            <circle cx="0" cy="0" r="30" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" strokeDasharray={elev < 0 ? '6 5' : undefined} />
          </g>
        </Handle>
      </svg>
    </Panel>
  );
}
