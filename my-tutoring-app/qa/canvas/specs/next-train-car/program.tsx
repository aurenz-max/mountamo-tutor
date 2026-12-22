function Display({ params, lumina }) {
  // Preschool. A rail yard (the drawn scene `rail-yard`): a train with one car missing, and two loose cars on the near
  // track. The child drags a car into the empty place. Whichever car goes in, it couples and the pull runs down the train
  // from the engine back: each car is tugged in turn, its light comes on in its own colour and it sounds one of two
  // notes, one for each kind. So the pattern, or the break in it, can be seen and heard. It can be swapped until it is right.
  // params.cars: the train from the engine back, with '?' at the gap. params.siding: the two loose cars.
  // Kinds: 'red', 'blue', 'yellow', 'green', 'coal', 'logs'.
  const W = 680, H = 400, BEAT = 420, NEAR = 16;
  const LIGHT = { red: '#f87171', blue: '#60a5fa', yellow: '#fde047', green: '#4ade80', coal: '#cbd5e1', logs: '#e2a868' };
  const NAMES = { red: 'red car', blue: 'blue car', yellow: 'yellow car', green: 'green car', coal: 'coal car', logs: 'log car' };
  const cars = (Array.isArray(params.cars) && params.cars.includes('?') ? params.cars : ['red', 'blue', 'red', '?']).slice(0, 5);
  const siding = (Array.isArray(params.siding) ? params.siding : ['red', 'blue']).filter(k => LIGHT[k]).slice(0, 2);
  const gap = cars.indexOf('?'), wanted = cars[gap >= 2 ? gap - 2 : gap + 2], first = cars.find(k => k !== '?');
  const [on, setOn] = useState(null);
  const [drag, setDrag] = useState(null);
  const [beat, setBeat] = useState(null); // the car the pull has reached, -1 as the loose car couples
  const [tug, setTug] = useState(0);
  const [settled, setSettled] = useState(false); // the pull has reached the last car
  const svgRef = useRef(null), stop = useRef(() => {});
  const placeRef = useRef(null);

  useEffect(() => {
    lumina.goal(settled && on === wanted);
    lumina.scene({ trainFromTheEngineBack: cars.map(k => (k === '?' ? (on ? NAMES[on] : 'an empty place') : NAMES[k])), carsOnTheSiding: siding.filter(k => k !== on).map(k => NAMES[k]) });
  }, [on, settled]);
  useEffect(() => () => stop.current(), []);

  const kindAt = (i, put) => (cars[i] === '?' ? put : cars[i]);
  const pull = put => {
    stop.current(); setSettled(false);
    const t0 = performance.now(), wait = 260;
    let id, last = -2;
    const tick = () => {
      const t = performance.now() - t0 - wait, i = Math.floor(t / BEAT);
      if (i !== last && i < cars.length) { last = i; setBeat(i); if (i < 0) playSound('pop'); else playNote(kindAt(i, put) === first ? 'C4' : 'G4', { voice: 'xylophone' }); }
      setTug(t < 0 ? 0 : Math.sin(Math.min(1, (t % BEAT) / 260) * Math.PI));
      if (t < cars.length * BEAT) id = requestAnimationFrame(tick);
      else { setBeat(null); setTug(0); setSettled(true); }
    };
    id = requestAnimationFrame(tick);
    stop.current = () => { cancelAnimationFrame(id); setBeat(null); setTug(0); };
  };

  // The train stands with its middle in the middle of the stage. Metres: the engine is 13 long, a car 9.
  const LONG = 13 + 9 * cars.length, X0 = -LONG / 2, engineX = X0 + 6.6, carX = i => X0 + 17.5 + 9 * i;
  const home = k => (siding.indexOf(k) - 0.5) * 17 - 3.5;
  const SCALE = Math.min(14, 640 / LONG), wide = SCALE / 25 * 3240; // stage units to a metre along the track
  const box = { x: W / 2 - 0.503 * wide, y: 210 - 0.1244 * wide, w: wide };

  const point = e => svgPoint(svgRef.current.ownerSVGElement || svgRef.current, e);
  const grab = (k, e) => { if (drag) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); setDrag({ k, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const drop = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), k = drag.k, g = placeRef.current(carX(gap), 0, 2);
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    // A near miss couples too.
    if (Math.abs(p.x - g.x) < 95 && Math.abs(p.y - g.y) < 72) { setOn(k); pull(k); }
    else { playSound('tap'); if (on === k) { stop.current(); setOn(null); setSettled(false); } }
  };

  const back = i => (beat === i ? tug * 0.55 : 0);
  const layers = { yard: { use: 'yard' }, engine: { use: 'engine', at: [engineX - (beat === 0 ? tug * 0.5 : 0), 0], z: 20 } };
  cars.forEach((k, i) => { if (k !== '?') layers['train-' + i] = { use: 'car-' + k, at: [carX(i) - back(i), 0], time: back(i) * 0.2, z: 19 - i }; });
  siding.forEach(k => {
    const held = drag && drag.k === k, inTrain = on === k;
    layers['loose-' + k] = { use: 'car-' + k, at: inTrain ? [carX(gap) - back(gap), 0] : [home(k), NEAR], time: inTrain ? back(gap) * 0.2 : 0, z: held ? 40 : inTrain ? 19 - gap : 30,
      ...(held ? { dx: drag.x - drag.x0, dy: drag.y - drag.y0 } : { ms: beat === null || beat < 0 ? 240 : 0, ease: 'ease-out' }) };
  });

  const poly = pts => pts.map(p => `${p.x},${p.y}`).join(' ');
  return (
    <Panel>
      <DrawnScene scene="rail-yard" w={W} h={H} box={box} layers={layers}>
        {place => {
          placeRef.current = place;
          const G = carX(gap), g = place(G, 0, 2), at = (x, z, y) => place(G + x, z, y);
          return <g ref={svgRef} style={{ touchAction: 'none' }}>
            <g id="gap" style={{ pointerEvents: 'none' }}>
              <rect x={g.x - 40} y={g.y - 30} width="80" height="60" fill="transparent" />
              {!on && <g fill="#93c5fd" fillOpacity="0.16" stroke="#bfdbfe" strokeWidth="2.5" strokeDasharray="7 6" strokeLinejoin="round">
                <polygon points={poly([at(-4, 1.4, 0.6), at(4, 1.4, 0.6), at(4, 1.4, 3.9), at(-4, 1.4, 3.9)])} />
                <polygon points={poly([at(-4, 1.4, 3.9), at(4, 1.4, 3.9), at(4, -1.4, 3.9), at(-4, -1.4, 3.9)])} />
                <polygon points={poly([at(-4, 1.4, 0.6), at(-4, -1.4, 0.6), at(-4, -1.4, 3.9), at(-4, 1.4, 3.9)])} />
              </g>}
            </g>
            {cars.map((_, i) => { const kind = kindAt(i, on); if (beat === null || i > beat || !kind) return null; const a = place(carX(i) - 3.7, 2.5, 0), b = place(carX(i) + 3.7, 2.5, 0);
              return <g key={i} stroke={LIGHT[kind]} strokeLinecap="round" style={{ pointerEvents: 'none' }}><path d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} strokeWidth="14" opacity="0.3" /><path d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} strokeWidth="6" /></g>; })}
            {siding.map(k => { const c = on === k ? place(G, 0, 2) : place(home(k), NEAR, 2), held = drag && drag.k === k, dx = held ? drag.x - drag.x0 : 0, dy = held ? drag.y - drag.y0 : 0;
              return <g key={k} id={'car-' + k} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(k, e)} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
                <rect x={c.x + dx - 66} y={c.y + dy - 42} width="132" height="84" fill="transparent" /></g>; })}
          </g>;
        }}
      </DrawnScene>
    </Panel>
  );
}
