function Display({ params, lumina }) {
  // Design a Critter (grades 1-2): an open build. A round critter stands in a place (the ice, a pond, tall trees or the
  // desert) with nothing yet: no coat, little stubby feet, a plain mouth. The child drags parts from the tray onto it: a
  // coat (fur, feathers or scales), feet (webbed, claws or wide pads), a mouth (beak, sharp teeth, flat teeth or a long
  // tongue) and one extra (wings, fins or a hump). The place answers the body at once, by one rule for every build: with
  // no warm coat it shivers on the ice; without wide feet it sinks in snow or sand; without webbed feet or fins it sinks
  // in the pond; without claws or wings it cannot get up the tree to the nuts; with the wrong mouth the food gets away.
  // Many builds are right (fur or feathers, claws or wings, beak or teeth). Body parts help animals live where they live.
  // params.place: 'ice' | 'pond' | 'trees' | 'desert'.
  const W = 680, H = 440, G = 330;
  const place = ['ice', 'pond', 'trees', 'desert'].includes(params.place) ? params.place : 'ice';
  const PARTS = {
    coat: ['fur', 'feathers', 'scales'],
    feet: ['webbed', 'claws', 'wide'],
    mouth: ['beak', 'sharp', 'flat', 'tongue'],
    extra: ['wings', 'fins', 'hump'],
  };
  const SLOT = {}; Object.keys(PARTS).forEach(s => PARTS[s].forEach(p => { SLOT[p] = s; }));
  const WORD = { fur: 'thick fur', feathers: 'feathers', scales: 'scales', webbed: 'webbed feet', claws: 'climbing claws', wide: 'wide padded feet',
    beak: 'a beak', sharp: 'sharp teeth', flat: 'flat chewing teeth', tongue: 'a long sticky tongue', wings: 'wings', fins: 'fins', hump: 'a hump' };
  const svgRef = useRef(null);
  const ZONES = { critter: { x: 300, y: 70, w: 360, h: 290 } };
  const [body, setBody] = useState({ coat: null, feet: null, mouth: null, extra: null });
  const [put, setPut] = useState(0);
  const all = Object.keys(PARTS).flatMap(s => PARTS[s]);
  const dnd = useDragDrop({
    svgRef, zones: ZONES, reach: 30,
    onDrop: (item, zone) => {
      setTimeout(() => dnd.move(item, null), 0);
      if (zone !== 'critter') return;
      const p = item.replace('part-', '');
      setBody(b => Object.assign({}, b, { [SLOT[p]]: p }));
      setPut(n => n + 1);
      playSound('pop', { loud: 0.4 });
    },
  });

  // What the place asks of a body, and how this body fares: the same rules for every build.
  const warm = body.coat === 'fur' || body.coat === 'feathers';
  const cool = body.coat === 'scales' || body.extra === 'hump';
  const wideFeet = body.feet === 'wide';
  const swims = body.feet === 'webbed' || body.extra === 'fins';
  const climbs = body.feet === 'claws' || body.extra === 'wings';
  const eats = {
    ice: body.mouth === 'sharp' || body.mouth === 'beak',
    pond: body.mouth === 'tongue' || body.mouth === 'beak',
    trees: body.mouth === 'beak' || body.mouth === 'flat',
    desert: body.mouth === 'flat' || body.mouth === 'tongue',
  }[place];
  const FOOD = { ice: 'fish', pond: 'flies', trees: 'nuts', desert: 'dry seeds and beetles' }[place];
  const needs = {
    ice: [['keeps warm', warm, 'shivers with frost on it'], ['walks on top of the snow', wideFeet, 'sinks deep into the snow'], ['catches and eats a fish', eats, 'cannot catch the fish']],
    pond: [['swims at the top of the water', swims, 'sinks and splashes in the pond'], ['catches flies', eats, 'cannot catch the flies']],
    trees: [['gets up the tree to the nuts', climbs, 'stays on the ground under the nuts'], ['cracks and eats a nut', climbs && eats, climbs ? 'cannot open the nuts' : 'cannot reach the nuts']],
    desert: [['stays cool and keeps its water', cool, 'pants and droops in the heat'], ['walks on top of the sand', wideFeet, 'sinks into the soft sand'], ['eats dry seeds and beetles', eats, 'cannot eat the dry seeds or beetles']],
  }[place];
  useEffect(() => {
    lumina.goal(needs.every(n => n[1]));
    lumina.scene({
      place: { ice: 'icy snow with a fishing hole', pond: 'a pond with flies over the water', trees: 'tall trees with nuts high on a branch', desert: 'a hot sandy desert' }[place],
      critterHas: Object.keys(body).filter(s => body[s]).map(s => WORD[body[s]]).concat(body.feet ? [] : ['little stubby feet']),
      inThisPlaceIt: needs.map(n => (n[1] ? n[0] : n[2])),
    });
  }, [body.coat, body.feet, body.mouth, body.extra]);

  // The critter, drawn about its feet at (0, 0).
  const COAT = { fur: '#8f5a2b', feathers: '#3a8fc0', scales: '#3c8a4c' };
  const coatFill = COAT[body.coat] || '#c3aede', edge = Art.line(coatFill);
  const partArt = (p, small) => {
    if (p === 'fur') return <g>{/* a thick coat: three rings of overlapping locks, darker underneath */}
      {[[66, 58, '#5e3816', 34], [54, 47, '#8f5a2b', 28], [38, 33, '#a87038', 20], [20, 17, '#bd8549', 11]].map(([rx, ry, c, n], r) => <g key={r}>{Array.from({ length: n }, (_, i) => { const a = (i + r * 0.5) / n * 360; return <path key={i} d="M -7 0 Q -5 10 1 17 Q 6 9 7 0 Q 0 -6 -7 0 Z" fill={c} stroke="#d9a566" strokeOpacity="0.55" strokeWidth="1" transform={`translate(${Math.cos(a * Math.PI / 180) * rx} ${-68 + Math.sin(a * Math.PI / 180) * ry}) rotate(${Math.cos(a * Math.PI / 180) * -32})`} />; })}</g>)}</g>;
    if (p === 'feathers') return <g>{[-98, -80, -62, -44, -28].map((y, r) => Array.from({ length: [4, 5, 6, 5, 4][r] }, (_, i) => { const x = (i - ([4, 5, 6, 5, 4][r] - 1) / 2) * 20; return <g key={r + '-' + i} transform={`translate(${x} ${y}) rotate(${x * -0.25})`}><path d="M -11 -8 Q -12 12 0 18 Q 12 12 11 -8 Z" fill={['#5fb0dc', '#4a9fd0', '#3a8fc0'][(r + i) % 3]} stroke="#bfe6fb" strokeWidth="1.2" /><path d="M 0 -6 V 15 M 0 4 l -6 -4 M 0 4 l 6 -4 M 0 10 l -5 -4 M 0 10 l 5 -4" stroke="#1f5f86" strokeWidth="1" fill="none" /></g>; }))}</g>;
    if (p === 'scales') return <g>{[-104, -90, -76, -62, -48, -34].map((y, r) => Array.from({ length: [3, 5, 5, 6, 5, 4][r] }, (_, i) => { const x = (i - ([3, 5, 5, 6, 5, 4][r] - 1) / 2) * 20; return <g key={r + '-' + i} transform={`translate(${x} ${y})`}><path d="M -11 -6 Q -11 9 0 15 Q 11 9 11 -6 Q 0 -11 -11 -6 Z" fill={['#4a9d5a', '#3c8a4c', '#5cad64'][(r * 2 + i) % 3]} stroke="#1c4d2a" strokeWidth="1.5" /><path d="M -6 -4 Q 0 -7 5 -4" stroke="#c9f0c4" strokeWidth="1.6" fill="none" strokeLinecap="round" /></g>; }))}</g>;
    if (p === 'webbed') return <g>{[-28, 28].map(x => <g key={x}><path d={`M ${x - 24} 2 Q ${x - 16} -4 ${x - 12} -18 L ${x + 12} -18 Q ${x + 16} -4 ${x + 24} 2 Q ${x + 16} 6 ${x + 11} 0 Q ${x + 5} 8 ${x} 2 Q ${x - 5} 8 ${x - 11} 0 Q ${x - 16} 6 ${x - 24} 2 Z`} fill="#d97b2b" stroke="#ffc48a" strokeWidth="2" strokeLinejoin="round" /><path d={`M ${x - 20} 1 L ${x - 8} -16 M ${x} 2 V -16 M ${x + 20} 1 L ${x + 8} -16`} stroke="#8f4712" strokeWidth="2" /></g>)}</g>;
    if (p === 'claws') return <g>{[-28, 28].map(x => <g key={x}>{[-12, 0, 12].map(d => <path key={d} d={`M ${x + d - 4} -5 Q ${x + d + 6} 2 ${x + d - 3} 15 Q ${x + d + 11} 6 ${x + d + 5} -7 Z`} fill="#e8dcc2" stroke="#6b5636" strokeWidth="1.2" />)}<ellipse cx={x} cy="-9" rx="19" ry="10" fill="#7a4a24" stroke="#c98f55" strokeWidth="2" /><ellipse cx={x} cy="-9" rx="19" ry="10" fill={Art.fill.sheen} /></g>)}</g>;
    if (p === 'wide') return <g>{[-31, 31].map(x => <g key={x}><ellipse cx={x} cy="-6" rx="30" ry="11" fill="#a08a78" stroke="#e0ccb8" strokeWidth="2" /><ellipse cx={x} cy="-6" rx="30" ry="11" fill={Art.fill.sheen} />{[-19, -6, 7, 20].map(d => <ellipse key={d} cx={x + d} cy="-3" rx="5" ry="4.5" fill="#5e4a3c" stroke="#c9b3a0" strokeWidth="1" />)}</g>)}</g>;
    if (p === 'beak') return <g><path d="M 48 -76 Q 76 -78 95 -60 Q 76 -58 50 -60 Z" fill="#e0a02c" stroke="#ffe0a0" strokeWidth="1.5" strokeLinejoin="round" /><path d="M 50 -60 Q 72 -57 88 -59 Q 74 -46 51 -50 Z" fill="#b87516" stroke="#ffd083" strokeWidth="1.5" strokeLinejoin="round" /><path d="M 54 -71 Q 72 -72 84 -64" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.5" fill="none" strokeLinecap="round" /><ellipse cx="60" cy="-67" rx="2.5" ry="1.5" fill="#5e3a08" /></g>;
    if (p === 'sharp') return <g><path d="M 42 -74 Q 78 -68 73 -50 Q 56 -43 42 -50 Z" fill="#5c1414" stroke="#f0a0a0" strokeWidth="1.5" />{[46, 54, 62].map(x => <path key={x} d={`M ${x} -72 l 4 11 l 4 -10 Z M ${x} -49 l 4 -10 l 4 9 Z`} fill="#f8f4e6" stroke="#b8b09a" strokeWidth="0.8" />)}</g>;
    if (p === 'flat') return <g><path d="M 42 -70 Q 74 -68 70 -52 Q 56 -46 42 -52 Z" fill="#5c1414" stroke="#f0a0a0" strokeWidth="1.5" />{[48, 58].map(x => <g key={x}><rect x={x} y="-69" width="9.5" height="13" rx="2" fill="#f8f4e6" stroke="#b8b09a" /><rect x={x} y="-69" width="9.5" height="13" rx="2" fill={Art.fill.shade} /></g>)}</g>;
    if (p === 'tongue') return <g><path d="M 44 -62 Q 56 -70 68 -62 Q 58 -54 44 -58 Z" fill="#5c1414" stroke="#f0a0a0" strokeWidth="1.5" /><path d="M 60 -60 Q 90 -56 92 -40 Q 92 -30 82 -32 Q 76 -34 80 -40" stroke="#c04f78" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M 60 -61 Q 88 -57 90 -42" stroke="#f7a8c4" strokeWidth="4" fill="none" strokeLinecap="round" /></g>;
    if (p === 'wings') return <g>{[['M -28 -78 Q -60 -138 -112 -122 Q -96 -112 -98 -98 Q -86 -98 -86 -84 Q -72 -86 -70 -72 Q -52 -72 -38 -58 Z', '#7fa8c9'], ['M -28 -78 Q -52 -116 -88 -112 Q -74 -98 -58 -84 Q -44 -74 -36 -66 Z', '#b9d6ea']].map(([d, c]) => <path key={c} d={d} fill={c} stroke="#e8f6ff" strokeWidth="2" strokeLinejoin="round" />)}<path d="M -98 -104 L -52 -84 M -88 -90 L -48 -76 M -74 -78 L -44 -68" stroke="#3f6d92" strokeWidth="2" strokeLinecap="round" /></g>;
    if (p === 'fins') return <g>{['M -18 -110 Q -6 -152 32 -138 Q 20 -126 26 -108 Z', 'M -56 -66 Q -76 -92 -102 -92 Q -88 -74 -92 -60 Q -88 -46 -102 -28 Q -76 -30 -56 -56 Z'].map(d => <g key={d}><path d={d} fill="#1f86b0" stroke="#9fe0f7" strokeWidth="2" strokeLinejoin="round" /><path d={d} fill={Art.fill.shade} /></g>)}<path d="M -8 -114 Q 2 -134 18 -136 M 6 -112 Q 12 -126 22 -128 M -64 -64 L -92 -84 M -64 -61 H -88 M -64 -58 L -92 -36" stroke="#bdeeff" strokeWidth="1.8" fill="none" opacity="0.8" /></g>;
    return <g><path d="M -40 -100 Q -26 -148 -4 -148 Q 20 -148 32 -102 Z" fill={small ? '#a5794a' : coatFill} stroke={Art.line(small ? '#a5794a' : coatFill)} strokeWidth="2.5" /><path d="M -40 -100 Q -26 -148 -4 -148 Q 20 -148 32 -102 Z" fill={Art.fill.sheen} /></g>;
  };
  const sinking = (place === 'ice' || place === 'desert') ? !wideFeet : place === 'pond' ? !swims : false;
  const up = place === 'trees' && climbs;
  const hot = place === 'desert' && !cool, cold = place === 'ice' && !warm;
  const pos = place === 'trees' ? (up ? { x: 520, y: 196 } : { x: 470, y: G + 40 }) : place === 'pond' ? { x: 470, y: G + 46 } : { x: 470, y: G + 40 };
  const critter = () => <g transform={`translate(${pos.x} ${pos.y + (sinking ? 26 : 0)})`} style={{ transition: 'transform .8s cubic-bezier(.34,1.3,.64,1)', pointerEvents: 'none' }}>
    <Art.Bounce play={put} kind="squash">
      <g className={cold ? 'dcShiver' : hot ? 'dcDroop' : 'dcIdle'}>
        {body.extra === 'hump' && partArt('hump')}
        {body.extra === 'wings' && partArt('wings')}
        {body.extra === 'fins' && partArt('fins')}
        <ellipse cx="0" cy="-66" rx="62" ry="54" fill={coatFill} stroke={edge} strokeWidth="2.5" />
        {body.coat && partArt(body.coat)}
        <ellipse cx="0" cy="-66" rx="62" ry="54" fill={Art.fill.sheen} />
        {[8, 34].map(x => <g key={x}><circle cx={x} cy="-88" r="13" fill="#f4f7fb" stroke="#33415a" strokeWidth="1.5" /><circle cx={x} cy="-88" r="13" fill={Art.fill.sheen} /><circle cx={x + 3} cy="-87" r={cold || hot ? 4 : 6.5} fill="#1b1410" /><circle cx={x + 5} cy="-89.5" r="1.9" fill="#fff" /></g>)}
        {body.mouth ? partArt(body.mouth) : <path d="M 40 -58 q 10 6 20 0" stroke="#3b0764" strokeWidth="3" fill="none" strokeLinecap="round" />}
        {body.feet ? partArt(body.feet) : <g>{[-24, 24].map(x => <ellipse key={x} cx={x} cy="-8" rx="10" ry="9" fill={coatFill} stroke={edge} strokeWidth="2" />)}</g>}
        {cold && <g stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round"><path d="M -40 -118 q 40 -18 80 0" stroke="#fff" strokeWidth="8" /><path d="M -74 -70 l -10 -4 M -76 -56 l -12 0 M 74 -86 l 10 -4" /></g>}
        {hot && <g fill="#7dd3fc" stroke="#e0f5ff" strokeWidth="1.2"><path d="M 50 -110 q 6 9 0 13 q -6 -4 0 -13 Z" /><path d="M -50 -100 q 6 9 0 13 q -6 -4 0 -13 Z" /></g>}
      </g>
    </Art.Bounce>
  </g>;

  const food = () => {
    if (place === 'ice') return eats
      ? <g transform={`translate(${pos.x + 84} ${pos.y - 66})`} style={{ pointerEvents: 'none' }}><g className="dcBob"><Drawn thing="trout" x={4} y={0} textAnchor="middle" dominantBaseline="central" fontSize="44" lift /></g></g>
      : <g transform="translate(604 352)" style={{ pointerEvents: 'none' }}><g className="dcSwim"><Drawn thing="trout" x={4} y={0} textAnchor="middle" dominantBaseline="central" fontSize="44" lift /></g></g>;
    if (place === 'pond') return <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map(k => {
      const caught = eats && k === 0;
      return <g key={k} transform={caught ? `translate(${pos.x + 88} ${pos.y + (sinking ? 26 : 0) - 40})` : `translate(${560 + k * 30} ${180 + k * 26})`}>
        <g className={caught ? '' : 'dcFly'} style={{ animationDelay: `${k * 0.3}s` }}><Drawn thing="fly" x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize="24" lift /></g></g>;
    })}</g>;
    if (place === 'trees') return <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map(k => {
      const ate = climbs && eats && k === 0;
      return ate ? <g key={k} transform={`translate(${pos.x + 66} ${pos.y - 46})`}><Drawn thing="acorn" x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize="24" /></g>
        : <g key={k} transform={`translate(${586 + k * 26} ${160 + (k % 2) * 8})`}><path d="M 0 -4 V 26" stroke="#7a5230" strokeWidth="2" /><g transform="rotate(48 0 2)"><Drawn thing="acorn" x={0} y={2} textAnchor="middle" dominantBaseline="central" fontSize="27" lift /></g></g>;
    })}</g>;
    return <g style={{ pointerEvents: 'none' }}>
      <g transform="translate(610 380)"><Drawn thing="wheat" x={6} y={-26} textAnchor="middle" dominantBaseline="central" fontSize="64" /></g>
      {eats ? <ellipse cx={pos.x + 76} cy={pos.y + (sinking ? 26 : 0) - 50} rx="6" ry="4" fill="#d9a94a" stroke="#ffe3a0" strokeWidth="1" />
        : <g transform="translate(560 404)" className="dcSwim"><Drawn thing="bug" x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize="32" lift /></g>}
    </g>;
  };

  const backdrop = () => {
    if (place === 'ice') return <g style={{ pointerEvents: 'none' }}>
      <ellipse cx="604" cy="356" rx="58" ry="16" fill={Art.fill.water} stroke="#e0f2fe" strokeWidth="4" /><path d="M 556 350 q 18 -9 46 -9 M 640 366 q 14 -4 18 -9" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
    </g>;
    if (place === 'pond') return <g style={{ pointerEvents: 'none' }}>
      <path d={`M 300 ${G + 14} Q 470 ${G - 6} 670 ${G + 14} V ${H - 12} H 300 Z`} fill={Art.fill.water} opacity="0.92" />
      {[[340, G + 30], [620, G + 40]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><path d="M 5 0 L 27 -5 A 30 9 0 1 1 25 5 Z" fill="#2f7d45" stroke="#7fc98a" strokeWidth="1.5" strokeLinejoin="round" /><path d="M 5 0 L -26 -3 M 5 0 L -14 6 M 5 0 L -8 -7" stroke="#7fc98a" strokeWidth="1" opacity="0.7" /></g>)}
      {[[320, G - 20], [650, G - 26]].map(([x, y], k) => <g key={k} strokeLinecap="round" fill="none"><path d={`M ${x} ${G + 16} Q ${x + 2} ${y} ${x} ${y - 26} M ${x} ${G + 16} Q ${x - 6} ${y + 10} ${x - 14} ${y - 8} M ${x} ${G + 16} Q ${x + 8} ${y + 14} ${x + 14} ${y - 2}`} stroke="#5f8f3a" strokeWidth="3.5" /><path d={`M ${x} ${y - 20} V ${y - 2}`} stroke="#7a4a24" strokeWidth="9" /><path d={`M ${x - 2} ${y - 19} V ${y - 4}`} stroke="#c98f55" strokeWidth="2" /></g>)}
    </g>;
    if (place === 'trees') return <g style={{ pointerEvents: 'none' }}>
      <path d={`M 430 ${G + 60} C 450 300 430 160 446 40 H 494 C 484 160 500 300 520 ${G + 60} Z`} fill="#6b4423" stroke="#a87b4e" strokeWidth="2" /><path d={`M 430 ${G + 60} C 450 300 430 160 446 40 H 494 C 484 160 500 300 520 ${G + 60} Z`} fill={Art.fill.cylinder} opacity="0.55" />
      <path d="M 456 130 q 8 80 -2 150 M 474 150 q -8 90 6 180 M 460 300 q 4 40 -8 80 M 492 250 q 0 70 12 130" stroke="#2f1b0c" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M 480 212 C 540 202 620 198 676 188" stroke="#4a2d16" strokeWidth="18" fill="none" strokeLinecap="round" /><path d="M 482 209 C 540 199 620 195 676 185" stroke="#80542c" strokeWidth="11" fill="none" strokeLinecap="round" /><path d="M 490 204 C 540 196 620 191 672 181" stroke="#c08d52" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {[[400, 138], [470, 128], [545, 134], [620, 140], [672, 134], [434, 80], [512, 74], [590, 82], [655, 78]].map(([x, y], k) => <Art.Bush key={k} x={x} y={y} s={1.5} />)}
    </g>;
    return <g style={{ pointerEvents: 'none' }}>
      {/* night dunes: a lit crest and wind ripples on each */}
      <path d={`M 0 ${G - 20} Q 200 ${G - 50} 420 ${G - 18} T ${W} ${G - 30} V ${H} H 0 Z`} fill="#6b4626" stroke="#c99a63" strokeWidth="2" /><path d={`M 0 ${G - 20} Q 200 ${G - 50} 420 ${G - 18} T ${W} ${G - 30} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.5" />
      <path d={`M 0 ${G + 30} Q 300 ${G} ${W} ${G + 34} V ${H} H 0 Z`} fill="#7d5530" stroke="#dcae74" strokeWidth="2" /><path d={`M 0 ${G + 30} Q 300 ${G} ${W} ${G + 34} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.6" />
      <g stroke="#4a2f16" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.55">{[[270, 372], [330, 398], [560, 384], [440, 422], [600, 424], [300, 424]].map(([x, y]) => <path key={x + '-' + y} d={`M ${x} ${y} q 20 -7 40 0 t 38 0`} />)}</g>
      <Art.Shadow x={360} y={307} w={64} />
      {[['M 352 304 V 246 Q 352 236 360 236 Q 368 236 368 246 V 304 Z', 0], ['M 353 282 H 338 Q 328 282 328 272 V 258 Q 328 251 334 251 Q 340 251 340 258 V 270 H 353 Z', 1], ['M 367 274 H 380 V 262 Q 380 255 386 255 Q 392 255 392 262 V 276 Q 392 286 382 286 H 367 Z', 2]].map(([d, k]) => <g key={k}><path d={d} fill="#3f8a4f" stroke="#9adba0" strokeWidth="1.5" /><path d={d} fill={Art.fill.cylinder} opacity="0.4" /></g>)}
      <path d="M 357 244 V 300 M 363 244 V 300" stroke="#1f5230" strokeWidth="1.5" opacity="0.8" /><path d="M 354 236 q 6 -12 12 0 Z" fill="#d9668f" stroke="#ffc0d8" strokeWidth="1" />
    </g>;
  };

  // The tray of parts on the left.
  const ROWS = [['coat', 'Coat'], ['feet', 'Feet'], ['mouth', 'Mouth'], ['extra', 'Extra']];
  const cardAt = p => { const r = ROWS.findIndex(([s]) => s === SLOT[p]), c = PARTS[SLOT[p]].indexOf(p); return { x: 48 + c * 58, y: 84 + r * 92 }; };
  const ICON = { coat: 'translate(0 24) scale(0.36)', feet: 'translate(0 6) scale(0.4)', mouth: 'translate(-54 42) scale(0.8)',
    wings: 'translate(33 46) scale(0.48)', fins: 'translate(12 31) scale(0.34)', hump: 'translate(3 87) scale(0.7)' };
  const icon = p => {
    const s = SLOT[p];
    return <g transform={ICON[s === 'extra' ? p : s]}>
      {s === 'coat' && <ellipse cx="0" cy="-66" rx="62" ry="54" fill={COAT[p]} stroke={Art.line(COAT[p])} strokeWidth="3" />}
      {partArt(p, true)}
      {s === 'coat' && <ellipse cx="0" cy="-66" rx="62" ry="54" fill={Art.fill.sheen} />}
    </g>;
  };
  const card = p => {
    const home = cardAt(p), at = dnd.pos('part-' + p, home), held = dnd.held === 'part-' + p, on = body[SLOT[p]] === p;
    return <g key={p} {...dnd.item('part-' + p)} transform={`translate(${at.x} ${at.y}) scale(${held ? 1.15 : 1})`} aria-label={WORD[p]}>
      <rect x="-27" y="-27" width="54" height="54" rx="10" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#e2e8f0' : '#64748b'} strokeWidth={on ? 3 : 2} />
      <g style={{ pointerEvents: 'none' }}>{icon(p)}</g>
    </g>;
  };

  const SCENE = { ice: 'snow', pond: 'meadow', trees: 'forest', desert: 'meadow' }[place];
  return (
    <Panel title="Critter Lab" caption="Drag a part from the tray onto the critter. A new part of the same kind swaps it.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.dcIdle{animation:dcIdle 2.4s ease-in-out infinite alternate}@keyframes dcIdle{to{transform:translateY(-4px)}}
.dcShiver{animation:dcShiver .1s linear infinite alternate}@keyframes dcShiver{from{transform:translateX(-2.5px)}to{transform:translateX(2.5px)}}
.dcDroop{transform-box:fill-box;transform-origin:50% 100%;animation:dcDroop 1.6s ease-in-out infinite alternate}@keyframes dcDroop{to{transform:scale(1.04,.92)}}
.dcSwim{animation:dcSwim 2s ease-in-out infinite alternate}@keyframes dcSwim{to{transform:translateX(30px)}}
.dcBob{animation:dcIdle .5s ease-in-out infinite alternate}
.dcFly{animation:dcFly 1.8s ease-in-out infinite alternate}@keyframes dcFly{0%{transform:translate(0,0)}50%{transform:translate(-20px,-14px)}100%{transform:translate(14px,10px)}}
.dcWing{transform-box:fill-box;transform-origin:50% 100%;animation:dcWing .06s linear infinite alternate}@keyframes dcWing{to{transform:scaleY(.4)}}`}</style>
        <Art.Scene w={W} h={H} place={SCENE} time="day" ground={G} sun={place === 'desert' ? { x: 600, y: 60 } : place === 'ice' ? false : undefined} life={place === 'ice'}>
          {backdrop()}
          <rect {...dnd.zone('critter')} x={ZONES.critter.x} y={ZONES.critter.y} width={ZONES.critter.w} height={ZONES.critter.h} fill="transparent" />
          {critter()}
          {sinking && (place === 'ice' || place === 'desert') && <path d={`M ${pos.x - 80} ${pos.y + 20} Q ${pos.x} ${pos.y - 16} ${pos.x + 80} ${pos.y + 20} Z`} fill={place === 'ice' ? '#dbe7f7' : '#8a6038'} stroke={place === 'ice' ? '#fff' : '#dcae74'} strokeWidth="2" style={{ pointerEvents: 'none' }} />}
          {food()}
          <rect x="12" y="12" width="230" height="416" rx="16" fill="#0f172a" opacity="0.86" style={{ pointerEvents: 'none' }} />
          {ROWS.map(([s, label], r) => <text key={s} x="22" y={50 + r * 92} fontSize="15" fontWeight="700" fill="#cbd5e1" style={{ pointerEvents: 'none' }}>{label}</text>)}
          {all.filter(p => dnd.held !== 'part-' + p).map(card)}
          {dnd.held && card(String(dnd.held).replace('part-', ''))}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
