function Display({ params, lumina }) {
  // Two parents at the top. The child builds their young by dragging features from the tray onto an empty young:
  // ears, coat and tail for dogs; height, flower and leaves for plants. The tray always holds a feature that neither
  // parent has. In 'lineup' the young are already made and the child drags the one that cannot be theirs out of the bed.
  // params.kind: 'dog' | 'plant'. params.parents: two feature sets. params.tray: the tray's pieces per feature, in order.
  // params.given: young already made (shown, not changeable). params.build: how many empty young to build.
  // params.differ: every young (given and built) must differ from every other. params.mode: 'build' | 'lineup'.
  // params.lineup: the young in the bed for mode 'lineup'.
  const kind = params.kind === 'plant' ? 'plant' : 'dog';
  const KINDS = kind === 'plant' ? ['height', 'flower', 'leaf'] : ['ears', 'coat', 'tail'];
  const dogDefault = [{ ears: 'floppy', coat: 'brown', tail: 'curly' }, { ears: 'pointy', coat: 'white', tail: 'straight' }];
  const parents = Array.isArray(params.parents) && params.parents.length === 2 ? params.parents : dogDefault;
  const tray = params.tray && typeof params.tray === 'object' ? params.tray : { ears: ['pointy', 'round', 'floppy'], coat: ['gold', 'brown', 'white'], tail: ['curly', 'fluffy', 'straight'] };
  const given = Array.isArray(params.given) ? params.given : [];
  const build = Math.max(1, Math.min(3, Number(params.build) || 1));
  const differ = params.differ === true;
  const mode = params.mode === 'lineup' ? 'lineup' : 'build';
  const lineup = Array.isArray(params.lineup) ? params.lineup.slice(0, 5) : [];

  const [made, setMade] = useState(() => Array.from({ length: build }, () => ({})));
  const [out, setOut] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const fromParents = f => KINDS.every(k => f[k] === parents[0][k] || f[k] === parents[1][k]);
  const same = (a, b) => KINDS.every(k => a[k] === b[k]);
  let goalMet = false;
  if (mode === 'build') {
    const done = made.every(f => KINDS.every(k => f[k]) && fromParents(f));
    const all = [...given, ...made];
    const distinct = !differ || all.every((a, i) => all.every((b, j) => i === j || !same(a, b)));
    goalMet = done && distinct;
  } else {
    goalMet = lineup.length > 0 && lineup.every((f, i) => out.includes(i) === !fromParents(f));
  }

  const describe = f => KINDS.map(k => (f[k] ? f[k] + ' ' + (k === 'leaf' ? 'leaves' : k) : 'no ' + (k === 'leaf' ? 'leaves' : k) + ' yet')).join(', ');
  useEffect(() => {
    lumina.goal(goalMet);
    const young = kind === 'plant' ? 'young plant' : 'puppy';
    const facts = { parentOne: describe(parents[0]), parentTwo: describe(parents[1]) };
    if (mode === 'build') {
      given.forEach((f, i) => { facts[young + 'AlreadyMade' + (given.length > 1 ? i + 1 : '')] = describe(f); });
      made.forEach((f, i) => { facts[young + 'BeingBuilt' + (made.length > 1 ? i + 1 : '')] = describe(f); });
      facts.tray = KINDS.map(k => (tray[k] || []).join(' or ') + ' ' + k).join('; ');
    } else {
      facts.inTheBed = lineup.map((f, i) => (out.includes(i) ? null : describe(f))).filter(Boolean).join(' | ');
      facts.outOfTheBed = lineup.map((f, i) => (out.includes(i) ? describe(f) : null)).filter(Boolean).join(' | ') || 'none';
    }
    lumina.scene(facts);
  }, [made, out, goalMet]);

  // ---- drawing: dogs ----
  const COAT = { brown: '#8b5a2b', white: '#f1f5f9', gold: '#e0a526', black: '#27272a', grey: '#9ca3af' };
  const EAR = { brown: '#5e3a1a', white: '#d4d4d8', gold: '#b7791f', black: '#18181b', grey: '#6b7280' };
  const dog = (f, x, y, s, key) => {
    const c = COAT[f.coat], blank = !c;
    const RIM = { brown: '#dba36a', white: '#ffffff', gold: '#fdeaa0', black: '#a1a1aa', grey: '#eef2f7' };
    const body = c || '#1e293b', edge = blank ? '#94a3b8' : RIM[f.coat], part = c || '#64748b', ear = EAR[f.coat] || '#94a3b8';
    const dash = blank ? '6 5' : undefined;
    return <g key={key} transform={`translate(${x} ${y}) scale(${s})`} style={{ pointerEvents: 'none' }}>
      <ellipse cx="4" cy="56" rx="70" ry="7" fill="url(#ltShadow)" />
      {f.tail === 'curly' && <path d="M -48 -14 C -72 -28 -78 -62 -58 -66 C -40 -68 -40 -46 -54 -46" stroke={edge} strokeWidth="12" fill="none" strokeLinecap="round" />}
      {f.tail === 'curly' && <path d="M -48 -14 C -72 -28 -78 -62 -58 -66 C -40 -68 -40 -46 -54 -46" stroke={part} strokeWidth="8" fill="none" strokeLinecap="round" />}
      {f.tail === 'straight' && <path d="M -48 -14 L -94 -46" stroke={edge} strokeWidth="12" strokeLinecap="round" />}
      {f.tail === 'straight' && <path d="M -48 -14 L -94 -46" stroke={part} strokeWidth="8" strokeLinecap="round" />}
      {f.tail === 'fluffy' && <path d="M -44 -10 C -72 -6 -104 -30 -102 -64 C -86 -60 -76 -48 -66 -40 C -60 -34 -52 -26 -44 -22 Z" fill={part} stroke={edge} strokeWidth="2" />}
      {f.tail === 'fluffy' && <path d="M -60 -20 L -74 -28 M -70 -30 L -86 -44 M -82 -42 L -94 -58" stroke={edge} strokeWidth="1.6" opacity="0.6" />}
      {[-38, -20, 18, 36].map((lx, i) => <g key={i}>
        <rect x={lx - 7} y="10" width="14" height="38" rx="5" fill={body} stroke={edge} strokeWidth="2" strokeDasharray={dash} />
        {!blank && <rect x={lx - 7} y="10" width="14" height="38" rx="5" fill={Art.fill.cylinder} opacity="0.55" />}
        {!blank && <ellipse cx={lx + 2} cy="47" rx="9" ry="4" fill={ear} />}
      </g>)}
      <ellipse cx="0" cy="0" rx="56" ry="29" fill={body} stroke={edge} strokeWidth="2.5" strokeDasharray={dash} />
      <circle cx="54" cy="-30" r="25" fill={body} stroke={edge} strokeWidth="2.5" strokeDasharray={dash} />
      <ellipse cx="78" cy="-21" rx="16" ry="11" fill={body} stroke={edge} strokeWidth="2.5" strokeDasharray={dash} />
      {!blank && <ellipse cx="0" cy="0" rx="56" ry="29" fill="url(#ltShade)" />}
      {!blank && <path d="M -36 -10 q 5 5 10 1 M -14 -15 q 5 5 10 1 M -24 4 q 5 5 10 1 M 2 6 q 5 5 10 1 M 14 -10 q 5 5 10 1" stroke={ear} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.55" />}
      {!blank && <circle cx="54" cy="-30" r="25" fill="url(#ltShade)" />}
      {!blank && <ellipse cx="78" cy="-21" rx="16" ry="11" fill={Art.fill.sheen} opacity="0.6" />}
      <ellipse cx="91" cy="-26" rx="5.5" ry="4.5" fill="#0b0f19" /><ellipse cx="89.5" cy="-28" rx="1.8" ry="1" fill="#fff" opacity="0.7" />
      <circle cx="62" cy="-37" r="4.6" fill="#0b0f19" /><circle cx="63.5" cy="-38.7" r="1.7" fill="#ffffff" />
      <path d="M 82 -13 q 6 4 12 0" stroke="#0b0f19" strokeWidth="1.8" fill="none" opacity={blank ? 0.4 : 0.8} />
      {f.ears === 'floppy' && <path d="M 40 -50 C 26 -48 22 -18 32 -6 C 42 -4 48 -28 52 -46 Z" fill={ear} stroke={edge} strokeWidth="2" />}
      {f.ears === 'pointy' && <path d="M 33 -42 L 42 -78 L 64 -50 Z" fill={ear} stroke={edge} strokeWidth="2" strokeLinejoin="round" />}
      {f.ears === 'pointy' && <path d="M 40 -48 L 44 -68 L 55 -52 Z" fill="#f9a8d4" opacity="0.5" />}
      {f.ears === 'round' && <circle cx="44" cy="-60" r="17" fill={ear} stroke={edge} strokeWidth="2.5" />}
      {f.ears === 'round' && <circle cx="44" cy="-60" r="9" fill="#f9a8d4" opacity="0.7" />}
    </g>;
  };

  // ---- drawing: plants ----
  const PETAL = { red: '#ef4444', white: '#f8fafc', yellow: '#facc15', purple: '#a855f7' };
  const PETAL_LINE = { red: '#fecaca', white: '#94a3b8', yellow: '#fef9c3', purple: '#e9d5ff' };
  const STEM = { tall: 150, short: 72 };
  const plant = (f, x, y, s, key) => {
    const blankStem = !STEM[f.height], h = STEM[f.height] || 110;
    const leaves = [0.3, 0.55, 0.8].filter(t => (f.height === 'short' ? t < 0.7 : true));
    const leaf = (t, side, k) => {
      const ly = -h * t, dir = side ? 1 : -1;
      if (f.leaf === 'long') return <ellipse key={k} cx={dir * 22} cy={ly} rx="24" ry="6" transform={`rotate(${dir * -18} 0 ${ly})`} fill="#1f9d4d" stroke="#86efac" strokeWidth="1.5" />;
      if (f.leaf === 'round') return <circle key={k} cx={dir * 14} cy={ly} r="12" fill="#1f9d4d" stroke="#86efac" strokeWidth="1.5" />;
      if (f.leaf === 'jagged') return <path key={k} d={`M 0 ${ly} l ${dir * 8} -10 l ${dir * 4} 6 l ${dir * 8} -9 l ${dir * 3} 8 l ${dir * 9} -6 l ${dir * -4} 12 l ${dir * -28} 0 Z`} fill="#1f9d4d" stroke="#86efac" strokeWidth="1.5" />;
      return null;
    };
    const petal = PETAL[f.flower];
    return <g key={key} transform={`translate(${x} ${y}) scale(${s})`} style={{ pointerEvents: 'none' }}>
      <ellipse cx="0" cy="42" rx="40" ry="6" fill="url(#ltShadow)" />
      <path d="M -30 0 H 30 L 23 40 H -23 Z" fill="#c2410c" /><path d="M -30 0 H 30 L 23 40 H -23 Z" fill={Art.fill.clay} stroke="#fdba74" strokeWidth="1.8" />
      <path d="M -33 -6 H 33 V 4 H -33 Z" fill="#ea580c" stroke="#fdba74" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M -30 0 H 30 L 23 40 H -23 Z" fill="url(#ltShade)" />
      <ellipse cx="0" cy="-6" rx="30" ry="4" fill="#3f2a1a" />
      <line x1="0" y1="-6" x2="0" y2={-h} stroke={blankStem ? '#94a3b8' : '#16a34a'} strokeWidth="5" strokeLinecap="round" strokeDasharray={blankStem ? '6 5' : undefined} />
      {leaves.map((t, i) => <g key={i}>{leaf(t, 0, 'a' + i)}{leaf(t, 1, 'b' + i)}</g>)}
      {petal && <g transform={`translate(0 ${-h - 10})`}>
        {[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cx="0" cy="-13" rx="8" ry="13" transform={`rotate(${a})`} fill={petal} stroke={PETAL_LINE[f.flower]} strokeWidth="1.4" />)}
        <circle r="17" fill={Art.fill.sheen} opacity="0.45" /><circle r="7" fill="#92400e" stroke="#fbbf24" strokeWidth="1.4" />
      </g>}
      {!petal && <circle cx="0" cy={-h - 10} r="16" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="5 4" />}
    </g>;
  };
  const young = (f, x, y, s, key) => (kind === 'plant' ? plant(f, x, y, s, key) : dog(f, x, y, s, key));

  // ---- tray pieces ----
  const icon = (k, v) => {
    if (k === 'ears') return <g>
      <circle cx="2" cy="8" r="15" fill="#3b5486" stroke="#a9c4f0" strokeWidth="1.5" />
      <ellipse cx="17" cy="13" rx="8" ry="6" fill="#3b5486" stroke="#a9c4f0" strokeWidth="1.5" /><circle cx="24" cy="11" r="2.5" fill="#0b0f19" /><circle cx="8" cy="4" r="2.2" fill="#0b0f19" />
      {v === 'floppy' && <path d="M -6 -6 C -18 -4 -20 18 -12 26 C -4 26 0 6 2 -4 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />}
      {v === 'pointy' && <path d="M -8 -4 L -6 -26 L 8 -6 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />}
      {v === 'round' && <circle cx="-4" cy="-8" r="9" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />}
    </g>;
    if (k === 'coat') return <g>
      <path d="M -18 -10 Q -20 -20 -6 -20 Q 2 -24 10 -18 Q 22 -16 20 -4 Q 24 8 16 16 Q 6 24 -6 20 Q -20 20 -20 8 Q -24 -2 -18 -10 Z" fill={COAT[v]} stroke={v === 'white' ? '#94a3b8' : '#fff'} strokeOpacity="0.8" strokeWidth="1.5" />
      <path d="M -10 -8 l 4 6 M 0 -12 l 3 7 M 8 -6 l 4 6 M -8 6 l 4 6 M 4 6 l 4 6" stroke="#0f172a" strokeWidth="1.3" opacity="0.35" />
    </g>;
    if (k === 'tail') return <g transform="translate(-6 -2)">
      <ellipse cx="18" cy="12" rx="16" ry="10" fill="#3b5486" stroke="#a9c4f0" strokeWidth="1.5" /><rect x="20" y="18" width="5" height="9" rx="2" fill="#3b5486" />
      {v === 'curly' && <path d="M 4 8 C -12 0 -16 -22 -2 -24 C 10 -26 10 -10 0 -10" stroke="#cbd5e1" strokeWidth="6" fill="none" strokeLinecap="round" />}
      {v === 'straight' && <path d="M 4 8 L -20 -18" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />}
      {v === 'fluffy' && <path d="M 6 12 C -10 14 -24 -4 -22 -24 C -12 -20 -4 -10 6 2 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />}
    </g>;
    if (k === 'height') return <g>
      <line x1="-14" y1="24" x2="14" y2="24" stroke="#7c2d12" strokeWidth="4" />
      <line x1="0" y1="22" x2="0" y2={v === 'tall' ? -24 : 2} stroke="#16a34a" strokeWidth="5" strokeLinecap="round" />
      <path d={v === 'tall' ? 'M 0 -6 q 10 -6 14 -2 q -6 6 -14 2 M 0 8 q -10 -6 -14 -2 q 6 6 14 2' : 'M 0 12 q 10 -6 14 -2 q -6 6 -14 2'} fill="#22c55e" />
    </g>;
    if (k === 'flower') return <g>
      {[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cx="0" cy="-11" rx="7" ry="11" transform={`rotate(${a})`} fill={PETAL[v]} stroke={PETAL_LINE[v]} strokeWidth="1.4" />)}
      <circle r="6" fill="#92400e" />
    </g>;
    if (k === 'leaf') return <g>
      {v === 'long' && <ellipse cx="0" cy="0" rx="22" ry="7" transform="rotate(-25)" fill="#1f9d4d" stroke="#86efac" strokeWidth="1.5" />}
      {v === 'round' && <circle cx="0" cy="0" r="15" fill="#1f9d4d" stroke="#86efac" strokeWidth="1.5" />}
      {v === 'jagged' && <path d="M -18 8 l 6 -14 l 5 6 l 6 -14 l 4 10 l 9 -8 l -3 16 l -27 4 Z" fill="#1f9d4d" stroke="#86efac" strokeWidth="1.5" />}
    </g>;
    return null;
  };

  const W = 680, H = 486;
  const YARD = kind === 'plant' ? 164 : 122; // where the parents' lawn starts
  const PY = kind === 'plant' ? 152 : 104, PS = kind === 'plant' ? 0.74 : 0.82;
  const CARD_Y = 200, CARD_H = 156, TRAY_Y = 376;
  const all = [...given.map(f => ({ f, given: true })), ...made.map((f, i) => ({ f, i }))];
  const cardW = all.length >= 3 ? 196 : 220;
  const cardX = n => W / 2 + (n - (all.length - 1) / 2) * (cardW + 16) - cardW / 2;
  const youngY = kind === 'plant' ? CARD_Y + 108 : CARD_Y + 92, YS = kind === 'plant' ? 0.56 : 0.72;
  const P = 56, GAP = 8, GROUP = 26;
  const pieces = [];
  KINDS.forEach((k, g) => (tray[k] || []).forEach((v, j) => pieces.push({ k, v, g, j })));
  const groupW = KINDS.map(k => (tray[k] || []).length * P + Math.max(0, (tray[k] || []).length - 1) * GAP);
  const trayW = groupW.reduce((a, b) => a + b, 0) + GROUP * (KINDS.length - 1);
  const pieceX = pc => W / 2 - trayW / 2 + groupW.slice(0, pc.g).reduce((a, b) => a + b, 0) + GROUP * pc.g + pc.j * (P + GAP) + P / 2;
  const pieceY = TRAY_Y + (H - 10 - TRAY_Y) / 2;

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    if (d.what === 'piece') {
      const n = all.findIndex((a, n) => !a.given && p.x > cardX(n) - 6 && p.x < cardX(n) + cardW + 6 && p.y > CARD_Y - 6 && p.y < CARD_Y + CARD_H + 6);
      if (n < 0) return;
      const i = all[n].i;
      setMade(m => m.map((f, j) => (j === i ? { ...f, [d.k]: d.v } : f)));
    } else if (d.what === 'pup') {
      setOut(o => (p.y > FLOOR_Y - 10 ? (o.includes(d.i) ? o : [...o, d.i]) : o.filter(i => i !== d.i)));
    }
  };

  // lineup layout
  const BED_Y = 196, BED_H = 150, FLOOR_Y = 366, LS = 0.58;
  const pupAt = i => {
    if (drag && drag.what === 'pup' && drag.i === i) return { x: drag.x, y: drag.y };
    const k = out.indexOf(i);
    if (k >= 0) return { x: W / 2 + (k - (out.length - 1) / 2) * 130, y: FLOOR_Y + 62 };
    return { x: 84 + i * 128, y: BED_Y + 84 };
  };

  const caption = mode === 'lineup' ? 'Drag a puppy to move it.' : kind === 'plant' ? 'Drag a part from the tray onto a young plant.' : 'Drag a part from the tray onto a puppy.';
  return (
    <Panel title={kind === 'plant' ? 'Seeds and Flowers' : 'Like the Parents'} caption={caption}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ltShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.25" /><stop offset="0.4" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#000000" stopOpacity="0.3" /></linearGradient>
          <radialGradient id="ltShadow"><stop offset="0" stopColor="#000000" stopOpacity="0.55" /><stop offset="1" stopColor="#000000" stopOpacity="0" /></radialGradient>
        </defs>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {/* the parents */}
        <clipPath id="ltYard"><rect x="20" y="10" width={W - 40} height="176" rx="16" /></clipPath>
        <g clipPath="url(#ltYard)" style={{ pointerEvents: 'none' }}>
          <Art.Sky w={W} h={190} time="night" />
          <circle cx="600" cy="40" r="1.8" fill="#fff" opacity="0.7" /><circle cx="60" cy="34" r="1.6" fill="#fff" opacity="0.6" /><circle cx="330" cy="30" r="1.6" fill="#fff" opacity="0.6" /><circle cx="400" cy="52" r="1.4" fill="#fff" opacity="0.5" />
          <path d={`M 0 ${YARD - 18} Q 170 ${YARD - 40} 340 ${YARD - 16} T 680 ${YARD - 20} V 190 H 0 Z`} fill="#0f3a35" />
          <rect x="0" y={YARD} width={W} height="80" fill="#1c5c3c" /><path d={`M 0 ${YARD} H ${W}`} stroke="#5fd6a4" strokeWidth="2" />
          <path d={[36, 96, 330, 356, 420, 566, 634].map((x, k) => `M ${x} ${YARD + 26 + (k % 3) * 8} l -4 -9 m 4 9 l 1 -12 m -1 12 l 6 -8`).join(' ')} stroke="#7be38f" strokeOpacity="0.6" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
        <rect x="20" y="10" width={W - 40} height="176" rx="16" fill="none" stroke="#8fb4e8" strokeOpacity="0.7" strokeWidth="2" />
        {kind === 'plant' ? plant(parents[0], 190, PY, PS, 'p0') : dog(parents[0], 190, PY, PS, 'p0')}
        {kind === 'plant' ? plant(parents[1], 490, PY, PS, 'p1') : dog(parents[1], 490, PY, PS, 'p1')}
        <path d="M 340 92 c -10 -14 -30 -4 -20 12 l 20 18 l 20 -18 c 10 -16 -10 -26 -20 -12 z" fill="#f43f5e" stroke="#fecdd3" strokeWidth="2" />

        {mode === 'build' && <g>
          {all.map((a, n) => <g key={'card' + n}>
            <rect id={a.given ? 'given-' + n : 'young-' + a.i} x={cardX(n)} y={CARD_Y} width={cardW} height={CARD_H} rx="14"
              fill={a.given ? '#22365e' : '#13203c'} stroke={a.given ? '#8fb4e8' : '#a9c4f0'} strokeWidth="2" strokeDasharray={a.given ? undefined : '6 5'} />
            {young(a.f, cardX(n) + cardW / 2 + (kind === 'plant' ? 0 : 0), youngY, YS, 'y' + n)}
          </g>)}
          <rect x="20" y={TRAY_Y} width={W - 40} height={H - TRAY_Y - 10} rx="16" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="2" />
          {pieces.map(pc => <g key={pc.k + pc.v} id={'piece-' + pc.k + '-' + pc.v} onPointerDown={e => grab({ what: 'piece', k: pc.k, v: pc.v }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
            <rect x={pieceX(pc) - P / 2} y={pieceY - P / 2} width={P} height={P} rx="12" fill="#1b2a4c" stroke="#8fb4e8" strokeWidth="2" />
            <g transform={`translate(${pieceX(pc)} ${pieceY})`} style={{ pointerEvents: 'none' }}>{icon(pc.k, pc.v)}</g>
          </g>)}
          {drag && drag.what === 'piece' && <g transform={`translate(${drag.x} ${drag.y})`} style={{ pointerEvents: 'none' }}>
            <rect x={-P / 2} y={-P / 2} width={P} height={P} rx="12" fill="#1b2a4c" stroke="#ffffff" strokeWidth="2" opacity="0.9" />{icon(drag.k, drag.v)}
          </g>}
        </g>}

        {mode === 'lineup' && <g>
          <rect x="20" y={BED_Y} width={W - 40} height={BED_H} rx="40" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="2.5" />
          <rect x="34" y={BED_Y + 14} width={W - 68} height={BED_H - 28} rx="30" fill="#1d3f6e" stroke="#7fb0ee" strokeWidth="2" /><path d={[70, 130, 190, 250, 310, 370, 430, 490, 550, 610].map((x, k) => `M ${x} ${BED_Y + 34 + (k % 2) * 60} q 9 -7 18 0`).join(' ')} stroke="#7fb0ee" strokeOpacity="0.4" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <rect x="20" y={BED_Y} width={W - 40} height={BED_H} rx="40" fill="url(#ltShade)" />
          <rect id="floor" x="120" y={FLOOR_Y} width={W - 240} height={H - FLOOR_Y - 12} rx="16" fill="#1c5c3c" fillOpacity="0.55" stroke="#8fd6b0" strokeWidth="2.5" strokeDasharray="6 5" />
          {lineup.map((f, i) => { const s = pupAt(i); return <g key={'pup' + i} id={'pup-' + i} onPointerDown={e => grab({ what: 'pup', i }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
            <rect x={s.x - 60} y={s.y - 50} width="120" height="88" fill="transparent" />
            {dog(f, s.x, s.y, LS, 'd' + i)}
          </g>; })}
        </g>}
      </svg>
    </Panel>
  );
}
