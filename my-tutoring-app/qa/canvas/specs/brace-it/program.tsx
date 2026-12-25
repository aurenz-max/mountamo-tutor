function Display({ params, lumina }) {
  // Frames of sticks joined by pins stand on the ground. The child adds a stick between two pins (tap one pin, then
  // another pin of the same frame) and taps a stick to take it off. Push drops a heavy block on every frame: a frame
  // that can change shape squishes, a frame that cannot holds. Code works out which by the frame's own geometry: it
  // pins the frame's bottom two joints and looks for any way the other joints can move without changing a stick's
  // length (the null space of the stick-length equations). No such motion means the frame is rigid.
  // params.frames: list of shape names ('triangle', 'square', 'pentagon', 'hexagon', 'tower2', 'tower3');
  // params.sticks: sticks in the pile; params.test: false hides Push (the child decides with no test).
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );
  // A length of timber from (x1, y1) to (x2, y2), w thick, with its grain.
  const timber = (x1, y1, x2, y2, w, key) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return (
      <g key={key} transform={`translate(${x1} ${y1}) rotate(${a})`} style={{ pointerEvents: 'none' }}>
        <rect x={-w / 3} y={-w / 2} width={L + w * 0.66} height={w} rx={w * 0.22} fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.6" />
        <path d={`M ${w * 0.2} ${-w * 0.14} H ${L * 0.6} M ${L * 0.3} ${w * 0.16} H ${L - w * 0.2}`} stroke="#4e270b" strokeWidth={Math.max(0.8, w * 0.09)} strokeLinecap="round" />
        <path d={`M 0 ${-w * 0.32} H ${L}`} stroke="#ffd9a8" strokeOpacity="0.45" strokeWidth={Math.max(0.8, w * 0.1)} strokeLinecap="round" />
      </g>
    );
  };

  const names = Array.isArray(params?.frames) && params.frames.length ? params.frames.slice(0, 3) : ['square'];
  const pile = Number.isInteger(params?.sticks) ? params.sticks : 3;
  const test = params?.test !== false;

  const W = 680, H = 500, GROUND = 440;
  // The frames stand as big as the yard allows: width and height of each shape in units of S.
  const UNITS = { triangle: [1, 0.9], square: [1, 1], pentagon: [1.4, 1.3], hexagon: [1.6, 1.3], tower2: [0.9, 1.8], tower3: [0.8, 2.4] };
  const units = names.map((n) => UNITS[n] || UNITS.square);
  const S = Math.min((test ? 290 : 330) / Math.max(...units.map((u) => u[1])), ...units.map((u) => (0.72 * W / names.length) / u[0]));
  const SHAPES = {
    triangle: { pts: [[0, 0], [S, 0], [S / 2, S * 0.9]] },
    square: { pts: [[0, 0], [S, 0], [S, S], [0, S]] },
    pentagon: { pts: [[0, 0], [S, 0], [S * 1.2, S * 0.75], [S / 2, S * 1.3], [-S * 0.2, S * 0.75]] },
    hexagon: { pts: [[0, 0], [S * 0.8, 0], [S * 1.2, S * 0.65], [S * 0.8, S * 1.3], [0, S * 1.3], [-S * 0.4, S * 0.65]] },
    tower2: { pts: [[0, 0], [S * 0.9, 0], [S * 0.9, S * 0.9], [0, S * 0.9], [S * 0.9, S * 1.8], [0, S * 1.8]], sides: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 3]] },
    tower3: { pts: [[0, 0], [S * 0.8, 0], [S * 0.8, S * 0.8], [0, S * 0.8], [S * 0.8, S * 1.6], [0, S * 1.6], [S * 0.8, S * 2.4], [0, S * 2.4]], sides: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 3], [4, 6], [6, 7], [7, 5]] },
  };
  const ring = (n) => Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);

  // Frames laid side by side on the ground, in screen coordinates (y down).
  const frames = names.map((name, f) => {
    const shape = SHAPES[name] || SHAPES.square;
    const xs = shape.pts.map((p) => p[0]);
    const width = Math.max(...xs) - Math.min(...xs);
    const slot = W / names.length;
    const left = slot * f + slot / 2 - width / 2 - Math.min(...xs);
    return {
      name,
      pts: shape.pts.map(([x, y]) => ({ x: left + x, y: GROUND - y })),
      sides: shape.sides || ring(shape.pts.length),
    };
  });

  const [braces, setBraces] = useState(() => frames.map(() => []));
  const [picked, setPicked] = useState(null); // { f, i }
  const [result, setResult] = useState(null); // per frame: 'held' | 'squished'
  const [t, setT] = useState(0);

  const used = braces.reduce((n, b) => n + b.length, 0);
  const left = pile - used;

  // Ways the frame can move with its bottom two joints pinned and every stick's length kept.
  const flex = (fr, br) => {
    const n = fr.pts.length;
    const edges = fr.sides.concat(br);
    const rows = edges.map(([a, b]) => {
      const r = new Array(2 * n).fill(0);
      const dx = fr.pts[a].x - fr.pts[b].x, dy = fr.pts[a].y - fr.pts[b].y;
      r[2 * a] = dx; r[2 * a + 1] = dy; r[2 * b] = -dx; r[2 * b + 1] = -dy;
      return r;
    });
    const order = fr.pts.map((p, i) => i).sort((a, b) => fr.pts[b].y - fr.pts[a].y || fr.pts[a].x - fr.pts[b].x);
    order.slice(0, 2).forEach((j) => [0, 1].forEach((k) => { const r = new Array(2 * n).fill(0); r[2 * j + k] = 1; rows.push(r); }));
    const m = rows.map((r) => r.slice());
    const pivots = [];
    let row = 0;
    for (let c = 0; c < 2 * n && row < m.length; c++) {
      let best = row;
      for (let r = row; r < m.length; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
      if (Math.abs(m[best][c]) < 1e-6) continue;
      [m[row], m[best]] = [m[best], m[row]];
      const p = m[row][c];
      for (let k = 0; k < 2 * n; k++) m[row][k] /= p;
      for (let r = 0; r < m.length; r++) if (r !== row && Math.abs(m[r][c]) > 1e-12) { const q = m[r][c]; for (let k = 0; k < 2 * n; k++) m[r][k] -= q * m[row][k]; }
      pivots.push(c);
      row++;
    }
    const free = [];
    for (let c = 0; c < 2 * n; c++) if (!pivots.includes(c)) free.push(c);
    if (!free.length) return null;
    // Sum the free directions so every loose part moves, then scale to a lean that suits the frame's size.
    const v = new Array(2 * n).fill(0);
    free.forEach((fc) => { v[fc] += 1; pivots.forEach((pc, r) => { v[pc] -= m[r][fc]; }); });
    const big = Math.max(...v.map(Math.abs)) || 1;
    return v.map((x) => (x / big) * S * 0.31);
  };

  const rigid = frames.map((fr, f) => flex(fr, braces[f]) === null);

  const tap = (f, i) => {
    setResult(null); setT(0);
    if (!picked || picked.f !== f) { setPicked({ f, i }); return; }
    if (picked.i === i) { setPicked(null); return; }
    if (left > 0) setBraces((bs) => bs.map((b, k) => (k === f ? b.concat([[picked.i, i]]) : b)));
    setPicked(null);
  };
  const unbrace = (f, k) => { setResult(null); setT(0); setBraces((bs) => bs.map((b, j) => (j === f ? b.filter((_, x) => x !== k) : b))); };

  const push = () => {
    setPicked(null);
    setResult(frames.map((fr, f) => (rigid[f] ? 'held' : 'squished')));
    let s = 0;
    const id = setInterval(() => { s = Math.min(1, s + 0.1); setT(s); if (s >= 1) clearInterval(id); }, 40);
  };

  useEffect(() => {
    // The build is judged, not the push: a child sure of the frames can Check without testing.
    lumina.goal(rigid.every(Boolean));
    const s = {
      view: 'frames of sticks joined by pins standing on the ground' + (test ? ', a Push button that drops a heavy block on every frame' : ''),
      frames: frames.map((fr, f) => ({
        shape: { triangle: 'triangle', square: 'square', pentagon: 'five-sided', hexagon: 'six-sided', tower2: 'tower of 2 squares', tower3: 'tower of 3 squares' }[fr.name] || fr.name,
        pins: fr.pts.length,
        sides: fr.sides.length,
        addedSticks: braces[f].map(([a, b]) => 'pin ' + (a + 1) + ' to pin ' + (b + 1)),
        lastPush: result ? (result[f] === 'held' ? 'kept its shape' : 'squished over') : 'not pushed since the last change',
      })),
      sticksLeftInPile: left,
    };
    lumina.scene(s);
  }, [braces, result]);

  const shown = (fr, f) => {
    if (!result || result[f] !== 'squished') return fr.pts;
    const v = flex(fr, braces[f]);
    if (!v) return fr.pts;
    const k = t;
    // Lean the loose joints sideways the way the flex goes, mostly to the right.
    const sign = v.reduce((a, x, i) => a + (i % 2 === 0 ? x : 0), 0) >= 0 ? 1 : -1;
    return fr.pts.map((p, i) => ({ x: p.x + sign * v[2 * i] * k, y: p.y + sign * v[2 * i + 1] * k }));
  };

  // True when pins a-b lie on one line with a side or an earlier stick and overlap it (a doubled side, or a stick along
  // a tower's edge through a middle pin).
  const alongLine = (fr, earlier, a, b) => {
    const p = fr.pts, A = p[a], B = p[b], dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy || 1;
    const cross = (q) => Math.abs(dx * (q.y - A.y) - dy * (q.x - A.x)) / Math.sqrt(L2);
    const along = (q) => (dx * (q.x - A.x) + dy * (q.y - A.y)) / L2;
    return fr.sides.concat(earlier).some(([c, d]) => {
      const C = p[c], D = p[d];
      if (cross(C) > 0.5 || cross(D) > 0.5) return false;
      const lo = Math.min(along(C), along(D)), hi = Math.max(along(C), along(D));
      return hi > 0.01 && lo < 0.99;
    });
  };
  const stick = (a, b, color, w, key, extra) => <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} strokeLinecap="round" {...extra} />;

  return (
    <Panel title="Frame Yard" caption={'Tap a pin, then another pin, to add a stick. Tap a stick to take it off.' + (test ? ' Tap Push.' : '')}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs />
        {night(W, H, GROUND)}
        {earth(0, GROUND, W, H - GROUND)}

        <rect x="18" y="16" width="250" height="64" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="34" y="54" fill="#cbd5e1" fontSize="18" fontWeight="600">sticks</text>
        {Array.from({ length: Math.max(0, left) }, (_, k) => (
          timber(106 + k * 36, 64, 128 + k * 36, 34, 11, k)
        ))}

        {test && (
          <g id="push" onClick={push} style={{ cursor: 'pointer' }}>
            <rect x="552" y="22" width="108" height="48" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="606" y="52" fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">Push</text>
          </g>
        )}

        {frames.map((fr, f) => {
          const P = shown(fr, f);
          const top = Math.min(...P.map((p) => p.y));
          const topPts = P.filter((p) => p.y <= top + 1);
          const cx = topPts.reduce((a, p) => a + p.x, 0) / topPts.length;
          const dropY = result ? top - 12 - (1 - t) * 60 : null;
          return (
            <g key={f} id={'frame-' + f}>
              {fr.sides.map(([a, b], k) => timber(P[a].x, P[a].y, P[b].x, P[b].y, 16, 's' + k))}
              {braces[f].map(([a, b], k) => {
                // A stick laid along a side (or over an earlier stick) is drawn beside it, away from the frame's middle,
                // so the child sees a spent stick and can tap it off, not a highlighted side.
                const on = alongLine(fr, braces[f].slice(0, k), a, b);
                let A = P[a], B = P[b];
                if (on) {
                  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
                  let nx = -dy / L, ny = dx / L;
                  const mx = P.reduce((s, q) => s + q.x, 0) / P.length, my = P.reduce((s, q) => s + q.y, 0) / P.length;
                  if (nx * ((A.x + B.x) / 2 - mx) + ny * ((A.y + B.y) / 2 - my) < 0) { nx = -nx; ny = -ny; }
                  A = { x: A.x + nx * 20, y: A.y + ny * 20 }; B = { x: B.x + nx * 20, y: B.y + ny * 20 };
                }
                return (
                  <g key={'b' + k} id={'brace-' + f + '-' + k} onClick={() => unbrace(f, k)} style={{ cursor: 'pointer' }}>
                    {stick(A, B, 'transparent', 44, 'hit')}
                    {on && stick(P[a], A, '#d97706', 4, 'ta')}
                    {on && stick(P[b], B, '#d97706', 4, 'tb')}
                    {timber(A.x, A.y, B.x, B.y, 13, 'line')}
                  </g>
                );
              })}
              {P.map((p, i) => {
                const on = picked && picked.f === f && picked.i === i;
                return (
                  <g key={i} id={'j-' + f + '-' + i} onClick={() => tap(f, i)} style={{ cursor: 'pointer' }}>
                    <circle cx={p.x} cy={p.y} r="28" fill="transparent" />
                    <circle cx={p.x} cy={p.y} r={on ? 18 : 14} fill={on ? '#22d3ee' : Art.fill.metal} stroke={on ? '#0f172a' : '#f1f5f9'} strokeWidth="1.8" />{on ? null : <circle cx={p.x} cy={p.y} r="4.5" fill="#1e293b" />}
                  </g>
                );
              })}
              {dropY !== null && (
                <g>
                  {paint('#475569', <rect x={cx - 50} y={dropY - 48} width="100" height="48" rx="8" />)}
                  <text x={cx} y={dropY - 17} fill="#f8fafc" fontSize="20" fontWeight="700" textAnchor="middle">heavy</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}
