function Display({ params, lumina }) {
  // Preschool, age 4. A dog waits in a kitchen (the kit's Live3D, qa/drawings/living/canvas/dog-kitchen.mjs). The child puts
  // biscuits in the bowl, takes one back with a tap or a drag, and slides the bowl to the dog when that is all. The dog eats
  // up to the number that was asked for, and each one it eats puts a paw print on the note. Too few: it looks up for more,
  // and the child adds what is missing. Too many: it turns away, and the child puts back what is left.
  // params.want: biscuits asked for (1-5). params.card: 'biscuits', 'dots' or 'none' (what the note shows).
  // params.place: 'row' or 'scatter' (how the note lays them out). params.start: biscuits in the bowl already.
  const ALL = 6, want = Math.max(1, Math.min(5, Number(params.want) || 2));
  const card = ['biscuits', 'dots', 'none'].includes(params.card) ? params.card : 'biscuits', scatter = params.place === 'scatter';
  const began = Math.max(0, Math.min(ALL, Number(params.start) || 0));
  const W = 680, H = 440, SLIDE = 1050, EACH = 950, LOOK = 1900; // ms: the bowl and the head going down, each biscuit, the dog's look

  const [items, setItems] = useState(() => Array.from({ length: ALL }, (_, i) => ({ id: i, place: i < began ? 'bowl' : 'tray', slot: i })));
  const [held, setHeld] = useState(null);         // { id, finger, x, y, x0, y0, moved }
  const [pull, setPull] = useState(null);         // { finger, y0 }: a finger on the bowl
  const [phase, setPhase] = useState('fill');     // fill, eat (the bowl is with the dog), look (the dog shows what it thinks)
  const [eaten, setEaten] = useState(0);
  const [given, setGiven] = useState([]);         // how many were in the bowl each time it went to the dog
  const [spots, setSpots] = useState(null);
  const [flat, setFlat] = useState(false);        // the pictures did not load: everything is drawn flat
  const dog = useRef(null), svgRef = useRef(null), clock = useRef([]);
  const inBowl = items.filter(i => i.place === 'bowl').length, done = phase === 'fill' && eaten === want && inBowl === 0;

  const FLAT = { tray: [0, 1, 2, 3, 4, 5].map(k => ({ x: (422 + (k % 3) * 70) / W, y: (k > 2 ? 380 : 340) / H })), inBowl: [[-28, 1], [28, 1], [-28, 25], [28, 25], [-28, -23], [28, -23]].map(([x, y]) => ({ x: (223 + x) / W, y: (350 + y) / H })) };
  const S = spots || FLAT, BOWL = { x: 223, y: 358 };

  useEffect(() => () => clock.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (dog.current) dog.current.set(items.map(i => (held && held.id === i.id && held.moved ? { ...i, place: 'held', x: held.x / W, y: held.y / H } : i)));
  }, [items, held, spots]);
  // What the dog is doing says how the count stands, but only after the bowl has been given.
  const mood = phase === 'eat' ? 'eat' : done ? 'happy' : phase === 'look' || (given.length && !(held && held.moved)) ? (eaten < want ? 'more' : 'full') : held && held.moved ? 'watch' : 'wait';
  useEffect(() => { if (dog.current) dog.current.act(mood); }, [mood, spots]);

  useEffect(() => {
    lumina.goal(done);
    lumina.scene({
      ...(card === 'none' ? {} : { card: `a picture of ${want} ${card === 'dots' ? 'dots' : 'biscuits'}` }),
      biscuitsInTheBowl: inBowl, biscuitsOnTheTray: items.filter(i => i.place === 'tray').length, biscuitsTheDogHasEaten: eaten,
      dog: phase === 'eat' ? 'eating' : done ? 'happy, it has had what it wanted' : !given.length ? 'waiting for the bowl' : eaten < want ? 'looking up for more' : 'turned away, it has had enough and there are biscuits left in the bowl',
      ...(given.length ? { bowlsGiven: given.join(', then ') } : {}), ...(began ? { biscuitsInTheBowlAtTheStart: began } : {}),
    });
  }, [items, phase, eaten, given, done]);

  // The first free place, so nothing lands on another biscuit.
  const free = (list, place, id) => { for (let k = 0; k < ALL; k++) if (!list.some(i => i.id !== id && i.place === place && i.slot === k)) return k; return 0; };
  const move = (id, place) => setItems(list => list.map(i => (i.id === id && i.place !== place ? { ...i, place, slot: free(list, place, id) } : i)));
  const point = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => {
    if (phase !== 'fill' || held || pull || done) return;
    e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId);
    const p = point(e); setHeld({ id, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false });
  };
  const drag = e => { if (!held || e.pointerId !== held.finger) return; const p = point(e); setHeld(h => (h ? { ...h, x: p.x, y: p.y, moved: h.moved || Math.abs(p.x - h.x0) + Math.abs(p.y - h.y0) > 12 } : null)); };
  const drop = e => {
    if (pull && e.pointerId === pull.finger) { setPull(null); if (point(e).y < pull.y0 + 20) give(); return; }
    if (!held || e.pointerId !== held.finger) return;
    const p = point(e), item = items.find(i => i.id === held.id), far = Math.abs(p.x - held.x0) + Math.abs(p.y - held.y0) > 12;
    setHeld(null);
    // A tap sends a biscuit across; a drag lands in the bowl or anywhere near the bowl and the dog, and else on the tray.
    const near = ((p.x - BOWL.x) / 145) ** 2 + ((p.y - BOWL.y) / (p.y < BOWL.y ? 300 : 80)) ** 2 < 1;
    const to = far ? (near ? 'bowl' : 'tray') : item.place === 'bowl' ? 'tray' : 'bowl';
    if (to !== item.place) playSound('pop');
    move(item.id, to);
  };
  const push = e => { if (phase !== 'fill' || held || pull || !inBowl || done) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); setPull({ finger: e.pointerId, y0: point(e).y }); };

  const give = () => {
    const line = items.filter(i => i.place === 'bowl').map(i => i.id), n = line.length, eats = Math.min(n, want - eaten), right = n === want - eaten;
    const later = (ms, f) => clock.current.push(setTimeout(f, ms));
    playSound('whoosh'); setGiven(s => [...s, n].slice(-4)); setPhase(eats ? 'eat' : 'look');
    if (dog.current) dog.current.slide(false);
    line.slice(0, eats).forEach((id, k) => later(SLIDE + k * EACH, () => {
      playSound('munch'); setEaten(c => c + 1);
      setItems(list => list.map(i => (i.id === id ? { ...i, place: 'gone' } : i)));
    }));
    const end = eats ? SLIDE + eats * EACH : SLIDE;
    if (right) { later(end, () => setPhase('fill')); return; }
    lumina.event('wrong-try', `gave the dog ${n} when it wanted ${want - eaten}`);
    later(end, () => setPhase('look'));
    later(end + LOOK, () => { if (dog.current) dog.current.slide(true); });
    later(end + LOOK + 560, () => setPhase('fill'));
  };

  const bone = (x, y, k, turn) => <g transform={`translate(${x} ${y}) rotate(${turn || 0}) scale(${k})`}>
    {[['#fbbf24', 1.8], ['#a8611f', 0]].map(([c, more]) => <g key={c} fill={c} stroke={c} strokeWidth={more * 2}><rect x="-17" y="-6" width="34" height="12" />{[[-17, -6], [-17, 6], [17, -6], [17, 6]].map(([cx, cy]) => <circle key={cx + ',' + cy} cx={cx} cy={cy} r="7.4" />)}</g>)}
  </g>;
  const paw = (x, y, k) => <g key={'paw' + x + ',' + y} transform={`translate(${x} ${y}) scale(${k})`} fill="#cbd5e1"><ellipse cx="0" cy="5" rx="8.5" ry="7" />{[[-9.5, -3], [-3.6, -8.5], [3.6, -8.5], [9.5, -3]].map(([a, b]) => <ellipse key={a} cx={a} cy={b} rx="3" ry="4" />)}</g>;
  const CX = 507, CY = 67, marks = scatter
    ? [[[0, 0]], [[-30, -14], [28, 14]], [[-42, 14], [0, -16], [42, 12]], [[-50, -16], [16, -20], [-20, 18], [48, 14]], [[-52, -18], [2, -22], [52, -10], [-28, 20], [28, 20]]][want - 1]
    : want < 4 ? Array.from({ length: want }, (_, i) => [(i - (want - 1) / 2) * 52, 0]) : Array.from({ length: want }, (_, i) => [((i % 3) - 1) * 50 + (i > 2 ? (6 - want) * 25 : 0), i < 3 ? -20 : 20]);
  const target = i => { const p = i.place === 'bowl' ? S.inBowl[i.slot] : S.tray[i.slot]; return { x: p.x * W, y: p.y * H }; };
  const open = phase === 'fill' && !done, away = phase !== 'fill';

  return (
    <Panel>
      <Live3D thing="dog-kitchen" w={W} h={H} onReady={h => { dog.current = h; setSpots(h.spots()); }} onFail={() => setFlat(true)}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={drag} onPointerUp={drop} onPointerCancel={() => { setHeld(null); setPull(null); }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', pointerEvents: 'none' }}>
          {flat && <g>
            <rect width={W} height={H} fill="#0b1224" />
            <Buddy kind="dog" x={215} y={250} size={1.25} mood={mood === 'more' ? 'sad' : 'happy'} act={phase === 'eat' ? 'eat' : undefined} actKey={eaten} />
            <g transform={`translate(0 ${away ? -46 : 0})`}><ellipse cx="223" cy="368" rx="108" ry="50" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="3" /><ellipse cx="223" cy="354" rx="98" ry="40" fill="#bfdbfe" /></g>
            <path d="M 374 312 h 236 l 26 92 h -288 z" fill="#334155" stroke="#cbd5e1" strokeWidth="3" />
          </g>}
          <g id="card">
            <rect x="412" y="14" width="190" height="106" rx="14" fill="#1e293bcc" stroke="#cbd5e1" strokeWidth="2.5" />
            {card !== 'none' && marks.map(([x, y], i) => (i < eaten ? null : card === 'dots' ? <circle key={i} cx={CX + x} cy={CY + y} r="14" fill="#22d3ee55" stroke="#22d3ee" strokeWidth="3" /> : <g key={i}>{bone(CX + x, CY + y, 0.8, -10)}</g>))}
            {Array.from({ length: eaten }, (_, i) => { const [x, y] = card === 'none' ? [(i - 2) * 33, 0] : marks[i]; return paw(CX + x, CY + y, 1.15); })}
          </g>
          <g id="bowl" transform={`translate(0 ${flat && away ? -46 : 0})`}>
            <g id="push" onPointerDown={push} style={{ cursor: open && inBowl ? 'pointer' : 'default', pointerEvents: open && inBowl ? 'auto' : 'none', touchAction: 'none' }}>
              <path d="M 112 350 A 112 92 0 0 0 334 350 Z" fill="transparent" />
              {open && inBowl > 0 && <path d="M 203 409 L 223 397 L 243 409" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><animateTransform attributeName="transform" type="translate" values="0 3;0 -3;0 3" dur="1.6s" repeatCount="indefinite" /></path>}
            </g>
          </g>
          {items.filter(i => i.place !== 'gone').map(i => { const mine = held && held.id === i.id && held.moved, p = mine ? held : target(i); return (
            <g key={i.id} id={'biscuit-' + i.id} onPointerDown={e => grab(i.id, e)} style={{ cursor: 'grab', pointerEvents: open ? 'auto' : 'none', touchAction: 'none' }}>
              <ellipse cx={p.x} cy={p.y} rx={i.place === 'bowl' ? 30 : 35} ry={i.place === 'bowl' ? 23 : 34} fill="transparent" />{flat && bone(p.x, p.y - (away && i.place === 'bowl' ? 46 : 0), 0.95, -8)}
            </g>); })}
        </svg>
      </Live3D>
    </Panel>
  );
}
