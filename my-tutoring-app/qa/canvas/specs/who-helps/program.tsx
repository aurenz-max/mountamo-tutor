function Display({ params, lumina }) {
  // A small town of road tiles (rows 1 and 3, columns 1, 3 and 5) and lots: helpers' buildings, houses and a tree.
  // Houses with a problem show it. The child taps a building to send its helper, taps a tool for that helper, draws the
  // helper's way along the roads (tap or slide over road tiles, starting next to the building), and taps the house to
  // arrive. Tapping the building again starts that helper over.
  // params.problems: [{ at: 'r-c', sign, word, needs: [[helper, tool], ...], order }] (order: the helpers must arrive in
  // that order). params.tools: tools on the shelf. params.toolGiven: helpers start with their own tool.
  // params.closed: road tiles closed with a barrier.
  // Nothing shows whether a helper is the right one: the lesson's Check does that.
  const COLS = 7, ROWS = 5;
  const isRoad = (r, c) => r === 1 || r === 3 || c === 1 || c === 3 || c === 5;
  const HELP = {
    '0-0': { kind: 'fire', b: '🚒', p: '🧑‍🚒', w: 'firefighter', own: 'hose', place: 'fire station' },
    '0-2': { kind: 'doctor', b: '🏥', p: '🧑‍⚕️', w: 'doctor', own: 'bandage', place: 'clinic' },
    '0-4': { kind: 'post', b: '🏤', p: '🧑‍💼', w: 'mail carrier', own: 'letter', place: 'post office' },
    '2-0': { kind: 'plumber', b: '🧰', p: '🧑‍🔧', w: 'plumber', own: 'wrench', place: 'repair yard' },
    '4-0': { kind: 'vet', b: '🐶', p: '👩‍⚕️', w: 'vet', own: 'bandage', place: 'animal clinic' },
  };
  const LOT = { '0-6': '🏠', '2-2': '🏠', '2-4': '🏡', '2-6': '🌳', '4-2': '🏡', '4-4': '🌲', '4-6': '🏠' };
  const TOOL = { hose: '🧯', bandage: '🩹', wrench: '🔧', letter: '✉️', ladder: '🪜' };
  const problems = (Array.isArray(params.problems) && params.problems.length ? params.problems : [{ at: '2-2', sign: '🔥', word: 'smoke', needs: [['fire', 'hose']] }]);
  const tools = (Array.isArray(params.tools) ? params.tools : []).filter(t => TOOL[t]);
  const toolGiven = !!params.toolGiven;
  const closed = new Set(Array.isArray(params.closed) ? params.closed : []);
  const rc = k => k.split('-').map(Number);
  const adj = (a, b) => { const [r1, c1] = rc(a), [r2, c2] = rc(b); return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1; };

  const [sent, setSent] = useState({}); // building key -> { tool, path, dest, n }
  const [active, setActive] = useState(null);
  const drawing = useRef(false);
  const arrivals = useRef(0);
  const svgRef = useRef(null);

  const okFor = (h, need) => HELP[h].kind === need[0] && sent[h].tool === need[1] && !sent[h].path.some(t => closed.has(t));
  // Arrival rank among the helpers at one lot (1 = got there first); 0 when the helper is alone there or not arrived.
  const rankAt = h => {
    const s = sent[h];
    if (!s || !s.dest) return 0;
    const here = Object.keys(sent).filter(o => sent[o].dest === s.dest).sort((a, b) => sent[a].n - sent[b].n);
    return here.length > 1 ? here.indexOf(h) + 1 : 0;
  };
  const goalMet = (() => {
    const arrived = Object.keys(sent).filter(h => sent[h].dest);
    if (arrived.some(h => !problems.some(p => p.at === sent[h].dest))) return false;
    return problems.every(p => {
      const here = arrived.filter(h => sent[h].dest === p.at).sort((a, b) => sent[a].n - sent[b].n);
      if (here.length !== p.needs.length) return false;
      if (p.order) return p.needs.every((need, i) => okFor(here[i], need));
      return p.needs.every(need => here.some(h => okFor(h, need))) && here.every(h => p.needs.some(need => okFor(h, need)));
    });
  })();

  useEffect(() => {
    lumina.goal(goalMet);
    const lotName = k => (HELP[k] ? HELP[k].place : LOT[k] === '🌳' || LOT[k] === '🌲' ? 'a tree' : 'a house');
    lumina.scene({
      problems: problems.map(p => `${p.word} at ${lotName(p.at)} (row ${rc(p.at)[0] + 1}, column ${rc(p.at)[1] + 1})`).join('; '),
      closedRoads: closed.size ? [...closed].map(k => `row ${rc(k)[0] + 1} column ${rc(k)[1] + 1}`).join(', ') : 'none',
      helpersOut: Object.keys(sent).map(h => {
        const s = sent[h], rk = rankAt(h);
        return `${HELP[h].w} with ${s.tool ? 'the ' + s.tool : 'no tool'}, ${s.path.length} road tiles drawn${s.dest ? ', arrived at ' + lotName(s.dest) + ' (row ' + (rc(s.dest)[0] + 1) + ', column ' + (rc(s.dest)[1] + 1) + ')' + (rk ? ', arrived ' + (rk === 1 ? '1st' : rk === 2 ? '2nd' : rk + 'th') + ' there' : '') : ''}${s.path.some(t => closed.has(t)) ? ', way goes over a closed road' : ''}`;
      }).join('; ') || 'none yet',
      helperBeingSent: active ? HELP[active].w : 'none',
      toolsOnShelf: tools.join(', ') || 'none',
      howToUndo: 'tap the building again to call its helper back and start that helper over',
    });
  }, [sent, active, goalMet]);

  const tapBuilding = k => {
    setActive(k);
    setSent(S => ({ ...S, [k]: { tool: toolGiven ? HELP[k].own : null, path: [], dest: null, n: 0 } }));
  };
  const tapTool = t => { if (active && sent[active] && !sent[active].dest) setSent(S => ({ ...S, [active]: { ...S[active], tool: t } })); };
  const addRoad = (k, fromTap) => {
    if (!active) return;
    setSent(S => {
      const s = S[active];
      if (!s || s.dest) return S;
      const p = s.path;
      const i = p.indexOf(k);
      if (i >= 0) return fromTap ? { ...S, [active]: { ...s, path: p.slice(0, i + 1) } } : S;
      if (p.length === 0 ? !adj(k, active) : !adj(k, p[p.length - 1])) return S;
      return { ...S, [active]: { ...s, path: [...p, k] } };
    });
  };
  const tapLot = k => {
    if (HELP[k]) { tapBuilding(k); return; }
    if (!active) return;
    const s = sent[active];
    if (!s || s.dest || !s.path.length || !adj(k, s.path[s.path.length - 1])) return;
    arrivals.current += 1;
    const n = arrivals.current;
    setSent(S => ({ ...S, [active]: { ...S[active], dest: k, n } }));
    setActive(null);
  };

  const T = 64, MX = 20, MY = 18, W = 680;
  const H = MY + ROWS * T + 20;
  const center = k => { const [r, c] = rc(k); return [MX + c * T + T / 2, MY + r * T + T / 2]; };
  const tileAt = e => { const p = svgPoint(svgRef.current, e); const c = Math.floor((p.x - MX) / T), r = Math.floor((p.y - MY) / T); return r >= 0 && r < ROWS && c >= 0 && c < COLS ? r + '-' + c : null; };
  const onMove = e => { if (!drawing.current) return; const k = tileAt(e); if (k && isRoad(...rc(k))) addRoad(k, false); };
  const COLOR = { '0-0': '#f87171', '0-2': '#22d3ee', '0-4': '#fbbf24', '2-0': '#818cf8', '4-0': '#34d399' };

  const tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = r + '-' + c, x = MX + c * T, y = MY + r * T;
    if (isRoad(r, c)) tiles.push(<g key={k} id={'road-' + k} onPointerDown={e => { if (active) { drawing.current = true; addRoad(k, true); } }} style={{ cursor: active ? 'crosshair' : 'default' }}>
      <rect x={x} y={y} width={T} height={T} fill="#3b4a66" />{[[-1, 0, `M${x} ${y + 1} h${T}`], [1, 0, `M${x} ${y + T - 1} h${T}`], [0, -1, `M${x + 1} ${y} v${T}`], [0, 1, `M${x + T - 1} ${y} v${T}`]].filter(([a, b]) => !(r + a >= 0 && r + a < ROWS && c + b >= 0 && c + b < COLS && isRoad(r + a, c + b))).map(q => <path key={q[2]} d={q[2]} stroke="#a9b9d6" strokeWidth="2" />)}
      {closed.has(k) && <g><rect x={x + 6} y={y + 20} width={T - 12} height="24" rx="4" fill="#f97316" />
        <path d={`M${x + 14} ${y + 20} l12 24 M${x + 32} ${y + 20} l12 24`} stroke="#0f172a" strokeWidth="5" /></g>}
    </g>);
    else {
      const help = HELP[k], prob = problems.find(p => p.at === k), on = active === k;
      tiles.push(<g key={k} id={'lot-' + k} onClick={() => tapLot(k)} style={{ cursor: 'pointer' }}>
        <rect x={x + 2} y={y + 2} width={T - 4} height={T - 4} rx="8" fill={help ? '#17305a' : '#164634'} stroke={on ? '#22d3ee' : help ? '#8fa3c4' : '#3f8f70'} strokeWidth={on ? 3 : 2} />
        {help ? <Drawn lift x={x + T / 2 - 4} y={y + T / 2 - 6} textAnchor="middle" dominantBaseline="central" fontSize="42">{help.b}</Drawn> : LOT[k] === '🌲' ? <Art.Tree x={x + T / 2} y={y + T - 8} s={0.32} kind="pine" sway={false} />
          : <g><Drawn lift x={x + T / 2 - (LOT[k] === '🏡' ? 5 : 0)} y={y + T / 2} textAnchor="middle" dominantBaseline="central" fontSize="48">{LOT[k] === '🏡' ? '🏠' : LOT[k] || ''}</Drawn>{LOT[k] === '🏡' && <Art.Bush x={x + T - 15} y={y + T - 7} s={0.42} />}</g>}
        {help && !sent[k] && <Drawn lift x={x + T - 15} y={y + T - 16} textAnchor="middle" dominantBaseline="central" fontSize="30">{help.p}</Drawn>}
        {prob && <g><circle cx={x + T - 10} cy={y + 12} r="15" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
          <Drawn x={x + T - 10} y={y + 12} textAnchor="middle" dominantBaseline="central" fontSize="24">{prob.sign}</Drawn></g>}
      </g>);
    }
  }
  const lines = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isRoad(r, c)) {
    const [x, y] = center(r + '-' + c);
    if (c + 1 < COLS && isRoad(r, c + 1) && (r === 1 || r === 3)) lines.push(<path key={'h' + r + c} d={`M${x} ${y} H${x + T}`} stroke="#e2e8f0" strokeWidth="2" strokeDasharray="8 10" opacity="0.5" />);
    if (r + 1 < ROWS && isRoad(r + 1, c) && (c === 1 || c === 3 || c === 5)) lines.push(<path key={'v' + r + c} d={`M${x} ${y} V${y + T}`} stroke="#e2e8f0" strokeWidth="2" strokeDasharray="8 10" opacity="0.5" />);
  }

  const PX = MX + COLS * T + 24, PW = W - PX - 16;
  return (
    <Panel title="Our Town" caption={`Tap a building to send its helper, ${tools.length ? 'tap a tool, then ' : ''}slide along the roads and tap the house.`}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={() => { drawing.current = false; }} onPointerLeave={() => { drawing.current = false; }} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x={MX} y={MY} width={COLS * T} height={ROWS * T} rx="6" fill="#12362f" />
        {tiles}
        <g style={{ pointerEvents: 'none' }}>{lines}</g>
        {Object.keys(sent).map(h => {
          const s = sent[h];
          const pts = [h, ...s.path, ...(s.dest ? [s.dest] : [])].map(center);
          return <g key={'path' + h} style={{ pointerEvents: 'none' }}>
            {pts.length > 1 && <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={COLOR[h]} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />}
            {(() => { const end = s.dest ? center(s.dest) : center(s.path.length ? s.path[s.path.length - 1] : h); const rk = rankAt(h); const off = s.dest ? (rk === 2 || (!rk && s.n % 2 === 0) ? 18 : -18) : 0;
              return <g><circle cx={end[0] + off} cy={end[1] + 18} r="17" fill="#0f172a" stroke={COLOR[h]} strokeWidth="3" />
                <Drawn x={end[0] + off} y={end[1] + 18} textAnchor="middle" dominantBaseline="central" fontSize="28">{HELP[h].p}</Drawn>
                {s.tool && <Drawn lift x={end[0] + off + (off < 0 ? -22 : 22)} y={end[1] + 24} textAnchor="middle" dominantBaseline="central" fontSize="24">{TOOL[s.tool]}</Drawn>}
                {rk > 0 && <g><circle cx={end[0] + off + (off < 0 ? -14 : 14)} cy={end[1] + 2} r="10" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
                  <text x={end[0] + off + (off < 0 ? -14 : 14)} y={end[1] + 3} textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="700" fill="#0f172a">{rk}</text></g>}</g>; })()}
          </g>;
        })}
        {tools.length > 0 && <g><rect x={PX} y={MY} width={PW} height={ROWS * T} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x={PX + PW / 2} y={MY + 26} textAnchor="middle" fontSize="16" fill="#cbd5e1">tools</text></g>}
        {tools.map((t, i) => {
          const y = MY + 44 + i * 54, can = active && sent[active] && !sent[active].dest, on = can && sent[active].tool === t;
          return <g key={t} id={'tool-' + t} onClick={() => tapTool(t)} opacity={can ? 1 : 0.55} style={{ cursor: can ? 'pointer' : 'default' }}>
            <rect x={PX + 12} y={y} width={PW - 24} height="46" rx="10" fill={on ? '#334155' : '#0f172a'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            <Drawn x={PX + 34} y={y + 23} textAnchor="middle" dominantBaseline="central" fontSize="29">{TOOL[t]}</Drawn>
            <text x={PX + 58} y={y + 29} fontSize="15" fill="#e2e8f0">{t}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
