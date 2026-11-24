// How much dissolves (5-PS1): water takes in only so much of a solid, hot water takes in more sugar than cold, sand
// does not dissolve at all, and sugar comes back out of water that cools. A glass of water on a burner, a tray of
// spoonfuls, a stirring rod and a thermometer. Every grain is simulated: it falls, rests on the bottom, lifts when the
// child stirs, and shrinks while the water still has room for it (faster when stirred, faster when hot). When the
// water is full the grains stop shrinking however long the child stirs; when full water cools, crystals grow back.
// Nothing on screen counts the spoonfuls or says the water is full: the child reads the grains.
function Display({ params, lumina }) {
  const HEATS = ['cold', 'warm', 'hot'];
  const material = ['sugar', 'salt', 'sand'].includes(params?.material) ? params.material : 'sugar';
  const holds = { cold: 3, warm: 4, hot: 5, ...(params?.holds || {}) };
  const startHeat = HEATS.includes(params?.heat) ? params.heat : 'cold';
  const canHeat = params?.canHeat === true;
  const want = Number(params?.want) || 0; // dissolve this many with none left: the child picks the heat
  const backOut = Number(params?.backOut) || 0; // dissolve hot, cool, and this many must come back out
  const MAX = 8, PER = 10;
  const GL = 320, GR = 540, WT = 104, FLOOR = 298;
  const SPEED = { cold: 1, warm: 1.6, hot: 2.3 };

  const [added, setAdded] = useState(0);
  const [heat, setHeat] = useState(startHeat);
  const [stirX, setStirX] = useState(430);
  const [spoon, setSpoon] = useState(null);
  const [bottom, setBottom] = useState('no grains');
  const [peak, setPeak] = useState(0);
  const [stirred, setStirred] = useState(false);
  const [, setTick] = useState(0);
  const grains = useRef([]);
  const dissolved = useRef(0);
  const spoonfuls = useRef(0);
  const stir = useRef(0);
  const dir = useRef(1);
  const heatRef = useRef(startHeat);
  heatRef.current = heat;

  const bottomWord = left => (left < 0.04 ? 'no grains' : left < 0.45 ? 'a few grains' : left < 0.8 ? 'some grains' : 'about ' + Math.round(left) + (Math.round(left) === 1 ? ' spoonful' : ' spoonfuls') + ' of grains');

  useEffect(() => {
    let raf = 0, last = performance.now(), word = 'no grains', top = 0;
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = grains.current, h = heatRef.current;
      stir.current *= Math.pow(0.1, dt);
      const s = Math.min(1, stir.current);
      let room = holds[h] * PER - dissolved.current;
      const rate = 2 * (0.4 + 1.8 * s) * SPEED[h];
      // Spoonfuls dissolve in the order they went in, so what stays is whole spoonfuls, not a thinner scatter of all.
      let first = Infinity;
      for (const p of g) if (p.wet && !p.grow && p.s > 0 && p.sp < first) first = p.sp;
      for (const p of g) {
        p.vy += 520 * dt;
        if (s > 0.05 && p.wet) { p.vy -= s * 1100 * dt * p.k; p.vx += (dir.current * 260 * s + (p.k - 0.5) * 420 * s) * dt; }
        p.vx *= 0.9; p.vy *= p.wet ? 0.96 : 0.99;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < GL + 9) { p.x = GL + 9; p.vx = Math.abs(p.vx); }
        if (p.x > GR - 9) { p.x = GR - 9; p.vx = -Math.abs(p.vx); }
        if (p.y > WT) p.wet = true;
        if (p.wet && p.y < WT + 8) { p.y = WT + 8; p.vy = Math.abs(p.vy) * 0.3; }
        if (p.y > p.rest) { p.y = p.rest; p.vy = 0; }
        if (p.wet && !p.grow && p.s > 0 && room > 0 && p.sp === first) {
          const ds = Math.min(p.s, room, rate * dt * (0.3 + 0.7 * Math.min(1, room / PER)));
          p.s -= ds; dissolved.current += ds; room -= ds;
        }
      }
      if (room < -0.01) {
        // The water cooled and holds less: crystals grow on the bottom until it is back to what it can hold.
        let out = -room, growing = g.filter(p => p.grow && p.s < 1);
        if (growing.length < 4) {
          const p = { x: GL + 20 + Math.random() * (GR - GL - 40), y: FLOOR - 4, vx: 0, vy: 0, s: 0, k: Math.random(), wet: true, grow: true, rest: 0, sp: -1 };
          p.rest = p.y; g.push(p); growing = growing.concat(p);
        }
        for (const p of growing) {
          const ds = Math.min(1 - p.s, out, 0.9 * dt);
          p.s += ds; dissolved.current -= ds; out -= ds;
          if (p.s >= 1) p.grow = false;
        }
      } else for (const p of g) if (p.grow) p.grow = false;
      grains.current = g.filter(p => p.s > 0.002 || p.grow);
      const left = grains.current.reduce((a, p) => a + p.s, 0) / PER;
      const w = bottomWord(left);
      if (w !== word) { word = w; setBottom(w); }
      const t = Math.floor(dissolved.current / PER + 0.03);
      if (t > top) { top = t; setPeak(t); }
      setTick(n => (n + 1) % 1000000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (backOut) return; // shown only: more than one build is right
    if (want) {
      const need = HEATS.find(h => holds[h] >= want) || 'hot';
      lumina.answer(need, need === 'cold' ? [] : [{ says: 'cold', because: 'thought stirring longer makes any water take in more ' + material }], HEATS);
    } else {
      const key = holds[startHeat];
      const mis = key === 0
        ? [{ says: 1, because: 'thought stirring ' + material + ' into water is dissolving it' }]
        : [{ says: key + 1, because: 'counted the spoonful that stayed at the bottom' }];
      if (key > 0 && startHeat !== 'cold' && holds.cold !== key && holds.cold !== key + 1) mis.push({ says: holds.cold, because: 'thought ' + startHeat + ' water takes in the same amount as cold water' });
      lumina.answer(key, mis);
    }
  }, []);

  useEffect(() => {
    // The build is judged: how much went in and how hot the water is. Only the cooling problem needs the world to
    // have run, because "it all dissolved first" is a fact of the glass, not of the controls.
    const met = backOut ? added > 0 && peak >= added && added - holds[heat] >= backOut
      : want ? added === want && holds[heat] >= want
      : added === holds[heat] + 1;
    lumina.goal(met);
    lumina.scene({
      mixingIn: material,
      waterIs: heat,
      burner: canHeat ? 'the knob can be set to cold, warm or hot' : 'no knob: the water stays ' + heat,
      spoonfulsPutIn: added,
      spoonfulsLeftOnTray: MAX - added,
      atTheBottomOfTheGlass: bottom,
      stirredYet: stirred ? 'yes' : 'no',
    });
  }, [added, heat, bottom, peak, stirred]);

  const addSpoonful = x => {
    if (added >= MAX) return;
    const cx = Math.max(GL + 30, Math.min(GR - 30, x));
    for (let k = 0; k < PER; k++) {
      grains.current.push({ x: cx + (Math.random() - 0.5) * 36, y: 70 - Math.random() * 24, vx: (Math.random() - 0.5) * 60, vy: 0, s: 1, k: Math.random(), wet: false, grow: false, rest: FLOOR - 4, sp: spoonfuls.current });
    }
    spoonfuls.current += 1;
    setAdded(a => a + 1);
  };
  const stirTo = p => {
    const x = Math.max(GL + 24, Math.min(GR - 24, p.x));
    const d = x - stirX;
    if (Math.abs(d) > 0.5) { stir.current = Math.min(1.6, stir.current + Math.abs(d) / 45); dir.current = d > 0 ? 1 : -1; if (!stirred && grains.current.length) setStirred(true); }
    setStirX(x);
  };
  const KNOB = { cold: 370, warm: 430, hot: 490 };
  const snapHeat = x => HEATS.reduce((best, h) => (Math.abs(KNOB[h] - x) < Math.abs(KNOB[best] - x) ? h : best), 'cold');

  const LOOK = { sugar: { fill: '#f8fafc', edge: '#cbd5e1' }, salt: { fill: '#e5e7eb', edge: '#9ca3af' }, sand: { fill: '#d6a85c', edge: '#a16207' } }[material];
  const mound = (cx, cy, w, key) => <path key={key} d={`M ${cx - w} ${cy} Q ${cx} ${cy - w * 1.1} ${cx + w} ${cy} Z`} fill={LOOK.fill} stroke={LOOK.edge} strokeWidth="1.5" />;
  const slot = i => ({ x: 70 + (i % 4) * 46, y: 120 + Math.floor(i / 4) * 62 });
  const flames = { cold: 0, warm: 2, hot: 4 }[heat];
  const level = { cold: 0.2, warm: 0.55, hot: 0.92 }[heat];
  const cloudy = material === 'sand' && grains.current.length ? Math.min(0.4, stir.current * 0.4) : 0;
  const sp = spoon || { x: 137, y: 300 };

  return (
    <Panel title="Dissolving Glass" caption={'Drag the spoon to the glass to tip a spoonful in. Drag the rod side to side to stir.' + (canHeat ? ' Slide the knob to heat or cool the water.' : '')}>
      <svg viewBox="0 0 680 410" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="410" fill="#0f172a" />
        <rect x="24" y="30" width="226" height="350" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="137" y="64" textAnchor="middle" fontSize="18" fill="#e2e8f0">{material}</text>
        {Array.from({ length: MAX }).map((_, i) => {
          const q = slot(i);
          return i < MAX - added
            ? <g key={i}><ellipse cx={q.x} cy={q.y + 3} rx="19" ry="6" fill="#334155" stroke="#64748b" strokeWidth="1.5" />{mound(q.x, q.y + 1, 13, 'm')}</g>
            : <ellipse key={i} cx={q.x} cy={q.y + 3} rx="19" ry="6" fill="none" stroke="#475569" strokeWidth="1.5" strokeDasharray="6 5" />;
        })}

        <rect x={GL} y={WT} width={GR - GL} height={FLOOR - WT} fill="#38bdf8" fillOpacity="0.4" />
        {cloudy > 0 && <rect x={GL} y={WT} width={GR - GL} height={FLOOR - WT} fill="#d6a85c" fillOpacity={cloudy} />}
        {(() => {
          // Grains that have settled are drawn as mounds the size of a tray spoonful, one per spoonful's worth.
          const settled = grains.current.reduce((a, p) => a + (p.y >= p.rest - 0.5 ? p.s : 0), 0) / PER;
          let full = Math.floor(settled + 0.1);
          const frac = settled - full;
          const n = full + (frac >= 0.1 ? 1 : 0);
          const gap = Math.min(34, (GR - GL - 50) / Math.max(1, n - 1));
          return Array.from({ length: n }).map((_, i) => mound(430 + (i - (n - 1) / 2) * gap, FLOOR, i < full ? 13 : Math.max(4, 13 * Math.sqrt(frac)), 'floor-' + i));
        })()}
        {grains.current.filter(p => p.y < p.rest - 0.5).map((p, i) => (material === 'sugar'
          ? <circle key={i} cx={p.x} cy={p.y} r={1.5 + 3 * p.s} fill={LOOK.fill} />
          : <rect key={i} x={p.x - (1.2 + 2.6 * p.s)} y={p.y - (1.2 + 2.6 * p.s)} width={2.4 + 5.2 * p.s} height={2.4 + 5.2 * p.s} fill={LOOK.fill} />))}
        <path d={`M ${GL - 3} 50 L ${GL - 3} ${FLOOR - 8} Q ${GL - 3} ${FLOOR + 3} ${GL + 8} ${FLOOR + 3} L ${GR - 8} ${FLOOR + 3} Q ${GR + 3} ${FLOOR + 3} ${GR + 3} ${FLOOR - 8} L ${GR + 3} 50`} fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinejoin="round" />
        <rect id="glass" x={GL} y="50" width={GR - GL} height={FLOOR - 50} fill="transparent" pointerEvents="none" />

        <rect x="346" y="322" width="168" height="16" rx="6" fill="#334155" stroke="#64748b" strokeWidth="2" />
        {Array.from({ length: flames }).map((_, i) => {
          const fx = 430 + (i - (flames - 1) / 2) * 38;
          return <path key={i} d={`M ${fx - 9} 322 Q ${fx - 12} 310 ${fx} 303 Q ${fx + 12} 310 ${fx + 9} 322 Z`} fill="#fb923c" stroke="#fde68a" strokeWidth="1.5" />;
        })}
        {canHeat && (
          <g>
            <line x1={KNOB.cold} y1="366" x2={KNOB.hot} y2="366" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            {HEATS.map(h => <text key={h} x={KNOB[h]} y="400" textAnchor="middle" fontSize="14" fill="#cbd5e1">{h}</text>)}
            <Handle id="heat-knob" x={KNOB[heat]} y={366} r={14} color="amber" onDrag={p => setHeat(snapHeat(p.x))} onDrop={p => setHeat(snapHeat(p.x))} />
          </g>
        )}

        <rect x="590" y="80" width="16" height="200" rx="8" fill="#0b1220" stroke="#94a3b8" strokeWidth="2" />
        <rect x="594" y={276 - 190 * level} width="8" height={190 * level + 6} rx="4" fill="#fb7185" />
        <circle cx="598" cy="290" r="13" fill="#fb7185" stroke="#94a3b8" strokeWidth="2" />
        <text x="598" y="330" textAnchor="middle" fontSize="16" fill="#e2e8f0">{heat}</text>

        <Handle id="stirrer" x={stirX} y={150} r={16} onDrag={stirTo} onDrop={stirTo}>
          <g>
            <rect x="-5" y="-116" width="10" height="244" rx="5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
            <circle cy="-116" r="12" fill="#818cf8" stroke="#e2e8f0" strokeWidth="2" />
          </g>
        </Handle>

        <Handle id="spoon" x={sp.x} y={sp.y} r={22} onDrag={p => setSpoon(p)}
          onDrop={p => { setSpoon(null); if (p.x > GL - 10 && p.x < GR + 10 && p.y > 20 && p.y < FLOOR + 10) addSpoonful(p.x); }}>
          <g>
            <rect x="-62" y="-5" width="50" height="10" rx="5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
            <ellipse cx="6" cy="2" rx="24" ry="11" fill="#64748b" stroke="#64748b" strokeWidth="2" />
            {added < MAX && mound(6, 0, 15, 'on-spoon')}
          </g>
        </Handle>
      </svg>
    </Panel>
  );
}
