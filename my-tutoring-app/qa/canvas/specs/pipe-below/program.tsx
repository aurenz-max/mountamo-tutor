function Display({ params, lumina }) {
  // A trench seen from the side: columns of soil in numbered layers, with a gas pipe buried in one layer of each
  // column. A tap on a column digs one layer out of it. The job is to dig as deep as possible and still leave one
  // layer of soil over the pipe, so the depth to dig is different wherever the pipe rises or falls.
  // params.pipe: the layer the pipe is in under each column (3-5 columns, layers 2-6).
  // params.guide: draw a dashed line at the depth to dig to (a support).
  // params.flags: hide the pipe and stand a flag over each column with the pipe's layer number on it.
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
          return <rect key={k} x={x + 1} y={yOf(layer) + 1} width={CW - 2} height={U - 2} rx="3"
            fill={out ? '#0b1224' : '#b45309'} stroke={out ? '#1e293b' : '#78350f'} strokeWidth="1.5" />;
        })}
        {seen(c) ? <rect x={x - 1} y={yOf(p) + 5} width={CW + 2} height={U - 10} rx="6" fill="#facc15" stroke="#a16207" strokeWidth="2" /> : null}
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
    return <rect key={'r' + c} x={colX(c + 1) - 7} y={yOf(a) + 5} width="14" height={(b - a) * U + U - 10} rx="6" fill="#facc15" stroke="#a16207" strokeWidth="2" style={{ pointerEvents: 'none' }} />;
  };

  const PX = 96, PY = 34;
  const bx = last >= 0 ? colX(last) + CW / 2 : 190, by = last >= 0 ? 46 : 70;

  return (
    <Panel title="Pipe Below" caption="Tap a column to dig one layer out of it.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#44403c" />
        <rect x="0" y={GROUND} width={W} height="5" fill="#16a34a" />
        {Array.from({ length: LAYERS }, (_, k) => (
          <text key={'n' + k} x={X0 - 14} y={yOf(k + 1) + 17} textAnchor="middle" fontSize="14" fill="#e2e8f0">{k + 1}</text>
        ))}
        {pipe.map((_, c) => column(c))}
        {pipe.slice(0, -1).map((_, c) => riser(c))}
        <g style={{ pointerEvents: 'none' }}>
          <path d={'M ' + PX + ' ' + PY + ' Q ' + (PX + bx) / 2 + ' ' + (PY - 26) + ' ' + bx + ' ' + by} fill="none" stroke="#b45309" strokeWidth="12" strokeLinecap="round" />
          <path d={'M ' + PX + ' ' + PY + ' Q ' + (PX + bx) / 2 + ' ' + (PY - 26) + ' ' + bx + ' ' + by} fill="none" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
          <path id="bucket" d={'M ' + (bx - 17) + ' ' + by + ' h 34 l -5 22 h -24 z'} fill="#334155" stroke="#e2e8f0" strokeWidth="2" />
          <rect x={PX - 7} y={PY} width="14" height="40" fill="#d97706" stroke="#92400e" strokeWidth="2" />
          <rect x={PX - 34} y={GROUND - 20} width="68" height="20" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[-21, -7, 7, 21].map(x => <circle key={x} cx={PX + x} cy={GROUND - 10} r="5.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />)}
          <rect x={PX - 28} y={GROUND - 56} width="56" height="36" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <rect x={PX - 14} y={GROUND - 49} width="28" height="16" rx="3" fill="#bae6fd" />
          <circle cx={PX} cy={PY} r="10" fill="#475569" stroke="#e2e8f0" strokeWidth="2.5" />
        </g>
      </svg>
    </Panel>
  );
}
