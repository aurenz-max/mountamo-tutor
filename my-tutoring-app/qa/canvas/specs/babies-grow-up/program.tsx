function Display({ params, lumina }) {
  // Babies Grow Up (kindergarten, grade 1): some babies already look like their parents, and some turn into a new shape.
  // On a quiet evening meadow, the child takes a baby into the sun, where the days go by and it grows up in front of them,
  // with a photo of the baby kept beside it. The babies that turn into a new shape go in the ring of stones.
  // Later the sun is gone and the child decides from what they know; then it runs backwards, from the mother to the baby
  // that hatches, with a tiny copy of the mother among the babies.
  // params.babies: names from KIN, and 'tiny butterfly', 'tiny frog', 'tiny ladybug' (small grown ones, nobody's baby).
  // params.sun: true for the sunny place. params.mothers: names from KIN whose mothers wait for their own baby.
  // params.say: true when the ask is what hatches from the butterfly's egg.
  const W = 680, H = 470;
  // Each one as a baby, on the way, and grown: [drawing, size]. The last field says whether its shape turns into a new one.
  const KIN = {
    kitten: { steps: [['kitten', 78], ['kitten', 98], ['cat', 122]], grown: 'cat', turns: false },
    lamb: { steps: [['lamb', 80], ['lamb', 100], ['sheep', 126]], grown: 'sheep', turns: false },
    chick: { steps: [['chick', 66], ['chick', 90], ['hen', 116]], grown: 'hen', turns: false },
    caterpillar: { steps: [['monarch-caterpillar', 92], ['chrysalis', 112], ['butterfly', 122]], grown: 'butterfly', turns: true },
    tadpole: { steps: [['tadpole', 78], ['froglet', 100], ['frog', 112]], grown: 'frog', turns: true },
    'young ladybug': { steps: [['ladybug-larva', 90], ['ladybug-larva', 104], ['ladybug', 108]], grown: 'ladybug', turns: true },
  };
  const TINY = { 'tiny butterfly': ['butterfly', 66], 'tiny frog': ['frog', 60], 'tiny ladybug': ['ladybug', 62] };
  const SAY = { 'young ladybug': 'long dark bumpy baby with orange spots' };
  const babies = (Array.isArray(params.babies) ? params.babies : ['kitten', 'caterpillar', 'lamb']).filter(b => KIN[b] || TINY[b]).slice(0, 5);
  const mothers = (Array.isArray(params.mothers) ? params.mothers : []).filter(m => KIN[m]).slice(0, 3);
  const sunny = params.sun === true && !mothers.length;
  const N = babies.length, pad = (i) => ({ x: W / 2 + (i - (N - 1) / 2) * Math.min(168, 640 / N), y: 384 });
  const ringX = sunny ? 506 : W / 2, SUN = { x: 168, y: 158 }, spotX = (i) => W / 2 + (i - (mothers.length - 1) / 2) * 222;

  const ZONES = { home: { x: 0, y: 292, w: W, h: H - 292 } };
  if (sunny) ZONES.sun = { x: 22, y: 30, w: 292, h: 236 };
  if (mothers.length) mothers.forEach((m, i) => { ZONES['with-' + i] = { x: spotX(i) - 108, y: 40, w: 216, h: 232 }; });
  else ZONES.ring = { x: ringX - 156, y: 30, w: 312, h: 236 };
  const svgRef = useRef(null), clock = useRef([]);
  const [step, setStep] = useState({});       // how far each baby has grown: 0, 1, 2
  const [days, setDays] = useState(0);        // counts the days that went by, so the sun can cross the sky
  const [landed, setLanded] = useState(null); // { n, who }: the last one put down
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 36, start: Object.fromEntries(babies.map(b => [b, 'home'])), onDrop: (who, zone) => {
    setLanded(l => ({ n: (l ? l.n : 0) + 1, who }));
    // One at a time in the sun, and one baby beside each mother: whoever was there goes home.
    if (zone && zone !== 'home' && zone !== 'ring') babies.forEach(b => { if (b !== who && dnd.at[b] === zone) dnd.move(b, 'home'); });
  } });
  const at = (b) => dnd.at[b] || 'home', inSun = babies.find(b => at(b) === 'sun');
  useEffect(() => () => clock.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!inSun || (step[inSun] || 0) >= 2) return undefined;
    // Every baby takes the same two steps in the same time, so how long it takes tells nothing.
    const t = setTimeout(() => { setStep(s => ({ ...s, [inSun]: (s[inSun] || 0) + 1 })); playSound('chime', { loud: 0.3 }); }, 1000);
    setDays(d => d + 1);
    return () => clearTimeout(t);
  }, [inSun, inSun && step[inSun]]);

  const inRing = babies.filter(b => at(b) === 'ring');
  const goal = mothers.length ? mothers.every((m, i) => at(m) === 'with-' + i)
    : babies.every(b => (at(b) === 'ring') === !!(KIN[b] && KIN[b].turns));
  const name = (b) => (step[b] === 2 ? `${KIN[b].grown} that was the ${SAY[b] || b}` : SAY[b] || b);
  useEffect(() => { if (params.say) lumina.answer('caterpillar', [{ says: 'butterfly', because: 'thinks a baby butterfly is a very small butterfly' }, { says: 'chrysalis', because: 'skips the caterpillar that comes out of the egg' }]); }, []);
  useEffect(() => {
    lumina.goal(goal);
    lumina.scene({
      babiesOnTheGrass: babies.filter(b => at(b) === 'home').map(name).join(', ') || 'none',
      ...(sunny ? { inTheSun: inSun ? name(inSun) + (step[inSun] === 1 ? ', half grown' : '') : 'nobody', grownUpSoFar: babies.filter(b => step[b] === 2).map(b => `the ${SAY[b] || b} grew into a ${KIN[b].grown}`).join('; ') || 'nobody' } : {}),
      ...(mothers.length ? Object.fromEntries(mothers.map((m, i) => ['besideTheMother' + KIN[m].grown[0].toUpperCase() + KIN[m].grown.slice(1), babies.filter(b => at(b) === 'with-' + i).map(name).join(', ') || 'nobody'])) : { inTheRing: inRing.map(name).join(', ') || 'nobody' }),
    });
  }, [dnd.at, step]);

  // A picture that is still on its way would leave a gap, so every stage is asked for at the start.
  const ahead = [...new Set(babies.filter(b => KIN[b]).flatMap(b => KIN[b].steps.map(k => k[0])))];
  // Walkers stand with their feet on one line, whatever their size.
  const stand = (thing, size) => (/tadpole|caterpillar|larva|chrysalis|butterfly/.test(thing) ? (thing === 'tadpole' ? 6 : 0) : 48 - 0.53 * size);
  const pic = (thing, x, y, size) => <Drawn thing={thing} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={size}> </Drawn>;
  const place = (b, i) => {
    const z = at(b);
    if (z === 'sun') return { x: SUN.x, y: SUN.y + 12, k: 1.05 };
    if (z === 'ring') { const n = inRing.length, k = n > 3 ? 0.66 : n > 2 ? 0.76 : n > 1 ? 0.95 : 1.14, j = inRing.indexOf(b); return { x: ringX + (j - (n - 1) / 2) * (n > 2 ? 262 / n : 138), y: 168 + (n > 2 && j % 2 ? -34 : 0), k }; }
    if (z.startsWith('with-')) return { x: spotX(Number(z.slice(5))) - 10, y: 208, k: 0.92 };
    return { ...pad(i), k: N > 4 ? 0.88 : 1 };
  };
  // What a baby lives on: water for a tadpole, a leaf for the crawling ones.
  const under = (thing) => thing === 'tadpole' ? <g>
      <path d="M -58 -30 C -76 8 -58 46 -30 50 H 30 C 58 46 76 8 58 -30 Z" fill="url(#buWater)" /><ellipse cx="0" cy="-30" rx="58" ry="10" fill="#7dd3fc" fillOpacity="0.28" />
    </g> : /caterpillar|larva/.test(thing) ? <g transform="translate(-6 24) rotate(62)"><Drawn thing="leaf" x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize="116"> </Drawn></g> : null;
  const over = (thing) => thing === 'tadpole' ? <g fill="none" stroke="#bae6fd" strokeLinecap="round"><path d="M -54 -44 Q -80 6 -56 34 Q -44 50 -28 50 H 28 Q 44 50 56 34 Q 80 6 54 -44" strokeWidth="2.6" strokeOpacity="0.85" fill="#e0f2fe" fillOpacity="0.06" /><ellipse cx="0" cy="-44" rx="54" ry="9" strokeWidth="2.4" strokeOpacity="0.85" /><path d="M -56 -14 Q -64 8 -54 26" strokeWidth="4" strokeOpacity="0.5" /></g> : null;
  const animal = (b, i) => {
    const home = place(b, i), held = dnd.dragging && dnd.held === b, p = held ? { ...dnd.pos(b, home), k: 1.12 } : home;
    const s = step[b] || 0, [thing, size] = TINY[b] || KIN[b].steps[s], props = dnd.item(b), low = thing === 'chrysalis' ? 0 : 1;
    return <g key={b} {...props} id={b.replace(/ /g, '-')} aria-label={b} style={{ ...props.style, transform: `translate(${p.x}px, ${p.y}px) scale(${p.k})`, transition: held ? 'none' : 'transform .4s cubic-bezier(.3,.7,.4,1)' }}>
      <rect x="-62" y="-58" width="124" height="116" fill="transparent" />
      {dnd.picked === b && <ellipse rx="74" ry="62" fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeDasharray="7 8" opacity="0.8" style={{ pointerEvents: 'none' }} />}
      <g style={{ pointerEvents: 'none' }}>
        {!held && low > 0 && <Art.Shadow x={0} y={48} w={96} h={9} />}
        <Art.Bounce play={landed && landed.who === b ? landed.n : 0} kind="squash">
          {under(thing)}
          <g key={thing + size} className={s ? 'buGrow' : undefined}><Art.Float amp={thing === 'butterfly' ? 7 : thing === 'tadpole' ? 5 : 0} s={2.6}>{pic(thing, 0, stand(thing, size), size)}</Art.Float></g>
          {over(thing)}
        </Art.Bounce>
        {s === 2 && <g className="buPhoto" transform="translate(-54 44)"><circle r="27" fill="#0b1a33" stroke="#cbd5e1" strokeWidth="2.4" /><g clipPath="url(#buRound)">{pic(KIN[b].steps[0][0], 0, 0, 36)}</g></g>}
      </g>
    </g>;
  };
  // The sun crosses the sky over its place once for every step a baby grows.
  const light = (z) => dnd.hover === z;
  const stones = Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * 2 * Math.PI + 0.2; return [ringX + 146 * Math.cos(a), 226 + 34 * Math.sin(a), 0.36 + 0.12 * Math.sin(a) + 0.05 * (i % 3)]; }).sort((p, q) => p[1] - q[1]);
  const order = [...babies].sort((p, q) => (dnd.held === p ? 1 : 0) - (dnd.held === q ? 1 : 0));
  const caption = mothers.length ? 'Drag a baby to its mother.' : sunny ? 'Drag a baby into the sun to see it grow up. Drag it again to move it.' : 'Drag babies into the ring. Drag them again to move them.';

  return (
    <Panel title="Babies Grow Up" caption={caption}>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none', borderRadius: 14 }}>
        <Art.Defs />
        <defs>
          <linearGradient id="buSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1730" /><stop offset="0.7" stopColor="#143a6b" /><stop offset="1" stopColor="#2a6a96" /></linearGradient>
          <linearGradient id="buGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f5a41" /><stop offset="0.4" stopColor="#143c33" /><stop offset="1" stopColor="#0b1c2a" /></linearGradient>
          <linearGradient id="buWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f7ea3" stopOpacity="0.85" /><stop offset="1" stopColor="#0c3558" stopOpacity="0.95" /></linearGradient>
          <radialGradient id="buLit"><stop offset="0" stopColor="#fde68a" stopOpacity="0.42" /><stop offset="0.6" stopColor="#a3c96a" stopOpacity="0.24" /><stop offset="1" stopColor="#a3c96a" stopOpacity="0" /></radialGradient>
          <linearGradient id="buBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef3c7" stopOpacity="0.2" /><stop offset="1" stopColor="#fef3c7" stopOpacity="0.03" /></linearGradient>
          <radialGradient id="buHere"><stop offset="0" stopColor="#e0f7ff" stopOpacity="0.26" /><stop offset="1" stopColor="#e0f7ff" stopOpacity="0" /></radialGradient>
          <clipPath id="buRound"><circle r="25.5" /></clipPath>
        </defs>
        <style>{`.buGrow{transform-box:fill-box;transform-origin:50% 60%;animation:buGrow .75s ease-out}@keyframes buGrow{0%{transform:scale(.6);filter:brightness(2.8)}60%{transform:scale(1.08);filter:brightness(1.5)}100%{transform:scale(1);filter:brightness(1)}}
.buPhoto{animation:buPhoto .5s ease-out}@keyframes buPhoto{from{opacity:0}to{opacity:1}}
.buDay{animation:buDay .95s ease-in-out}@keyframes buDay{0%{transform:translate(0,0)}40%{transform:translate(206px,64px);opacity:1}48%{transform:translate(226px,100px);opacity:0}52%{transform:translate(-90px,90px);opacity:0}60%{opacity:1}100%{transform:translate(0,0)}}
.buDark{opacity:0;animation:buDark .95s ease-in-out}@keyframes buDark{0%,22%{opacity:0}42%,58%{opacity:.6}85%,100%{opacity:0}}`}</style>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height="210" fill="url(#buSky)" />
          <path d={`M -6 150 V 122 Q 90 88 190 114 T 390 108 T 560 112 T ${W + 6} 100 V 150 Z`} fill="#10304e" stroke="#5fa3c9" strokeOpacity="0.4" strokeWidth="1.6" />
          <path d={`M -6 146 Q 170 128 340 140 T ${W + 6} 136 V ${H + 6} H -6 Z`} fill="url(#buGrass)" stroke="#6ee7a0" strokeOpacity="0.45" strokeWidth="1.8" />
          <g style={{ filter: 'brightness(.62)' }}>{[[24, 300, 26], [332, 296, 24], [652, 292, 28]].map(([x, y, h]) => <Art.Prop key={x} kind="tuft" x={x} y={y} h={h} />)}</g>
          {sunny && <g>
            <path d="M 84 74 L 30 226 Q 168 268 306 226 L 92 60 Z" fill="url(#buBeam)" /><ellipse cx={SUN.x} cy="226" rx="150" ry="42" fill="url(#buLit)" />
            <g key={days} className={days ? 'buDay' : undefined}><Art.Glow x={62} y={56} r={76} /><Art.Sun x={62} y={56} r={27} /></g>
          </g>}
          {!mothers.length && <g>
            <ellipse cx={ringX} cy="226" rx="140" ry="31" fill="#0a2230" fillOpacity="0.55" stroke="#8be9fd" strokeOpacity="0.35" strokeWidth="1.6" />
            {stones.map(([x, y, s], i) => <Art.Rock key={i} x={x} y={y} s={s} />)}
            {/* the sign: a round thing that becomes a star */}
            <g transform={`translate(${ringX} 40)`}><rect x="-62" y="-22" width="124" height="44" rx="12" fill="#0f2342" stroke="#93c5fd" strokeOpacity="0.8" strokeWidth="2" /><circle cx="-36" r="9" fill="#5b7bb8" stroke="#cfe0ff" strokeWidth="2" /><path d="M -14 0 H 8 M 2 -6 L 9 0 L 2 6" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M 36 -14 L 40 -4.5 L 50 -4 L 42.500 2.500 L 45 12.500 L 36 7 L 27 12.500 L 29.500 2.500 L 22 -4 L 32 -4.500 Z" fill="#5b7bb8" stroke="#cfe0ff" strokeWidth="2" strokeLinejoin="round" /></g>
          </g>}
          {mothers.map((m, i) => { const [thing, size] = KIN[m].steps[2]; return <g key={m}>
            <ellipse cx={spotX(i)} cy="246" rx="100" ry="24" fill="#0a2230" fillOpacity="0.55" stroke="#8be9fd" strokeOpacity="0.4" strokeWidth="1.8" strokeDasharray="8 9" />
            <Art.Shadow x={spotX(i) + 16} y={thing === 'butterfly' ? 190 : 174} w={130} h={10} />
            <Art.Float amp={thing === 'butterfly' ? 7 : 0} s={2.6}>{pic(thing, spotX(i) + 16, thing === 'butterfly' ? 98 : 174 - 0.53 * size * 1.22, size * (mothers.length > 1 ? 1.22 : 1.4))}</Art.Float></g>; })}
          {Object.keys(ZONES).map(z => light(z) && z !== 'home' && <ellipse key={z} cx={ZONES[z].x + ZONES[z].w / 2} cy="180" rx={ZONES[z].w * 0.56} ry="104" fill="url(#buHere)" />)}
          {babies.map((b, i) => <ellipse key={b} cx={pad(i).x} cy="431" rx={Math.min(70, 300 / N)} ry="13" fill="#0a1c28" fillOpacity="0.6" stroke="#6ee7a0" strokeOpacity="0.28" strokeWidth="1.6" />)}
        </g>
        <g opacity="0" style={{ pointerEvents: 'none' }}>{ahead.map(t => <g key={t}>{pic(t, 340, 200, 4)}</g>)}</g>
        {Object.keys(ZONES).map(z => <rect key={z} {...dnd.zone(z)} x={ZONES[z].x} y={ZONES[z].y} width={ZONES[z].w} height={ZONES[z].h} fill="transparent" />)}
        {order.map(b => animal(b, babies.indexOf(b)))}
        {days > 0 && <rect key={'d' + days} className="buDark" width={W} height={H} fill="#050a1c" style={{ pointerEvents: 'none' }} />}
        {landed && !dnd.dragging && (() => { const b = landed.who, p = place(b, babies.indexOf(b)); return <Art.Burst x={p.x} y={p.y + 50} kind="dust" play={landed.n} />; })()}
      </svg>
    </Panel>
  );
}
