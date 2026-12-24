function Display({ params, lumina }) {
  // Number as length. A whole rod lies on top; the child drags rods from the box into tracks to make trains as long
  // as the whole. Drag a rod off a track to take it away.
  const whole = params?.whole ?? 10;
  const tracks = params?.tracks ?? 1;
  const parts = params?.parts ?? 2;
  const labels = params?.labels ?? true;
  const distinct = params?.distinct ?? false;
  const given = params?.given ?? [];
  const say = params?.say ?? false;

  const U = 28, X0 = 30, ROD_H = 30;
  const COLORS = { 1: '#f8fafc', 2: '#ef4444', 3: '#86efac', 4: '#a855f7', 5: '#fde047', 6: '#15803d', 7: '#64748b', 8: '#92400e', 9: '#3b82f6', 10: '#f97316' };
  const NAMES = { 1: 'white', 2: 'red', 3: 'light green', 4: 'purple', 5: 'yellow', 6: 'dark green', 7: 'grey', 8: 'brown', 9: 'blue', 10: 'orange' };
  const ink = (n) => (n === 1 || n === 3 || n === 5 || n === 10 ? '#0f172a' : '#f8fafc');

  const [trains, setTrains] = useState(() => Array.from({ length: tracks }, (_, k) => (k === 0 ? given.slice() : [])));
  const [held, setHeld] = useState(null);
  const svgRef = useRef(null);

  const nameOf = (n) => (labels ? String(n) : NAMES[n]);

  useEffect(() => {
    const sums = trains.map((t) => t.reduce((a, b) => a + b, 0));
    const right = trains.every((t, k) => t.length === parts && sums[k] === whole);
    const keys = trains.map((t) => t.join('+'));
    const differ = !distinct || new Set(keys).size === keys.length;
    lumina.goal(right && differ);
    lumina.scene({
      wholeRod: labels ? 'a ' + whole + ' rod' : 'the ' + NAMES[whole] + ' rod',
      rodsAreNumbered: labels,
      tracks: trains.map((t, k) => ({ track: k + 1, rodsLeftToRight: t.map(nameOf) })),
      ...(given.length ? { alreadyOnTrack1: given.map(nameOf) } : {}),
    });
  }, [trains]);

  useEffect(() => {
    if (say && given.length) {
      const g = given.reduce((a, b) => a + b, 0);
      lumina.answer(whole - g, [
        { says: whole + g, because: 'added the two numbers it was shown' },
        { says: g, because: 'used the same rod again' },
      ]);
    }
  }, []);

  const TRACK_Y = (k) => 120 + k * 62;
  const TRAY = { x: 396, y: 44 };
  const trayY = (n) => TRAY.y + 14 + (n - 1) * 36;
  const trayRods = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => n < whole);

  const rod = (n, x, y, h, key, extra) => (
    <g key={key} {...(extra || {})}>
      <rect x={x - Math.max(0, 44 - n * U) / 2} y={y - 6} width={Math.max(44, n * U)} height={h + 12} fill="transparent" />
      <rect x={x} y={y} width={n * U} height={h} rx="3" fill={COLORS[n]} stroke="#e2e8f0" strokeOpacity="0.7" strokeWidth="1.2" />
      <rect x={x} y={y} width={n * U} height={h} rx="3" fill={Art.fill.shade} opacity="0.7" pointerEvents="none" />
      {labels && Array.from({ length: n - 1 }, (_, k) => <line key={k} x1={x + (k + 1) * U} y1={y + 3} x2={x + (k + 1) * U} y2={y + h - 3} stroke="#0f172a" strokeOpacity="0.15" />)}
      {labels ? <text x={x + (n * U) / 2} y={y + h / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize="16" fontWeight="700" fill={ink(n)}>{n}</text> : null}
    </g>
  );

  const grabTray = (n, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHeld({ n, from: null, x: p.x, y: p.y });
  };
  const grabTrack = (k, i, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHeld({ n: trains[k][i], from: { k, i }, x: p.x, y: p.y });
  };
  const move = (e) => { if (held) { const p = svgPoint(svgRef.current, e); setHeld({ ...held, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!held) return;
    const p = svgPoint(svgRef.current, e);
    const to = Array.from({ length: tracks }, (_, k) => k).find((k) => p.x > X0 - 20 && p.x < X0 + 12 * U && Math.abs(p.y - (TRACK_Y(k) + ROD_H / 2)) < 30);
    setTrains((ts) => {
      const next = ts.map((t) => t.slice());
      if (held.from) next[held.from.k].splice(held.from.i, 1);
      if (to !== undefined) next[to].push(held.n);
      return next;
    });
    setHeld(null);
  };

  return (
    <Panel title="Rod Trains" caption="Drag rods from the box onto a track. Drag a rod off a track to take it back.">
      <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="400" fill="#0f172a" /><Art.Defs />
        <text x={X0} y="44" fontSize="15" fill="#cbd5e1">{labels ? 'the long rod' : 'the ' + NAMES[whole] + ' rod'}</text>
        {rod(whole, X0, 56, ROD_H, 'whole')}
        {Array.from({ length: tracks }, (_, k) => {
          const y = TRACK_Y(k);
          let x = X0;
          return (
            <g key={'t' + k}>
              <rect id={'track-' + k} x={X0 - 4} y={y - 6} width={12 * U} height={ROD_H + 12} rx="6" fill="#111827" stroke="#64748b" strokeDasharray="6 5" />
              <line x1={X0 - 4} y1={y + ROD_H + 10} x2={X0 - 4 + 12 * U} y2={y + ROD_H + 10} stroke="#94a3b8" strokeWidth="3" />
              {trains[k].map((n, i) => {
                const fixed = k === 0 && i < given.length;
                const skip = held && held.from && held.from.k === k && held.from.i === i;
                const at = x;
                x += n * U;
                if (skip) return null;
                return rod(n, at, y, ROD_H, 'r' + i, fixed ? {} : { id: 'on-' + k + '-' + i, onPointerDown: (e) => grabTrack(k, i, e), style: { cursor: 'grab', touchAction: 'none' } });
              })}
            </g>
          );
        })}
        <rect x={TRAY.x - 12} y={TRAY.y - 12} width={290} height={Math.max(...trayRods.map(trayY)) - TRAY.y + 52} rx="10" fill="#1e293b" stroke="#334155" />
        {trayRods.map((n) => rod(n, TRAY.x, trayY(n), 24, 'tray' + n, { id: 'tray-' + n, onPointerDown: (e) => grabTray(n, e), style: { cursor: 'grab', touchAction: 'none' } }))}
        {held ? <g pointerEvents="none" opacity="0.9">{rod(held.n, held.x - (held.n * U) / 2, held.y - ROD_H / 2, ROD_H, 'held')}</g> : null}
      </svg>
    </Panel>
  );
}
