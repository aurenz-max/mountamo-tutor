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
  const COAT = { fur: '#a16207', feathers: '#38bdf8', scales: '#22c55e' };
  const coatFill = COAT[body.coat] || '#e9d5ff';
  const partArt = (p, small) => {
    const k = small ? 1 : 1;
    if (p === 'fur') return <g>{Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 60} cy={-66 + Math.sin(a) * 52} r="12" fill="#a16207" />; })}</g>;
    if (p === 'feathers') return <g>{[-40, -66, -92].map((y, r) => Array.from({ length: 5 - (r === 2 ? 2 : 0) }, (_, i) => <path key={r + '-' + i} d={`M ${-44 + i * 22 + (r === 2 ? 22 : 0)} ${y} q 11 16 22 0`} fill="#7dd3fc" stroke="#0369a1" strokeWidth="2" />))}</g>;
    if (p === 'scales') return <g>{[-40, -60, -80, -100].map((y, r) => Array.from({ length: 5 }, (_, i) => <path key={r + '-' + i} d={`M ${-48 + i * 22 + (r % 2) * 11} ${y} l 9 -9 l 9 9 l -9 9 Z`} fill="#16a34a" stroke="#14532d" strokeWidth="1.5" />))}</g>;
    if (p === 'webbed') return <g>{[-28, 28].map(x => <path key={x} d={`M ${x - 22} 0 L ${x - 10} -16 L ${x} -6 L ${x + 10} -16 L ${x + 22} 0 Z`} fill="#fb923c" stroke="#9a3412" strokeWidth="2.5" strokeLinejoin="round" />)}</g>;
    if (p === 'claws') return <g>{[-28, 28].map(x => <g key={x}><ellipse cx={x} cy="-8" rx="16" ry="10" fill="#78350f" />{[-10, 0, 10].map(d => <path key={d} d={`M ${x + d} -2 q 3 10 -4 12`} stroke="#0f172a" strokeWidth="4" fill="none" strokeLinecap="round" />)}</g>)}</g>;
    if (p === 'wide') return <g>{[-30, 30].map(x => <g key={x}><ellipse cx={x} cy="-6" rx="30" ry="10" fill="#c4b5fd" stroke="#5b21b6" strokeWidth="2.5" />{[-16, 0, 16].map(d => <circle key={d} cx={x + d} cy="-6" r="4" fill="#5b21b6" opacity="0.5" />)}</g>)}</g>;
    if (p === 'beak') return <path d="M 52 -74 L 92 -62 L 52 -50 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />;
    if (p === 'sharp') return <g><path d="M 44 -72 Q 76 -66 70 -50 Q 54 -46 44 -52 Z" fill="#7f1d1d" stroke="#3b0764" strokeWidth="2.5" />{[48, 56, 64].map(x => <path key={x} d={`M ${x} -69 l 3 8 l 3 -8 M ${x} -52 l 3 -7 l 3 7`} fill="#fff" stroke="#fff" strokeWidth="1.5" />)}</g>;
    if (p === 'flat') return <g><path d="M 44 -66 Q 70 -64 66 -54 Q 54 -50 44 -54 Z" fill="#7f1d1d" stroke="#3b0764" strokeWidth="2.5" /><rect x="50" y="-64" width="8" height="11" rx="1.5" fill="#fff" stroke="#94a3b8" /><rect x="58" y="-64" width="8" height="11" rx="1.5" fill="#fff" stroke="#94a3b8" /></g>;
    if (p === 'tongue') return <g><path d="M 46 -60 Q 56 -66 64 -60" stroke="#3b0764" strokeWidth="3" fill="none" /><path d="M 60 -60 Q 90 -56 92 -40 Q 92 -30 82 -32 Q 76 -34 80 -40" stroke="#f472b6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>;
    if (p === 'wings') return <g><path d="M -30 -80 Q -90 -130 -96 -70 Q -70 -76 -40 -60 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.5" /><path d="M -46 -84 Q -76 -104 -82 -78 M -40 -74 Q -66 -86 -70 -70" stroke="#7dd3fc" strokeWidth="2" fill="none" /></g>;
    if (p === 'fins') return <g><path d="M -10 -114 Q 10 -146 24 -112 Z" fill="#0ea5e9" stroke="#075985" strokeWidth="2.5" /><path d="M -60 -60 L -92 -84 L -84 -56 L -92 -30 Z" fill="#0ea5e9" stroke="#075985" strokeWidth="2.5" /></g>;
    return <path d="M -34 -104 Q -6 -150 26 -106 Z" fill={coatFill} stroke="#3b0764" strokeWidth="2.5" />;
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
        <ellipse cx="0" cy="-66" rx="62" ry="54" fill={coatFill} stroke="#3b0764" strokeWidth="3" />
        {body.coat && partArt(body.coat)}
        {body.coat === 'fur' && <ellipse cx="0" cy="-66" rx="50" ry="44" fill="#ca8a04" />}
        <ellipse cx="0" cy="-66" rx="62" ry="54" fill={Art.fill.shade} />
        {[8, 34].map(x => <g key={x}><circle cx={x} cy="-88" r="13" fill="#fff" stroke="#3b0764" strokeWidth="2" /><circle cx={x + 3} cy="-87" r={cold || hot ? 4 : 6} fill="#0f172a" /></g>)}
        {body.mouth ? partArt(body.mouth) : <path d="M 40 -58 q 10 6 20 0" stroke="#3b0764" strokeWidth="3" fill="none" strokeLinecap="round" />}
        {body.feet ? partArt(body.feet) : <g>{[-24, 24].map(x => <ellipse key={x} cx={x} cy="-8" rx="10" ry="9" fill={coatFill} stroke="#3b0764" strokeWidth="2.5" />)}</g>}
        {cold && <g stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round"><path d="M -40 -118 q 40 -18 80 0" stroke="#fff" strokeWidth="8" /><path d="M -74 -70 l -10 -4 M -76 -56 l -12 0 M 74 -86 l 10 -4" /></g>}
        {hot && <g fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.2"><path d="M 50 -110 q 6 9 0 13 q -6 -4 0 -13 Z" /><path d="M -50 -100 q 6 9 0 13 q -6 -4 0 -13 Z" /></g>}
      </g>
    </Art.Bounce>
  </g>;

  const food = () => {
    if (place === 'ice') return eats
      ? <g transform={`translate(${pos.x + 84} ${pos.y - 66})`} style={{ pointerEvents: 'none' }}><g className="dcBob"><path d="M -14 0 q 14 -12 28 0 q -14 12 -28 0 M 14 0 l 10 -8 v 16 Z" fill="#94a3b8" stroke="#334155" strokeWidth="2" /></g></g>
      : <g transform="translate(604 352)" style={{ pointerEvents: 'none' }}><g className="dcSwim"><path d="M -14 0 q 14 -12 28 0 q -14 12 -28 0 M 14 0 l 10 -8 v 16 Z" fill="#94a3b8" stroke="#334155" strokeWidth="2" /></g></g>;
    if (place === 'pond') return <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map(k => {
      const caught = eats && k === 0;
      return <g key={k} transform={caught ? `translate(${pos.x + 88} ${pos.y + (sinking ? 26 : 0) - 40})` : `translate(${560 + k * 30} ${180 + k * 26})`}>
        <g className={caught ? '' : 'dcFly'} style={{ animationDelay: `${k * 0.3}s` }}><circle r="5" fill="#0f172a" /><ellipse className="dcWing" cx="-3" cy="-5" rx="5" ry="3" fill="#e2e8f0" opacity="0.8" /><ellipse className="dcWing" cx="4" cy="-5" rx="5" ry="3" fill="#e2e8f0" opacity="0.8" /></g></g>;
    })}</g>;
    if (place === 'trees') return <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map(k => {
      const ate = climbs && eats && k === 0;
      return ate ? <g key={k} transform={`translate(${pos.x + 66} ${pos.y - 46})`}><path d="M -8 0 q 8 -14 16 0 q -8 10 -16 0" fill="#d97706" stroke="#78350f" strokeWidth="2" /></g>
        : <g key={k} transform={`translate(${586 + k * 26} ${160 + (k % 2) * 8})`}><ellipse cx="0" cy="6" rx="9" ry="11" fill="#b45309" stroke="#78350f" strokeWidth="2" /><path d="M -10 -2 q 10 -10 20 0 Z" fill="#78350f" /></g>;
    })}</g>;
    return <g style={{ pointerEvents: 'none' }}>
      <g transform="translate(610 380)"><path d="M 0 0 q -16 -40 -6 -60 M 0 0 q 10 -34 22 -48 M 0 0 q 2 -30 0 -54" stroke="#a16207" strokeWidth="3" fill="none" />{[[-6, -60], [22, -48], [0, -54]].map(([a, b], k) => <ellipse key={k} cx={a} cy={b} rx="5" ry="3" fill="#ca8a04" />)}</g>
      {eats ? <ellipse cx={pos.x + 76} cy={pos.y + (sinking ? 26 : 0) - 50} rx="5" ry="3.5" fill="#ca8a04" />
        : <g transform="translate(560 404)" className="dcSwim"><ellipse rx="9" ry="6" fill="#1e293b" /><path d="M -6 0 l -6 -6 M -6 0 l -6 6 M 6 0 l 6 -6 M 6 0 l 6 6" stroke="#1e293b" strokeWidth="2" /></g>}
    </g>;
  };

  const backdrop = () => {
    if (place === 'ice') return <g style={{ pointerEvents: 'none' }}>
      <ellipse cx="604" cy="356" rx="58" ry="16" fill={Art.fill.water} stroke="#e0f2fe" strokeWidth="4" />
    </g>;
    if (place === 'pond') return <g style={{ pointerEvents: 'none' }}>
      <path d={`M 300 ${G + 14} Q 470 ${G - 6} 670 ${G + 14} V ${H - 12} H 300 Z`} fill={Art.fill.water} opacity="0.92" />
      {[[340, G + 30], [620, G + 40]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="30" ry="9" fill="#16a34a" stroke="#14532d" strokeWidth="2" />)}
      {[[320, G - 20], [650, G - 26]].map(([x, y], k) => <path key={k} d={`M ${x} ${G + 14} V ${y}`} stroke="#4d7c0f" strokeWidth="4" />)}
    </g>;
    if (place === 'trees') return <g style={{ pointerEvents: 'none' }}>
      <path d={`M 430 ${G + 60} C 450 300 430 160 446 40 H 494 C 484 160 500 300 520 ${G + 60} Z`} fill={Art.fill.wood} />
      <path d="M 480 210 C 540 200 620 196 676 186" stroke="#6b4423" strokeWidth="16" fill="none" strokeLinecap="round" />
      {[[470, 60, 70], [560, 90, 60], [640, 110, 56], [400, 100, 50]].map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill={k % 2 ? '#15803d' : '#166534'} />)}
    </g>;
    return <g style={{ pointerEvents: 'none' }}>
      <path d={`M 0 ${G - 20} Q 200 ${G - 50} 420 ${G - 18} T ${W} ${G - 30} V ${H} H 0 Z`} fill="#4c2e16" />
      <path d={`M 0 ${G + 30} Q 300 ${G} ${W} ${G + 34} V ${H} H 0 Z`} fill="#432914" />
      <g transform="translate(360 300)"><rect x="-8" y="-60" width="16" height="64" rx="8" fill="#15803d" /><path d="M -8 -26 h -14 v -20" stroke="#15803d" strokeWidth="12" fill="none" strokeLinecap="round" /></g>
    </g>;
  };

  // The tray of parts on the left.
  const ROWS = [['coat', 'Coat'], ['feet', 'Feet'], ['mouth', 'Mouth'], ['extra', 'Extra']];
  const cardAt = p => { const r = ROWS.findIndex(([s]) => s === SLOT[p]), c = PARTS[SLOT[p]].indexOf(p); return { x: 48 + c * 58, y: 84 + r * 92 }; };
  const ICON = { coat: 'translate(0 24) scale(0.36)', feet: 'translate(0 6) scale(0.4)', mouth: 'translate(-54 42) scale(0.8)',
    wings: 'translate(35 52) scale(0.55)', fins: 'translate(13 33) scale(0.4)', hump: 'translate(2 76) scale(0.6)' };
  const icon = p => {
    const s = SLOT[p];
    return <g transform={ICON[s === 'extra' ? p : s]}>
      {s === 'coat' && <ellipse cx="0" cy="-66" rx="62" ry="54" fill={COAT[p]} />}
      {p === 'hump' ? <path d="M -34 -104 Q -6 -150 26 -106 Z" fill="#c084fc" stroke="#3b0764" strokeWidth="2.5" /> : partArt(p)}
      {p === 'fur' && <ellipse cx="0" cy="-66" rx="50" ry="44" fill="#ca8a04" />}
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
          {sinking && (place === 'ice' || place === 'desert') && <path d={`M ${pos.x - 80} ${pos.y + 20} Q ${pos.x} ${pos.y - 16} ${pos.x + 80} ${pos.y + 20} Z`} fill={place === 'ice' ? '#f8fafc' : '#5a3a1a'} style={{ pointerEvents: 'none' }} />}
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
