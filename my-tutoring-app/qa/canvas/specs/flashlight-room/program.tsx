function Display({ params, lumina }) {
  // A room with the big light still on. The child marks (an eye) every toy that will still be seen once the big light
  // is off and only the flashlight is on. A toy is seen when the flashlight's light reaches it (inside the beam and
  // not behind the box) or when it makes its own light.
  // params.light {x, y, angle (degrees, 0 = right, 90 = down), spread (half-angle)}; params.toys [{id, kind, x, y}];
  // params.box {x, y, w, h} or null; params.showBeam draws the whole beam ('faint': the whole beam, dim; false: only
  // a start at the lens that fades out, so it shows a direction without reaching a toy).
  const light = params.light || { x: 70, y: 110, angle: 25, spread: 13 };
  const toys = Array.isArray(params.toys) ? params.toys : [
    { id: 'bear', kind: 'bear', x: 330, y: 231 },
    { id: 'ball', kind: 'ball', x: 200, y: 320 },
  ];
  const box = params.box || null;
  const beamMode = params.showBeam === 'faint' ? 'faint' : params.showBeam === false ? 'stub' : 'full';
  const showBeam = beamMode !== 'stub';

  const KINDS = {
    bear: { name: 'bear', emoji: '🧸' },
    ball: { name: 'ball', emoji: '⚽' },
    car: { name: 'car', emoji: '🚗' },
    duck: { name: 'duck', emoji: '🦆' },
    white: { name: 'white ball' },
    glow: { name: 'glow lamp', emits: true },
  };

  const [marked, setMarked] = useState({});

  const inBox = (x, y) => box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  const reached = toy => {
    const dx = toy.x - light.x;
    const dy = toy.y - light.y;
    const toward = (Math.atan2(dy, dx) * 180) / Math.PI;
    const off = Math.abs(((toward - light.angle + 540) % 360) - 180);
    if (off > light.spread) return false;
    for (let i = 1; i < 60; i++) if (inBox(light.x + (dx * i) / 60, light.y + (dy * i) / 60)) return false;
    return true;
  };
  const seen = toy => !!(KINDS[toy.kind] || {}).emits || reached(toy);
  const allRight = toys.every(t => !!marked[t.id] === seen(t));

  useEffect(() => {
    lumina.goal(allRight);
    lumina.scene({
      bigLight: 'on now, about to go off',
      flashlight: 'on',
      beamDrawn: beamMode === 'full' ? 'the whole beam' : beamMode === 'faint' ? 'the whole beam, dim' : 'only a start at the lens that fades out',
      box: box ? 'a box stands in the room' : 'no box',
      toys: toys.map(t => `${(KINDS[t.kind] || {}).name || t.kind}: ${marked[t.id] ? 'has an eye' : 'no eye'}`),
    });
  }, [allRight, marked]);

  const rad = (light.angle * Math.PI) / 180;
  const beamLen = showBeam ? 900 : 140;
  // The box's shadow: the part of the room behind the box as seen from the flashlight. The beam is masked by it, so
  // the light visibly stops at the box face.
  const shadow = (() => {
    if (!box) return null;
    const corners = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]];
    const rel = ([x, y]) => (((Math.atan2(y - light.y, x - light.x) * 180) / Math.PI - light.angle + 540) % 360) - 180;
    const sorted = corners.slice().sort((a, b) => rel(a) - rel(b));
    const far = ([x, y]) => { const dx = x - light.x, dy = y - light.y, k = 2000 / Math.hypot(dx, dy); return [light.x + dx * k, light.y + dy * k]; };
    const lo = sorted[0], hi = sorted[3];
    return [lo, far(lo), far(hi), hi].map(c => c.join(',')).join(' ');
  })();
  const edge = sign => {
    const a = rad + (sign * light.spread * Math.PI) / 180;
    return `${light.x + Math.cos(a) * beamLen},${light.y + Math.sin(a) * beamLen}`;
  };

  // A flashlight pointing right, its glass at 0.
  const torch3 = (k, on) => <g transform={`scale(${k})`} strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
    <rect x="-66" y="-10" width="46" height="20" rx="5" fill="#334155" /><rect x="-66" y="-10" width="46" height="20" rx="5" fill={Art.fill.shade} stroke="#cbd5e1" strokeWidth="1.6" />
    {[-58, -52, -46].map(x => <line key={x} x1={x} y1="-7" x2={x} y2="7" stroke="#0f172a" strokeOpacity="0.6" strokeWidth="2" />)}
    <path d="M -24 -11 L -16 -11 L -5 -18 L -5 18 L -16 11 L -24 11 Z" fill="#eab308" /><path d="M -24 -11 L -16 -11 L -5 -18 L -5 18 L -16 11 L -24 11 Z" fill={Art.fill.shade} stroke="#fde68a" strokeWidth="1.6" />
    <rect x="-40" y="-14" width="13" height="6" rx="3" fill="#f97316" stroke="#fed7aa" strokeWidth="1.2" />
    <rect x="-6" y="-19" width="7" height="38" rx="3" fill={on ? '#fef9c3' : '#64748b'} stroke="#f1f5f9" strokeWidth="1.4" />
  </g>;
  const picture = toy => {
    const kind = KINDS[toy.kind] || {};
    if (toy.kind === 'white') {
      return <g><circle cx={toy.x} cy={toy.y} r="19" fill="#eef2f8" /><circle cx={toy.x} cy={toy.y} r="19" fill={Art.fill.sheen} stroke="#ffffff" strokeWidth="1.8" /></g>;
    }
    if (toy.kind === 'glow') {
      return (
        <g>
          <circle cx={toy.x} cy={toy.y} r="44" fill={Art.fill.glow} />
          <path d={`M ${toy.x - 8} ${toy.y + 8} H ${toy.x + 8} L ${toy.x + 12} ${toy.y + 20} H ${toy.x - 12} Z`} fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx={toy.x} cy={toy.y - 4} r="16" fill="#fde047" /><circle cx={toy.x} cy={toy.y - 4} r="16" fill={Art.fill.sheen} stroke="#fef9c3" strokeWidth="2" />
        </g>
      );
    }
    return <Drawn x={toy.x} y={toy.y + 10} textAnchor="middle" fontSize="47" lift>{kind.emoji}</Drawn>;
  };

  return (
    <Panel title="Lights Out" caption="Tap a toy to put an eye on it. Tap it again to take the eye off.">
      <svg
        viewBox="0 0 680 380"
        style={{ width: '100%', height: 'auto', background: '#22335a', borderRadius: 12, border: '1px solid #1e293b', userSelect: 'none' }}
      >
        {/* Floor and the big light on the ceiling */}
        <Art.Defs />
        <rect width="680" height="352" fill="#263a66" /><rect width="680" height="352" fill={Art.fill.shade} opacity="0.35" />
        <path d="M 85 0 V 334 M 170 0 V 334 M 255 0 V 334 M 340 60 V 334 M 425 0 V 334 M 510 0 V 334 M 595 0 V 334" stroke="#8fb4e8" strokeOpacity="0.09" strokeWidth="2" />
        <rect x="0" y="338" width="680" height="14" fill="#2f477c" stroke="#8fb4e8" strokeOpacity="0.5" strokeWidth="1.4" />
        <rect x="0" y="352" width="680" height="28" fill={Art.fill.wood} /><line x1="0" y1="352" x2="680" y2="352" stroke="#e0a26a" strokeWidth="1.8" />
        <circle cx="340" cy="34" r="110" fill={Art.fill.glow} opacity="0.55" />
        <rect x="318" y="0" width="44" height="10" rx="2" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
        <path d="M 318 10 L 362 10 L 382 32 L 298 32 Z" fill="#fde9a8" stroke="#fff7d6" strokeWidth="2" strokeLinejoin="round" /><ellipse cx="340" cy="32" rx="42" ry="4" fill="#fffbe6" />
        <text x="340" y="54" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="700">big light</text>

        {/* The flashlight's light */}
        <defs>
          <linearGradient id="beam-fade" gradientUnits="userSpaceOnUse" x1={light.x} y1={light.y} x2={light.x + Math.cos(rad) * beamLen} y2={light.y + Math.sin(rad) * beamLen}>
            <stop offset="0" stopColor="#fde047" stopOpacity="0.6" />
            <stop offset="1" stopColor="#fde047" stopOpacity="0" />
          </linearGradient>
          {shadow && (
            <mask id="box-shadow" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="380">
              <rect x="0" y="0" width="680" height="380" fill="#fff" />
              <polygon points={shadow} fill="#000" />
            </mask>
          )}
        </defs>
        <polygon
          points={`${light.x},${light.y} ${edge(-1)} ${edge(1)}`}
          fill={showBeam ? '#fde047' : 'url(#beam-fade)'}
          opacity={beamMode === 'full' ? 0.26 : beamMode === 'faint' ? 0.12 : 1}
          mask={shadow && showBeam ? 'url(#box-shadow)' : undefined}
        />

        {box && (
          <g>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="2" fill="#a87443" /><rect x={box.x} y={box.y} width={box.w} height={box.h} rx="2" fill={Art.fill.shade} stroke="#f2cf9e" strokeWidth="2.2" />
            <rect x={box.x + 2} y={box.y + box.h / 2 - 6} width={box.w - 4} height="12" fill="#d9b483" opacity="0.7" />
            <text x={box.x + box.w / 2} y={box.y + 24} textAnchor="middle" fill="#fff7e6" fontSize="14" fontWeight="700">box</text>
          </g>
        )}

        {/* The flashlight */}
        <g transform={`translate(${light.x}, ${light.y}) rotate(${light.angle})`}>
          <g transform="translate(7 0)">{torch3(0.92, true)}</g>
        </g>

        {toys.map(toy => (
          <g key={toy.id}>
            <rect x={toy.x - 32} y={toy.y + 20} width="64" height="6" rx="2" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.2" />
            {picture(toy)}
            <text x={toy.x} y={toy.y + 40} textAnchor="middle" fill="#f1f5f9" fontSize="14" fontWeight="700">
              {(KINDS[toy.kind] || {}).name || toy.kind}
            </text>
            {marked[toy.id] && (
              <g transform={`translate(${toy.x}, ${toy.y - 40})`}>
                <circle r="17" fill="#0f172a" stroke="#22d3ee" strokeWidth="3" />
                <ellipse rx="11" ry="7" fill="#f8fafc" />
                <circle r="4.5" fill="#0f172a" />
              </g>
            )}
            <rect
              id={`toy-${toy.id}`}
              x={toy.x - 34}
              y={toy.y - 34}
              width="68"
              height="82"
              fill="transparent"
              style={{ cursor: 'pointer' }}
              onClick={() => setMarked(prev => ({ ...prev, [toy.id]: !prev[toy.id] }))}
            />
          </g>
        ))}
      </svg>
    </Panel>
  );
}
