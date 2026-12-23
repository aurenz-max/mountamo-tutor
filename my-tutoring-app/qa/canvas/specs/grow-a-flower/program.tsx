function Display({ params, lumina }) {
  // Grow a Flower (preschool, age 3): a garden with a dark shed on one side and a sunny bed on the other. Hold a watering
  // can to pour (let go to stop) and drag a pot between the shed and the sun. The plant answers what it gets, live: dry
  // soil droops it brown, the dark grows it thin and pale, too much water drowns it yellow in a puddle, and water plus
  // sun grows it tall and green with an open flower. Plants need water and light, and not too much water.
  // params.pots: one entry per pot, left to right: { at: 'sun' | 'shed', water: 0-1.4 (0 dry, 0.6 damp), size: 'big' | 'little',
  //   plant: 'daisy' | 'tulip' | 'sunflower' }.
  // params.canHolds: how much water a can has in it (0.4-1.6, default 1.6). Under 1 the can runs dry before the soil floods,
  // for the first drink: a child who keeps pouring is right, and the flower opens while the can is still tipped.
  // params.say: true asks the child to say what the first pot is missing (water or sun) before helping it.
  const W = 680, H = 460, BASE = 412, DRY = 0.35, WET = 1.0;
  const SIZE = { big: { w: 104, h: 76, rate: 0.00025 }, little: { w: 72, h: 54, rate: 0.0005 } };
  const pots = (Array.isArray(params.pots) && params.pots.length ? params.pots : [{ at: 'sun', water: 0, plant: 'daisy' }]).slice(0, 2)
    .map(p => ({
      at: p.at === 'shed' ? 'shed' : 'garden',
      water: Math.max(0, Math.min(1.4, Number(p.water) || 0)),
      size: SIZE[p.size] ? p.size : 'big',
      plant: ['daisy', 'tulip', 'sunflower'].includes(p.plant) ? p.plant : 'daisy',
    }));
  const ids = pots.map((_, i) => 'pot-' + i);
  const svgRef = useRef(null);
  const ZONES = { shed: { x: 34, y: 180, w: 206, h: 240 }, garden: { x: 290, y: 180, w: 376, h: 240 } };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 40, start: Object.fromEntries(pots.map((p, i) => [ids[i], p.at])) });
  const [water, setWater] = useState(() => pots.map(p => p.water));
  const CAN = Math.max(0.4, Math.min(1.6, Number(params.canHolds) || 1.6)), gentle = CAN < WET;
  const [spills, setSpills] = useState(0);
  const hold = useHold({
    max: 8000,
    onRelease: (id, ms) => {
      const i = Number(String(id).split('-')[1]);
      setWater(w => w.map((x, k) => (k === i ? Math.min(Math.max(x, CAN), x + ms * SIZE[pots[i].size].rate) : x)));
    },
  });
  const heldI = hold.held && String(hold.held).startsWith('can-') ? Number(String(hold.held).split('-')[1]) : null;
  const live = i => Math.min(Math.max(water[i], CAN), water[i] + (heldI === i ? hold.ms * SIZE[pots[i].size].rate : 0));
  const zoneOf = i => dnd.at[ids[i]] || pots[i].at;
  const sunny = i => zoneOf(i) === 'garden';
  const soil = w => (w < DRY ? 'dry' : w > WET ? 'soaked' : 'damp');

  // Where each pot stands: its zone's slots, in pot order.
  const slotX = i => {
    const z = zoneOf(i), here = pots.map((_, k) => k).filter(k => zoneOf(k) === z), k = here.indexOf(i);
    if (z === 'shed') return here.length === 1 ? 140 : [92, 192][k];
    return here.length === 1 ? 478 : [392, 588][k];
  };

  const flooded = pots.map((_, i) => live(i) > WET);
  const spilt = useRef(pots.map(p => p.water > WET));
  useEffect(() => {
    flooded.forEach((f, i) => { if (f && !spilt.current[i]) { spilt.current[i] = true; playSound('splash'); setSpills(n => n + 1); } if (!f) spilt.current[i] = false; });
  }, [flooded.join()]);

  // What the plant looks like, from what it has. The same rules for every pot and every problem.
  const look = i => {
    const s = soil(live(i)), sun = sunny(i);
    if (s === 'damp' && sun) return 'bloom';
    if (s === 'damp') return 'pale';
    if (s === 'soaked') return 'drowned';
    return 'dry';
  };
  const LOOK_WORDS = {
    bloom: 'tall and green with its flower open',
    pale: 'thin and pale, leaning, with its flower shut',
    drowned: 'yellow and drooping',
    dry: 'small and drooping, with brown leaves',
  };

  const key = (() => {
    if (!params.say) return null;
    const p = pots[0], dry = p.water < DRY, dark = p.at === 'shed';
    if (dry === dark) return null;
    return dry ? 'water' : 'sun';
  })();
  useEffect(() => {
    if (key === 'sun') lumina.answer('sun', [{ says: 'water', because: 'thinks a plant only needs water to grow' }], ['water', 'sun']);
    if (key === 'water') lumina.answer('water', [{ says: 'sun', because: 'thinks a drooping plant needs more sun' }], ['water', 'sun']);
  }, []);

  const committed = water.map((w, i) => soil(gentle ? live(i) : w));
  useEffect(() => {
    lumina.goal(pots.every((_, i) => committed[i] === 'damp' && zoneOf(i) === 'garden'));
    lumina.scene({
      pots: pots.map((p, i) => `the ${p.size === 'little' ? 'little ' : ''}${p.plant} pot is in the ${sunny(i) ? 'sunny garden' : 'dark shed'}; its soil is ${committed[i] === 'soaked' ? 'soaking wet, with water spilling out' : committed[i]}; the ${p.plant} is ${LOOK_WORDS[look(i)]}`),
      pouring: heldI === null ? 'no' : 'yes',
      timesWaterSpilledOver: spills,
    });
  }, [committed.join(), pots.map((_, i) => zoneOf(i)).join(), heldI !== null, spills]);

  const T = 'transform 1.1s cubic-bezier(.34,1.3,.64,1)', F = 'fill 1s ease';

  const petals = (kind, open) => {
    const s = open ? 1 : 0.001;
    if (kind === 'tulip') return <g style={{ transform: `scale(${open ? 1 : 0.55})`, transition: T }}>
      <path d="M -22 -6 Q -26 -34 -12 -40 L 0 -26 L 12 -40 Q 26 -34 22 -6 Q 0 8 -22 -6 Z" fill={open ? '#ef4444' : '#65a30d'} style={{ transition: F }} />
      <path d="M -8 -8 Q -4 -30 0 -36 Q 4 -30 8 -8 Z" fill={open ? '#f87171' : '#84cc16'} style={{ transition: F }} />
    </g>;
    const big = kind === 'sunflower', n = big ? 14 : 10, r = big ? 30 : 24, c = big ? '#facc15' : '#f472b6', mid = big ? '#78350f' : '#fde047';
    return <g>
      <g style={{ transform: `scale(${s})`, transition: T }}>
        {Array.from({ length: n }, (_, k) => <ellipse key={k} cx="0" cy={-r * 0.62} rx={big ? 7 : 7} ry={r * 0.52} fill={c} stroke="#0f172a" strokeOpacity="0.15" transform={`rotate(${(360 / n) * k})`} />)}
      </g>
      <circle r={open ? (big ? 15 : 10) : 9} fill={open ? mid : '#65a30d'} style={{ transition: F }} />
      {!open && <path d="M -9 2 Q 0 -16 9 2" fill="#4d7c0f" />}
    </g>;
  };

  const plant = i => {
    const l = look(i), p = pots[i];
    const h = { bloom: p.plant === 'sunflower' ? 150 : 128, pale: 118, drowned: 64, dry: 50 }[l] * (p.size === 'little' ? 0.8 : 1);
    const lean = { bloom: 0, pale: zoneOf(i) === 'shed' ? 16 : -16, drowned: 0, dry: 0 }[l];
    const nod = { bloom: 0, pale: 18, drowned: 70, dry: 95 }[l];
    const leafDown = { bloom: 0, pale: 22, drowned: 58, dry: 72 }[l];
    const green = { bloom: '#22c55e', pale: '#d9f99d', drowned: '#facc15', dry: '#a16207' }[l];
    const stem = { bloom: '#16a34a', pale: '#bef264', drowned: '#ca8a04', dry: '#854d0e' }[l];
    return <g style={{ transform: `rotate(${lean}deg)`, transition: T }}>
      <g style={{ transform: `scaleY(${h / 100})`, transition: T }}>
        <rect x="-4" y="-100" width="8" height="100" rx="4" fill={stem} style={{ transition: F }} />
      </g>
      {[-1, 1].map(side => <g key={side} style={{ transform: `translate(0px, ${-h * 0.42}px) rotate(${side * (40 + leafDown)}deg)`, transition: T }}>
        <path d="M 0 0 Q -18 -32 0 -58 Q 18 -32 0 0 Z" fill={green} stroke="#14532d" strokeOpacity="0.3" strokeWidth="1.5" style={{ transition: F }} />
        <path d="M 0 -4 L 0 -50" stroke="#14532d" strokeOpacity="0.3" strokeWidth="1.5" />
      </g>)}
      <g style={{ transform: `translate(0px, ${-h}px) rotate(${nod}deg)`, transition: T }}>
        <g transform={`translate(0 -12) scale(${p.size === 'little' ? 1 : 1.25})`}>{petals(p.plant, l === 'bloom')}</g>
      </g>
    </g>;
  };

  const pot = i => {
    const p = pots[i], s = SIZE[p.size], at = dnd.pos(ids[i], { x: slotX(i), y: BASE }), held = dnd.held === ids[i];
    const w = live(i), st = soil(w), top = -s.h;
    const soilFill = st === 'dry' ? '#d6a764' : st === 'damp' ? '#6b3a16' : '#3b1d08';
    return <g key={ids[i]} {...dnd.item(ids[i])} transform={`translate(${at.x} ${at.y}) scale(${held ? 1.06 : 1})`} aria-label={p.plant + ' pot'}>
      <rect x="-58" y={-s.h - 190} width="116" height={s.h + 196} fill="transparent" />
      <ellipse cx="0" cy="4" rx={s.w * 0.62} ry="9" fill="#0f172a" opacity="0.28" filter="url(#gfSoft)" />
      {st === 'soaked' && <g style={{ pointerEvents: 'none' }}>
        <ellipse cx={s.w * 0.55} cy="6" rx={s.w * 0.55} ry="9" fill="#38bdf8" opacity="0.85" />
        <path d={`M ${s.w / 2 + 2} ${top + 6} q 8 ${s.h / 2} 2 ${s.h - 4}`} stroke="#38bdf8" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>}
      <g style={{ pointerEvents: 'none' }} transform={`translate(0 ${top - 2})`}>{plant(i)}</g>
      <path d={`M ${-s.w / 2} ${top} L ${-s.w / 2 + 12} 0 H ${s.w / 2 - 12} L ${s.w / 2} ${top} Z`} fill="url(#gfClay)" />
      <path d={`M ${-s.w / 2} ${top} L ${-s.w / 2 + 12} 0 H ${s.w / 2 - 12} L ${s.w / 2} ${top} Z`} fill="url(#gfShade)" />
      <rect x={-s.w / 2 - 6} y={top - 4} width={s.w + 12} height="16" rx="4" fill="#ea8a5a" />
      <rect x={-s.w / 2 - 6} y={top - 4} width={s.w + 12} height="6" rx="3" fill="#fdba74" opacity="0.8" />
      <ellipse cx="0" cy={top - 2} rx={s.w / 2 - 2} ry="6" fill={soilFill} style={{ transition: F }} />
      {st === 'dry' && <path d={`M -16 ${top - 3} l 6 3 l 5 -3 M 6 ${top - 1} l 7 -3 l 4 3`} stroke="#92400e" strokeWidth="1.5" fill="none" />}
      {st === 'soaked' && <ellipse cx="0" cy={top - 3} rx={s.w / 2 - 8} ry="4" fill="#7dd3fc" opacity="0.9" />}
    </g>;
  };

  const can = i => {
    const p = pots[i], s = SIZE[p.size], at = dnd.pos(ids[i], { x: slotX(i), y: BASE }), pouring = heldI === i;
    const side = at.x > 230 ? -1 : 1, cx = at.x + side * 92, cy = at.y - s.h - 150, soilY = at.y - s.h - 4;
    return <g key={'can' + i}>
      {pouring && !(gentle && live(i) >= CAN) && <g style={{ pointerEvents: 'none' }}>
        {Array.from({ length: 9 }, (_, k) => <circle key={k} className="gfDrop" cx={at.x + side * 22 + ((k % 3) - 1) * 7} cy={cy + 26} r="4" fill="#7dd3fc"
          style={{ animationDelay: `${(k * 0.07).toFixed(2)}s`, '--fall': `${soilY - cy - 26}px` }} />)}
      </g>}
      <g {...hold.bind('can-' + i)} aria-label="watering can" transform={`translate(${cx} ${cy}) scale(${-side} 1)`}>
        <rect x="-52" y="-46" width="104" height="92" fill="transparent" />
        <g style={{ pointerEvents: 'none', transform: `rotate(${pouring ? -32 : 0}deg)`, transition: 'transform .25s ease' }}>
          <path d="M 18 6 L 56 -22 L 62 -16 L 26 14 Z" fill="url(#gfMetal)" stroke="#334155" strokeWidth="2" />
          <ellipse cx="60" cy="-20" rx="5" ry="9" transform="rotate(40 60 -20)" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          <path d="M -24 -24 Q -46 -24 -44 0 Q -42 16 -26 18" fill="none" stroke="#0e7490" strokeWidth="7" strokeLinecap="round" />
          <rect x="-28" y="-26" width="52" height="50" rx="9" fill={i % 2 ? '#14b8a6' : '#0ea5e9'} stroke="#0c4a6e" strokeWidth="2.5" />
          <rect x="-28" y="-26" width="52" height="50" rx="9" fill="url(#gfShade)" />
          <ellipse cx="-2" cy="-26" rx="26" ry="6" fill="#7dd3fc" stroke="#0c4a6e" strokeWidth="2" />
          <path d="M -18 -36 Q -2 -52 14 -36" fill="none" stroke="#0e7490" strokeWidth="6" strokeLinecap="round" />
          <rect x="-20" y="-14" width="10" height="28" rx="5" fill="#fff" opacity="0.3" />
        </g>
      </g>
    </g>;
  };

  const order = pots.map((_, i) => i).sort((a, b) => (dnd.held === ids[a]) - (dnd.held === ids[b]));
  return (
    <Panel title="Flower Garden" caption="Hold a watering can to pour. Let go to stop. Drag a pot to move it.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="gfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="0.7" stopColor="#bae6fd" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
          <radialGradient id="gfGlow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde047" stopOpacity="0.45" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <linearGradient id="gfBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef08a" stopOpacity="0.55" /><stop offset="1" stopColor="#fef08a" stopOpacity="0" /></linearGradient>
          <linearGradient id="gfShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="gfClay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c2410c" /><stop offset="0.35" stopColor="#ea7a45" /><stop offset="1" stopColor="#9a3412" /></linearGradient>
          <linearGradient id="gfMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e2e8f0" /><stop offset="1" stopColor="#64748b" /></linearGradient>
          <linearGradient id="gfWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#92400e" /><stop offset="1" stopColor="#78350f" /></linearGradient>
          <filter id="gfSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.gfRays{transform-origin:600px 70px;animation:gfSpin 24s linear infinite}@keyframes gfSpin{to{transform:rotate(360deg)}}
.gfCloud{animation:gfDrift 30s ease-in-out infinite alternate}@keyframes gfDrift{to{transform:translateX(60px)}}
.gfBeamPulse{animation:gfPulse 4s ease-in-out infinite alternate}@keyframes gfPulse{from{opacity:.7}to{opacity:1}}
.gfDrop{animation:gfFall .55s linear infinite}@keyframes gfFall{from{transform:translateY(0);opacity:1}to{transform:translateY(var(--fall));opacity:.6}}
.gfFly{animation:gfFly 9s ease-in-out infinite}@keyframes gfFly{0%{transform:translate(0,0)}25%{transform:translate(-60px,-24px)}50%{transform:translate(-20px,-50px)}75%{transform:translate(40px,-20px)}100%{transform:translate(0,0)}}
.gfWing{transform-box:fill-box;transform-origin:50% 100%;animation:gfFlap .25s ease-in-out infinite alternate}@keyframes gfFlap{to{transform:scaleY(.35)}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#gfSky)" />
        {/* the sun and its light on the garden */}
        <g style={{ pointerEvents: 'none' }}>
          <circle cx="600" cy="70" r="92" fill="url(#gfGlow)" />
          <g className="gfRays">{Array.from({ length: 12 }, (_, k) => <path key={k} d="M 600 22 L 594 6 L 606 6 Z" fill="#facc15" transform={`rotate(${k * 30} 600 70)`} />)}</g>
          <circle cx="600" cy="70" r="34" fill="#fde047" stroke="#f59e0b" strokeWidth="3" />
          <circle cx="590" cy="60" r="10" fill="#fff" opacity="0.45" />
          <g className="gfCloud" fill="#fff" opacity="0.95"><circle cx="300" cy="64" r="20" /><circle cx="326" cy="54" r="26" /><circle cx="354" cy="66" r="18" /><rect x="296" y="64" width="62" height="20" rx="10" /></g>
          <g className="gfCloud" fill="#fff" opacity="0.8" style={{ animationDuration: '40s' }}><circle cx="440" cy="34" r="13" /><circle cx="458" cy="28" r="17" /><circle cx="476" cy="36" r="12" /></g>
          {/* far hills in haze, then the fence and the grass */}
          <path d="M 0 300 Q 140 230 300 280 T 680 250 V 340 H 0 Z" fill="#86efac" opacity="0.55" />
          <path d="M 0 320 Q 200 270 420 310 T 680 300 V 360 H 0 Z" fill="#4ade80" opacity="0.6" />
          {Array.from({ length: 12 }, (_, k) => <g key={k}><rect x={262 + k * 34} y="282" width="18" height="70" rx="3" fill="#f8fafc" /><path d={`M ${262 + k * 34} 284 l 9 -10 l 9 10`} fill="#f8fafc" /></g>)}
          <rect x="256" y="300" width="420" height="9" fill="#e2e8f0" /><rect x="256" y="330" width="420" height="9" fill="#e2e8f0" />
          <path d={`M 0 352 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#22c55e" />
          <path d={`M 0 352 H ${W} V 366 H 0 Z`} fill="#4ade80" />
          {Array.from({ length: 34 }, (_, k) => <path key={k} d={`M ${8 + k * 20} ${448 - (k % 3) * 4} l 4 -12 l 3 12 l 4 -9 l 2 9`} fill="#15803d" />)}
          <path className="gfBeamPulse" d="M 572 96 L 300 412 L 670 412 L 628 96 Z" fill="url(#gfBeam)" />
        </g>
        {/* the shed: a dark room with an open door */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx="138" cy="428" rx="130" ry="10" fill="#0f172a" opacity="0.25" filter="url(#gfSoft)" />
          <rect x="24" y="150" width="228" height="276" fill="url(#gfWood)" />
          {Array.from({ length: 9 }, (_, k) => <path key={k} d={`M ${24 + k * 25.5} 150 V 426`} stroke="#451a03" strokeOpacity="0.45" strokeWidth="2" />)}
          <path d="M 8 156 L 138 72 L 268 156 Z" fill="#b91c1c" />
          <path d="M 8 156 L 138 72 L 268 156 L 256 164 L 138 88 L 20 164 Z" fill="#7f1d1d" />
          <rect x="40" y="172" width="196" height="254" rx="4" fill="#1c1917" />
          <path d="M 40 172 H 236 V 196 H 40 Z" fill="#000" opacity="0.4" />
          <rect x="52" y="238" width="172" height="8" rx="2" fill="#44403c" />
          <path d="M 70 238 l 6 -22 h 20 l 6 22 Z M 180 238 v -40 M 172 198 h 16 M 188 238 l 10 -30" fill="#57534e" stroke="#57534e" strokeWidth="4" />
        </g>
        <rect {...dnd.zone('shed')} x={ZONES.shed.x + 6} y={ZONES.shed.y} width={ZONES.shed.w - 12} height={ZONES.shed.h - 2} fill="transparent" />
        <rect {...dnd.zone('garden')} x={ZONES.garden.x} y={ZONES.garden.y} width={ZONES.garden.w - 6} height={ZONES.garden.h - 2} fill="transparent" />
        {order.map(i => pot(i))}
        {/* the shed's own darkness lies over whatever is inside it */}
        <rect x="40" y="172" width="196" height="254" fill="#0c0a09" opacity="0.5" style={{ pointerEvents: 'none' }} />
        <g style={{ pointerEvents: 'none' }}>
          <rect x="14" y="166" width="26" height="262" fill="#a16207" /><rect x="236" y="166" width="26" height="262" fill="#a16207" />
          <rect x="14" y="166" width="248" height="16" fill="#ca8a04" />
        </g>
        {pots.map((_, i) => can(i))}
        <g className="gfFly" style={{ pointerEvents: 'none' }}>
          <g transform="translate(560 220)">
            <ellipse className="gfWing" cx="-7" cy="-4" rx="8" ry="10" fill="#c084fc" />
            <ellipse className="gfWing" cx="7" cy="-4" rx="8" ry="10" fill="#e879f9" />
            <rect x="-1.5" y="-10" width="3" height="14" rx="1.5" fill="#3b0764" />
          </g>
        </g>
      </svg>
    </Panel>
  );
}
