function Display({ params, lumina }) {
  // A trench seen from the side: columns of soil in numbered layers, with a gas pipe buried in one layer of each
  // column. A tap on a column digs one layer out of it. The job is to dig as deep as possible and still leave one
  // layer of soil over the pipe, so the depth to dig is different wherever the pipe rises or falls.
  // params.pipe: the layer the pipe is in under each column (3-5 columns, layers 2-6).
  // params.guide: draw a dashed line at the depth to dig to (a support).
  // params.flags: hide the pipe and stand a flag over each column with the pipe's layer number on it.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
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

  const LAYERS = 6;
  const pipe = (Array.isArray(params.pipe) && params.pipe.length ? params.pipe : [4, 4, 4, 4])
    .slice(0, 5).map(n => Math.max(2, Math.min(LAYERS, Number(n) || 4)));
  const guide = params.guide ?? false;
  const flags = params.flags ?? false;

  const [dug, setDug] = useState(() => pipe.map(() => 0));
  const [hit, setHit] = useState(() => pipe.map(() => false));
  const [last, setLast] = useState(-1);

  const anyHit = hit.some(Boolean);
  const goalMet = !anyHit && pipe.every((p, c) => dug[c] === p - 2);
  const seen = c => !flags || dug[c] >= pipe[c] - 1;

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      columns: pipe.map((p, c) => {
        const col = { column: c + 1, layersDugOut: dug[c] };
        if (seen(c)) col.pipeIsInLayer = p;
        if (flags) col.flagSays = p;
        if (hit[c]) col.pipeIsBroken = true;
        return col;
      }),
      dashedLine: guide ? 'drawn at the depth that leaves one layer over the pipe' : 'none',
    });
  }, [dug.join(','), hit.join(',')]);

  const digAt = c => {
    setLast(c);
    if (dug[c] >= pipe[c] - 1) setHit(h => h.map((v, k) => (k === c ? true : v))); // the bucket comes down on the pipe
    else setDug(d => d.map((n, k) => (k === c ? n + 1 : n)));
  };

  // ---------- the drawing ----------
  const W = 680, GROUND = 118, U = 24, H = GROUND + LAYERS * U + 14;
  const CW = 78, X0 = 230;
  const colX = c => X0 + c * CW;
  const yOf = layer => GROUND + (layer - 1) * U;

  const column = c => {
    const x = colX(c), p = pipe[c];
    return (
      <g key={'col' + c} id={'col-' + (c + 1)} onClick={() => digAt(c)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={GROUND - 46} width={CW} height={H - GROUND + 46} fill="transparent" />
        {Array.from({ length: LAYERS }, (_, k) => {
          const layer = k + 1, out = layer <= dug[c];
          return out
            ? <rect key={k} x={x + 1} y={yOf(layer) + 1} width={CW - 2} height={U - 2} rx="3" fill="#0b1224" stroke="#1e293b" strokeWidth="1.5" />
            : <g key={k}>
                <rect x={x + 1} y={yOf(layer) + 1} width={CW - 2} height={U - 2} rx="3" fill={['#7d4a24', '#744420', '#6b3e1e'][k % 3]} stroke="#c98d5c" strokeOpacity="0.7" strokeWidth="1.5" />
                <rect x={x + 1} y={yOf(layer) + 1} width={CW - 2} height={U - 2} rx="3" fill={Art.fill.shade} />
                {[[12, 8], [34, 15], [58, 7], [69, 16]].map(([a, b], n) => <circle key={n} cx={x + ((a + k * 17) % (CW - 14)) + 7} cy={yOf(layer) + b} r={1.4 + (n % 2)} fill="#b98a63" opacity="0.7" />)}
              </g>;
        })}
        {seen(c) ? <g>
          <rect x={x - 1} y={yOf(p) + 5} width={CW + 2} height={U - 10} rx="6" fill="#e0a80c" stroke="#fff0a8" strokeWidth="2" /><rect x={x} y={yOf(p) + 6} width={CW} height={U - 12} rx="5" fill={Art.fill.shade} />
          <rect x={x + CW / 2 - 4} y={yOf(p) + 3} width="8" height={U - 6} rx="2" fill="#a87706" stroke="#fff0a8" strokeWidth="1.2" />
        </g> : null}
        {hit[c] ? (
          <g>
            {[-28, -14, 0, 14, 28].map(dx => <line key={dx} x1={x + CW / 2} y1={yOf(p) + 6} x2={x + CW / 2 + dx} y2={yOf(p) - 26} stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />)}
            <path d={'M ' + (x + CW / 2 - 9) + ' ' + (yOf(p) + 4) + ' l 6 8 l 5 -7 l 6 9'} fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : null}
        {guide ? <line x1={x + 3} y1={yOf(p - 1)} x2={x + CW - 3} y2={yOf(p - 1)} stroke="#22d3ee" strokeWidth="3" strokeDasharray="7 5" /> : null}
        {flags ? (
          <g>
            <line x1={x + CW / 2 - 12} y1={GROUND} x2={x + CW / 2 - 12} y2={GROUND - 42} stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
            <rect x={x + CW / 2 - 11} y={GROUND - 42} width="30" height="22" rx="3" fill="#fbbf24" />
            <text x={x + CW / 2 + 4} y={GROUND - 25} textAnchor="middle" fontSize="17" fontWeight="800" fill="#0f172a">{p}</text>
          </g>
        ) : null}
      </g>
    );
  };

  // Where the pipe changes layer between two columns, a short riser joins the two pieces.
  const riser = c => {
    if (!seen(c) || !seen(c + 1) || pipe[c] === pipe[c + 1]) return null;
    const a = Math.min(pipe[c], pipe[c + 1]), b = Math.max(pipe[c], pipe[c + 1]);
    return <rect key={'r' + c} x={colX(c + 1) - 7} y={yOf(a) + 5} width="14" height={(b - a) * U + U - 10} rx="6" fill="#c9940a" stroke="#fff0a8" strokeWidth="2" style={{ pointerEvents: 'none' }} />;
  };

  const bx = last >= 0 ? colX(last) + CW / 2 : 190, by = last >= 0 ? 46 : 70;
  const DX = Math.max(60, bx - 100);

  return (
    <Panel title="Pipe Below" caption="Tap a column to dig one layer out of it.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {night(W, H, GROUND)}
        {earth(0, GROUND, W, H - GROUND)}
        {Array.from({ length: LAYERS }, (_, k) => (
          <text key={'n' + k} x={X0 - 14} y={yOf(k + 1) + 17} textAnchor="middle" fontSize="14" fill="#e2e8f0">{k + 1}</text>
        ))}
        {/* the digger stands behind the cut and drives along it on a steel plate */}
        {last >= 0 && <rect x={DX - 62} y={GROUND - 5} width="124" height="6" rx="2" fill="#7c8799" stroke="#c3cddb" strokeWidth="1" />}
        <g id="bucket"><Digger x={DX} y={GROUND - (last >= 0 ? 6 : 2)} s={16} reach={{ x: bx, y: by }} curl={last >= 0 ? 60 : 30} full={last >= 0} /></g>
        {pipe.map((_, c) => column(c))}
        {pipe.slice(0, -1).map((_, c) => riser(c))}
      </svg>
    </Panel>
  );
}
