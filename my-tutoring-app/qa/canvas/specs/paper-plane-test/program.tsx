function Display({ params, lumina }) {
  // Top: a hallway seen from the side with metre marks and a box on the floor. Bottom: the paper plane seen from
  // above. The child drags a wing tip to make the wings wider or narrower (1-5), drags paper clips onto the nose
  // (0-3), taps the tail flaps to set them flat, up or down, and taps Throw. The plane flies best when the nose
  // weight balances the flaps: best clips = 1 with flat flaps, 2 with flaps up, 0 with flaps down. Distance in
  // metres = (4 + wing width) x 1 when balanced, x 0.6 when one clip off, x 0.3 when further off.
  // params.start: { span, clips, flaps }; params.box: [from, to] metres (absent = no box);
  // params.planeA: { span, clips, flaps } a plane already thrown, shown beside (the fair-test problems);
  // params.fair: 'clips' | 'span' | 'flaps' the one thing plane B may differ in; params.throws: Throw taps
  // (0 = no Throw button, -1 = any number); params.lockFlaps: flaps cannot be changed.
  const start = params?.start || { span: 2, clips: 0, flaps: 'flat' };
  const box = Array.isArray(params?.box) ? params.box : null;
  const A = params?.planeA || null;
  const fair = typeof params?.fair === 'string' ? params.fair : null;
  const throws = Number.isInteger(params?.throws) ? params.throws : -1;
  const lockFlaps = params?.lockFlaps === true;

  const W = 680, H = 530;
  const [span, setSpan] = useState(start.span || 2);
  const [clips, setClips] = useState(start.clips || 0);
  const [flaps, setFlaps] = useState(start.flaps || 'flat');
  const [shot, setShot] = useState(null); // { d, ideal, c, path }
  const [t, setT] = useState(0);
  const [used, setUsed] = useState(0);
  const [dragClip, setDragClip] = useState(null); // { x, y }

  const ideal = (f) => (f === 'up' ? 2 : f === 'down' ? 0 : 1);
  const dist = (s, c, f) => { const e = Math.abs(c - ideal(f)); return (4 + s) * (e === 0 ? 1 : e === 1 ? 0.6 : 0.3); };
  const left = throws < 0 ? null : Math.max(0, throws - used);

  // The hallway.
  const FLOOR = 186, X0 = 70, PER = 56;
  const mx = (m) => X0 + m * PER;

  const changed = () => { setShot(null); setT(0); };
  const throwIt = () => {
    if (left === 0) return;
    setUsed((u) => u + 1);
    setShot({ d: dist(span, clips, flaps), c: clips, f: flaps });
    let s = 0;
    const id = setInterval(() => { s = Math.min(1, s + 0.04); setT(s); if (s >= 1) clearInterval(id); }, 30);
  };

  const sameBut = (k) => A && ['span', 'clips', 'flaps'].every((x) => (x === k ? ({ span, clips, flaps })[x] !== A[x] : ({ span, clips, flaps })[x] === A[x]));
  const d = dist(span, clips, flaps);
  // The box reaches half a metre past each named mark, so a landing on a mark is drawn inside it (no off-balance distance falls in that half metre).
  const inBox = (m) => box && m >= box[0] - 0.5 && m <= box[1] + 0.5;

  useEffect(() => {
    let met;
    // The build is judged, not the test run: a child sure of the build can Check without testing (USER 11-18).
    // A plane built after the last allowed throw was spent on another plane does not count.
    const canTest = throws <= 0 || !!shot || left > 0;
    if (fair) met = sameBut(fair) && canTest;
    else met = inBox(d) && canTest;
    lumina.goal(met);
    const s = {
      view: 'top: a hallway seen from the side with metre marks 0 to 10' + (box ? ' and a box on the floor from ' + box[0] + ' to ' + box[1] + ' m' : '') + '; bottom: the paper plane seen from above',
      wingWidth: span + ' of 5',
      noseClips: clips,
      tailFlaps: flaps,
    };
    if (A) s.planeA = { wingWidth: A.span + ' of 5', noseClips: A.clips, tailFlaps: A.flaps, landedAt: Math.round(dist(A.span, A.clips, A.flaps) * 10) / 10 + ' m' };
    if (shot) s.lastThrow = 'landed at about ' + Math.round(shot.d * 10) / 10 + ' m' + (shot.c < ideal(shot.f) ? ', after swooping up and stalling' : shot.c > ideal(shot.f) ? ', after diving nose first' : ', after a smooth glide');
    if (left !== null) s.throwsLeft = left;
    lumina.scene(s);
  }, [span, clips, flaps, shot]);

  // Designer geometry: plane points right, centre line at y = CY.
  const CY = 390, NOSE = 470, TAIL = 236;
  const half = (s) => 26 + s * 20;
  const wing = (s, ox, oy, k) => {
    const h = half(s) * k;
    return 'M ' + (ox + (NOSE - 30 - 340) * k) + ' ' + oy + ' L ' + (ox + (TAIL + 20 - 340) * k) + ' ' + (oy - h) + ' L ' + (ox + (TAIL + 60 - 340) * k) + ' ' + oy + ' L ' + (ox + (TAIL + 20 - 340) * k) + ' ' + (oy + h) + ' Z';
  };
  const setSpanFrom = (p) => { setSpan(Math.max(1, Math.min(5, Math.round((Math.abs(p.y - CY) - 26) / 20)))); changed(); };
  const cycle = () => { if (lockFlaps) return; setFlaps((f) => (f === 'flat' ? 'up' : f === 'up' ? 'down' : 'flat')); changed(); };
  const NOSE_SPOT = { x: NOSE + 10, y: CY };
  const TRAY = { x: 560, y: 420 };
  const dropClip = (p) => {
    const onNose = Math.hypot(p.x - NOSE_SPOT.x, p.y - NOSE_SPOT.y) < 50;
    setDragClip(null);
    if (onNose) { setClips((c) => Math.min(3, c + 1)); changed(); }
  };
  const removeClip = () => { setClips((c) => Math.max(0, c - 1)); changed(); };

  const flightPoint = (sh, k) => {
    const x = mx(sh.d * k);
    const e = sh.c - ideal(sh.f);
    let y = 110 + (FLOOR - 110) * k * k;
    if (e < 0) y = 110 - 50 * Math.sin(Math.PI * Math.min(1, k * 1.6)) + (FLOOR - 110) * Math.max(0, (k - 0.5) / 0.5) ** 2;
    if (e > 0) y = 110 + (FLOOR - 110) * Math.pow(k, 0.7);
    return { x, y: Math.min(FLOOR - 6, y) };
  };
  const flagFor = (m, label, color) => (
    <g key={label}>
      <line x1={mx(m)} y1={FLOOR} x2={mx(m)} y2={FLOOR - 28} stroke={color} strokeWidth="3" />
      <path d={'M ' + mx(m) + ' ' + (FLOOR - 28) + ' l 16 6 l -16 6 Z'} fill={color} />
      <text x={mx(m) + 4} y={FLOOR - 34} fill="#e2e8f0" fontSize="14" fontWeight="700">{label}</text>
    </g>
  );

  const flapY = (f) => (f === 'up' ? -10 : f === 'down' ? 10 : 0);
  const miniPlane = (P, ox, oy) => (
    <g>
      <path d={wing(P.span, ox, oy, 0.42)} fill="#cfd8e6" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /><path d={"M " + (ox + (TAIL + 60 - 340) * 0.42) + " " + oy + " L " + (ox + (NOSE - 30 - 340) * 0.42) + " " + oy} stroke="#7d8ba3" strokeWidth="1.4" />
      {Array.from({ length: P.clips }, (_, k) => <Drawn key={k} x={ox + (NOSE - 340) * 0.42 + 4} y={oy - 8 + k * 10} fontSize="17">📎</Drawn>)}
      <text x={ox + (TAIL - 340) * 0.42 - 6} y={oy + 26} fill="#cbd5e1" fontSize="13" textAnchor="middle">{P.flaps}</text>
    </g>
  );

  const anchors = [1, 2, 3, 4, 5].map((n) => <g key={n}><circle cx={TAIL + 20} cy={CY - half(n)} r="4" fill="#64748b" pointerEvents="none" /><circle id={'span-' + n} cx={TAIL + 20} cy={CY - half(n)} r="1" fill="transparent" pointerEvents="none" /></g>);

  return (
    <Panel title="Paper Plane Hall" caption={'Drag a wing tip, drag clips onto the nose (tap the nose to take one off)' + (lockFlaps ? '' : ', tap the tail flaps') + (throws !== 0 ? ', then tap Throw.' : '.')}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}
        onPointerMove={(e) => { if (dragClip) { const p = svgPoint(e.currentTarget, e); setDragClip(p); } }}
        onPointerUp={(e) => { if (dragClip) dropClip(svgPoint(e.currentTarget, e)); }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        <rect x="14" y="20" width="652" height="196" rx="14" fill="#12203b" stroke="#475569" strokeWidth="2" />{[110, 250, 390, 530].map(x => <g key={x}><rect x={x} y="36" width="60" height="70" rx="3" fill="#0a1430" stroke="#8ea3c7" strokeWidth="2" /><path d={`M ${x + 30} 36 V 106 M ${x} 71 H ${x + 60}`} stroke="#8ea3c7" strokeWidth="1.6" /><circle cx={x + 14} cy="50" r="1.4" fill="#e2e8f0" /><circle cx={x + 46} cy="88" r="1.2" fill="#e2e8f0" /></g>)}
        <rect x="14" y={FLOOR} width="652" height="30" fill="#5b3212" /><path d={`M 14 ${FLOOR} H 666`} stroke="#f0b574" strokeWidth="2" />
        {Array.from({ length: 11 }, (_, m) => (
          <g key={m}>
            <line x1={mx(m)} y1={FLOOR} x2={mx(m)} y2={FLOOR + 10} stroke="#fde68a" strokeWidth="2" />
            <text x={mx(m)} y={FLOOR + 25} fill="#fde68a" fontSize="13" textAnchor="middle">{m}</text>
          </g>
        ))}
        <text x="656" y={FLOOR + 25} fill="#fde68a" fontSize="13" textAnchor="end">m</text>
        {box && <rect x={mx(box[0] - 0.5)} y={FLOOR - 26} width={mx(box[1] + 0.5) - mx(box[0] - 0.5)} height="26" fill="none" stroke="#f472b6" strokeWidth="2.5" strokeDasharray="6 5" />}
        <Drawn thing="child-throwing" x="38" y={FLOOR - 12} fontSize="74" textAnchor="middle" />
        {A && flagFor(dist(A.span, A.clips, A.flaps), 'A', '#818cf8')}
        {shot && t >= 1 && flagFor(shot.d, A ? 'B' : '', '#fbbf24')}
        {shot && (() => { const p = flightPoint(shot, t); return <path d={'M ' + (p.x + 12) + ' ' + p.y + ' l -24 -8 l 6 8 l -6 8 Z'} fill="#cfd8e6" stroke="#fff" strokeWidth="1.2" />; })()}

        {A && (
          <g>
            <rect x="16" y="236" width="170" height="150" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="101" y="260" fill="#e2e8f0" fontSize="16" fontWeight="700" textAnchor="middle">plane A</text>
            {miniPlane(A, 96, 320)}
          </g>
        )}
        {A && <text x="340" y="250" fill="#e2e8f0" fontSize="16" fontWeight="700" textAnchor="middle">plane B</text>}

        <path d={wing(span, 340, CY, 1)} fill="#cfd8e6" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><path d={"M " + (NOSE - 30) + " " + CY + " L " + (TAIL + 20) + " " + (CY + half(span)) + " L " + (TAIL + 60) + " " + CY + " Z"} fill="#8f9db4" opacity="0.55" /><path d={"M " + (NOSE - 34) + " " + (CY - 2) + " L " + (TAIL + 40) + " " + (CY - half(span) * 0.45) + " M " + (NOSE - 34) + " " + (CY + 2) + " L " + (TAIL + 40) + " " + (CY + half(span) * 0.45)} stroke="#7d8ba3" strokeWidth="1.3" />
        <line x1={TAIL - 34} y1={CY} x2={NOSE} y2={CY} stroke="#fff" strokeWidth="5" strokeLinecap="round" /><line x1={TAIL - 34} y1={CY} x2={NOSE} y2={CY} stroke="#9aa8bf" strokeWidth="3" strokeLinecap="round" />
        <g id="flaps" onClick={cycle} style={{ cursor: lockFlaps ? 'default' : 'pointer' }}>
          <rect x={TAIL - 60} y={CY - 44} width="58" height="88" fill="transparent" />
          {[-1, 1].map((k) => (
            <rect key={k} x={TAIL - 34} y={CY + k * 22 - 8 + flapY(flaps) * 0} width="24" height="16" rx="3" fill={flaps === 'flat' ? '#aab7cd' : '#d9568f'} stroke="#fff" strokeWidth="1.5" transform={'rotate(' + (flaps === 'up' ? -25 : flaps === 'down' ? 25 : 0) + ' ' + (TAIL - 22) + ' ' + (CY + k * 22) + ')'} />
          ))}
          <text x={TAIL - 44} y={CY + 5} fill="#cbd5e1" fontSize="14" textAnchor="end">flaps {flaps}</text>
        </g>
        <g id="nose" onClick={removeClip} style={{ cursor: clips ? 'pointer' : 'default' }}>
          <circle cx={NOSE_SPOT.x} cy={NOSE_SPOT.y} r="30" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          {Array.from({ length: clips }, (_, k) => <Drawn key={k} x={NOSE_SPOT.x - 12 + k * 10} y={NOSE_SPOT.y + 10} fontSize="30">📎</Drawn>)}
        </g>
        {anchors}
        <Handle id="tip" x={TAIL + 20} y={CY - half(span)} r={22} onDrag={setSpanFrom} onDrop={setSpanFrom}>
          <circle r="11" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
        </Handle>

        <rect x={TRAY.x - 30} y={TRAY.y - 34} width="120" height="80" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x={TRAY.x + 30} y={TRAY.y + 38} fill="#cbd5e1" fontSize="14" textAnchor="middle">clips</text>
        {[0, 1, 2].map((k) => (
          k < 3 - clips && (
            <g key={k} id={'clip-' + k} style={{ cursor: 'grab', touchAction: 'none' }}
              onPointerDown={(e) => { e.preventDefault(); setDragClip({ x: TRAY.x - 6 + k * 36, y: TRAY.y }); }}>
              <circle cx={TRAY.x - 6 + k * 36} cy={TRAY.y} r="23" fill="transparent" />
              <Drawn x={TRAY.x - 6 + k * 36} y={TRAY.y + 11} fontSize="33" textAnchor="middle">📎</Drawn>
            </g>
          )
        ))}
        {dragClip && <g style={{ pointerEvents: 'none' }}><Drawn x={dragClip.x} y={dragClip.y + 11} fontSize="33" textAnchor="middle">📎</Drawn></g>}

        {throws !== 0 && (
          <g id="throw" onClick={throwIt} style={{ cursor: left === 0 ? 'default' : 'pointer' }} opacity={left === 0 ? 0.35 : 1}>
            <rect x="556" y="250" width="108" height="48" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="610" y="280" fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">Throw</text>
          </g>
        )}
        {left !== null && <text x="610" y="318" fill="#94a3b8" fontSize="14" textAnchor="middle">{left === 1 ? '1 throw' : left + ' throws'}</text>}
      </svg>
    </Panel>
  );
}
