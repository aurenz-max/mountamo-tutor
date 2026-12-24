function Display({ params, lumina }) {
  // Look After Puppy (preschool, age 4): a back yard with a water tap on the house, a sack of puppy food, two bowls and a
  // kennel. The puppy shows what it needs, never in words: a hungry puppy stares at its empty bowl with a rumbling tummy,
  // a thirsty one pants with its tongue out under a hot sun, a cold one shivers in the snow. The child gives food (drag
  // the sack to the bowl), water (hold the tap until the bowl fills) or a warm home (drag the puppy into its kennel).
  // Only the thing it needs helps: food does not stop thirst, water does not warm it. Animals need food, water and shelter.
  // params.weather: 'mild' | 'hot' | 'snow'. params.hungry, params.thirsty: true when the puppy starts with that need.
  // params.say: true asks the child to say what the puppy needs (food, water or a home) before helping.
  const W = 680, H = 460;
  const weather = ['mild', 'hot', 'snow'].includes(params.weather) ? params.weather : 'mild';
  const startHungry = !!params.hungry, startThirsty = !!params.thirsty;
  const svgRef = useRef(null);
  const ZONES = { bowl: { x: 252, y: 360, w: 110, h: 80 }, kennel: { x: 506, y: 230, w: 160, h: 200 }, yard: { x: 380, y: 300, w: 110, h: 140 } };
  const dnd = useDragDrop({
    svgRef, zones: ZONES, reach: 40, start: { puppy: 'yard' },
    onDrop: (item, zone) => {
      if (item === 'sack') {
        setTimeout(() => dnd.move('sack', null), 0);
        if (zone === 'bowl') { setKibble(true); playSound('munch', { loud: 0.4 }); }
      }
      if (item === 'puppy' && zone !== 'kennel' && zone !== 'yard') setTimeout(() => dnd.move('puppy', 'yard'), 0);
      if (item === 'puppy' && zone === 'kennel') playSound('whoosh', { loud: 0.4 });
    },
  });
  const [kibble, setKibble] = useState(false);
  const [water, setWater] = useState(0);
  const [ateAt, setAteAt] = useState(0);
  const [drankAt, setDrankAt] = useState(0);
  const RATE = 0.00045, ENOUGH = 0.5;
  const hold = useHold({ max: 6000, onRelease: (id, ms) => setWater(w => Math.min(1.25, w + ms * RATE)) });
  const pouring = hold.held === 'tap';
  const liveWater = Math.min(1.25, water + (pouring ? hold.ms * RATE : 0));

  const inKennel = dnd.at.puppy === 'kennel' && dnd.held !== 'puppy';
  const fed = kibble && startHungry;
  const hungry = startHungry && !kibble;
  const thirsty = startThirsty && water < ENOUGH;
  const cold = weather === 'snow' && !inKennel;
  useEffect(() => { if (kibble && startHungry) setAteAt(n => n + 1); }, [kibble]);
  useEffect(() => { if (startThirsty && water >= ENOUGH) setDrankAt(n => n + 1); }, [water >= ENOUGH]);

  const key = !params.say ? null : cold ? 'home' : thirsty ? 'water' : hungry ? 'food' : null;
  useEffect(() => {
    if (key === 'water') lumina.answer('water', [{ says: 'food', because: 'thinks a pet that looks unhappy always needs feeding' }], ['food', 'water', 'home']);
    if (key === 'food') lumina.answer('food', [{ says: 'water', because: 'thinks any drink or care fixes a hungry tummy' }], ['food', 'water', 'home']);
    if (key === 'home') lumina.answer('home', [{ says: 'food', because: 'thinks food warms a cold animal' }], ['food', 'water', 'home']);
  }, []);

  const committedThirsty = startThirsty && water < ENOUGH;
  useEffect(() => {
    lumina.goal(!hungry && !committedThirsty && !cold);
    const looks = [];
    if (cold) looks.push('shivering in the falling snow');
    if (hungry) looks.push('staring at its empty food bowl while its tummy rumbles');
    if (committedThirsty) looks.push('panting with its tongue out in the hot sun');
    if (!looks.length) looks.push(inKennel ? 'curled up warm in its kennel' : 'wagging its tail');
    lumina.scene({
      weather: { mild: 'a mild sunny day', hot: 'a very hot sunny day', snow: 'snow is falling and it is cold' }[weather],
      puppy: looks.join(', and '),
      puppyIsIn: inKennel ? 'its kennel' : 'the yard',
      foodBowl: kibble ? (fed ? 'the puppy ate the food in it' : 'full of food the puppy is not eating') : 'empty',
      waterBowl: water <= 0.05 ? 'empty' : water < ENOUGH ? 'a little water in the bottom' : water > 1 ? 'full and spilling over' : 'full of water',
    });
  }, [hungry, committedThirsty, cold, inKennel, kibble, Math.round(water * 20)]);

  // The world's colours by weather.
  const SKY = { mild: ['#081228', '#123a6e'], hot: ['#5a1f14', '#a8521c'], snow: ['#1b2436', '#3b4a63'] }[weather];
  const GROUND = { mild: '#1f7a45', hot: '#5f6a1e', snow: '#cbd8ec' }[weather];

  const puppy = () => {
    const home = inKennel ? { x: 586, y: 418 } : { x: 436, y: 420 };
    const p = dnd.pos('puppy', home), held = dnd.held === 'puppy';
    const mood = cold ? 'scared' : hungry || committedThirsty ? 'sad' : inKennel && weather === 'snow' ? 'sleepy' : 'happy';
    const act = held ? null : (ateAt || drankAt) && !cold && !hungry && !committedThirsty ? (inKennel && weather === 'snow' ? 'sleep' : 'eat') : null;
    const s = inKennel ? 0.62 : 0.82;
    return <g {...dnd.item('puppy')} aria-label="puppy">
      <rect x={p.x - 56} y={p.y - 160} width="112" height="168" fill="transparent" />
      <g className={cold && !held ? 'pnShiver' : ''} style={{ pointerEvents: 'none' }}>
        {!cold && !hungry && !committedThirsty && !inKennel && <g transform={`translate(${p.x} ${p.y})`}><path className="pnWag" d="M 30 -30 q 30 -10 34 -40" stroke="#8b5a2b" strokeWidth="9" fill="none" strokeLinecap="round" /></g>}
        <Buddy id="puppy-body" kind="dog" x={p.x} y={p.y} size={held ? s * 1.06 : s} mood={mood} act={act} actKey={ateAt + '-' + drankAt} />
        <g transform={`translate(${p.x} ${p.y}) scale(${s})`}>
          {committedThirsty && !cold && <g>
            <path className="pnPant" d="M -8 -92 q 8 30 16 0 Z" fill="#fb7185" stroke="#ff6e83" strokeWidth="2.5" />
            <path d="M 40 -150 q 6 10 0 14 q -6 -4 0 -14 Z M -46 -140 q 5 8 0 12 q -5 -4 0 -12 Z" fill="#7dd3fc" stroke="#6ed0ff" strokeWidth="1.5" />
          </g>}
          {hungry && <g className="pnRumble" stroke="#fef3c7" strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M -60 -52 q -8 -6 0 -12 q 8 -6 0 -12" /><path d="M 60 -52 q 8 -6 0 -12 q -8 -6 0 -12" />
          </g>}
          {cold && <g>
            <path d="M -34 -150 q 34 -16 68 0 q -34 8 -68 0 Z" fill="#fff" />
            <g className="pnBreath"><circle cx="-6" cy="-84" r="8" fill="#fff" opacity="0.8" /><circle cx="-20" cy="-92" r="6" fill="#fff" opacity="0.6" /></g>
          </g>}
        </g>
      </g>
    </g>;
  };

  const sack = () => {
    const p = dnd.pos('sack', { x: 215, y: 388 }), held = dnd.held === 'sack';
    return <g {...dnd.item('sack')} transform={`translate(${p.x} ${p.y}) rotate(${held ? -24 : 0}) scale(${held ? 1.08 : 1})`} aria-label="bag of puppy food">
      <rect x="-44" y="-60" width="88" height="96" fill="transparent" />
      <ellipse cx="0" cy="34" rx="36" ry="7" fill="#000" opacity="0.22" />
      <path d="M -32 30 L -36 -36 Q -30 -54 -20 -46 Q 0 -60 20 -46 Q 30 -54 36 -36 L 32 30 Q 0 40 -32 30 Z" fill="url(#pnSack)" stroke="#78350f" strokeWidth="3" />
      <path d="M -22 -44 q 22 10 44 0" stroke="#78350f" strokeWidth="3" fill="none" />
      <circle cx="0" cy="-4" r="17" fill="#fef3c7" stroke="#ffe26e" strokeWidth="2.5" />
      <path d="M -9 -4 h 18 M -9 -4 a 4 4 0 1 1 0 -0.1 M -9 -4 a 4 4 0 1 0 0 0.1 M 9 -4 a 4 4 0 1 1 0 -0.1 M 9 -4 a 4 4 0 1 0 0 0.1" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
    </g>;
  };

  const bowl = (x, kind) => {
    const fill = kind === 'food' ? (kibble && !fed ? 1 : 0) : Math.min(1, liveWater);
    return <g transform={`translate(${x} 414)`} style={{ pointerEvents: 'none' }}>
      <ellipse cx="0" cy="14" rx="48" ry="8" fill="#000" opacity="0.22" />
      {kind === 'water' && liveWater > 1 && <ellipse cx="30" cy="16" rx="40" ry="8" fill="#38bdf8" opacity="0.8" />}
      <path d="M -44 -14 Q -40 14 -28 14 H 28 Q 40 14 44 -14 Z" fill={kind === 'food' ? '#ef4444' : '#3b82f6'} stroke="#0f172a" strokeOpacity="0.4" strokeWidth="2.5" />
      <path d="M -44 -14 Q -40 14 -28 14 H 28 Q 40 14 44 -14 Z" fill="url(#pnShade)" />
      <ellipse cx="0" cy="-14" rx="44" ry="10" fill={kind === 'food' ? '#7f1d1d' : '#1e3a8a'} />
      {fill > 0.02 && (kind === 'food'
        ? <g>{Array.from({ length: 14 }, (_, k) => <circle key={k} cx={-32 + (k % 7) * 10.5} cy={-16 - Math.floor(k / 7) * 5 + (k % 2) * 2} r="5" fill={k % 3 ? '#a16207' : '#854d0e'} />)}</g>
        : <ellipse cx="0" cy={-14 + 6 * (1 - fill)} rx={40 * (0.6 + 0.4 * fill)} ry={8 * (0.6 + 0.4 * fill)} fill="#38bdf8" opacity="0.9" />)}
      {kind === 'food' && fed && <g>{[-18, 4, 20].map(cx => <circle key={cx} cx={cx} cy="-15" r="3.5" fill="#a16207" />)}</g>}
    </g>;
  };

  const tap = () => <g {...hold.bind('tap')} aria-label="water tap">
    <rect x="44" y="222" width="110" height="88" fill="transparent" />
    <g style={{ pointerEvents: 'none' }}>
      <rect x="52" y="246" width="34" height="22" rx="6" fill="url(#pnMetal)" stroke="#334155" strokeWidth="2" />
      <path d="M 82 252 H 112 Q 124 252 124 266 V 280" fill="none" stroke="#64748b" strokeWidth="16" strokeLinecap="round" />
      <path d="M 82 252 H 112 Q 124 252 124 266 V 280" fill="none" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" />
      <g style={{ transform: `rotate(${pouring ? 90 : 0}deg)`, transformOrigin: '100px 240px', transition: 'transform .25s' }}>
        <rect x="96" y="226" width="8" height="18" fill="#475569" />
        <ellipse cx="100" cy="226" rx="22" ry="7" fill="#ef4444" stroke="#ff6e6e" strokeWidth="2" />
      </g>
      {pouring && <g>{Array.from({ length: 7 }, (_, k) => <circle key={k} className="pnDrop" cx={124 + ((k % 3) - 1) * 3} cy="288" r="4" fill="#7dd3fc" style={{ animationDelay: `${(k * 0.08).toFixed(2)}s` }} />)}</g>}
    </g>
  </g>;

  const flakes = weather === 'snow' ? Array.from({ length: 28 }, (_, k) => ({ x: (k * 97) % W, d: (k * 0.37) % 4, r: 3 + (k % 3) })) : [];
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="pnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={SKY[0]} /><stop offset="1" stopColor={SKY[1]} /></linearGradient>
          <linearGradient id="pnShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.25" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="pnMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e2e8f0" /><stop offset="1" stopColor="#64748b" /></linearGradient>
          <linearGradient id="pnSack" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d97706" /><stop offset="0.4" stopColor="#fbbf24" /><stop offset="1" stopColor="#b45309" /></linearGradient>
          <linearGradient id="pnWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3e2512" /><stop offset="1" stopColor="#2c180d" /></linearGradient>
          <filter id="pnSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>
        <style>{`.pnShiver{animation:pnShiver .12s linear infinite alternate}@keyframes pnShiver{from{transform:translateX(-2.5px)}to{transform:translateX(2.5px)}}
.pnPant{transform-box:fill-box;transform-origin:50% 0;animation:pnPant .3s ease-in-out infinite alternate}@keyframes pnPant{to{transform:scaleY(1.35)}}
.pnRumble{animation:pnRumble .8s ease-in-out infinite alternate}@keyframes pnRumble{from{opacity:.2}to{opacity:1}}
.pnBreath{animation:pnBreath 1.6s ease-out infinite}@keyframes pnBreath{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(-18px,-14px)}}
.pnWag{transform-box:fill-box;transform-origin:0 100%;animation:pnWag .25s ease-in-out infinite alternate}@keyframes pnWag{to{transform:rotate(26deg)}}
.pnDrop{animation:pnDrop .5s linear infinite}@keyframes pnDrop{from{transform:translateY(0);opacity:1}to{transform:translateY(112px);opacity:.5}}
.pnSnow{animation:pnSnow 6s linear infinite}@keyframes pnSnow{from{transform:translateY(-40px)}to{transform:translateY(480px)}}
.pnHeat{animation:pnHeat 2s ease-in-out infinite alternate}@keyframes pnHeat{to{transform:translateY(-8px);opacity:.25}}
.pnRays{transform-origin:590px 70px;animation:pnSpin 30s linear infinite}@keyframes pnSpin{to{transform:rotate(360deg)}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#pnSky)" />
        <g style={{ pointerEvents: 'none' }}>
          {weather !== 'snow' && <g>
            <circle cx="590" cy="70" r={weather === 'hot' ? 110 : 80} fill={weather === 'hot' ? '#fde047' : '#fde047'} opacity={weather === 'hot' ? 0.55 : 0.22} filter="url(#pnSoft)" />
            <g className="pnRays">{Array.from({ length: 12 }, (_, k) => <path key={k} d="M 590 18 L 583 0 L 597 0 Z" fill={weather === 'hot' ? '#f97316' : '#facc15'} transform={`rotate(${k * 30} 590 70)`} />)}</g>
            <circle cx="590" cy="70" r={weather === 'hot' ? 44 : 34} fill={weather === 'hot' ? '#fb923c' : '#fde047'} stroke="#f59e0b" strokeWidth="3" />
          </g>}
          {weather === 'snow' && <g fill="#cbd5e1"><circle cx="420" cy="60" r="34" /><circle cx="466" cy="48" r="42" /><circle cx="516" cy="62" r="32" /><circle cx="170" cy="40" r="26" /><circle cx="204" cy="30" r="32" /><circle cx="240" cy="42" r="24" /></g>}
          {weather === 'mild' && <g fill="#fff" opacity="0.95"><circle cx="300" cy="70" r="20" /><circle cx="326" cy="58" r="26" /><circle cx="354" cy="72" r="18" /></g>}
          {/* fence */}
          {Array.from({ length: 16 }, (_, k) => <g key={k}><rect x={170 + k * 32} y="250" width="18" height="96" rx="3" fill={weather === 'snow' ? '#e2e8f0' : '#fef3c7'} /><path d={`M ${170 + k * 32} 252 l 9 -10 l 9 10`} fill={weather === 'snow' ? '#e2e8f0' : '#fef3c7'} /></g>)}
          <rect x="164" y="270" width="520" height="9" fill="#d6d3d1" /><rect x="164" y="314" width="520" height="9" fill="#d6d3d1" />
          {weather === 'snow' && Array.from({ length: 16 }, (_, k) => <ellipse key={k} cx={179 + k * 32} cy="243" rx="12" ry="5" fill="#fff" />)}
          {/* the house wall with the tap */}
          <rect x="0" y="120" width="168" height="250" fill="#7a2f3c" />
          {Array.from({ length: 10 }, (_, k) => <path key={k} d={`M 0 ${134 + k * 24} H 168`} stroke="#f87171" strokeWidth="2" />)}
          <rect x="18" y="140" width="92" height="70" rx="6" fill="#bae6fd" stroke="#f8fafc" strokeWidth="6" />
          <path d="M 64 140 V 210 M 18 175 H 110" stroke="#f8fafc" strokeWidth="5" />
          <path d="M -6 126 L 84 80 L 176 126 Z" fill="#991b1b" />
          {/* the ground */}
          <path d={`M 0 346 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={GROUND} />
          {weather !== 'snow' && Array.from({ length: 34 }, (_, k) => <path key={k} d={`M ${8 + k * 20} ${452 - (k % 3) * 4} l 4 -12 l 3 12 l 4 -9 l 2 9`} fill={weather === 'hot' ? '#65a30d' : '#15803d'} />)}
          {weather === 'snow' && <g fill="#fff"><ellipse cx="120" cy="350" rx="140" ry="14" /><ellipse cx="460" cy="352" rx="200" ry="12" /></g>}
          {weather === 'hot' && <g className="pnHeat" stroke="#fff7ed" strokeWidth="3" fill="none" opacity="0.6">{[220, 340, 470].map(x => <path key={x} d={`M ${x} 330 q 8 -10 0 -20 q -8 -10 0 -20`} />)}</g>}
          {/* the kennel */}
          <ellipse cx="586" cy="428" rx="92" ry="10" fill="#000" opacity="0.2" />
          <rect x="510" y="282" width="152" height="146" fill="url(#pnWood)" />
          {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M ${510 + k * 25} 282 V 428`} stroke="#451a03" strokeOpacity="0.35" strokeWidth="2" />)}
          <path d="M 496 290 L 586 220 L 676 290 Z" fill="#1d4ed8" stroke="#6e94ff" strokeWidth="3" />
          {weather === 'snow' && <path d="M 500 286 L 586 220 L 672 286 L 660 288 L 586 232 L 512 288 Z" fill="#fff" />}
          <path d="M 548 428 V 352 Q 586 312 624 352 V 428 Z" fill="#1c1917" />
          <g transform="translate(586 304)"><rect x="-26" y="-10" width="52" height="20" rx="5" fill="#fef3c7" /><path d="M -12 0 h 24 M -12 0 a 4 4 0 1 1 0 -0.1 M -12 0 a 4 4 0 1 0 0 0.1 M 12 0 a 4 4 0 1 1 0 -0.1 M 12 0 a 4 4 0 1 0 0 0.1" stroke="#b45309" strokeWidth="5" strokeLinecap="round" /></g>
        </g>
        <rect {...dnd.zone('kennel')} x="510" y="282" width="152" height="146" fill="transparent" />
        <rect {...dnd.zone('bowl')} x={ZONES.bowl.x} y={ZONES.bowl.y} width={ZONES.bowl.w} height={ZONES.bowl.h} fill="transparent" />
        <rect {...dnd.zone('yard')} x={ZONES.yard.x} y={ZONES.yard.y} width={ZONES.yard.w} height={ZONES.yard.h} fill="transparent" />
        {bowl(124, 'water')}
        {bowl(306, 'food')}
        {tap()}
        {dnd.held !== 'puppy' && sack()}
        {puppy()}
        {dnd.held === 'puppy' && sack()}
        {/* the kennel's dark doorway lies over a puppy inside it */}
        {inKennel && <path d="M 548 428 V 352 Q 586 312 624 352 V 428 Z" fill="#1c1917" opacity="0.25" style={{ pointerEvents: 'none' }} />}
        {flakes.map((f, k) => <circle key={k} className="pnSnow" cx={f.x} cy="0" r={f.r} fill="#fff" opacity="0.9" style={{ animationDelay: `-${f.d}s`, pointerEvents: 'none' }} />)}
      </svg>
    </Panel>
  );
}
