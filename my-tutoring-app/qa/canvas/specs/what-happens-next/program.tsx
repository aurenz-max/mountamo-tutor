function Display({ params, lumina }) {
  // What happens next? Three story panels with no words, then a big fourth panel: the last page, with the story's
  // pieces still where they started. The child taps each piece to move it through the places it could end up (the
  // sandwich on the table, on the floor, eaten) and sets the page to what happens next.
  // params.panels: three lists of glyphs. params.last: { scenery: glyphs, pieces: [{ k, name, states: [{ name, glyphs }],
  // want }] }; a state may give hit: [x, y] and hr (panel units) to centre its tap circle on the piece's own glyph. A glyph is { e, x, y, s } (an emoji), { r: colour, x, y, w, h } (a block), { line: colour, x, y, x2, y2 },
  // { crumbs: 1, x, y }, { puddle: colour, x, y, w } or { sack: 1, x, y, s, apples } (an open sack with a hole in its
  // bottom and that many apples showing at its top), in a 200 by 150 panel. params.notes: what each panel shows.
  // Nothing shows whether the page is right: the lesson's Check does that.
  const panels = Array.isArray(params.panels) && params.panels.length === 3 ? params.panels : [[], [], []];
  const last = params.last && typeof params.last === 'object' ? params.last : { scenery: [], pieces: [] };
  const pieces = Array.isArray(last.pieces) ? last.pieces.filter(p => Array.isArray(p.states) && p.states.length) : [];
  const notes = Array.isArray(params.notes) ? params.notes.map(String) : [];

  const [state, setState] = useState(() => Object.fromEntries(pieces.map(p => [p.k, 0])));
  const goalMet = pieces.every(p => p.states[state[p.k]].name === p.want);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      story: notes.map((n, i) => `panel ${i + 1}: ${n}`).join('; ') || 'three panels',
      lastPage: pieces.map(p => `${p.name}: ${p.states[state[p.k]].name}`).join('; '),
    });
  }, [state, goalMet]);

  const tap = k => setState(S => { const p = pieces.find(x => x.k === k); return { ...S, [k]: (S[k] + 1) % p.states.length }; });

  const W = 680, PW = 200, PH = 150, GAP = 20, TY = 16;
  const px = i => (W - (3 * PW + 2 * GAP)) / 2 + i * (PW + GAP);
  const K = 1.6, BX = (W - PW * K) / 2, BY = TY + PH + 22;
  const H = BY + PH * K + 14;
  const glyph = (g, i) => {
    if (g.r) return <rect key={i} x={g.x} y={g.y} width={g.w} height={g.h} fill={g.r} />;
    if (g.line) return <line key={i} x1={g.x} y1={g.y} x2={g.x2} y2={g.y2} stroke={g.line} strokeWidth="2.5" />;
    if (g.crumbs) return <g key={i}>{[[0, 0], [6, 3], [-5, 4], [2, -4]].map(([dx, dy], j) => <circle key={j} cx={g.x + dx} cy={g.y + dy} r="1.8" fill="#d6a85c" />)}</g>;
    if (g.puddle) return <ellipse key={i} cx={g.x} cy={g.y} rx={(g.w || 30) / 2} ry="5" fill={g.puddle} />;
    if (g.sack) return <g key={i} transform={`translate(${g.x} ${g.y}) scale(${g.s || 1})`}>
      {[[-8, -14], [8, -15], [0, -11]].slice(0, g.apples || 0).map(([dx, dy], j) => <Drawn key={j} x={dx} y={dy} textAnchor="middle" dominantBaseline="central" fontSize="17">🍎</Drawn>)}
      <path d="M-15 -9 Q-20 12 -11 17 L11 17 Q20 12 15 -9 Z" fill="#c08a4e" stroke="#7c4a1e" strokeWidth="1.5" />
      <ellipse cx="0" cy="-9" rx="15" ry="3.5" fill={g.apples ? 'none' : '#5b3416'} stroke="#7c4a1e" strokeWidth="1.5" />
      <path d="M-1 18.5 L0 13 L3 14.5 L5 11 L8 13.5 L11 11.5 L12.5 15 L11 18.5 Z" fill="#0f172a" />
      <path d="M2 18.5 L3 15.5 L6 14.5 L9 16 L9.5 18.5 Z" fill="#dc2626" />
      {[[0, 13, -2, 10], [5, 11, 5, 8], [11, 11.5, 13, 9]].map(([x1, y1, x2, y2], j) => <line key={'t' + j} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7c4a1e" strokeWidth="1" />)}
    </g>;
    // The child stands on the ground, or sits on the swing (the only place a child is drawn at 1.5).
    if (g.e === '🧒' || g.e === '👧') { const swing = g.s === 1.5, h = swing ? 62 : 33 * (g.s || 1), foot = g.y + (swing ? 34 : 36); return <Drawn key={i} thing={g.e === '👧' ? 'girl-standing' : swing ? 'child-swinging' : 'child-standing'} x={g.x} y={foot - h * 0.154} textAnchor="middle" fontSize={h / 1.3} transform={g.rot ? `rotate(${g.rot} ${g.x} ${g.y})` : undefined} />; }
    return <Drawn key={i} x={g.e === '🚪' ? Math.max(20, g.x) : g.e === '🏠' || g.e === '☀️' ? Math.min(g.e === '🏠' ? 170 : 182, g.x) : g.x} y={g.e === '☀️' ? Math.max(21, g.y) : g.y} textAnchor="middle" dominantBaseline="central" fontSize={22 * (g.s || 1) * (g.e === '🚪' || g.e === '🏠' || g.e === '☀️' ? 0.9 : 1.15)} transform={g.rot ? `rotate(${g.rot} ${g.x} ${g.y})` : undefined}>{g.e}</Drawn>;
  };
  const frame = (x, y, k, dashed) => <g>
    <rect x={x} y={y} width={PW * k} height={PH * k} rx="10" fill="url(#wnSky)" stroke={dashed ? '#f8fafc' : '#94a3b8'} strokeWidth="2.5" strokeDasharray={dashed ? '9 6' : '0'} />
    <rect x={x + 1} y={y + PH * k * 0.78} width={PW * k - 2} height={PH * k * 0.22 - 1} fill="url(#wnGrass)" />
  </g>;

  return (
    <Panel title="What Happens Next?" caption="Tap a thing in the last picture to move it. Keep tapping to try each place.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="wnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#17457d" /></linearGradient><linearGradient id="wnGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f6b3a" /><stop offset="1" stopColor="#0f3a22" /></linearGradient></defs>
        <rect width={W} height={H} fill="#0f172a" />
        {panels.map((gs, i) => <g key={i}>
          {frame(px(i), TY, 1, false)}
          <g transform={`translate(${px(i)} ${TY})`}>{gs.map(glyph)}</g>
          <text x={px(i) + 12} y={TY + 18} fontSize="13" fill="#e2e8f0">{i + 1}</text>
        </g>)}
        {frame(BX, BY, K, true)}
        <text x={BX + 14} y={BY + 22} fontSize="15" fill="#e2e8f0">4</text>
        <g transform={`translate(${BX} ${BY}) scale(${K})`}>
          {(last.scenery || []).map(glyph)}
          {pieces.map(p => <g key={p.k}>{p.states[state[p.k]].glyphs.map(glyph)}</g>)}
        </g>
        {pieces.map(p => { const st = p.states[state[p.k]], g = st.glyphs[0], h = Array.isArray(st.hit) ? st.hit : [g.x, g.y];
          return <circle key={'hit' + p.k} id={'piece-' + p.k} cx={BX + h[0] * K} cy={BY + h[1] * K} r={Math.max(24, (Number(st.hr) || 14) * K)} fill="transparent" onClick={() => tap(p.k)} style={{ cursor: 'pointer' }} />; })}
      </svg>
    </Panel>
  );
}
