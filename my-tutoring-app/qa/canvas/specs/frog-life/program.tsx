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

  const REST = { weed: { x: 128, y: 330 }, open: { x: 334, y: 300 }, log: { x: 562, y: 168 } };
  const LOOK = {
    eggs: ['frog-eggs', 92], tadpole: [life.grown === 2 ? 'tadpole-legs' : 'tadpole', [62, 98, 118][life.grown]],
    froglet: ['froglet', 116], frog: ['frog', 118],
  };
  const animal = () => {
    const swims = life.stage === 'froglet' && at !== 'log' && life.air > 0;
    const home = swims ? { x: REST[at].x, y: TOP + 34 } : REST[at];
    const p = canMove ? dnd.pos('it', home) : home, held = dnd.held === 'it', [thing, size] = LOOK[life.stage];
    const props = canMove ? dnd.item('it') : { id: 'it' };
    return <g {...props} transform={`translate(${p.x} ${p.y}) scale(${held ? 1.1 : 1})`} aria-label={life.stage}>
      <rect x="-72" y="-52" width="144" height="104" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        {at === 'log' && !held && canMove && <Art.Shadow x={0} y={40} w={52} />}
        <Art.Bounce play={life.times} kind="squash"><Art.Float amp={at === 'log' ? 0 : 6} s={2.6}><Drawn key={thing} thing={thing} x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize={size}> </Drawn></Art.Float></Art.Bounce>
      </g>
    </g>;
  };

  // The weed on the stones. Each meal leaves one tuft bitten short, so what made the tadpole grow stays on screen.
  const TUFTS = [[40, 432, 96], [72, 440, 124], [186, 440, 118], [214, 434, 88], [104, 444, 74], [156, 446, 78]];
  const tuft = ([x, y, tall], k) => {
    const h = life.eaten > k ? tall * 0.3 : tall;
    return <Art.Sway key={k} deg={3} s={3 + k * 0.3}><g fill="none" strokeLinecap="round">
      {[-10, 0, 10].map((dx, i) => { const d = `M ${x + dx * 0.4} ${y} q ${-10 + i * 6} ${-h * 0.3} ${dx * 0.5} ${-h * 0.55} t ${dx * 0.6} ${-h * (0.45 - i % 2 * 0.1)}`; return <g key={i}><path d={d} stroke="#7ee787" strokeWidth="10" opacity="0.45" /><path d={d} stroke={i === 1 ? '#3fa34d' : '#2c7d3b'} strokeWidth="7" /></g>; })}
    </g></Art.Sway>;
  };
  const pond = `M 0 ${TOP} H 452 C 452 250 470 300 452 340 C 436 390 462 430 470 ${H} H 0 Z`;

  return (
    <Panel title="Frog Pond" caption="Tap the sun to let time go by. Drag the animal to a place.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="flWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b86a8" /><stop offset="0.35" stopColor="#10567f" /><stop offset="1" stopColor="#0a2a4e" /></linearGradient>
          <linearGradient id="flEarth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b3d22" /><stop offset="1" stopColor="#2a1a10" /></linearGradient>
          <radialGradient id="flSun"><stop offset="0" stopColor="#fefce8" stopOpacity="0.95" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <clipPath id="flPond"><path d={pond} /></clipPath>
        </defs>
        <style>{`.flNight{animation:flNight 1s ease-in-out forwards;opacity:0}@keyframes flNight{0%{opacity:0}45%{opacity:.75}100%{opacity:0}}
.flFly{animation:flFly 3.2s ease-in-out infinite alternate}@keyframes flFly{0%{transform:translate(0,0)}35%{transform:translate(-26px,12px)}70%{transform:translate(12px,-8px)}100%{transform:translate(-12px,16px)}}
.flWave{animation:flWave 4s ease-in-out infinite alternate}@keyframes flWave{to{transform:translateX(-26px)}}`}</style>
        <Art.Scene w={W} h={H} place="meadow" ground={TOP - 8} sun={false} clouds={1} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the bank, cut open so the pond shows from the side */}
          <path d={`M 440 ${TOP + 4} Q 540 ${TOP + 4} ${W} ${TOP + 16} V ${H} H 440 Z`} fill="url(#flEarth)" />
          {[[540, 300, 0.7], [620, 350, 0.9], [510, 410, 0.6], [640, 430, 0.6]].map(([x, y, s]) => <Art.Rock key={x} x={x} y={y} s={s} color="#8b7a68" />)}
          <path d={`M 440 ${TOP + 4} Q 540 ${TOP + 2} ${W} ${TOP + 14} V ${TOP + 40} Q 560 ${TOP + 26} 452 ${TOP + 34} Z`} fill="#2f7d3a" stroke="#7ee787" strokeWidth="1.6" />
          <Art.Grass x={468} y={TOP + 22} w={210} seed={6} />
          {/* the pond */}
          <path d={pond} fill="url(#flWater)" />
          <g clipPath="url(#flPond)">
            {[[70, 40], [210, 60], [340, 44]].map(([x, w]) => <path key={x} d={`M ${x} ${TOP} h ${w} l 70 280 h ${-w - 50} Z`} fill="#a5e8f7" opacity="0.07" />)}
            <path d={`M 0 436 Q 120 420 240 440 T 480 432 V ${H} H 0 Z`} fill="#4b3b27" stroke="#c9a56b" strokeOpacity="0.6" strokeWidth="1.6" />
            {[[58, 446, 0.8], [130, 452, 1], [200, 448, 0.8], [330, 456, 0.5]].map(([x, y, s]) => <Art.Rock key={x} x={x} y={y} s={s} color="#7d8a94" />)}
            {TUFTS.map(tuft)}
            <g className="flWave">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 60 - 10} ${TOP + 10 + (i % 3) * 7} q 14 -7 28 0`} stroke="#bff3ff" strokeWidth="2" fill="none" opacity="0.5" />)}</g>
          </g>
          <path d={`M 0 ${TOP} H 452`} stroke="#8be9fd" strokeWidth="3" opacity="0.85" />
          {/* the log on the bank */}
          <Art.Shadow x={566} y={226} w={92} />
          <rect x="486" y="196" width="160" height="32" rx="15" fill="#6b4423" /><rect x="486" y="196" width="160" height="32" rx="15" fill={Art.fill.shade} stroke="#c98d56" strokeWidth="1.8" />
          <ellipse cx="640" cy="212" rx="10" ry="15" fill="#c99a62" stroke="#f0c48a" strokeWidth="1.5" /><ellipse cx="640" cy="212" rx="5" ry="8" fill="none" stroke="#8a5c36" strokeWidth="1.5" />
          <path d="M 500 198 Q 530 188 566 196 T 620 197 Q 600 206 560 203 T 500 198 Z" fill="#3f8f46" stroke="#86efac" strokeWidth="1.2" />
          {[[628, 96], [496, 112]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><g className="flFly" style={{ animationDelay: `${-k * 1.3}s` }}><ellipse cx="-3" cy="-5" rx="6" ry="3.4" fill="#e0f2fe" opacity="0.85" transform="rotate(-24)" /><ellipse cx="5" cy="-5" rx="6" ry="3.4" fill="#e0f2fe" opacity="0.85" transform="rotate(24)" /><ellipse rx="6" ry="4" fill="#334155" stroke="#cbd5e1" strokeWidth="1.2" /></g></g>)}
          {life.laid && <Drawn thing="frog-eggs" x={REST[life.laid].x + (life.laid === 'open' ? 40 : -44)} y={REST[life.laid].y + 72} textAnchor="middle" dominantBaseline="middle" fontSize="70"> </Drawn>}
        </g>
        {PLACES.map(z => <rect key={z} {...dnd.zone(z)} x={ZONES[z].x} y={ZONES[z].y} width={ZONES[z].w} height={ZONES[z].h} fill="transparent" />)}
        {/* the sun: tap it and time goes by */}
        <g style={{ pointerEvents: 'none' }}><circle cx="76" cy="72" r="62" fill="url(#flSun)" /><Art.Sun x={76} y={72} r={36} /></g>
        <circle id="sun" onClick={later} cx="76" cy="72" r="56" fill="transparent" style={{ cursor: 'pointer' }} aria-label="sun" />
        {animal()}
        <Art.Burst x={REST.open.x} y={TOP + 6} kind="splash" play={life.back} />
        <Art.Burst x={REST[at].x} y={TOP + 6} kind="splash" play={life.air} size={0.7} />
        {nightKey > 0 && <g key={nightKey} className="flNight" style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} rx="14" fill="#1e1b4b" />
          <circle cx="560" cy="70" r="28" fill="#f8fafc" /><circle cx="572" cy="62" r="26" fill="#1e1b4b" />
          {[[200, 50], [320, 90], [430, 40], [480, 120], [120, 140]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.5" fill="#fff" />)}
        </g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
