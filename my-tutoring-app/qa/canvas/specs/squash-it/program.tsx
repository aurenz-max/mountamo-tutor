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
  // The kit's truck wheel, its middle at (cx, cy).
  const tyre = (cx, cy, r, key) => <Machine key={key} part="truck/wheel" pin="hub" x={cx} y={cy} s={r * 2} />;
  // The kit's flat-fronted cab, facing right, filling this box.
  const cab = (x, y, w, h) => <Machine part="truck/flat-cab-blue" x={x} y={y} w={w} h={h} />;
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
          <path d={`M ${HX - 6} ${HY - 6} l 14 -10 h ${space * CELL + 6} l -8 10 Z`} fill="#2f9a68" stroke="#7ff0b8" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x={HX - 6} y={HY - 6} width={space * CELL + 12} height={HH + 12} rx="4" fill="#0b1626" stroke="#7ff0b8" strokeWidth="6.4" /><rect x={HX - 6} y={HY - 6} width={space * CELL + 12} height={HH + 12} rx="4" fill="none" stroke="#12824a" strokeWidth="4.4" />
          {Array.from({ length: space }, (_, c) => (
            <rect key={'cell' + c} x={HX + c * CELL + 4} y={HY + 8} width={CELL - 8} height="76" rx="10" fill="none" stroke="#7f8fab" strokeWidth="2" strokeDasharray="6 5" />
          ))}
          <Machine part="truck/rail" x={HX - 4} y={HY + HH + 5} w={space * CELL + 30} h={16} />
          {cab(cabX + 4, HY + 10, 92, HH + 8)}
          {[HX + 40, HX + 82, cabX + 43].map(x => tyre(x, HY + HH + 26, 18, x))}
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
