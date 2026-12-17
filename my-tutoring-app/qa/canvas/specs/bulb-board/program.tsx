function Display({ params, lumina }) {
  // Bulb Board (grades 2-5 science: circuits): an open build on a breadboard. The child lays bare copper wire squares,
  // bulbs and a switch on a wooden board around a fixed battery. The rule the child learns: metal squares that touch
  // side by side join, and each end square of a battery, bulb or switch is one of its two contacts. The physics is a
  // real circuit: union-find joins touching metal into nodes, then nodal analysis (the battery a 3 V source with a
  // small inner resistance, each bulb a 6 ohm resistor) gives each bulb's power. A bulb shines bright above LIT watts;
  // two bulbs one after the other each get about a quarter of the power and only glow dim. Wire that joins the two
  // battery ends leaves every bulb dark and the battery hot. The goal reads the same physics, so many layouts pass.
  // params.battery: { col, row, upright } (minus at the left or bottom end, plus at the right or top end).
  // params.rocks: [[col, row], ...] stones that do not carry electricity. params.lamps: [{ col, row, upright }] bulbs
  // fixed on the board. params.parts: { wire, bulb, switch } how many the tray holds. params.lit: how many bulbs must
  // shine bright. params.switched: a bulb must go on and off with the switch while another stays on.
  const COLS = 12, ROWS = 7, CELL = 44, BX = 76, BY = 74, W = 680, H = 540, D = 6;
  const E = 3, RIN = 0.5, RB = 6, LIT = 0.6, FULL = E * E * RB / ((RB + RIN) * (RB + RIN));
  const bat = Object.assign({ col: 2, row: 1, upright: false }, params.battery || {});
  const rocks = Array.isArray(params.rocks) ? params.rocks : [];
  const lamps = Array.isArray(params.lamps) ? params.lamps : [];
  const counts = Object.assign({ wire: 12, bulb: 1, switch: 0 }, params.parts || {});
  const need = Math.max(1, Number(params.lit) || 1);
  const switched = params.switched === true;
  const parts = {
    wire: { w: 1, h: 1, count: counts.wire },
    bulb: { w: 2, h: 1, turn: true, count: counts.bulb + lamps.length },
    switch: { w: 2, h: 1, turn: true, count: counts.switch },
    battery: { w: 2, h: 1, count: 0 },
    rock: { w: 1, h: 1, count: 0 },
  };
  const start = [{ kind: 'battery', col: bat.col, row: bat.row, turned: !!bat.upright }]
    .concat(lamps.map((l) => ({ kind: 'bulb', col: l.col, row: l.row, turned: !!l.upright })))
    .concat(rocks.map((r) => ({ kind: 'rock', col: r[0], row: r[1] })));
  const svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: CELL }, parts, start });
  const fixed = new Set(b.pieces.slice(0, start.length).map((p) => p.id));
  const [closed, setClosed] = useState({});
  const [tested, setTested] = useState(false);

  // The squares a piece covers, in order: the first is its left (or bottom) contact, the last its right (or top).
  const squares = (p) => Array.from({ length: p.w * p.h }, (_, i) => [p.col + (p.w > 1 ? i : 0), p.row + (p.h > 1 ? i : 0)]);
  const circuit = (pieces, isClosed) => {
    const at = new Map(), par = new Map();
    const find = (k) => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
    const join = (a, c) => { a = find(a); c = find(c); if (a !== c) par.set(a, c); };
    for (const p of pieces) if (p.kind !== 'rock') for (const [c, r] of squares(p)) { at.set(c + ',' + r, p); par.set(c + ',' + r, c + ',' + r); }
    const touching = [];
    for (const [k, p] of at) {
      const [c, r] = k.split(',').map(Number);
      for (const [dc, dr] of [[1, 0], [0, 1]]) { const n = (c + dc) + ',' + (r + dr), q = at.get(n); if (q && q.id !== p.id) { join(k, n); touching.push([c, r, c + dc, r + dr]); } }
    }
    for (const p of pieces) if (p.kind === 'switch' && isClosed(p.id)) { const s = squares(p); join(s[0].join(','), s[1].join(',')); }
    const ends = (p) => { const s = squares(p); return [find(s[0].join(',')), find(s[s.length - 1].join(','))]; };
    const battery = pieces.find((p) => p.kind === 'battery');
    const [neg, pos] = ends(battery);
    const roots = [...new Set([...at.keys()].map(find))].filter((k) => k !== neg);
    const idx = new Map(roots.map((k, i) => [k, i])), n = roots.length;
    const G = Array.from({ length: n }, () => new Array(n + 1).fill(0));
    const stamp = (a, c, g) => {
      const ia = idx.get(a), ic = idx.get(c);
      if (ia != null) G[ia][ia] += g; if (ic != null) G[ic][ic] += g;
      if (ia != null && ic != null) { G[ia][ic] -= g; G[ic][ia] -= g; }
    };
    for (let i = 0; i < n; i++) G[i][i] += 1e-9;
    stamp(pos, neg, 1 / RIN);
    if (idx.has(pos)) G[idx.get(pos)][n] += E / RIN;
    const bulbs = pieces.filter((p) => p.kind === 'bulb');
    for (const q of bulbs) { const [a, c] = ends(q); if (a !== c) stamp(a, c, 1 / RB); }
    for (let i = 0; i < n; i++) {
      let m = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(G[j][i]) > Math.abs(G[m][i])) m = j;
      const t = G[i]; G[i] = G[m]; G[m] = t;
      const d = G[i][i];
      if (Math.abs(d) < 1e-15) continue;
      for (let j = 0; j < n; j++) { if (j === i) continue; const f = G[j][i] / d; if (f) for (let k = i; k <= n; k++) G[j][k] -= f * G[i][k]; }
    }
    const V = (k) => (k === neg ? 0 : G[idx.get(k)][n] / G[idx.get(k)][idx.get(k)]);
    const power = {};
    for (const q of bulbs) { const [a, c] = ends(q); power[q.id] = (V(a) - V(c)) ** 2 / RB; }
    return { power, amps: (E - (V(pos) - V(neg))) / RIN, touching };
  };

  const switches = b.pieces.filter((p) => p.kind === 'switch');
  const bulbs = b.pieces.filter((p) => p.kind === 'bulb');
  const now = circuit(b.pieces, (id) => !!closed[id]);
  const allOn = circuit(b.pieces, () => true), allOff = circuit(b.pieces, () => false);
  const bright = (c, id) => (c.power[id] || 0) > LIT;
  const brightOn = bulbs.filter((q) => bright(allOn, q.id)).length;
  const met = brightOn >= need && (!switched || (switches.length > 0
    && bulbs.some((q) => bright(allOn, q.id) && bright(allOff, q.id))
    && bulbs.some((q) => bright(allOn, q.id) && !bright(allOff, q.id))));

  const name = (c, r) => `c${c}-${r}`;
  const span = (p) => { const s = squares(p); return `${name(...s[0])} to ${name(...s[s.length - 1])}`; };
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      battery: `minus end at ${name(...squares(b.pieces[0])[0])}, plus end at ${name(...squares(b.pieces[0])[1])}`,
      wireSquares: b.pieces.filter((p) => p.kind === 'wire').map((p) => name(p.col, p.row)),
      bulbs: bulbs.map((q) => ({ at: span(q), standingUp: q.h > 1, fixed: fixed.has(q.id) })),
      ...(counts.switch ? { switches: switches.map((q) => ({ at: span(q), closed: !!closed[q.id] })) } : {}),
      ...(rocks.length ? { rocks: rocks.map((r) => name(r[0], r[1])) } : {}),
      trayLeft: Object.fromEntries(['wire', 'bulb', 'switch'].filter((k) => counts[k]).map((k) => [k, b.left(k)])),
      testSwitchedOn: tested,
    });
  }, [b.pieces, closed, tested]);
  useEffect(() => { setTested(false); }, [b.pieces]);

  const test = () => {
    const on = !tested;
    setTested(on);
    if (on) playSound(now.amps > 2 ? 'boing' : Object.values(now.power).some((x) => x > 0.05) ? 'chime' : 'pop');
  };
  const flip = (id, e) => { e.stopPropagation(); setClosed((c) => Object.assign({}, c, { [id]: !c[id] })); playSound('pop'); };

  // Drawing. Every solid has a front face and a lighter top face offset up and to the right, shaded by one gradient.
  const bottom = BY + ROWS * CELL;
  const slab = (x, y, w, h, front, top, rx) => (
    <g>
      <path d={`M ${x} ${y} l ${D} ${-D} h ${w} v ${h} l ${-D} ${D} Z`} fill={top} />
      <rect x={x} y={y} width={w} height={h} rx={rx == null ? 4 : rx} fill={front} stroke="#1c1917" strokeWidth="1.5" />
      <rect x={x} y={y} width={w} height={h} rx={rx == null ? 4 : rx} fill="url(#bb-shade)" />
    </g>
  );
  const pad = (x, y) => <g><rect x={x - 9} y={y - 11} width="18" height="22" rx="4" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="1.5" /><rect x={x - 9} y={y - 11} width="18" height="22" rx="4" fill="url(#bb-metal)" /><circle cx={x} cy={y} r="3" fill="#52525b" /></g>;
  // A 2-square piece is drawn in a frame 88 long and 44 thick, then stood up when it is upright.
  const frame = (r, upright) => (upright ? `translate(${r.x} ${r.y + r.h}) rotate(-90)` : `translate(${r.x} ${r.y})`);
  const glowOf = (q) => (tested ? Math.min(1, (now.power[q.id] || 0) / FULL) : 0);
  const drawPiece = (p, r, live) => {
    const up = p.h > p.w;
    if (p.kind === 'wire') return (
      <g>
        {slab(r.x + 4, r.y + 4, r.w - 8, r.h - 8, '#ea8a2c', '#fcd34d')}
        <path d={`M ${r.x + 10} ${r.y + 12} h ${r.w - 22}`} stroke="#fde68a" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
    );
    if (p.kind === 'rock') return (
      <g>
        <path d={`M ${r.x + 6} ${r.y + r.h - 3} l 2 -24 l 12 -12 l 14 4 l 6 14 l -2 18 Z`} fill="#a8a29e" transform={`translate(${D * 0.6} ${-D * 0.6})`} />
        <path d={`M ${r.x + 6} ${r.y + r.h - 3} l 2 -24 l 12 -12 l 14 4 l 6 14 l -2 18 Z`} fill="#78716c" stroke="#292524" strokeWidth="1.5" />
        <path d={`M ${r.x + 6} ${r.y + r.h - 3} l 2 -24 l 12 -12 l 14 4 l 6 14 l -2 18 Z`} fill="url(#bb-shade)" />
        <path d={`M ${r.x + 14} ${r.y + 20} l 10 -4`} stroke="#e7e5e4" strokeOpacity="0.5" strokeWidth="2" />
      </g>
    );
    if (p.kind === 'battery') return (
      <g>
        {slab(r.x + 3, r.y + 3, r.w - 6, r.h - 6, '#1e3a8a', '#3b82f6', 8)}
        <g transform={frame(r, up)}>
          <rect x="16" y="9" width="56" height="26" rx="5" fill="#1d4ed8" />
          <rect x="16" y="9" width="56" height="26" rx="5" fill="url(#bb-metal)" opacity="0.5" />
          <rect x="62" y="9" width="10" height="26" fill="#ca8a04" />
          <rect x="72" y="16" width="6" height="12" rx="2" fill="#ca8a04" stroke="#713f12" strokeWidth="1" />
          <rect x="10" y="12" width="6" height="20" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
        </g>
        {squares(p).map(([c, rr], i) => (
          <text key={i} x={BX + c * CELL + CELL / 2 + (up ? 0 : (i ? 6 : -6))} y={bottom - rr * CELL - CELL / 2 + (up ? (i ? -2 : 2) : 0)} textAnchor="middle" dominantBaseline="middle" fontSize="22" fontWeight="700" fill="#f8fafc">{i ? '+' : '−'}</text>
        ))}
      </g>
    );
    if (p.kind === 'bulb') {
      const k = glowOf(p);
      return (
        <g>
          {slab(r.x + 3, r.y + 3, r.w - 6, r.h - 6, '#475569', '#94a3b8', 8)}
          <g transform={frame(r, up)}>
            {pad(14, 22)}{pad(74, 22)}
            <path d="M 23 22 h 9 M 56 22 h 9" stroke="#cbd5e1" strokeWidth="2.5" />
            <circle cx="44" cy="22" r="16" fill={k > 0.02 ? `rgba(254, 240, 138, ${0.25 + 0.7 * k})` : 'rgba(226, 232, 240, 0.22)'} stroke="#e2e8f0" strokeWidth="2" />
            <path d="M 36 22 l 3 -6 l 3 12 l 3 -12 l 3 12 l 3 -6" fill="none" stroke={k > 0.02 ? '#f97316' : '#57534e'} strokeWidth="2" strokeLinejoin="round" />
            <path d="M 36 13 a 12 12 0 0 1 10 -4" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      );
    }
    if (p.kind === 'switch') {
      const on = !!closed[p.id], i = switches.indexOf(p);
      return (
        <g>
          {slab(r.x + 3, r.y + 3, r.w - 6, r.h - 6, '#7c2d12', '#c2410c', 8)}
          <g transform={frame(r, up)}>
            {pad(14, 22)}{pad(74, 22)}
            <g transform={on ? undefined : 'rotate(-38 14 22)'}>
              <rect x="12" y="18" width="64" height="8" rx="3" fill="#d1d5db" stroke="#374151" strokeWidth="1.5" />
              <circle cx="80" cy="22" r="6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
            </g>
          </g>
          {live && <rect id={i ? `lever-${i + 1}` : 'lever'} x={r.x + r.w / 2 - 22} y={r.y + r.h / 2 - 22} width="44" height="44" fill="transparent" style={{ cursor: 'pointer' }}
            onPointerDown={(e) => e.stopPropagation()} onClick={(e) => flip(p.id, e)} />}
        </g>
      );
    }
    return null;
  };
  // The metal that touches: a small copper bridge drawn wherever two metal squares meet side by side.
  const bridges = now.touching.map(([c1, r1, c2, r2], i) => {
    const x = BX + (c1 + c2 + 1) * CELL / 2, y = bottom - (r1 + r2 + 1) * CELL / 2;
    return c1 !== c2 ? <rect key={i} x={x - 7} y={y - 6} width="14" height="12" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="1" />
      : <rect key={i} x={x - 6} y={y - 7} width="12" height="14" rx="2" fill="#d97706" stroke="#78350f" strokeWidth="1" />;
  });
  const hot = tested && now.amps > 2;
  const binKinds = ['wire', 'bulb', 'switch'].filter((k) => counts[k] > 0);
  const binX = [64, 200, 380];
  const NAME = { wire: 'Wire', bulb: 'Bulb', switch: 'Switch' };

  return (
    <Panel title="Bulb Board" caption="Drag wire, bulbs and switches from the tray onto the board. Tap a bulb or switch to stand it up. Tap a switch's handle to open or close it. Drag a piece off the board to give it back.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="bb-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
          <linearGradient id="bb-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.2" /></linearGradient>
          <radialGradient id="bb-glow"><stop offset="0" stopColor="#fef08a" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde047" stopOpacity="0.45" /><stop offset="1" stopColor="#facc15" stopOpacity="0" /></radialGradient>
          <radialGradient id="bb-heat"><stop offset="0" stopColor="#ef4444" stopOpacity="0.7" /><stop offset="1" stopColor="#ef4444" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        {/* the wooden board */}
        <path d={`M ${BX - 16} ${BY - 16} l ${D + 2} ${-D - 2} h ${COLS * CELL + 32} v ${ROWS * CELL + 32} l ${-D - 2} ${D + 2} Z`} fill="#78502c" />
        <rect x={BX - 16} y={BY - 16} width={COLS * CELL + 32} height={ROWS * CELL + 32} rx="10" fill="#4a2f18" stroke="#1c1008" strokeWidth="2" />
        <rect x={BX - 16} y={BY - 16} width={COLS * CELL + 32} height={ROWS * CELL + 32} rx="10" fill="url(#bb-shade)" />
        {[0.12, 0.31, 0.47, 0.66, 0.84].map((f, i) => <path key={i} d={`M ${BX - 10} ${BY + f * ROWS * CELL} q 140 ${i % 2 ? 8 : -8} 280 0 t 260 0`} stroke="#3a2412" strokeWidth="2" fill="none" opacity="0.7" style={{ pointerEvents: 'none' }} />)}
        <rect {...b.board()} x={BX} y={BY} width={COLS * CELL} height={ROWS * CELL} fill="transparent" />
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const c = i % COLS, r = Math.floor(i / COLS), x = BX + c * CELL, y = bottom - (r + 1) * CELL;
          return <g key={i} style={{ pointerEvents: 'none' }}>
            <rect id={name(c, r)} x={x} y={y} width={CELL} height={CELL} fill="none" />
            <circle cx={x + CELL / 2} cy={y + CELL / 2} r="3.5" fill="#1c1008" opacity="0.9" />
          </g>;
        })}
        {b.ghost && <rect x={BX + b.ghost.col * CELL} y={bottom - (b.ghost.row + b.ghost.h) * CELL} width={b.ghost.w * CELL} height={b.ghost.h * CELL} rx="5" fill="none" stroke="#e2e8f0" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {hot && <ellipse cx={b.rect(b.pieces[0]).x + b.rect(b.pieces[0]).w / 2} cy={b.rect(b.pieces[0]).y + b.rect(b.pieces[0]).h / 2} rx="70" ry="50" fill="url(#bb-heat)" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          return <g key={p.id} {...(fixed.has(p.id) ? { id: p.id } : b.piece(p.id))}>{drawPiece(p, r, true)}</g>;
        })}
        <g style={{ pointerEvents: 'none' }}>{bridges}</g>
        {hot && (() => { const r = b.rect(b.pieces[0]); return <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map((i) => <path key={i} d={`M ${r.x + r.w / 2 - 22 + i * 22} ${r.y - 8} q 6 -8 0 -16 t 0 -16`} stroke="#f87171" strokeWidth="3" fill="none" strokeLinecap="round" />)}</g>; })()}
        {bulbs.map((q) => { const k = glowOf(q); if (k < 0.02) return null; const r = b.rect(q);
          return <circle key={'g' + q.id} cx={r.x + r.w / 2} cy={r.y + r.h / 2} r={24 + 46 * k} fill="url(#bb-glow)" opacity={0.25 + 0.75 * k} style={{ pointerEvents: 'none' }} />; })}
        {/* the test switch on the battery's lead */}
        <g id="test" onClick={test} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 84} y={8} width={168} height={46} rx="12" fill={tested ? '#334155' : '#1e293b'} stroke="#64748b" strokeWidth="2" />
          <circle cx={W / 2 - 56} cy={31} r="9" fill={tested ? '#fde047' : '#475569'} stroke="#94a3b8" strokeWidth="1.5" />
          <text x={W / 2 + 10} y={37} textAnchor="middle" fontSize="18" fill="#e2e8f0">{tested ? 'Test: on' : 'Test: off'}</text>
        </g>
        {/* the tray */}
        <rect x={20} y={bottom + 26} width={W - 40} height={H - bottom - 34} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {binKinds.map((k, i) => {
          const s = 0.85, w = parts[k].w * CELL * s, h = CELL * s, x = binX[i], y = bottom + 46, n = b.left(k), r = { x, y, w, h };
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.35}>
            <rect x={x - 12} y={bottom + 32} width={Math.max(w, 70) + 24} height={H - bottom - 46} fill="transparent" />
            {b.picked === k && <rect x={x - 6} y={y - 10} width={w + 16} height={h + 16} rx="8" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            <g transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`}>{drawPiece({ id: 'bin-' + k, kind: k, w: parts[k].w, h: 1, col: 0, row: 0 }, { x, y, w: parts[k].w * CELL, h: CELL })}</g>
            <text x={x + w / 2} y={H - 38} textAnchor="middle" fontSize="16" fill="#cbd5e1">{NAME[k]}</text>
            <text x={x + w / 2} y={H - 18} textAnchor="middle" fontSize="14" fill="#94a3b8">{`${n} left`}</text>
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.9">{drawPiece({ id: 'held', kind: b.held.kind, w: b.held.w / CELL, h: b.held.h / CELL, col: 0, row: 0 }, { x: b.held.x - b.held.w / 2, y: b.held.y - b.held.h / 2, w: b.held.w, h: b.held.h })}</g>}
      </svg>
    </Panel>
  );
}
