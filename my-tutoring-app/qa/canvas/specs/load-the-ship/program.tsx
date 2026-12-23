function Display({ params, lumina }) {
  // Preschool. A cargo ship at a quay and a crane, in the drawn scene `harbour`. Six containers. A tap on a container on
  // the quay: the crane carries it onto the ship. A tap on one on the ship: the crane puts it back. A card shows how many.
  // params.want: containers on the card (1-5). params.card: 'boxes' or 'dots' (what the card draws).
  // params.place: 'row' or 'scatter' (how the card lays them out). params.start: containers on the ship already.
  const want = Math.max(1, Math.min(5, Number(params.want) || 2));
  const dots = params.card === 'dots', scatter = params.place === 'scatter';
  const COLOURS = ['yellow', 'red', 'blue', 'green', 'yellow', 'red'], ROOM = COLOURS.length;
  const began = Math.max(0, Math.min(ROOM, Number(params.start) || 0));
  const HIGH = 5.6, HOIST = 11.5, GRAB = 4; // metres: how high a container travels, the hoist's underside, the grab's top
  const dock = i => ({ x: -28 + i * 6.3, z: 15.6, y: -2.6 }), deck = i => ({ x: -17.3 + i * 6.3, z: 0, y: 0 });

  const [ready, setReady] = useState(false);
  const [spots, setSpots] = useState(COLOURS.map((_, i) => (i < began ? i : -1))); // each one's place on the ship, -1 on the quay
  const [queue, setQueue] = useState([]);     // tapped, waiting for the crane
  const [held, setHeld] = useState(null);     // on the crane: { id, on } where on is whether it has hold of it
  const [crane, setCrane] = useState({ x: 8, z: 4, y: HIGH });
  const [sea, setSea] = useState(0);
  const [tapped, setTapped] = useState(false);
  const at = useRef(crane), lastTap = useRef({ t: 0, id: -1 });

  useEffect(() => {
    if (!ready) return undefined;
    const t0 = performance.now(), clock = setInterval(() => setSea((performance.now() - t0) / 14000), 70);
    return () => clearInterval(clock);
  }, [ready]);

  // One straight movement of the crane to a point, starting and ending gently.
  const move = (to, ms, then) => {
    const from = at.current, t0 = performance.now();
    const tick = () => {
      const u = Math.min(1, (performance.now() - t0) / ms), e = u * u * (3 - 2 * u);
      at.current = { x: from.x + (to.x - from.x) * e, z: from.z + (to.z - from.z) * e, y: from.y + (to.y - from.y) * e };
      setCrane(at.current);
      if (u < 1) requestAnimationFrame(tick); else then();
    };
    requestAnimationFrame(tick);
  };
  const across = (a, b) => 260 + 16 * Math.hypot(a.x - b.x, a.z - b.z);

  // The crane works through the taps one at a time, however fast they come.
  useEffect(() => {
    if (!ready || held || !queue.length) return;
    const id = queue[0], aboard = spots[id] >= 0;
    const free = COLOURS.findIndex((_, k) => !spots.includes(k));
    const from = aboard ? deck(spots[id]) : dock(id), to = aboard ? dock(id) : deck(free);
    setQueue(q => q.slice(1));
    setHeld({ id, on: false });
    move({ ...from, y: HIGH }, across(at.current, from), () => move(from, 380, () => {
      setHeld({ id, on: true });
      setSpots(s => s.map((k, i) => (i === id ? -1 : k)));
      move({ ...from, y: HIGH }, 420, () => move({ ...to, y: HIGH }, across(from, to), () => move(to, 420, () => {
        setHeld({ id, on: false });
        setSpots(s => s.map((k, i) => (i === id ? (aboard ? -1 : free) : k)));
        move({ ...to, y: HIGH }, 300, () => setHeld(null));
      })));
    }));
  }, [ready, held, queue, spots]);

  const n = spots.filter(k => k >= 0).length;
  useEffect(() => {
    // The goal is the ship as the child sees it: that many are on it and the crane has nothing left to carry.
    lumina.goal(n === want && !held && !queue.length);
    lumina.scene({ card: `a picture of ${want} ${dots ? 'dots' : want === 1 ? 'container' : 'containers'}`, containersOnTheShip: n, containersOnTheQuay: ROOM - n - (held && held.on ? 1 : 0), containersWaitingForTheCrane: queue.length + (held ? 1 : 0), ...(began ? { containersOnTheShipAtTheStart: began } : {}) });
  }, [n, held, queue]);

  const tap = (id) => {
    const t = performance.now();
    if (lastTap.current.id === id && t - lastTap.current.t < 300) return; // a double tap by accident is one
    lastTap.current = { t, id }; setTapped(true);
    if (held && held.id === id) return;
    setQueue(q => (q.includes(id) ? q.filter(k => k !== id) : [...q, id])); // a second tap takes back the first
  };

  const W = 680, H = 420, box = { x: -483, y: -71, w: 1677 };
  const spot = (id) => (held && held.id === id && held.on ? crane : spots[id] >= 0 ? deck(spots[id]) : dock(id));
  // A layer moves along the ground by itself; its height is a shift up the picture, in stage units a metre.
  const lift = 9.77;
  const layer = (use, p, z, more) => ({ use, at: [p.x, p.z], dy: -p.y * lift, z, ...more });
  const layers = { sea: { use: 'sea', time: sea, z: 0 }, crane: { use: 'crane', z: 1 }, ship: { use: 'ship', z: 2 }, quay: { use: 'quay', z: 4 } };
  COLOURS.forEach((c, id) => {
    const flying = held && held.id === id && held.on;
    layers[`box${id}`] = layer(`box-${c}`, spot(id), flying ? 6 : spots[id] >= 0 ? 3 : 5, { hide: flying ? ['shadow'] : [] });
  });
  layers.grab = layer('grab', crane, 7);
  layers.hoist = { use: 'hoist', at: [crane.x, crane.z], z: 8 };
  layers.arm = { use: 'arm', at: [crane.x, 0], z: 9 };

  const CX = 572, CY = 350;
  const row = (gap) => Array.from({ length: want }, (_, i) => [(i - (want - 1) / 2) * gap, 0]);
  const marks = !scatter ? row(36) : [[[0, 0]], [[-36, -14], [34, 16]], [[-46, 14], [2, -18], [48, 12]], [[-50, -14], [-8, 18], [16, -20], [54, 12]], [[-62, 12], [-34, -20], [0, 16], [30, -18], [64, 14]]][want - 1];
  const small = (x, y) => <g transform={`translate(${x} ${y}) scale(.88)`}>
    <path d="M -17 -8 L -11 -15 L 17 -15 L 12 -8 Z" fill="#93c5fd" /><path d="M -17 -8 H 12 V 12 H -17 Z" fill="#3b82f6" /><path d="M 12 -8 L 17 -15 V 5 L 12 12 Z" fill="#1e40af" />
    <path d="M -11 -4 V 8 M -5 -4 V 8 M 1 -4 V 8 M 7 -4 V 8" stroke="#000" strokeOpacity="0.28" strokeWidth="2" />
  </g>;

  return (
    <Panel>
      <DrawnScene scene="harbour" w={W} h={H} box={box} onReady={() => setReady(true)} layers={layers}>
        {place => <>
          {[-0.9, 0.9].map(s => { const a = place(crane.x + s, crane.z, HOIST), b = place(crane.x + s, crane.z, crane.y + GRAB); return <line key={s} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0b1220" strokeWidth="1.8" />; })}
          <g id="card" style={{ pointerEvents: 'none' }}>
            <rect x={CX - 98} y={CY - 46} width="196" height="92" rx="20" fill="#0f2a63" fillOpacity="0.92" stroke="#93c5fd" strokeOpacity="0.85" strokeWidth="2" />
            <path d={`M ${CX - 84} ${CY - 41} H ${CX + 84}`} stroke="#fff" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
            {marks.map(([x, y], i) => dots ? <circle key={i} cx={CX + x} cy={CY + y} r="14" fill="#e0f2fe" /> : <g key={i}>{small(CX + x, CY + y + 2)}</g>)}
          </g>
          {COLOURS.map((c, id) => {
            const p = spot(id), low = place(p.x, p.z, p.y), waits = queue.includes(id);
            const x = low.x - 32.5, y = low.y - 47;
            return <g key={id} id={`box-${id + 1}`} style={{ cursor: 'pointer' }} onClick={() => tap(id)}>
              <rect x={x} y={y} width="65" height="65" fill="transparent" />
              {(waits || (!tapped && !began && id === 0)) && <rect x={x} y={y + 1} width="65" height="61" rx="12" fill="none" stroke="#67e8f9" strokeWidth="4">{!waits && <animate attributeName="opacity" values="0;.95;0" dur="1.6s" repeatCount="indefinite" />}</rect>}
            </g>;
          })}
        </>}
      </DrawnScene>
    </Panel>
  );
}
