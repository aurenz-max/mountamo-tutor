function Display({ params, lumina }) {
  // Preschool. Two dump trucks, each with one thing in its bed already, and a few things on the ground. The child drags
  // each thing to the truck that carries its kind. A thing beside its own kind lies flat; beside the other kind it will
  // not settle and rocks on top. It stays where the child put it and can be moved.
  // params.trucks: the two samples. params.things: what lies on the ground. Kinds: 'rock', 'pebble', 'log', 'stick',
  // 'red', 'yellow' (bricks), 'big', 'small' (the same rock in two sizes).
  // It stands in the kit's Art.Scene (a meadow by day, its ground dug to dirt); every thing let go lands with a squash
  // and a puff of dust, in a truck or on the ground.
//ART
  const W = 680, H = 440, G = 258, S = 1.06, BW = 160;
  const FAMILY = { rock: 'rock', pebble: 'rock', log: 'log', stick: 'log', red: 'red', yellow: 'yellow', big: 'big', small: 'small' };
  const NAMES = { rock: 'rock', pebble: 'little rock', log: 'log', stick: 'little log', red: 'red brick', yellow: 'yellow brick', big: 'big rock', small: 'small rock' };
  const trucks = (Array.isArray(params.trucks) && params.trucks.length === 2 ? params.trucks : ['rock', 'log']).map(k => (FAMILY[k] ? k : 'rock'));
  const things = (Array.isArray(params.things) && params.things.length ? params.things : ['rock', 'log']).filter(k => FAMILY[k]).slice(0, 4);
  const [beds, setBeds] = useState([[], []]);
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, id: 0 });
  const svgRef = useRef(null);
  const where = id => beds.findIndex(b => b.includes(id));
  const fits = (id, j) => FAMILY[things[id]] === FAMILY[trucks[j]];

  useEffect(() => {
    lumina.goal(things.every((_, id) => { const j = where(id); return j >= 0 && fits(id, j); }));
    const list = j => [NAMES[trucks[j]], ...beds[j].map(id => NAMES[things[id]])];
    lumina.scene({ inTheBlueTruck: list(0), inTheRedTruck: list(1), onTheGround: things.filter((_, id) => where(id) < 0).map(k => NAMES[k]) });
  }, [beds]);

  const LEN = MA.truckLen(BW) * S, xs = [(W - 2 * LEN - 24) / 2, (W - 2 * LEN - 24) / 2 + LEN + 24];
  const SIZE = { rock: 30, pebble: 20, log: 17, stick: 13, red: 19, yellow: 19, big: 36, small: 17 }; // half the height
  const slot = (j, k, kind) => ({ x: xs[j] + (8 + [35, 95, 140, 64, 118][k]) * S, y: G + 14 + (-50 - SIZE[kind] - (k > 2 ? 40 : 0)) * S });
  const home = id => ({ x: W / 2 + (id - (things.length - 1) / 2) * 150, y: 372 + (id % 2) * 8 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), id = drag.id;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const j = p.y < G + 46 ? (p.x < (xs[0] + LEN + xs[1]) / 2 ? 0 : 1) : -1;
    if (j >= 0 && j === where(id)) return;
    setLands(q => ({ n: q.n + 1, id }));
    setBeds(bs => bs.map((b, i) => (i === j ? [...b, id] : b.filter(x => x !== id))));
  };

  const rock = r => <g transform={`scale(${r / 25})`}>
    <path d="M -29 14 L -25 -8 L -11 -22 L 9 -25 L 25 -11 L 30 9 L 21 23 L -19 25 Z" fill="#8b949e" stroke="#374151" strokeWidth="2" strokeLinejoin="round" />
    <path d="M -25 -8 L -11 -22 L 9 -25 L 3 -8 L -13 -1 Z" fill="#d1d5db" /><path d="M 9 -25 L 25 -11 L 30 9 L 14 6 L 3 -8 Z" fill="#9ca3af" /><path d="M -13 -1 L 3 -8 L 14 6 L 5 25 L -10 25 Z" fill="#7b8490" /><path d="M 14 6 L 30 9 L 21 23 L 5 25 Z" fill="#545d69" /><path d="M -29 14 L -25 -8 L -13 -1 L -10 25 L -19 25 Z" fill="#9aa3ad" />
    <path d="M -19 -10 L -8 -18" stroke="#fff" strokeWidth="2.5" opacity="0.6" strokeLinecap="round" /><circle cx="-2" cy="10" r="2" fill="#374151" opacity="0.5" /><circle cx="18" cy="14" r="1.6" fill="#1f2937" opacity="0.5" />
  </g>;
  const log = (h, len) => <g>
    <rect x={-len / 2} y={-h} width={len} height={h * 2} rx={h * 0.5} fill="#8a5227" /><rect x={-len / 2} y={-h} width={len} height={h * 2} rx={h * 0.5} fill="url(#rlBark)" stroke="#3f2110" strokeWidth="2" />
    {[-0.3, 0.05, 0.28].map((u, i) => <path key={i} d={`M ${u * len} ${-h * 0.55 + i * h * 0.5} q 9 -4 18 0`} stroke="#4a2812" strokeWidth="2" fill="none" />)}<ellipse cx={-len * 0.12} cy={h * 0.15} rx="5" ry="3.5" fill="#5c3417" stroke="#3f2110" strokeWidth="1.5" />
    <ellipse cx={len / 2 - 2} rx={h * 0.6} ry={h} fill="#e6b877" stroke="#5c3417" strokeWidth="2" /><ellipse cx={len / 2 - 2} rx={h * 0.36} ry={h * 0.62} fill="none" stroke="#a9713f" strokeWidth="1.5" /><ellipse cx={len / 2 - 2} rx={h * 0.14} ry={h * 0.26} fill="#a9713f" />
  </g>;
  const brick = c => <g transform="translate(-30 -13)">{MA.slab(0, 0, 56, 32, c, 2, 0.9)}{[9, 22, 35].map(x => <ellipse key={x} cx={x + 4} cy="-3" rx="4.2" ry="1.9" fill="#000" opacity="0.4" />)}<path d="M 4 9 H 46 M 4 18 H 46" stroke="#000" strokeOpacity="0.12" strokeWidth="2" /></g>;
  const draw = k => ({ rock: () => rock(29), pebble: () => rock(19), big: () => rock(35), small: () => rock(17), log: () => log(17, 72), stick: () => log(13, 50), red: () => brick('#dc2626'), yellow: () => brick('#facc15') })[k]();

  const restAt = id => { const j = where(id); return j >= 0 ? slot(j, 1 + beds[j].indexOf(id), things[id]) : home(id); };
  const thingEl = id => {
    const held = drag && drag.id === id, j = where(id), kind = things[id];
    const odd = j >= 0 && !held && !fits(id, j);
    const q = restAt(id), p = held ? drag : odd ? { x: q.x, y: q.y - (beds[j].indexOf(id) > 1 ? 4 : 16) } : q;
    return <g key={id} id={'thing-' + id} onPointerDown={e => grab(id, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <circle r="46" fill="transparent" />
      {!held && j < 0 && <ellipse cy={SIZE[kind] * S} rx="36" ry="7" fill="#000" opacity="0.28" />}
      <Art.Bounce play={lands.id === id ? lands.n : 0} kind="squash"><g className={odd ? 'rlRock' : ''}><g transform={`scale(${held ? S * 1.12 : S})`}>{draw(kind)}</g></g></Art.Bounce>
    </g>;
  };
  const look = j => ({ bw: BW, bh: 48, lip: 6, color: ['#2563eb', '#dc2626'][j], bed: '#64748b' });
  const at = (j, body) => <g transform={`translate(${xs[j]} ${G + 14}) scale(${S})`}>{body}</g>;
  const ids = things.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        {MA.defs()}
        <defs><linearGradient id="rlBark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></linearGradient><style>{`.rlRock{animation:rlRock .55s ease-in-out infinite alternate;transform-origin:0 24px}@keyframes rlRock{from{transform:rotate(-15deg)}to{transform:rotate(15deg)}}`}</style></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={G} decor={false} sun={{ x: 600, y: 60 }}>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G} V ${H} H 0 Z`} fill="url(#maDirt)" />
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.6" />
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G}`} fill="none" stroke="#86efac" strokeWidth="6" opacity="0.8" />
          {Array.from({ length: 22 }, (_, i) => { const y = G + 18 + ((i * 53) % Math.max(20, H - G - 34)); return <ellipse key={i} cx={(i * 137) % W} cy={y} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />; })}
          {[0, 1].map(j => <Art.Shadow key={j} x={xs[j] + LEN / 2} y={G + 16} w={LEN * 0.95} h={9} />)}
        </g>
        {[0, 1].map(j => <g key={j} id={'truck-' + j} style={{ pointerEvents: 'none' }}>{at(j, <g>{MA.truckBase(look(j))}{MA.bedAt(0, MA.bedBack(look(j)))}</g>)}
          {(() => { const q = slot(j, 0, trucks[j]); return <g transform={`translate(${q.x} ${q.y}) scale(${S})`}>{draw(trucks[j])}</g>; })()}</g>)}
        {ids.filter(i => !(drag && drag.id === i)).map(thingEl)}
        {[0, 1].map(j => <g key={'f' + j} style={{ pointerEvents: 'none' }}>{at(j, MA.bedAt(0, MA.bedFront(look(j))))}</g>)}
        {drag && thingEl(drag.id)}
        {lands.n > 0 && <Art.Burst x={restAt(lands.id).x} y={restAt(lands.id).y + SIZE[things[lands.id]] * S} kind="dust" play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
