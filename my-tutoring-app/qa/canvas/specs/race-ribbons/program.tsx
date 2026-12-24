function Display({ params, lumina }) {
  // Ordinal places. In a race the animals run in lanes and stop past the finish line, the first one across furthest
  // ahead; the race can be run again. In a queue the animals stand in a line facing a ticket window, and first is the
  // one at the window, which may be on the right. The child drags ribbons (1st, 2nd...) from the rack onto animals.
  // params.mode: 'race' | 'queue'. params.animals: emoji, top lane first (race) or left to right (queue).
  // params.finish (race): the finishing place of each animal, in the same order. params.window (queue): 'left' | 'right'.
  // params.ribbons: the places on the rack. params.pinned: { place: animal index } ribbons already on an animal.
  // Nothing shows whether a ribbon is on the right animal: the lesson's Check does that.
  // ---------- drawn parts (the night look) ----------
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );

  const NAME = { '🐘': 'elephant', '🐇': 'rabbit', '🦊': 'fox', '🐢': 'turtle', '🐿️': 'squirrel', '🦔': 'hedgehog', '🐻': 'bear', '🐷': 'pig', '🐔': 'hen', '🦆': 'duck', '🐑': 'sheep', '🐐': 'goat', '🐶': 'dog', '🐱': 'cat', '🐕': 'dog', '🐈': 'cat', '🐖': 'pig', '🐓': 'rooster', '🐄': 'cow', '🐁': 'mouse' };
  const BIG = { '🐘': 46, '🐻': 42 };
  const mode = params.mode === 'queue' ? 'queue' : 'race';
  const animals = (Array.isArray(params.animals) && params.animals.length ? params.animals : ['🐘', '🐇', '🐢']).slice(0, 10);
  const n = animals.length;
  const side = params.window === 'left' ? 'left' : 'right';
  const placeOf = i => mode === 'race'
    ? Number((params.finish || [])[i]) || i + 1
    : (side === 'left' ? i + 1 : n - i);
  const ribbons = (Array.isArray(params.ribbons) && params.ribbons.length ? params.ribbons : Array.from({ length: n }, (_, i) => i + 1)).map(Number);
  const pinned = params.pinned && typeof params.pinned === 'object' ? params.pinned : {};
  const ORD = r => r + (r % 10 === 1 && r !== 11 ? 'st' : r % 10 === 2 && r !== 12 ? 'nd' : r % 10 === 3 && r !== 13 ? 'rd' : 'th');

  const [on, setOn] = useState({}); // ribbon place -> animal index
  const [drag, setDrag] = useState(null);
  const [t, setT] = useState(1); // race clock, 0..1; the picture rests on the finished race
  const svgRef = useRef(null);
  const timer = useRef(null);

  const goalMet = ribbons.every(r => on[r] !== undefined && placeOf(on[r]) === r);

  const ribbonOn = i => {
    for (const [r, a] of Object.entries(pinned)) if (Number(a) === i) return { r: Number(r), fixed: true };
    for (const [r, a] of Object.entries(on)) if (a === i) return { r: Number(r), fixed: false };
    return null;
  };

  // Layout
  const W = 680;
  const LANE = 54, TOP = 64, LINE_X = 372, START_X = 70;
  const H = mode === 'race' ? TOP + n * LANE + 120 : 360;
  const endX = i => 630 - (placeOf(i) - 1) * 46;
  const raceX = i => { const speed = (endX(i) - START_X); return START_X + speed * Math.min(1, t); };
  const QY = 150;
  const qGap = Math.min(96, 540 / Math.max(1, n));
  const qx = i => (side === 'left' ? 130 : 550 - (n - 1) * qGap) + i * qGap;
  const posOf = i => mode === 'race' ? { x: raceX(i), y: TOP + i * LANE + LANE / 2 } : { x: qx(i), y: QY };
  const RACK_Y = H - 52;
  const rackX = k => W / 2 + (k - (ribbons.length - 1) / 2) * 76;

  useEffect(() => {
    lumina.goal(goalMet);
    const ribbonText = i => { const b = ribbonOn(i); return b ? ORD(b.r) + ' ribbon' : 'no ribbon'; };
    lumina.scene(mode === 'race'
      ? {
        place: 'a race with a finish line; every animal has stopped past it',
        lanesTopToBottom: animals.map((a, i) => `${NAME[a] || a}, ${Math.round((endX(i) - LINE_X) / 23)} steps past the line, ${ribbonText(i)}`).join('; '),
        ribbonsOnRack: ribbons.filter(r => on[r] === undefined).map(ORD).join(', ') || 'none',
      }
      : {
        place: `a queue facing a ticket window on the ${side}`,
        queueLeftToRight: animals.map((a, i) => `${NAME[a] || a}, ${ribbonText(i)}`).join('; '),
        ribbonsOnRack: ribbons.filter(r => on[r] === undefined).map(ORD).join(', ') || 'none',
      });
  }, [on, goalMet]);

  useEffect(() => () => clearInterval(timer.current), []);
  const replay = () => {
    clearInterval(timer.current);
    setT(0);
    const t0 = Date.now();
    timer.current = setInterval(() => {
      const v = (Date.now() - t0) / 2600;
      setT(Math.min(1, v));
      if (v >= 1) clearInterval(timer.current);
    }, 40);
  };

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (r, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ r, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), r = drag.r;
    setDrag(null);
    const target = animals.map((_, i) => i)
      .filter(i => !Object.values(pinned).map(Number).includes(i))
      .map(i => ({ i, d: Math.hypot(posOf(i).x - p.x, posOf(i).y - p.y) }))
      .filter(c => c.d < 46).sort((a, b) => a.d - b.d)[0];
    setOn(m => {
      const next = { ...m };
      delete next[r];
      if (target) {
        for (const [k, a] of Object.entries(next)) if (a === target.i) delete next[k]; // one ribbon per animal
        next[r] = target.i;
      }
      return next;
    });
  };

  const rosette = (x, y, r, big) => {
    const s = big ? 1 : 0.86;
    return <g transform={`translate(${x}, ${y}) scale(${s})`} style={{ pointerEvents: 'none' }}>
      <path d="M -12 10 L -18 40 L -6 32 L 0 42 L 2 12 Z" fill="#1f56c4" stroke="#93b7ff" strokeWidth="1.2" />
      <path d="M 12 10 L 18 40 L 6 32 L 0 42 L -2 12 Z" fill="#17439c" stroke="#93b7ff" strokeWidth="1.2" />
      <path d={Array.from({ length: 32 }, (_, k) => { const a = k * Math.PI / 16, q = k % 2 ? 21.5 : 25.5; return (k ? "L " : "M ") + (q * Math.cos(a)).toFixed(1) + " " + (q * Math.sin(a)).toFixed(1); }).join(" ") + " Z"} fill="#c98a12" stroke="#ffe08a" strokeWidth="1.6" strokeLinejoin="round" />
      <circle r="17" fill="#f3dc94" stroke="#8a5a08" strokeWidth="1" />
      <text y="1" textAnchor="middle" dominantBaseline="middle" fontSize="17" fontWeight="800" fill="#0f172a">{ORD(r)}</text>
    </g>;
  };
  const ribbonGrab = (r, x, y, big) => <g key={'rb' + r} id={'ribbon-' + r} style={{ cursor: 'grab', touchAction: 'none' }}
    onPointerDown={e => grab(r, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
    <circle cx={x} cy={y} r="26" fill="transparent" />
    {rosette(x, y, r, big)}
  </g>;
  const pinAt = (x, y) => (mode === 'race' ? { x: x - 46, y } : { x, y: y + 48 });

  const animal = i => {
    const { x, y } = posOf(i);
    const a = animals[i], size = BIG[a] || 34;
    const flip = mode === 'queue' ? side === 'right' : true; // emoji face left; flip to face the way they go
    const b = ribbonOn(i);
    const held = b && drag && drag.r === b.r;
    return <g key={i}>
      <g id={'animal-' + i}>
        <circle cx={x} cy={y} r="28" fill="transparent" />
        <g transform={`translate(${x}, ${y + 2}) scale(${flip ? -1 : 1}, 1)`}><Drawn x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize={mode === 'race' ? Math.min(50, size * 1.25) : Math.min(qGap * 0.92, size * 1.25)}>{a}</Drawn></g>
      </g>
      {b && b.fixed && rosette(pinAt(x, y).x, pinAt(x, y).y, b.r, false)}
      {b && !b.fixed && ribbonGrab(b.r, held ? drag.x : pinAt(x, y).x, held ? drag.y : pinAt(x, y).y, held)}
    </g>;
  };

  return (
    <Panel title={mode === 'race' ? 'Race Ribbons' : 'Ticket Queue'} caption="Drag a ribbon onto an animal. Drag it off to take it back.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        {mode === 'race' ? <rect width={W} height={H} fill="#0c2320" /> : night(W, H, QY + 30, 26)}{mode === 'race' ? night(W, TOP + 1, TOP, 0) : null}
        {mode === 'race' && <g>
          <rect x="24" y={TOP} width={W - 48} height={n * LANE} rx="10" fill="#5b341a" stroke="#c98d5c" strokeWidth="1.6" /><rect x="24" y={TOP} width={W - 48} height={n * LANE} rx="10" fill={Art.fill.shade} opacity="0.5" />{Array.from({ length: n * 12 }, (_, k) => <ellipse key={k} cx={50 + ((k * 137) % 590)} cy={TOP + 8 + ((k * 61) % (n * LANE - 14))} rx="3" ry="1.2" fill="#a9754a" opacity="0.5" />)}
          {animals.map((_, i) => i > 0 && <line key={'l' + i} x1="24" x2={W - 24} y1={TOP + i * LANE} y2={TOP + i * LANE} stroke="#e2e8f0" strokeWidth="1.5" opacity="0.5" />)}
          <line x1={START_X - 26} x2={START_X - 26} y1={TOP} y2={TOP + n * LANE} stroke="#cbd5e1" strokeWidth="3" strokeDasharray="6 5" />
          {Array.from({ length: Math.ceil(n * LANE / 12) }, (_, k) => <rect key={'f' + k} x={LINE_X - 6} y={TOP + k * 12} width="12" height="12" fill={k % 2 ? '#0f172a' : '#f8fafc'} />)}
          <text x={LINE_X} y={TOP - 14} textAnchor="middle" fontSize="16" fill="#cbd5e1">finish</text>
          <g id="replay" onClick={replay} style={{ cursor: 'pointer' }}>
            <rect x="24" y="10" width="160" height="44" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="104" y="33" textAnchor="middle" dominantBaseline="middle" fontSize="17" fill="#e2e8f0">▶ Run it again</text>
          </g>
        </g>}
        {mode === 'queue' && <g>
          <rect x="24" y={QY + 30} width={W - 48} height="12" rx="6" fill="#64748b" stroke="#aab7cd" strokeWidth="1.2" />
          <g transform={`translate(${side === 'left' ? 30 : W - 110}, ${QY - 86})`}>
            <rect width="80" height="116" rx="8" fill="#7a2f1a" stroke="#ffc9a0" strokeWidth="2" /><path d="M 4 72 H 76 M 4 88 H 76 M 4 104 H 76" stroke="#42150a" strokeWidth="1.6" /><path d="M 0 4 H 80 L 76 -10 H 4 Z" fill="#a81f2b" stroke="#fda4a4" strokeWidth="1.4" />
            <rect x="12" y="24" width="56" height="40" rx="4" fill="#1e293b" />
            <text x="40" y="16" textAnchor="middle" fontSize="15" fill="#fde68a">tickets</text>
            <Drawn x="40" y="46" textAnchor="middle" dominantBaseline="middle" fontSize="36">🎟️</Drawn>
          </g>
        </g>}
        {animals.map((_, i) => animal(i))}
        <rect x="24" y={RACK_Y - 40} width={W - 48} height="84" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {ribbons.map((r, k) => {
          if (on[r] !== undefined) return null;
          const held = drag && drag.r === r;
          return ribbonGrab(r, held ? drag.x : rackX(k), held ? drag.y : RACK_Y - 6, true);
        })}
      </svg>
    </Panel>
  );
}
