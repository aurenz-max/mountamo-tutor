function Display({ params, lumina }) {
  // Preschool, age 4. A living dog (the kit's Live3D, qa/drawings/living/canvas/dog-dinner.mjs) waits by its bowl. The
  // child puts biscuits in the bowl, drags or taps one to take it back, and rings the bell when that is all. Then the
  // dog eats every biscuit in the bowl. A number that is not the one asked for is eaten too, and the bowl starts again.
  // params.want: biscuits asked for (1-5). params.card: 'biscuits', 'dots' or 'none' (what the card shows).
  // params.place: 'row' or 'scatter' (how the card lays them out). params.start: biscuits in the bowl already.
  const ALL = 6, want = Math.max(1, Math.min(5, Number(params.want) || 2));
  const card = ['biscuits', 'dots', 'none'].includes(params.card) ? params.card : 'biscuits', scatter = params.place === 'scatter';
  const began = Math.max(0, Math.min(ALL, Number(params.start) || 0));
  const W = 680, H = 440, FIRST = 2100, EACH = 1250, LAST = 1200; // ms: getting to the bowl, each biscuit, the last mouthful

  const fresh = () => Array.from({ length: ALL }, (_, i) => ({ id: i, place: i < began ? 'bowl' : 'mat', slot: i < began ? i : i }));
  const [items, setItems] = useState(fresh);
  const [held, setHeld] = useState(null);        // { id, finger, x, y, x0, y0 }
  const [phase, setPhase] = useState('fill');    // fill, eat (after the bell), fed (all eaten)
  const [given, setGiven] = useState(0);         // how many were in the bowl when the bell rang
  const [servings, setServings] = useState([]);  // how many it ate each time before
  const [spots, setSpots] = useState(null);
  const [flat, setFlat] = useState(false);       // no live 3D on this device: everything is drawn flat
  const dog = useRef(null), svgRef = useRef(null), clock = useRef([]);
  const inBowl = items.filter(i => i.place === 'bowl').length, eaten = items.filter(i => i.place === 'gone').length;

  const FLAT = { bowl: { x: 0.28, y: 0.69 }, bell: { x: 0.84, y: 0.7 }, mat: [0, 1, 2, 3, 4, 5].map(k => ({ x: 0.45 + (k % 3) * 0.12, y: 0.82 + (k > 2 ? 0.1 : 0) })), inBowl: [[-9, -1], [9, -1], [0, -6], [-5, 5.5], [5, 5.5], [0, 0]].map(([x, y]) => ({ x: 0.28 + x / 100, y: 0.69 + y / 100 })) };
  const S = spots || FLAT;

  useEffect(() => () => clock.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (dog.current) dog.current.set(items.map(i => (held && held.id === i.id && held.moved ? { ...i, place: 'held', x: held.x / W, y: held.y / H } : i)));
  }, [items, held, spots]);

  useEffect(() => {
    lumina.goal(phase === 'fed' && given === want);
    lumina.scene({
      ...(card === 'none' ? {} : { card: `a picture of ${want} ${card === 'dots' ? 'dots' : 'biscuits'}` }),
      biscuitsInTheBowl: inBowl, biscuitsOnTheMat: items.filter(i => i.place === 'mat').length,
      bell: phase === 'fill' ? 'not rung yet' : 'rung', dog: phase === 'eat' ? 'eating what was in the bowl' : phase === 'fed' ? 'ate everything in the bowl' : 'waiting by the bowl',
      ...(phase === 'fill' ? {} : { biscuitsTheDogWasGiven: given }), ...(servings.length ? { servingsBefore: servings.join(', then ') } : {}), ...(began ? { biscuitsInTheBowlAtTheStart: began } : {}),
    });
  }, [items, phase, given, servings]);

  // The first free place, so nothing lands on another biscuit.
  const free = (list, place, id) => { for (let k = 0; k < ALL; k++) if (!list.some(i => i.id !== id && i.place === place && i.slot === k)) return k; return 0; };
  const move = (id, place) => setItems(list => list.map(i => (i.id === id && i.place !== place ? { ...i, place, slot: free(list, place, id) } : i)));
  const point = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => {
    if (phase !== 'fill' || held) return;
    e.preventDefault(); if (dog.current) dog.current.wake();
    svgRef.current.setPointerCapture(e.pointerId);
    const p = point(e); setHeld({ id, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false });
  };
  const drag = e => { if (!held || e.pointerId !== held.finger) return; const p = point(e); setHeld(h => (h ? { ...h, x: p.x, y: p.y, moved: h.moved || Math.abs(p.x - h.x0) + Math.abs(p.y - h.y0) > 12 } : null)); };
  const drop = e => {
    if (!held || e.pointerId !== held.finger) return;
    const p = point(e), item = items.find(i => i.id === held.id), far = Math.abs(p.x - held.x0) + Math.abs(p.y - held.y0) > 12;
    setHeld(null);
    // A tap sends a biscuit across; a drag lands in the bowl or anywhere near the bowl and the dog, and else on the mat.
    const b = { x: S.bowl.x * W, y: S.bowl.y * H }, near = ((p.x - b.x) / 145) ** 2 + ((p.y - b.y) / (p.y < b.y ? 230 : 62)) ** 2 < 1;
    const to = far ? (near ? 'bowl' : 'mat') : item.place === 'bowl' ? 'mat' : 'bowl';
    if (to !== item.place) playSound('pop');
    move(item.id, to);
  };

  const ring = () => {
    if (phase !== 'fill' || held) return;
    playNote('G5', { voice: 'bell' });
    const line = items.filter(i => i.place === 'bowl').sort((p, q) => q.slot - p.slot).map(i => i.id), n = line.length;
    if (dog.current) { dog.current.wake(); dog.current.ring(n > 0); }
    if (!n) return;
    setGiven(n); setPhase('eat');
    const later = (ms, f) => clock.current.push(setTimeout(f, ms));
    line.forEach((id, k) => later(FIRST + k * EACH, () => {
      if (dog.current) dog.current.bite(); else playSound('munch');
      setItems(list => list.map(i => (i.id === id ? { ...i, place: 'gone' } : i)));
    }));
    later(FIRST + (n - 1) * EACH + LAST, () => {
      if (dog.current) dog.current.done();
      setPhase('fed');
      if (n === want) return;
      lumina.event('wrong-try', `gave the dog ${n}`);
      later(1700, () => { setServings(s => [...s, n].slice(-3)); setItems(fresh()); setPhase('fill'); });
    });
  };

  const px = p => ({ x: p.x * W, y: p.y * H });
  const bone = (x, y, k, turn) => <g transform={`translate(${x} ${y}) rotate(${turn || 0}) scale(${k})`}>
    {[['#7c4a1c', 2.5], ['#d08f4a', 0]].map(([c, dy]) => <g key={c} fill={c} transform={`translate(0 ${dy})`}><rect x="-17" y="-6" width="34" height="12" />{[[-17, -6], [-17, 6], [17, -6], [17, 6]].map(([cx, cy]) => <circle key={cx + ',' + cy} cx={cx} cy={cy} r="7.4" />)}</g>)}
  </g>;
  const CX = 566, CY = 74, marks = scatter
    ? [[[0, 0]], [[-36, -16], [32, 16]], [[-46, 14], [0, -20], [46, 12]], [[-54, -18], [18, -22], [-20, 20], [52, 14]], [[-56, -20], [4, -24], [56, -12], [-30, 20], [30, 22]]][want - 1]
    : want < 4 ? Array.from({ length: want }, (_, i) => [(i - (want - 1) / 2) * 56, 0]) : Array.from({ length: want }, (_, i) => [((i % 3) - 1) * 54 + (i > 2 ? (6 - want) * 27 : 0), i < 3 ? -20 : 20]);
  const target = i => px(i.place === 'bowl' ? S.inBowl[i.slot] : S.mat[i.slot]);

  return (
    <Panel>
      <Live3D thing="dog-dinner" w={W} h={H} onReady={h => { dog.current = h; setSpots(h.spots()); }} onFail={() => setFlat(true)}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={drag} onPointerUp={drop} onPointerCancel={() => setHeld(null)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', pointerEvents: 'none' }}>
          {flat && <g>
            <Buddy kind="dog" x={350} y={262} size={1.3} mood="happy" act={phase === 'eat' ? 'eat' : undefined} actKey={eaten} />
            <ellipse cx={FLAT.bowl.x * W} cy={FLAT.bowl.y * H} rx="104" ry="44" fill="#2f8fd8" stroke="#1d5f9c" strokeWidth="5" />
            <rect x="262" y="334" width="248" height="96" rx="8" fill="#b93a3a" />
            <path d="M 531 322 a 40 40 0 0 1 80 0 z M 526 322 h 90 v 9 h -90 z" fill="#d99a2b" /><circle cx="571" cy="277" r="8" fill="#f0bf5a" />
          </g>}
          {card !== 'none' && <g id="card">
            <rect x={CX - 94} y={CY - 52} width="188" height="104" rx="20" fill="#1d4ed8" fillOpacity="0.35" stroke="#93c5fd" strokeOpacity="0.75" strokeWidth="2" />
            {marks.map(([x, y], i) => (card === 'dots' ? <circle key={i} cx={CX + x} cy={CY + y} r="15" fill="#e0f2fe" /> : <g key={i}>{bone(CX + x, CY + y, 0.95, -14)}</g>))}
          </g>}
          <g id="bowl"><ellipse cx={S.bowl.x * W} cy={S.bowl.y * H} rx="96" ry="44" fill="transparent" /></g>
          <g id="bell" onClick={ring} style={{ cursor: 'pointer', pointerEvents: 'auto' }}>
            <rect x={S.bell.x * W - 48} y={S.bell.y * H - 42} width="96" height="84" fill="transparent" />
            {phase === 'fill' && inBowl > 0 && <ellipse cx={S.bell.x * W} cy={S.bell.y * H + 16} rx="54" ry="24" fill="none" stroke="#67e8f9" strokeWidth="4"><animate attributeName="opacity" values="0;.9;0" dur="1.8s" repeatCount="indefinite" /></ellipse>}
          </g>
          {items.filter(i => i.place !== 'gone').map(i => { const mine = held && held.id === i.id && held.moved, p = mine ? held : target(i); return (
            <g key={i.id} id={'biscuit-' + i.id} onPointerDown={e => grab(i.id, e)} style={{ cursor: 'grab', pointerEvents: phase === 'fill' ? 'auto' : 'none', touchAction: 'none' }}>
              <ellipse cx={p.x} cy={p.y} rx={i.place === 'bowl' ? 33 : 40} ry="33" fill="transparent" />{/* finger-sized: they may overlap, one biscuit is as good as another */}{flat && bone(p.x, p.y, 0.95, -14)}
            </g>); })}
        </svg>
      </Live3D>
    </Panel>
  );
}
