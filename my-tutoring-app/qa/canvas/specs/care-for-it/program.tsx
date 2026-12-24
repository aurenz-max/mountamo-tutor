function Display({ params, lumina }) {
  // A place with things in it. Some are cared for, some are not: a cap left off, crayons on the floor, a tap running,
  // a light on in a room nobody is in. Tap a thing to switch it (cap on/off, tap on/off, light on/off, door open/shut).
  // Drag a loose thing to where it goes (box, shelf, a bin). Nothing says which things need care.
  // params.place: 'classroom' | 'park' | 'home'. params.things: [{ id, state }] (state: 'on'|'off' or 'home'|'out').
  // params.people: rooms with someone in them (home only: 'kitchen', 'living').
  const place = ['classroom', 'park', 'home'].includes(params.place) ? params.place : 'classroom';
  const people = Array.isArray(params.people) ? params.people : [];
  const W = 680, H = 520;

  // Every kind of thing: how it is switched or where it goes, and what care means for it.
  // tog: tap switches 'on'/'off'; careOn = the cared-for state is 'on'. put: drag to a home.
  const KINDS = {
    marker: { tog: true, name: 'red marker', on: 'with its cap on', off: 'with its cap off', careOn: () => true },
    glue: { tog: true, name: 'glue stick', on: 'with its lid on', off: 'with its lid off', careOn: () => true },
    paint: { tog: true, name: 'paint pot', on: 'with its lid on', off: 'with its lid off', careOn: () => true },
    sink: { tog: true, name: 'sink tap', on: 'running', off: 'turned off', careOn: () => false },
    crayons: { put: ['crayon-box'], name: 'crayons' },
    book: { put: ['shelf'], name: 'picture book' },
    fountain: { tog: true, name: 'water fountain', on: 'running with nobody drinking', off: 'turned off', careOn: () => false },
    can: { put: ['recycle'], name: 'empty can' },
    bottle: { put: ['recycle'], name: 'plastic bottle' },
    paper: { put: ['recycle'], name: 'newspaper' },
    peel: { put: ['trash'], name: 'banana peel' },
    wrapper: { put: ['trash'], name: 'chip bag' },
    tap: { tog: true, name: 'kitchen tap', on: 'running', off: 'turned off', careOn: () => false },
    fridge: { tog: true, name: 'fridge door', on: 'open', off: 'shut', careOn: () => false },
    'light-kitchen': { tog: true, name: 'kitchen light', on: 'on', off: 'off', careOn: () => people.includes('kitchen') },
    'light-living': { tog: true, name: 'living room light', on: 'on', off: 'off', careOn: () => people.includes('living') },
    tv: { tog: true, name: 'TV', on: 'on', off: 'off', careOn: () => false },
  };
  const things = (Array.isArray(params.things) ? params.things : [{ id: 'marker', state: 'off' }, { id: 'crayons', state: 'out' }])
    .filter(t => KINDS[t.id]);
  const start = {};
  things.forEach(t => { start[t.id] = KINDS[t.id].put ? (t.state === 'home' ? 'home' : 'out') : (t.state === 'on' ? 'on' : 'off'); });
  const [st, setSt] = useState(start);
  const [where, setWhere] = useState({}); // put things: which home they were dropped in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const has = id => st[id] !== undefined;

  const homeOf = id => (st[id] === 'home' ? (where[id] || KINDS[id].put[0]) : null);
  const cared = id => {
    const k = KINDS[id];
    if (k.put) return homeOf(id) === k.put[0];
    return (st[id] === 'on') === k.careOn();
  };
  const goalMet = things.every(t => cared(t.id));

  // Where loose things lie, and where their homes are, per place.
  const LOOSE = {
    crayons: { x: 230, y: 440 }, book: { x: 440, y: 455 },
    can: { x: 120, y: 440 }, bottle: { x: 230, y: 470 }, paper: { x: 330, y: 430 }, peel: { x: 130, y: 360 }, wrapper: { x: 300, y: 365 },
  };
  const HOMES = place === 'classroom'
    ? { 'crayon-box': { x: 430, y: 228, w: 70, h: 30, name: 'crayon box on the table' }, shelf: { x: 556, y: 150, w: 100, h: 52, name: 'top shelf' } }
    : place === 'park'
      ? { recycle: { x: 470, y: 380, w: 80, h: 100, name: 'blue recycling bin' }, trash: { x: 572, y: 380, w: 80, h: 100, name: 'grey trash bin' } }
      : {};
  const HOME_AT = {
    crayons: { 'crayon-box': { x: 465, y: 236 } }, book: { shelf: { x: 606, y: 170 } },
    can: { recycle: { x: 496, y: 372 }, trash: { x: 598, y: 372 } }, bottle: { recycle: { x: 512, y: 366 }, trash: { x: 614, y: 366 } },
    paper: { recycle: { x: 526, y: 376 }, trash: { x: 626, y: 376 } }, peel: { recycle: { x: 504, y: 380 }, trash: { x: 604, y: 380 } },
    wrapper: { recycle: { x: 520, y: 380 }, trash: { x: 620, y: 380 } },
  };
  const inHome = (p, r) => p.x >= r.x - 16 && p.x <= r.x + r.w + 16 && p.y >= r.y - 30 && p.y <= r.y + r.h + 16;

  useEffect(() => {
    lumina.goal(goalMet);
    const facts = things.map(t => {
      const k = KINDS[t.id];
      if (k.put) return 'the ' + k.name + (st[t.id] === 'home' ? ' is in the ' + HOMES[homeOf(t.id)].name : ' is lying on the ' + (place === 'park' ? 'grass' : 'floor'));
      return 'the ' + k.name + ' is ' + (st[t.id] === 'on' ? k.on : k.off);
    });
    if (place === 'home') {
      facts.push(people.includes('kitchen') ? 'someone is in the kitchen' : 'nobody is in the kitchen');
      facts.push(people.includes('living') ? 'Grandma is reading a book on the sofa in the living room' : 'nobody is in the living room');
    }
    lumina.scene({ place: { classroom: 'a classroom', park: 'a park', home: 'a house with a kitchen and a living room' }[place], things: facts });
  }, [st, where, goalMet]);

  const pointOf = e => svgPoint(svgRef.current, e);
  const toggle = id => setSt(s => ({ ...s, [id]: s[id] === 'on' ? 'off' : 'on' }));
  const grab = (id, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const hit = Object.keys(HOMES).find(h => HOME_AT[id] && HOME_AT[id][h] && inHome(p, HOMES[h]));
    if (hit) { setSt(s => ({ ...s, [id]: 'home' })); setWhere(w => ({ ...w, [id]: hit })); }
    else { setSt(s => ({ ...s, [id]: 'out' })); }
  };
  const tapProps = id => ({ id: 'thing-' + id, style: { cursor: 'pointer' }, onClick: () => toggle(id) });
  const dragProps = id => ({ id: 'thing-' + id, style: { cursor: 'grab', touchAction: 'none' }, onPointerDown: e => grab(id, e), onPointerUp: onUp, onPointerCancel: () => setDrag(null) });
  const at = id => {
    if (drag && drag.id === id && drag.x !== undefined) return { x: drag.x, y: drag.y };
    return st[id] === 'home' ? HOME_AT[id][homeOf(id)] : LOOSE[id];
  };
  const hit = (w, h) => <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="transparent" />;

  // Loose things, drawn centred on 0,0.
  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  // A box shape in one colour with light on it: up 'shade' from above, 'cylinder' for a round thing.
  const lit = (x, y, w, h, c, rx, how, line) => <g><rect x={x} y={y} width={w} height={h} rx={rx || 0} fill={c} /><rect x={x} y={y} width={w} height={h} rx={rx || 0} fill={Art.fill[how || 'shade']} stroke={line || 'none'} strokeWidth="1.5" /></g>;
  const LOOSE_PICS = {
    crayons: <g>{['#ef4444', '#3b82f6', '#22c55e', '#eab308'].map((c, i) => <g key={c} transform={`rotate(${-30 + i * 22}) translate(${i * 4 - 6}, 0)`}><path d="M -4 -18 L -1.2 -26 H 1.2 L 4 -18 Z" fill={c} />{lit(-4, -18, 8, 30, c, 1.5, 'cylinder')}<path d="M -4 -13 H 4 M -4 7 H 4" stroke="#0f172a" strokeOpacity="0.55" strokeWidth="1.6" /></g>)}</g>,
    book: <g><path d="M -25 19 H 27 V -15" stroke="#f3ead6" strokeWidth="4" fill="none" />{lit(-26, -18, 52, 36, '#7c3aed', 3, 'shade', '#c9adff')}<rect x="-26" y="-18" width="8" height="36" rx="2" fill="#3b1678" opacity="0.6" /><rect x="-13" y="-13" width="34" height="26" rx="2" fill="#fbf4dc" /><circle cx="-3" cy="-4" r="5.5" fill="#fbbf24" /><circle cx="-3" cy="-4" r="5.5" fill={Art.fill.sheen} /><path d="M -13 9 Q -2 -1 8 6 T 21 3 V 13 H -13 Z" fill="#3f9d57" /></g>,
    can: <g>{lit(-11, -18, 22, 36, '#a9b6c8', 4, 'cylinder', '#dfe8f4')}{lit(-11, -9, 22, 18, '#dc2f2f', 0, 'cylinder')}<path d="M -11 3 Q 0 -6 11 -2" stroke="#fff" strokeWidth="3" fill="none" /><ellipse cy="-16" rx="10" ry="3" fill="#dfe8f4" /><ellipse cx="1" cy="-16" rx="4" ry="1.4" fill="#1e293b" /></g>,
    bottle: <g transform="rotate(70)"><rect x="-9" y="-12" width="18" height="34" rx="6" fill="#7dd3fc" fillOpacity="0.45" stroke="#c4ecff" strokeWidth="1.5" /><rect x="-9" y="-12" width="18" height="34" rx="6" fill={Art.fill.glass} /><rect x="-5" y="-22" width="10" height="11" fill="#7dd3fc" fillOpacity="0.45" stroke="#c4ecff" strokeWidth="1.5" />{lit(-9, 0, 18, 11, '#2563eb', 0, 'cylinder')}{lit(-6, -27, 12, 6, '#2563eb', 1.5, 'cylinder')}</g>,
    paper: <g transform="rotate(-8)"><rect x="-22" y="-13" width="48" height="32" fill="#8d99ab" />{lit(-24, -16, 48, 32, '#e6e3d8', 1)}<path d="M 0 -16 V 16" stroke="#8b8878" strokeOpacity="0.5" strokeWidth="1.5" /><rect x="-20" y="-13" width="40" height="5" fill="#3f4858" />{[-4, 1, 6, 11].map(y => <path key={y} d={`M -20 ${y} H -4 M 4 ${y} H 20`} stroke="#6b7280" strokeWidth="1.8" />)}<rect x="4" y="-5" width="16" height="9" fill="#7f94ad" /></g>,
    peel: <g>{['M 0 -4 C -6 -24, -26 -6, -22 10 C -12 0, -6 -2, 0 -4 Z', 'M 0 -4 C 6 -24, 26 -6, 22 10 C 12 0, 6 -2, 0 -4 Z'].map(p => <g key={p}><path d={p} fill="#eab91c" stroke="#fff0a0" strokeWidth="1.3" /><path d={p} fill={Art.fill.shade} /></g>)}<path d="M -2 -6 C -8 -2 -9 8 -5 16 C 0 14 6 12 7 8 C 7 2 4 -4 -2 -6 Z" fill="#fbeeb0" /><path d="M -2 -6 C -8 -2 -9 8 -5 16 C 0 14 6 12 7 8 C 7 2 4 -4 -2 -6 Z" fill={Art.fill.shade} stroke="#caa01a" strokeWidth="1.2" /><path d="M -17 -4 q -3 5 -3 9 M 17 -4 q 3 5 3 9" stroke="#8a5d10" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="M 0 -6 L 2 -17" stroke="#7a5512" strokeWidth="4" strokeLinecap="round" /></g>,
    wrapper: <g transform="rotate(14)">{['M -20 -16 l 5 -5 l 5 5 l 5 -5 l 5 5 l 5 -5 l 5 5 l 5 -5 l 5 5 L 16 16 L -16 16 Z'].map(p => <g key={p}><path d={p} fill="#e8641b" /><path d={p} fill={Art.fill.cylinder} stroke="#ffc08a" strokeWidth="1.3" strokeLinejoin="round" /></g>)}<path d="M -14 -10 L -8 14 M 13 -10 L 8 12" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" /><circle r="8" fill="#fcd34d" /><circle r="8" fill={Art.fill.sheen} /></g>,
  };
  const loose = id => {
    if (!has(id)) return null;
    const p = at(id), held = drag && drag.id === id;
    return <g key={id} {...dragProps(id)} transform={`translate(${p.x}, ${p.y}) scale(${held ? 1.12 : 1})`}>{hit(64, 60)}{st[id] !== 'home' && <ellipse cx="3" cy="21" rx="28" ry="6" fill="#020617" opacity="0.55" filter={Art.filter.soft} />}{LOOSE_PICS[id]}</g>;
  };

  const lidded = (id, x, y, body, lidColor, h) => {
    if (!has(id)) return null;
    const on = st[id] === 'on';
    return <g {...tapProps(id)} transform={`translate(${x}, ${y})`}>
      <rect x="-26" y={-h - 26} width="52" height={h + 40} fill="transparent" />
      {body}
      {on ? lit(-9, -h - 12, 18, 14, lidColor, 3, 'cylinder', '#f1d9e4')
        : <g transform="rotate(80 22 0)">{lit(12, -8, 20, 16, lidColor, 3, 'cylinder', '#f1d9e4')}</g>}
    </g>;
  };
  const water = (x, y, len) => <g strokeLinecap="round"><path d={`M ${x} ${y} v ${len}`} stroke="#38bdf8" strokeWidth="6" /><path d={`M ${x - 1} ${y} v ${len}`} stroke="#e0f5ff" strokeWidth="2" /><ellipse cx={x} cy={y + len} rx="10" ry="3" fill="none" stroke="#bfe9ff" strokeWidth="1.8" /></g>;
  // A bent metal tap: a dark edge, the metal, a line of light.
  const spout = p => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={p} stroke="#5b6b82" strokeWidth="10" /><path d={p} stroke="#c6d2e2" strokeWidth="7" /><path d={p} stroke="#fff" strokeWidth="2" transform="translate(-1.2 -1.2)" /></g>;
  // The light in the room lies outside the lamp's own group, so the lamp is still what a finger taps.
  const shine = (id, x, y) => (st[id] === 'on' ? <g style={{ pointerEvents: 'none' }}><path d={`M ${x - 22} ${y + 8} L ${x - 130} 420 H ${x + 130} L ${x + 22} ${y + 8} Z`} fill={Art.fill.beam} /><Art.Glow x={x} y={y + 14} r={86} color="#fde68a" pulse={false} /></g> : null);
  const bulb = (id, x, y) => {
    if (!has(id)) return null;
    const on = st[id] === 'on', shade = `M ${x - 24} ${y + 8} Q ${x - 14} ${y - 14} ${x} ${y - 14} Q ${x + 14} ${y - 14} ${x + 24} ${y + 8} Z`;
    return <g {...tapProps(id)}>
      <rect x={x - 30} y={y - 30} width="60" height="70" fill="transparent" />
      <path d={`M ${x} ${y - 40} V ${y - 12}`} stroke="#8493aa" strokeWidth="3" /><circle cx={x} cy={y + 12} r="10" fill={on ? '#fff3b0' : '#3a465a'} stroke={on ? '#fff' : '#64748b'} strokeWidth="1.5" />
      <path d={shade} fill="#b4543a" /><path d={shade} fill={Art.fill.cylinder} stroke="#f0a58f" strokeWidth="1.5" />
    </g>;
  };
  const roomShade = (id, x, w) => (has(id) && st[id] === 'off' ? <rect x={x} y="0" width={w} height={H} fill="#020617" opacity="0.45" pointerEvents="none" /> : null);

  const classroom = () => <Art.Scene w={W} h={H} place="room" ground={300} window={{ x: 158, y: 36, w: 134, h: 90 }} life={false}>
    {/* sink */}
    <ellipse cx="80" cy="302" rx="66" ry="8" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{lit(34, 216, 82, 84, '#4f6c8c')}{[40, 77].map(x => <g key={x}><rect x={x} y="228" width="33" height="64" rx="3" fill="none" stroke="#b7cbe2" strokeOpacity="0.6" strokeWidth="1.8" /><circle cx={x === 40 ? 68 : 82} cy="258" r="2.6" fill="#dbe7f5" /></g>)}{lit(20, 200, 110, 18, '#cbd5e1', 5, 'shade', '#fff')}<ellipse cx="88" cy="204" rx="28" ry="4" fill="#5b6b82" />
    {has('sink') && <g {...tapProps('sink')}>
      <rect x="40" y="140" width="70" height="80" fill="transparent" />
      {spout('M 62 200 L 62 166 L 92 166 L 92 176')}
      {lit(52, 150, 20, 10, st.sink === 'on' ? '#38bdf8' : '#94a3b8', 4, 'shade', '#eaf3fd')}
      {st.sink === 'on' && water(92, 184, 18)}
    </g>}
    {/* table */}
    <ellipse cx="345" cy="366" rx="180" ry="9" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{[186, 492].map(x => <g key={x}>{lit(x, 274, 13, 92, '#8f5526', 2, 'cylinder')}</g>)}{lit(196, 274, 300, 12, '#6e3f1a')}{lit(170, 256, 350, 19, '#b0702f', 5, 'shade', '#e3b178')}<path d="M 186 263 Q 280 259 360 264 T 506 262" stroke="#6e3f1a" strokeOpacity="0.55" strokeWidth="1.6" fill="none" />
    {lidded('marker', 220, 252, <g>{lit(-7, -36, 14, 38, '#dc2f2f', 3, 'cylinder', '#ff9c9c')}{st.marker !== 'on' && <path d="M -4 -36 L -2 -44 H 2 L 4 -36 Z" fill="#5c0f0f" />}<rect x="-7" y="-24" width="14" height="12" fill="#fff" opacity="0.8" /></g>, '#8f1d1d', 36)}
    {lidded('glue', 290, 252, <g>{st.glue !== 'on' && lit(-8, -46, 16, 12, '#f3f0ff', 4, 'cylinder')}{lit(-11, -38, 22, 40, '#a34ff0', 4, 'cylinder', '#dcb6ff')}<rect x="-11" y="-26" width="22" height="14" fill="#fbf4dc" /><path d="M -6 -19 H 6" stroke="#6b21a8" strokeWidth="3" strokeLinecap="round" /></g>, '#5b1d8f', 38)}
    {lidded('paint', 360, 252, <g>{lit(-20, -28, 40, 30, '#dfe7f1', 5, 'cylinder', '#fff')}{lit(-20, -17, 40, 11, '#22a852', 0, 'cylinder')}{st.paint !== 'on' && <g><ellipse cy="-27" rx="18" ry="4" fill="#8493aa" /><ellipse cy="-26" rx="15" ry="2.8" fill="#22a852" /></g>}</g>, '#556276', 28)}
    <g id="crayon-box">{lit(430, 228, 70, 30, '#eab91c', 3, 'shade', '#fff0a0')}<path d="M 432 232 H 498" stroke="#7a5512" strokeOpacity="0.6" strokeWidth="4" />{['#ef4444', '#3b82f6', '#22c55e', '#a855f7'].map((q, i) => <path key={q} d={`M ${444 + i * 13} 252 v -9 l 2.5 -4 l 2.5 4 v 9 Z`} fill={q} />)}</g>
    {/* shelf */}
    <ellipse cx="612" cy="302" rx="66" ry="8" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{lit(550, 120, 112, 180, '#8a4f22', 3, 'cylinder', '#d99f66')}
    <rect id="shelf" x="556" y="150" width="100" height="52" fill="#2f170a" /><rect x="556" y="226" width="100" height="62" fill="#2f170a" />{[150, 226].map(y => <rect key={y} x="556" y={y} width="100" height="10" fill="#020617" opacity="0.5" />)}{[202, 288].map(y => <g key={y}>{lit(552, y, 108, 8, '#b0702f', 1)}</g>)}
    {[0, 1, 2, 3].map(i => <g key={i}>{lit(566 + i * 22, 236 + (i % 2) * 5, 17, 52 - (i % 2) * 5, ['#1d8fc7', '#d93656', '#22a04f', '#e08e14'][i], 2, 'cylinder')}<path d={`M ${568 + i * 22} 250 h 13 M ${568 + i * 22} 276 h 13`} stroke="#fbf4dc" strokeOpacity="0.8" strokeWidth="2" /></g>)}
  </Art.Scene>;

  const park = () => <Art.Scene w={W} h={H} place="meadow" ground={210} sun={{ x: 600, y: 66 }} clouds={2} decor={false} life={false}>
    <path d={`M 0 272 Q 340 262 ${W} 272 V 310 Q 340 304 0 312 Z`} fill="#8f8876" /><path d={`M 0 272 Q 340 262 ${W} 272 V 310 Q 340 304 0 312 Z`} fill={Art.fill.shade} />{Array.from({ length: 26 }, (_, i) => <ellipse key={i} cx={(i * 113) % 670 + 6} cy={278 + ((i * 7) % 24)} rx="4" ry="1.8" fill={i % 2 ? '#c9c2ae' : '#5f5a4c'} opacity="0.7" />)}
    <Art.Tree x={82} y={236} s={0.98} /><Art.Bush x={560} y={248} s={0.8} />
    {/* the bench */}<ellipse cx="266" cy="263" rx="74" ry="6" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{[210, 312].map(x => <g key={x}>{lit(x, 206, 8, 57, '#46546b', 2, 'cylinder')}</g>)}{[200, 214, 228].map(y => <g key={y}>{lit(198, y, 134, 10, '#a8682f', 3, 'shade', '#dba972')}</g>)}{lit(194, 238, 142, 9, '#b8743a', 3, 'shade', '#e3b178')}
    {has('fountain') && <g {...tapProps('fountain')}>
      <rect x="380" y="150" width="90" height="120" fill="transparent" />
      <ellipse cx="427" cy="270" rx="34" ry="6" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{lit(408, 262, 34, 9, '#7c8ba3', 2)}{lit(414, 200, 22, 64, '#8d9db5', 0, 'cylinder')}<path d="M 396 190 H 454 Q 452 206 434 207 H 416 Q 398 206 396 190 Z" fill="#a9b8cc" /><path d="M 396 190 H 454 Q 452 206 434 207 H 416 Q 398 206 396 190 Z" fill={Art.fill.cylinder} /><ellipse cx="425" cy="190" rx="29" ry="5" fill="#4a5870" stroke="#e6eef9" strokeWidth="2" />{lit(414, 178, 8, 12, '#c6d2e2', 2, 'cylinder')}
      {lit(438, 213, 17, 11, st.fountain === 'on' ? '#38bdf8' : '#64748b', 4, 'shade', '#dbe7f5')}
      {st.fountain === 'on' && <g fill="none" strokeLinecap="round"><path d="M 419 178 Q 432 146 446 188" stroke="#38bdf8" strokeWidth="6" /><path d="M 419 177 Q 432 145 446 187" stroke="#e0f5ff" strokeWidth="2" /><ellipse cx="444" cy="190" rx="8" ry="2.4" stroke="#bfe9ff" strokeWidth="1.6" /></g>}
    </g>}
    {[['recycle', 470, '#1f5ad1', '#1a49ad', '#a9c5ff'], ['trash', 572, '#56657c', '#435168', '#c0cde0']].map(([id, x, q, lid, line]) => <g key={id} id={id}>
      <ellipse cx={x + 44} cy="484" rx="52" ry="8" fill="#020617" opacity="0.6" filter={Art.filter.soft} />{[14, 66].map(dx => <circle key={dx} cx={x + dx} cy="479" r="7" fill="#1b2434" stroke="#7c8ba3" strokeWidth="2" />)}
      <path d={`M ${x} 382 H ${x + 80} L ${x + 74} 478 H ${x + 6} Z`} fill={q} /><path d={`M ${x} 382 H ${x + 80} L ${x + 74} 478 H ${x + 6} Z`} fill={Art.fill.cylinder} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />{lit(x - 6, 372, 92, 13, lid, 5, 'shade', line)}
      {id === 'recycle' ? <g fill="none" stroke="#eaf3ff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"><path d="M 501 438 L 508 425 Q 510 422 512 425 L 516 432 M 522 439 L 526 446 Q 527 450 523 450 H 514 M 506 450 H 497 Q 493 450 495 446 L 497 443" /><path d="M 511 432 L 517 433 L 518 427 M 518 446 L 513 450 L 518 454 M 493 442 L 498 440 L 500 446" strokeWidth="3" /></g>
        : <g><path d="M 598 424 l 28 0 l -4 32 l -20 0 Z M 595 416 H 629 V 420 H 595 Z M 607 411 h 10 v 4 h -10 Z" fill="#eaf0f8" />{[606, 612, 618].map(q2 => <path key={q2} d={`M ${q2} 430 V 450`} stroke="#435168" strokeWidth="2.5" />)}</g>}
    </g>)}
  </Art.Scene>;

  const home = () => <Art.Scene w={W} h={H} place="room" ground={420} window={false} life={false}>
    <rect width="338" height="420" rx="14" fill="#1f6f6a" opacity="0.32" /><rect x="342" width="338" height="420" rx="14" fill="#a8622a" opacity="0.32" />{lit(334, 0, 12, 420, '#7c6a58', 0, 'cylinder')}
    {/* kitchen */}
    <ellipse cx="122" cy="422" rx="112" ry="8" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{lit(20, 302, 200, 118, '#3f6485')}{[28, 92, 156].map((x, i) => <g key={x}><rect x={x} y="314" width="56" height="96" rx="4" fill="none" stroke="#b7cbe2" strokeOpacity="0.55" strokeWidth="2" /><path d={`M ${x + (i === 2 ? 9 : 47)} 344 v 18`} stroke="#dbe7f5" strokeWidth="3.5" strokeLinecap="round" /></g>)}{lit(16, 290, 208, 14, '#cbd5e1', 4, 'shade', '#fff')}<ellipse cx="112" cy="295" rx="38" ry="4.5" fill="#4a5870" />{pic('potted-plant', 42, 263, 50)}{pic('teapot', 184, 274, 42)}
    {has('tap') && <g {...tapProps('tap')}>
      <rect x="70" y="220" width="70" height="80" fill="transparent" />
      {spout('M 94 293 L 94 258 L 124 258 L 124 268')}
      {lit(84, 242, 20, 10, st.tap === 'on' ? '#38bdf8' : '#64748b', 4, 'shade', '#eaf3fd')}
      {st.tap === 'on' && water(124, 276, 18)}
    </g>}
    {has('fridge') && <g {...tapProps('fridge')}>
      <ellipse cx="290" cy="422" rx="54" ry="7" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{lit(238, 170, 92, 250, '#dbe4ef', 8, 'cylinder', '#fff')}
      {st.fridge === 'on'
        ? <g><rect x="244" y="178" width="80" height="234" rx="4" fill="#e8f6ff" /><Art.Glow x={284} y={200} r={60} color="#fff7d6" pulse={false} />{[236, 296, 356].map(y => <rect key={y} x="244" y={y} width="80" height="4" fill="#9fb8cf" />)}{pic('milk', 264, 214, 38)}{pic('apple', 300, 220, 28)}{pic('cheese', 266, 279, 34)}{pic('egg', 304, 281, 26)}{pic('lettuce', 284, 336, 40)}<path d="M 238 172 L 200 190 L 200 410 L 238 418 Z" fill="#c6d2e2" /><path d="M 238 172 L 200 190 L 200 410 L 238 418 Z" fill={Art.fill.cylinder} stroke="#fff" strokeWidth="1.5" /></g>
        : <g><path d="M 238 260 H 330" stroke="#5b6b82" strokeWidth="4" /><path d="M 240 263 H 328" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.5" />{lit(245, 200, 7, 44, '#8493aa', 3, 'cylinder')}{lit(245, 276, 7, 54, '#8493aa', 3, 'cylinder')}<circle cx="300" cy="208" r="7" fill="#e0566f" /><circle cx="300" cy="208" r="7" fill={Art.fill.sheen} /></g>}
    </g>}
    {shine('light-kitchen', 150, 40)}{bulb('light-kitchen', 150, 40)}
    {/* living room */}
    <ellipse cx="530" cy="422" rx="126" ry="9" fill="#020617" opacity="0.5" filter={Art.filter.soft} />{[430, 616].map(x => <g key={x}>{lit(x, 400, 14, 18, '#7a4a22', 2, 'cylinder')}</g>)}{lit(424, 288, 212, 70, '#6431c4', 18, 'shade', '#b797f5')}{people.includes('living') && pic('grandmother', 530, 284, 84)}{lit(432, 334, 98, 34, '#7c46e0', 10, 'shade', '#c4a8fa')}{lit(530, 334, 98, 34, '#7c46e0', 10, 'shade', '#c4a8fa')}{lit(424, 362, 212, 42, '#6431c4', 10, 'shade')}{[408, 618].map(x => <g key={x}>{lit(x, 316, 34, 90, '#6f3ad1', 15, 'cylinder', '#b797f5')}</g>)}
    {people.includes('living') && <g><path d="M 486 334 Q 530 314 574 334 L 582 372 Q 530 384 478 372 Z" fill="#17857a" /><path d="M 486 334 Q 530 314 574 334 L 582 372 Q 530 384 478 372 Z" fill={Art.fill.shade} stroke="#7fdccf" strokeWidth="1.5" />{[340, 352, 364].map(y => <path key={y} d={`M ${484 - (y - 340) * 0.2} ${y} Q 530 ${y + 11} ${576 + (y - 340) * 0.2} ${y}`} stroke="#bdf0e7" strokeOpacity="0.55" strokeWidth="2" fill="none" />)}{pic('open-book', 530, 326, 62)}</g>}
    {people.includes('kitchen') && pic('grandfather', 190, 330, 80)}
    {st.tv === 'on' && <Art.Glow x={535} y={151} r={104} color="#7dd3fc" pulse={false} />}
    {has('tv') && <g {...tapProps('tv')}>
      {lit(526, 190, 18, 16, '#56657c', 0, 'cylinder')}{lit(504, 204, 62, 7, '#56657c', 3, 'shade')}{lit(470, 110, 130, 82, '#1b2434', 7, 'shade', '#8d9db8')}<rect x="478" y="118" width="114" height="66" rx="2" fill="#0a101d" />
      {st.tv === 'on' ? <g><rect x="478" y="118" width="114" height="66" fill="#4cb4ea" /><rect x="478" y="118" width="114" height="66" fill={Art.fill.shade} opacity="0.6" /><circle cx="506" cy="138" r="10" fill="#fcd34d" /><circle cx="506" cy="138" r="10" fill={Art.fill.sheen} /><path d="M 478 184 V 170 Q 506 150 534 164 T 592 156 V 184 Z" fill="#2f9550" /><path d="M 478 184 V 170 Q 506 150 534 164 T 592 156 V 184 Z" fill={Art.fill.shade} />{pic('dog', 556, 158, 34)}</g> : <path d="M 484 178 L 530 122 H 552 L 500 180 Z" fill="#fff" opacity="0.06" />}
    </g>}
    {shine('light-living', 530, 40)}{bulb('light-living', 530, 40)}
    {roomShade('light-kitchen', 0, 340)}{roomShade('light-living', 340, 340)}
  </Art.Scene>;

  const canDrag = things.some(t => KINDS[t.id].put);
  const title = { classroom: 'Our Classroom', park: 'Our Park', home: 'Our House' }[place];
  const caption = 'Tap a thing to change it.' + (canDrag ? ' Drag a thing to move it.' : '');
  return (
    <Panel title={title} caption={caption}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        {{ classroom, park, home }[place]()}
        {Object.keys(LOOSE_PICS).map(loose)}
      </svg>
    </Panel>
  );
}
