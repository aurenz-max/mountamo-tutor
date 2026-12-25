// Light to the eye (4-PS4-2). A room (or the sky) with a light source, a thing to see, an eye and sometimes a wall, a
// mirror or the Earth in the way. The child draws light: a drag from one thing to another lays an arrow from the first
// to the second (arrows snap between things). An arrow whose straight line crosses a wall or the Earth is not laid.
// Goal: the source is giving light and the arrows are exactly the path light takes from the source to the thing and on
// to the eye (by way of the mirror when the straight way is walled off), in that direction and order. Arrows drawn out
// of the eye fail.
// Said answer: where the light the eye uses starts: the source's name, or "nowhere" when the source is switched off at
// the start. Computed from params; the misrules come from the scene's things and are kept to the problem's choices.
// params.points: [{ id, name, kind, x, y }] kind: lamp | flashlight | candle | sun | moon | apple | teddy | eye |
// mirror | cup | book | star. params.source, params.object, params.eye: point ids. params.lit: the source starts lit
// (default true). params.switch: draw a switch for the source. params.walls: [{ x1, y1, x2, y2, between }].
// params.earth: { x, y, r, between } a round Earth that blocks light. params.choices: the words the ask offers.
// params.h: the picture height.
function Display({ params, lumina }) {
  const points = Array.isArray(params.points) && params.points.length ? params.points : [
    { id: 'lamp', name: 'lamp', kind: 'lamp', x: 120, y: 100 },
    { id: 'apple', name: 'apple', kind: 'apple', x: 330, y: 250 },
    { id: 'eye', name: 'eye', kind: 'eye', x: 580, y: 110 },
  ];
  const source = params.source || 'lamp', object = params.object || 'apple', eyeId = params.eye || 'eye';
  const walls = Array.isArray(params.walls) ? params.walls : [];
  const earth = params.earth || null;
  const hasSwitch = params.switch === true;
  const choices = Array.isArray(params.choices) && params.choices.length ? params.choices : ['lamp', 'apple', 'eye', 'nowhere'];
  const H = (Number(params.h) || 340) + 8, W = 680;
  const byId = {};
  points.forEach(p => { byId[p.id] = p; });
  const nameOf = id => (byId[id] ? byId[id].name : id);
  // Things that can give light. Only the source is lit; any other one is drawn off.
  const LIGHTS = ['lamp', 'flashlight', 'candle'];

  const [lit, setLit] = useState(params.lit !== false);
  const [arrows, setArrows] = useState([]); // [{ from, to }]
  const [drag, setDrag] = useState(null); // { from, x, y }
  const svgRef = useRef(null);

  // ---------- geometry: does the straight line between two things cross a wall or the Earth? ----------
  const BIG = 1.45; // how much bigger than their own art the things are drawn
  const R = 46; // the part of each end that belongs to the thing itself
  const trimmed = (a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    return { x1: a.x + ux * R, y1: a.y + uy * R, x2: b.x - ux * R, y2: b.y - uy * R };
  };
  const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const segsMeet = (s, w) => {
    const d1 = cross(w.x1, w.y1, w.x2, w.y2, s.x1, s.y1), d2 = cross(w.x1, w.y1, w.x2, w.y2, s.x2, s.y2);
    const d3 = cross(s.x1, s.y1, s.x2, s.y2, w.x1, w.y1), d4 = cross(s.x1, s.y1, s.x2, s.y2, w.x2, w.y2);
    return d1 * d2 < 0 && d3 * d4 < 0;
  };
  const hitsDisc = (s, c) => {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((c.x - s.x1) * dx + (c.y - s.y1) * dy) / L2));
    return Math.hypot(s.x1 + t * dx - c.x, s.y1 + t * dy - c.y) < c.r;
  };
  const blocked = (aId, bId) => {
    const a = byId[aId], b = byId[bId];
    if (!a || !b) return true;
    const s = trimmed(a, b);
    return walls.some(w => segsMeet(s, w)) || (earth ? hitsDisc(s, earth) : false);
  };

  // The path light takes to let the eye see the thing: source, thing, (a mirror when the straight way is walled), eye.
  const chain = (() => {
    if (!blocked(object, eyeId)) return [source, object, eyeId];
    const m = points.find(p => p.kind === 'mirror' && !blocked(object, p.id) && !blocked(p.id, eyeId));
    return m ? [source, object, m.id, eyeId] : [source, object, eyeId];
  })();
  const chainPairs = chain.slice(1).map((to, i) => chain[i] + '>' + to);

  // ---------- the said answer ----------
  useEffect(() => {
    const startsLit = params.lit !== false;
    const key = startsLit ? nameOf(source) : 'nowhere';
    const has = w => choices.some(c => String(c).toLowerCase() === String(w).toLowerCase());
    const mirror = points.find(p => p.kind === 'mirror');
    const unlit = points.filter(p => p.id !== source && LIGHTS.includes(p.kind));
    const cand = [
      { says: nameOf(eyeId), because: 'thinks sight goes out from the eye to the thing' },
      !startsLit ? { says: nameOf(source), because: 'thinks a lamp still gives light when it is switched off' } : null,
      ...unlit.map(p => ({ says: p.name, because: `thinks the ${p.name} gives light though it is not lit` })),
      mirror ? { says: mirror.name, because: 'thinks the mirror makes the light it shows' } : null,
      { says: nameOf(object), because: `thinks the ${nameOf(object)} gives off its own light because it looks bright` },
    ].filter(Boolean);
    const misrules = cand.filter((m, i, all) => has(m.says) && m.says.toLowerCase() !== key.toLowerCase()
      && all.findIndex(x => x.says.toLowerCase() === m.says.toLowerCase()) === i).slice(0, 3);
    lumina.answer(key, misrules, choices);
  }, []);

  // ---------- goal and scene ----------
  const drawn = arrows.map(a => a.from + '>' + a.to);
  const goalMet = lit && drawn.length === chainPairs.length && chainPairs.every(p => drawn.includes(p));
  useEffect(() => {
    lumina.goal(goalMet);
    const state = p => {
      if (p.id === source) return p.kind === 'sun' ? 'shining' : lit ? 'switched on, glowing' : 'switched off, dark';
      if (LIGHTS.includes(p.kind)) return p.kind === 'candle' ? 'not lit' : 'switched off, dark';
      if (p.kind === 'star') return 'shining';
      if (p.kind === 'moon') return 'looks bright';
      return null;
    };
    lumina.scene({
      things: points.map(p => (state(p) ? `${p.name} (${state(p)})` : p.name)),
      inTheWay: [...walls.map(w => `a wall between the ${w.between}`), ...(earth ? [`the Earth between the ${earth.between}`] : [])],
      lightSwitch: hasSwitch ? (lit ? `the ${nameOf(source)} is on` : `the ${nameOf(source)} is off`) : 'none',
      lightArrowsDrawn: arrows.map(a => `from the ${nameOf(a.from)} to the ${nameOf(a.to)}`),
    });
  }, [goalMet, lit, arrows]);

  // ---------- drawing arrows ----------
  const nearest = (x, y, not) => {
    let best = null, bd = 60;
    points.forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (p.id !== not && d < bd) { bd = d; best = p.id; } });
    return best;
  };
  const grab = (id, e) => {
    if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ from: id, x: byId[id].x, y: byId[id].y });
  };
  const move = e => {
    if (!drag || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null));
  };
  const drop = e => {
    if (!drag || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    const from = drag.from, to = nearest(p.x, p.y, from);
    setDrag(null);
    if (!to || blocked(from, to)) return;
    setArrows(list => {
      const rest = list.filter(a => !((a.from === from && a.to === to) || (a.from === to && a.to === from)));
      return rest.length >= 8 ? rest : [...rest, { from, to }];
    });
  };
  const removeArrow = (a) => setArrows(list => list.filter(x => !(x.from === a.from && x.to === a.to)));

  // ---------- pictures ----------
  const glow = (x, y, r) => (
    <g pointerEvents="none">
      <circle cx={x} cy={y} r={r * 1.9} fill={Art.fill.glow} opacity="0.8" />
    </g>
  );
  const emoji = (ch, size) => <Drawn x="0" y="2" textAnchor="middle" dominantBaseline="middle" fontSize={size || 34}>{ch}</Drawn>;
  // A flashlight pointing right, its glass at 0.
  const torch3 = (k, on) => <g transform={`scale(${k})`} strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
    <rect x="-66" y="-10" width="46" height="20" rx="5" fill="#334155" /><rect x="-66" y="-10" width="46" height="20" rx="5" fill={Art.fill.shade} stroke="#cbd5e1" strokeWidth="1.6" />
    {[-58, -52, -46].map(x => <line key={x} x1={x} y1="-7" x2={x} y2="7" stroke="#0f172a" strokeOpacity="0.6" strokeWidth="2" />)}
    <path d="M -24 -11 L -16 -11 L -5 -18 L -5 18 L -16 11 L -24 11 Z" fill="#eab308" /><path d="M -24 -11 L -16 -11 L -5 -18 L -5 18 L -16 11 L -24 11 Z" fill={Art.fill.shade} stroke="#fde68a" strokeWidth="1.6" />
    <rect x="-40" y="-14" width="13" height="6" rx="3" fill="#f97316" stroke="#fed7aa" strokeWidth="1.2" />
    <rect x="-6" y="-19" width="7" height="38" rx="3" fill={on ? '#fef9c3' : '#64748b'} stroke="#f1f5f9" strokeWidth="1.4" />
  </g>;
  const inSky = !!earth || points.some(p => p.kind === 'sun');
  const thing = p => {
    const on = p.id === source && lit;
    if (p.kind === 'lamp') return (
      <g>
        {on && glow(0, -4, 30)}
        <ellipse cx="0" cy="30" rx="19" ry="5" fill="#8a4b1f" stroke="#e0a26a" strokeWidth="1.6" />
        <path d="M -3 4 Q -9 16 -5 28 H 5 Q 9 16 3 4 Z" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.6" />
        <path d="M -26 6 L -14 -24 L 14 -24 L 26 6 Z" fill={on ? '#fde68a' : '#3f5478'} /><path d="M -26 6 L -14 -24 L 14 -24 L 26 6 Z" fill={on ? 'none' : Art.fill.shade} stroke={on ? '#fffbe0' : '#9db4d8'} strokeWidth="2" strokeLinejoin="round" />
        <path d="M -9 -22 L -15 4 M 0 -22 V 4 M 9 -22 L 15 4" stroke={on ? '#f59e0b' : '#9db4d8'} strokeOpacity="0.45" strokeWidth="1.5" />
      </g>
    );
    if (p.kind === 'flashlight') {
      const o = byId[object] || { x: p.x + 1, y: p.y };
      const ang = (Math.atan2(o.y - p.y, o.x - p.x) * 180) / Math.PI;
      return (
        <g>
          {on && glow(0, 0, 28)}
          <g transform={`rotate(${ang}) translate(24 0)`}>{torch3(0.86, on)}</g>
        </g>
      );
    }
    if (p.kind === 'candle') return (
      <g>
        {on && glow(0, -18, 22)}
        <ellipse cx="0" cy="28" rx="18" ry="5" fill="#64748b" stroke="#e2e8f0" strokeWidth="1.4" />
        <rect x="-9" y="-6" width="18" height="34" rx="3" fill="#dfe6ef" /><rect x="-9" y="-6" width="18" height="34" rx="3" fill={Art.fill.cylinder} opacity="0.6" stroke="#fff" strokeWidth="1.4" /><path d="M -9 -2 q 3 12 6 2 q 2 8 5 0" fill="#fff" />
        <line x1="0" y1="-6" x2="0" y2="-13" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
        {on && <path d="M 0 -34 C 9 -22 7 -13 0 -12 C -7 -13 -9 -22 0 -34 Z" fill="#f97316" stroke="#fdba74" strokeWidth="1.2" />}{on && <path d="M 0 -26 C 5 -19 4 -14 0 -13 C -4 -14 -5 -19 0 -26 Z" fill="#fde047" />}
      </g>
    );
    if (p.kind === 'sun') return (
      <g>
        <Art.Sun x={0} y={0} r={27} />
      </g>
    );
    if (p.kind === 'moon') return (
      <g>
        <g transform="scale(0.9)"><g><circle r="30" fill="#d9dfe8" /><g fill="#a9b4c6"><ellipse cx="-10" cy="-10" rx="10" ry="8" /><ellipse cx="6" cy="-13" rx="7" ry="5" /><ellipse cx="-13" cy="5" rx="7" ry="9" /><ellipse cx="8" cy="4" rx="5" ry="4" /></g><g fill="#c3ccd9" stroke="#f8fafc" strokeWidth="1"><circle cx="12" cy="15" r="4" /><circle cx="-2" cy="20" r="3" /><circle cx="20" cy="-2" r="2.6" /></g><circle r="30" fill={Art.fill.sheen} stroke="#fffbea" strokeWidth="1.8" /></g></g>
      </g>
    );
    if (p.kind === 'mirror') return (
      <g>
        <rect x="-46" y="-11" width="92" height="22" rx="4" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.8" />
        <rect x="-40" y="-5" width="80" height="12" fill="#7cb8dc" /><rect x="-40" y="-5" width="80" height="12" fill={Art.fill.glass} stroke="#f0f9ff" strokeWidth="1.2" />
        <path d="M -30 5 l 9 -8 M -22 5 l 6 -5 M 18 5 l 9 -8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
    if (p.kind === 'eye') return (
      <g>
        <path d="M -34 0 Q 0 -34 34 0 Q 0 30 -34 0 Z" fill="#b97a50" stroke="#f2c49e" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M -28 0 Q 0 -23 28 0 Q 0 21 -28 0 Z" fill="#eef3fa" stroke="#3f2414" strokeWidth="1.6" strokeLinejoin="round" />
        <circle r="11" cy="-0.5" fill="#2563eb" /><path d={Array.from({ length: 14 }, (_, k) => { const t = k * Math.PI / 7; return `M ${Math.cos(t) * 5} ${Math.sin(t) * 5} L ${Math.cos(t) * 10} ${Math.sin(t) * 10}`; }).join(' ')} stroke="#7dd3fc" strokeWidth="1.3" /><circle r="11" cy="-0.5" fill="none" stroke="#172554" strokeWidth="1.6" />
        <circle r="5" fill="#0b1220" /><circle cx="-3.5" cy="-4" r="2.4" fill="#fff" />
        <path d="M -28 0 Q 0 -23 28 0" fill="none" stroke="#3f2414" strokeWidth="3" strokeLinecap="round" /><path d="M -22 -7 l -5 -7 M -12 -12 l -3 -8 M 0 -14 v -8 M 12 -12 l 3 -8 M 22 -7 l 5 -7" stroke="#f2c49e" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
    const ch = { apple: '🍎', teddy: '🧸', cup: '☕', book: '📕', star: '⭐' }[p.kind] || '🍎';
    return emoji(ch, 52);
  };
  const LABEL_DY = { lamp: 70, flashlight: 60, candle: 68, sun: 92, moon: -48, mirror: -26, eye: 58 };

  const arrowLine = (a, i) => {
    const s = trimmed(byId[a.from], byId[a.to]);
    const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1, ux = (s.x2 - s.x1) / L, uy = (s.y2 - s.y1) / L;
    const hx = s.x2 - ux * 21, hy = s.y2 - uy * 21;
    return (
      <g key={a.from + a.to} id={`arrow-${a.from}-${a.to}`} onClick={() => removeArrow(a)} style={{ cursor: 'pointer' }}>
        <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="transparent" strokeWidth="30" />
        <line x1={s.x1} y1={s.y1} x2={hx} y2={hy} stroke="#fbbf24" strokeWidth="7" strokeLinecap="round" />
        <path d={`M ${s.x2} ${s.y2} L ${hx - uy * 14} ${hy + ux * 14} L ${hx + uy * 14} ${hy - ux * 14} Z`} fill="#fbbf24" />
      </g>
    );
  };

  const caption = hasSwitch
    ? `Drag from one thing to another to draw light going that way. Tap a light line to take it away. Tap the switch to turn the ${nameOf(source)} on or off.`
    : 'Drag from one thing to another to draw light going that way. Tap a light line to take it away.';
  const sw = hasSwitch ? { x: byId[source].x - 26, y: byId[source].y + 84 } : null;

  return (
    <Panel title="Light Paths" caption={caption}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {inSky ? <g pointerEvents="none"><Art.Sky w={W} h={H} time="night" />{[[40, 40], [150, 300], [220, 60], [330, 30], [420, 330], [500, 60], [650, 200], [560, 230], [90, 330]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.2 + (k % 3) * 0.4} fill="#fff" opacity="0.5" />)}</g>
          : <g pointerEvents="none"><rect width={W} height={H} fill="#162444" /><rect width={W} height={H} fill={Art.fill.shade} opacity="0.5" />{Array.from({ length: 9 }, (_, k) => <line key={k} x1={k * 85} y1="0" x2={k * 85} y2={H} stroke="#6f97d6" strokeOpacity="0.12" strokeWidth="2" />)}</g>}
        {earth && (
          <g pointerEvents="none">
            <g transform={`translate(${earth.x} ${earth.y})`}>
              <circle r={earth.r + 5} fill="#60a5fa" opacity="0.22" /><circle r={earth.r} fill="#1d4ed8" />
              <g transform={`scale(${earth.r / 66})`}><path d="M -42 -34 Q -22 -52 -4 -44 Q 8 -30 -8 -22 Q -14 -10 -26 -12 Q -30 -2 -22 4 Q -6 6 -4 20 Q -10 40 -20 50 Q -30 34 -34 16 Q -46 0 -50 -14 Z M 14 -30 Q 30 -40 44 -28 Q 52 -10 46 8 Q 34 26 24 14 Q 20 0 12 -4 Q 4 -18 14 -30 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="1.4" strokeLinejoin="round" /><path d="M -34 -50 Q 0 -62 34 -50 M -56 8 Q -40 2 -28 10 M 4 34 Q 20 28 38 36" stroke="#fff" strokeOpacity="0.6" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
              <circle r={earth.r} fill={Art.fill.sheen} stroke="#93c5fd" strokeWidth="1.8" />
              <path d={`M 0 ${-earth.r} A ${earth.r} ${earth.r} 0 0 1 0 ${earth.r} Z`} fill="#050d24" opacity="0.78" /></g>
            <text x={earth.x} y={earth.y + earth.r + 22} textAnchor="middle" fontSize="19" fill="#cbd5e1">Earth</text>
          </g>
        )}
        {walls.map((w, i) => (
          <g key={'w' + i} pointerEvents="none">
            <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#f0c9a0" strokeWidth="27" /><line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#8a4b36" strokeWidth="24" />
            <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#4a2519" strokeWidth="24" strokeDasharray="2 14" /><line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#4a2519" strokeWidth="1.6" />
            <text x={Math.max(w.x1, w.x2) + 20} y={Math.max(w.y1, w.y2) - 6} fontSize="19" fill="#cbd5e1">wall</text>
          </g>
        ))}
        {arrows.map(arrowLine)}
        {drag && (
          <line x1={byId[drag.from].x} y1={byId[drag.from].y} x2={drag.x} y2={drag.y} stroke="#fbbf24" strokeWidth="3"
            strokeDasharray="6 5" opacity="0.7" pointerEvents="none" />
        )}
        {points.map(p => (
          <g key={p.id} id={`pt-${p.id}`} transform={`translate(${p.x}, ${p.y})`} onPointerDown={e => grab(p.id, e)}
            style={{ cursor: 'grab', touchAction: 'none' }}>
            <circle r="48" fill="#1e293b" fillOpacity="0.01" stroke={drag && drag.from === p.id ? '#64748b' : 'none'} strokeWidth="2" strokeDasharray="6 5" />
            <g transform={`scale(${BIG})`}>{thing(p)}</g>
            <text y={LABEL_DY[p.kind] || 60} textAnchor="middle" fontSize="19" fill="#cbd5e1" pointerEvents="none">{p.name}</text>
          </g>
        ))}
        {sw && (
          <g id="switch" onClick={() => setLit(v => !v)} style={{ cursor: 'pointer' }}>
            <rect x={sw.x} y={sw.y} width="52" height="56" rx="8" fill="#dbe4f0" /><rect x={sw.x} y={sw.y} width="52" height="56" rx="8" fill={Art.fill.shade} stroke="#fff" strokeWidth="1.6" />
            <rect x={sw.x + 16} y={sw.y + 8} width="20" height="40" rx="5" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
            <rect x={sw.x + 18} y={lit ? sw.y + 10 : sw.y + 28} width="16" height="18" rx="4" fill={lit ? '#fde047' : '#94a3b8'} />
          </g>
        )}
      </svg>
    </Panel>
  );
}
