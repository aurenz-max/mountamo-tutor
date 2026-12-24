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

  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const wood = (x, y, w, h, c) => <g key={x + ',' + y}><rect x={x} y={y} width={w} height={h} fill={c} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.cylinder} opacity="0.75" /></g>;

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
      <ellipse cx="4" cy="34" rx="40" ry="8" fill="#020617" opacity="0.55" filter={Art.filter.soft} />
      <path d="M -32 30 L -36 -36 Q -30 -54 -20 -46 Q 0 -60 20 -46 Q 30 -54 36 -36 L 32 30 Q 0 40 -32 30 Z" fill="#c98a2c" /><path d="M -32 30 L -36 -36 Q -30 -54 -20 -46 Q 0 -60 20 -46 Q 30 -54 36 -36 L 32 30 Q 0 40 -32 30 Z" fill={Art.fill.cylinder} stroke="#ffd990" strokeWidth="1.8" /><path d="M -26 22 Q -22 4 -28 -16 M 27 24 Q 22 8 28 -8 M -14 30 q 4 -8 2 -14" stroke="#7a4a10" strokeOpacity="0.6" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M -30 -36 Q 0 -24 31 -36" stroke="#7a4a10" strokeWidth="3" fill="none" strokeDasharray="6 4" />
      <circle cx="0" cy="0" r="22" fill="#8a3414" /><circle cx="0" cy="0" r="22" fill={Art.fill.shade} stroke="#ffd990" strokeWidth="2" />{pic('bone', 0, -2, 28)}
    </g>;
  };

  const bowl = (x, kind) => {
    const fill = kind === 'food' ? (kibble && !fed ? 1 : 0) : Math.min(1, liveWater);
    return <g transform={`translate(${x} 414)`} style={{ pointerEvents: 'none' }}>
      <ellipse cx="4" cy="15" rx="50" ry="9" fill="#020617" opacity="0.55" filter={Art.filter.soft} />
      {kind === 'water' && liveWater > 1 && <ellipse cx="30" cy="16" rx="40" ry="8" fill="#38bdf8" opacity="0.8" />}
      <path d="M -44 -14 Q -40 14 -28 14 H 28 Q 40 14 44 -14 Z" fill={kind === 'food' ? '#ef4444' : '#3b82f6'} />
      <path d="M -44 -14 Q -40 14 -28 14 H 28 Q 40 14 44 -14 Z" fill={Art.fill.cylinder} /><path d="M -34 -2 Q -31 8 -26 9" stroke="#fff" strokeOpacity="0.7" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <ellipse cx="0" cy="-14" rx="44" ry="10" fill={kind === 'food' ? '#7f1d1d' : '#1e3a8a'} stroke={kind === 'food' ? '#ffa3a3' : '#a3c6ff'} strokeWidth="2.5" /><path d="M -38 -14 Q 0 -25 38 -14" stroke="#020617" strokeOpacity="0.4" strokeWidth="4" fill="none" />
      {fill > 0.02 && (kind === 'food'
        ? <g>{Array.from({ length: 14 }, (_, k) => <circle key={k} cx={-32 + (k % 7) * 10.5} cy={-16 - Math.floor(k / 7) * 5 + (k % 2) * 2} r="5" fill={k % 3 ? '#a86a2a' : '#8a4f1c'} stroke="#e0ab6c" strokeWidth="0.8" />)}</g>
        : <ellipse cx="0" cy={-14 + 6 * (1 - fill)} rx={40 * (0.6 + 0.4 * fill)} ry={8 * (0.6 + 0.4 * fill)} fill={Art.fill.water} stroke="#c9ecff" strokeWidth="1.2" />)}
      {kind === 'food' && fed && <g>{[-18, 4, 20].map(cx => <circle key={cx} cx={cx} cy="-15" r="3.5" fill="#a86a2a" stroke="#e0ab6c" strokeWidth="0.8" />)}</g>}
    </g>;
  };

  const tap = () => <g {...hold.bind('tap')} aria-label="water tap">
    <rect x="44" y="222" width="110" height="88" fill="transparent" />
    <g style={{ pointerEvents: 'none' }}>
      <rect x="52" y="246" width="34" height="22" rx="6" fill={Art.fill.metal} stroke="#eef4fb" strokeWidth="1.2" /><ellipse cx="54" cy="257" rx="7" ry="18" fill={Art.fill.metal} stroke="#eef4fb" strokeWidth="1.2" />
      <path d="M 82 252 H 112 Q 124 252 124 266 V 280" fill="none" stroke="#64748b" strokeWidth="16" strokeLinecap="round" />
      <path d="M 82 252 H 112 Q 124 252 124 266 V 280" fill="none" stroke="#aebdd0" strokeWidth="11" strokeLinecap="round" /><path d="M 84 248 H 112 Q 126 249 127 264 V 276" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" strokeLinecap="round" /><rect x="114" y="278" width="20" height="8" rx="3" fill={Art.fill.metal} />
      <g style={{ transform: `rotate(${pouring ? 90 : 0}deg)`, transformOrigin: '100px 240px', transition: 'transform .25s' }}>
        <rect x="96" y="226" width="8" height="20" fill={Art.fill.metal} />
        <ellipse cx="100" cy="226" rx="22" ry="7" fill="#d92f2f" /><ellipse cx="100" cy="226" rx="22" ry="7" fill={Art.fill.shade} stroke="#ff9c9c" strokeWidth="1.5" />
      </g>
      {pouring && <g>{Array.from({ length: 7 }, (_, k) => <circle key={k} className="pnDrop" cx={124 + ((k % 3) - 1) * 3} cy="288" r="4" fill="#7dd3fc" style={{ animationDelay: `${(k * 0.08).toFixed(2)}s` }} />)}</g>}
    </g>
  </g>;

  const flakes = weather === 'snow' ? Array.from({ length: 28 }, (_, k) => ({ x: (k * 97) % W, d: (k * 0.37) % 4, r: 3 + (k % 3) })) : [];
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="pnHot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a2413" stopOpacity="0.92" /><stop offset="1" stopColor="#e07a24" stopOpacity="0.62" /></linearGradient>
          <clipPath id="pnView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <style>{`.pnShiver{animation:pnShiver .12s linear infinite alternate}@keyframes pnShiver{from{transform:translateX(-2.5px)}to{transform:translateX(2.5px)}}
.pnPant{transform-box:fill-box;transform-origin:50% 0;animation:pnPant .3s ease-in-out infinite alternate}@keyframes pnPant{to{transform:scaleY(1.35)}}
.pnRumble{animation:pnRumble .8s ease-in-out infinite alternate}@keyframes pnRumble{from{opacity:.2}to{opacity:1}}
.pnBreath{animation:pnBreath 1.6s ease-out infinite}@keyframes pnBreath{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(-18px,-14px)}}
.pnWag{transform-box:fill-box;transform-origin:0 100%;animation:pnWag .25s ease-in-out infinite alternate}@keyframes pnWag{to{transform:rotate(26deg)}}
.pnDrop{animation:pnDrop .5s linear infinite}@keyframes pnDrop{from{transform:translateY(0);opacity:1}to{transform:translateY(112px);opacity:.5}}
.pnSnow{animation:pnSnow 6s linear infinite}@keyframes pnSnow{from{transform:translateY(-40px)}to{transform:translateY(480px)}}
.pnHeat{animation:pnHeat 2s ease-in-out infinite alternate}@keyframes pnHeat{to{transform:translateY(-8px);opacity:.25}}`}</style>
        <Art.Scene w={W} h={H} place={weather === 'snow' ? 'snow' : 'meadow'} ground={344} sun={weather === 'mild' ? { x: 590, y: 70 } : false} clouds={weather === 'mild' ? 1 : 0} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }} clipPath="url(#pnView)">
          {weather === 'hot' && <g><rect width={W} height="346" fill="url(#pnHot)" /><Art.Glow x={590} y={70} r={190} color="#ffb347" /><Art.Sun x={590} y={70} r={48} /><path d={`M 0 344 H ${W} V ${H} H 0 Z`} fill="#8a6a1c" opacity="0.55" /></g>}
          {weather === 'snow' && <g style={{ filter: 'brightness(0.82)' }}><Art.Cloud x={466} y={46} s={1.15} drift={false} /><Art.Cloud x={250} y={40} s={0.85} drift={false} /><Art.Cloud x={610} y={64} s={0.8} drift={false} /></g>}
          {/* fence */}<Art.Fence x={164} y={350} w={520} h={104} />
          {weather === 'snow' && Array.from({ length: 12 }, (_, k) => <ellipse key={k} cx={184 + k * 44} cy={350 - 66} rx="21" ry="4" fill="#fff" opacity="0.9" />)}
          {/* the house wall with the tap */}
          <rect x="0" y="122" width="168" height="240" fill="#8a3040" />{Array.from({ length: 11 }, (_, k) => <g key={k}><path d={`M 0 ${142 + k * 21} H 168`} stroke="#3f0f19" strokeWidth="3" /><path d={`M 0 ${145 + k * 21} H 168`} stroke="#e08a97" strokeOpacity="0.45" strokeWidth="1.5" /></g>)}
          <rect x="0" y="122" width="168" height="240" fill={Art.fill.cylinder} opacity="0.45" /><rect x="0" y="126" width="168" height="16" fill="#020617" opacity="0.35" />{wood(158, 126, 12, 236, '#d9c7ae')}
          {pic('window', 64, 172, 74)}
          <path d="M -6 128 L 84 80 L 178 128 Z" fill="#7a1f1f" />{[92, 104, 116].map(y => <path key={y} d={`M ${84 - (y - 80) * 1.85} ${y} H ${84 + (y - 80) * 1.9}`} stroke="#3a0d0d" strokeWidth="2.5" strokeDasharray="17 3" />)}<path d="M -6 128 L 84 80 L 178 128 Z" fill={Art.fill.shade} stroke="#d98a8a" strokeWidth="1.8" strokeLinejoin="round" />
          {weather === 'snow' && <path d="M -6 126 L 84 76 L 178 126 Q 168 130 158 122 L 84 90 L 6 126 Z" fill="#f1f6ff" />}
          <ellipse cx="92" cy="362" rx="100" ry="10" fill="#020617" opacity="0.4" filter={Art.filter.soft} />
          {weather === 'snow' && <g><ellipse cx="80" cy="362" rx="110" ry="11" fill="#e6eefb" /><ellipse cx="80" cy="362" rx="110" ry="11" fill={Art.fill.shade} opacity="0.6" /><ellipse cx="440" cy="354" rx="210" ry="8" fill="#e6eefb" opacity="0.8" /></g>}
          {weather === 'hot' && <g className="pnHeat" stroke="#fff7ed" strokeWidth="3" fill="none" opacity="0.6">{[220, 340, 470].map(x => <path key={x} d={`M ${x} 330 q 8 -10 0 -20 q -8 -10 0 -20`} />)}</g>}
          {/* the kennel */}
          <ellipse cx="594" cy="430" rx="96" ry="12" fill="#020617" opacity="0.6" filter={Art.filter.soft} />
          {Array.from({ length: 6 }, (_, k) => wood(510 + k * 25.33, 282, 25.4, 146, k % 2 ? '#7a4b25' : '#855329'))}{[[520, 300], [650, 330], [534, 392], [646, 404]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="2" fill="#2a1609" />)}
          <path d="M 510 282 H 662 V 306 L 586 262 L 510 306 Z" fill="#020617" opacity="0.4" />
          <path d="M 542 428 V 350 Q 586 304 630 350 V 428 Z" fill="#b0743a" /><path d="M 542 428 V 350 Q 586 304 630 350 V 428 Z" fill={Art.fill.shade} />
          <path d="M 548 428 V 352 Q 586 312 624 352 V 428 Z" fill="#1c130d" /><path d="M 548 428 V 352 Q 556 342 566 336 V 416 Z" fill="#4a2d17" /><path d="M 548 428 L 566 416 H 624 V 428 Z" fill="#5a3a20" />
          <path d="M 496 292 L 586 220 L 676 292 Z" fill="#1c4bb8" />{[242, 260, 278].map(y => <path key={y} d={`M ${586 - (y - 220) * 1.24} ${y} H ${586 + (y - 220) * 1.24}`} stroke="#0d2766" strokeWidth="3" strokeDasharray="19 3" />)}<path d="M 496 292 L 586 220 L 676 292 Z" fill={Art.fill.shade} stroke="#8fb0ff" strokeWidth="2" strokeLinejoin="round" />
          {weather === 'snow' && <path d="M 494 292 L 586 214 L 678 292 Q 668 298 656 288 Q 640 280 628 268 L 586 236 L 544 268 Q 530 282 516 288 Q 504 298 494 292 Z" fill="#f1f6ff" />}
          <rect x="556" y="294" width="60" height="24" rx="6" fill="#6b3413" /><rect x="556" y="294" width="60" height="24" rx="6" fill={Art.fill.shade} stroke="#fff0cf" strokeWidth="1.5" />{pic('bone', 586, 305, 33)}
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
        </Art.Scene>
      </svg>
    </Panel>
  );
}
