function Display({ params, lumina }) {
  // A flash photo: a camera flashed at equal times and caught a moving thing at each flash, so the picture shows
  // where it was at flash 1, 2, 3 and on. The child drags the see-through copy to where the thing will be at the
  // asked flash. Positions are whole marks on a ruler (0-20). In 'swing' mode the thing is a pendulum bob and the
  // marks run along its arc.
  // params.mode: 'track' | 'swing'; params.thing: emoji; params.seen: positions at flashes 1..n;
  // params.at: the flash number asked for; params.showNumbers: number the ruler marks.
  const mode = params?.mode === 'swing' ? 'swing' : 'track';
  const thing = typeof params?.thing === 'string' ? params.thing : '⚽';
  const seen = Array.isArray(params?.seen) && params.seen.length ? params.seen : [0, 3, 6, 9];
  const at = Number.isInteger(params?.at) ? params.at : seen.length + 1;
  // Where the thing will be at the asked flash, worked out from the pattern in the photo. Track: the gap between
  // flashes changes by the same amount each time (0 for steady speed). Swing: the positions repeat; find the
  // shortest repeat and read the asked flash from it.
  const extend = () => {
    if (mode === 'swing') {
      let period = seen.length;
      for (let q = 1; q < seen.length; q++) if (seen.every((u, i) => i < q || u === seen[i - q])) { period = q; break; }
      return seen[(at - 1) % period];
    }
    const xs = seen.slice();
    while (xs.length < at) {
      const n = xs.length, d1 = xs[n - 1] - xs[n - 2], d0 = n > 2 ? xs[n - 2] - xs[n - 3] : d1;
      xs.push(xs[n - 1] + d1 + (d1 - d0));
    }
    return xs[at - 1];
  };
  const want = extend();
  const showNumbers = params?.showNumbers !== false;

  const W = 680, H = mode === 'swing' ? 460 : showNumbers ? 292 : 262;
  const X0 = 40, PER = 30, TRACK_Y = 190;
  const PIV = { x: 340, y: 40 }, LEN = 300, SWING = 52;
  const place = (u) => {
    if (mode === 'track') return { x: X0 + u * PER, y: TRACK_Y };
    const a = ((u - 10) / 10) * SWING * (Math.PI / 180);
    return { x: PIV.x + LEN * Math.sin(a), y: PIV.y + LEN * Math.cos(a) };
  };
  const toMark = (p) => {
    if (mode === 'track') return Math.max(0, Math.min(20, Math.round((p.x - X0) / PER)));
    const a = Math.atan2(p.x - PIV.x, p.y - PIV.y) * (180 / Math.PI);
    return Math.max(0, Math.min(20, Math.round((a / SWING) * 10 + 10)));
  };

  const T = mode === 'swing' ? 50 : 42; // how big the moving thing is drawn
  const TRAY = { x: 622, y: 68 };
  const [ghost, setGhost] = useState(null); // a mark, or null while it sits in the tray
  const [drag, setDrag] = useState(null);

  useEffect(() => {
    // On the swing a bob's place along the arc is hard to set to one exact mark, and the idea is which end (or the
    // bottom) it swings to, so one mark either side counts. On the track the misses are one mark off (the last gap
    // repeated), so the mark must be exact.
    lumina.goal(ghost !== null && (mode === 'swing' ? Math.abs(ghost - want) <= 1 : ghost === want));
    const s = {
      view: 'a flash photo: the camera flashed at equal times and caught the ' + (mode === 'swing' ? 'swinging bob' : 'moving ' + thing) + ' at each flash, on a ruler of marks 0 to 20' + (mode === 'swing' ? ' that runs along the swing' : ''),
      flashes: seen.map((u, i) => ({ flash: i + 1, atMark: u })),
      askedFlash: at,
      seeThroughCopy: ghost === null ? 'in its tray, not placed' : 'at mark ' + ghost,
    };
    if (!showNumbers) s.ruler = 'marks are not numbered';
    lumina.scene(s);
  }, [ghost]);

  useEffect(() => {
    if (!showNumbers) return;
    // The two wrong rules a child brings to a flash photo: the last gap repeats (no change in speed), and the
    // next flash is the one asked for (counting one step when the ask is further on).
    const mis = [];
    const n = seen.length, last = seen[n - 1], gap = last - seen[n - 2];
    if (mode === 'track' && at === n + 1 && last + gap !== want && last + gap >= 0 && last + gap <= 20) mis.push({ says: last + gap, because: 'repeats the last gap, as if the speed never changes' });
    lumina.answer(want, mis);
  }, []);

  const ghostAt = drag ? drag : ghost === null ? TRAY : place(ghost);

  // Group flashes that landed on the same mark so their numbers share one label.
  const byMark = {};
  seen.forEach((u, i) => { (byMark[u] = byMark[u] || []).push(i + 1); });

  const ticks = Array.from({ length: 21 }, (_, u) => u);
  const tickEnd = (u, k) => {
    const p = place(u);
    if (mode === 'track') return { x1: p.x, y1: TRACK_Y + 34, x2: p.x, y2: TRACK_Y + 34 + k };
    const q = { x: PIV.x + (LEN + 36) * Math.sin(((u - 10) / 10) * SWING * Math.PI / 180), y: PIV.y + (LEN + 36) * Math.cos(((u - 10) / 10) * SWING * Math.PI / 180) };
    const r = { x: PIV.x + (LEN + 36 + k) * Math.sin(((u - 10) / 10) * SWING * Math.PI / 180), y: PIV.y + (LEN + 36 + k) * Math.cos(((u - 10) / 10) * SWING * Math.PI / 180) };
    return { x1: q.x, y1: q.y, x2: r.x, y2: r.y };
  };

  return (
    <Panel title="Flash Photo" caption="Drag the see-through copy onto the ruler.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}
        onPointerMove={(e) => { if (drag) { const p = svgPoint(e.currentTarget, e); setDrag(p); } }}
        onPointerUp={(e) => { if (!drag) return; const p = svgPoint(e.currentTarget, e); setDrag(null); setGhost(Math.hypot(p.x - TRAY.x, p.y - TRAY.y) < 52 ? null : toMark(p)); }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        <Drawn x="14" y="68" fontSize="60">📷</Drawn>

        {mode === 'track' && <rect x={X0 - 20} y={TRACK_Y + 25} width={20 * PER + 40} height="8" rx="4" fill={Art.fill.metal} stroke="#8ea3c7" strokeWidth="1" />}
        {mode === 'swing' && (
          <g>
            <rect x={PIV.x - 70} y={PIV.y - 14} width="140" height="12" rx="4" fill={Art.fill.metal} stroke="#dbe5f5" strokeWidth="1.2" />
            <path d={(() => { const a = place(0), b = place(20); return 'M ' + a.x + ' ' + a.y + ' A ' + LEN + ' ' + LEN + ' 0 0 0 ' + b.x + ' ' + b.y; })()} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 8" />
          </g>
        )}
        {ticks.map((u) => {
          const t = tickEnd(u, u % 5 === 0 ? 16 : 10);
          const lab = mode === 'track' ? { x: t.x2, y: t.y2 + 19 } : { x: t.x2 + (t.x2 - PIV.x) * 0.06, y: t.y2 + 16 };
          return (
            <g key={u}>
              <line {...t} stroke="#94a3b8" strokeWidth={u % 5 === 0 ? 2.5 : 1.5} />
              {showNumbers && <text x={lab.x} y={lab.y} fill="#94a3b8" fontSize="16" textAnchor="middle">{u}</text>}
            </g>
          );
        })}

        {Object.keys(byMark).map((k) => {
          const u = Number(k), p = place(u);
          return (
            <g key={'f' + k}>
              {mode === 'swing' && <line x1={PIV.x} y1={PIV.y} x2={p.x} y2={p.y} stroke="#64748b" strokeWidth="1.5" strokeOpacity="0.6" />}
              <Drawn x={p.x} y={p.y} fontSize={T} textAnchor="middle" dominantBaseline="middle">{thing}</Drawn>
              <text x={p.x} y={p.y - 33} fill="#e2e8f0" fontSize="20" fontWeight="700" textAnchor="middle">{byMark[k].join(', ')}</text>
            </g>
          );
        })}

        <rect x={TRAY.x - 48} y={TRAY.y - 60} width="96" height="108" rx="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
        {mode === 'swing' && ghost !== null && !drag && <line x1={PIV.x} y1={PIV.y} x2={ghostAt.x} y2={ghostAt.y} stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.6" />}
        <g id="copy" style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={(e) => { e.preventDefault(); const p = svgPoint(e.currentTarget.ownerSVGElement, e); setDrag(p); }}>
          <circle cx={ghostAt.x} cy={ghostAt.y} r="32" fill="#1e293b" fillOpacity="0.4" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 4" />
          <g opacity="0.5"><Drawn x={ghostAt.x} y={ghostAt.y} fontSize={T} textAnchor="middle" dominantBaseline="middle">{thing}</Drawn></g>
          <text x={ghostAt.x} y={ghostAt.y - (ghost !== null && !drag && byMark[ghost] ? 58 : 36)} fill="#22d3ee" fontSize="20" fontWeight="700" textAnchor="middle">{at}</text>
        </g>
        {Array.from({ length: 21 }, (_, u) => { const p = place(u); return <circle key={'m' + u} id={'mark-' + u} cx={p.x} cy={p.y} r="1" fill="transparent" pointerEvents="none" />; })}
      </svg>
    </Panel>
  );
}
