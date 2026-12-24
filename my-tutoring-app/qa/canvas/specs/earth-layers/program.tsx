function Display({ params, lumina }) {
  // Earth cut open, drawn to size except the crust (thickened so it can be seen). From the outside in: the crust we
  // live on (thin rock), the mantle (very hot rock that moves slowly), the outer core (liquid metal), the inner core
  // (solid metal, the hottest part). The child drags a drill down from the surface toward the middle.
  // params.colors: draw the layers' colours on the cut (false: plain rock, seen only inside the drill hole);
  // params.names: show each layer's name beside the hole once the drill has reached it; params.want: the layer
  // the drill tip must end in ('mantle' | 'outerCore' | 'innerCore'); params.start: how far down the drill starts (px).
  const colors = params?.colors !== false;
  const names = params?.names !== false;
  const want = ['mantle', 'outerCore', 'innerCore'].includes(params?.want) ? params.want : 'mantle';
  const [d, setD] = useState(typeof params?.start === 'number' ? params.start : 0);

  const W = 680, H = 536, CX = 340, TOP = 64, R = 228, CY = TOP + R; // R before d's start is clamped below
  const LAYERS = [
    { key: 'crust', name: 'crust: the rock we live on', to: 12, fill: '#92400e' },
    { key: 'mantle', name: 'mantle: hot rock that flows slowly', to: R * 0.45, fill: '#c2410c' },
    { key: 'outerCore', name: 'outer core: hot liquid metal', to: R * 0.81, fill: '#f59e0b' },
    { key: 'innerCore', name: 'inner core: solid metal, hottest', to: R, fill: '#fef3c7' },
  ];
  const layerAt = (v) => LAYERS.find((l) => v <= l.to) || LAYERS[3];
  const tipLayer = d < 2 ? null : layerAt(d);

  useEffect(() => {
    lumina.goal(want === 'innerCore' ? d >= LAYERS[2].to + 4 : !!tipLayer && tipLayer.key === want);
    const reached = LAYERS.filter((l, i) => d > (i === 0 ? 1 : LAYERS[i - 1].to)).map((l) => l.key);
    lumina.scene({
      view: 'Earth cut open like a peach, with a drill going straight down from the surface toward the middle',
      cut: colors ? 'the layers show as rings of colour on the cut' : 'the cut is plain rock colour; layers show only inside the drill hole',
      drill: d < 2 ? 'at the surface, not dug yet' : 'about ' + Math.round((d / R) * 10) + ' tenths of the way to the middle',
      layersShownBesideHole: names ? reached.map((k) => LAYERS.find((l) => l.key === k).name) : undefined,
    });
  }, [d]);

  const dig = (p) => setD(Math.max(0, Math.min(R, p.y - TOP)));

  const shaft = [];
  let from = 0;
  LAYERS.forEach((l) => {
    const a = from, b = Math.min(d, l.to);
    if (b > a) shaft.push({ key: l.key, y: TOP + a, h: b - a, fill: l.fill });
    from = l.to;
  });
  const labels = names ? LAYERS.map((l, i) => ({ l, top: i === 0 ? 0 : LAYERS[i - 1].to })).filter(({ top }) => d > top + 1) : [];

  const marks = [];
  for (let k = 0; k <= R; k += 6) marks.push(k);

  return (
    <Panel title="Dig to the Middle" caption="Drag the drill down or back up.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        <Art.Sky w={W} h={H} time="night" />
        {[[40, 60], [120, 24], [560, 40], [640, 110], [600, 220], [30, 210], [70, 400], [640, 420]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.3 + (k % 2) * 0.7} fill="#fff" opacity="0.6" />)}
        <circle cx={CX} cy={CY} r={R + 16} fill="#60a5fa" opacity="0.1" />
        {colors
          ? LAYERS.map((l, i) => <circle key={l.key} cx={CX} cy={CY} r={R - (i === 0 ? 0 : LAYERS[i - 1].to)} fill={l.fill} />)
          : <circle cx={CX} cy={CY} r={R} fill="#57534e" />}
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#23703f" strokeWidth="6" />
        <circle cx={CX} cy={CY} r={R + 3} fill="none" stroke="#3b82f6" strokeWidth="3" strokeDasharray="40 30" /><circle cx={CX} cy={CY} r={R + 5} fill="none" stroke="#7be38f" strokeOpacity="0.7" strokeWidth="1.4" />
        <Drawn x={CX - 70} y={TOP + 4} fontSize="42" textAnchor="middle">🏠</Drawn>
        <Drawn x={CX + 62} y={TOP + 3} fontSize="42" textAnchor="middle">🌳</Drawn>

        {shaft.map((s) => <rect key={s.key} x={CX - 19} y={s.y} width="38" height={s.h} fill={s.fill} stroke="#0f172a" strokeWidth="1" />)}
        {labels.reduce((acc, { l, top }) => {
          const want0 = TOP + Math.min(d, l.to) - Math.min(d - top, l.to - top) / 2 + 5;
          const prev = acc.length ? acc[acc.length - 1].y : -Infinity;
          acc.push({ l, y: Math.max(want0, prev + 32) }); // tags never cover each other
          return acc;
        }, []).map(({ l, y }) => {
          return (
            <g key={'n' + l.key}>
              <line x1={CX + 22} y1={y - 5} x2={CX + R * 0.0 + 40} y2={y - 5} stroke="#e2e8f0" strokeWidth="1.5" />
              <rect x={CX + 42} y={y - 19} width={l.name.length * 7.6 + 16} height="26" rx="8" fill="#22365e" stroke="#8fb4e8" strokeWidth="1.5" />
              <text x={CX + 50} y={y - 1} fill="#e2e8f0" fontSize="14">{l.name}</text>
            </g>
          );
        })}
        {marks.map((k) => <circle key={k} id={'depth-' + k} cx={CX} cy={TOP + k} r="1" fill="transparent" pointerEvents="none" />)}

        <Handle id="drill" x={CX} y={TOP + d} r={24} onDrag={dig} onDrop={dig}>
          <rect x="-7" y="-46" width="14" height="34" rx="3" fill="#64748b" /><rect x="-7" y="-46" width="14" height="34" rx="3" fill={Art.fill.cylinder} stroke="#f1f5f9" strokeWidth="1.5" />
          <path d="M -12 -14 L 12 -14 L 0 6 Z" fill="#94a3b8" /><path d="M -12 -14 L 12 -14 L 0 6 Z" fill={Art.fill.shade} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /><path d="M -9 -9 L 7 -12 M -5 -3 L 5 -6" stroke="#334155" strokeWidth="1.8" />
          <rect x="-17" y="-59" width="34" height="16" rx="5" fill="#eab308" /><rect x="-17" y="-59" width="34" height="16" rx="5" fill={Art.fill.shade} stroke="#fef08a" strokeWidth="1.5" />
        </Handle>
      </svg>
    </Panel>
  );
}
