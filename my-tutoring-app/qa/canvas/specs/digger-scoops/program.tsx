function Display({ params, lumina }) {
  // Preschool. An excavator, a heap of earth and a dump truck, in the drawn scene `load-the-truck`. One tap on the
  // excavator is one scoop: it digs, swings over and drops the earth in the truck, where each scoop stays its own heap.
  // A tap on the truck drives it away, and it comes back empty. A card shows how many.
  // params.want: scoops on the card (1-3). params.card: 'lumps' or 'dots' (what the card draws).
  // params.place: 'row' or 'scatter' (how the card lays them out). params.start: scoops already in the truck.
  const want = Math.max(1, Math.min(3, Number(params.want) || 2));
  const dots = params.card === 'dots', scatter = params.place === 'scatter';
  const ROOM = 5, began = Math.max(0, Math.min(ROOM, Number(params.start) || 0));
  const DIG = 2900, LANDS = 0.79, LEAVE = 1500; // ms for one dig, when in it the earth is in the truck, ms to drive off

  const [ready, setReady] = useState(false);
  const [n, setN] = useState(began);           // scoops asked for
  const [landed, setLanded] = useState(began); // scoops in the truck; taps ahead of it wait their turn
  const [dig, setDig] = useState(0);           // digs done, and how far into this one
  const [truck, setTruck] = useState({ x: 0, y: 0, size: 1, ms: 0, roll: 0 });
  const [away, setAway] = useState(false);
  const [sent, setSent] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [dust, setDust] = useState({ dig: 0, drop: 0 }); // the same for any count
  const busy = useRef(false), lastTap = useRef(0);

  // One movement at a time: run(ms, each frame, at the end).
  const run = (ms, step, end) => {
    busy.current = true;
    const t0 = performance.now();
    const tick = () => { const u = Math.min(1, (performance.now() - t0) / ms); step(u); if (u < 1) requestAnimationFrame(tick); else { busy.current = false; end(); } };
    requestAnimationFrame(tick);
  };

  // Every tap is one scoop, however fast the taps come: the arm works through them one at a time. Scoops asked for while
  // the truck is away wait for it.
  useEffect(() => {
    if (!ready || away || busy.current || landed >= n || dig % 1) return;
    const from = dig;
    let down = false, dug = false;
    run(DIG, u => {
      setDig(from + Math.min(u, 0.9999));
      if (!dug && u > 0.24) { dug = true; setDust(d => ({ ...d, dig: d.dig + 1 })); }
      if (!down && u >= LANDS) { down = true; setLanded(k => k + 1); setDust(d => ({ ...d, drop: d.drop + 1 })); }
    }, () => setDig(from + 1));
  }, [ready, n, away, dig]);

  const digging = dig % 1 > 0;
  useEffect(() => {
    // The goal is the truck as the child sees it: every scoop asked for is in it.
    lumina.goal(n === want && landed === n && !away);
    lumina.scene({ card: `a picture of ${want} ${dots ? 'dots' : want === 1 ? 'scoop of dirt' : 'scoops of dirt'}`, scoopsInTheTruck: away ? 0 : landed, scoopsWaitingForTheDigger: n - landed, ...(began ? { scoopsInTheTruckAtTheStart: began } : {}), truckDroveAwayToEmpty: sent ? 'yes' : 'no' });
  }, [n, landed, away, sent]);

  const scoop = () => {
    const t = performance.now();
    if (t - lastTap.current < 180) return; // a double tap by accident is one
    lastTap.current = t; setTapped(true);
    if (n < ROOM) setN(n + 1);
  };
  const drive = () => {
    if (away || busy.current || !landed) return; // the arm is over the truck: it is safe to touch
    setAway(true); setSent(true); setN(0);
    const gone = { x: -78, y: 17, size: 1.3 }, roll = truck.roll;
    setTruck({ ...gone, ms: LEAVE, roll });
    run(LEAVE, u => setTruck(k => ({ ...k, roll: roll + u })), () => {
      setLanded(0);
      setTruck({ x: 0, y: 0, size: 1, ms: LEAVE, roll: roll + 1 });
      run(LEAVE, u => setTruck(k => ({ ...k, roll: roll + 1 - u })), () => setAway(false));
    });
  };

  const W = 680, H = 440, CX = 170, CY = 66;
  const hide = Array.from({ length: ROOM }, (_, i) => i + 1).filter(k => k > landed).map(k => `scoop-${k}`);
  const waiting = Math.max(0, n - landed - (digging && dig % 1 < LANDS ? 1 : 0));
  const marks = scatter ? [[[0, 0]], [[-36, -14], [34, 16]], [[-46, 14], [2, -18], [48, 12]]][want - 1] : Array.from({ length: want }, (_, i) => [(i - (want - 1) / 2) * 56, 0]);
  // A scoop of earth as the truck holds it: a small rough heap in the night look, with a bright line round it.
  const heap = (x, y, s) => <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -24 14 L -19 2 L -9 -6 L -3 -16 L 8 -14 L 15 -3 L 23 4 L 25 14 Z" fill="#7a4a26" />
    <path d="M -24 14 L -19 2 L -9 -6 L -4 6 L -10 14 Z" fill="#a86a3a" /><path d="M -9 -6 L -3 -16 L 8 -14 L 6 -1 L -4 6 Z" fill="#c08552" />
    <path d="M 8 -14 L 15 -3 L 23 4 L 12 7 L 6 -1 Z" fill="#8d5830" /><path d="M -4 6 L 6 -1 L 12 7 L 8 14 L -10 14 Z" fill="#94603a" />
    {[[7, 0.14], [2, 1]].map(([w, o]) => <path key={w} d="M -24 14 L -19 2 L -9 -6 L -3 -16 L 8 -14 L 15 -3 L 23 4 L 25 14 Z" fill="none" stroke="#f0b98a" strokeOpacity={o} strokeWidth={w} strokeLinejoin="round" />)}
  </g>;

  return (
    <Panel>
      <DrawnScene scene="load-the-truck" w={W} h={H} box={{ x: 0, y: 92, w: W }} onReady={() => setReady(true)}
        layers={{ truck: { x: truck.x, y: truck.y, size: truck.size, ms: truck.ms, ease: truck.x ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.1,.5,.5,1)', time: truck.roll, hide }, excavator: { time: dig } }}>
        <Art.Defs />
        <g id="card" style={{ pointerEvents: 'none' }}>
          <rect x={CX - 94} y={CY - 46} width="188" height="92" rx="20" fill="#60a5fa" fillOpacity="0.1" stroke="#60a5fa" strokeOpacity="0.8" strokeWidth="2" />
          {marks.map(([x, y], i) => dots ? <circle key={i} cx={CX + x} cy={CY + y} r="18" fill="#e0f2fe" /> : <g key={i}>{heap(CX + x, CY + y + 2, 1)}</g>)}
        </g>
        <g id="truck" style={{ cursor: 'pointer' }} onClick={drive}><rect x="8" y="180" width="326" height="230" fill="transparent" /></g>
        <g id="digger" style={{ cursor: 'pointer' }} onClick={scoop}>
          <rect x="340" y="110" width="336" height="320" fill="transparent" />
          {!tapped && <ellipse cx="386" cy="377" rx="62" ry="19" fill="none" stroke="#67e8f9" strokeWidth="4"><animate attributeName="opacity" values="0;.9;0" dur="1.6s" repeatCount="indefinite" /></ellipse>}
          {Array.from({ length: waiting }, (_, k) => <g key={k}>{heap(486 + k * 44, 408, 0.72)}</g>)}
        </g>
        <Art.Burst x={386} y={372} kind="dust" play={dust.dig || null} />
        <Art.Burst x={232} y={250} kind="dust" play={dust.drop || null} size={0.8} />
      </DrawnScene>
    </Panel>
  );
}
