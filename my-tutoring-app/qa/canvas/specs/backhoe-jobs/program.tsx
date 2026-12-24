function Display({ params, lumina }) {
  // A backhoe drawn large in side view with six parts the child can drop a card on: the front loader bucket, the cab,
  // the wheels, the stabilizer legs, the boom and the rear digging bucket. Job cards wait in a tray. The child drags
  // each card onto the part that does that job. A card rests on whatever part it is dropped on; nothing on the machine
  // is labelled and nothing changes when a card lands on the right part.
  // params.cards: card keys, 1-5 of them (always fewer than the six parts, so no card is forced).
  //   job cards:    dig, carry, still, drive, reach, see
  //   result cards: hole, truck, tracks, pads (what the job leaves behind, no machine and no words)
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
  // One scoop of a loose material: a rough lump with its lit and its shaded side. r is about half its width.
  const clod = (x, y, r, color, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${r / 11})`} style={{ pointerEvents: 'none' }}>
      <path d="M -11 4 L -9 -5 L -3 -10 L 5 -9.5 L 10.5 -3 L 10 5 L 4 10 L -6 9.5 Z" fill={color} stroke={Art.line(color)} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M -9 -5 L -3 -10 L 5 -9.5 L 2 -3 L -4 -1 Z" fill="#fff" opacity="0.26" />
      <path d="M 10.5 -3 L 10 5 L 4 10 L -6 9.5 L 3 3 L 2 -3 Z" fill="#000" opacity="0.24" />
    </g>
  );
  // A steel box beam of a digger's arm along a path.
  const beam = (d, w, key) => (
    <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
      <path d={d} stroke="#ffd766" strokeOpacity="0.14" strokeWidth={w + 11} /><path d={d} stroke="#ffdf87" strokeWidth={w + 3.4} />
      <path d={d} stroke="#b87409" strokeWidth={w} /><path d={d} stroke="#e9a920" strokeWidth={w * 0.62} transform={`translate(0 ${-w * 0.14})`} />
      <path d={d} stroke="#ffe08a" strokeOpacity="0.75" strokeWidth={Math.max(1, w * 0.13)} transform={`translate(0 ${-w * 0.27})`} />
    </g>
  );
  // An oil ram: a dark barrel and a bright rod.
  const ram = (x1, y1, x2, y2, w = 6) => {
    const mx = x1 + (x2 - x1) * 0.55, my = y1 + (y2 - y1) * 0.55;
    return <g strokeLinecap="round" style={{ pointerEvents: 'none' }}><line x1={mx} y1={my} x2={x2} y2={y2} stroke="#e2e8f0" strokeWidth={w * 0.45} /><line x1={x1} y1={y1} x2={mx} y2={my} stroke="#a9b8d0" strokeWidth={w + 1.6} /><line x1={x1} y1={y1} x2={mx} y2={my} stroke="#3b4a66" strokeWidth={w} /></g>;
  };
  const pin = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r} fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth={Math.max(1.4, r * 0.18)} /><circle cx={x} cy={y} r={r * 0.42} fill="#1e293b" /></g>;
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" /><Art.Stars w={w} h={G - 50} n={24} seed={5} dots />
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );

  const CARDS = {
    dig: { part: 'digger', word: 'Dig', says: 'dig a deep hole' },
    carry: { part: 'loader', word: 'Carry', says: 'carry a pile of dirt' },
    still: { part: 'legs', word: 'Hold still', says: 'stand still on legs' },
    drive: { part: 'wheels', word: 'Drive', says: 'drive along a road' },
    reach: { part: 'boom', word: 'Reach', says: 'reach far across a ditch' },
    see: { part: 'cab', word: 'See', says: 'see out' },
    hole: { part: 'digger', word: '', says: 'a deep hole in the ground' },
    truck: { part: 'loader', word: '', says: 'a truck full of dirt' },
    tracks: { part: 'wheels', word: '', says: 'tyre tracks in the mud' },
    pads: { part: 'legs', word: '', says: 'two round pad marks in the mud' },
  };
  const cards = (Array.isArray(params.cards) ? params.cards : ['dig', 'carry'])
    .filter((k, i, a) => CARDS[k] && a.indexOf(k) === i).slice(0, 5);

  // Each part: where it catches a card (a box on the drawing) and the name the tutor reads.
  const PARTS = {
    loader: { x: 48, y: 300, w: 147, h: 128, name: 'front loader bucket' },
    cab: { x: 285, y: 140, w: 130, h: 150, name: 'cab' },
    wheels: { x: 195, y: 335, w: 275, h: 93, name: 'wheels' },
    legs: { x: 470, y: 335, w: 112, h: 93, name: 'stabilizer legs' },
    boom: { x: 470, y: 100, w: 170, h: 200, name: 'long arm (boom)' },
    digger: { x: 590, y: 300, w: 125, h: 128, name: 'rear digging bucket' },
  };
  const PART_KEYS = Object.keys(PARTS);
  const centerOf = p => ({ x: PARTS[p].x + PARTS[p].w / 2, y: PARTS[p].y + PARTS[p].h / 2 });
  const partAt = pt => PART_KEYS.find(p => {
    const r = PARTS[p];
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }) || null;

  const [onPart, setOnPart] = useState(() => cards.map(() => null)); // part key per card, or null in the tray
  const [drag, setDrag] = useState(null); // { key, x, y }
  const svgRef = useRef(null);

  const goalMet = cards.length > 0 && cards.every((k, i) => onPart[i] === CARDS[k].part);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      machine: 'a backhoe in side view; its parts carry no labels',
      cards: cards.map((k, i) => ({
        card: CARDS[k].says,
        on: onPart[i] ? PARTS[onPart[i]].name : 'still in the tray',
      })),
      partsWithNoCard: PART_KEYS.filter(p => !onPart.includes(p)).map(p => PARTS[p].name),
    });
  }, [goalMet, onPart]);

  // ---------- layout ----------
  const W = 720, GROUND = 428, TRAY_Y = 446, TRAY_H = 150, H = TRAY_Y + TRAY_H + 4;
  const slot = i => ({ x: (W / (cards.length + 1)) * (i + 1), y: TRAY_Y + TRAY_H / 2 });
  const where = i => {
    const k = cards[i];
    if (drag && drag.key === k && drag.x !== undefined) return { x: drag.x, y: drag.y, s: 1 };
    if (onPart[i]) return { ...centerOf(onPart[i]), s: 0.78 };
    return { ...slot(i), s: 1 };
  };

  const onDown = (key, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ key });
  };
  const onMove = e => {
    if (!drag || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: pt.x, y: pt.y } : null));
  };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    const target = partAt(pt);
    const idx = cards.indexOf(drag.key);
    setOnPart(prev => {
      // One card per part: a card dropped on a taken part sends the card that was there back to the tray.
      const next = prev.map((p, i) => (i !== idx && target && p === target ? null : p));
      next[idx] = target;
      return next;
    });
    setDrag(null);
  };

  // ---------- the backhoe ----------
  const backhoe = (
    <g>
      {/* body and hood (not a drop target) */}
      {ram(300, 330, 196, 340, 7)}
      {paint('#d98a10', <path d="M 188 350 V 312 Q 188 302 198 301 L 302 296 V 350 Z" />)}
      {[0, 1, 2, 3].map(k => <path key={k} d={`M 198 ${315 + k * 7} H 236`} stroke="#5b3706" strokeWidth="3" strokeLinecap="round" />)}
      {paint('#d98a10', <path d="M 296 286 H 470 Q 480 286 480 296 V 350 H 296 Z" />)}
      <path d="M 300 342 H 476" stroke="#5b3706" strokeWidth="3" />
      <rect x="214" y="272" width="10" height="30" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle cx="192" cy="320" r="5" fill="#fff3b0" stroke="#fde68a" />

      <g id="part-loader">
        <rect x={PARTS.loader.x} y={PARTS.loader.y} width={PARTS.loader.w} height={PARTS.loader.h} fill="transparent" />
        {beam('M 208 318 L 150 352', 14)}
        {ram(202, 338, 158, 372, 9)}
        {paint('#64748b', <path d="M 162 330 Q 182 376 164 416 L 62 416 L 56 404 L 92 398 Q 104 354 128 334 Z" />)}
        <path d="M 150 344 Q 164 378 152 404 L 100 404" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        <path d="M 56 404 L 92 398" stroke="#f1f5f9" strokeWidth="4" strokeLinecap="round" />{pin(150, 352, 7)}
      </g>

      <g id="part-cab">
        <rect x={PARTS.cab.x} y={PARTS.cab.y} width={PARTS.cab.w} height={PARTS.cab.h} fill="transparent" />
        {paint('#d98a10', <path d="M 300 288 V 160 H 408 V 288 Z" />)}
        <path d="M 308 252 V 168 H 352 V 280 H 308 Z M 360 168 H 400 V 250 H 360 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M 314 236 L 334 172 H 348 L 326 244 Z M 366 232 L 384 172 H 394 L 376 232 Z" fill="#e0f2fe" opacity="0.4" />
        <path d="M 318 280 V 262 Q 318 256 326 256 H 340 M 326 256 V 226" stroke="#0b1224" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M 366 246 L 374 224" stroke="#0b1224" strokeWidth="4" strokeLinecap="round" />
        <rect x="341" y="222" width="6" height="16" rx="2" fill="#e2e8f0" />
        {paint('#e9a21a', <path d="M 290 160 Q 290 146 302 146 H 404 Q 416 146 416 160 Z" />)}
        <rect x="346" y="138" width="16" height="9" rx="3" fill="#fb923c" stroke="#fed7aa" strokeWidth="1.2" />
      </g>

      <g id="part-wheels">
        <rect x={PARTS.wheels.x} y={PARTS.wheels.y} width={PARTS.wheels.w} height={PARTS.wheels.h} fill="transparent" />
        {tyre(250, GROUND - 44, 44, 'front')}{tyre(412, GROUND - 54, 54, 'back')}
      </g>

      <g id="part-legs">
        <rect x={PARTS.legs.x} y={PARTS.legs.y} width={PARTS.legs.w} height={PARTS.legs.h} fill="transparent" />
        {ram(484, 326, 552, 414, 12)}
        {beam('M 478 330 L 532 412', 14)}
        {paint('#475569', <path d="M 504 426 L 512 412 H 556 L 564 426 Z" />)}{pin(532, 412, 5)}
      </g>

      <g id="part-boom">
        <rect x={PARTS.boom.x} y={PARTS.boom.y} width={PARTS.boom.w} height={PARTS.boom.h} fill="transparent" />
        {ram(498, 262, 566, 150, 8)}
        {beam('M 484 300 Q 512 168 588 130', 20)}
        {ram(552, 138, 606, 168, 7)}
        {beam('M 588 130 L 640 312', 14)}
        {pin(588, 130, 10)}{pin(484, 300, 10)}
      </g>

      <g id="part-digger">
        <rect x={PARTS.digger.x} y={PARTS.digger.y} width={PARTS.digger.w} height={PARTS.digger.h} fill="transparent" />
        {paint('#64748b', <path d="M 628 316 L 690 324 Q 700 372 670 398 L 622 404 L 634 386 L 640 340 Z" />)}
        <path d="M 684 334 Q 690 370 664 390" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        {[0, 1, 2, 3].map(t => <path key={t} d={`M ${622 + t * 11} ${403 - t * 1.4} l 3 13 l 7 -14 Z`} fill="#e2e8f0" />)}
        {pin(640, 318, 7)}
      </g>
    </g>
  );

  // ---------- card pictures (drawn on a dark card, centred at 0,0; picture area y -42..20) ----------
  const DIRT = '#6b3e1e', DIRT_L = '#e0a878', SKY = '#10264a';
  const INK = '#f8fafc', sw = { fill: 'none', stroke: INK, strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const ground = (y, h) => <g><rect x="-44" y={y} width="88" height={h} fill={DIRT} /><rect x="-44" y={y} width="88" height={h} fill={Art.fill.shade} /><path d={`M -44 ${y} H 44`} stroke={DIRT_L} strokeWidth="1.6" /></g>;
  const heap = (x, y, s) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M -24 0 L -18 -12 L -8 -18 L -2 -28 L 9 -26 L 15 -14 L 24 0 Z" fill="#8a5128" stroke={DIRT_L} strokeWidth="1.8" strokeLinejoin="round" /><path d="M -18 -12 L -8 -18 L -2 -28 L 9 -26 L 4 -12 L -6 -6 Z" fill="#b97c4a" /></g>;
  const picture = k => {
    if (k === 'dig') return (
      <g>
        {ground(-8, 32)}
        <path d="M -13 -9 L 13 -9 L 8 24 L -8 24 Z" fill="#070c18" />
        {[[-22, -22], [-31, -13], [20, -26], [29, -15], [10, -34]].map(([x, y], i) => clod(x, y, 4.6, '#8a5128', i))}
        <path d="M 0 -40 L 0 -16 M -6 -22 L 0 -15 L 6 -22" {...sw} />
      </g>
    );
    if (k === 'hole') return (
      <g>
        {ground(-6, 30)}
        <path d="M -17 -7 L 15 -7 L 10 24 L -11 24 Z" fill="#070c18" />
        {heap(30, -6, 0.62)}
      </g>
    );
    if (k === 'carry') return (
      <g>
        {ground(12, 12)}
        {heap(2, 1, 0.95)}
        {[-24, -14].map(y => <path key={y} d={`M -40 ${y + 12} H -26`} {...sw} stroke="#94a3b8" />)}
        <path d="M 22 -34 L 38 -34 M 32 -40 L 39 -34 L 32 -28" {...sw} />
      </g>
    );
    if (k === 'truck') return (
      <g>
        <rect x="-44" y="14" width="88" height="10" fill="#334155" /><path d="M -44 14 H 44" stroke="#94a3b8" strokeWidth="1.4" />
        {heap(-13, -11, 0.86)}
        {paint('#64748b', <path d="M -40 -13 H 13 V 6 H -34 Z" />)}
        {cab(14, -20, 25, 27)}
        {[-28, -14, 27].map(x => tyre(x, 8, 6.6, x))}
      </g>
    );
    if (k === 'still') return (
      <g>
        {ground(14, 10)}
        <path d="M -14 -2 L -28 11 M 14 -2 L 28 11" stroke="#ffdf87" strokeWidth="7" strokeLinecap="round" /><path d="M -14 -2 L -28 11 M 14 -2 L 28 11" stroke="#d98a10" strokeWidth="4.4" strokeLinecap="round" />
        {paint('#d98a10', <path d="M -22 -2 V -24 Q -22 -28 -18 -28 H 18 Q 22 -28 22 -24 V -2 Z" />)}
        <rect x="-37" y="10" width="18" height="5" rx="2" fill="#cbd5e1" /><rect x="19" y="10" width="18" height="5" rx="2" fill="#cbd5e1" />
      </g>
    );
    const mud = <g><rect x="-44" y="-44" width="88" height="68" fill="#5a3418" /><rect x="-44" y="-44" width="88" height="68" fill={Art.fill.shade} /></g>;
    if (k === 'pads') return (
      <g>
        {mud}
        {[-20, 20].map(x => <g key={x}><ellipse cx={x} cy="-8" rx="16" ry="12" fill="#1d0f06" stroke={DIRT_L} strokeWidth="2" /><path d={`M ${x - 12} -3 Q ${x} 6 ${x + 12} -3`} stroke="#8a5128" strokeWidth="2.4" fill="none" /></g>)}
      </g>
    );
    if (k === 'drive') return (
      <g>
        <rect x="-44" y="-44" width="88" height="68" fill="#14432c" />
        <path d="M -9 -44 L 9 -44 L 42 24 L -42 24 Z" fill="#334155" stroke="#cbd5e1" strokeWidth="1.6" />
        {[-38, -22, -3].map((y, i) => <rect key={y} x={-1.5 - i} y={y} width={3 + i * 2} height={9 + i * 4} fill="#fde047" />)}
      </g>
    );
    if (k === 'tracks') return (
      <g>
        {mud}
        {[-20, 20].map(x => (
          <g key={x}>
            <rect x={x - 11} y="-44" width="22" height="68" fill="#1d0f06" />
            {[-42, -32, -22, -12, -2, 8, 18].map(y => <path key={y} d={`M ${x - 11} ${y + 5} L ${x} ${y} L ${x + 11} ${y + 5}`} stroke="#a06a3c" strokeWidth="3" fill="none" />)}
          </g>
        ))}
      </g>
    );
    if (k === 'reach') return (
      <g>
        {ground(0, 24)}
        <path d="M -15 -1 L 15 -1 L 11 24 L -11 24 Z" fill="#070c18" /><path d="M -12.6 11 H 12.6 L 11 24 H -11 Z" fill="#1c6ea4" /><path d="M -12.6 11 H 12.6" stroke="#7dd3fc" strokeWidth="1.6" />
        <path d="M -30 -4 Q 0 -44 30 -6 M 22 -12 L 31 -5 L 33 -16" {...sw} />
      </g>
    );
    // see: an eye
    return (
      <g>
        <path d="M -34 -10 Q 0 -42 34 -10 Q 0 20 -34 -10 Z" fill="#f1f5f9" stroke="#e8b48c" strokeWidth="3.4" strokeLinejoin="round" />
        <circle cx="0" cy="-10.5" r="12" fill="#7a4a1e" stroke="#4a2a0e" strokeWidth="1.4" /><circle cx="0" cy="-10.5" r="5.6" fill="#0b1224" /><circle cx="-4" cy="-15" r="2.8" fill="#fff" />
        <path d="M -36 -20 Q 0 -52 36 -20" stroke="#a8663a" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      </g>
    );
  };

  const card = (k, i) => {
    const at = where(i);
    const word = CARDS[k].word;
    return (
      <g key={k} id={`card-${k}`} transform={`translate(${at.x}, ${at.y}) scale(${at.s})`}
        style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(k, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        <rect x="-50" y="-50" width="100" height="100" rx="10" fill="#1a2744" stroke="#fbbf24" strokeWidth="3" />
        <g transform={word ? 'translate(0, 0)' : 'translate(0, 10)'}>
          <clipPath id={`clip-${k}`}><rect x="-44" y="-44" width="88" height="68" rx="6" /></clipPath>
          <rect x="-44" y="-44" width="88" height="68" rx="6" fill={SKY} />
          <g clipPath={`url(#clip-${k})`}>{picture(k)}</g>
        </g>
        {word && <text x="0" y="42" textAnchor="middle" fill="#f8fafc" fontSize={word.length > 6 ? 15 : 18} fontWeight="700">{word}</text>}
      </g>
    );
  };

  const order = cards.map((_, i) => i).sort((a, b) => (drag && cards[a] === drag.key ? 1 : 0) - (drag && cards[b] === drag.key ? 1 : 0));

  return (
    <Panel title="Backhoe Jobs" caption="Drag a card onto a part of the backhoe.">
      <svg ref={svgRef} viewBox={`0 84 ${W} ${H - 84}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {night(W, GROUND + 10, GROUND)}
        {earth(0, GROUND, W, 14)}
        {backhoe}
        <rect x="0" y={TRAY_Y} width={W} height={TRAY_H} rx="12" fill="rgba(30,41,59,0.6)" stroke="#334155" strokeDasharray="5 5" />
        {cards.map((k, i) => (
          <rect key={`slot-${k}`} x={slot(i).x - 50} y={slot(i).y - 50} width="100" height="100" rx="10"
            fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 4" />
        ))}
        {order.map(i => card(cards[i], i))}
      </svg>
    </Panel>
  );
}
