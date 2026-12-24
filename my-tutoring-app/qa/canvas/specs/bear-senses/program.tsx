function Display({ params, lumina }) {
  // Bear's Senses (preschool, ready for kindergarten): Bear sits in his room while things happen around him: a bell rings,
  // Bunny sings, cookies bake, a kitty rubs his paw, a rainbow shines. A thought cloud over Bear's head shows what he
  // notices right now. On a shelf are four covers: a sleep mask (eyes), earmuffs (ears), a clothes peg (nose) and mittens
  // (paws). Drag a cover onto Bear to put it on, or off him back to the shelf. A covered part stops its sense, so the
  // cloud loses what that sense brought: earmuffs hide the bell but not the rainbow. We see, hear, smell and feel with
  // different parts of the body.
  // params.on: the covers Bear wears at the start: 'mask' | 'muffs' | 'peg' | 'mitts'.
  // params.things: what happens in the room (1-3): 'bell' | 'song' | 'drum' | 'cookies' | 'soup' | 'kitty' | 'rainbow' | 'present'.
  // params.notice: the things Bear must notice; params.avoid: the things he must not. params.say: true asks which part he
  //   needs for the first thing he must notice.
  const W = 680, H = 460;
  const COVERS = ['mask', 'muffs', 'peg', 'mitts'];
  const PART = { mask: 'eyes', muffs: 'ears', peg: 'nose', mitts: 'paws' };
  const SENSE = { bell: 'ears', song: 'ears', drum: 'ears', cookies: 'nose', soup: 'nose', kitty: 'paws', rainbow: 'eyes', present: 'eyes' };
  const EMOJI = { bell: '🔔', song: '🎵', drum: '🥁', cookies: '🍪', soup: '🍲', kitty: '🐱', rainbow: '🌈', present: '🎁' };
  const list = (v, ok) => (Array.isArray(v) ? v.filter(x => ok.includes(x)) : []);
  const things = (list(params.things, Object.keys(SENSE)).length ? list(params.things, Object.keys(SENSE)) : ['bell']).slice(0, 3);
  const notice = list(params.notice, things), avoid = list(params.avoid, things);
  const startOn = list(params.on, COVERS);

  const BEAR = { x: 300, y: 404, s: 1.25 };
  const svgRef = useRef(null);
  const ZONES = { bear: { x: BEAR.x - 92, y: BEAR.y - 250, w: 184, h: 260 }, shelf: { x: 18, y: 96, w: 140, h: 330 } };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 30, start: Object.fromEntries(COVERS.map(c => ['cover-' + c, startOn.includes(c) ? 'bear' : 'shelf'])) });
  const wearing = c => dnd.at['cover-' + c] === 'bear' && dnd.held !== 'cover-' + c;
  const worn = COVERS.filter(c => dnd.at['cover-' + c] === 'bear');
  const blocked = Object.fromEntries(COVERS.map(c => [PART[c], worn.includes(c)]));
  const senses = t => !blocked[SENSE[t]];
  const noticed = things.filter(senses);

  const key = params.say && notice.length ? SENSE[notice[0]] : null;
  useEffect(() => {
    if (!key) return;
    const wrong = { ears: { says: 'eyes', because: 'thinks seeing a thing is how you hear it' }, nose: { says: 'eyes', because: 'thinks you smell food by looking at it' },
      eyes: { says: 'ears', because: 'mixes up which part sees' }, paws: { says: 'eyes', because: 'thinks you feel soft fur by looking at it' } }[key];
    lumina.answer(key, [wrong], ['eyes', 'ears', 'nose', 'paws']);
  }, []);

  useEffect(() => {
    lumina.goal(notice.every(senses) && avoid.every(t => !senses(t)));
    lumina.scene({
      bearIsWearing: worn.length ? worn.map(c => ({ mask: 'a sleep mask over his eyes', muffs: 'earmuffs over his ears', peg: 'a clothes peg on his nose', mitts: 'mittens on his paws' }[c])) : 'nothing',
      onTheShelf: COVERS.filter(c => !worn.includes(c)),
      happeningInTheRoom: things.map(t => ({ bell: 'a bell is ringing, and Bear could hear it', song: 'Bunny is singing, and Bear could hear it', drum: 'a drum is banging, and Bear could hear it', cookies: 'cookies are baking in the shut oven, and Bear could smell them', soup: 'soup is cooking in a pot with its lid on, and Bear could smell it', kitty: 'a soft kitty is rubbing against Bear\'s paw, and Bear could feel it', rainbow: 'a rainbow shines in the window, and Bear could see it', present: 'a present sits on the table, and Bear could see it' }[t])),
      bearNotices: noticed.length ? noticed : 'nothing',
    });
  }, [worn.join(), dnd.held]);

  // Where each thing happens, and how it is drawn (it keeps happening whether Bear notices it or not).
  const SLOTS = [{ x: 560, y: 130 }, { x: 586, y: 286 }, { x: 470, y: 392 }];
  const thing = (t, k) => {
    const { x, y } = SLOTS[k];
    const g = c => <g key={t} transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>{c}</g>;
    if (t === 'bell') return g(<g>
      <path d="M 0 -110 V -46" stroke="#78350f" strokeWidth="4" />
      <g className="bsSwing"><path d="M -34 20 Q -36 -40 0 -46 Q 36 -40 34 20 Z" fill="url(#bsGold)" stroke="#92400e" strokeWidth="3" /><rect x="-40" y="16" width="80" height="10" rx="5" fill="#b45309" /><circle cx="0" cy="32" r="9" fill="#92400e" /></g>
      <g className="bsWaves" stroke="#fde68a" strokeWidth="4" fill="none" strokeLinecap="round"><path d="M 46 -20 q 12 14 0 28" /><path d="M 58 -30 q 20 24 0 48" /><path d="M -46 -20 q -12 14 0 28" /><path d="M -58 -30 q -20 24 0 48" /></g>
    </g>);
    if (t === 'drum') return g(<g>
      <ellipse cx="0" cy="34" rx="56" ry="10" fill="#000" opacity="0.25" />
      <path d="M -50 -20 V 26 Q 0 44 50 26 V -20 Z" fill="#dc2626" stroke="#ff6e6e" strokeWidth="3" />
      <path d="M -50 -14 L -20 26 L 10 -14 L 40 26" stroke="#fde68a" strokeWidth="4" fill="none" />
      <ellipse cx="0" cy="-20" rx="50" ry="14" fill="#fef3c7" stroke="#ffe26e" strokeWidth="3" />
      <g className="bsBeat"><path d="M -30 -70 L -8 -26" stroke="#78350f" strokeWidth="6" strokeLinecap="round" /><circle cx="-32" cy="-74" r="8" fill="#fca5a5" /></g>
      <g className="bsWaves" stroke="#fde68a" strokeWidth="4" fill="none" strokeLinecap="round"><path d="M 60 -40 q 14 14 0 28" /><path d="M 74 -52 q 24 26 0 52" /></g>
    </g>);
    if (t === 'song') return g(<g>
      <Buddy kind="bunny" x={0} y={50} size={0.58} mood="happy" talking />
      <g className="bsNotes" fill="#f9a8d4"><text x="-58" y="-60" fontSize="28">♪</text><text x="34" y="-80" fontSize="32">♫</text></g>
    </g>);
    if (t === 'kitty') return g(<g className="bsRub"><Buddy kind="cat" x={0} y={38} size={0.5} mood="happy" />
      <g className="bsNotes" stroke="#fbcfe8" strokeWidth="3" fill="none" strokeLinecap="round"><path d="M 30 -62 q 6 -6 12 0 t 12 0" /><path d="M 34 -76 q 6 -6 12 0 t 12 0" /></g></g>);
    if (t === 'cookies') return g(<g>
      <rect x="-66" y="-46" width="132" height="104" rx="10" fill="url(#bsMetal)" stroke="#334155" strokeWidth="3" />
      <rect x="-52" y="-24" width="104" height="66" rx="8" fill="#cbd5e1" stroke="#cbd5e1" strokeWidth="3" />
      <rect x="-40" y="-14" width="80" height="8" rx="4" fill="#64748b" />
      {[-36, -10, 16, 42].map(cx => <circle key={cx} cx={cx} cy="-36" r="5" fill="#0f172a" />)}
      <g className="bsSteam" stroke="#fde68a" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8">{[-24, 0, 24].map(sx => <path key={sx} d={`M ${sx} -56 q -10 -14 0 -28 q 10 -14 0 -28`} />)}</g>
    </g>);
    if (t === 'soup') return g(<g>
      <rect x="-70" y="30" width="140" height="22" rx="6" fill="#334155" /><circle cx="-36" cy="30" r="6" fill="#f97316" /><circle cx="36" cy="30" r="6" fill="#f97316" />
      <path d="M -48 -20 V 22 Q -48 30 -40 30 H 40 Q 48 30 48 22 V -20 Z" fill="#0ea5e9" stroke="#6ed2ff" strokeWidth="3" />
      <path d="M -60 -14 h 12 M 48 -14 h 12" stroke="#075985" strokeWidth="7" strokeLinecap="round" />
      <path d="M -52 -20 Q 0 -40 52 -20 Z" fill="#38bdf8" stroke="#6ed2ff" strokeWidth="3" /><circle cx="0" cy="-34" r="6" fill="#075985" />
      <g className="bsSteam" stroke="#f8fafc" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.9">{[-24, 0, 24].map(sx => <path key={sx} d={`M ${sx} -46 q -10 -14 0 -28 q 10 -14 0 -28`} />)}</g>
    </g>);
    if (t === 'rainbow') return g(<g>
      <rect x="-72" y="-70" width="144" height="120" rx="8" fill="#7dd3fc" stroke="#f8fafc" strokeWidth="7" />
      <g className="bsGlow">{['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((c, i) => <path key={c} d={`M ${-56 + i * 7} 40 A ${56 - i * 7} ${56 - i * 7} 0 0 1 ${56 - i * 7} 40`} stroke={c} strokeWidth="7" fill="none" />)}</g>
      <path d="M 0 -70 V 50 M -72 -10 H 72" stroke="#f8fafc" strokeWidth="5" />
    </g>);
    return g(<g className="bsGlow">
      <rect x="-40" y="-26" width="80" height="62" rx="6" fill="#8b5cf6" stroke="#9a6eff" strokeWidth="3" />
      <rect x="-8" y="-26" width="16" height="62" fill="#fde047" /><rect x="-40" y="-2" width="80" height="14" fill="#fde047" />
      <path d="M 0 -26 q -26 -26 -30 -4 q 10 6 30 4 q 26 -26 30 -4 q -10 6 -30 4" fill="#fde047" stroke="#ffe86e" strokeWidth="2" />
    </g>);
  };

  // A cover drawn where it is worn on Bear, or as a thing on the shelf.
  const SHELF = { mask: { x: 86, y: 128 }, muffs: { x: 86, y: 210 }, peg: { x: 86, y: 292 }, mitts: { x: 86, y: 374 } };
  const icon = c => {
    if (c === 'mask') return <g><rect x="-40" y="-14" width="80" height="28" rx="14" fill="#6d28d9" stroke="#a76eff" strokeWidth="3" /><path d="M -22 -2 q 8 6 16 0 M 6 -2 q 8 6 16 0" stroke="#fde047" strokeWidth="3" fill="none" strokeLinecap="round" /><text x="-34" y="-16" fontSize="14">✨</text></g>;
    if (c === 'muffs') return <g><path d="M -30 8 Q -30 -34 0 -34 Q 30 -34 30 8" stroke="#475569" strokeWidth="7" fill="none" /><circle cx="-30" cy="10" r="17" fill="#f472b6" stroke="#ff6eba" strokeWidth="3" /><circle cx="30" cy="10" r="17" fill="#f472b6" stroke="#ff6eba" strokeWidth="3" /><circle cx="-34" cy="5" r="5" fill="#fbcfe8" /><circle cx="26" cy="5" r="5" fill="#fbcfe8" /></g>;
    if (c === 'peg') return <g transform="rotate(-20)"><rect x="-8" y="-30" width="16" height="60" rx="5" fill="#d6a36a" stroke="#ffbb6e" strokeWidth="3" /><rect x="-10" y="-4" width="20" height="10" rx="3" fill="#94a3b8" stroke="#6eaaff" strokeWidth="2" /></g>;
    return <g>{[-1, 1].map(d => <g key={d} transform={`translate(${d * 20} 0)`}><path d="M -14 22 V -10 Q -14 -26 0 -26 Q 14 -26 14 -10 V 22 Z" fill="#ef4444" stroke="#ff6e6e" strokeWidth="3" /><ellipse cx={d * 14} cy="-4" rx="7" ry="10" fill="#ef4444" stroke="#ff6e6e" strokeWidth="3" /><rect x="-15" y="14" width="30" height="10" rx="4" fill="#fef2f2" /></g>)}</g>;
  };
  const wornShape = c => {
    if (c === 'mask') return <g><rect x="-50" y="-130" width="100" height="28" rx="14" fill="#6d28d9" stroke="#a76eff" strokeWidth="3" /><path d="M -24 -118 q 9 7 18 0 M 6 -118 q 9 7 18 0" stroke="#fde047" strokeWidth="3" fill="none" strokeLinecap="round" /></g>;
    if (c === 'muffs') return <g><path d="M -34 -140 Q -36 -178 0 -180 Q 36 -178 34 -140" stroke="#475569" strokeWidth="7" fill="none" /><circle cx="-36" cy="-140" r="19" fill="#f472b6" stroke="#ff6eba" strokeWidth="3" /><circle cx="36" cy="-140" r="19" fill="#f472b6" stroke="#ff6eba" strokeWidth="3" /></g>;
    if (c === 'peg') return <g transform="translate(0 -92) rotate(-20)"><rect x="-7" y="-20" width="14" height="40" rx="5" fill="#d6a36a" stroke="#ffbb6e" strokeWidth="3" /><rect x="-9" y="-3" width="18" height="8" rx="3" fill="#94a3b8" stroke="#6eaaff" strokeWidth="2" /></g>;
    return <g>{[-1, 1].map(d => <g key={d} transform={`translate(${d * 44} -42) rotate(${d * -18})`}><path d="M -13 18 V -14 Q -13 -28 0 -28 Q 13 -28 13 -14 V 18 Z" fill="#ef4444" stroke="#ff6e6e" strokeWidth="3" /><rect x="-14" y="12" width="28" height="9" rx="4" fill="#fef2f2" /></g>)}</g>;
  };
  const HIT = { mask: [[-54, -148, 108, 52]], muffs: [[-62, -200, 124, 52]], peg: [[-28, -96, 56, 52]], mitts: [[-72, -78, 54, 64], [18, -78, 54, 64], [-18, -60, 36, 46]] };
  const cover = c => {
    if (wearing(c)) {
      return <g key={c} {...dnd.item('cover-' + c)} transform={`translate(${BEAR.x} ${BEAR.y}) scale(${BEAR.s})`} aria-label={c}>
        {HIT[c].map(([x, y, w, h], k) => <rect key={k} x={x} y={y} width={w} height={h} fill="transparent" />)}
        <g style={{ pointerEvents: 'none' }}>{wornShape(c)}</g>
      </g>;
    }
    const p = dnd.pos('cover-' + c, SHELF[c]), held = dnd.held === 'cover-' + c;
    return <g key={c} {...dnd.item('cover-' + c)} transform={`translate(${p.x} ${p.y}) scale(${held ? 1.12 : 1})`} aria-label={c}>
      <rect x="-50" y="-38" width="100" height="76" rx="12" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>{icon(c)}</g>
    </g>;
  };

  const cloud = () => <g transform={`translate(${BEAR.x} 60)`} style={{ pointerEvents: 'none' }}>
    <circle cx={BEAR.x > 0 ? -60 : 0} cy="148" r="6" fill="#f8fafc" opacity="0.9" />
    <circle cx="-44" cy="128" r="9" fill="#f8fafc" opacity="0.9" />
    <g fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2">
      <ellipse cx="0" cy="40" rx="118" ry="52" />
      <circle cx="-70" cy="24" r="34" /><circle cx="-20" cy="2" r="40" /><circle cx="40" cy="6" r="36" /><circle cx="84" cy="34" r="30" />
    </g>
    <ellipse cx="0" cy="40" rx="116" ry="50" fill="#f8fafc" stroke="#f8fafc" strokeWidth="2.5" />
    {noticed.length
      ? noticed.map((t, k) => <text key={t} x={(k - (noticed.length - 1) / 2) * 66} y="56" textAnchor="middle" fontSize="44">{EMOJI[t]}</text>)
      : <text x="0" y="52" textAnchor="middle" fontSize="40" fill="#94a3b8">…</text>}
  </g>;

  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="bsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#814f25" /><stop offset="1" stopColor="#6c421f" /></linearGradient>
          <linearGradient id="bsGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b45309" /><stop offset="0.4" stopColor="#fde047" /><stop offset="1" stopColor="#a16207" /></linearGradient>
          <linearGradient id="bsMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1f5f9" /><stop offset="1" stopColor="#94a3b8" /></linearGradient>
          <linearGradient id="bsFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3e2512" /><stop offset="1" stopColor="#2c180d" /></linearGradient>
          <radialGradient id="bsLamp"><stop offset="0" stopColor="#fff7ed" stopOpacity="0.9" /><stop offset="1" stopColor="#fff7ed" stopOpacity="0" /></radialGradient>
        </defs>
        <style>{`.bsSwing{transform-origin:0 -46px;animation:bsSwing 1s ease-in-out infinite alternate}@keyframes bsSwing{from{transform:rotate(-16deg)}to{transform:rotate(16deg)}}
.bsWaves{animation:bsWaves 1s ease-out infinite}@keyframes bsWaves{0%{opacity:0}40%{opacity:1}100%{opacity:0}}
.bsBeat{transform-origin:-8px -26px;animation:bsBeat .45s ease-in infinite alternate}@keyframes bsBeat{to{transform:rotate(-24deg)}}
.bsNotes{animation:bsNotes 1.8s ease-in-out infinite alternate}@keyframes bsNotes{to{transform:translateY(-10px)}}
.bsRub{animation:bsRub 1.6s ease-in-out infinite alternate}@keyframes bsRub{to{transform:translateX(-26px)}}
.bsSteam{animation:bsSteam 2s ease-out infinite}@keyframes bsSteam{0%{opacity:0;transform:translateY(8px)}40%{opacity:.9}100%{opacity:0;transform:translateY(-14px)}}
.bsGlow{animation:bsGlow 1.4s ease-in-out infinite alternate}@keyframes bsGlow{to{opacity:.65}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} rx="14" fill="url(#bsWall)" />
          {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M ${k * 60 + 20} 0 V 330`} stroke="#fbbf24" strokeWidth="14" opacity="0.08" />)}
          <circle cx="300" cy="40" r="160" fill="url(#bsLamp)" />
          <path d={`M 0 330 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#bsFloor)" />
          {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M 0 ${348 + k * 22} H ${W}`} stroke="#451a03" strokeOpacity="0.35" strokeWidth="2" />)}
          <ellipse cx="300" cy="412" rx="170" ry="30" fill="#be123c" opacity="0.85" /><ellipse cx="300" cy="412" rx="140" ry="22" fill="none" stroke="#fda4af" strokeWidth="3" strokeDasharray="10 8" />
          {/* the shelf of covers */}
          <rect x="22" y="90" width="128" height="334" rx="12" fill="#92400e" stroke="#ffa56e" strokeWidth="3" />
          <rect x="32" y="100" width="108" height="314" rx="8" fill="#451a03" opacity="0.55" />
          {[166, 248, 330].map(y => <rect key={y} x="26" y={y} width="120" height="8" rx="3" fill="#b45309" />)}
        </g>
        <rect {...dnd.zone('shelf')} x="22" y="90" width="128" height="334" fill="transparent" />
        {things.map((t, k) => thing(t, k))}
        <rect {...dnd.zone('bear')} x={ZONES.bear.x} y={ZONES.bear.y} width={ZONES.bear.w} height={ZONES.bear.h} fill="transparent" />
        <g style={{ pointerEvents: 'none' }}><Buddy id="bear" kind="bear" x={BEAR.x} y={BEAR.y} size={BEAR.s} mood={noticed.length ? 'happy' : 'calm'} /></g>
        {cloud()}
        {COVERS.filter(c => dnd.held !== 'cover-' + c).map(cover)}
        {dnd.held && cover(String(dnd.held).replace('cover-', ''))}
      </svg>
    </Panel>
  );
}
