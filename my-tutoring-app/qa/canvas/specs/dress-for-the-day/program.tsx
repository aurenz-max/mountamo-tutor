function Display({ params, lumina }) {
  // Dress for the Day (kindergarten to grade 1): Bear stands on the porch with the day's weather behind him and a
  // thermometer on the post. The child drags clothes from the rack onto Bear (a tap on a thing and then on Bear works
  // too); a new thing for the same part of the body sends the old one back to the rack. Many outfits are right: what
  // counts is that Bear will be warm enough, not too hot, and dry. The thermometer tells how warm it is and the sky
  // tells whether it is wet, and a bright sun on a cold day is the trap.
  // params.temp: 'hot' | 'mild' | 'cold' (where the thermometer's red line stands).
  // params.sky: 'sun' | 'rain' | 'snow'.
  // params.rack: the clothes on the rack (at most 10) from tshirt, sweater, coat, raincoat, shorts, pants, sandals,
  //   sneakers, rainboots, snowboots, sunhat, woolhat, umbrella, mittens, sunglasses.
  // params.say: true asks the child to say whether it is hot or cold out before dressing Bear.
  const W = 680, H = 460;
  const temp = ['hot', 'mild', 'cold'].includes(params.temp) ? params.temp : 'hot';
  const sky = ['sun', 'rain', 'snow'].includes(params.sky) ? params.sky : 'sun';
  const ALL = ['tshirt', 'sweater', 'coat', 'raincoat', 'shorts', 'pants', 'sandals', 'sneakers', 'rainboots', 'snowboots', 'sunhat', 'woolhat', 'umbrella', 'mittens', 'sunglasses'];
  const rack = (Array.isArray(params.rack) && params.rack.length ? params.rack : ['tshirt', 'coat', 'shorts', 'pants', 'sandals', 'snowboots']).filter(k => ALL.includes(k)).slice(0, 10);
  const SLOT = { tshirt: 'body', sweater: 'body', coat: 'body', raincoat: 'body', shorts: 'legs', pants: 'legs', sandals: 'feet', sneakers: 'feet', rainboots: 'feet', snowboots: 'feet', sunhat: 'head', woolhat: 'head', umbrella: 'hand', mittens: 'hand', sunglasses: 'face' };
  const NAME = { tshirt: 'a T-shirt', sweater: 'a sweater', coat: 'a warm winter coat', raincoat: 'a raincoat', shorts: 'shorts', pants: 'long pants', sandals: 'sandals', sneakers: 'sneakers', rainboots: 'rain boots', snowboots: 'snow boots', sunhat: 'a sun hat', woolhat: 'a wool hat', umbrella: 'an umbrella', mittens: 'mittens', sunglasses: 'sunglasses' };
  const ids = rack.map(k => 'wear-' + k);
  const svgRef = useRef(null);
  const BEAR = { x: 372, y: 420, s: 1.3 };
  const ZONES = { bear: { x: 286, y: 120, w: 176, h: 316 }, rack: { x: 12, y: 60, w: 232, h: 388 } };
  const dnd = useDragDrop({
    svgRef, zones: ZONES, reach: 36,
    onDrop: (item, zone) => {
      if (zone !== 'bear') return;
      const k = item.slice(5);
      ids.forEach(o => { if (o !== item && SLOT[o.slice(5)] === SLOT[k] && dnd.at[o] === 'bear') dnd.move(o, 'rack'); });
      playSound('pop', { loud: 0.4 });
    },
  });
  const worn = rack.filter((k, i) => dnd.at[ids[i]] === 'bear');
  const on = s => worn.find(k => SLOT[k] === s);

  // What keeps Bear right for this weather. Many outfits pass.
  const WARMTH = { tshirt: 0, sweater: 1, raincoat: 1, coat: 2 };
  const NEED = { hot: 0, mild: 1, cold: 2 }[temp];
  const body = on('body'), legs = on('legs'), feet = on('feet'), head = on('head'), hand = on('hand');
  const warmOk = body != null && WARMTH[body] === NEED && legs != null && (temp === 'hot' ? legs === 'shorts' : legs === 'pants');
  const dryOk = sky !== 'rain' || body === 'raincoat' || hand === 'umbrella';
  const feetOk = feet != null && (sky === 'rain' ? feet === 'rainboots' : sky === 'snow' ? feet === 'snowboots' : temp === 'hot' ? feet === 'sandals' || feet === 'sneakers' : feet === 'sneakers' || (temp === 'cold' && feet === 'snowboots'));
  const headOk = temp === 'cold' ? head === 'woolhat' : head !== 'woolhat';
  const handOk = !(temp === 'hot' && hand === 'mittens');
  const met = warmOk && dryOk && feetOk && headOk && handOk;

  const reading = { hot: 88, mild: 60, cold: 24 }[temp];
  const key = params.say ? (temp === 'cold' ? 'cold' : 'hot') : null;
  useEffect(() => {
    if (key === 'cold') lumina.answer('cold', [{ says: 'hot', because: 'thinks a sunny day is always warm' }], ['hot', 'cold']);
    if (key === 'hot') lumina.answer('hot', [{ says: 'cold', because: 'reads the thermometer upside down' }], ['hot', 'cold']);
  }, []);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      sky: { sun: 'bright sun', rain: 'grey clouds and rain falling', snow: 'grey clouds and snow falling' }[sky],
      thermometer: `the red line is at ${reading} degrees, in the ${temp === 'hot' ? 'red hot' : temp === 'mild' ? 'green in-between' : 'blue cold'} part`,
      bearWears: worn.length ? worn.map(k => NAME[k]).join(', ') : 'nothing yet',
      onTheRack: rack.filter(k => !worn.includes(k)).map(k => NAME[k]).join(', '),
    });
  }, [met, worn.join()]);

  // Clothes, drawn in Bear's own units (Bear is about 170 tall at size 1, standing on 0,0).
  const ink = '#0f172a';
  const DRAW = {
    tshirt: <g><path d="M -38 -92 L -60 -78 L -52 -58 L -41 -63 L -40 -34 Q 0 -26 40 -34 L 41 -63 L 52 -58 L 60 -78 L 38 -92 Q 0 -80 -38 -92 Z" fill="#38bdf8" stroke={ink} strokeWidth="3" strokeLinejoin="round" /><path d="M -14 -88 Q 0 -78 14 -88" fill="none" stroke={ink} strokeWidth="2.5" /><circle cx="0" cy="-62" r="9" fill="#fde047" /></g>,
    sweater: <g><path d="M -38 -94 L -62 -72 L -60 -32 L -46 -30 L -43 -60 L -43 -22 Q 0 -12 43 -22 L 43 -60 L 46 -30 L 60 -32 L 62 -72 L 38 -94 Q 0 -82 -38 -94 Z" fill="#a855f7" stroke={ink} strokeWidth="3" strokeLinejoin="round" />{[-70, -52].map(y => <path key={y} d={`M -42 ${y} Q 0 ${y + 8} 42 ${y}`} stroke="#e9d5ff" strokeWidth="5" fill="none" />)}<path d="M -60 -38 L -46 -36 M 60 -38 L 46 -36 M -42 -26 Q 0 -16 42 -26" stroke="#7e22ce" strokeWidth="4" fill="none" /></g>,
    coat: <g><path d="M -40 -96 L -66 -72 L -64 -28 L -48 -26 L -46 -58 L -46 -10 Q 0 0 46 -10 L 46 -58 L 48 -26 L 64 -28 L 66 -72 L 40 -96 Q 0 -84 -40 -96 Z" fill="#b91c1c" stroke={ink} strokeWidth="3" strokeLinejoin="round" /><path d="M -40 -96 Q 0 -78 40 -96 Q 0 -70 -40 -96 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><line x1="0" y1="-86" x2="0" y2="-6" stroke="#7f1d1d" strokeWidth="3" />{[-70, -50, -30].map(y => <circle key={y} cx="7" cy={y} r="3.5" fill="#fde047" />)}<rect x="-64" y="-34" width="18" height="10" rx="4" fill="#f8fafc" /><rect x="46" y="-34" width="18" height="10" rx="4" fill="#f8fafc" /></g>,
    raincoat: <g><path d="M -46 -112 Q -48 -166 0 -168 Q 48 -166 46 -112" fill="none" stroke="#facc15" strokeWidth="14" strokeLinecap="round" /><path d="M -46 -112 Q -48 -166 0 -168 Q 48 -166 46 -112" fill="none" stroke={ink} strokeWidth="2" opacity="0.4" /><path d="M -40 -96 L -66 -72 L -64 -28 L -48 -26 L -46 -58 L -46 -10 Q 0 0 46 -10 L 46 -58 L 48 -26 L 64 -28 L 66 -72 L 40 -96 Q 0 -84 -40 -96 Z" fill="#facc15" stroke={ink} strokeWidth="3" strokeLinejoin="round" /><line x1="0" y1="-90" x2="0" y2="-6" stroke="#a16207" strokeWidth="3" />{[-72, -52, -32].map(y => <rect key={y} x="-6" y={y} width="12" height="5" rx="2" fill="#a16207" />)}<path d="M -30 -80 L -26 -40" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.5" /></g>,
    shorts: <g><path d="M -36 -38 L 36 -38 L 39 -12 L 5 -12 L 0 -24 L -5 -12 L -39 -12 Z" fill="#2563eb" stroke={ink} strokeWidth="3" strokeLinejoin="round" /><path d="M -36 -32 H 36" stroke="#1e40af" strokeWidth="3" /></g>,
    pants: <g><path d="M -36 -38 L 36 -38 L 39 2 L 6 2 L 0 -22 L -6 2 L -39 2 Z" fill="#1e3a8a" stroke={ink} strokeWidth="3" strokeLinejoin="round" /><path d="M -36 -32 H 36 M -22 -20 V -2 M 22 -20 V -2" stroke="#172554" strokeWidth="2.5" /></g>,
    sandals: <g>{[-20, 20].map(x => <g key={x}><ellipse cx={x} cy="-2" rx="18" ry="5" fill="#92400e" stroke={ink} strokeWidth="2" /><path d={`M ${x - 12} -6 Q ${x} -18 ${x + 12} -6`} fill="none" stroke="#b45309" strokeWidth="5" strokeLinecap="round" /></g>)}</g>,
    sneakers: <g>{[-20, 20].map(x => <g key={x}><path d={`M ${x - 18} -2 Q ${x - 18} -20 ${x - 4} -20 L ${x + 6} -14 Q ${x + 20} -12 ${x + 20} -2 Z`} fill="#f8fafc" stroke={ink} strokeWidth="2.5" /><path d={`M ${x - 10} -12 L ${x + 10} -6`} stroke="#ef4444" strokeWidth="4" /><rect x={x - 19} y="-4" width="40" height="5" rx="2" fill="#64748b" /></g>)}</g>,
    rainboots: <g>{[-20, 20].map(x => <g key={x}><path d={`M ${x - 13} -40 H ${x + 11} V -12 Q ${x + 22} -12 ${x + 22} 0 H ${x - 15} Z`} fill="#16a34a" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" /><rect x={x - 15} y="-44" width="28" height="7" rx="3" fill="#15803d" stroke={ink} strokeWidth="2" /><path d={`M ${x - 6} -34 V -16`} stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.4" /></g>)}</g>,
    snowboots: <g>{[-20, 20].map(x => <g key={x}><path d={`M ${x - 14} -38 H ${x + 12} V -12 Q ${x + 23} -12 ${x + 23} 0 H ${x - 16} Z`} fill="#78350f" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" /><rect x={x - 18} y="-46" width="34" height="12" rx="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><rect x={x - 16} y="-5" width="40" height="6" rx="2" fill="#1e293b" /></g>)}</g>,
    sunhat: <g><ellipse cx="0" cy="-146" rx="66" ry="13" fill="#fde68a" stroke={ink} strokeWidth="3" /><path d="M -32 -148 Q -30 -186 0 -186 Q 30 -186 32 -148 Z" fill="#fde68a" stroke={ink} strokeWidth="3" /><path d="M -32 -154 Q 0 -146 32 -154 L 32 -148 Q 0 -140 -32 -148 Z" fill="#f472b6" /></g>,
    woolhat: <g><path d="M -42 -132 Q -42 -184 0 -184 Q 42 -184 42 -132 Z" fill="#ef4444" stroke={ink} strokeWidth="3" />{[-28, -14, 0, 14, 28].map(x => <line key={x} x1={x} y1="-140" x2={x * 0.8} y2="-178" stroke="#b91c1c" strokeWidth="3" />)}<rect x="-46" y="-144" width="92" height="16" rx="7" fill="#f8fafc" stroke={ink} strokeWidth="2.5" /><circle cx="0" cy="-190" r="13" fill="#f8fafc" stroke={ink} strokeWidth="2.5" /></g>,
    umbrella: <g><line x1="52" y1="-32" x2="52" y2="-186" stroke="#334155" strokeWidth="5" /><path d="M 52 -32 q 0 12 -10 12" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" /><path d="M -20 -180 Q 52 -258 124 -180 Q 106 -192 88 -180 Q 70 -194 52 -180 Q 34 -194 16 -180 Q -2 -192 -20 -180 Z" fill="#ec4899" stroke={ink} strokeWidth="3" strokeLinejoin="round" /><path d="M 52 -180 Q 46 -220 52 -244 M 16 -180 Q 24 -222 52 -244 M 88 -180 Q 80 -222 52 -244" fill="none" stroke="#9d174d" strokeWidth="2" /></g>,
    mittens: <g>{[-1, 1].map(d => <g key={d} transform={`translate(${d * 50} -32)`}><ellipse cx="0" cy="0" rx="13" ry="15" fill="#ef4444" stroke={ink} strokeWidth="2.5" /><ellipse cx={d * -11} cy="-5" rx="6" ry="8" fill="#ef4444" stroke={ink} strokeWidth="2.5" /><rect x="-12" y="-18" width="24" height="7" rx="3" fill="#f8fafc" /></g>)}</g>,
    sunglasses: <g><ellipse cx="-15" cy="-116" rx="14" ry="10" fill="#0f172a" stroke="#334155" strokeWidth="2.5" /><ellipse cx="15" cy="-116" rx="14" ry="10" fill="#0f172a" stroke="#334155" strokeWidth="2.5" /><path d="M -1 -118 Q 0 -122 1 -118 M -29 -118 L -40 -122 M 29 -118 L 40 -122" stroke="#334155" strokeWidth="3" fill="none" /><ellipse cx="-19" cy="-119" rx="4" ry="2.5" fill="#fff" opacity="0.5" /></g>,
  };
  // Where each thing's picture sits in its own units, to fit it on a rack card.
  const FIT = { tshirt: [-62, 0.62], sweater: [-60, 0.6], coat: [-54, 0.56], raincoat: [-84, 0.44], shorts: [-25, 0.8], pants: [-18, 0.72], sandals: [-8, 0.95], sneakers: [-10, 0.95], rainboots: [-22, 0.95], snowboots: [-22, 0.9], sunhat: [-164, 0.62], woolhat: [-160, 0.66], umbrella: [-140, 0.27], mittens: [-32, 0.95], sunglasses: [-116, 1.0] };
  const FIT_X = { umbrella: 52 };
  const ORDER = ['legs', 'feet', 'body', 'hand', 'face', 'head'];

  const card = (k, i) => {
    const col = i % 2, row = Math.floor(i / 2), cx = 70 + col * 112, cy = 104 + row * 76;
    const id = ids[i], held = dnd.held === id;
    const at = dnd.pos(id, { x: cx, y: cy });
    const [fy, fs] = FIT[k];
    return <g key={id}>
      <rect x={cx - 50} y={cy - 33} width="100" height="66" rx="12" fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="6 5" opacity="0.6" style={{ pointerEvents: 'none' }} />
      {dnd.at[id] !== 'bear' && <g {...dnd.item(id)} transform={`translate(${at.x} ${at.y}) scale(${held ? 1.08 : 1})`} aria-label={NAME[k]}>
        <rect x="-50" y="-33" width="100" height="66" rx="12" fill={held ? '#334155' : '#1e293b'} stroke="#64748b" strokeWidth="2.5" />
        <g transform={`scale(${fs}) translate(${-(FIT_X[k] || 0)} ${-fy})`} style={{ pointerEvents: 'none' }}>{DRAW[k]}</g>
      </g>}
    </g>;
  };
  const wornThing = s => {
    const k = on(s);
    if (!k) return null;
    const i = rack.indexOf(k), id = ids[i];
    if (dnd.dragging && dnd.held === id) {
      const p = dnd.pos(id, { x: 0, y: 0 }), [fy, fs] = FIT[k];
      return <g key={id} transform={`translate(${p.x} ${p.y}) scale(1.08)`} style={{ pointerEvents: 'none' }}>
        <rect x="-50" y="-33" width="100" height="66" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2.5" />
        <g transform={`scale(${fs}) translate(${-(FIT_X[k] || 0)} ${-fy})`}>{DRAW[k]}</g>
      </g>;
    }
    return <g key={id} {...dnd.item(id)} aria-label={NAME[k] + ' on Bear'}>
      <g transform={`translate(${BEAR.x} ${BEAR.y}) scale(${BEAR.s})`}>{DRAW[k]}</g>
    </g>;
  };

  const rainy = sky === 'rain', snowy = sky === 'snow';
  const skyFill = sky === 'sun' ? (temp === 'cold' ? '#93c5fd' : '#38bdf8') : rainy ? '#64748b' : '#94a3b8';
  return (
    <Panel title="Dress for the Day" caption="Drag clothes onto Bear, or tap one and then Bear. Drag a thing off Bear to take it off.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <radialGradient id="ddGlow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde047" stopOpacity="0.4" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <linearGradient id="ddShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="ddWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#92400e" /><stop offset="1" stopColor="#78350f" /></linearGradient>
          <linearGradient id="ddGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f8fafc" /><stop offset="0.5" stopColor="#e2e8f0" /><stop offset="1" stopColor="#cbd5e1" /></linearGradient>
          <filter id="ddSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.ddRain{animation:ddRain .8s linear infinite}@keyframes ddRain{from{transform:translate(0,-40px)}to{transform:translate(-12px,420px)}}
.ddSnow{animation:ddSnow 6s linear infinite}@keyframes ddSnow{0%{transform:translate(0,-30px)}50%{transform:translate(14px,200px)}100%{transform:translate(0,440px)}}
.ddRays{transform-origin:590px 70px;animation:ddSpin 24s linear infinite}@keyframes ddSpin{to{transform:rotate(360deg)}}
.ddCloud{animation:ddDrift 26s ease-in-out infinite alternate}@keyframes ddDrift{to{transform:translateX(40px)}}
.ddBreath{animation:ddBreath 2.6s ease-out infinite}@keyframes ddBreath{0%{transform:translate(0,0) scale(.4);opacity:0}30%{opacity:.8}100%{transform:translate(26px,-16px) scale(1.2);opacity:0}}`}</style>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill={skyFill} />
        <g style={{ pointerEvents: 'none' }}>
          {sky === 'sun' && <g>
            <circle cx="590" cy="70" r="96" fill="url(#ddGlow)" />
            <g className="ddRays">{Array.from({ length: 12 }, (_, k) => <path key={k} d="M 590 20 L 583 4 L 597 4 Z" fill="#facc15" transform={`rotate(${k * 30} 590 70)`} />)}</g>
            <circle cx="590" cy="70" r="34" fill="#fde047" stroke="#f59e0b" strokeWidth="3" />
          </g>}
          <g className="ddCloud" fill={sky === 'sun' ? '#fff' : '#cbd5e1'} opacity="0.95">
            <circle cx="300" cy="56" r="22" /><circle cx="330" cy="44" r="30" /><circle cx="362" cy="58" r="22" /><rect x="296" y="56" width="70" height="24" rx="12" />
            {sky !== 'sun' && <g><circle cx="500" cy="60" r="26" /><circle cx="540" cy="46" r="34" /><circle cx="580" cy="62" r="24" /><rect x="494" y="60" width="92" height="26" rx="13" /></g>}
          </g>
          {/* far hills and the yard */}
          <path d="M 240 300 Q 400 240 520 284 T 680 262 V 360 H 240 Z" fill={snowy ? '#e2e8f0' : temp === 'cold' ? '#a3b18a' : '#86efac'} opacity="0.75" />
          <path d={`M 240 340 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 254 Z`} fill={snowy ? '#f1f5f9' : temp === 'cold' ? '#84a98c' : '#22c55e'} />
          {rainy && [[300, 420, 50], [560, 440, 70]].map(([x, y, r], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry="10" fill="#7dd3fc" opacity="0.8" />)}
          {temp === 'cold' && sky === 'sun' && [[300, 400], [600, 430], [520, 380]].map(([x, y], k) => <path key={k} d={`M ${x - 30} ${y} l 8 -6 l 8 6 l 8 -6 l 8 6 l 8 -6 l 8 6`} stroke="#f1f5f9" strokeWidth="3" fill="none" opacity="0.8" />)}
          {/* the porch Bear stands on */}
          <path d="M 250 420 H 500 L 486 446 H 264 Z" fill="url(#ddWood)" />
          <rect x="250" y="412" width="250" height="10" rx="3" fill="#b45309" />
          {/* the thermometer on its post */}
          <rect x="590" y="110" width="18" height="320" fill="url(#ddWood)" />
          <rect x="560" y="120" width="78" height="270" rx="16" fill="#f8fafc" stroke="#64748b" strokeWidth="3" />
          <rect x="566" y="134" width="22" height="80" rx="4" fill="#fecaca" />
          <rect x="566" y="214" width="22" height="80" rx="4" fill="#bbf7d0" />
          <rect x="566" y="294" width="22" height="70" rx="4" fill="#bfdbfe" />
          <text x="577" y="182" textAnchor="middle" fontSize="18">☀️</text>
          <text x="577" y="336" textAnchor="middle" fontSize="18">❄️</text>
          <rect x="595" y="138" width="14" height="226" rx="7" fill="url(#ddGlass)" stroke="#94a3b8" strokeWidth="2" />
          <rect x="598" y={364 - (reading / 100) * 222} width="8" height={(reading / 100) * 222 + 6} rx="4" fill="#ef4444" />
          <circle cx="602" cy="372" r="13" fill="#ef4444" stroke="#94a3b8" strokeWidth="2" />
          {[0, 20, 40, 60, 80, 100].map(t => <g key={t}><line x1="610" x2="618" y1={364 - (t / 100) * 222} y2={364 - (t / 100) * 222} stroke="#475569" strokeWidth="2" /><text x="634" y={369 - (t / 100) * 222} textAnchor="middle" fontSize="13" fill="#1e293b">{t}</text></g>)}
        </g>
        {/* the clothes rack */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x="12" y="52" width="232" height="396" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <rect x="20" y="58" width="216" height="10" rx="5" fill="#94a3b8" />
          {[70, 182].map(x => <path key={x} d={`M ${x} 68 v 6 q 0 6 -6 6`} stroke="#94a3b8" strokeWidth="3" fill="none" />)}
        </g>
        <rect {...dnd.zone('rack')} x={ZONES.rack.x} y={ZONES.rack.y} width={ZONES.rack.w} height={ZONES.rack.h} fill="transparent" />
        <rect {...dnd.zone('bear')} x={ZONES.bear.x} y={ZONES.bear.y} width={ZONES.bear.w} height={ZONES.bear.h} fill="transparent" />
        <g style={{ pointerEvents: 'none' }}>
          <Buddy kind="bear" x={BEAR.x} y={BEAR.y} size={BEAR.s} mood="calm" />
          {temp === 'cold' && <ellipse className="ddBreath" cx={BEAR.x + 24} cy={BEAR.y - 128 * BEAR.s} rx="10" ry="6" fill="#f8fafc" />}
        </g>
        {ORDER.map(s => wornThing(s))}
        {rack.map((k, i) => card(k, i))}
        {rainy && <g style={{ pointerEvents: 'none' }}>{Array.from({ length: 36 }, (_, k) => <line key={k} className="ddRain" x1={250 + ((k * 61) % 430)} y1={(k * 37) % 200} x2={246 + ((k * 61) % 430)} y2={(k * 37) % 200 + 16} stroke="#bfdbfe" strokeWidth="2.5" strokeLinecap="round" style={{ animationDelay: ((k % 9) * 0.09).toFixed(2) + 's' }} />)}</g>}
        {snowy && <g style={{ pointerEvents: 'none' }}>{Array.from({ length: 28 }, (_, k) => <circle key={k} className="ddSnow" cx={250 + ((k * 53) % 430)} cy={(k * 29) % 120} r={3 + (k % 3)} fill="#fff" style={{ animationDelay: ((k % 7) * 0.8).toFixed(1) + 's' }} />)}</g>}
      </svg>
    </Panel>
  );
}
