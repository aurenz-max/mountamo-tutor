function Display({ params, lumina }) {
  // Preschool. A small job on the work site and three machines parked below. A tapped machine drives in. The one built
  // for the job does it; another one tries its own move, changes nothing and drives home to be parked again.
  // params.job: 'dig' (a spot for a tree), 'carry' (a bin of dirt to take away), 'lift' (a beam for the top of a tower),
  // 'flatten' (a bumpy road). params.machines: three of 'excavator', 'truck', 'crane', 'roller', in parking order.
  // It stands in the kit's Art.Scene (a meadow by day, the site dug to dirt, a paved lot for the parked machines); a tap
  // on a parking place puffs dust.
//ART
  const JOBS = {
    dig: { who: 'excavator', says: 'a flag on the ground and a little tree waiting beside it' },
    carry: { who: 'truck', says: 'a high bin full of dirt over the road' },
    lift: { who: 'crane', says: 'a steel beam on the ground beside a tall tower' },
    flatten: { who: 'roller', says: 'a bumpy road' },
  };
  const NAMES = { excavator: 'excavator', truck: 'dump truck', crane: 'crane', roller: 'road roller' };
  const WIDTH = { excavator: 286, truck: 250, crane: 190, roller: 174 };
  const job = JOBS[params.job] ? params.job : 'dig', who = JOBS[job].who;
  const park = (Array.isArray(params.machines) ? params.machines : ['truck', 'excavator', 'crane']).filter((m, i, a) => NAMES[m] && a.indexOf(m) === i).slice(0, 3);

  const [run, setRun] = useState(null); // { m, t0 }: the machine on the site
  const [now, setNow] = useState(0);
  const [tried, setTried] = useState([]);
  const [tapN, setTapN] = useState({ n: 0, m: null }); // juice: any tap on a parking place, the same for any machine
  const first = useRef(null); // the first machine tapped on this problem
  const IN = 900, TRY = 1300, OUT = 800, WORK = { dig: 2900, carry: 2600, lift: 3200, flatten: 2600 }[job];

  useEffect(() => {
    lumina.goal(!!run && run.m === who);
    lumina.scene({ firstMachineTapped: first.current ? NAMES[first.current] : 'none yet', onTheSite: JOBS[job].says, parked: park.filter(m => !run || run.m !== m).map(m => NAMES[m]), machineOnTheSite: run ? NAMES[run.m] : 'none', machinesThatDroveInAndWentHome: tried.length ? tried.map(m => NAMES[m]) : 'none' });
  }, [run, tried]);

  useEffect(() => {
    if (!run) return;
    const end = run.m === who ? IN + WORK : IN + TRY + OUT;
    let id;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (t - run.t0 < end) id = requestAnimationFrame(tick);
      else if (run.m !== who) { setTried(a => (a.includes(run.m) ? a : [...a, run.m])); setRun(null); }
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);

  const tap = m => {
    setTapN(q => ({ n: q.n + 1, m }));
    if (run && (run.m === m || (run.m === who && performance.now() - run.t0 > IN))) return; // already on the site, or the job is under way and stays done
    if (run && run.m !== who) setTried(a => (a.includes(run.m) ? a : [...a, run.m]));
    if (!first.current) {
      first.current = m;
      // The site shows a wrong machine failing, so the first tap is the first try: the host records it.
      if (m !== who) lumina.event('wrong-try', NAMES[m]);
    }
    const t = performance.now();
    setNow(t); setRun({ m, t0: t });
  };

  // ---------- the site ----------
  const W = 680, H = 452, G = 246, S = 0.98;
  const t = run ? now - run.t0 : 0, right = run && run.m === who;
  const w = right ? t - IN : -1; // how far into the work, in ms (under 0: not started)
  const ramp = MA.ramp, keys = MA.keys;

  // Where the machine is and what it is doing.
  const home = -320;
  const STOP = { excavator: { dig: 160, carry: 0, lift: 118, flatten: 60 }[job], truck: job === 'dig' ? 130 : 70, crane: 96, roller: job === 'carry' ? 190 : 96 };
  let x = run ? STOP[run.m] : home, pose = {};
  const into = run ? ramp(t, 0, IN) : 0, easeIn = into * into * (3 - 2 * into);
  if (run) x = home + (STOP[run.m] - home) * easeIn;
  if (run && !right) {
    const b = t - IN, out = ramp(t, IN + TRY, IN + TRY + OUT);
    x += (home - STOP[run.m]) * out * out;
    if (run.m === 'truck') pose = { tilt: keys([[0, 0], [450, -34], [800, -34], [1250, 0]], b)[0] };
    if (run.m === 'excavator') { const [wx, wy, ba] = keys([[0, 226, -100, 40], [350, 250, -150, 10], [700, 236, -62, 20], [1200, 226, -100, 40]], b); pose = { wx, wy, ba }; }
    if (run.m === 'crane') { const [tx, ty, rope] = keys([[0, 178, -150, 40], [500, 214, -150, 110], [800, 214, -150, 110], [1250, 178, -150, 40]], b); pose = { tx, ty, rope }; }
    if (run.m === 'roller') x += keys([[0, 0], [400, 26], [800, -18], [1250, 0]], b)[0];
  }

  // The job drawn, from how much of it is done.
  let behind = null, front = null;
  const HX = 448; // where the hole goes
  if (job === 'dig') {
    const depth = w < 0 ? 0 : 0.5 * ramp(w, 250, 520) + 0.5 * ramp(w, 1350, 1620), plant = w < 0 ? 0 : ramp(w, 2250, 2800);
    if (right && w >= 0) { const c = w % 1100, on = w < 2200; const [wx, wy, ba] = on ? keys([[0, 226, -100, 40], [330, 296, -60, -14], [560, 280, -66, 66], [800, 236, -150, 78], [1100, 226, -100, 40]], c) : [226, -100, 40]; pose = { wx, wy, ba, load: on && c > 380 && c < 900, loadR: 20 }; x = STOP.excavator; }
    else if (right) pose = {};
    const dug = w < 0 ? 0 : (w > 900 ? 0.6 : 0) + (w > 2000 ? 0.4 : 0);
    const tx = 598 + (HX - 598) * plant, ty = G + 6 - Math.sin(plant * Math.PI) * 70 + plant * 18;
    const tree = <g transform={`translate(${tx} ${ty})`}><path d="M -20 -34 Q -26 2 0 4 Q 26 2 20 -34 Z" fill="#8a5a30" stroke="#3f2611" strokeWidth="2" /><rect x="-5" y="-66" width="10" height="34" fill="#78350f" /><circle cy="-92" r="34" fill="#3f8f4a" /><circle cx="-22" cy="-76" r="21" fill="#357d40" /><circle cx="23" cy="-78" r="20" fill="#357d40" /><circle cx="-10" cy="-104" r="15" fill="#62ad63" /></g>;
    behind = <g>
      {depth === 0 && <g><ellipse cx={HX} cy={G + 8} rx="46" ry="10" fill="none" stroke="#fffbeb" strokeWidth="5" strokeDasharray="13 9" /><path d={`M ${HX + 52} ${G + 10} v -66`} stroke="#e5e7eb" strokeWidth="5" strokeLinecap="round" /><path d={`M ${HX + 52} ${G - 56} l 38 14 l -38 14 Z`} fill="#ec4899" /></g>}
      {depth > 0 && <g><path d={`M ${HX - 48} ${G + 4} Q ${HX - 38} ${G + 4 + 44 * depth} ${HX} ${G + 4 + 48 * depth} Q ${HX + 38} ${G + 4 + 44 * depth} ${HX + 48} ${G + 4} Q ${HX} ${G - 4} ${HX - 48} ${G + 4} Z`} fill="#2b190c" /><path d={`M ${HX - 48} ${G + 4} Q ${HX} ${G - 6} ${HX + 48} ${G + 4}`} fill="none" stroke="#55341a" strokeWidth="4" /></g>}
      {dug > 0 && <g transform={`translate(352 ${G + 24})`}>{MA.pile(90 * dug + 20, 38 * dug + 8)}</g>}
      {tree}
      {plant >= 1 && <path d={`M ${HX - 48} ${G + 6} Q ${HX - 38} ${G + 48} ${HX} ${G + 50} Q ${HX + 38} ${G + 48} ${HX + 48} ${G + 6} Q ${HX} ${G - 6} ${HX - 48} ${G + 6} Z`} fill="#8f5e34" />}
    </g>;
  }
  if (job === 'carry') {
    const out = w < 0 ? 0 : ramp(w, 500, 1400), gone = w < 0 ? 0 : ramp(w, 1600, 2600), bx = 360;
    if (right) { const stop = bx - 78; x = home + (stop - home) * easeIn + gone * gone * 152; pose = { heap: out }; }
    const posts = <g>{[bx - 108, bx + 108].map(px => <g key={px}>{MA.slab(px - 8, G - 206, 16, 212, '#64748b', 2)}</g>)}</g>;
    behind = posts;
    front = <g style={{ pointerEvents: 'none' }}>
      {out < 1 && <g><g transform={`translate(${bx} ${G - 176 + out * 40}) scale(${1 - out * 0.6} ${1 - out * 0.9})`}>{MA.pile(190, 56)}</g></g>}
      <path d={`M ${bx - 116} ${G - 184} H ${bx + 116} L ${bx + 42} ${G - 130} H ${bx - 42} Z`} fill="#94a3b8" stroke="#1c1917" strokeOpacity="0.6" strokeWidth="2" /><path d={`M ${bx - 116} ${G - 184} H ${bx + 116} L ${bx + 42} ${G - 130} H ${bx - 42} Z`} fill="url(#maShade)" />
      {[-70, -35, 0, 35, 70].map(k => <circle key={k} cx={bx + k} cy={G - 174} r="3" fill="#475569" />)}
      {out > 0 && out < 1 && [0, 1, 2, 3].map(k => <g key={k} transform={`translate(${bx + (k % 2 ? 12 : -12)} ${G - 128 + ((out * 220 + k * 13) % 48)})`}>{MA.lump(9, k * 60)}</g>)}
    </g>;
  }
  if (job === 'lift') {
    const TX = 560, top = G - 178;
    const base = { x: STOP.crane, y: G + 14 };
    const pick = { x: 420, y: G - 6 }, put = { x: TX, y: top - 8 };
    // The hook's tip in page units, then its rope.
    const [hx, hy, rope] = w < 0 ? [base.x + 178 * S, base.y - 150 * S, 40] : keys([[0, base.x + 178 * S, base.y - 150 * S, 40], [600, pick.x, 60, 40], [950, pick.x, 60, pick.y - 60 - 52], [1150, pick.x, 60, pick.y - 60 - 52], [1900, pick.x, 24, 10], [2600, put.x, 14, 14], [2800, put.x, 14, put.y - 14 - 38], [2900, put.x, 14, put.y - 14 - 38], [3200, put.x - 70, 22, 20]], w);
    if (right) { x = home + (STOP.crane - home) * easeIn; pose = w < 0 ? {} : { tx: (hx - x) / S, ty: (hy - base.y) / S, rope: rope / S }; }
    const held = w >= 1000 && w < 2850, done = w >= 2850;
    const beam = held ? { x: hx, y: hy + rope + 46 } : done ? put : pick;
    behind = <g>
      {[TX - 62, TX + 62].map(px => <g key={px}>{MA.slab(px - 8, top, 16, G - top + 6, '#be123c', 2)}</g>)}
      {[0, 1].map(k => <g key={k}>{MA.slab(TX - 62, top + 52 + k * 62, 124, 10, '#9f1239', 2)}<path d={`M ${TX - 54} ${top + 58 + k * 62} L ${TX + 54} ${Math.min(G, top + 116 + k * 62)}`} stroke="#9f1239" strokeWidth="5" /></g>)}
      <text x={TX} y={top + 34} fontSize="40" textAnchor="middle" dominantBaseline="middle">👷</text>
    </g>;
    front = <g style={{ pointerEvents: 'none' }} transform={`translate(${beam.x} ${beam.y})`}>
      {held && <path d="M -44 0 L 0 -26 L 44 0" fill="none" stroke="#1f2937" strokeWidth="3" />}
      {MA.slab(-76, -4, 152, 9, '#f59e0b', 1)}<rect x="-76" y="5" width="152" height="8" fill="#b45309" />{MA.slab(-76, 13, 152, 7, '#f59e0b', 1, 0)}
    </g>;
  }
  if (job === 'flatten') {
    const X0 = 318, X1 = 660, go = w < 0 ? 0 : ramp(w, 0, 2500);
    if (right) x = home + (STOP.roller - home) * easeIn + go * (X1 - 190 - STOP.roller + 30);
    const nose = right && w >= 0 ? x + 134 * S : 0;
    const pts = [];
    for (let px = X0; px <= W + 4; px += 6) { const flat = w >= 2500 ? 1 : ramp(nose, px - 14, px + 14), b = Math.sin((px - X0) / 62 * Math.PI) ** 2; pts.push(`${px} ${G + 12 - (px === X0 ? 0 : 34 * b * (1 - flat))}`); }
    const road = `M ${X0} ${G + 34} L ${pts.join(' L ')} V ${G + 34} Z`;
    behind = <g>
      <path d={road} fill="#57606f" /><path d={road} fill="url(#maShade)" />
      <path d={`M ${pts.join(' L ')}`} fill="none" stroke="#9aa4b2" strokeWidth="5" strokeLinejoin="round" />
      {Array.from({ length: 8 }, (_, k) => <rect key={k} x={X0 + 16 + k * 46} y={G + 21} width="24" height="5" rx="2" fill="#fde68a" />)}
    </g>;
  }

  const heap = u => <g transform="translate(65 -8)">{u > 0.05 && MA.pile(118, 62 * u)}</g>;
  const draw = (m, p) => (m === 'excavator' ? MA.excavator(p) : m === 'truck' ? MA.dumpTruck({ bw: 130, color: '#2563eb', tilt: p.tilt, rot: p.rot, inside: heap(p.heap || 0) }) : m === 'crane' ? MA.crane(p) : MA.roller(p));

  // ---------- the parking places ----------
  const CW = 212, CH = 148, CY = 298, cx = i => W / 2 + (i - (park.length - 1) / 2) * (CW + 8) - CW / 2;
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        {MA.defs()}
        <defs><clipPath id="siteClip"><rect width={W} height="290" /></clipPath></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={G} decor={false} sun={{ x: 92, y: 66 }} clouds={2}>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 ${G - 2} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G - 2} T ${W} ${G - 2} V 290 H 0 Z`} fill="url(#maDirt)" />
          <path d={`M 0 ${G - 2} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G - 2} T ${W} ${G - 2}`} fill="none" stroke="#c08a52" strokeWidth="6" />
          {Array.from({ length: 14 }, (_, i) => <ellipse key={i} cx={(i * 137) % W} cy={G + 14 + ((i * 53) % 26)} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />)}
          <rect y="290" width={W} height={H - 290} fill="#64748b" /><rect y="290" width={W} height={H - 290} fill={Art.fill.shade} opacity="0.7" />
          <rect y="286" width={W} height="8" fill="#cbd5e1" /><rect y="294" width={W} height="3" fill="#0f172a" opacity="0.25" />
        </g>
        <g clipPath="url(#siteClip)" style={{ pointerEvents: 'none' }}>
          {behind}
          {run && x < W && <g><Art.Shadow x={x + WIDTH[run.m] * S / 2} y={G + 16} w={WIDTH[run.m] * S * 0.9} h={8} /><g transform={`translate(${x} ${G + 14}) scale(${S})`}>{draw(run.m, { ...pose, rot: x * 2.2 })}</g></g>}
          {front}
        </g>
        {park.map((m, i) => {
          const s = { excavator: 0.56, truck: 0.76, crane: 0.8, roller: 0.82 }[m], away = run && run.m === m;
          return <g key={m} id={'park-' + m} style={{ cursor: 'pointer' }} onClick={() => tap(m)}>
            <rect x={cx(i)} y={CY} width={CW} height={CH} rx="16" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" />
            <rect x={cx(i)} y={CY} width={CW} height={CH} rx="16" fill={Art.fill.shade} opacity="0.6" />
            <path d={`M ${cx(i) + 14} ${CY + CH - 20} H ${cx(i) + CW - 14}`} stroke="#475569" strokeWidth="10" strokeLinecap="round" />
            {!away && <Art.Shadow x={cx(i) + CW / 2} y={CY + CH - 18} w={WIDTH[m] * s * 0.9} h={6} />}
            {!away && <g transform={`translate(${cx(i) + (CW - WIDTH[m] * s) / 2} ${CY + CH - 20}) scale(${s})`} style={{ pointerEvents: 'none' }}>{draw(m, m === 'excavator' ? { wx: 232, wy: -96, ba: 36 } : m === 'crane' ? { tx: 196, ty: -140, rope: 30 } : {})}</g>}
          </g>;
        })}
        {park.map((m, i) => <Art.Burst key={'d' + m} x={cx(i) + CW / 2} y={CY + CH - 22} kind="dust" play={tapN.m === m ? tapN.n : 0} />)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
