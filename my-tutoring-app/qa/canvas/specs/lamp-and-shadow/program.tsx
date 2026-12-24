function Display({ params, lumina }) {
  // A tabletop seen from above. Toys stand on it; dashed patches are marked on the table. The child drags a lamp from
  // the shelf onto the table; each toy throws a shadow on the side away from the lamp. The goal: every patch lies in a
  // shadow. params.toys: [{ x, y, emoji }], params.marks: [{ x, y }], params.lamps: how many lamps on the shelf,
  // params.rays: faint light lines from the lamp past each toy, params.dark: shadows are not drawn (predict only),
  // params.say: the ask has the child say which side of the toy the lamp goes.
  const toys = Array.isArray(params?.toys) && params.toys.length ? params.toys : [{ x: 300, y: 170, emoji: '🧸' }];
  const marks = Array.isArray(params?.marks) && params.marks.length ? params.marks : [{ x: 400, y: 170 }];
  const nLamps = Math.max(1, Math.min(2, Number(params?.lamps) || 1));
  const rays = params?.rays === true;
  const dark = params?.dark === true;
  const say = params?.say ?? null; // e.g. { answer: 'below', options: [...], mis: [...] }

  const TABLE = { x: 20, y: 16, w: 640, h: 300 };
  const SHELF_Y = 360;
  const R = 20, LEN = 130, MARK_R = 22;
  const dock = (i) => ({ x: 70 + i * 90, y: SHELF_Y });

  const [lamps, setLamps] = useState(() => Array.from({ length: nLamps }, (_, i) => dock(i)));
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const onTable = (p) => p.x > TABLE.x + 8 && p.x < TABLE.x + TABLE.w - 8 && p.y > TABLE.y + 8 && p.y < TABLE.y + TABLE.h - 8;
  const lit = lamps.filter(onTable);

  // A shadow: from the toy, away from the lamp, widening a little.
  const shadowOf = (t, L) => {
    const dx = t.x - L.x, dy = t.y - L.y, d = Math.hypot(dx, dy) || 1;
    const u = { x: dx / d, y: dy / d }, n = { x: -u.y, y: u.x };
    return { t, u, n };
  };
  const covers = (s, m) => {
    const ax = m.x - s.t.x, ay = m.y - s.t.y;
    const a = ax * s.u.x + ay * s.u.y, b = ax * s.n.x + ay * s.n.y;
    return a > R * 0.5 && a < LEN && Math.abs(b) < R * (1 + 0.5 * (a / LEN));
  };
  const shadows = [];
  lit.forEach((L) => toys.forEach((t) => shadows.push(shadowOf(t, L))));
  const covered = marks.map((m) => shadows.some((s) => covers(s, m)));
  const met = covered.every(Boolean);

  const side = (L, t) => {
    const dx = L.x - t.x, dy = L.y - t.y;
    const h = Math.abs(dx) < 25 ? '' : dx > 0 ? 'right' : 'left';
    const v = Math.abs(dy) < 25 ? '' : dy > 0 ? 'below' : 'above';
    return [v, h].filter(Boolean).join(' and ') || 'on top';
  };

  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      toys: toys.map((t) => t.emoji),
      markedPatches: marks.length,
      lampsOnTable: lit.map((L) => 'lamp ' + side(L, toys[Math.floor(toys.length / 2)]) + ' of the middle toy'),
      lampsOnShelf: lamps.length - lit.length,
      shadowsDrawn: dark ? 'no, the shadows are not shown' : 'yes',
      lightLinesDrawn: rays,
    });
  }, [lamps]);

  useEffect(() => {
    if (!say) return;
    lumina.answer(say.answer, say.mis || [], say.options);
  }, []);

  const down = (i, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = i;
  };
  const move = (e) => {
    const i = dragRef.current;
    if (i === null || i === undefined || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    setLamps((ls) => ls.map((L, k) => (k === i ? { x: Math.max(30, Math.min(650, p.x)), y: Math.max(30, Math.min(385, p.y)) } : L)));
  };
  const up = () => {
    const i = dragRef.current;
    dragRef.current = null;
    if (i === null || i === undefined) return;
    setLamps((ls) => ls.map((L, k) => {
      if (k !== i) return L;
      if (!onTable(L)) return dock(k);
      // A lamp cannot stand on a toy: nudge it off.
      let p = { ...L };
      toys.forEach((t) => {
        const dx = p.x - t.x, dy = p.y - t.y, d = Math.hypot(dx, dy);
        if (d < 52) { const s = 52 / (d || 1); p = { x: t.x + (d ? dx * s : 52), y: t.y + (d ? dy * s : 0) }; }
      });
      return p;
    }));
  };

  const poly = (s) => {
    const { t, u, n } = s, w0 = R, w1 = R * 1.5;
    const pts = [
      [t.x + n.x * w0, t.y + n.y * w0],
      [t.x + u.x * LEN + n.x * w1, t.y + u.y * LEN + n.y * w1],
      [t.x + u.x * LEN - n.x * w1, t.y + u.y * LEN - n.y * w1],
      [t.x - n.x * w0, t.y - n.y * w0],
    ];
    return pts.map((p) => p.join(',')).join(' ');
  };

  return (
    <Panel title="Shadow on the Mark" caption={(nLamps > 1 ? 'Drag the lamps from the shelf onto the table. Drag a lamp back to the shelf to take it off.' : 'Drag the lamp from the shelf onto the table. Drag it back to the shelf to take it off.') + (dark ? ' Shadows are hidden.' : '')}>
      <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={up}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="glow">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <clipPath id="tableClip"><rect x={TABLE.x} y={TABLE.y} width={TABLE.w} height={TABLE.h} rx="14" /></clipPath>
        </defs>
        <Art.Defs />
        <rect width="680" height="400" fill="#0f1a33" />
        <rect x={TABLE.x} y={TABLE.y} width={TABLE.w} height={TABLE.h} rx="14" fill="#6b4024" stroke="#e0a26a" strokeWidth="2.5" />
        <g clipPath="url(#tableClip)" style={{ pointerEvents: 'none' }}>
          {[1, 2, 3, 4].map(k => <line key={k} x1={TABLE.x} x2={TABLE.x + TABLE.w} y1={TABLE.y + k * 60} y2={TABLE.y + k * 60} stroke="#3b2110" strokeWidth="2.5" />)}
          <path d="M 60 44 q 60 8 130 0 M 300 50 q 80 -8 170 2 M 90 106 q 90 -8 190 2 M 420 112 q 70 8 160 -2 M 50 168 q 70 8 150 0 M 360 164 q 90 -8 200 4 M 120 226 q 80 -8 170 2 M 430 230 q 70 8 170 -2 M 70 290 q 80 8 180 0 M 380 288 q 80 -8 190 2" stroke="#8f5a33" strokeWidth="2" fill="none" />
        </g>
        {lit.map((L, k) => <circle key={'g' + k} cx={L.x} cy={L.y} r="260" fill="url(#glow)" clipPath="url(#tableClip)" style={{ pointerEvents: 'none' }} />)}
        {!dark && shadows.map((s, k) => <polygon key={'s' + k} points={poly(s)} clipPath="url(#tableClip)" fill="#020617" opacity="0.72" style={{ pointerEvents: 'none' }} />)}
        {marks.map((m, k) => (
          <circle key={'m' + k} id={'mark-' + k} cx={m.x} cy={m.y} r={MARK_R} fill="none" stroke="#f8fafc" strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        {rays && lit.map((L, k) => toys.map((t, j) => {
          const s = shadowOf(t, L);
          return [1, -1].map((sg) => (
            <line key={'r' + k + j + sg} x1={L.x} y1={L.y} x2={t.x + s.n.x * R * sg + s.u.x * LEN} y2={t.y + s.n.y * R * sg + s.u.y * LEN}
              stroke="#fde68a" strokeWidth="1.5" strokeDasharray="3 5" opacity="0.7" style={{ pointerEvents: 'none' }} />
          ));
        }))}
        {toys.map((t, k) => (
          <g key={'t' + k} id={'toy-' + k}>
            <ellipse cx={t.x} cy={t.y + 4} rx={R} ry={R * 0.8} fill="#1e293b" opacity="0.5" />
            <Drawn x={t.x} y={t.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="50" style={{ pointerEvents: 'none' }}>{t.emoji || '🧸'}</Drawn>
          </g>
        ))}
        <rect x="20" y="328" width="640" height="64" rx="12" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="2" />
        <text x="640" y="366" textAnchor="end" fontSize="15" fill="#fbe3c8">shelf</text>
        {lamps.map((L, k) => (
          <g key={'l' + k} id={'lamp-' + k} onPointerDown={(e) => down(k, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
            <circle cx={L.x} cy={L.y} r="26" fill="transparent" />
            <circle cx={L.x} cy={L.y} r="22" fill={onTable(L) ? '#7a5210' : '#22365e'} stroke={onTable(L) ? '#fef08a' : '#8fb4e8'} strokeWidth="2" />{onTable(L) && <circle cx={L.x} cy={L.y} r="40" fill={Art.fill.glow} style={{ pointerEvents: 'none' }} />}
            <Drawn x={L.x} y={L.y} textAnchor="middle" dominantBaseline="middle" fontSize="34" opacity={onTable(L) ? 1 : 0.75} style={{ pointerEvents: 'none' }}>💡</Drawn>
          </g>
        ))}
      </svg>
    </Panel>
  );
}
