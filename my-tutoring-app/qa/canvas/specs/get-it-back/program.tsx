// Get it back (5-PS1, 2-PS1): a mixture can be taken apart by what each part does. A jar holds a mix of sand, salt,
// iron filings and water (params.mix). The child drags the jar to a paper filter (grains stay in the paper, water and
// whatever is dissolved in it runs through into the beaker) or onto a burner (the water boils away and leaves what was
// in it), drags a magnet to the jar or the filter (it lifts only the iron), and on later problems pours water into a
// dry mix so the salt dissolves and can pass the filter. Each container is a set of what is in it, and every action
// moves parts between sets by rule, so a wrong order gives a real result: boil first and the sand and salt dry
// together. Dissolved salt is never drawn: the child sees it again only when the water is boiled away.
function Display({ params, lumina }) {
  const SOLIDS = ['sand', 'salt', 'iron'];
  const mix = Array.isArray(params?.mix) ? params.mix : ['sand', 'water'];
  const get = Array.isArray(params?.get) ? params.get : ['sand', 'water'];
  const hasJug = params?.jug === true;
  const usesMagnet = params?.magnet === true || mix.includes('iron');
  const none = () => ({ sand: false, salt: false, iron: false, water: false });
  const start = () => { const c = none(); mix.forEach(m => { c[m] = true; }); return c; };

  const [C, setC] = useState(() => ({ jar: start(), paper: none(), beaker: none(), magnet: none() }));
  const [onBurner, setOnBurner] = useState(null);
  const [boil, setBoil] = useState(null); // { who, t }
  const [pour, setPour] = useState(0); // seconds of stream left
  const [held, setHeld] = useState(null);
  const [clock, setClock] = useState(0);

  useEffect(() => {
    let raf = 0, last = performance.now();
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setClock(c => (c + dt) % 1000);
      setPour(p => (p > 0 ? Math.max(0, p - dt) : p));
      setBoil(b => (b ? { ...b, t: b.t + dt / 1.6 } : b));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    if (boil && boil.t >= 1) {
      setC(c => ({ ...c, [boil.who]: { ...c[boil.who], water: false } }));
      setBoil(null);
    }
  }, [boil]);

  const looks = c => {
    const dry = SOLIDS.filter(s => c[s] && !(s === 'salt' && c.water)).map(s => (s === 'iron' ? 'iron filings' : s === 'salt' ? 'white salt crystals' : 'sand'));
    if (c.water) return 'clear liquid' + (dry.length ? ' with ' + dry.join(' and ') + ' at the bottom' : '');
    return dry.length ? dry.join(' and ') + (dry.length > 1 ? ' mixed together' : '') + ', dry' : 'empty';
  };

  useEffect(() => {
    const all = [C.jar, C.paper, C.beaker, C.magnet];
    const alone = t => all.some(c => (t === 'water' ? c.water && !c.sand && !c.iron : c[t] && !c.water && SOLIDS.every(s => s === t || !c[s])));
    lumina.goal(get.every(alone));
    lumina.scene({
      jarLabel: mix.map(m => (m === 'iron' ? 'iron filings' : m)).join(' + '),
      jar: looks(C.jar) + (onBurner === 'jar' ? ', on the burner' : ''),
      filterPaper: looks(C.paper),
      beakerUnderFilter: looks(C.beaker) + (onBurner === 'beaker' ? ', on the burner' : ''),
      ...(usesMagnet ? { magnet: C.magnet.iron ? 'iron filings stuck to it' : 'nothing on it' } : {}),
      ...(hasJug ? { waterJug: 'on the shelf' } : {}),
      boilingNow: boil ? 'the ' + boil.who + ' is boiling' : 'nothing',
    });
  }, [C, onBurner, !!boil]);

  const HOME = { jar: { x: 110, y: 290 }, beaker: { x: 330, y: 330 }, magnet: { x: 80, y: 70 }, jug: { x: 200, y: 74 } };
  const BURN = { x: 560, y: 268 }, FUNNEL = { x: 330, y: 170 };
  const rest = id => (onBurner === id ? { x: BURN.x, y: id === 'jar' ? 260 : 282 } : HOME[id]);
  const at = id => (held && held.id === id ? held : rest(id));
  const near = (p, q, rx, ry) => Math.abs(p.x - q.x) < rx && Math.abs(p.y - q.y) < ry;
  const drag = id => q => setHeld({ id, x: q.x, y: q.y });
  const heat = (who, c) => { setOnBurner(who); if (c.water) setBoil({ who, t: 0 }); };

  const dropVessel = who => q => {
    setHeld(null);
    if (boil) return;
    const c = C[who];
    if (who === 'jar' && near(q, FUNNEL, 80, 90)) {
      if (onBurner === 'jar') setOnBurner(null);
      if (!SOLIDS.some(s => c[s]) && !c.water) return;
      if (c.water) setPour(0.9);
      setC(o => {
        const paper = { ...o.paper }, beaker = { ...o.beaker };
        if (c.water) { paper.sand = paper.sand || c.sand; paper.iron = paper.iron || c.iron; beaker.water = true; beaker.salt = beaker.salt || c.salt || paper.salt; paper.salt = false; }
        else SOLIDS.forEach(s => { paper[s] = paper[s] || c[s]; });
        return { ...o, jar: none(), paper, beaker };
      });
    } else if (near(q, BURN, 90, 110)) heat(who, c);
    else if (onBurner === who) setOnBurner(null);
  };
  const dropMagnet = q => {
    setHeld(null);
    const from = near(q, at('jar'), 70, 90) ? 'jar' : near(q, FUNNEL, 70, 70) ? 'paper' : null;
    if (from && C[from].iron) setC(o => ({ ...o, [from]: { ...o[from], iron: false }, magnet: { ...o.magnet, iron: true } }));
  };
  const dropJug = q => {
    setHeld(null);
    if (boil || !near(q, at('jar'), 70, 100) || C.jar.water) return;
    setC(o => ({ ...o, jar: { ...o.jar, water: true } }));
    if (onBurner === 'jar') setBoil({ who: 'jar', t: 0 });
  };

  const rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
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
  const bits = (c, w, baseY, key) => {
    const out = [];
    const kinds = SOLIDS.filter(s => c[s] && !(s === 'salt' && c.water));
    kinds.forEach((s, si) => {
      for (let k = 0; k < 14; k++) {
        const x = (rnd(si + 1, k) - 0.5) * w, y = baseY - 3 - rnd(k, si + 7) * (8 + kinds.length * 5);
        out.push(s === 'sand' ? <circle key={key + s + k} cx={x} cy={y} r="3.2" fill={k % 3 ? '#d6a85c' : '#f3cf8e'} />
          : s === 'salt' ? <rect key={key + s + k} x={x - 3} y={y - 3} width="6" height="6" fill="#f8fafc" />
          : <rect key={key + s + k} x={x - 4} y={y - 1.5} width="10" height="4" fill="#9ca3af" stroke="#f1f5f9" strokeWidth="1" transform={`rotate(${rnd(k, 3) * 180} ${x} ${y})`} />);
      }
    });
    return out;
  };
  const vessel = (who, w, h) => {
    const c = C[who];
    const boiling = boil && boil.who === who;
    const level = c.water ? (boiling ? 1 - boil.t : 1) * h * 0.62 : 0;
    return (
      <g>
        <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} fill="transparent" />
        {water3(-w / 2, h / 2 - level, w, level)}
        {boiling && [0, 1, 2, 3].map(k => <circle key={k} cx={(rnd(k, 5) - 0.5) * (w - 16)} cy={h / 2 - 6 - ((clock * 60 + k * 17) % Math.max(8, level))} r="3" fill="none" stroke="#e0f2fe" strokeWidth="1.5" />)}
        {boiling && [-18, 0, 18].map(k => <path key={k} d={`M ${k} ${-h / 2 - 6} q 8 -10 0 -20 q -8 -10 0 -20`} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" opacity={0.4 + 0.4 * Math.abs(Math.sin(clock * 4 + k))} />)}
        {bits(c, w - 18, h / 2, who)}
        {glass3(`M ${-w / 2 - 2} ${-h / 2} L ${-w / 2 - 2} ${h / 2 - 8} Q ${-w / 2 - 2} ${h / 2 + 2} ${-w / 2 + 8} ${h / 2 + 2} L ${w / 2 - 8} ${h / 2 + 2} Q ${w / 2 + 2} ${h / 2 + 2} ${w / 2 + 2} ${h / 2 - 8} L ${w / 2 + 2} ${-h / 2}`)}
      </g>
    );
  };
  const j = at('jar'), b = at('beaker'), m = at('magnet'), g = at('jug');
  const label = mix.map(x => (x === 'iron' ? 'iron filings' : x)).join(' + ');

  return (
    <Panel title="Separation Bench" caption={'Drag the jar to the filter or the burner. The beaker can go on the burner too.' + (usesMagnet ? ' Drag the magnet to the jar or the filter.' : '') + (hasJug ? ' Drag the water jug to the jar to pour water in.' : '')}>
      <svg viewBox="0 0 680 430" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width="680" height="430" fill="#0f172a" />
        {(usesMagnet || hasJug) && <rect x="20" y="24" width={hasJug ? 250 : 130} height="110" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />}
        {board(24, 380, 632, 11)}
        {mix.every(x => C.jar[x]) && !held && onBurner !== 'jar' && <text x="110" y="414" textAnchor="middle" fontSize="15" fill="#e2e8f0">{label}</text>}

        <text x={FUNNEL.x} y="96" textAnchor="middle" fontSize="15" fill="#cbd5e1">paper filter</text>
        {steel(FUNNEL.x + 48, 374, 48, 6, 3)}
        <rect x={FUNNEL.x + 70} y="106" width="8" height="270" rx="4" fill="#94a3b8" /><rect x={FUNNEL.x + 70} y="106" width="8" height="270" rx="4" fill={Art.fill.cylinder} stroke="#e2e8f0" strokeWidth="1.2" />
        {steel(FUNNEL.x + 28, 146, 46, 8, 4)}{steel(FUNNEL.x + 66, 141, 16, 18, 4)}
        {glass3(`M ${FUNNEL.x - 54} 118 L ${FUNNEL.x + 54} 118 L ${FUNNEL.x + 7} 196 L ${FUNNEL.x + 7} 230 L ${FUNNEL.x - 7} 230 L ${FUNNEL.x - 7} 196 Z`)}
        <path d={`M ${FUNNEL.x - 44} 124 L ${FUNNEL.x + 44} 124 L ${FUNNEL.x} 192 Z`} fill="#f8fafc" fillOpacity="0.3" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={`M ${FUNNEL.x} 192 L ${FUNNEL.x - 22} 124 M ${FUNNEL.x} 192 L ${FUNNEL.x} 124 M ${FUNNEL.x} 192 L ${FUNNEL.x + 22} 124`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.2" fill="none" />
        <g transform={`translate(${FUNNEL.x} 0)`}>{bits(C.paper, 34, 176, 'paper')}</g>
        <rect id="funnel" x={FUNNEL.x - 54} y="118" width="108" height="80" fill="transparent" pointerEvents="none" />
        {pour > 0 && <line x1={FUNNEL.x} y1="230" x2={FUNNEL.x} y2={HOME.beaker.y + 40} stroke="#38bdf8" strokeWidth="5" strokeOpacity="0.7" strokeDasharray="10 6" strokeDashoffset={-clock * 120} />}

        <text x={BURN.x} y="414" textAnchor="middle" fontSize="15" fill="#cbd5e1">burner</text>
        {steel(BURN.x - 76, 352, 152, 27, 8)}<circle cx={BURN.x} cy="366" r="6" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1.5" /><line x1={BURN.x} y1="366" x2={BURN.x + 3} y2="362" stroke="#fdba74" strokeWidth="2" strokeLinecap="round" />
        {[0, 1, 2, 3].map(i => { const fx = BURN.x + (i - 1.5) * 32; return flame3(fx, 352, 0.85, i); })}
        <rect id="burner" x={BURN.x - 76} y="210" width="152" height="140" rx="10" fill="none" stroke={onBurner ? 'none' : '#475569'} strokeWidth="2" strokeDasharray="6 5" pointerEvents="none" />

        <Handle id="beaker" x={b.x} y={b.y} r={30} onDrag={drag('beaker')} onDrop={dropVessel('beaker')}>{vessel('beaker', 100, 90)}</Handle>
        <Handle id="jar" x={j.x} y={j.y} r={30} onDrag={drag('jar')} onDrop={dropVessel('jar')}>{vessel('jar', 110, 130)}</Handle>

        {usesMagnet && (
          <Handle id="magnet" x={m.x} y={m.y} r={26} onDrag={drag('magnet')} onDrop={dropMagnet}>
            <g>
              <path d="M -24 -22 L -24 6 A 24 24 0 0 0 24 6 L 24 -22 L 10 -22 L 10 6 A 10 10 0 0 1 -10 6 L -10 -22 Z" fill="#dc2626" /><path d="M -24 -22 L -24 6 A 24 24 0 0 0 24 6 L 24 -22 L 10 -22 L 10 6 A 10 10 0 0 1 -10 6 L -10 -22 Z" fill={Art.fill.shade} stroke="#fca5a5" strokeWidth="1.8" strokeLinejoin="round" /><path d="M -19 -10 V 6 A 19 19 0 0 0 -8 23" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
              <rect x="-24" y="-22" width="14" height="11" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
              <rect x="10" y="-22" width="14" height="11" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
              {C.magnet.iron && Array.from({ length: 12 }).map((_, k) => <rect key={k} x={(k < 6 ? -24 : 10) + rnd(k, 2) * 10} y={-34 + rnd(k, 9) * 10} width="10" height="4" fill="#9ca3af" stroke="#f1f5f9" strokeWidth="1" transform={`rotate(${rnd(k, 4) * 180} ${(k < 6 ? -20 : 14) + rnd(k, 2) * 10} ${-32 + rnd(k, 9) * 10})`} />)}
              <text y="46" textAnchor="middle" fontSize="14" fill="#cbd5e1">magnet</text>
            </g>
          </Handle>
        )}
        {hasJug && (
          <Handle id="jug" x={g.x} y={g.y} r={26} onDrag={drag('jug')} onDrop={dropJug}>
            <g>
              <path d="M 21 -20 q 18 0 16 18 q -2 14 -18 12" fill="none" stroke="#bae6fd" strokeOpacity="0.25" strokeWidth="8" /><path d="M 21 -20 q 18 0 16 18 q -2 14 -18 12" fill="none" stroke="#dbeafe" strokeWidth="3.4" />
              <path d="M -20 -8 L 20 -8 L 18 24 L -18 24 Z" fill={Art.fill.water} opacity="0.75" /><ellipse cy="-8" rx="20" ry="3.4" fill="#bae6fd" opacity="0.7" />
              {glass3('M -28 -34 L -21 -28 L -18 26 L 18 26 L 22 -30 L -23 -30')}
              <text y="42" textAnchor="middle" fontSize="14" fill="#cbd5e1">water</text>
            </g>
          </Handle>
        )}
      </svg>
    </Panel>
  );
}
