// Dissolve race (5-PS1): the same sugar is gone sooner in hotter water, in stirred water, and when it is crushed.
// Two glasses. Glass A is set up already. The child sets up glass B (heat knob, a stirrer to put in or take out, a
// sugar cube or loose sugar) and taps Drop: the same amount of sugar falls into both and each clock stops when its
// sugar is gone. The speed is heat x stirring x form, so two different setups can tie, which is what the later
// problems ask for. Check judges glass B's setup, not the run.
function Display({ params, lumina }) {
  const HEATS = ['cold', 'warm', 'hot'];
  const HEAT = { cold: 1, warm: 2, hot: 4 };
  const fix = (g, d) => ({ heat: HEATS.includes(g?.heat) ? g.heat : d.heat, stir: g?.stir === undefined ? d.stir : g.stir === true, form: g?.form === 'cube' || g?.form === 'loose' ? g.form : d.form });
  const A = fix(params?.a, { heat: 'cold', stir: false, form: 'loose' });
  const startB = fix(params?.b, A);
  const lock = Array.isArray(params?.lock) ? params.lock : [];
  const task = ['faster', 'same', 'fair'].includes(params?.task) ? params.task : 'faster';
  const test = ['heat', 'stir', 'form'].includes(params?.test) ? params.test : 'form';
  const clocks = params?.clocks !== false; // false: the child watches the sugar, with no numbers to match
  const TOTAL = 32;
  const speed = g => HEAT[g.heat] * (g.stir ? 2 : 1) * (g.form === 'loose' ? 2 : 1);

  const [B, setB] = useState(startB);
  const [run, setRun] = useState(null); // sim seconds since Drop, or null
  const [held, setHeld] = useState(null);
  const [spin, setSpin] = useState(0);
  const change = patch => { setB(b => ({ ...b, ...patch })); setRun(null); };

  const timeA = TOTAL / speed(A), timeB = TOTAL / speed(B);
  // With no clocks the race is slower and stops the moment the first glass is empty, so the sugar still left in the
  // other glass stays on screen: the child sees who was first, or two empty glasses for a tie, with no numbers.
  const stopAt = clocks ? Math.max(timeA, timeB) : Math.min(timeA, timeB);
  const shown = run === null ? null : Math.min(run, stopAt);
  const done = run !== null && run >= stopAt;

  useEffect(() => {
    let raf = 0, last = performance.now();
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSpin(s => (s + dt * 7) % 1000);
      setRun(r => (r === null ? r : Math.min(r + dt * (clocks ? 6 : 2.5), 40)));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const sA = speed(A), sB = speed(B);
    const differs = { heat: A.heat !== B.heat, stir: A.stir !== B.stir, form: A.form !== B.form };
    const met = task === 'faster' ? sB > sA
      : task === 'same' ? sB === sA
      : differs[test] && Object.keys(differs).every(k => k === test || !differs[k]);
    lumina.goal(met);
    const say = g => ({ water: g.heat, stirrer: g.stir ? 'in, turning' : 'none', sugar: g.form === 'cube' ? 'one cube' : 'loose grains' });
    lumina.scene({
      glassA: say(A),
      glassB: say(B),
      childCanChangeOnB: ['heat', 'stir', 'form'].filter(k => !lock.includes(k)).map(k => ({ heat: 'the heat knob', stir: 'the stirrer', form: 'cube or loose sugar' }[k])),
      lastDrop: run === null ? 'not dropped since the last change' : !done ? 'the sugar is dissolving' : !clocks ? (timeA === timeB ? 'both glasses were empty at the same moment' : timeA < timeB ? 'glass A was empty first; glass B still has sugar' : 'glass B was empty first; glass A still has sugar') : { glassA: 'gone after ' + Math.round(timeA) + ' seconds', glassB: 'gone after ' + Math.round(timeB) + ' seconds' },
    });
  }, [B, run === null, done]);

  const GX = { A: 270, B: 510 }, WT = 132, FLOOR = 292, HALF = 82;
  const KNOB = { cold: GX.B - 60, warm: GX.B, hot: GX.B + 60 };
  const snapHeat = x => HEATS.reduce((best, h) => (Math.abs(KNOB[h] - x) < Math.abs(KNOB[best] - x) ? h : best), 'cold');
  const inB = p => Math.abs(p.x - GX.B) < HALF + 14 && p.y > 30 && p.y < FLOOR + 14;
  const HOME = { paddle: { x: 80, y: 120 }, cube: { x: 80, y: 248 }, loose: { x: 80, y: 330 } };
  const at = (id, rest) => (held && held.id === id ? held : rest);

  // The bench in Lumina's look: lit glass, water with a surface, real flames, brushed steel, a wooden board.
  const still = { pointerEvents: 'none' };
  const water3 = (x, y, w, h) => h > 0 && <g style={still}>
    <rect x={x} y={y} width={w} height={h} fill={Art.fill.water} opacity="0.5" />
    <rect x={x + w * 0.07} y={y + 2} width={w * 0.09} height={Math.max(0, h - 4)} rx="3" fill="#fff" opacity="0.13" />
    <ellipse cx={x + w / 2} cy={y} rx={w / 2} ry={Math.min(4, h / 2)} fill="#bae6fd" opacity="0.5" />
  </g>;
  const glass3 = d => <g style={still} strokeLinejoin="round" strokeLinecap="round"><path d={d} fill="#bae6fd" fillOpacity="0.06" stroke="#bae6fd" strokeOpacity="0.16" strokeWidth="9" /><path d={d} fill="none" stroke="#dbeafe" strokeWidth="2.6" /></g>;
  const flame3 = (x, y, s, key) => <g key={key} transform={`translate(${x} ${y}) scale(${s || 1})`} style={still}>
    <circle cy="-9" r="19" fill={Art.fill.glow} />
    <path d="M -9 0 Q -13 -10 -4 -17 Q -4 -12 0 -11 Q 3 -17 0 -24 Q 13 -14 9 0 Z" fill="#f97316" stroke="#fdba74" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M -5 0 Q -7 -7 0 -14 Q 7 -7 5 0 Z" fill="#fde047" /><path d="M -5 0 Q 0 -6 5 0 Z" fill="#60a5fa" />
  </g>;
  const steel = (x, y, w, h, rx) => <g style={still}><rect x={x} y={y} width={w} height={h} rx={rx} fill="#475569" /><rect x={x} y={y} width={w} height={h} rx={rx} fill={Art.fill.metal} opacity="0.45" stroke="#e2e8f0" strokeWidth="1.6" /></g>;
  const board = (x, y, w, h) => <g style={still}><rect x={x} y={y} width={w} height={h} rx="3" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.6" /><path d={`M ${x + 14} ${y + h * 0.55} H ${x + w * 0.4} M ${x + w * 0.52} ${y + h * 0.45} H ${x + w - 18}`} stroke="#e0a26a" strokeOpacity="0.35" strokeWidth="1.2" /></g>;
  const cubeShape = (x, y, side) => {
    const d = side * 0.26, l = x - side / 2, r = x + side / 2, t = y - side;
    return <g strokeLinejoin="round" stroke="#ffffff" strokeWidth="1"><path d={`M ${l} ${t} l ${d} ${-d} H ${r + d} L ${r} ${t} Z`} fill="#ffffff" /><path d={`M ${r} ${t} l ${d} ${-d} V ${y - d} L ${r} ${y} Z`} fill="#a9b8cf" /><rect x={l} y={t} width={side} height={side} rx={side * 0.06} fill="#e8eef8" /><g fill="#b6c4da" stroke="none">{[[0.25, 0.3], [0.6, 0.2], [0.75, 0.6], [0.4, 0.7]].map(([a, b], k) => <circle key={k} cx={l + side * a} cy={t + side * b} r={side * 0.045} />)}</g></g>;
  };
  const looseShape = (x, y, r, wide, sway) => Array.from({ length: 12 }).map((_, k) => {
    const a = Math.sin(k * 12.9) * 43758.5, f = a - Math.floor(a);
    return <circle key={k} cx={x + (f - 0.5) * wide + sway * Math.sin(spin + k)} cy={y - 3 - (k % 3) * 5 - sway * 0.6 * (1 + Math.cos(spin * 1.3 + k))} r={r} fill={k % 3 ? '#f8fafc' : '#cbd8ec'} />;
  });
  const paddleShape = (x, turning) => (
    <g>
      <rect x={x - 4} y={WT - 62} width="8" height={FLOOR - WT + 30} rx="4" fill="#cbd5e1" /><rect x={x - 4} y={WT - 62} width="8" height={FLOOR - WT + 30} rx="4" fill={Art.fill.cylinder} stroke="#f1f5f9" strokeWidth="1.2" />
      <rect x={x - 26} y={WT - 74} width="52" height="16" rx="8" fill="#6366f1" /><rect x={x - 26} y={WT - 74} width="52" height="16" rx="8" fill={Art.fill.shade} stroke="#c7d2fe" strokeWidth="1.6" />
      <ellipse cx={x} cy={FLOOR - 40} rx={turning ? 6 + 20 * Math.abs(Math.cos(spin)) : 26} ry="9" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.5" />
    </g>
  );

  const glass = (name, g, time) => {
    const x = GX[name];
    const rem = shown === null ? 1 : Math.max(0, 1 - shown / time);
    const size = Math.cbrt(rem);
    const flames = { cold: 0, warm: 2, hot: 4 }[g.heat];
    const dropped = run !== null;
    const sway = dropped && g.stir && rem > 0 ? 14 : 0;
    return (
      <g key={name}>
        <text x={x - HALF} y="34" fontSize="22" fontWeight="700" fill="#e2e8f0">{name}</text>
        {steel(x - 80, 76, 68, 6, 3)}
        <g opacity={dropped ? 0.4 : 1}>{g.form === 'cube' ? cubeShape(x - 46, 76, 26) : looseShape(x - 46, 76, 3.6, 44, 0)}</g>
        {water3(x - HALF, WT, HALF * 2, FLOOR - WT)}
        {dropped && rem > 0 && (g.form === 'cube' ? cubeShape(x - 46 + sway * Math.sin(spin), FLOOR - 2, 26 * size) : looseShape(x, FLOOR, 3.6 * size, 90, sway))}
        {g.stir && name === 'A' && paddleShape(x, true)}
        {glass3(`M ${x - HALF - 3} 96 L ${x - HALF - 3} ${FLOOR - 8} Q ${x - HALF - 3} ${FLOOR + 3} ${x - HALF + 8} ${FLOOR + 3} L ${x + HALF - 8} ${FLOOR + 3} Q ${x + HALF + 3} ${FLOOR + 3} ${x + HALF + 3} ${FLOOR - 8} L ${x + HALF + 3} 96`)}
        {steel(x - 66, 316, 132, 14, 6)}
        {Array.from({ length: flames }).map((_, i) => {
          const fx = x + (i - (flames - 1) / 2) * 30;
          return flame3(fx, 316, 0.78, i);
        })}
        <text x={x} y="356" textAnchor="middle" fontSize="16" fill="#e2e8f0">{g.heat} water</text>
        {dropped && clocks && <text x={x + HALF} y="34" textAnchor="end" fontSize="20" fill="#fbbf24" fontFamily="monospace">{Math.round(Math.min(run, time))} s</text>}
      </g>
    );
  };

  const canStir = !lock.includes('stir'), canForm = !lock.includes('form'), canHeat = !lock.includes('heat');
  const paddleAt = at('paddle', B.stir ? { x: GX.B, y: 150 } : HOME.paddle);

  return (
    <Panel title="Dissolve Race" caption="Drag the stirrer or a sugar onto glass B and slide the heat knob. Drop puts the same amount of sugar in both glasses.">
      <svg viewBox="0 0 680 420" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width="680" height="420" fill="#0f172a" />
        {board(166, 330, 498, 9)}
        <rect x="16" y="20" width="130" height="384" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect id="glass-b" x={GX.B - HALF} y="96" width={HALF * 2} height={FLOOR - 96} fill="transparent" pointerEvents="none" />
        {glass('A', A, timeA)}
        {glass('B', B, timeB)}
        {!canStir && B.stir && paddleShape(GX.B, true)}

        {canHeat && (
          <g>
            <line x1={KNOB.cold} y1="378" x2={KNOB.hot} y2="378" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            {HEATS.map(h => <circle key={h} cx={KNOB[h]} cy="378" r="4" fill="#64748b" />)}
            <text x={KNOB.cold} y="410" textAnchor="middle" fontSize="14" fill="#cbd5e1">cold</text>
            <text x={KNOB.warm} y="410" textAnchor="middle" fontSize="14" fill="#cbd5e1">warm</text>
            <text x={KNOB.hot} y="410" textAnchor="middle" fontSize="14" fill="#cbd5e1">hot</text>
            <Handle id="heat-knob" x={KNOB[B.heat]} y={378} r={14} color="amber" onDrag={p => { const h = snapHeat(p.x); if (h !== B.heat) change({ heat: h }); }} onDrop={p => { const h = snapHeat(p.x); if (h !== B.heat) change({ heat: h }); }} />
          </g>
        )}

        {canForm && ['cube', 'loose'].map(f => {
          const p = at(f, HOME[f]);
          return (
            <Handle key={f} id={f === 'cube' ? 'sugar-cube' : 'sugar-loose'} x={p.x} y={p.y} r={24} onDrag={q => setHeld({ id: f, x: q.x, y: q.y })}
              onDrop={q => { setHeld(null); if (inB(q) && B.form !== f) change({ form: f }); }}>
              <g>
                <ellipse cx="0" cy="12" rx="34" ry="10" fill="#475569" /><ellipse cx="0" cy="12" rx="34" ry="10" fill={Art.fill.metal} opacity="0.5" stroke="#e2e8f0" strokeWidth="1.6" />
                {f === 'cube' ? cubeShape(0, 10, 26) : looseShape(0, 10, 3.6, 44, 0)}
                <text y="40" textAnchor="middle" fontSize="14" fill="#cbd5e1">{f === 'cube' ? 'cube' : 'loose'}</text>
              </g>
            </Handle>
          );
        })}

        {canStir && (
          <Handle id="paddle" x={paddleAt.x} y={paddleAt.y} r={26} onDrag={q => setHeld({ id: 'paddle', x: q.x, y: q.y })}
            onDrop={q => { setHeld(null); const on = inB(q); if (on !== B.stir) change({ stir: on }); }}>
            {B.stir && !(held && held.id === 'paddle')
              ? <g transform={`translate(${-GX.B} -150)`}>{paddleShape(GX.B, true)}</g>
              : <g>
                  <rect x="-4" y="-50" width="8" height="100" rx="4" fill="#cbd5e1" /><rect x="-4" y="-50" width="8" height="100" rx="4" fill={Art.fill.cylinder} stroke="#f1f5f9" strokeWidth="1.2" />
                  <rect x="-26" y="-62" width="52" height="16" rx="8" fill="#6366f1" /><rect x="-26" y="-62" width="52" height="16" rx="8" fill={Art.fill.shade} stroke="#c7d2fe" strokeWidth="1.6" />
                  <ellipse cx="0" cy="44" rx="26" ry="9" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.5" />
                  <text y="76" textAnchor="middle" fontSize="14" fill="#cbd5e1">stirrer</text>
                </g>}
          </Handle>
        )}

        <g id="drop" onClick={() => setRun(0)} style={{ cursor: 'pointer' }}>
          <rect x="210" y="366" width="120" height="46" rx="12" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="2" />
          <text x="270" y="396" textAnchor="middle" fontSize="18" fontWeight="700" fill="#f0f9ff">Drop</text>
        </g>
      </svg>
    </Panel>
  );
}
