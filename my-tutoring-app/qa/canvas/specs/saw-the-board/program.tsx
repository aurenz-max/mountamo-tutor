// Cuts are not parts (3.G.A.2, 3.NF.A.1, share.cuts-equal-parts). A gang saw cuts a board with every blade at once and
// spaces its blades evenly by itself, so the one thing the child decides is how many blades: a child who thinks the
// number of cuts is the number of parts hangs 4 blades for 4 parts. No count of blades or parts is written anywhere.
// params.parts: how many equal parts are ordered; params.order: the words on the order card; params.start: blades already on.
// params.wood: 'board' | 'log'. params.test: the saw can be run and the parts drop into `parts` boxes.
// params.blades: the saw is set already and the child puts out one box for every part it will cut.
function Display({ params, lumina }) {
  const fixed = Number(params.blades) || 0, boxing = fixed > 0;
  const parts = boxing ? fixed + 1 : Number(params.parts) || 4;
  const test = !!params.test, log = params.wood === 'log';
  const MAX_BLADES = 9, MAX_BOXES = 6;
  const [blades, setBlades] = useState(boxing ? fixed : Number(params.start) || 0);
  const [boxes, setBoxes] = useState(boxing ? 0 : test ? parts : 0);
  const [cut, setCut] = useState(false);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    if (boxing) lumina.answer(fixed + 1, [
      { says: fixed, because: 'counted the blades, as if every cut made one part' },
      { says: fixed * 2, because: 'counted two parts for every cut' },
    ]);
  }, []);
  useEffect(() => {
    lumina.goal(boxing ? boxes === parts : blades === parts - 1);
    // What the saw run showed is in the scene only where the saw can be run; elsewhere a setting is told by its blades alone.
    lumina.scene({
      wood: log ? 'one long log' : 'one long board',
      ...(boxing ? { boxesPutOut: boxes } : { orderCard: params.order || `${parts} equal parts` }),
      bladesOnSaw: blades,
      ...(test ? { sawHasRun: cut, ...(cut ? { partsCut: blades + 1, boxesOnFloor: boxes } : {}) } : {}),
    });
  }, [blades, boxes, cut]);

  // ---------- geometry ----------
  const BX = 36, BL = 480, BY = 208, BH = 40, DX = 14, DY = -12; // the wood's front face, and the offset of its top face
  const bladeX = i => BX + (BL * (i + 1)) / (blades + 1);
  const FLOOR = 428, boxW = boxing ? 104 : BL / parts + 10, pitch = boxW + 6, boxX = i => 14 + i * pitch;
  const full = boxing ? boxes >= MAX_BOXES : blades >= MAX_BLADES;
  const addOne = () => { if (full) return; setCut(false); if (boxing) setBoxes(n => Math.min(MAX_BOXES, n + 1)); else setBlades(n => Math.min(MAX_BLADES, n + 1)); };

  const down = e => { if (full) return; e.currentTarget.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setDrag({ x0: p.x, y0: p.y, x: p.x, y: p.y }); };
  const move = e => { if (!drag) return; const p = svgPoint(svgRef.current, e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : d)); };
  const drop = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), tapped = Math.hypot(p.x - drag.x0, p.y - drag.y0) < 10;
    if (tapped || (boxing ? p.y > 330 : p.x < 545 && p.y < 270)) addOne();
    setDrag(null);
  };

  // ---------- drawing ----------
  // A length of wood: front face, lighter top face, end face. A part is the same drawing with a shorter w.
  const wood = (x, y, w, key, h = BH) => log ? (
    <g key={key}>
      <path d={`M${x + 9},${y} H${x + w} a9,${h / 2} 0 0 1 0,${h} H${x + 9} a9,${h / 2} 0 0 1 0,${-h} z`} fill="#7c4a21" />
      <path d={`M${x + 9},${y} H${x + w} a9,${h / 2} 0 0 1 0,${h} H${x + 9} a9,${h / 2} 0 0 1 0,${-h} z`} fill="url(#swRound)" />
      {[0.2, 0.45, 0.72].map((t, i) => <path key={i} d={`M${x + 12 + w * 0.08 * i},${y + h * t} h${w * 0.5} m${w * 0.06},2 h${w * 0.16}`} stroke="#4a2a10" strokeWidth="2" strokeOpacity="0.6" fill="none" />)}
      <ellipse cx={x + 9} cy={y + h / 2} rx="9" ry={h / 2} fill="#e0b073" stroke="#4a2a10" strokeWidth="1.5" />
      <ellipse cx={x + 9} cy={y + h / 2} rx="5" ry={h * 0.28} fill="none" stroke="#a9713a" strokeWidth="1.5" /><ellipse cx={x + 9} cy={y + h / 2} rx="1.8" ry={h * 0.1} fill="#a9713a" />
    </g>
  ) : (
    <g key={key}>
      <path d={`M${x},${y} l${DX},${DY} h${w} l${-DX},${-DY} z`} fill="#eec48b" stroke="#6b4118" strokeWidth="1" />
      <path d={`M${x + w},${y} l${DX},${DY} v${h} l${-DX},${-DY} z`} fill="#a9713a" stroke="#6b4118" strokeWidth="1" />
      <rect x={x} y={y} width={w} height={h} fill="#d29a56" stroke="#6b4118" strokeWidth="1" />
      <rect x={x} y={y} width={w} height={h} fill="url(#swShade)" />
      {[0.28, 0.55, 0.8].map((t, i) => <path key={i} d={`M${x + 3},${y + h * t} q${w * 0.25},${i % 2 ? 5 : -5} ${w * 0.5},0 t${w * 0.5 - 6},0`} stroke="#8a5a28" strokeWidth="1.4" strokeOpacity="0.65" fill="none" />)}
    </g>
  );
  const BLADE = 104;
  const blade = (x, y, key) => (
    <g key={key}>
      <path d={`M${x - 6},${y} V${y + BLADE} L${x + 4},${y + BLADE - 6} ${Array.from({ length: 12 }, (_, i) => `L${x + 10},${y + BLADE - 10 - i * 7.4} L${x + 4},${y + BLADE - 13.4 - i * 7.4}`).join(' ')} V${y} z`} fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
      <line x1={x - 3} x2={x - 3} y1={y + 6} y2={y + BLADE - 8} stroke="#ffffff" strokeWidth="2" strokeOpacity="0.8" />
      <rect x={x - 13} y={y - 8} width="28" height="20" rx="3" fill="#f59e0b" stroke="#78350f" strokeWidth="1.5" />
      <circle cx={x + 1} cy={y + 2} r="4.5" fill="#57534e" /><path d={`M${x - 1.5},${y + 2} h5`} stroke="#e7e5e4" strokeWidth="1.5" />
    </g>
  );
  const boxBack = (x, w, key) => <g key={key}><rect x={x} y={FLOOR - 44} width={w} height="44" rx="2" fill="#2b2118" stroke="#57402a" strokeWidth="2" /><path d={`M${x},${FLOOR - 44} l8,-7 h${w} l-8,7 z`} fill="#3f2f20" /></g>;
  const boxFront = (x, w, key) => (
    <g key={key}>
      {[18, 2].map(dy => <rect key={dy} x={x} y={FLOOR - dy - 11} width={w} height="12" fill="#64748b" stroke="#334155" strokeWidth="1.2" />)}
      {[0, w - 9].map(dx => <rect key={dx} x={x + dx} y={FLOOR - 46} width="9" height="47" fill="#94a3b8" stroke="#334155" strokeWidth="1.2" />)}
    </g>
  );

  // The cut parts: one to a box, and any part with no box lands on the bare floor.
  const n = blades + 1, pw = BL / n, small = 30;
  const landed = cut ? Array.from({ length: n }, (_, i) => {
    const step = Math.max(pw + (log ? 12 : 8), pitch), inBox = i < boxes, wide = pw > boxW;
    if (inBox) return { x: 14 + i * step + Math.max(3, (boxW - pw) / 2 - (log ? 4 : 5)), y: wide ? FLOOR - 46 - small : FLOOR - 5 - small, turn: 0 };
    const extra = i - boxes, x = Math.min(664 - pw - DX, 14 + boxes * pitch + 6 + extra * (pw * 0.35));
    return { x, y: FLOOR + 4 - small - extra * 20, turn: extra % 2 ? 3 : -5 };
  }) : [];

  const supply = (
    <g id={boxing ? 'box-stack' : 'blade-rack'} opacity={full ? 0.35 : 1} style={{ cursor: full ? 'default' : 'grab', touchAction: 'none' }} onPointerDown={down} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
      <rect x="560" y="112" width="106" height="150" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
      {boxing ? <g transform="translate(564 -176)">{[0, 1].map(k => <g key={k} transform={`translate(0 ${-k * 46})`}>{boxBack(8, 82, 'b')}{boxFront(8, 82, 'f')}</g>)}</g>
        : blade(613, 130, 0)}
      <text x="613" y={boxing ? 138 : 254} textAnchor="middle" fontSize="15" fill="#e2e8f0">{boxing ? 'boxes' : 'blades'}</text>
    </g>
  );

  return (
    <Panel title="Sawmill" caption={boxing ? `Tap the boxes to put one out. Tap a box on the floor to take it back.${test ? ' Tap the lever to run the saw.' : ''}` : `Tap the blades to hang one on the saw. The saw spaces them evenly. Tap a blade to take it off.${test ? ' Tap the lever to run the saw.' : ''}`}>
      <svg ref={svgRef} viewBox="0 0 680 450" onPointerMove={move} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="swShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.32" /></linearGradient>
          <linearGradient id="swRound" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.2" /><stop offset="0.28" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.6" stopColor="#000" stopOpacity="0.05" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></linearGradient>
          <radialGradient id="swLamp" cx="0.5" cy="0" r="1"><stop offset="0" stopColor="#fde68a" stopOpacity="0.28" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="680" height="450" fill="#0f172a" />
        {/* the shed: plank wall, rafters, a window, the floor */}
        <rect width="680" height="336" fill="#33261b" />
        {Array.from({ length: 13 }, (_, i) => <g key={i}><line x1={i * 54 + 20} x2={i * 54 + 20} y1="0" y2="336" stroke="#1f160f" strokeWidth="2.5" /><line x1={i * 54 + 23} x2={i * 54 + 23} y1="0" y2="336" stroke="#4a3828" strokeWidth="1" /></g>)}
        <rect x="222" y="18" width="110" height="34" rx="3" fill="#7fb2cf" stroke="#1f160f" strokeWidth="5" /><path d="M222,46 l24,-12 18,8 26,-14 42,18 v6 h-110 z" fill="#3f6b4a" /><line x1="277" x2="277" y1="18" y2="52" stroke="#1f160f" strokeWidth="4" />
        <ellipse cx="277" cy="60" rx="300" ry="200" fill="url(#swLamp)" />
        <rect y="334" width="680" height="116" fill="#4b4640" />{[352, 378, 412].map(y => <line key={y} x1="0" x2="680" y1={y} y2={y} stroke="#38342f" strokeWidth="2" />)}
        <ellipse cx="276" cy="340" rx="280" ry="11" fill="#000" opacity="0.3" />

        {/* the saw's posts and the bench */}
        {[14, 530].map(x => <g key={x}><rect x={x} y="56" width="20" height="284" fill="#b91c1c" stroke="#450a0a" strokeWidth="2" /><rect x={x} y="56" width="20" height="284" fill="url(#swShade)" /><rect x={x - 7} y="330" width="34" height="11" rx="2" fill="#7f1d1d" />{[130, 190, 290, 318].map(y => <circle key={y} cx={x + 10} cy={y} r="3" fill="#450a0a" />)}</g>)}
        <path d="M30,248 l14,-12 h494 l-14,12 z" fill="#94a3b8" /><rect x="30" y="248" width="494" height="20" fill="#64748b" stroke="#334155" strokeWidth="1.5" /><rect x="30" y="248" width="494" height="20" fill="url(#swShade)" />
        {[70, 170, 380, 476].map(x => <rect key={x} x={x} y="268" width="14" height="70" fill="#475569" stroke="#334155" strokeWidth="1.5" />)}
        <path d="M84,300 H380" stroke="#475569" strokeWidth="8" />
        {cut ? [...Array(26)].map((_, i) => <ellipse key={i} cx={44 + ((i * 97) % 470)} cy={243 + ((i * 5) % 8)} rx="6" ry="2.4" fill="#e7c08a" />) : wood(BX, BY, BL, 'whole')}

        {/* the moving frame with its blades */}
        <g style={{ transform: `translateY(${cut ? 44 : 0}px)`, transition: 'transform 0.35s' }}>
          <g id="saw">
            <rect x="8" y="58" width="540" height="86" fill="transparent" />
            <path d="M8,62 l12,-10 h540 l-12,10 z" fill="#f87171" /><rect x="8" y="62" width="540" height="26" rx="3" fill="#dc2626" stroke="#450a0a" strokeWidth="2" /><rect x="8" y="62" width="540" height="26" rx="3" fill="url(#swShade)" />
            <rect x="40" y="72" width="476" height="7" rx="3" fill="#1c1917" />
          </g>
          {Array.from({ length: blades }, (_, i) => (
            <g key={i} id={'blade-' + (i + 1)} style={{ cursor: boxing ? 'default' : 'pointer' }} onPointerDown={boxing ? undefined : () => { setCut(false); setBlades(b => Math.max(0, b - 1)); }}>
              <rect x={bladeX(i) - 23} y="64" width="46" height="128" fill="transparent" />
              {blade(bladeX(i), 84)}
            </g>
          ))}
        </g>

        {boxing ? (
          <g><rect x="560" y="20" width="106" height="82" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" /><text x="613" y="54" textAnchor="middle" fontSize="16" fill="#cbd5e1">one part</text><text x="613" y="78" textAnchor="middle" fontSize="16" fill="#cbd5e1">in each box</text></g>
        ) : (
          <g>
            <rect x="560" y="20" width="106" height="82" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="613" y="44" textAnchor="middle" fontSize="15" fill="#cbd5e1">Order</text>
            <text x="613" y="80" textAnchor="middle" fontSize={params.order ? 24 : 30} fontWeight="800" fill="#e2e8f0">{params.order || parts}</text>
            {params.order ? null : <text x="613" y="96" textAnchor="middle" fontSize="13" fill="#cbd5e1">equal parts</text>}
          </g>
        )}
        {supply}
        {test ? (
          <g id="lever" style={{ cursor: 'pointer' }} onPointerDown={() => setCut(c => !c)}>
            <rect x="560" y="272" width="106" height="74" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            <rect x="590" y="322" width="46" height="13" rx="4" fill="#94a3b8" />
            <line x1="613" y1="324" x2={cut ? 639 : 587} y2="292" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" /><circle cx={cut ? 639 : 587} cy="290" r="10" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
          </g>
        ) : null}

        {/* the floor: boxes, then the parts that were cut */}
        {boxing && !boxes ? <rect x="14" y={FLOOR - 46} width="104" height="46" rx="3" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" /> : null}
        {Array.from({ length: boxes }, (_, i) => boxBack(boxX(i), boxW, i))}
        {landed.map((p, i) => <g key={i} transform={`rotate(${p.turn} ${p.x + pw / 2} ${p.y + small})`}>{wood(p.x, p.y, pw - (log ? 9 : 0), 'p', small)}</g>)}
        {Array.from({ length: boxes }, (_, i) => (
          <g key={i} id={'box-' + (i + 1)} style={{ cursor: boxing ? 'pointer' : 'default' }} onPointerDown={boxing ? () => { setCut(false); setBoxes(b => Math.max(0, b - 1)); } : undefined}>
            <rect x={boxX(i)} y={FLOOR - 48} width={boxW} height="50" fill="transparent" />{boxFront(boxX(i), boxW)}
          </g>
        ))}
        {drag && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) >= 10 ? <g pointerEvents="none">{boxing ? <g transform={`translate(${drag.x - 52} ${drag.y - FLOOR + 22})`}>{boxBack(0, 104)}{boxFront(0, 104)}</g> : blade(drag.x, drag.y - 50)}</g> : null}
      </svg>
    </Panel>
  );
}
