function Display({ params, lumina }) {
  // Ice Pops (preschool, age 4): a kitchen freezer on one side and a sunny picnic table on the other. Drag a thing
  // between them and watch it change, live: in the freezer juice turns into a hard ice pop and water into ice; on the
  // sunny table ice melts into water and a snowman slumps into a puddle. Cold makes water hard, warm makes it runny,
  // and it takes a little time. A snowman that melted all the way freezes back as a flat icy puddle, not a snowman.
  // params.things: one entry per thing, left to right: { kind: 'pop' | 'bowl' | 'snowman', at: 'cold' | 'sun',
  //   frozen: true | false }. 'pop' is juice in a cup with a stick, 'bowl' is Puppy's water bowl.
  // params.want: one entry per thing, what the child is asked to make it: 'frozen' | 'runny' | 'snowman'
  //   ('snowman': still a snowman, kept cold in the freezer).
  // params.say: true asks the child to say where the first thing must go (freezer or sun) before moving it.
  const W = 680, H = 460;
  const things = (Array.isArray(params.things) && params.things.length ? params.things : [{ kind: 'pop', at: 'sun', frozen: false }]).slice(0, 2)
    .map(t => ({
      kind: ['pop', 'bowl', 'snowman'].includes(t.kind) ? t.kind : 'pop',
      at: t.at === 'cold' ? 'cold' : 'sun',
      frozen: t.kind === 'snowman' ? true : !!t.frozen,
    }));
  const want = (Array.isArray(params.want) ? params.want : ['frozen']).slice(0, things.length);
  const ids = things.map((_, i) => 'thing-' + i);
  const svgRef = useRef(null);
  const ZONES = { 'place-cold': { x: 40, y: 96, w: 196, h: 330 }, 'place-sun': { x: 290, y: 190, w: 370, h: 240 } };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 44, start: Object.fromEntries(things.map((t, i) => [ids[i], 'place-' + t.at])) });
  const zoneOf = i => (dnd.at[ids[i]] || 'place-' + things[i].at) === 'place-cold' ? 'cold' : 'sun';

  // How solid each thing is, 0 (runny) to 1 (hard), and whether a snowman has lost its shape.
  const RATE = { pop: { freeze: 1 / 2600, melt: 1 / 2600 }, bowl: { freeze: 1 / 2600, melt: 1 / 2600 }, snowman: { freeze: 1 / 2600, melt: 1 / 6000 } };
  const [solid, setSolid] = useState(() => things.map(t => (t.frozen ? 1 : 0)));
  const [lost, setLost] = useState(() => things.map(() => false));
  const zonesKey = things.map((_, i) => zoneOf(i)).join();
  const dragging = dnd.dragging ? dnd.held : null;
  useEffect(() => {
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), dt = now - last;
      last = now;
      setSolid(s => s.map((v, i) => {
        if (ids[i] === dragging) return v;
        const r = RATE[things[i].kind];
        return zoneOf(i) === 'cold' ? Math.min(1, v + dt * r.freeze) : Math.max(0, v - dt * r.melt);
      }));
    }, 80);
    return () => clearInterval(t);
  }, [zonesKey, dragging]);
  useEffect(() => {
    setLost(l => l.map((x, i) => x || (things[i].kind === 'snowman' && solid[i] < 0.35)));
  }, [solid.map(v => (v < 0.35 ? 1 : 0)).join()]);

  const stateOf = i => (solid[i] >= 0.85 ? 'hard' : solid[i] <= 0.15 ? 'runny' : 'between');
  const states = things.map((_, i) => stateOf(i));

  const key = (() => {
    if (!params.say) return null;
    return want[0] === 'frozen' || want[0] === 'snowman' ? 'freezer' : 'sun';
  })();
  useEffect(() => {
    if (key === 'freezer') lumina.answer('freezer', [{ says: 'sun', because: 'thinks the hot sun makes things hard' }], ['freezer', 'sun']);
    if (key === 'sun') lumina.answer('sun', [{ says: 'freezer', because: 'thinks the cold freezer melts ice' }], ['freezer', 'sun']);
  }, []);

  const NAME = { pop: 'juice cup with a stick', bowl: "Puppy's water bowl", snowman: 'little snowman' };
  const looks = i => {
    const k = things[i].kind, s = states[i];
    if (k === 'snowman') {
      if (!lost[i]) return s === 'hard' ? 'a snowman, cold and hard' : 'a snowman that is melting and dripping';
      return s === 'hard' ? 'a flat frozen puddle with a carrot and a hat on it' : s === 'runny' ? 'a puddle of water with a carrot and a hat in it' : 'a slushy puddle';
    }
    const liquid = k === 'pop' ? 'runny orange juice' : 'runny water';
    const ice = k === 'pop' ? 'a hard frozen ice pop' : 'hard ice';
    return s === 'hard' ? ice : s === 'runny' ? liquid : (solid[i] > 0.5 ? 'ice that is starting to melt' : 'juice that is starting to freeze').replace('juice', k === 'pop' ? 'juice' : 'water');
  };
  const met = things.every((t, i) => {
    const w = want[i];
    if (w === 'snowman') return zoneOf(i) === 'cold' && !lost[i];
    if (w === 'frozen') return states[i] === 'hard';
    if (w === 'runny') return states[i] === 'runny';
    return false;
  });
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      things: things.map((t, i) => `the ${NAME[t.kind]} is ${zoneOf(i) === 'cold' ? 'in the cold freezer' : 'on the sunny table'}; it is ${looks(i)}`),
      moving: dragging ? 'yes' : 'no',
    });
  }, [met, states.join(), lost.join(), zonesKey, !!dragging]);

  // Where each thing stands: the freezer has two shelves, the table two places.
  const slot = i => {
    const z = zoneOf(i), here = things.map((_, k) => k).filter(k => zoneOf(k) === z), k = here.indexOf(i);
    if (z === 'cold') return { x: 138, y: here.length === 1 ? 386 : [236, 386][k] };
    return { x: here.length === 1 ? 470 : [400, 560][k], y: 338 };
  };

  const T = 'all .35s ease';
  const frost = (w, h, o) => <g opacity={o} style={{ transition: 'opacity .3s' }}>
    <path d={`M ${-w / 2 + 6} ${-h + 10} l 6 6 m -6 0 l 6 -6 M ${w / 2 - 14} ${-h / 2} l 6 6 m -6 0 l 6 -6`} stroke="#fff" strokeWidth="2" />
    <circle cx={-w / 4} cy={-h / 3} r="2.5" fill="#fff" /><circle cx={w / 5} cy={-h * 0.7} r="2" fill="#fff" />
  </g>;

  const drips = (n, y0, warm) => warm ? <g style={{ pointerEvents: 'none' }}>
    {Array.from({ length: n }, (_, k) => <circle key={k} className="ipDrip" cx={-14 + k * 14} cy={y0} r="3.5" fill="#7dd3fc" style={{ animationDelay: (k * 0.3).toFixed(1) + 's' }} />)}
  </g> : null;

  const pop = (i, v) => {
    const lean = (1 - v) * 24, melting = zoneOf(i) === 'sun' && v > 0.05 && v < 0.98;
    return <g>
      <ellipse cx="0" cy="2" rx="40" ry="8" fill="#0f172a" opacity="0.25" filter="url(#ipSoft)" />
      {v < 0.6 && zoneOf(i) === 'sun' && <ellipse cx="22" cy="2" rx={26 * (1 - v)} ry="6" fill="#fb923c" opacity="0.5" />}
      {/* the stick: upright in a hard pop, tipped over in runny juice */}
      <g style={{ transform: `rotate(${lean}deg)`, transformOrigin: '0px -30px', transition: T }}>
        <rect x="-6" y="-112" width="12" height="62" rx="5" fill="#fde68a" stroke="#b45309" strokeWidth="2" />
      </g>
      <path d="M -34 -78 L -26 0 H 26 L 34 -78 Z" fill="#e0f2fe" opacity="0.35" stroke="#bae6fd" strokeWidth="3" />
      <path d={`M ${-32 + 2} -64 L -26 -2 H 26 L ${32 - 2} -64 Z`} fill={v > 0.5 ? '#fdba74' : '#f97316'} style={{ transition: 'fill .6s' }} />
      <path d="M -30 -64 Q 0 -56 30 -64" fill="none" stroke="#ffedd5" strokeWidth="3" opacity={1 - v} />
      <path d="M -30 -64 L -26 -2 H 26 L 30 -64 Z" fill="url(#ipIce)" opacity={v} style={{ transition: 'opacity .3s' }} />
      {frost(52, 60, v)}
      <rect x="-24" y="-76" width="8" height="66" rx="4" fill="#fff" opacity="0.35" />
      {drips(3, 4, melting)}
    </g>;
  };

  const bowl = (i, v) => {
    const melting = zoneOf(i) === 'sun' && v > 0.05 && v < 0.98;
    return <g>
      <ellipse cx="0" cy="2" rx="62" ry="9" fill="#0f172a" opacity="0.25" filter="url(#ipSoft)" />
      <path d="M -58 -40 Q -52 0 -36 0 H 36 Q 52 0 58 -40 Z" fill="#dc2626" />
      <path d="M -58 -40 Q -52 0 -36 0 H 36 Q 52 0 58 -40 Z" fill="url(#ipShade)" />
      <ellipse cx="0" cy="-40" rx="58" ry="12" fill="#991b1b" />
      <ellipse cx="0" cy="-40" rx="50" ry="9" fill={v > 0.5 ? '#e0f2fe' : '#38bdf8'} style={{ transition: 'fill .6s' }} />
      <path d="M -30 -41 q 10 -4 20 0 t 20 0" fill="none" stroke="#e0f2fe" strokeWidth="2.5" opacity={1 - v} />
      {/* ice cubes rise out of the water as it freezes */}
      <g opacity={v} style={{ transition: 'opacity .3s' }}>
        {[[-26, -46], [0, -52], [24, -45]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y + (1 - v) * 10}) rotate(${k * 12 - 10})`}>
          <rect x="-13" y="-13" width="26" height="24" rx="5" fill="#f0f9ff" stroke="#7dd3fc" strokeWidth="2" />
          <path d="M -8 -8 l 7 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>)}
      </g>
      <path d="M -14 -14 a 5 5 0 1 0 0.1 0 M 14 -14 a 5 5 0 1 0 0.1 0" fill="#fecaca" opacity="0.8" />
      {drips(2, 6, melting)}
    </g>;
  };

  const snowman = (i, v) => {
    if (lost[i]) {
      const icy = v;
      return <g>
        <ellipse cx="0" cy="-4" rx="66" ry="14" fill={icy > 0.5 ? '#e0f2fe' : '#7dd3fc'} stroke={icy > 0.5 ? '#fff' : '#38bdf8'} strokeWidth="2" style={{ transition: 'fill .6s' }} />
        {frost(90, 20, icy)}
        <path d="M -8 -10 l 26 -6 l -24 12 Z" fill="#f97316" />
        <g transform="translate(-30 -12) rotate(-20)"><rect x="-16" y="-6" width="32" height="6" rx="2" fill="#1e293b" /><rect x="-10" y="-24" width="20" height="20" rx="3" fill="#1e293b" /></g>
      </g>;
    }
    const s = 0.35 + 0.65 * Math.min(1, v / 0.85 + 0.0001), squash = 0.75 + 0.25 * s, melting = zoneOf(i) === 'sun' && v < 0.999;
    return <g>
      <ellipse cx="0" cy="-2" rx={34 + (1 - s) * 50} ry={6 + (1 - s) * 6} fill="#7dd3fc" opacity={melting ? 0.8 : 0.25} style={{ transition: T }} />
      <g style={{ transform: `scale(${1 + (1 - s) * 0.25}, ${s})`, transition: 'transform .3s linear' }}>
        <circle cx="0" cy="-34" r="34" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="0" cy="-90" r="26" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="0" cy="-134" r="20" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="-7" cy="-139" r="3" fill="#1e293b" /><circle cx="7" cy="-139" r="3" fill="#1e293b" />
        <path d="M 0 -134 l 20 4 l -20 4 Z" fill="#f97316" />
        <circle cx="0" cy="-96" r="3" fill="#1e293b" /><circle cx="0" cy="-82" r="3" fill="#1e293b" />
        <path d="M -22 -108 Q 0 -98 22 -108 L 22 -100 Q 0 -90 -22 -100 Z" fill="#ef4444" />
        <rect x="-20" y="-158" width="40" height="7" rx="2" fill="#1e293b" /><rect x="-13" y="-180" width="26" height="24" rx="3" fill="#1e293b" />
      </g>
      {drips(3, 2, melting)}
    </g>;
  };

  const thing = i => {
    const home = slot(i), at = dnd.pos(ids[i], home), held = dnd.held === ids[i], v = solid[i], k = things[i].kind;
    return <g key={ids[i]} {...dnd.item(ids[i])} transform={`translate(${at.x} ${at.y}) scale(${held ? 1.08 : 1})`} aria-label={NAME[k]}>
      <rect x="-70" y={k === 'snowman' ? -190 : -124} width="140" height={k === 'snowman' ? 200 : 134} fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>{k === 'pop' ? pop(i, v) : k === 'bowl' ? bowl(i, v) : snowman(i, v)}</g>
    </g>;
  };

  const friends = Array.from(new Set(things.map(t => (t.kind === 'pop' ? 'bear' : t.kind === 'bowl' ? 'dog' : null)).filter(Boolean)));
  const order = things.map((_, i) => i).sort((a, b) => (dnd.held === ids[a]) - (dnd.held === ids[b]));
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="ipSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="0.7" stopColor="#bae6fd" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
          <radialGradient id="ipGlow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde047" stopOpacity="0.45" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <linearGradient id="ipBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef08a" stopOpacity="0.5" /><stop offset="1" stopColor="#fef08a" stopOpacity="0" /></linearGradient>
          <linearGradient id="ipShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="ipIce" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.75" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.15" /><stop offset="1" stopColor="#fff" stopOpacity="0.5" /></linearGradient>
          <linearGradient id="ipFridge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f1f5f9" /><stop offset="0.6" stopColor="#e2e8f0" /><stop offset="1" stopColor="#94a3b8" /></linearGradient>
          <linearGradient id="ipCold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e0f2fe" /><stop offset="1" stopColor="#7dd3fc" /></linearGradient>
          <filter id="ipSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.ipRays{transform-origin:600px 66px;animation:ipSpin 24s linear infinite}@keyframes ipSpin{to{transform:rotate(360deg)}}
.ipCloud{animation:ipDrift 30s ease-in-out infinite alternate}@keyframes ipDrift{to{transform:translateX(50px)}}
.ipMist{animation:ipMist 3.2s ease-in-out infinite}@keyframes ipMist{0%{transform:translate(0,0);opacity:0}30%{opacity:.7}100%{transform:translate(28px,26px);opacity:0}}
.ipFlake{animation:ipFlake 4s linear infinite}@keyframes ipFlake{from{transform:translateY(-10px);opacity:0}20%{opacity:.9}to{transform:translateY(60px);opacity:0}}
.ipDrip{animation:ipDrip 1s ease-in infinite}@keyframes ipDrip{from{transform:translateY(-10px);opacity:1}to{transform:translateY(14px);opacity:0}}
.ipHeat{animation:ipHeat 2.4s ease-in-out infinite alternate}@keyframes ipHeat{from{transform:translateY(0);opacity:.15}to{transform:translateY(-8px);opacity:.45}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#ipSky)" />
        <g style={{ pointerEvents: 'none' }}>
          {/* the hot sun over the picnic table */}
          <circle cx="600" cy="66" r="96" fill="url(#ipGlow)" />
          <g className="ipRays">{Array.from({ length: 12 }, (_, k) => <path key={k} d="M 600 16 L 593 0 L 607 0 Z" fill="#facc15" transform={`rotate(${k * 30} 600 66)`} />)}</g>
          <circle cx="600" cy="66" r="36" fill="#fde047" stroke="#f59e0b" strokeWidth="3" />
          <circle cx="589" cy="55" r="10" fill="#fff" opacity="0.45" />
          <g className="ipCloud" fill="#fff" opacity="0.95"><circle cx="360" cy="60" r="20" /><circle cx="386" cy="50" r="26" /><circle cx="414" cy="62" r="18" /><rect x="356" y="60" width="62" height="20" rx="10" /></g>
          <path d="M 260 300 Q 400 240 520 280 T 680 262 V 340 H 260 Z" fill="#86efac" opacity="0.6" />
          <path d={`M 250 330 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 264 Z`} fill="#22c55e" />
          <path d={`M 250 330 H ${W} V 344 H 250 Z`} fill="#4ade80" />
          {Array.from({ length: 21 }, (_, k) => <path key={k} d={`M ${262 + k * 20} ${452 - (k % 3) * 4} l 4 -12 l 3 12 l 4 -9 l 2 9`} fill="#15803d" />)}
          <path d="M 568 100 L 300 420 L 670 420 L 630 100 Z" fill="url(#ipBeam)" />
          {/* the picnic table with a checked cloth */}
          <ellipse cx="480" cy="440" rx="190" ry="12" fill="#0f172a" opacity="0.25" filter="url(#ipSoft)" />
          <rect x="320" y="346" width="14" height="92" fill="#92400e" /><rect x="626" y="346" width="14" height="92" fill="#92400e" />
          <rect x="300" y="336" width="360" height="16" rx="4" fill="#b45309" />
          <path d="M 300 336 H 660 L 650 362 H 310 Z" fill="#fff" />
          {Array.from({ length: 9 }, (_, k) => <rect key={k} x={304 + k * 40} y="337" width="20" height="24" fill="#ef4444" opacity="0.85" />)}
          {[0, 1, 2].map(k => <path key={k} className="ipHeat" d={`M ${380 + k * 90} 300 q 6 -10 0 -20 q -6 -10 0 -20`} stroke="#fde68a" strokeWidth="3" fill="none" style={{ animationDelay: k * 0.6 + 's' }} />)}
        </g>
        {/* the freezer: a tall white box, door open, cold inside */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx="140" cy="440" rx="120" ry="12" fill="#0f172a" opacity="0.3" filter="url(#ipSoft)" />
          <rect x="26" y="70" width="224" height="368" rx="16" fill="url(#ipFridge)" stroke="#94a3b8" strokeWidth="3" />
          <rect x="40" y="96" width="196" height="330" rx="8" fill="url(#ipCold)" />
          <rect x="40" y="96" width="196" height="16" rx="6" fill="#fff" opacity="0.7" />
          <path d="M 40 96 l 14 14 l 10 -14 l 12 18 l 10 -18 l 14 12 l 12 -12 l 14 16 l 12 -16 l 12 12 l 14 -12 l 14 18 l 12 -18 l 14 14 l 12 -14 l 14 12 l 12 -12" fill="#fff" opacity="0.9" />
          <rect x="48" y="240" width="180" height="8" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="48" y="390" width="180" height="8" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="138" cy="104" r="6" fill="#fef9c3" />
          {[0, 1, 2, 3].map(k => <text key={k} className="ipFlake" x={64 + k * 46} y={130 + (k % 2) * 20} fontSize="18" fill="#fff" style={{ animationDelay: k * 0.9 + 's' }}>❄</text>)}
          {[0, 1, 2].map(k => <ellipse key={k} className="ipMist" cx={236} cy={150 + k * 90} rx="26" ry="9" fill="#e0f2fe" style={{ animationDelay: k * 1.1 + 's' }} />)}
          {/* the open door */}
          <path d="M 250 74 L 284 90 L 284 426 L 250 438 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
          <rect x="266" y="150" width="7" height="80" rx="3" fill="#64748b" />
        </g>
        <rect {...dnd.zone('place-cold')} x={ZONES['place-cold'].x} y={ZONES['place-cold'].y} width={ZONES['place-cold'].w} height={ZONES['place-cold'].h} fill="transparent" />
        <rect {...dnd.zone('place-sun')} x={ZONES['place-sun'].x} y={ZONES['place-sun'].y} width={ZONES['place-sun'].w} height={ZONES['place-sun'].h} fill="transparent" />
        {friends.map((k, n) => <g key={k} style={{ pointerEvents: 'none' }}>
          <Buddy kind={k} x={friends.length === 1 ? 636 : [590, 640][n]} y={330} size={friends.length === 1 ? 0.5 : 0.44} mood="happy" />
        </g>)}
        {order.map(i => thing(i))}
      </svg>
    </Panel>
  );
}
