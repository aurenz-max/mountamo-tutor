function Display({ params, lumina }) {
  // Hungry Chicks (preschool, age 3): a nest of baby birds high in a tree. A hungry chick cheeps with its beak wide open;
  // a chick that has eaten closes its eyes and sleeps. The child drags food up from the ground to a chick. Every chick
  // eats a worm or a berry, even one that is already full, so food given to the wrong chick is gone; a pebble is not
  // food: the chick spits it back down and stays hungry. Animals need food, and you can tell who is hungry.
  // params.chicks: one entry per chick, left to right: 'hungry' | 'full' (1-3).
  // params.food: what lies on the ground, left to right: 'worm' | 'berry' | 'pebble' (1-3); each is #food-<k>.
  const W = 680, H = 460;
  const chicks = (Array.isArray(params.chicks) && params.chicks.length ? params.chicks : ['hungry']).slice(0, 3).map(c => (c === 'full' ? 'full' : 'hungry'));
  const food = (Array.isArray(params.food) && params.food.length ? params.food : ['worm']).slice(0, 3).map(f => (['worm', 'berry', 'pebble'].includes(f) ? f : 'worm'));
  const foodIds = food.map((f, k) => 'food-' + k);
  const EDIBLE = { worm: true, berry: true, pebble: false };

  const NEST_X = 440, NEST_Y = 236, GAP = 112;
  const chickX = i => NEST_X + (i - (chicks.length - 1) / 2) * GAP;
  const svgRef = useRef(null);
  const zones = Object.fromEntries(chicks.map((_, i) => ['chick-' + i, { x: chickX(i) - 54, y: NEST_Y - 120, w: 108, h: 128 }]));
  const [ate, setAte] = useState(() => chicks.map(c => (c === 'full' ? 1 : 0)));
  const [gone, setGone] = useState([]);
  const [spit, setSpit] = useState({ chick: -1, n: 0 });
  const [munch, setMunch] = useState({ chick: -1, n: 0 });
  const dnd = useDragDrop({
    svgRef, zones, reach: 46,
    onDrop: (item, zone) => {
      if (!zone) return;
      const i = Number(zone.split('-')[1]), kind = food[foodIds.indexOf(item)];
      if (EDIBLE[kind]) {
        setGone(g => g.concat([item]));
        setAte(a => a.map((x, k) => (k === i ? x + 1 : x)));
        setMunch(m => ({ chick: i, n: m.n + 1 }));
        playSound('munch');
      } else {
        setTimeout(() => dnd.move(item, null), 0);
        setSpit(s => ({ chick: i, n: s.n + 1 }));
        playSound('boing');
      }
    },
  });

  const full = i => ate[i] > 0;
  useEffect(() => {
    lumina.goal(chicks.every((_, i) => full(i)));
    lumina.scene({
      chicks: chicks.map((c, i) => `chick ${i + 1} ${full(i)
        ? (c === 'full' && ate[i] === 1 ? 'was already full and is asleep' : `has eaten ${ate[i] === 1 ? 'one thing' : ate[i] + ' things'} and is asleep`)
        : 'is cheeping with its beak wide open'}`),
      onTheGround: food.map((f, k) => (gone.includes(foodIds[k]) ? null : f)).filter(Boolean),
      pebblesSpatOut: spit.n,
    });
  }, [ate.join(), gone.join(), spit.n]);

  const T = 'transform .5s cubic-bezier(.34,1.4,.64,1)';

  const chick = i => {
    const x = chickX(i), asleep = full(i), held = dnd.hover === 'chick-' + i;
    const spat = spit.chick === i, chomp = munch.chick === i;
    return <g key={'c' + i}>
      <rect {...dnd.zone('chick-' + i)} x={x - 54} y={NEST_Y - 120} width="108" height="128" fill="transparent" />
      <g style={{ pointerEvents: 'none' }} transform={`translate(${x} ${NEST_Y})`}>
        <g key={(spat ? 's' + spit.n : '') + (chomp ? 'm' + munch.n : '')} className={asleep ? 'hcSnooze' : 'hcBob'} style={{ animationDelay: `${i * 0.23}s` }}>
          <g className={spat ? 'hcShake' : ''}>
            {/* body and fluff */}
            <ellipse cx="0" cy="-18" rx="40" ry="34" fill="url(#hcFluff)" stroke="#a16207" strokeWidth="2.5" />
            <g style={{ transform: `rotate(${asleep ? 10 : -4}deg)`, transformOrigin: '0px -20px', transition: T }}>
              <circle cx="0" cy="-62" r={held ? 36 : 33} fill="url(#hcFluff)" stroke="#a16207" strokeWidth="2.5" style={{ transition: 'r .2s' }} />
              <path d="M -6 -94 q 4 -14 8 -2 q 4 -12 8 0" fill="#fde047" stroke="#ffe86e" strokeWidth="2" />
              {[-1, 1].map(d => asleep
                ? <path key={d} d={`M ${d * 13 - 7} -66 q 7 6 14 0`} fill="none" stroke="#422006" strokeWidth="3.5" strokeLinecap="round" />
                : <g key={d}><circle cx={d * 13} cy="-68" r="6.5" fill="#422006" /><circle cx={d * 13 + 2} cy="-70" r="2.2" fill="#fff" /></g>)}
              <circle cx="-24" cy="-52" r="6" fill="#fb923c" opacity="0.45" /><circle cx="24" cy="-52" r="6" fill="#fb923c" opacity="0.45" />
              {asleep
                ? <path d="M -10 -54 L 10 -54 L 0 -44 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="2" strokeLinejoin="round" />
                : <g className={chomp ? 'hcChomp' : 'hcGape'}>
                  <path d="M -17 -56 L 17 -56 L 0 -76 Z" fill="#fb923c" stroke="#ffaf6e" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M -15 -54 L 15 -54 L 0 -30 Z" fill="#fdba74" stroke="#ffb86e" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M -11 -55 L 11 -55 L 0 -38 Z" fill="#dc2626" />
                </g>}
            </g>
            {/* little wings */}
            {[-1, 1].map(d => <ellipse key={d} className={asleep ? '' : 'hcFlap'} cx={d * 36} cy="-22" rx="11" ry="20" fill="#facc15" stroke="#ffe26e" strokeWidth="2" transform={`rotate(${d * 24} ${d * 36} -22)`} />)}
          </g>
        </g>
        {!asleep && <g className="hcCheep" style={{ animationDelay: `${i * 0.4}s` }} stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round">
          <path d="M 34 -96 l 12 -10" /><path d="M 40 -82 l 16 -2" /><path d="M -34 -96 l -12 -10" />
        </g>}
        {asleep && <text className="hcZ" x="30" y="-96" fontSize="22" fontWeight="800" fill="#f8fafc">z</text>}
      </g>
    </g>;
  };

  const SLOT = k => ({ x: 270 + k * 100, y: 414 });
  const foodShape = kind => {
    if (kind === 'worm') return <g className="hcWiggle">
      <path d="M -26 6 C -18 -14 -6 14 4 -2 S 20 -14 26 0" fill="none" stroke="#9d174d" strokeWidth="15" strokeLinecap="round" />
      <path d="M -26 6 C -18 -14 -6 14 4 -2 S 20 -14 26 0" fill="none" stroke="#f472b6" strokeWidth="11" strokeLinecap="round" />
      {[-16, -6, 4, 14].map(x => <path key={x} d={`M ${x} -6 v 9`} stroke="#be185d" strokeWidth="2" opacity="0.6" />)}
      <circle cx="23" cy="-3" r="2.2" fill="#3b0764" />
    </g>;
    if (kind === 'berry') return <g>
      {[[-9, 4], [9, 4], [0, -10], [0, 12]].map(([x, y], k) => <g key={k}><circle cx={x} cy={y} r="11" fill="#7c3aed" stroke="#a36eff" strokeWidth="2" /><circle cx={x - 3} cy={y - 4} r="3" fill="#fff" opacity="0.5" /></g>)}
      <path d="M 0 -20 q 6 -10 14 -8 q -4 8 -14 8" fill="#22c55e" stroke="#6effa3" strokeWidth="1.5" />
    </g>;
    return <g>
      <path d="M -22 8 Q -26 -10 -6 -16 Q 16 -20 24 -4 Q 28 12 6 14 Q -14 16 -22 8 Z" fill="url(#hcStone)" stroke="#334155" strokeWidth="2.5" />
      <path d="M -10 -8 q 8 -5 16 -2" stroke="#e2e8f0" strokeWidth="3" fill="none" opacity="0.6" strokeLinecap="round" />
    </g>;
  };
  const item = (id, k) => {
    if (gone.includes(id)) return null;
    const p = dnd.pos(id, SLOT(k)), held = dnd.held === id;
    return <g key={id} {...dnd.item(id)} transform={`translate(${p.x} ${p.y}) scale(${held ? 1.18 : 1})`} aria-label={food[k]}>
      <rect x="-46" y="-44" width="92" height="88" rx="14" fill="transparent" />
      <ellipse cx="0" cy="20" rx="26" ry="6" fill="#000" opacity="0.2" />
      <g style={{ pointerEvents: 'none' }} transform="scale(1.3)">{foodShape(food[k])}</g>
    </g>;
  };

  const nestW = Math.max(150, chicks.length * GAP + 50);
  const order = foodIds.map((id, k) => k).sort((a, b) => (dnd.held === foodIds[a]) - (dnd.held === foodIds[b]));
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="hcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="0.75" stopColor="#0d264b" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <radialGradient id="hcFluff" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor="#fef9c3" /><stop offset="0.55" stopColor="#fde047" /><stop offset="1" stopColor="#eab308" /></radialGradient>
          <linearGradient id="hcBark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#57341a" /><stop offset="0.45" stopColor="#8b5a2b" /><stop offset="1" stopColor="#4a2c14" /></linearGradient>
          <radialGradient id="hcLeaf" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stopColor="#86efac" /><stop offset="1" stopColor="#15803d" /></radialGradient>
          <radialGradient id="hcStone" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#cbd5e1" /><stop offset="1" stopColor="#64748b" /></radialGradient>
          <linearGradient id="hcSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#92400e" /><stop offset="1" stopColor="#5b2a0c" /></linearGradient>
          <filter id="hcSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.hcBob{animation:hcBob .7s ease-in-out infinite alternate}@keyframes hcBob{from{transform:translateY(0)}to{transform:translateY(-7px)}}
.hcSnooze{animation:hcSn 2.6s ease-in-out infinite}@keyframes hcSn{0%,100%{transform:none}50%{transform:scale(1.03,.97)}}
.hcGape{transform-box:fill-box;transform-origin:50% 30%;animation:hcGape .35s ease-in-out infinite alternate}@keyframes hcGape{to{transform:scaleY(.82)}}
.hcChomp{transform-box:fill-box;transform-origin:50% 30%;animation:hcChomp .18s ease-in-out 5 alternate}@keyframes hcChomp{to{transform:scaleY(.25)}}
.hcShake{animation:hcShake .6s ease-in-out}@keyframes hcShake{0%,100%{transform:none}20%,60%{transform:rotate(-10deg)}40%,80%{transform:rotate(10deg)}}
.hcFlap{transform-box:fill-box;transform-origin:50% 10%;animation:hcFlap .2s ease-in-out infinite alternate}@keyframes hcFlap{to{transform:rotate(-18deg)}}
.hcCheep{animation:hcCheep .9s ease-out infinite}@keyframes hcCheep{0%{opacity:0}30%{opacity:1}100%{opacity:0}}
.hcZ{animation:hcZ 2.4s linear infinite}@keyframes hcZ{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(14px,-26px)}}
.hcWiggle{animation:hcWig .8s ease-in-out infinite alternate}@keyframes hcWig{to{transform:scaleX(.88) skewX(6deg)}}
.hcLeaves{transform-origin:300px 0;animation:hcSway 6s ease-in-out infinite alternate}@keyframes hcSway{to{transform:rotate(1.2deg)}}
.hcMama{animation:hcMama 3s ease-in-out infinite}@keyframes hcMama{0%,100%{transform:none}50%{transform:translateY(-3px) rotate(-3deg)}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#hcSky)" />
        <g style={{ pointerEvents: 'none' }}>
          {/* far hills and the morning sun */}
          <circle cx="600" cy="84" r="70" fill="#fef08a" opacity="0.5" filter="url(#hcSoft)" />
          <circle cx="600" cy="84" r="34" fill="#fde047" />
          <path d="M 0 360 Q 160 300 330 340 T 680 320 V 400 H 0 Z" fill="#153423" opacity="0.7" />
          <path d="M 0 380 Q 220 340 430 372 T 680 360 V 420 H 0 Z" fill="#153423" opacity="0.75" />
          {/* the tree: trunk, branch and leaves */}
          <path d="M 30 460 C 50 360 40 250 70 0 H 170 C 150 240 150 360 176 460 Z" fill="url(#hcBark)" />
          {[[60, 120], [90, 260], [70, 380], [130, 200], [120, 330]].map(([x, y], k) => <path key={k} d={`M ${x} ${y} q 12 18 4 36`} stroke="#3b2210" strokeWidth="3" fill="none" opacity="0.6" />)}
          <ellipse cx="112" cy="170" rx="10" ry="16" fill="#2b170a" />
          <path d={`M 150 262 C 260 238 420 246 ${W - 20} 226 L ${W - 20} 246 C 420 270 260 266 150 292 Z`} fill="url(#hcBark)" />
          <path d="M 560 238 q 30 -30 70 -36" stroke="#57341a" strokeWidth="9" fill="none" strokeLinecap="round" />
          <g className="hcLeaves">
            {[[40, 20, 70], [130, 10, 80], [240, 0, 70], [350, 10, 66], [460, -4, 72], [570, 10, 70], [660, 30, 60], [190, 60, 52], [420, 54, 48], [620, 120, 46], [300, 70, 40]].map(([x, y, r], k) =>
              <circle key={k} cx={x} cy={y} r={r} fill="url(#hcLeaf)" opacity={0.95} />)}
            {[[100, 70], [260, 50], [500, 60], [640, 160]].map(([x, y], k) => <path key={k} d={`M ${x} ${y} q 14 -20 28 0 q -14 18 -28 0`} fill="#bbf7d0" opacity="0.7" />)}
          </g>
          {/* the mama bird on the branch */}
          <g transform="translate(214 236)"><g className="hcMama">
            <path d="M -30 -6 L -62 -20 L -56 2 Z" fill="#1d4ed8" stroke="#6e94ff" strokeWidth="2" />
            <ellipse cx="0" cy="-14" rx="34" ry="24" fill="#3b82f6" stroke="#6ea5ff" strokeWidth="2.5" />
            <ellipse cx="6" cy="-6" rx="20" ry="13" fill="#fdba74" />
            <circle cx="24" cy="-40" r="18" fill="#3b82f6" stroke="#6ea5ff" strokeWidth="2.5" />
            <circle cx="30" cy="-44" r="4.5" fill="#172554" /><circle cx="31.5" cy="-45.5" r="1.5" fill="#fff" />
            <path d="M 40 -40 L 56 -36 L 40 -32 Z" fill="#f59e0b" stroke="#ffc96e" strokeWidth="1.5" />
            <path d="M -12 -18 q 14 -14 30 0" fill="#1d4ed8" stroke="#6e94ff" strokeWidth="2" />
            <path d="M -6 10 v 10 M 8 10 v 10" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
          </g></g>
          {/* the nest, back half */}
          <ellipse cx={NEST_X} cy={NEST_Y - 8} rx={nestW / 2 - 6} ry="22" fill="#3b2210" />
        </g>
        {chicks.map((_, i) => chick(i))}
        {/* the nest, front half: woven twigs over the chicks' tummies */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${NEST_X - nestW / 2} ${NEST_Y - 10} Q ${NEST_X} ${NEST_Y + 70} ${NEST_X + nestW / 2} ${NEST_Y - 10} Q ${NEST_X} ${NEST_Y + 16} ${NEST_X - nestW / 2} ${NEST_Y - 10} Z`} fill="#a16207" stroke="#ffc46e" strokeWidth="3" />
          {Array.from({ length: Math.round(nestW / 14) }, (_, k) => {
            const x = NEST_X - nestW / 2 + 10 + k * 14;
            return <path key={k} d={`M ${x - 14} ${NEST_Y + 4 + (k % 3) * 7} q 14 ${-8 + (k % 2) * 16} 30 ${2}`} stroke={k % 2 ? '#d97706' : '#78350f'} strokeWidth="3" fill="none" strokeLinecap="round" />;
          })}
          <path d={`M ${NEST_X - nestW / 2 + 4} ${NEST_Y - 8} Q ${NEST_X} ${NEST_Y + 10} ${NEST_X + nestW / 2 - 4} ${NEST_Y - 8}`} stroke="#fbbf24" strokeWidth="3" fill="none" opacity="0.6" />
        </g>
        {/* the ground where the food lies */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 384 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#153423" />
          <ellipse cx={270 + (food.length - 1) * 50} cy="420" rx={food.length * 54 + 20} ry="30" fill="url(#hcSoil)" />
          {Array.from({ length: 32 }, (_, k) => <path key={k} d={`M ${10 + k * 22} ${452 - (k % 3) * 3} l 4 -12 l 3 12 l 4 -9 l 2 9`} fill="#15803d" />)}
        </g>
        {order.map(k => item(foodIds[k], k))}
      </svg>
    </Panel>
  );
}
