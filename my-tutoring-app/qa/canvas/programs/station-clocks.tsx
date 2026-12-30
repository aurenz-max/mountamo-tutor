function Display({ params, lumina }) {
  // 'set': the board shows the time; set the wall clock's hands. 'type': the wall clock shows the time; type it on the board.
  const mode = params?.mode ?? 'set';
  const h = params?.hour ?? 3;
  const m = params?.minute ?? 0;
  const start = params?.start ?? { hour: 10, minute: 10 };

  const C = { x: 478, y: 214 }, R = 160;
  const wantHourIdx = (h % 12) * 2 + (m >= 30 ? 1 : 0);
  const [minIdx, setMinIdx] = useState(Math.round(start.minute / 5) % 12);
  const [hourIdx, setHourIdx] = useState(((start.hour % 12) * 2) % 24);
  const [typed, setTyped] = useState('');
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const word = (n) => (n === 0 ? 12 : n);
  const shown = (s) => (s.length >= 3 ? s.slice(0, -2) + ':' + s.slice(-2) : s);

  useEffect(() => {
    const hourWords = (idx) => (idx % 2 === 0 ? 'on ' + word(idx / 2) : 'between ' + word((idx - 1) / 2) + ' and ' + word(((idx + 1) / 2) % 12));
    if (mode === 'set') {
      lumina.goal(minIdx === m / 5 && hourIdx === wantHourIdx);
      lumina.scene({ departuresBoardShows: h + ':' + String(m).padStart(2, '0'), wallClockLongHandPointsAt: word(minIdx), wallClockShortHandIs: hourWords(hourIdx) });
    } else {
      lumina.goal(typed === String(h) + String(m).padStart(2, '0'));
      lumina.scene({ wallClockLongHandPointsAt: word(m / 5), wallClockShortHandIs: hourWords(wantHourIdx), departuresBoardTyped: shown(typed) || 'blank' });
    }
  }, [minIdx, hourIdx, typed]);

  useEffect(() => {
    if (mode === 'type') {
      const said = m === 0 ? h + " o'clock" : 'half past ' + h;
      const longAsHour = m === 0 ? "12 o'clock" : "6 o'clock";
      lumina.answer(said, [{ says: longAsHour, because: 'read the long hand as the hour' }]);
    }
  }, []);

  const angleOf = (p) => { let a = Math.atan2(p.x - C.x, -(p.y - C.y)); if (a < 0) a += 2 * Math.PI; return a; };
  const grab = (which, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ which, a: angleOf(svgPoint(svgRef.current, e)) });
  };
  const move = (e) => { if (drag) setDrag({ ...drag, a: angleOf(svgPoint(svgRef.current, e)) }); };
  const drop = (e) => {
    if (!drag) return;
    const a = angleOf(svgPoint(svgRef.current, e));
    if (drag.which === 'min') setMinIdx(Math.round(a / (Math.PI / 6)) % 12);
    else setHourIdx(Math.round(a / (Math.PI / 12)) % 24);
    setDrag(null);
  };

  const minA = mode === 'set' ? (drag && drag.which === 'min' ? drag.a : (minIdx * Math.PI) / 6) : ((m / 5) * Math.PI) / 6;
  const hourA = mode === 'set' ? (drag && drag.which === 'hour' ? drag.a : (hourIdx * Math.PI) / 12) : (wantHourIdx * Math.PI) / 12;
  const tip = (a, r) => ({ x: C.x + r * Math.sin(a), y: C.y - r * Math.cos(a) });

  const hand = (which, a, len, width, color) => {
    const t = tip(a, len);
    const can = mode === 'set';
    return (
      <g id={'hand-' + which} onPointerDown={can ? (e) => grab(which, e) : undefined} onPointerUp={can ? (e) => { e.stopPropagation(); drop(e); } : undefined} style={{ cursor: can ? 'grab' : 'default', touchAction: 'none' }}>
        <line x1={C.x} y1={C.y} x2={t.x} y2={t.y} stroke="transparent" strokeWidth="30" strokeLinecap="round" />
        <line x1={C.x} y1={C.y} x2={t.x} y2={t.y} stroke={color} strokeWidth={width} strokeLinecap="round" />
        {can ? <circle cx={t.x} cy={t.y} r="22" fill="transparent" /> : null}
      </g>
    );
  };

  const keyStyle = { fill: '#1e293b', stroke: '#475569' };
  const press = (d) => setTyped((s) => (s.length < 4 ? s + d : s));

  const boardText = mode === 'set' ? h + ':' + String(m).padStart(2, '0') : shown(typed);

  return (
    <Panel title="Station Clocks" caption={mode === 'set' ? 'Drag the tip of a hand to turn it.' : 'Tap the keys to put the time on the board. Erase takes back a digit.'}>
      <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="400" fill="#0f172a" /><Art.Defs />

        <g id="board">
          <rect x="24" y="24" width="240" height="132" rx="12" fill="#111827" stroke="#475569" strokeWidth="2" />
          <text x="44" y="52" fontSize="15" fill="#cbd5e1">next train</text>
          <rect x="44" y="64" width="200" height="76" rx="8" fill={mode === 'type' ? 'none' : '#000'} stroke={mode === 'type' ? '#64748b' : '#fbbf24'} strokeOpacity={mode === 'type' ? 1 : 0.5} strokeWidth="2" strokeDasharray={mode === 'type' ? '6 5' : undefined} />
          <text x="144" y="104" textAnchor="middle" dominantBaseline="middle" fontSize="50" fontWeight="800" fill="#fbbf24" fontFamily="monospace">{boardText}</text>
        </g>

        {mode === 'type' ? (
          <g>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
              <g key={d} id={'key-' + d} onClick={() => press(String(d))} style={{ cursor: 'pointer' }}>
                <rect x={24 + (i % 4) * 61} y={180 + Math.floor(i / 4) * 62} width="54" height="54" rx="10" {...keyStyle} strokeWidth="1.5" />
                <text x={51 + (i % 4) * 61} y={208 + Math.floor(i / 4) * 62} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#e2e8f0">{d}</text>
              </g>
            ))}
            <g id="key-erase" onClick={() => setTyped((s) => s.slice(0, -1))} style={{ cursor: 'pointer' }}>
              <rect x="146" y="304" width="115" height="54" rx="10" {...keyStyle} strokeWidth="1.5" />
              <text x="203" y="332" textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#e2e8f0">Erase</text>
            </g>
          </g>
        ) : null}

        <g id="wall-clock">
          <circle cx={C.x} cy={C.y + 6} r={R + 8} fill="#020617" opacity="0.6" />
          <circle cx={C.x} cy={C.y} r={R + 8} fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1.5" />
          <circle cx={C.x} cy={C.y} r={R} fill="#f8fafc" stroke="#d6d3d1" strokeWidth="2" />
          {Array.from({ length: 60 }, (_, k) => {
            const a = (k * Math.PI) / 30, big = k % 5 === 0;
            const p1 = tip(a, R - 4), p2 = tip(a, R - (big ? 18 : 9));
            return <line key={k} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#334155" strokeWidth={big ? 3 : 1.2} />;
          })}
          {Array.from({ length: 12 }, (_, k) => { const p = tip(((k + 1) * Math.PI) / 6, R - 38); return <text key={k} x={p.x} y={p.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#0f172a">{k + 1}</text>; })}
        </g>
        {Array.from({ length: 12 }, (_, k) => { const p = tip((k * Math.PI) / 6, R * 0.68); return <circle key={'m' + k} id={'min-spot-' + k} cx={p.x} cy={p.y} r="2" fill="transparent" pointerEvents="none" />; })}
        {Array.from({ length: 24 }, (_, k) => { const p = tip((k * Math.PI) / 12, R * 0.5); return <circle key={'h' + k} id={'hour-spot-' + k} cx={p.x} cy={p.y} r="2" fill="transparent" pointerEvents="none" />; })}
        {hand('hour', hourA, R * 0.5, 10, '#1e293b')}
        {hand('min', minA, R * 0.68, 5, '#0891b2')}
        <circle cx={C.x} cy={C.y} r="9" fill="#1e293b" />
      </svg>
    </Panel>
  );
}
