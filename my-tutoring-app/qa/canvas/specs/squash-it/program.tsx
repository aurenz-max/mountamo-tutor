function Display({ params, lumina }) {
  // Things wait on the curb above a garbage truck drawn cut open. Tapping a thing throws it into the truck if there is
  // room; every thing takes two spaces. Tapping Squash pushes the packer blade: soft things are pressed down to one
  // space and stay packed, hard things keep their two spaces. A thing not yet packed can be tapped back out.
  // params.items: the things on the curb, in order (up to 6), by kind: box, teddy, sponge, shirt (soft); brick, rock, ball, log (hard).
  // params.space: spaces in the truck (2-8).
  // params.presses: how many times the blade can be used.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );
  // A lorry's cab facing right: raked windscreen, door, lamp and bumper. (x, y) is its top left corner.
  const cab = (x, y, w, h, color = '#2563eb') => (
    <g transform={`translate(${x} ${y})`}>
      {paint(color, <path d={`M 0 ${h} V 6 Q 0 0 6 0 H ${w * 0.62} Q ${w * 0.7} 0 ${w * 0.74} 5 L ${w * 0.88} ${h * 0.46} L ${w * 0.96} ${h * 0.52} Q ${w} ${h * 0.55} ${w} ${h * 0.62} V ${h} Z`} />)}
      <path d={`M ${w * 0.2} ${h * 0.46} V ${h * 0.14} H ${w * 0.6} Q ${w * 0.65} ${h * 0.14} ${w * 0.67} ${h * 0.18} L ${w * 0.78} ${h * 0.46} Z`} fill="#17466b" stroke="#a5dcff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M ${w * 0.27} ${h * 0.42} L ${w * 0.4} ${h * 0.18} H ${w * 0.5} L ${w * 0.37} ${h * 0.42} Z`} fill="#e0f2fe" opacity="0.45" />
      <path d={`M ${w * 0.16} ${h * 0.1} V ${h * 0.92} M ${w * 0.56} ${h * 0.46} V ${h * 0.92}`} stroke="#0b1224" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <rect x={w * 0.4} y={h * 0.55} width={w * 0.11} height={Math.max(1.6, h * 0.045)} rx="1" fill="#e2e8f0" />
      <circle cx={w * 0.92} cy={h * 0.7} r={h * 0.075} fill="#fff3b0" stroke="#fde68a" strokeWidth="1" />
      <rect x={w * 0.8} y={h * 0.88} width={w * 0.26} height={h * 0.12} rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" /><Art.Stars w={w} h={G - 50} n={24} seed={5} dots />
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );

  const KINDS = {
    box: { e: '📦', name: 'cardboard box', soft: true }, teddy: { e: '🧸', name: 'teddy bear', soft: true },
    sponge: { e: '🧽', name: 'sponge', soft: true }, shirt: { e: '👕', name: 'shirt', soft: true },
    brick: { e: '🧱', name: 'brick', soft: false }, rock: { e: '🪨', name: 'rock', soft: false },
    ball: { e: '🎳', name: 'bowling ball', soft: false }, log: { e: '🪵', name: 'log', soft: false },
  };
  const items = (Array.isArray(params.items) && params.items.length ? params.items : ['box', 'box', 'box', 'box'])
    .slice(0, 6).map(k => (KINDS[k] ? k : 'box'));
  const space = Math.max(2, Math.min(8, Number(params.space) || 6));
  const presses = Math.max(1, Math.min(3, Number(params.presses) || 1));

  const [inTruck, setInTruck] = useState([]); // { i, packed, flat } in the order thrown in
  const [pressed, setPressed] = useState(0);
  // A thing tapped when the truck has no room for it: it shakes and the truck says No room (a fact, not a verdict).
  const [noRoom, setNoRoom] = useState(null); // { i, n }
  useEffect(() => { if (!noRoom) return undefined; const id = setTimeout(() => setNoRoom(null), 1600); return () => clearTimeout(id); }, [noRoom]);
  const size = t => (t.flat ? 1 : 2);
  const filled = inTruck.reduce((s, t) => s + size(t), 0);
  const pressesLeft = presses - pressed;
  const canSquash = pressesLeft > 0 && inTruck.some(t => !t.packed);

  const tap = i => {
    const at = inTruck.findIndex(t => t.i === i);
    if (at < 0) {
      if (filled + 2 <= space) { setNoRoom(null); setInTruck(inTruck.concat([{ i, packed: false, flat: false }])); }
      else setNoRoom({ i, n: (noRoom ? noRoom.n : 0) + 1 });
      return;
    }
    if (!inTruck[at].packed) setInTruck(inTruck.filter(t => t.i !== i));
  };
  const squash = () => {
    if (!canSquash) return;
    setInTruck(inTruck.map(t => (t.packed ? t : { i: t.i, packed: true, flat: KINDS[items[t.i]].soft })));
    setPressed(pressed + 1);
  };

  const facts = JSON.stringify([inTruck, pressed, noRoom && noRoom.i]);
  useEffect(() => {
    lumina.goal(inTruck.length === items.length);
    lumina.scene({
      onTheCurb: items.filter((_, i) => !inTruck.some(t => t.i === i)).map(k => KINDS[k].name),
      inTheTruck: inTruck.map(t => ({ thing: KINDS[items[t.i]].name, looks: t.flat ? 'squashed flat, one space' : 'full size, two spaces', packedByBlade: t.packed })),
      truckSpaces: space,
      spacesFilled: filled,
      squashesLeft: pressesLeft,
      lastTry: noRoom ? 'the ' + KINDS[items[noRoom.i]].name + ' did not fit: no room left in the truck' : undefined,
    });
  }, [facts]);

  // ---------- the drawing ----------
  const W = 680, H = 352, CELL = 60;
  const HX = 34, HY = 196, HH = 92;
  const cabX = HX + space * CELL + 6;
  const thing = i => {
    const k = KINDS[items[i]], at = inTruck.findIndex(t => t.i === i);
    let x, y, w, flat = false, packed = false;
    if (at < 0) { x = 40 + i * 100; y = 44; w = 88; }
    else {
      const before = inTruck.slice(0, at).reduce((s, t) => s + size(t), 0);
      flat = inTruck[at].flat; packed = inTruck[at].packed;
      w = size(inTruck[at]) * CELL - 8; x = HX + before * CELL + 4; y = HY + 8;
    }
    return (
      <g key={'item' + i + (noRoom && noRoom.i === i ? '-bump' + noRoom.n : '')} id={'item-' + (i + 1)} onClick={() => tap(i)} style={{ cursor: packed ? 'default' : 'pointer' }}>
        {noRoom && noRoom.i === i ? <animateTransform attributeName="transform" type="translate" values="0 0;-10 0;10 0;-7 0;7 0;0 0" dur="0.45s" repeatCount="1" /> : null}
        <rect x={x} y={y} width={w} height="76" rx="12" fill={at < 0 ? '#1e293b' : '#334155'} stroke="#64748b" strokeWidth="2" />
        <g transform={'translate(' + (x + w / 2) + ' ' + (y + 40) + ') scale(' + (flat ? 0.5 : 1) + ' 1)'}>
          <Drawn textAnchor="middle" dominantBaseline="middle" fontSize="56" lift>{k.e}</Drawn>
        </g>
      </g>
    );
  };

  return (
    <Panel title="Packer Truck" caption="Tap a thing to throw it in the truck. Tap Squash to push the blade.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        {night(W, H, HY + HH + 44)}
        <rect y={HY + HH + 44} width={W} height={H} fill="#222c42" /><path d={`M 0 ${HY + HH + 44} H ${W}`} stroke="#8ea3c7" strokeWidth="2" />
        <rect x="24" y="132" width="632" height="8" rx="4" fill="#5b6b88" stroke="#a9b8d0" strokeWidth="1.2" />
        <g id="truck">
          <rect x={HX - 6} y={HY - 6} width={space * CELL + 12} height={HH + 12} rx="10" fill="#0b1626" stroke="#34a67f" strokeWidth="4" />
          {Array.from({ length: space }, (_, c) => (
            <rect key={'cell' + c} x={HX + c * CELL + 4} y={HY + 8} width={CELL - 8} height="76" rx="10" fill="none" stroke="#7f8fab" strokeWidth="2" strokeDasharray="6 5" />
          ))}
          <rect x={HX - 10} y={HY + HH + 7} width={space * CELL + 92} height="10" rx="4" fill="#475569" stroke="#94a3b8" strokeWidth="1.2" />
          {cab(cabX + 4, HY + 10, 76, HH - 1)}
          {tyre(HX + 40, HY + HH + 26, 18)}{tyre(cabX + 44, HY + HH + 26, 18)}
        </g>
        {noRoom ? <text id="no-room" x={HX + (space * CELL) / 2} y="172" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fbbf24">No room</text> : null}
        {items.map((_, i) => thing(i))}
        <g id="squash" onClick={squash} opacity={canSquash ? 1 : 0.35} style={{ cursor: canSquash ? 'pointer' : 'default' }}>
          <circle cx="640" cy="238" r="32" fill="#1e293b" stroke="#fbbf24" strokeWidth="3" />
          <text x="640" y="243" textAnchor="middle" fontSize="15" fontWeight="700" fill="#e2e8f0">Squash</text>
        </g>
        <g id="squashes-left" pointerEvents="none">
          {Array.from({ length: presses }, (_, p) => (
            <circle key={'p' + p} cx={640 - (presses - 1) * 13 + p * 26} cy="290" r="9" fill={p < pressesLeft ? '#fbbf24' : '#0f172a'} stroke="#fbbf24" strokeWidth="2.5" />
          ))}
        </g>
      </svg>
    </Panel>
  );
}
