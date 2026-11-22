function Display({ params, lumina }) {
  // Side view of one or two building lots. Each house stands on a concrete footing in the ground. The child drags
  // the footing's right end to make it wider or narrower (in whole squares) and, where piles are allowed, drags the
  // pile down toward the rock. Build sets the house down: each square of footing carries the house's weight shared
  // over all the squares, and a soil square can carry only so much, so the house sinks when weight / squares is more
  // than the soil holds. A pile that reaches the rock carries any house.
  // params.lots: [{ load, soil, start }] (1-2 lots; soil: sand 2, gravel 4, clay 3, mud 1 per square);
  // params.maxW: widest footing in squares; params.concrete: squares of concrete for all lots (0 = plenty);
  // params.piles: allow piles; params.rockDepth: squares down to rock; params.tests: Build taps (0 = no Build);
  // params.want: 'hold' | 'smallest'; params.showNumbers: show weights and what each soil square holds.
  const SOILS = {
    sand: { holds: 2, fill: '#c9a45c', name: 'sand' },
    gravel: { holds: 4, fill: '#8b8178', name: 'gravel' },
    clay: { holds: 3, fill: '#9a5b3a', name: 'clay' },
    mud: { holds: 1, fill: '#5b4636', name: 'mud' },
  };
  const lots = (Array.isArray(params?.lots) && params.lots.length ? params.lots : [{ load: 8, soil: 'sand', start: 1 }]).slice(0, 2);
  const maxW = Number.isInteger(params?.maxW) ? params.maxW : (lots.length > 1 ? 6 : 8);
  const concrete = Number.isInteger(params?.concrete) ? params.concrete : 0;
  const piles = params?.piles === true;
  const rockDepth = Number.isInteger(params?.rockDepth) ? params.rockDepth : 3;
  const tests = Number.isInteger(params?.tests) ? params.tests : -1; // -1 = any number of Builds
  const want = params?.want === 'smallest' ? 'smallest' : 'hold';
  const showNumbers = params?.showNumbers === true;

  const W = 680, H = 540, GROUND = 270;
  const SQ = lots.length > 1 ? 38 : 52;
  const centers = lots.length > 1 ? [175, 505] : [340];

  const [widths, setWidths] = useState(() => lots.map((l) => Math.max(1, Math.min(maxW, l.start || 1))));
  const [depths, setDepths] = useState(() => lots.map(() => 0));
  const [built, setBuilt] = useState(null); // per lot: sink in px after Build
  const [t, setT] = useState(0);
  const [used, setUsed] = useState(0);

  const soilOf = (l) => SOILS[l.soil] || SOILS.sand;
  const reachesRock = (i) => piles && depths[i] >= rockDepth;
  const holds = (i) => reachesRock(i) || lots[i].load / widths[i] <= soilOf(lots[i]).holds + 1e-9;
  const smallest = (i) => Math.ceil(lots[i].load / soilOf(lots[i]).holds);
  const sinkPx = (i) => (holds(i) ? 0 : Math.min(90, 24 + 30 * (lots[i].load / widths[i] / soilOf(lots[i]).holds - 1)));
  const concreteLeft = concrete > 0 ? concrete - widths.reduce((a, b) => a + b, 0) : null;
  const buildsLeft = tests < 0 ? null : Math.max(0, tests - used);

  const changed = () => { setBuilt(null); setT(0); };
  const setWidth = (i, p) => {
    let w = Math.round(((p.x - centers[i]) * 2) / SQ);
    w = Math.max(1, Math.min(maxW, w));
    if (concrete > 0) w = Math.min(w, concrete - widths.reduce((a, b, j) => a + (j === i ? 0 : b), 0));
    setWidths((ws) => ws.map((v, j) => (j === i ? Math.max(1, w) : v)));
    changed();
  };
  const setDepth = (i, p) => {
    const d = Math.max(0, Math.min(rockDepth + 1, Math.round((p.y - GROUND) / SQ)));
    setDepths((ds) => ds.map((v, j) => (j === i ? d : v)));
    changed();
  };
  const build = () => {
    if (buildsLeft === 0) return;
    setUsed((u) => u + 1);
    setBuilt(lots.map((_, i) => sinkPx(i)));
    let s = 0;
    const id = setInterval(() => { s = Math.min(1, s + 0.1); setT(s); if (s >= 1) clearInterval(id); }, 40);
  };

  useEffect(() => {
    const design = lots.every((_, i) => holds(i) && (want !== 'smallest' || reachesRock(i) || widths[i] === smallest(i)));
    // The build is judged, not the test run: a child sure of the build can Check without testing (USER 11-18).
    const met = design && (tests <= 0 || !!built || buildsLeft > 0);
    lumina.goal(met);
    const s = {
      view: 'side view: ' + (lots.length > 1 ? 'two houses' : 'a house') + ' on concrete footings in the ground' + (piles ? ', with piles that can be pushed down toward rock' : ''),
      lots: lots.map((l, i) => {
        const o = { soil: soilOf(l).name, footingSquares: widths[i] };
        if (showNumbers) { o.houseWeight = l.load; o.eachSoilSquareHolds = soilOf(l).holds; }
        if (piles) o.pile = depths[i] === 0 ? 'not pushed down' : (reachesRock(i) ? 'down to the rock' : depths[i] + ' squares down, above the rock');
        if (built) o.afterBuild = built[i] === 0 ? 'the house stayed up' : 'the house sank into the ground';
        return o;
      }),
    };
    if (concreteLeft !== null) s.concreteSquaresLeft = concreteLeft;
    if (buildsLeft !== null) s.buildsLeft = buildsLeft;
    lumina.scene(s);
  }, [widths, depths, built]);

  useEffect(() => {
    if (want === 'smallest' && lots.length === 1 && showNumbers && !piles) {
      const n = smallest(0), l = lots[0], c = soilOf(l).holds;
      const mis = [];
      if (l.load % c !== 0) mis.push({ says: Math.floor(l.load / c), because: 'rounds ' + l.load + ' / ' + c + ' down, so each square carries too much' });
      if (l.load !== n) mis.push({ says: l.load, because: 'gives one square per unit of weight and ignores what the soil holds' });
      lumina.answer(n, mis.slice(0, 2));
    }
  }, []);

  const house = (i, cx, sink) => {
    const l = lots[i];
    const hw = lots.length > 1 ? 150 : 210, hh = lots.length > 1 ? 110 : 140;
    const base = GROUND - 2 + sink;
    const cols = l.load > 12 ? 6 : 4;
    return (
      <g>
        <rect x={cx - hw / 2} y={base - hh} width={hw} height={hh} fill="#334155" stroke="#94a3b8" strokeWidth="2.5" />
        <path d={'M ' + (cx - hw / 2 - 14) + ' ' + (base - hh) + ' L ' + cx + ' ' + (base - hh - 60) + ' L ' + (cx + hw / 2 + 14) + ' ' + (base - hh) + ' Z'} fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" />
        {Array.from({ length: l.load }, (_, k) => (
          <rect key={k} x={cx - (cols * 22) / 2 + (k % cols) * 22 + 2} y={base - 26 - Math.floor(k / cols) * 22} width="18" height="18" rx="3" fill="#64748b" stroke="#94a3b8" strokeWidth="1" />
        ))}
        {showNumbers && (
          <g>
            <rect x={cx - 34} y={base - hh - 46} width="68" height="28" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <text x={cx} y={base - hh - 26} fill="#e2e8f0" fontSize="16" fontWeight="700" textAnchor="middle">{l.load}</text>
          </g>
        )}
      </g>
    );
  };

  return (
    <Panel title="Footing Yard" caption={'Drag the end of a footing to make it wider or narrower.' + (piles ? ' Drag a pile down.' : '') + (tests !== 0 ? ' Tap Build.' : '')}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {lots.map((l, i) => {
          const cx = centers[i], half = lots.length > 1 ? 165 : 340;
          return (
            <g key={'soil' + i}>
              <rect x={cx - half} y={GROUND} width={half * 2} height={H - GROUND} fill={soilOf(l).fill} />
              {piles && <rect x={cx - half} y={GROUND + rockDepth * SQ + 12} width={half * 2} height={H - GROUND - rockDepth * SQ} fill="#6b7280" />}
              {piles && <text x={cx - half + 14} y={GROUND + rockDepth * SQ + 40} fill="#0f172a" fontSize="15" fontWeight="700">rock</text>}
              <rect x={cx - half + 10} y={H - 44} width={showNumbers ? 190 : 84} height="32" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <text x={cx - half + 22} y={H - 22} fill="#e2e8f0" fontSize="15" fontWeight="600">{soilOf(l).name}{showNumbers ? ': ' + soilOf(l).holds + ' per square' : ''}</text>
            </g>
          );
        })}
        {lots.length > 1 && <line x1="340" y1="40" x2="340" y2={H} stroke="#0f172a" strokeWidth="6" />}

        {lots.map((l, i) => {
          const cx = centers[i], w = widths[i];
          const sink = built ? built[i] * t : 0;
          const left = cx - (w * SQ) / 2;
          const pileBottom = GROUND + 22 + depths[i] * SQ;
          return (
            <g key={'lot' + i}>
              {piles && depths[i] > 0 && [left + 10, left + w * SQ - 22].map((px, k) => (
                <rect key={k} x={px} y={GROUND + 20 + sink} width="12" height={depths[i] * SQ + 4} fill="#9ca3af" stroke="#e5e7eb" strokeWidth="1" />
              ))}
              <g transform={'translate(0,' + sink + ')'}>
                {Array.from({ length: w }, (_, k) => (
                  <rect key={k} x={left + k * SQ} y={GROUND} width={SQ} height="22" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
                ))}
                {house(i, cx, 0)}
              </g>
              {Array.from({ length: maxW }, (_, k) => (
                <circle key={k} id={'w-' + i + '-' + (k + 1)} cx={cx + ((k + 1) * SQ) / 2} cy={GROUND + 11} r="1" fill="transparent" pointerEvents="none" />
              ))}
              <Handle id={'edge-' + i} x={left + w * SQ} y={GROUND + 11 + sink} r={20} onDrag={(p) => setWidth(i, p)} onDrop={(p) => setWidth(i, p)}>
                <rect x="-9" y="-20" width="18" height="40" rx="6" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
              </Handle>
              {piles && (
                <g>
                  {Array.from({ length: rockDepth + 2 }, (_, k) => (
                    <circle key={k} id={'d-' + i + '-' + k} cx={cx} cy={GROUND + k * SQ} r="1" fill="transparent" pointerEvents="none" />
                  ))}
                  <Handle id={'pile-' + i} x={cx} y={pileBottom + sink} r={20} onDrag={(p) => setDepth(i, p)} onDrop={(p) => setDepth(i, p)}>
                    <path d="M -14 -8 L 14 -8 L 0 12 Z" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
                  </Handle>
                </g>
              )}
            </g>
          );
        })}

        {concreteLeft !== null && (
          <g>
            <rect x="16" y="14" width="230" height="58" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="30" y="38" fill="#cbd5e1" fontSize="15" fontWeight="600">concrete</text>
            {Array.from({ length: Math.max(0, concreteLeft) }, (_, k) => (
              <rect key={k} x={30 + k * 24} y="46" width="20" height="16" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
            ))}
          </g>
        )}
        {tests !== 0 && (
          <g id="build" onClick={build} style={{ cursor: buildsLeft === 0 ? 'default' : 'pointer' }} opacity={buildsLeft === 0 ? 0.35 : 1}>
            <rect x="556" y="18" width="108" height="48" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="610" y="48" fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">Build</text>
          </g>
        )}
      </svg>
    </Panel>
  );
}
