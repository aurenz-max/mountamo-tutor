function Display({ params, lumina }) {
  // One or two lanes. Each lane: a squirrel taps softly on a post, a listener is at a second post, and there is a gap
  // between the posts. The child drags a bridge from the tray into the gap. Nothing shows whether the taps arrive:
  // the choice is a prediction.
  // params.lanes: [{ want: 'hear' | 'quiet', far: boolean }], 1-2 of them. params.tray: material keys, 2-4 of them.
  const lanes = (Array.isArray(params.lanes) && params.lanes.length ? params.lanes : [{ want: 'hear', far: false }])
    .slice(0, 2)
    .map(l => ({ want: l && l.want === 'quiet' ? 'quiet' : 'hear', far: !!(l && l.far) }));

  // The model. Each bridge has one number: how much of a tap it carries along (0 to 1). An empty gap is air.
  // A long gap loses more on the way. The listener hears the tap when what arrives is at least HEARD.
  const MATERIALS = {
    metal: { carry: 0.9, label: 'Metal' },
    wire: { carry: 0.85, label: 'Metal wire' },
    wood: { carry: 0.65, label: 'Wood' },
    cloth: { carry: 0.1, label: 'Blanket' },
    foam: { carry: 0.05, label: 'Sponge' },
    fatfoam: { carry: 0.03, label: 'Big sponge' },
  };
  const AIR = 0.2, FAR_LOSS = 0.3, HEARD = 0.4;
  const arrives = (key, far) => (key ? MATERIALS[key].carry : AIR) - (far ? FAR_LOSS : 0);
  const tray = (Array.isArray(params.tray) ? params.tray : ['foam', 'wood', 'cloth']).filter(k => MATERIALS[k]).slice(0, 4);

  const [inGap, setInGap] = useState(() => lanes.map(() => null));
  const [drag, setDrag] = useState(null); // { key, x, y }
  const svgRef = useRef(null);

  // A sleeper's lane needs a bridge too: the goal is a bridge that does not carry the taps, not an empty gap.
  const laneMet = (l, i) => (l.want === 'hear'
    ? arrives(inGap[i], l.far) >= HEARD
    : !!inGap[i] && arrives(inGap[i], l.far) < HEARD);
  const goalMet = lanes.every(laneMet);
  const laneName = i => (lanes.length === 1 ? 'the lane' : ['top lane', 'bottom lane'][i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      lanes: lanes.map((l, i) => ({
        lane: laneName(i),
        listener: l.want === 'hear' ? 'a bunny who wants to hear the taps' : 'a sleeping cat who must not be woken',
        gap: l.far ? 'long' : 'short',
        bridge: inGap[i] ? MATERIALS[inGap[i]].label : 'empty',
      })),
      tray: tray.filter(k => !inGap.includes(k)).map(k => MATERIALS[k].label),
    });
  }, [goalMet, inGap]);

  // ---------- layout ----------
  const W = 680;
  const LANE_H = lanes.length === 1 ? 230 : 168;
  const TRAY_Y = lanes.length * LANE_H + 8;
  const TRAY_H = 124;
  const H = TRAY_Y + TRAY_H;
  const POST_L = 128;
  const postR = l => (l.far ? 548 : 388);
  const barY = i => i * LANE_H + LANE_H / 2 + 6;
  const gapOf = i => ({ x1: POST_L + 9, x2: postR(lanes[i]) - 9, y: barY(i) });
  const slot = i => ({ x: (W / (tray.length + 1)) * (i + 1), y: TRAY_Y + 44 });
  const TRAY_LEN = 116;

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
    const target = lanes.findIndex((_, i) => {
      const g = gapOf(i);
      return pt.x >= g.x1 - 24 && pt.x <= g.x2 + 24 && Math.abs(pt.y - g.y) <= 52;
    });
    setInGap(prev => {
      const next = prev.map(k => (k === drag.key ? null : k));
      if (target >= 0) next[target] = drag.key;
      return next;
    });
    setDrag(null);
  };

  // ---------- pictures ----------
  // A bridge of a given length, centred on 0,0.
  const bar = (key, len) => {
    const x = -len / 2;
    if (key === 'metal') return (
      <g>
        <rect x={x} y="-11" width={len} height="22" rx="2" fill="url(#steel)" stroke="#f1f5f9" strokeWidth="1.6" />
        <rect x={x} y="-11" width={len} height="5" fill="#f1f5f9" opacity="0.7" />
        {[0.12, 0.5, 0.88].map(f => <circle key={f} cx={x + len * f} cy="3" r="3" fill="#475569" />)}
      </g>
    );
    if (key === 'wire') return (
      <g>
        <line x1={x} y1="0" x2={x + len} y2="0" stroke="#334155" strokeWidth="7" />
        <line x1={x} y1="0" x2={x + len} y2="0" stroke="#cbd5e1" strokeWidth="3" />
        <circle cx={x + 4} cy="0" r="6" fill="none" stroke="#94a3b8" strokeWidth="3" />
        <circle cx={x + len - 4} cy="0" r="6" fill="none" stroke="#94a3b8" strokeWidth="3" />
      </g>
    );
    if (key === 'wood') return (
      <g>
        <rect x={x} y="-12" width={len} height="24" rx="3" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.8" />
        <path d={`M ${x + 8} -4 H ${x + len - 8} M ${x + 14} 5 H ${x + len - 20}`} stroke="#e0a26a" strokeOpacity="0.45" strokeWidth="1.8" fill="none" />
        <ellipse cx={x + len * 0.3} cy="0" rx="6" ry="3" fill="none" stroke="#e0a26a" strokeOpacity="0.7" strokeWidth="1.5" />
      </g>
    );
    if (key === 'cloth') {
      const n = Math.max(3, Math.round(len / 26));
      const w = len / n;
      return (
        <g>
          <rect x={x} y="-14" width={len} height="28" rx="14" fill="#c02626" /><rect x={x} y="-14" width={len} height="28" rx="14" fill={Art.fill.shade} stroke="#fecaca" strokeWidth="1.8" />
          {Array.from({ length: n - 1 }, (_, j) => (
            <path key={j} d={`M ${x + w * (j + 1)} -14 q 6 14 0 28`} fill="none" stroke="#fecaca" strokeWidth="2.5" />
          ))}
        </g>
      );
    }
    const fat = key === 'fatfoam';
    const h = fat ? 26 : 13;
    const n = Math.max(4, Math.round(len / 16));
    return (
      <g>
        <rect x={x} y={-h} width={len} height={h * 2} rx="8" fill="#e0b322" /><rect x={x} y={-h} width={len} height={h * 2} rx="8" fill={Art.fill.shade} stroke="#fef08a" strokeWidth="1.8" />
        {Array.from({ length: n }, (_, j) => (
          <circle key={j} cx={x + (len / n) * (j + 0.5)} cy={(j % 2 ? 0.4 : -0.35) * h} r={fat ? 4.5 : 3} fill="#7c5a10" opacity="0.75" />
        ))}
        {fat && Array.from({ length: n - 1 }, (_, j) => (
          <circle key={`b${j}`} cx={x + (len / n) * (j + 1)} cy={(j % 2 ? -0.6 : 0.65) * h} r="3" fill="#7c5a10" opacity="0.6" />
        ))}
      </g>
    );
  };

  const post = (x, y) => (
    <g>
      <rect x={x - 9} y={y - 46} width="18" height="92" rx="3" fill="#7a7f8c" /><rect x={x - 9} y={y - 46} width="18" height="92" rx="3" fill={Art.fill.cylinder} stroke="#e7e5e4" strokeWidth="1.8" />
      <rect x={x - 16} y={y + 44} width="32" height="8" rx="3" fill="#565d6d" stroke="#cbd5e1" strokeWidth="1.2" />
    </g>
  );

  const lane = (l, i) => {
    const top = i * LANE_H;
    const y = barY(i);
    const g = gapOf(i);
    const pr = postR(l);
    return (
      <g key={i}>
        <rect x="0" y={top} width={W} height={LANE_H - 6} rx="12" fill="#10254a" /><path d={`M 0 ${y + 30} Q 170 ${y + 2} 360 ${y + 32} T ${W} ${y + 22} V ${y + 54} H 0 Z`} fill="#0f3a35" />{[[40, top + 18], [170, top + 26], [260, top + 14], [360, top + 30], [470, top + 16], [580, top + 28], [655, top + 14]].map(([x, y], k) => <circle key={'st' + k} cx={x} cy={y} r={1.2 + (k % 3) * 0.4} fill="#fff" opacity="0.55" style={{ pointerEvents: 'none' }} />)}
        <rect x="0" y={y + 52} width={W} height={top + LANE_H - 6 - (y + 52)} fill="#1c5c3c" /><line x1="0" x2={W} y1={y + 52} y2={y + 52} stroke="#7be38f" strokeWidth="2" /><rect x="1" y={top + 1} width={W - 2} height={LANE_H - 8} rx="12" fill="none" stroke="#8fb4e8" strokeOpacity="0.7" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {/* the tapper */}
        <g transform={`translate(52 ${y + 20}) scale(-1 1)`}><Drawn x="0" y="0" textAnchor="middle" dominantBaseline="middle" fontSize="66">🐿️</Drawn></g>
        <g transform={`translate(${POST_L - 22}, ${y - 26}) rotate(-35)`}>
          <rect x="-3" y="0" width="6" height="26" rx="2" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.2" />
          <rect x="-9" y="-8" width="18" height="10" rx="2" fill="#94a3b8" stroke="#f1f5f9" strokeWidth="1.4" />
        </g>
        <path d={`M ${POST_L - 30} ${y - 46} l -7 -7 M ${POST_L - 20} ${y - 50} l 0 -10 M ${POST_L - 10} ${y - 46} l 7 -7`}
          stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" />
        {post(POST_L, y)}
        {post(pr, y)}
        {/* the gap between the posts */}
        <rect id={`gap-${i + 1}`} x={g.x1} y={y - 24} width={g.x2 - g.x1} height="48" rx="8"
          fill="rgba(251,191,36,0.05)" stroke="#fbbf24" strokeWidth="2" strokeDasharray="7 5" />
        {/* the listener */}
        {l.want === 'hear' ? (
          <g>
            <Drawn x={pr + 46} y={y + 20} textAnchor="middle" dominantBaseline="middle" fontSize="66">🐰</Drawn>
            <Drawn x={pr + 92} y={y - 26} textAnchor="middle" dominantBaseline="middle" fontSize="38">👂</Drawn>
          </g>
        ) : (
          <g>
            <ellipse cx={pr + 50} cy={y + 40} rx="46" ry="14" fill="#5b3aa8" /><ellipse cx={pr + 50} cy={y + 40} rx="46" ry="14" fill={Art.fill.shade} stroke="#c4b5fd" strokeWidth="1.8" />
            <g transform={`translate(${pr + 50} ${y + 22})`} strokeLinejoin="round" strokeLinecap="round">
              <path d="M 30 8 Q 40 -20 12 -24 Q -8 -26 -20 -10 Q -34 8 -14 14 H 20 Q 28 14 30 8 Z" fill="#7d879c" /><path d="M 30 8 Q 40 -20 12 -24 Q -8 -26 -20 -10 Q -34 8 -14 14 H 20 Q 28 14 30 8 Z" fill={Art.fill.sheen} stroke="#e2e8f0" strokeWidth="1.8" />
              <path d="M 6 -23 q 3 7 0 12 M 16 -22 q 4 7 1 13 M 25 -16 q 3 6 -1 12" stroke="#475069" strokeWidth="2.6" fill="none" />
              <path d="M 30 6 Q 26 18 4 15 Q -4 14 -4 9" stroke="#e2e8f0" strokeWidth="9" fill="none" /><path d="M 30 6 Q 26 18 4 15 Q -4 14 -4 9" stroke="#6b758b" strokeWidth="6" fill="none" />
              <path d="M -34 -6 L -33 -19 L -24 -13 H -16 L -8 -19 L -7 -6 Q -6 10 -20 11 Q -35 10 -34 -6 Z" fill="#8a94a9" stroke="#e2e8f0" strokeWidth="1.8" />
              <path d="M -30 -1 q 3 3.5 6.5 0 M -17.5 -1 q 3 3.5 6.5 0" stroke="#1e2538" strokeWidth="2" fill="none" /><path d="M -22 4 h 3 l -1.5 2 Z" fill="#f9a8d4" stroke="#f9a8d4" strokeWidth="1" />
            </g>
            <path d={`M ${pr + 82} ${y - 14} h 9 l -9 10 h 9 M ${pr + 96} ${y - 34} h 12 l -12 13 h 12`} fill="none" stroke="#c7d2fe" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
    );
  };

  const item = key => {
    const dragging = drag && drag.key === key && drag.x !== undefined;
    const lane_i = inGap.indexOf(key);
    let at, len;
    if (dragging) { at = { x: drag.x, y: drag.y }; len = TRAY_LEN; }
    else if (lane_i >= 0) { const g = gapOf(lane_i); at = { x: (g.x1 + g.x2) / 2, y: g.y }; len = g.x2 - g.x1; }
    else { at = slot(tray.indexOf(key)); len = TRAY_LEN; }
    return (
      <g key={key} id={`mat-${key}`} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        <rect x={-len / 2} y="-30" width={len} height="60" fill="transparent" />
        {bar(key, len)}
      </g>
    );
  };

  return (
    <Panel title="Tap Bridge" caption="Drag a bridge from the tray into a gap, or back to the tray.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e2e8f0" />
            <stop offset="0.5" stopColor="#94a3b8" />
            <stop offset="1" stopColor="#64748b" />
          </linearGradient>
        </defs>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {lanes.map(lane)}
        <rect x="0" y={TRAY_Y} width={W} height={TRAY_H - 6} rx="12" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" strokeDasharray="6 5" />
        {tray.map((k, i) => !inGap.includes(k) && (
          <text key={`label-${k}`} x={slot(i).x} y={TRAY_Y + 98} textAnchor="middle" fill="#e2e8f0" fontSize="15" fontWeight="600">
            {MATERIALS[k].label}
          </text>
        ))}
        {tray.map(item)}
      </svg>
    </Panel>
  );
}
