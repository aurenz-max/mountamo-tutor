function Display({ params, lumina }) {
  // Tadpole to Frog (kindergarten, grade 1): a pond seen from the side, with green weed that grows on the stones, open
  // water, and a mossy log on the bank. The child taps the sun to let time go by and drags the animal to a place. Each time
  // the world follows a frog's life: eggs hatch into a tadpole; a tadpole at the weed eats and grows, first bigger, then its
  // back legs, then its front legs (in open water it finds no food and stays as it is; on the bank it wriggles back into the
  // water); a froglet with four legs climbs out on the log and its tail goes (under water it keeps its tail and comes up for
  // air); a frog lays its eggs in water (on the log it only catches flies). A life cycle in two homes, water and land.
  // params.start: 'eggs' | 'tadpole' | 'frog'. params.grown: 0-2 for a tadpole (tiny, big, back legs).
  // params.at: 'weed' | 'open' | 'log'. params.want: 'legs' (back legs) | 'frog' | 'eggs' (eggs laid in water).
  // params.say: true asks what goes away as it becomes a frog.
  const W = 680, H = 460, TOP = 186;
  const PLACES = ['weed', 'open', 'log'];
  const start = ['eggs', 'tadpole', 'frog'].includes(params.start) ? params.start : 'tadpole';
  const want = ['legs', 'frog', 'eggs'].includes(params.want) ? params.want : 'legs';
  const [life, setLife] = useState(() => ({
    stage: start, grown: Math.max(0, Math.min(2, Number(params.grown) || 0)), times: 0, eaten: 0, laid: null, flies: 0, air: 0, back: 0,
  }));
  const svgRef = useRef(null);
  const ZONES = { weed: { x: 14, y: 250, w: 216, h: 200 }, open: { x: 240, y: 200, w: 190, h: 236 }, log: { x: 468, y: 84, w: 206, h: 160 } };
  const startAt = PLACES.includes(params.at) ? params.at : 'weed';
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 40, start: { it: startAt } });
  const at = dnd.at.it || startAt;
  const [nightKey, setNightKey] = useState(0);

  // A tadpole breathes under water, so it does not stay on the bank: it wriggles back in by itself.
  useEffect(() => {
    if (life.stage !== 'tadpole' || at !== 'log') return undefined;
    const t = setTimeout(() => { dnd.move('it', 'open'); playSound('splash', { loud: 0.4 }); setLife(l => Object.assign({}, l, { back: l.back + 1 })); }, 900);
    return () => clearTimeout(t);
  }, [at, life.stage]);

  const later = () => {
    setNightKey(k => k + 1);
    playSound('chime', { loud: 0.4 });
    setLife(l => {
      const n = Object.assign({}, l, { times: l.times + 1 });
      if (l.stage === 'eggs') { n.stage = 'tadpole'; n.grown = 0; }
      else if (l.stage === 'tadpole') {
        if (at === 'weed') { n.eaten = l.eaten + 1; if (l.grown < 2) n.grown = l.grown + 1; else n.stage = 'froglet'; }
      } else if (l.stage === 'froglet') {
        if (at === 'log') n.stage = 'frog'; else n.air = l.air + 1;
      } else if (at === 'log') n.flies = l.flies + 1;
      else n.laid = at;
      return n;
    });
  };
  const canMove = life.stage !== 'eggs';

  useEffect(() => {
    if (params.say) lumina.answer('tail', [{ says: 'legs', because: 'thinks the new legs go away again' }, { says: 'eyes', because: 'thinks every part of the tadpole is swapped for a new one' }], ['legs', 'tail', 'eyes']);
  }, []);

  const goal = want === 'legs' ? life.stage === 'froglet' || life.stage === 'frog' || (life.stage === 'tadpole' && life.grown >= 2)
    : want === 'frog' ? life.stage === 'frog'
    : !!life.laid;
  const WHERE = { weed: 'under water at the green weed', open: 'in the open water', log: 'on the log, out of the water' };
  useEffect(() => {
    lumina.goal(goal);
    lumina.scene({
      timesTheSunWasTapped: life.times,
      it: life.stage === 'eggs' ? 'frog eggs in clear jelly, under water at the green weed'
        : life.stage === 'tadpole' ? `a ${['tiny tadpole with a tail and no legs', 'bigger tadpole with a tail and no legs', 'tadpole with a tail and two back legs'][life.grown]}, ${WHERE[at]}`
        : life.stage === 'froglet' ? `a froglet with four legs and a tail, ${WHERE[at]}`
        : `a frog with four legs and no tail, ${WHERE[at]}`,
      weedMealsEaten: life.eaten,
      timesTheTadpoleWriggledBackIntoTheWater: life.back,
      timesTheFrogletCameUpForAir: life.air,
      fliesTheFrogCaught: life.flies,
      newEggs: life.laid ? 'in the water' : 'none',
    });
  }, [life, at]);

  // What comes in or out of the water splashes, whichever way it goes.
  const [wet, setWet] = useState(0);
  const was = useRef(at);
  useEffect(() => {
    if ((was.current === 'log') !== (at === 'log')) { setWet(k => k + 1); if (!(life.stage === 'tadpole' && at === 'open')) playSound('splash', { loud: 0.35 }); }
    was.current = at;
  }, [at]);

  const REST = { weed: { x: 166, y: 316 }, open: { x: 330, y: 302 }, log: { x: 566, y: 122 } };
  const LOOK = {
    eggs: ['frog-eggs', 138], tadpole: [life.grown === 2 ? 'tadpole-legs' : 'tadpole', [92, 132, 158][life.grown]],
    froglet: ['froglet', 156], frog: ['frog', 150],
  };
  // A tadpole swims with its tail: the drawing is cut into strips, and a wave runs down them that grows toward the tail.
  const STRIPS = 26;
  const swimmer = (thing, size) => {
    const x0 = -0.68 * size, each = (1.36 * size) / STRIPS;
    return Array.from({ length: STRIPS }, (_, k) => { const u = k / (STRIPS - 1); return (
      <g key={k} className="flSwim" style={{ '--a': (0.075 * size * Math.max(0, u - 0.36) ** 1.3 * 1.7).toFixed(2) + 'px', animationDelay: (-1.3 + u * 0.62).toFixed(3) + 's' }}>
        <clipPath id={'flCut' + k}><rect x={x0 + k * each - 0.4} y={-size} width={each + 0.8} height={size * 2} /></clipPath>
        <g clipPath={`url(#flCut${k})`}><Drawn thing={thing} x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize={size}> </Drawn></g>
      </g>); });
  };
  const bubbles = (key, x, y) => <g key={key}>{[[0, 5, 0], [13, 3.5, 0.18], [-9, 4, 0.34], [6, 6, 0.55], [-3, 3, 0.75]].map(([dx, r, wait], k) => <circle key={k} className="flRise" style={{ animationDelay: wait + 's' }} cx={x + dx} cy={y} r={r} fill="#fff" fillOpacity="0.14" stroke="#d6f6ff" strokeWidth="1.6" />)}</g>;
  // A frog breathes air, so in the water it floats with its eyes out; so does a froglet once it has come up.
  const swims = at !== 'log' && (life.stage === 'frog' || (life.stage === 'froglet' && life.air > 0));
  const animal = () => {
    const home = swims ? { x: REST[at].x, y: TOP + 26 } : REST[at];
    const held = canMove && dnd.dragging, p = canMove ? dnd.pos('it', home) : home, [thing, size] = LOOK[life.stage], look = thing + size;
    const props = canMove ? dnd.item('it') : { id: 'it' }, dry = at === 'log' && !held;
    return <g {...props} aria-label={life.stage} style={{ ...(props.style || {}), transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .45s cubic-bezier(.3,.7,.4,1)' }}>
      <rect x="-86" y="-56" width="172" height="112" fill="transparent" />
      {dnd.held === 'it' && <ellipse rx={size * 0.74} ry={size * 0.5} fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeDasharray="7 8" opacity="0.75" style={{ pointerEvents: 'none' }} />}
      <g style={{ pointerEvents: 'none' }}>
        <Art.Bounce play={life.times + wet} kind={dry ? 'hop' : 'squash'}><Art.Float amp={dry ? 0 : 7} s={2.8}>
          <g key={look} className={life.times ? 'flGrow' : undefined}>
            {life.stage === 'tadpole' ? swimmer(thing, size) : <Drawn thing={thing} x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize={size}> </Drawn>}
          </g>
        </Art.Float></Art.Bounce>
      </g>
    </g>;
  };

  // The water weed. Each meal leaves one plant bitten down to its stalks, so what made the tadpole grow stays on screen.
  const WEED = [[98, 440, 176, 'one'], [44, 446, 222, 'two'], [206, 444, 196, 'three']];
  const plant = ([x, y, tall, name], k) => life.eaten > k
    ? <g key={name}><Art.Prop kind="bitten-weed" x={x} y={y} h={52} />{Array.from({ length: 7 }, (_, i) => <ellipse key={i} className="flBit" style={{ '--x': (i * 23) % 50 - 25 + 'px', animationDelay: i * 0.05 + 's' }} cx={x + (i % 4) * 12 - 18} cy={y - 60 - (i % 3) * 26} rx="6" ry="2.6" fill="#57b445" stroke="#a7f3a0" strokeWidth="1" />)}</g>
    : <Art.Sway key={name} deg={1.6} s={3.4 + k * 0.5}><Art.Prop kind="weed" x={x} y={y} h={tall} /></Art.Sway>;
  // The frog on the log flicks its tongue at a fly each time; the next fly comes along after it.
  const FLIES = [[434, 84], [500, 34]], caught = life.flies ? (life.flies - 1) % 2 : -1, mouth = { x: REST.log.x - 78, y: REST.log.y - 14 };
  const pond = `M 0 ${TOP} H 446 C 452 236 474 262 462 306 C 450 352 408 372 392 412 C 384 434 372 446 356 ${H} H 0 Z`;
  const shore = `M 446 ${TOP} C 452 236 474 262 462 306 C 450 352 408 372 392 412 C 384 434 372 446 356 ${H}`;
  const light = (zone) => dnd.hover === zone;

  return (
    <Panel title="Frog Pond" caption="Tap the sun to let time go by. Drag the animal to a place.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none', borderRadius: 14 }}>
        <Art.Defs />
        <defs>
          <linearGradient id="flSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1d45" /><stop offset="0.6" stopColor="#164a86" /><stop offset="1" stopColor="#3b86b4" /></linearGradient>
          <linearGradient id="flWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a6f8c" /><stop offset="0.3" stopColor="#0f466b" /><stop offset="1" stopColor="#081a35" /></linearGradient>
          <linearGradient id="flEarth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#33291f" /><stop offset="0.45" stopColor="#1e1a1c" /><stop offset="1" stopColor="#101522" /></linearGradient>
          <linearGradient id="flBed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a412f" /><stop offset="1" stopColor="#161a22" /></linearGradient>
          <linearGradient id="flTurf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f7a40" /><stop offset="1" stopColor="#143a29" /></linearGradient>
          <linearGradient id="flRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9f7ff" stopOpacity="0.17" /><stop offset="1" stopColor="#d9f7ff" stopOpacity="0" /></linearGradient>
          <radialGradient id="flSun"><stop offset="0" stopColor="#fef3c7" stopOpacity="0.75" /><stop offset="0.45" stopColor="#fbbf24" stopOpacity="0.2" /><stop offset="1" stopColor="#fbbf24" stopOpacity="0" /></radialGradient>
          <radialGradient id="flHere"><stop offset="0" stopColor="#e0f7ff" stopOpacity="0.3" /><stop offset="1" stopColor="#e0f7ff" stopOpacity="0" /></radialGradient>
          <clipPath id="flPond"><path d={pond} /></clipPath>
        </defs>
        <style>{`.flNight{animation:flNight 1s ease-in-out forwards;opacity:0}@keyframes flNight{0%{opacity:0}30%,60%{opacity:.86}100%{opacity:0}}
.flMoon{animation:flMoon 1s ease-in-out forwards}@keyframes flMoon{from{transform:translate(-90px,70px)}to{transform:translate(90px,20px)}}
.flGrow{transform-box:fill-box;transform-origin:50% 50%;animation:flGrow 1s ease-out}@keyframes flGrow{0%,35%{transform:scale(.72);filter:brightness(2.4)}70%{transform:scale(1.07);filter:brightness(1.5)}100%{transform:scale(1);filter:brightness(1)}}
.flSwim{animation:flSwim 1.3s ease-in-out infinite}@keyframes flSwim{0%,100%{transform:translateY(calc(var(--a) * -1))}50%{transform:translateY(var(--a))}}
.flRise{opacity:0;animation:flRise 1.7s ease-in forwards}@keyframes flRise{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(8px,-120px)}}
.flBit{opacity:0;animation:flBit 1.6s ease-out forwards}@keyframes flBit{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(var(--x),-46px)}}
.flFly{animation:flFly 3.4s ease-in-out infinite alternate}@keyframes flFly{0%{transform:translate(0,0)}35%{transform:translate(-14px,9px)}70%{transform:translate(12px,-7px)}100%{transform:translate(-8px,10px)}}
.flGone{animation:flGone 2.6s linear}@keyframes flGone{0%,32%{opacity:1}36%,84%{opacity:0}100%{opacity:1}}
.flTongue{stroke-dasharray:1;stroke-dashoffset:1;animation:flTongue .42s ease-in-out .7s}@keyframes flTongue{50%{stroke-dashoffset:0}100%{stroke-dashoffset:1}}
.flAway{opacity:0;animation:flAway 2.6s ease-in .5s}@keyframes flAway{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}80%{opacity:.8}100%{opacity:0;transform:translate(var(--x),var(--y))}}
.flWave{animation:flWave 4s ease-in-out infinite alternate}@keyframes flWave{to{transform:translateX(-22px)}}
@media (prefers-reduced-motion:reduce){.flSwim,.flFly,.flWave,.flRise,.flBit,.flAway{animation:none}}`}</style>
        <g style={{ pointerEvents: 'none' }}>
          {/* a quiet day: a deep sky, the far shore in shadow, and reeds behind the bank */}
          <rect width={W} height={TOP + 20} fill="url(#flSky)" />
          <path d={`M 0 ${TOP + 4} V 158 Q 40 138 78 152 Q 104 134 146 150 Q 190 132 226 153 Q 262 142 300 156 Q 344 140 384 155 Q 430 138 474 152 Q 520 136 570 150 Q 624 134 ${W} 150 V ${TOP + 4} Z`} fill="#123556" stroke="#5fa3c9" strokeOpacity="0.45" strokeWidth="1.6" />
          <g style={{ filter: 'brightness(.72) saturate(.8)' }}><Art.Sway deg={1.2} s={4.6}><Art.Prop kind="reeds" x={474} y={TOP + 14} h={138} /></Art.Sway><Art.Sway deg={1.2} s={5.2}><Art.Prop kind="reeds" x={654} y={TOP + 16} h={158} /></Art.Sway></g>
          {/* the bank, cut open so the pond shows from the side */}
          <path d={`${shore} H ${W} V ${TOP - 2} Q 560 ${TOP - 8} 446 ${TOP} Z`} fill="url(#flEarth)" />
          {[[516, 318, 15, 8], [600, 356, 21, 11], [474, 402, 17, 9], [642, 306, 11, 6], [566, 428, 13, 7]].map(([x, y, a, b]) => <ellipse key={x} cx={x} cy={y} rx={a} ry={b} fill="#2b2a31" stroke="#8e8a86" strokeOpacity="0.28" strokeWidth="1.4" />)}
          <path d={`M 446 ${TOP} Q 560 ${TOP - 10} ${W} ${TOP - 4} V ${TOP + 50} H 456 Q 454 ${TOP + 12} 446 ${TOP} Z`} fill="url(#flTurf)" stroke="#7ee787" strokeOpacity="0.75" strokeWidth="1.8" strokeLinejoin="round" />
          {/* the pond */}
          <path d={pond} fill="url(#flWater)" />
          <g clipPath="url(#flPond)">
            {[[34, 34, 60], [132, 58, 96], [268, 40, 120], [366, 26, 130]].map(([x, w, lean]) => <path key={x} d={`M ${x} ${TOP} h ${w} l ${lean + 26} 260 h ${-w - 52} Z`} fill="url(#flRay)" />)}
            <path d={`M 0 432 Q 60 418 130 430 T 270 436 T 420 438 V ${H} H 0 Z`} fill="url(#flBed)" stroke="#c9b27a" strokeOpacity="0.45" strokeWidth="1.6" />
            <g style={{ filter: 'brightness(.8)' }}><Art.Rock x={262} y={450} s={0.52} /><Art.Rock x={306} y={455} s={0.32} /><Art.Rock x={150} y={454} s={0.46} /></g>
            {light('weed') && <ellipse cx="122" cy="350" rx="130" ry="110" fill="url(#flHere)" />}{light('open') && <ellipse cx="334" cy="312" rx="130" ry="110" fill="url(#flHere)" />}
            <g style={{ filter: 'brightness(.78) saturate(.85)' }}>{WEED.map(plant)}</g>
            {[[232, 2.6, 0], [352, 3.4, 2.4], [60, 3, 4.6]].map(([x, r, wait]) => <circle key={x} className="lxaBubble" style={{ animationDelay: -wait + 's' }} cx={x} cy={440} r={r} fill="#fff" fillOpacity="0.12" stroke="#d6f6ff" strokeWidth="1.4" />)}
            <path d={`M -30 ${TOP} H 480 V ${TOP + 12} ${Array.from({ length: 9 }, (_, i) => `q -14 ${i % 2 ? 8 : 4} -28 0 t -28 0`).join(' ')} Z`} className="flWave" fill="#8be9fd" opacity="0.22" />
          </g>
          <path d={shore} fill="none" stroke="#c49a6c" strokeOpacity="0.5" strokeWidth="2" />
          <path d={`M 0 ${TOP} H 447`} stroke="#8be9fd" strokeOpacity="0.18" strokeWidth="9" /><path d={`M 0 ${TOP} H 447`} stroke="#b9f3ff" strokeWidth="2.4" />
          {/* the log on the bank */}
          {light('log') && <ellipse cx="562" cy="150" rx="140" ry="100" fill="url(#flHere)" />}
          <g transform="rotate(9 574 196)"><Drawn thing="log" x={574} y={186} textAnchor="middle" dominantBaseline="middle" fontSize="160"> </Drawn></g>
          <path d={`M 446 ${TOP + 22} Q 480 ${TOP + 30} 510 ${TOP + 42} Q 566 ${TOP + 60} ${W} ${TOP + 34} V ${TOP + 74} Q 640 ${TOP + 86} 610 ${TOP + 78} T 552 ${TOP + 86} T 500 ${TOP + 80} T 463 ${TOP + 66} Q 454 ${TOP + 44} 446 ${TOP + 22} Z`} fill="url(#flTurf)" stroke="#7ee787" strokeOpacity="0.6" strokeWidth="1.6" strokeLinejoin="round" />
          <g style={{ filter: 'brightness(.8)' }}>{[[480, 240, 20], [532, 258, 24], [606, 258, 26], [660, 242, 22]].map(([x, y, h]) => <Art.Prop key={x} kind="tuft" x={x} y={y} h={h} />)}</g>
          {FLIES.map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><g key={caught === k ? 'c' + life.flies : 'f'} className={caught === k ? 'flGone' : undefined}><g className="flFly" style={{ animationDelay: `${-k * 1.3}s` }}><Drawn thing="fly" lift x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize="27"> </Drawn></g></g></g>)}
          {life.laid && <g className="flGrow"><Drawn thing="frog-eggs" x={life.laid === 'open' ? 318 : 176} y={344} textAnchor="middle" dominantBaseline="middle" fontSize="116"> </Drawn></g>}
          {start === 'eggs' && life.times === 1 && [[-150, -60], [170, -90], [230, 30], [120, 60], [-140, 50]].map(([x, y], k) => <g key={k} className="flAway" style={{ '--x': x + 'px', '--y': y + 'px', animationDelay: 0.5 + k * 0.1 + 's' }}><g transform={`translate(${166 + k * 8} ${316 + (k % 3) * 14}) scale(${x > 0 ? -1 : 1} 1)`}><Drawn thing="tadpole" x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize="44"> </Drawn></g></g>)}
        </g>
        {PLACES.map(z => <rect key={z} {...dnd.zone(z)} x={ZONES[z].x} y={ZONES[z].y} width={ZONES[z].w} height={ZONES[z].h} fill="transparent" />)}
        {/* the sun: tap it and time goes by */}
        <g style={{ pointerEvents: 'none' }}><circle cx="76" cy="72" r="74" fill="url(#flSun)" /><Art.Sun x={76} y={72} r={34} /></g>
        <circle id="sun" onClick={later} cx="76" cy="72" r="56" fill="transparent" style={{ cursor: 'pointer' }} aria-label="sun" />
        {caught >= 0 && at === 'log' && <path key={'t' + life.flies} className="flTongue" pathLength="1" d={`M ${mouth.x} ${mouth.y} Q ${(mouth.x + FLIES[caught][0]) / 2 - 20} ${mouth.y - 10} ${FLIES[caught][0]} ${FLIES[caught][1]}`} fill="none" stroke="#fb7185" strokeWidth="5" strokeLinecap="round" style={{ pointerEvents: 'none' }} />}
        {animal()}
        {swims && !dnd.dragging && <path d={`M ${REST[at].x - 96} ${TOP} q 24 -5 48 0 t 48 0 t 48 0 t 48 0`} fill="none" stroke="#b9f3ff" strokeWidth="2.4" strokeOpacity="0.9" style={{ pointerEvents: 'none' }} />}
        <g style={{ pointerEvents: 'none' }}>
          {at !== 'log' && life.times > 0 && bubbles('b' + life.times, REST[at].x - 60, (swims ? TOP + 60 : REST[at].y) - 30)}
          <Art.Burst x={424} y={TOP + 2} kind="splash" play={wet} size={1.2} />
          <Art.Burst x={REST[at].x} y={TOP + 6} kind="splash" play={life.air} size={0.8} />
        </g>
        {nightKey > 0 && <g key={nightKey} className="flNight" style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} rx="14" fill="#070d22" />
          <g className="flMoon"><Art.Moon x={340} y={64} r={26} /></g>
          {[[200, 50], [250, 118], [470, 40], [520, 120], [120, 140], [610, 70]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2" fill="#fff" />)}
        </g>}
      </svg>
    </Panel>
  );
}
