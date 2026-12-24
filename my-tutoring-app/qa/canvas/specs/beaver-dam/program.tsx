function Display({ params, lumina }) {
  // A stream seen from the side, flowing left to right. The child builds a beaver's dam across it: each stick dropped
  // in the stream adds one layer to the dam, mud packs a gap, and the water behind the dam rises to what the dam holds.
  // The water level is computed from the dam (its layers and whether a gap at the bottom is open), never set.
  // params.mode: 'build' (sticks and mud on the bank), 'lodge' (move the beaver's lodge), 'animals' (move animals).
  // params.layers: dam layers at the start. params.gap: the bottom layer has a hole that leaks until mud packs it.
  // params.mud: a mud pile on the bank. params.beaver: the beaver waits in the stream above the dam.
  // params.lodgeAt: 'none' | 'pond' (fixed in the pond) | 'bank' (on the bank, the child can move it).
  // params.cover: what the water must cover, 'beaver' | 'door'. params.fox: a fox on the bank.
  // params.animals: animals on the bank for mode 'animals'. params.home: the ones that live in a pond.
  const mode = ['build', 'lodge', 'animals'].includes(params.mode) ? params.mode : 'build';
  const startLayers = Math.max(0, Math.min(6, Number(params.layers) || 0));
  const gap = params.gap === true;
  const hasMud = params.mud !== false;
  const beaver = params.beaver === true;
  const lodgeAt = ['none', 'pond', 'bank'].includes(params.lodgeAt) ? params.lodgeAt : 'none';
  const cover = params.cover === 'door' ? 'door' : 'beaver';
  const fox = params.fox === true;
  const animals = (Array.isArray(params.animals) ? params.animals : ['frog', 'duck', 'rabbit', 'squirrel']).slice(0, 4);
  const home = Array.isArray(params.home) ? params.home : ['frog', 'duck'];
  const EMOJI = { frog: '🐸', duck: '🦆', rabbit: '🐇', squirrel: '🐿️', turtle: '🐢', deer: '🦌' };

  const W = 680, H = 430, BED = 372, TOP = 196, BX0 = 190, BX1 = 290, DAMX = 440, L = 26, MAXL = 6;
  const BEAVER_H = 62, DOOR_H = 90, LODGE_W = 150, LODGE_H = 165;
  const ground = x => (x <= BX0 ? TOP : x <= BX1 ? TOP + ((x - BX0) * (BED - TOP)) / (BX1 - BX0) : x <= DAMX ? BED : BED + ((x - DAMX) / (W - DAMX)) * 12);

  const [layers, setLayers] = useState(startLayers);
  const [mud, setMud] = useState(false);
  const [bankSticks, setBankSticks] = useState(0);
  const [bankMud, setBankMud] = useState(0);
  const [lodgeX, setLodgeX] = useState(lodgeAt === 'bank' ? 80 : 318);
  const [inPond, setInPond] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const sealed = layers > 0 && (!gap || mud);
  const depth = layers === 0 ? 10 : !sealed ? 14 : layers * L - 6; // water height above the bed, behind the dam
  const surface = BED - depth;
  const pondLeft = BX0 + ((surface - TOP) * (BX1 - BX0)) / (BED - TOP);
  const damHalf = i => 40 - i * 3; // half width of layer i (the dam is wider at the bottom)
  const damTop = BED - layers * L;

  const lodgeShown = lodgeAt !== 'none';
  const lodgeBase = ground(lodgeX);
  const lodgeInPond = lodgeX - LODGE_W / 2 > pondLeft && lodgeX + LODGE_W / 2 < DAMX - damHalf(0) && lodgeX < DAMX;
  const doorUnder = lodgeX < DAMX ? lodgeBase - DOOR_H > surface + 2 : false;

  let goalMet = false;
  if (mode === 'build') goalMet = cover === 'door' ? lodgeShown && lodgeInPond && doorUnder : depth >= BEAVER_H + 4;
  if (mode === 'lodge') goalMet = lodgeInPond && doorUnder;
  if (mode === 'animals') goalMet = animals.every(a => inPond.includes(a) === home.includes(a));

  const lodgePlace = () => (lodgeX < BX0 + 10 ? 'on the bank' : lodgeX > DAMX ? 'below the dam' : lodgeInPond ? 'in the pond' : 'at the edge of the pond');
  useEffect(() => {
    if (mode === 'build' && gap) lumina.answer('mud', [{ says: 'sticks', because: 'thinks a taller dam stops a leak at the bottom' }]);
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    const facts = {
      sticksInDam: layers,
      water: layers === 0 ? 'a shallow stream' : !sealed ? 'running out through a hole at the bottom of the dam' : 'a pond behind the dam, about ' + layers + ' sticks deep',
    };
    if (gap) facts.holeAtBottomOfDam = mud ? 'packed with mud' : 'open';
    if (mode === 'build') { facts.sticksOnBank = bankSticks; if (hasMud) facts.mudOnBank = bankMud; }
    if (beaver) facts.beaver = 'in the stream above the dam';
    if (lodgeShown) facts.lodge = lodgePlace();
    if (fox) facts.fox = 'on the bank';
    if (mode === 'animals') { facts.animalsInPond = inPond.join(', ') || 'none'; facts.animalsOnBank = animals.filter(a => !inPond.includes(a)).join(', ') || 'none'; }
    lumina.scene(facts);
  }, [layers, mud, bankSticks, bankMud, lodgeX, inPond, goalMet]);

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const inStream = p.x > BX1 - 40 && p.y > TOP + 20;
    if (d.what === 'stick') {
      if (inStream && layers < MAXL) setLayers(n => n + 1);
      else if (!inStream) setBankSticks(n => Math.min(6, n + 1));
    } else if (d.what === 'mud') {
      if (inStream && layers > 0 && Math.abs(p.x - DAMX) < 90) setMud(true);
      else if (!inStream) setBankMud(n => Math.min(3, n + 1));
    } else if (d.what === 'lodge') {
      let x = Math.max(LODGE_W / 2 + 6, Math.min(W - LODGE_W / 2 - 6, p.x));
      if (Math.abs(x - DAMX) < LODGE_W / 2 + 44) x = x < DAMX ? DAMX - LODGE_W / 2 - 44 : DAMX + LODGE_W / 2 + 44;
      setLodgeX(x);
    } else if (d.what === 'animal') {
      const wet = p.x > pondLeft && p.x < DAMX - 30 && p.y > surface - 70;
      setInPond(s => (wet ? (s.includes(d.id) ? s : [...s, d.id]) : s.filter(a => a !== d.id)));
    }
  };

  // ---- drawing ----
  const stick = (x1, y1, x2, y2, k) => <g key={k} style={{ pointerEvents: 'none' }}>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#d9a066" strokeWidth="10.5" strokeLinecap="round" />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7a4a22" strokeWidth="8" strokeLinecap="round" />
    <line x1={x1} y1={y1 - 2} x2={x2} y2={y2 - 2} stroke="#c08a50" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    <circle cx={x2} cy={y2} r="4" fill="#e7c48f" stroke="#5c3a1e" strokeWidth="1.5" />
  </g>;
  const layer = i => {
    const y = BED - i * L - L / 2, hw = damHalf(i), hole = gap && !mud && i === 0;
    const parts = hole
      ? [stick(DAMX - hw, y + 4, DAMX - 12, y - 3, 'a'), stick(DAMX + 12, y + 3, DAMX + hw, y - 4, 'b'), stick(DAMX - hw + 4, y - 7, DAMX - 14, y - 9, 'c'), stick(DAMX + 14, y - 9, DAMX + hw - 4, y - 7, 'd')]
      : [stick(DAMX - hw, y + 5, DAMX + hw, y - 3, 'a'), stick(DAMX - hw + 6, y - 4, DAMX + hw - 2, y + 2, 'b'), stick(DAMX - hw + 2, y - 9, DAMX + hw - 8, y - 8, 'c')];
    return <g key={'layer-' + i}>
      <rect x={DAMX - hw} y={BED - (i + 1) * L} width={hw * 2} height={L} fill="#4a3220" />
      {parts}
      {hole && <rect x={DAMX - 10} y={BED - L + 4} width="20" height={L - 4} rx="4" fill="#0b1324" />}
    </g>;
  };
  const mudPacking = () => <g style={{ pointerEvents: 'none' }}>
    <path d={`M ${DAMX - 44} ${BED} Q ${DAMX - 46} ${BED - 34} ${DAMX - 20} ${BED - 40} Q ${DAMX} ${BED - 52} ${DAMX + 22} ${BED - 38} Q ${DAMX + 46} ${BED - 32} ${DAMX + 44} ${BED} Z`} fill={Art.fill.soil} stroke="#c08a50" strokeWidth="1.6" />
    <path d={`M ${DAMX - 30} ${BED - 34} Q ${DAMX - 6} ${BED - 46} ${DAMX + 18} ${BED - 34}`} stroke="#8a5a32" strokeWidth="3" fill="none" strokeLinecap="round" />
    <ellipse cx={DAMX + 8} cy={BED - 22} rx="6" ry="3" fill="#a87447" opacity="0.6" />
  </g>;
  const lodge = (x, base, held) => <g>
    <ellipse cx={x} cy={base + 4} rx={LODGE_W / 2 + 8} ry="8" fill="url(#bdShadow)" />
    <path d={`M ${x - LODGE_W / 2} ${base} Q ${x - LODGE_W / 2 + 6} ${base - LODGE_H} ${x} ${base - LODGE_H} Q ${x + LODGE_W / 2 - 6} ${base - LODGE_H} ${x + LODGE_W / 2} ${base} Z`} fill="#5b3a1e" stroke={held ? '#ffffff' : '#c08a50'} strokeWidth="2.5" />
    {[0, 1, 2, 3, 4, 5].map(k => {
      const yy = base - 18 - k * 24, half = (LODGE_W / 2 - 8) * Math.sqrt(Math.max(0.05, 1 - ((k * 24 + 18) / LODGE_H) ** 2));
      return <g key={k}>{stick(x - half, yy + (k % 2 ? 5 : -4), x + half, yy + (k % 2 ? -5 : 4), 'l' + k)}</g>;
    })}
    <path d={`M ${x - LODGE_W / 2} ${base} Q ${x - LODGE_W / 2 + 6} ${base - LODGE_H} ${x} ${base - LODGE_H} Q ${x + LODGE_W / 2 - 6} ${base - LODGE_H} ${x + LODGE_W / 2} ${base} Z`} fill="url(#bdShade)" style={{ pointerEvents: 'none' }} />
    <path d={`M ${x - 19} ${base} V ${base - DOOR_H + 19} Q ${x - 19} ${base - DOOR_H} ${x} ${base - DOOR_H} Q ${x + 19} ${base - DOOR_H} ${x + 19} ${base - DOOR_H + 19} V ${base} Z`} fill="#0b0f19" stroke="#c08a50" strokeWidth="2.5" />
  </g>;
  const stickPile = () => <g id="pile-sticks" onPointerDown={e => grab({ what: 'stick' }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
    <rect x="14" y={TOP - 58} width="92" height="62" fill="transparent" />
    <ellipse cx="60" cy={TOP + 2} rx="48" ry="7" fill="url(#bdShadow)" />
    {stick(18, TOP - 6, 100, TOP - 12, 's1')}{stick(22, TOP - 18, 96, TOP - 10, 's2')}{stick(28, TOP - 26, 92, TOP - 30, 's3')}{stick(34, TOP - 40, 86, TOP - 34, 's4')}{stick(40, TOP - 48, 80, TOP - 52, 's5')}
  </g>;
  const mudPile = () => <g id="pile-mud" onPointerDown={e => grab({ what: 'mud' }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
    <rect x="116" y={TOP - 50} width="70" height="54" fill="transparent" />
    <ellipse cx="151" cy={TOP + 2} rx="36" ry="6" fill="url(#bdShadow)" />
    <path d={`M 120 ${TOP} Q 122 ${TOP - 30} 140 ${TOP - 34} Q 152 ${TOP - 48} 166 ${TOP - 32} Q 184 ${TOP - 26} 182 ${TOP} Z`} fill={Art.fill.soil} stroke="#c08a50" strokeWidth="1.8" />
    <path d={`M 132 ${TOP - 26} Q 148 ${TOP - 38} 164 ${TOP - 26}`} stroke="#8a5a32" strokeWidth="3" fill="none" strokeLinecap="round" />
    <ellipse cx="160" cy={TOP - 14} rx="7" ry="3" fill="#a87447" opacity="0.6" />
  </g>;
  const emoji = (ch, x, y, size, key) => <Drawn key={key} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" style={{ pointerEvents: 'none' }}>{ch}</Drawn>;

  const animalSpot = a => {
    if (drag && drag.what === 'animal' && drag.id === a) return { x: drag.x, y: drag.y };
    const k = inPond.indexOf(a);
    if (k >= 0) return { x: pondLeft + 50 + k * 52, y: surface - 8 };
    const i = animals.indexOf(a);
    return { x: 30 + i * 46, y: TOP - 24 };
  };

  const upstream = `M ${pondLeft} ${surface} L ${DAMX - (layers ? damHalf(Math.min(layers - 1, Math.floor(depth / L))) : 0)} ${surface} L ${DAMX} ${BED} L ${BX1} ${BED} Z`;
  const downTop = DAMX + (layers ? damHalf(0) : 0);
  const caption = mode === 'lodge' ? 'Drag the lodge to move it.' : mode === 'animals' ? 'Drag an animal to move it.' : 'Drag sticks or mud from the bank into the stream.';

  return (
    <Panel title="Beaver Dam" caption={caption}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="bdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f172a" /><stop offset="0.6" stopColor="#1e3a5f" /><stop offset="1" stopColor="#3b5b6e" /></linearGradient>
          <linearGradient id="bdShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.22" /><stop offset="0.35" stopColor="#ffffff" stopOpacity="0.03" /><stop offset="0.8" stopColor="#000000" stopOpacity="0.15" /><stop offset="1" stopColor="#000000" stopOpacity="0.45" /></linearGradient>
          <linearGradient id="bdWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" stopOpacity="0.62" /><stop offset="1" stopColor="#1e3a8a" stopOpacity="0.85" /></linearGradient>
          <radialGradient id="bdShadow"><stop offset="0" stopColor="#000000" stopOpacity="0.55" /><stop offset="1" stopColor="#000000" stopOpacity="0" /></radialGradient>
          <style>{`.bdFlow{animation:bdFlow 1.6s linear infinite}@keyframes bdFlow{0%{stroke-dashoffset:0}100%{stroke-dashoffset:-28}}`}</style>
        </defs>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        <Art.Sky w={W} h={BED} time="night" />
        {[[60, 40], [150, 70], [250, 30], [330, 82], [420, 46], [520, 24], [600, 66], [660, 34], [300, 120], [470, 104]].map(([x, y], k) => <circle key={'star' + k} cx={x} cy={y} r={k % 3 ? 1.4 : 2} fill="#e2e8f0" opacity="0.7" />)}
        <g transform="translate(560 64)"><circle r="46" fill={Art.fill.glow} opacity="0.6" /><circle r="22" fill="#d9dfe8" /><g fill="#a9b4c6"><ellipse cx="-7" cy="-7" rx="7" ry="6" /><ellipse cx="5" cy="-9" rx="5" ry="4" /><ellipse cx="-9" cy="4" rx="5" ry="6" /><ellipse cx="6" cy="3" rx="3.6" ry="3" /></g><circle r="22" fill={Art.fill.sheen} stroke="#fffbea" strokeWidth="1.6" /></g>
        {/* far hills in haze and trees */}
        <path d={`M 0 190 Q 120 120 240 170 Q 360 110 480 160 Q 590 120 680 150 V 330 H 0 Z`} fill="#12365a" stroke="#67c5d8" strokeOpacity="0.5" strokeWidth="1.6" />
        <path d={`M 0 230 Q 150 180 300 220 Q 460 180 680 215 V 360 H 0 Z`} fill="#15493d" stroke="#5fd6a4" strokeOpacity="0.7" strokeWidth="1.6" />
        {[520, 560, 610, 650].map((x, k) => <g key={'tree' + k} opacity="0.9">
          <rect x={x - 3} y={220 - (k % 2) * 14} width="6" height="40" fill="#6b4226" />
          <path d={`M ${x} ${150 - (k % 2) * 14} L ${x + 22} ${226 - (k % 2) * 14} H ${x - 22} Z`} fill="#1d6b46" />
          <path d={`M ${x} ${150 - (k % 2) * 14} L ${x + 22} ${226 - (k % 2) * 14} H ${x - 22} Z`} fill="url(#bdShade)" stroke="#7be0b0" strokeOpacity="0.8" strokeWidth="1.6" strokeLinejoin="round" />
        </g>)}
        {/* the far side of the valley floor, right of the dam */}
        <path d={`M ${DAMX} ${BED - 4} L ${W} ${BED + 6} V ${H} H ${DAMX} Z`} fill="#2f5a34" />
        {/* streambed */}
        <rect x={BX1 - 10} y={BED} width={W - BX1 + 10} height={H - BED} fill="#44403c" />
        <path d={`M ${BX1 - 10} ${BED} H ${DAMX} L ${W} ${BED + 12}`} stroke="#78716c" strokeWidth="3" fill="none" />
        {[310, 352, 396, 492, 540, 600, 650].map((x, k) => <ellipse key={'peb' + k} cx={x} cy={ground(x) + 6 + (k % 3) * 4} rx={6 + (k % 2) * 3} ry="3.5" fill="#a8a29e" opacity="0.7" />)}
        <rect x={BX1 - 10} y={BED} width={W - BX1 + 10} height={H - BED} fill="url(#bdShade)" />
        {lodgeAt === 'pond' && lodge(318, ground(318), false)}
        {/* the moveable lodge */}
        {lodgeAt === 'bank' && <g id="lodge" onPointerDown={e => grab({ what: 'lodge' }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
          {drag && drag.what === 'lodge' ? lodge(drag.x, drag.y + LODGE_H / 2, true) : lodge(lodgeX, lodgeBase, false)}
        </g>}
        {/* left bank: grass top face and earth front */}
        <path d={`M 0 ${TOP} H ${BX0} L ${BX1} ${BED} L ${BX1 + 10} ${H} H 0 Z`} fill={Art.fill.soil} style={{ pointerEvents: 'none' }} />
        <path d={`M 0 ${TOP} H ${BX0} L ${BX1} ${BED} L ${BX1 + 10} ${H} H 0 Z`} fill="url(#bdShade)" style={{ pointerEvents: 'none' }} />
        <path d={`M 0 ${TOP - 8} H ${BX0 + 6} L ${BX0 + 2} ${TOP} H 0 Z`} fill="#23703f" stroke="#7be38f" strokeWidth="1.8" />
        <path d={`M 0 ${TOP} H ${BX0} L ${BX1} ${BED}`} stroke="#2f8a4e" strokeWidth="4" fill="none" />
        {[230, 252, 270].map((x, k) => <path key={'reed' + k} d={`M ${x} ${ground(x)} q -3 -30 ${2 + k} -44`} stroke="#7be38f" strokeWidth="3" fill="none" strokeLinecap="round" />)}
        {[40, 110, 170].map((x, k) => <path key={'grass' + k} d={`M ${x} ${TOP - 6} l -4 -10 M ${x + 4} ${TOP - 6} l 2 -12 M ${x + 8} ${TOP - 6} l 5 -9`} stroke="#7be38f" strokeWidth="2" strokeLinecap="round" />)}
        {/* the beaver sitting up on the streambed, BEAVER_H tall: its head is out of the water until the pond is deeper than it */}
        {beaver && <g transform={`translate(340 ${BED})`} style={{ pointerEvents: 'none' }}>
          <ellipse cx="-22" cy="-5" rx="19" ry="6" fill="#4a2e14" stroke="#b98657" strokeWidth="1.2" transform="rotate(-8 -22 -5)" />
          <path d="M -36 -7 L -10 -3 M -32 -2 L -12 -8 M -26 -10 L -22 0" stroke="#2b1a0b" strokeWidth="1" opacity="0.6" />
          <ellipse cx="0" cy="-24" rx="17" ry="22" fill="#8b5a2b" stroke="#dba36a" strokeWidth="1.5" />
          <ellipse cx="4" cy="-20" rx="10" ry="15" fill="#a87442" />
          <ellipse cx="-6" cy="-30" rx="6" ry="12" fill="#fff" opacity="0.12" />
          <ellipse cx="-4" cy="-2" rx="9" ry="3" fill="#3b2410" />
          <ellipse cx="10" cy="-30" rx="4.5" ry="3.5" fill="#6b4220" />
          <circle cx="-4" cy="-58.5" r="3.5" fill="#6b4220" stroke="#dba36a" strokeWidth="1.2" /><circle cx="11" cy="-58.5" r="3.5" fill="#6b4220" stroke="#dba36a" strokeWidth="1.2" />
          <circle cx="4" cy="-50" r="11.3" fill="#8b5a2b" stroke="#dba36a" strokeWidth="1.4" />
          <ellipse cx="12" cy="-46" rx="6.5" ry="4.5" fill="#a87442" />
          <circle cx="17" cy="-48" r="2.4" fill="#1c1917" />
          <circle cx="7" cy="-53" r="2" fill="#111827" /><circle cx="7.6" cy="-53.6" r="0.7" fill="#fff" />
          <rect x="11" y="-42.5" width="4.5" height="5.5" rx="1" fill="#fef3c7" stroke="#78350f" strokeWidth="0.6" />
        </g>}
        {/* water behind the dam */}
        <path d={upstream} fill="url(#bdWater)" style={{ pointerEvents: 'none' }} />
        <line x1={pondLeft} y1={surface} x2={DAMX - (layers ? 30 : 0)} y2={surface} stroke="#bae6fd" strokeWidth="2.5" style={{ pointerEvents: 'none' }} />
        {[0, 1, 2].map(k => <path key={'rip' + k} d={`M ${pondLeft + 30 + k * 60} ${surface + 8 + k * 3} q 10 -4 20 0`} stroke="#bae6fd" strokeWidth="1.5" fill="none" opacity="0.6" />)}
        {/* water below the dam */}
        <path d={`M ${downTop} ${BED - 9} L ${W} ${BED + 3} L ${W} ${BED + 12} L ${downTop} ${BED} Z`} fill="url(#bdWater)" style={{ pointerEvents: 'none' }} />
        <path className="bdFlow" d={`M ${downTop + 6} ${BED - 6} L ${W} ${BED + 6}`} stroke="#e0f2fe" strokeWidth="1.5" strokeDasharray="3 25" fill="none" opacity="0.7" />
        {/* the dam */}
        <rect id="dam" x={DAMX - 70} y={BED - MAXL * L - 10} width="140" height={MAXL * L + 10} fill="transparent" />
        {layers === 0 && <rect x={DAMX - 44} y={BED - 12} width="88" height="16" rx="6" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {layers > 0 && <ellipse cx={DAMX + 6} cy={BED + 4} rx="56" ry="7" fill="url(#bdShadow)" />}
        {Array.from({ length: layers }, (_, i) => layer(i))}
        {layers > 0 && <path d={`M ${DAMX - damHalf(0)} ${BED} L ${DAMX - damHalf(layers - 1)} ${damTop} H ${DAMX + damHalf(layers - 1)} L ${DAMX + damHalf(0)} ${BED} Z`} fill="url(#bdShade)" style={{ pointerEvents: 'none' }} />}
        {mud && mudPacking()}
        {layers > 0 && !sealed && <path className="bdFlow" d={`M ${DAMX - 8} ${BED - 10} Q ${DAMX + 40} ${BED - 12} ${DAMX + 70} ${BED - 2}`} stroke="#38bdf8" strokeWidth="7" fill="none" opacity="0.7" strokeLinecap="round" />}
        {sealed && <path className="bdFlow" d={`M ${DAMX - damHalf(layers - 1)} ${damTop + 2} Q ${DAMX + 10} ${damTop - 2} ${DAMX + damHalf(layers - 1) + 4} ${damTop + 8} L ${DAMX + damHalf(0) + 6} ${BED - 6}`} stroke="#7dd3fc" strokeWidth="4" fill="none" opacity="0.45" strokeLinecap="round" />}
        {mode === 'animals' && layers > 0 && emoji('🦫', DAMX, damTop - 20, 52, 'beaver-top')}
        {/* loose things on the bank */}
        {Array.from({ length: bankSticks }, (_, k) => { const x = BX0 + 10 + k * 13, y = ground(x); return stick(x - 26, y - 4 - k * 2, x + 18, y + 6 - k * 2, 'bank' + k); })}
        {Array.from({ length: bankMud }, (_, k) => { const x = BX0 + 20 + k * 22, y = ground(x); return <ellipse key={'bm' + k} cx={x} cy={y - 4} rx="13" ry="7" fill="#5b3a1e" />; })}
        {fox && emoji('🦊', 182, TOP - 28, 60, 'fox')}
        {/* supplies */}
        {mode === 'build' && stickPile()}
        {mode === 'build' && hasMud && mudPile()}
        {/* animals */}
        {mode === 'animals' && animals.map(a => { const s = animalSpot(a); return <g key={a} id={'animal-' + a} onPointerDown={e => grab({ what: 'animal', id: a }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
          <circle cx={s.x} cy={s.y} r="24" fill="transparent" />
          <ellipse cx={s.x} cy={s.y + 20} rx="16" ry="4" fill="url(#bdShadow)" />
          {emoji(EMOJI[a] || '🐸', s.x, s.y + 4, 40)}
        </g>; })}
        {mode === 'animals' && inPond.map((a, k) => <path key={'wet' + a} d={`M ${pondLeft + 30 + k * 52} ${surface + 2} q 20 6 40 0`} stroke="#bae6fd" strokeWidth="2" fill="none" />)}
        {/* things in flight */}
        {drag && drag.what === 'stick' && stick(drag.x - 40, drag.y + 4, drag.x + 40, drag.y - 4, 'held')}
        {drag && drag.what === 'mud' && <ellipse cx={drag.x} cy={drag.y} rx="22" ry="13" fill="#5b3a1e" stroke="#e2e8f0" strokeWidth="2" style={{ pointerEvents: 'none' }} />}
        {/* drop aims for plays: places in the world, never drawn */}
        <rect id="spot-bank" x={BX0 + 4} y={TOP + 20} width="50" height="50" fill="transparent" style={{ pointerEvents: 'none' }} />
        <rect id="spot-pond" x="320" y="300" width="40" height="40" fill="transparent" style={{ pointerEvents: 'none' }} />
        <rect id="spot-below" x="565" y="300" width="40" height="40" fill="transparent" style={{ pointerEvents: 'none' }} />
      </svg>
    </Panel>
  );
}
