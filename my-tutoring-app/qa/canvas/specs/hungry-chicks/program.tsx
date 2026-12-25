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
      <Drawn thing="worm" x="0" y="-4.1" textAnchor="middle" dominantBaseline="central" fontSize="52.3" lift />
    </g>;
    if (kind === 'berry') return <g>
      <Drawn thing="blueberries" x="0" y="-4.4" textAnchor="middle" dominantBaseline="central" fontSize="43.1" lift />
    </g>;
    return <g>
      <Drawn thing="rock" x="0" y="-5.6" textAnchor="middle" dominantBaseline="central" fontSize="41.5" />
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
  const nest = <svg x={NEST_X - nestW / 2 - 12} y={NEST_Y - 46} width={nestW + 24} height="92" viewBox="0 0 260 114" preserveAspectRatio="none"><Art.Prop kind="nest" x={130} y={114} w={260} /></svg>;
  const order = foodIds.map((id, k) => k).sort((a, b) => (dnd.held === foodIds[a]) - (dnd.held === foodIds[b]));
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <radialGradient id="hcFluff" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor="#fef9c3" /><stop offset="0.55" stopColor="#fde047" /><stop offset="1" stopColor="#eab308" /></radialGradient>
          <linearGradient id="hcBark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#57341a" /><stop offset="0.45" stopColor="#8b5a2b" /><stop offset="1" stopColor="#4a2c14" /></linearGradient>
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
        <Art.Scene w={W} h={H} place="meadow" ground={378} sun={{ x: 612, y: 92 }} clouds={1} life={false} decor={false} />
        <g style={{ pointerEvents: 'none' }}>
          {/* the tree: trunk, branch and leaves */}
          <Art.Shadow x={112} y={418} w={240} h={10} />
          <path d="M 14 424 C 50 390 46 250 70 0 H 170 C 150 240 146 380 194 424 Q 150 410 128 424 Q 100 408 74 426 Q 46 410 14 424 Z" fill="url(#hcBark)" stroke="#c98d55" strokeWidth="2" />
          {[[74, 30], [98, 20], [124, 36], [148, 24]].map(([x, y], k) => <path key={k} d={`M ${x} ${y} C ${x - 8} 150 ${x + 8} 260 ${x - 10} 396`} stroke={k % 2 ? '#c08a58' : '#2e1908'} strokeWidth="2.5" fill="none" opacity="0.5" strokeDasharray={`${50 + k * 16} ${14 + k * 5}`} />)}
          <ellipse cx="112" cy="170" rx="15" ry="22" fill="#7a4e28" stroke="#c98d55" strokeWidth="1.5" /><ellipse cx="113" cy="172" rx="10" ry="16" fill="#1c0e05" />
          <path d={`M 146 256 C 260 236 420 246 ${W - 20} 228 Q ${W - 12} 236 ${W - 20} 244 C 420 270 260 266 146 296 Z`} fill="#7a4e28" /><path d={`M 146 256 C 260 236 420 246 ${W - 20} 228 Q ${W - 12} 236 ${W - 20} 244 C 420 270 260 266 146 296 Z`} fill={Art.fill.shade} /><path d="M 170 268 C 280 246 430 254 640 236 M 200 276 C 300 258 400 262 560 250" stroke="#2e1908" strokeWidth="2" fill="none" opacity="0.5" strokeDasharray="60 14" />
          <path d="M 560 240 q 30 -30 70 -36" stroke="#7a4e28" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M 562 236 q 30 -28 66 -34" stroke="#c08a58" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <g className="hcLeaves">
            {[[120, 34, 1.4], [20, 70, 1.6], [560, 58, 1.5], [440, 48, 1.4], [330, 60, 1.5], [220, 74, 1.5], [110, 92, 1.7], [660, 92, 1.4], [276, 96, 1], [500, 84, 0.9], [640, 146, 0.95]].map(([x, y, s], k) => <Art.Bush key={k} x={x} y={y} s={s} />)}
          </g>
          {/* the mama bird on the branch */}
          <g transform="translate(214 236)"><g className="hcMama">
            <path d="M -26 -30 L -62 -14 L -56 2 L -20 -10 Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2" strokeLinejoin="round" />
            <path d="M -8 0 V 12 M 10 0 V 12" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="0" cy="-26" rx="34" ry="30" fill="#3b82f6" stroke="#bfdbfe" strokeWidth="2.5" />
            <ellipse cx="9" cy="-20" rx="21" ry="21" fill="#fdba74" />
            <circle cx="12" cy="-64" r="26" fill="#3b82f6" stroke="#bfdbfe" strokeWidth="2.5" />
            <path d="M 4 -89 q 3 -13 8 -2 q 5 -11 8 1" fill="#60a5fa" stroke="#bfdbfe" strokeWidth="2" />
            {[4, 24].map(x => <g key={x}><circle cx={x} cy="-68" r="5" fill="#0f172a" /><circle cx={x + 1.6} cy="-69.6" r="1.7" fill="#fff" /></g>)}
            <path d="M 10 -60 L 38 -55 L 11 -48 Z" fill="#f59e0b" stroke="#fde68a" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="-3" cy="-55" r="4.5" fill="#fb923c" opacity="0.5" />
            <ellipse cx="-20" cy="-25" rx="11" ry="20" fill="#2563eb" stroke="#93c5fd" strokeWidth="2" transform="rotate(24 -20 -25)" />
          </g></g>
          {/* the nest, back half */}
          {nest}
        </g>
        {chicks.map((_, i) => chick(i))}
        {/* the nest, front half: woven twigs over the chicks' tummies */}
        <g style={{ pointerEvents: 'none' }}>
          <clipPath id="hcFront"><path d={`M ${NEST_X - nestW / 2 - 30} ${NEST_Y - 18} H ${NEST_X - nestW / 2 + 8} Q ${NEST_X} ${NEST_Y + 26} ${NEST_X + nestW / 2 - 8} ${NEST_Y - 18} H ${NEST_X + nestW / 2 + 30} V ${NEST_Y + 80} H ${NEST_X - nestW / 2 - 30} Z`} /></clipPath>
          <g clipPath="url(#hcFront)">{nest}</g>
        </g>
        {/* the ground where the food lies */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={270 + (food.length - 1) * 50} cy="420" rx={food.length * 54 + 20} ry="30" fill="#6b3d1c" stroke="#a8713f" strokeWidth="2" /><ellipse cx={270 + (food.length - 1) * 50} cy="420" rx={food.length * 54 + 20} ry="30" fill={Art.fill.soil} opacity="0.7" />
        </g>
        {order.map(k => item(foodIds[k], k))}
      </svg>
    </Panel>
  );
}
