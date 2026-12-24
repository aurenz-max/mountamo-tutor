function Display({ params, lumina }) {
  // One or two lanes. Each lane holds one thing (a toy car, a feather, a boat...) and a star at one end. The child
  // drags a mover from the tray (a magnet, a fan, a water squirter) to the left or right end of a lane. Nothing moves
  // unless params.test gives a Try it button: the placement is a prediction and Check judges it.
  // params.lanes: [{ obj, goal: 'left' | 'right', water: boolean }], 1-2. params.tray: mover keys. params.test: boolean.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );

  const THINGS = {
    car: { label: 'toy car', iron: true, light: false, floats: false },
    ball: { label: 'steel ball', iron: true, light: false, floats: false },
    key: { label: 'key', iron: true, light: false, floats: false },
    feather: { label: 'feather', iron: false, light: true, floats: true },
    leaf: { label: 'leaf', iron: false, light: true, floats: true },
    block: { label: 'wood block', iron: false, light: false, floats: true },
    boat: { label: 'plastic boat', iron: false, light: true, floats: true },
  };
  const MOVERS = {
    magnet: { label: 'Magnet' },
    fan: { label: 'Fan' },
    hose: { label: 'Water squirter' },
  };
  const lanes = (Array.isArray(params.lanes) && params.lanes.length ? params.lanes : [{ obj: 'car', goal: 'right', water: false }])
    .slice(0, 2)
    .map(l => ({ obj: THINGS[l && l.obj] ? l.obj : 'car', goal: l && l.goal === 'left' ? 'left' : 'right', water: !!(l && l.water) }));
  const tray = (Array.isArray(params.tray) ? params.tray : ['magnet', 'fan']).filter(k => MOVERS[k]).slice(0, 3);
  const canTest = !!params.test;

  // placed[k] = { lane, side } or undefined. One mover per lane: a new one pushes the old one back to the tray.
  const [placed, setPlaced] = useState({});
  const [ran, setRan] = useState(false);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  // The model. A magnet pulls iron and steel to itself. Moving air (the fan) pushes light things away from it.
  // Squirted water pushes a thing that floats on the water away from it. Anything else stays where it is.
  const moverIn = i => Object.keys(placed).find(k => placed[k] && placed[k].lane === i);
  const endOf = i => {
    const l = lanes[i];
    const t = THINGS[l.obj];
    const k = moverIn(i);
    if (!k) return 'middle';
    const side = placed[k].side;
    const away = side === 'left' ? 'right' : 'left';
    if (k === 'magnet') return t.iron ? side : 'middle';
    if (k === 'fan') return t.light ? away : 'middle';
    if (k === 'hose') return l.water && t.floats ? away : 'middle';
    return 'middle';
  };
  const goalMet = lanes.every((l, i) => endOf(i) === l.goal);

  const laneName = i => (lanes.length === 1 ? 'the lane' : ['top lane', 'bottom lane'][i]);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      lanes: lanes.map((l, i) => {
        const k = moverIn(i);
        return {
          lane: laneName(i),
          thing: THINGS[l.obj].label,
          on: l.water ? 'water' : 'a table',
          star: `${l.goal} end`,
          mover: k ? `${MOVERS[k].label} at the ${placed[k].side} end` : 'none',
          ...(ran ? { thingNow: endOf(i) === 'middle' ? 'did not move' : `moved to the ${endOf(i)} end` } : {}),
        };
      }),
      tray: tray.filter(k => !placed[k]).map(k => MOVERS[k].label),
      ...(canTest ? { tryIt: ran ? 'ran' : 'not yet' } : {}),
    });
  }, [goalMet, placed, ran]);

  // ---------- layout ----------
  const W = 680;
  const LANE_H = lanes.length === 1 ? 230 : 176;
  const TRAY_Y = lanes.length * LANE_H + 6;
  const TRAY_H = 120;
  const H = TRAY_Y + TRAY_H;
  const SLOT_X = { left: 62, right: W - 62 };
  const END_X = { left: 168, middle: W / 2, right: W - 168 };
  const groundY = i => i * LANE_H + LANE_H - 54;
  const slotAt = (i, side) => ({ x: SLOT_X[side], y: groundY(i) - 34 });
  const traySlot = j => ({ x: (W / (tray.length + 1)) * (j + 1), y: TRAY_Y + 46 });

  const onDown = (key, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ key });
  };
  const onMove = e => {
    if (!drag || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: pt.x, y: pt.y } : null));
  };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    let hit = null;
    lanes.forEach((_, i) => ['left', 'right'].forEach(side => {
      const s = slotAt(i, side);
      if (Math.abs(pt.x - s.x) <= 60 && Math.abs(pt.y - s.y) <= 60) hit = { lane: i, side };
    }));
    setPlaced(prev => {
      const next = { ...prev };
      delete next[drag.key];
      if (hit) {
        Object.keys(next).forEach(k => { if (next[k] && next[k].lane === hit.lane) delete next[k]; });
        next[drag.key] = hit;
      }
      return next;
    });
    setRan(false);
    setDrag(null);
  };

  // ---------- pictures ----------
  const thing = key => {
    if (key === 'car') return (
      <g>
        {paint('#76849c', <path d="M -36 -10 V -20 Q -36 -27 -28 -28 L -19 -30 L -12 -44 Q -10 -47 -6 -47 H 10 Q 14 -47 17 -44 L 25 -30 L 32 -28 Q 37 -26 37 -20 V -10 Z" />)}
        <path d="M -13 -30 L -8 -42 H 1 V -30 Z M 5 -30 V -42 H 11 L 19 -30 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M 3 -30 V -12 M 7 -24 H 12" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" /><circle cx="33" cy="-21" r="2.6" fill="#fff3b0" />
        {tyre(-20, -8, 9, 'a')}{tyre(21, -8, 9, 'b')}
      </g>
    );
    if (key === 'ball') return (
      <g>
        <circle cx="0" cy="-20" r="20" fill="url(#steelBall)" stroke="#f1f5f9" strokeWidth="1.8" />
        <ellipse cx="-7" cy="-28" rx="6" ry="4" fill="#fff" opacity="0.85" transform="rotate(-30 -7 -28)" />
      </g>
    );
    if (key === 'block') return (
      <g>
        <rect x="-26" y="-48" width="52" height="48" rx="3" fill="#8a4d1a" stroke="#f0b574" strokeWidth="2" /><rect x="-26" y="-48" width="52" height="48" rx="3" fill={Art.fill.shade} />
        <path d="M -20 -38 Q 0 -44 20 -37 M -20 -28 Q -2 -33 20 -26 M -20 -17 Q 4 -23 20 -15 M -20 -7 Q 0 -12 20 -6" stroke="#4e270b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
    );
    if (key === 'boat') return (
      <g>
        {paint('#e2e8f0', <path d="M -16 -22 V -32 Q -16 -36 -12 -36 H 10 L 16 -22 Z" />)}
        <circle cx="-6" cy="-29" r="3" fill="#17466b" stroke="#a5dcff" /><circle cx="4" cy="-29" r="3" fill="#17466b" stroke="#a5dcff" />
        {paint('#c2541a', <path d="M -40 -22 L 42 -22 Q 38 -4 28 2 L -28 2 Q -38 -6 -40 -22 Z" />)}
        <path d="M -37 -14 H 37" stroke="#ffe4d0" strokeWidth="3" />
      </g>
    );
    if (key === 'key') return (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[['#f1f5f9', 9], ['#64748b', 6], ['#cbd5e1', 2.4]].map(([c, w]) => <g key={w} stroke={c} strokeWidth={w}><circle cx="-20" cy="-14" r="12" /><path d="M -8 -14 H 30 M 22 -14 V -4 M 14 -14 V -6" /></g>)}
      </g>
    );
    if (key === 'leaf') return (
      <g>
        {paint('#2f8a3c', <path d="M -30 -10 Q -8 -42 30 -20 Q 6 8 -30 -10 Z" />)}
        <path d="M -38 -6 Q 0 -20 28 -20 M -12 -14 L -4 -27 M 0 -17 L 9 -28 M -10 -13 L 0 -5 M 4 -18 L 13 -10" stroke="#b9f2ae" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
    );
    return <Drawn x="0" y="-6" textAnchor="middle" fontSize="58" lift>🪶</Drawn>;
  };

  // A mover drawn facing +x (toward the lane's middle when it sits at the left end); flipped at the right end.
  const mover = key => {
    if (key === 'magnet') return (
      <g>
        {paint('#b81c2c', <path d="M 22 -26 H -8 A 26 26 0 0 0 -8 26 H 22 V 12 H -8 A 12 12 0 0 1 -8 -12 H 22 Z" />)}
        <path d="M 8 -22 H -8 A 22 22 0 0 0 -28 -8" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="10" y="-26" width="12" height="14" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
        <rect x="10" y="12" width="12" height="14" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
      </g>
    );
    if (key === 'fan') return (
      <g>
        <path d="M -12 20 H -4 V 28 H 6 Q 9 28 9 34 H -25 Q -25 28 -22 28 H -12 Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1.4" />
        <circle cx="-8" cy="-4" r="26" fill="#0f1b33" stroke="#cbd5e1" strokeWidth="2.6" />
        {[0, 120, 240].map(a => <path key={a} d="M -8 -4 C -20 -10 -18 -26 -6 -27 C 2 -26 0 -12 -8 -4 Z" fill="#2784b8" stroke="#a5e3ff" strokeWidth="1.2" transform={`rotate(${a} -8 -4)`} />)}
        {[9, 17].map(r => <circle key={r} cx="-8" cy="-4" r={r} fill="none" stroke="#e2e8f0" strokeOpacity="0.35" strokeWidth="1" />)}
        {[0, 45, 90, 135].map(a => <path key={a} d="M -34 -4 H 18" stroke="#e2e8f0" strokeOpacity="0.35" strokeWidth="1" transform={`rotate(${a} -8 -4)`} />)}
        <circle cx="-8" cy="-4" r="5" fill={Art.fill.metal} stroke="#f1f5f9" />
      </g>
    );
    return (
      <g>
        <path d="M -28 2 q -12 0 -12 18" stroke="#8ff0a8" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M -28 2 q -12 0 -12 18" stroke="#1d7a3c" strokeWidth="6" fill="none" strokeLinecap="round" />
        {paint('#1d7a3c', <rect x="-30" y="-8" width="34" height="18" rx="6" />)}
        {[-22, -15, -8].map(x => <path key={x} d={`M ${x} -5 V 7`} stroke="#0c3f1d" strokeWidth="2" strokeLinecap="round" />)}
        {paint('#c9940a', <path d="M 4 -6 L 26 -11 L 26 11 L 4 8 Z" />)}<path d="M 24 -10 V 10" stroke="#5b3706" strokeWidth="2.4" />
      </g>
    );
  };

  const star = (x, y) => (
    <path transform={`translate(${x}, ${y})`}
      d="M 0 -16 L 4.7 -5 L 16 -5 L 7 2 L 10 13 L 0 6.5 L -10 13 L -7 2 L -16 -5 L -4.7 -5 Z"
      fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
  );

  const lane = (l, i) => {
    const top = i * LANE_H;
    const gy = groundY(i);
    const at = ran ? endOf(i) : 'middle';
    const gx = END_X[l.goal];
    return (
      <g key={i}>
        <rect x="0" y={top} width={W} height={LANE_H - 8} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {l.water ? (
          <rect x="8" y={gy - 14} width={W - 16} height={top + LANE_H - 16 - (gy - 14)} rx="8" fill="#155a8a" opacity="0.8" />
        ) : (
          <g><rect x="8" y={gy} width={W - 16} height="16" rx="4" fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.4" /><path d={`M 20 ${gy + 5} H ${W * 0.4} M ${W * 0.3} ${gy + 11} H ${W * 0.75} M ${W * 0.62} ${gy + 5} H ${W - 20}`} stroke="#4e270b" strokeWidth="1.6" /></g>
        )}
        {/* the star the thing should reach */}
        <rect x={gx - 46} y={gy - 70} width="92" height="70" rx="10" fill="rgba(251,191,36,0.06)" stroke="#fbbf24"
          strokeWidth="2" strokeDasharray="6 5" />
        {star(gx, top + 26)}
        {/* the two ends where a mover can go */}
        {['left', 'right'].map(side => {
          const s = slotAt(i, side);
          return (
            <rect key={side} id={`end-${i + 1}-${side}`} x={s.x - 44} y={s.y - 44} width="88" height="88" rx="12"
              fill="rgba(148,163,184,0.06)" stroke="#475569" strokeWidth="2" strokeDasharray="5 5" />
          );
        })}
        <g style={{ transform: `translate(${END_X[at]}px, ${gy}px)`, transition: 'transform 1.2s ease-in-out' }}>
          {thing(l.obj)}
        </g>
      </g>
    );
  };

  const moverItem = key => {
    const dragging = drag && drag.key === key && drag.x !== undefined;
    const p = placed[key];
    let at, flip = false;
    if (dragging) at = { x: drag.x, y: drag.y };
    else if (p) { at = slotAt(p.lane, p.side); flip = p.side === 'right'; }
    else at = traySlot(tray.indexOf(key));
    return (
      <g key={key} id={`mover-${key}`} transform={`translate(${at.x}, ${at.y}) scale(${flip ? -1 : 1}, 1)`}
        style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        <rect x="-44" y="-40" width="88" height="80" fill="transparent" />
        {mover(key)}
      </g>
    );
  };

  const anyPlaced = Object.keys(placed).length > 0;
  return (
    <Panel title="Move It Without Touching" caption="Drag a magnet, fan or squirter from the tray to one end of a lane.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <defs>
          <radialGradient id="steelBall" cx="0.35" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#f1f5f9" />
            <stop offset="0.6" stopColor="#94a3b8" />
            <stop offset="1" stopColor="#475569" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0b1224" />
        {lanes.map(lane)}
        <rect x="0" y={TRAY_Y} width={W} height={TRAY_H - 6} rx="12" fill="rgba(30,41,59,0.6)" stroke="#334155" strokeDasharray="5 5" />
        {tray.map((k, j) => !placed[k] && (
          <text key={`label-${k}`} x={traySlot(j).x} y={TRAY_Y + 102} textAnchor="middle" fill="#e2e8f0" fontSize="15" fontWeight="600">
            {MOVERS[k].label}
          </text>
        ))}
        {tray.map(moverItem)}
      </svg>
      {canTest && anyPlaced && (
        <Row>
          <Button label={ran ? 'Try it again' : 'Try it'} onClick={() => { setRan(false); setTimeout(() => setRan(true), 30); }} />
        </Row>
      )}
    </Panel>
  );
}
