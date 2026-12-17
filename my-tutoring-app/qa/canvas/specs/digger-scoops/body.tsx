function Display({ params, lumina }) {
  // Preschool. A digger, a dirt pile and a dump truck. One tap on the digger side is one scoop: the arm digs, reaches
  // over and drops one lump in the truck. A tap on the truck tips it out. A card shows how many.
  // params.want: scoops on the card (1-3). params.card: 'lumps' or 'dots' (what the card draws).
  // params.place: 'row' or 'scatter' (how the card lays them out). params.start: lumps already in the truck.
  // It stands in the kit's Art.Scene (a meadow by day, a patch of dug earth under the machines); every tap puffs dust.
//ART
  const want = Math.max(1, Math.min(3, Number(params.want) || 2));
  const dots = params.card === 'dots', scatter = params.place === 'scatter';
  const ROOM = 5;
  const [n, setN] = useState(() => Math.max(0, Math.min(ROOM, Number(params.start) || 0))); // lumps sent to the truck
  const [act, setAct] = useState(null); // { kind: 'scoop' | 'spill' | 'tip', t0 }
  const [now, setNow] = useState(0);
  const [tapped, setTapped] = useState(false);
  const lastTap = useRef(0);
  const [landed, setLanded] = useState(n); // lumps the digger has dropped in so far; taps ahead of it wait their turn
  const [tipped, setTipped] = useState(false);
  const DUR = { scoop: 1200, spill: 1680, tip: 1300 };
  const [fx, setFx] = useState({ tap: 0, drop: 0, tip: 0 }); // juice counters: a dig, a lump landing, a tip (the same for any count)

  useEffect(() => {
    if (!act) return;
    let id;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (t - act.t0 < DUR[act.kind]) id = requestAnimationFrame(tick);
      else { setAct(null); if (act.kind === 'scoop') { setLanded(k => k + 1); setFx(f => ({ ...f, drop: f.drop + 1 })); } if (act.kind === 'tip') setLanded(0); }
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [act]);

  // Every tap is one scoop, however fast the taps come: the arm works through them one at a time. A tip
  // empties the truck; scoops tapped during it come after it.
  useEffect(() => {
    if (act) return;
    if (landed < n) begin('scoop');
  }, [act, n, landed]);

  // A tapped scoop counts from the tap, so Check during the swing is judged on what the child did.
  const count = n, inTruck = act && act.kind === 'tip' ? 0 : landed, began = Math.max(0, Math.min(ROOM, Number(params.start) || 0));
  useEffect(() => {
    lumina.goal(count === want);
    lumina.scene({ card: `a picture of ${want} ${dots ? 'dots' : want === 1 ? 'lump of dirt' : 'lumps of dirt'}`, lumpsInTheTruck: inTruck, scoopsWaitingForTheDigger: count - inTruck, ...(began ? { lumpsInTheTruckAtTheStart: began } : {}), truckWasTippedOut: tipped ? 'yes' : 'no' });
  }, [count, inTruck, tipped]);

  const begin = kind => { const t = performance.now(); setNow(t); setAct({ kind, t0: t }); };
  const scoop = () => {
    const t = performance.now();
    if (t - lastTap.current < 180) return; // a double tap by accident is one
    lastTap.current = t; setTapped(true); setFx(f => ({ ...f, tap: f.tap + 1 }));
    if (n < ROOM) setN(n + 1);
    else if (!act) begin('spill');
  };
  const tip = () => { if (act) return; setFx(f => ({ ...f, tip: f.tip + 1 })); if (n > 0) setTipped(true); setN(0); begin('tip'); };

  const W = 680, H = 430, G = 338, S = 1.14, DX = 26; // the digger's place and size
  const TX = 356, BW = 132, TS = 1.12;                // the truck's
  const digging = act && act.kind !== 'tip', t = act ? (now - act.t0) * (digging ? 1.25 : 1) : 0;
  // The wrist's path, in the digger's own units: rest, into the pile, curl, up and over the truck, open, back.
  const REST = [214, -120, 50];
  const arm = digging ? MA.keys([[0, ...REST], [330, 196, -62, -8], [560, 178, -56, 70], [950, 318, -176, 78], [1080, 330, -172, 70], [1260, 330, -172, -46], [1340, 328, -174, -40], [1500, ...REST]], t) : REST;
  const loaded = digging && t > 430 && t < 1120;
  // Where lump k rests in the bed.
  const R = 22, spot = k => ({ x: [24, 66, 108, 45, 87][k], y: [-25, -25, -25, -58, -58][k] });
  const inBed = landed;
  const tipping = act && act.kind === 'tip';
  const tilt = tipping ? MA.keys([[0, 0], [450, -38], [850, -38], [1300, 0]], t)[0] : 0;
  const lumpIn = k => {
    const p = spot(k), u = tipping ? MA.ramp(t, 280, 780) : 0, e = u * u;
    return <g key={k} transform={`translate(${p.x - e * (p.x + 90)} ${p.y + e * 10})`} opacity={1 - MA.ramp(u, 0.8, 1)}>{MA.lump(R, k * 47 - e * 260)}</g>;
  };
  const from = { x: 50, y: -116 };
  const flying = () => {
    if (!digging || t < 1120) return null;
    if (act.kind === 'scoop') { const p = spot(landed), u = MA.ramp(t, 1120, 1420); return <g transform={`translate(${from.x + (p.x - from.x) * u} ${from.y + (p.y - from.y) * u * u})`}>{MA.lump(R, landed * 47 * u)}</g>; }
    const [x, y, r, o] = MA.keys([[1120, 50, -116, 0, 1], [1400, 66, -84, 0, 1], [1650, -20, -78, -120, 1], [1900, -46, 26, -220, 1], [2100, -96, 30, -420, 0]], t);
    return <g transform={`translate(${x} ${y}) rotate(${r})`} opacity={o}>{MA.lump(R)}</g>;
  };
  // The card's pictures.
  const CX = 560, CY = 64;
  const marks = scatter ? [[[0, 0]], [[-36, -14], [34, 16]], [[-46, 14], [2, -18], [48, 12]]][want - 1] : Array.from({ length: want }, (_, i) => [(i - (want - 1) / 2) * 52, 0]);

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={G} decor={false} sun={{ x: 64, y: 58 }} clouds={2}>
        {MA.defs()}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 ${G + 14} Q ${W * 0.3} ${G - 4} ${W * 0.55} ${G + 8} T ${W} ${G + 6} V ${H} H 0 Z`} fill="url(#maDirt)" />
          <path d={`M 0 ${G + 14} Q ${W * 0.3} ${G - 4} ${W * 0.55} ${G + 8} T ${W} ${G + 6} V ${H} H 0 Z`} fill={Art.fill.soil} opacity="0.5" />
          <path d={`M 0 ${G + 14} Q ${W * 0.3} ${G - 4} ${W * 0.55} ${G + 8} T ${W} ${G + 6}`} fill="none" stroke="#c08a52" strokeWidth="5" />
          {Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={(i * 137) % W} cy={G + 30 + ((i * 53) % Math.max(20, H - G - 44))} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />)}
        </g>
        <g id="card" style={{ pointerEvents: 'none' }}>
          <rect x={CX - 88 + 5} y={CY - 46 + 6} width="176" height="92" rx="16" fill="#000" opacity="0.25" />
          <rect x={CX - 88} y={CY - 46} width="176" height="92" rx="16" fill="#fffbeb" stroke="#f59e0b" strokeWidth="5" />
          {marks.map(([x, y], i) => dots ? <circle key={i} cx={CX + x} cy={CY + y} r="19" fill="#1e293b" /> : <g key={i} transform={`translate(${CX + x} ${CY + y})`}>{MA.lump(22, i * 47)}</g>)}
        </g>
        <g id="truck" style={{ cursor: 'pointer' }} onClick={tip}>
          <rect x={TX - 14} y={G - 170} width={W - TX} height="200" fill="transparent" />
          <g transform={`translate(${TX} ${G + 18}) scale(${TS})`}>
            {MA.dumpTruck({ bw: BW, tilt, lip: 10, color: '#2563eb', inside: <g>{Array.from({ length: inBed }, (_, k) => lumpIn(k))}{flying()}</g> })}
          </g>
        </g>
        <g id="digger" style={{ cursor: 'pointer' }} onClick={scoop}>
          <rect x="4" y={G - 200} width="336" height="230" fill="transparent" />
          <g transform={`translate(268 ${G + 14})`}>{MA.pile(160, 78)}{!tapped && <g className="maBeat maLit">{MA.pile(160, 78, 'none')}</g>}</g>
          {Array.from({ length: Math.max(0, n - landed - (act && act.kind === 'scoop' ? 1 : 0)) }, (_, k) => <g key={k} className="maPop"><g transform={`translate(${212 + k * 44} ${G + 54})`}>{MA.lump(20, k * 47)}</g></g>)}
          <g transform={`translate(${DX} ${G + 18}) scale(${S})`} style={{ pointerEvents: 'none' }}>{MA.excavator({ wx: arm[0], wy: arm[1], ba: arm[2], load: loaded, loadR: 21 })}</g>
        </g>
        <Art.Burst x={268} y={G - 6} kind="dust" play={fx.tap || null} />
        <Art.Burst x={TX + 74 * TS} y={G + 18 - 82 * TS} kind="dust" play={fx.drop || null} size={0.8} />
        <Art.Burst x={TX - 10} y={G + 4} kind="dust" play={fx.tip || null} size={1.3} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
