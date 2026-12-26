function Display({ params, lumina }) {
  // Leaf Kitchen (grades 3-5): a plant in a pot under the sky, with a cut-away leaf. The leaf makes sugar only while
  // light, water and air all reach it: drops of sugar run down into a jar, and every full jar grows the plant a new leaf.
  // The child moves the cloud off the sun (or brings the lamp at night), waters the pot, and peels tape off the leaf's
  // air holes. Take any one away and the drops stop.
  // params.water: 0 (a dry pot) or 1. params.cloud: true starts the cloud over the sun. params.taped: true tapes the
  // air holes. params.night: true (no sun; a lamp on the grass). params.jars: jars to fill (1-2). params.say: true asks
  // what the leaf is missing at the start.
  const W = 680, H = 460;
  const night = !!params.night;
  const target = Math.max(1, Math.min(3, Number(params.jars) || 1));
  const [water, setWater] = useState(Number(params.water) === 0 ? 0 : 1);
  const [taped, setTaped] = useState(!!params.taped);
  const [sugar, setSugar] = useState(0);
  const [jars, setJars] = useState(0);
  const [pouring, setPouring] = useState(0);
  const svgRef = useRef(null);
  const ZONES = night
    ? { ground: { x: 392, y: 280, w: 90, h: 120 }, 'by-plant': { x: 60, y: 120, w: 150, h: 150 } }
    : { 'over-sun': { x: 20, y: 10, w: 170, h: 120 }, 'sky-away': { x: 420, y: 10, w: 240, h: 110 } };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 50, start: night ? { lamp: 'ground' } : { cloud: params.cloud ? 'over-sun' : 'sky-away' } });
  const light = night ? dnd.at.lamp === 'by-plant' : dnd.at.cloud !== 'over-sun';
  const air = !taped, wet = water > 0;
  const working = light && wet && air;

  // What the leaf is missing at the start, the same whatever the child does: the said answer.
  const missing = !night && params.cloud ? 'light' : Number(params.water) === 0 ? 'water' : 'air';
  useEffect(() => {
    if (params.say) lumina.answer(missing, [
      { says: 'soil', because: 'thinks a plant eats the soil to grow' },
      ...(missing !== 'water' ? [{ says: 'water', because: 'thinks a plant that is not growing always needs more water' }] : []),
      ...(missing !== 'light' ? [{ says: 'light', because: 'thinks the sun is the only thing a leaf needs' }] : []),
    ].slice(0, 3), ['light', 'water', 'soil', 'air']);
  }, []);

  // The kitchen runs on a clock: a jar takes about three seconds of sugar.
  useEffect(() => {
    if (!working) return undefined;
    const t = setInterval(() => setSugar(s => {
      if (s + 1 >= 12) { setJars(j => j + 1); playSound('pop', { loud: 0.4 }); return 0; }
      return s + 1;
    }), 250);
    return () => clearInterval(t);
  }, [working]);

  const pour = () => {
    setPouring(k => k + 1); setWater(1); playSound('splash', { loud: 0.4 });
  };
  const peel = () => { setTaped(t => !t); playSound('click', { loud: 0.3 }); };

  const goal = jars >= target;
  useEffect(() => {
    lumina.goal(goal);
    lumina.scene({
      sky: night ? (light ? 'night; the lamp shines on the leaf' : 'night; the lamp stands on the grass, away from the leaf')
        : light ? 'the sun shines on the leaf' : 'a cloud covers the sun',
      potSoil: wet ? 'wet' : 'dry',
      airHoles: taped ? 'taped over' : 'open',
      sugarDrops: working ? 'running into the jar' : 'none',
      jarsFilled: jars,
      jarsWanted: target,
      newLeaves: jars,
    });
  }, [light, wet, taped, jars, working]);

  // The plant: a stem from the pot, the big cut-away leaf, and a small new leaf for every full jar.
  const STEM_X = 300, POT_Y = 360, LEAF = { x: 300, y: 170 };
  const newLeaf = (k) => {
    const y = 300 - k * 26, side = k % 2 ? 1 : -1;
    return <g key={k} className="lkGrow" transform={`translate(${STEM_X} ${y}) scale(${side} 1)`}>
      <path d="M 0 0 C 14 -16 44 -18 58 -4 C 40 10 16 12 0 0 Z" fill="url(#lkLeaf)" stroke="#86efac" strokeWidth="1.5" />
      <path d="M 2 -1 H 50" stroke="#d9f99d" strokeWidth="1.4" opacity="0.7" />
    </g>;
  };
  const jarFill = sugar / 12;

  return (
    <Panel title="Leaf Kitchen" caption="Drag the cloud or the lamp. Tap the watering can. Tap the tape on the leaf.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="lkLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#166534" /><stop offset="1" stopColor="#4ade80" /></linearGradient>
          <linearGradient id="lkPot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7c2d12" /><stop offset="0.5" stopColor="#c2410c" /><stop offset="1" stopColor="#7c2d12" /></linearGradient>
          <linearGradient id="lkGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e0f2fe" stopOpacity="0.25" /><stop offset="0.3" stopColor="#f8fafc" stopOpacity="0.08" /><stop offset="1" stopColor="#e0f2fe" stopOpacity="0.2" /></linearGradient>
          <radialGradient id="lkLamp"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.55" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <clipPath id="lkCut"><circle cx={LEAF.x + 8} cy={LEAF.y} r="44" /></clipPath>
        </defs>
        <style>{`.lkDrop{animation:lkDrop 1s linear infinite}@keyframes lkDrop{from{offset-distance:0%;opacity:1}to{offset-distance:100%;opacity:.9}}
.lkRay{animation:lkRay 1.2s linear infinite}@keyframes lkRay{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
.lkAir{animation:lkAir 1.6s ease-in infinite}@keyframes lkAir{from{transform:translate(-40px,18px);opacity:0}30%{opacity:1}to{transform:translate(0,0);opacity:0}}
.lkUp{animation:lkUp 1.4s linear infinite}@keyframes lkUp{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
.lkGrow{transform-box:fill-box;transform-origin:0 50%;animation:lkGrow .8s ease-out}@keyframes lkGrow{from{transform:scale(.1)}}
.lkCell{animation:lkCell 1s ease-in-out infinite alternate}@keyframes lkCell{to{opacity:.55}}
.lkPour{transform-box:fill-box;transform-origin:80% 70%;animation:lkPour 1.2s ease-in-out}@keyframes lkPour{40%,70%{transform:rotate(-28deg)}}`}</style>
        <Art.Scene w={W} h={H} place="garden" time={night ? 'night' : 'day'} ground={392} sun={false} moon={night} clouds={0} decor={false} life={false}>
        {/* the sun, and the light that reaches the leaf */}
        {!night && <g style={{ pointerEvents: 'none' }}><Art.Sun x={96} y={66} r={34} /></g>}
        {light && <g style={{ pointerEvents: 'none' }}>{[[-34, 0], [-14, 26], [6, -20]].map(([dx, dy], k) => {
          const from = night ? { x: 150, y: 190 } : { x: 128, y: 92 };
          return <path key={k} className="lkRay" d={`M ${from.x + dx * 0.3} ${from.y + dy * 0.3} L ${LEAF.x - 70 + dx} ${LEAF.y + dy}`} stroke="#fde68a" strokeWidth="3" strokeDasharray="8 4" strokeLinecap="round" opacity="0.85" />;
        })}</g>}
        {/* the pot and its soil */}
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={STEM_X} y={POT_Y + 76} w={120} />
          <path d={`M ${STEM_X - 66} ${POT_Y} H ${STEM_X + 66} L ${STEM_X + 52} ${POT_Y + 74} H ${STEM_X - 52} Z`} fill="url(#lkPot)" stroke="#fdba74" strokeWidth="2" strokeLinejoin="round" />
          <path d={`M ${STEM_X - 66} ${POT_Y} H ${STEM_X + 66} L ${STEM_X + 52} ${POT_Y + 74} H ${STEM_X - 52} Z`} fill={Art.fill.sheen} />
          <rect x={STEM_X - 72} y={POT_Y - 12} width="144" height="16" rx="5" fill="#c2410c" stroke="#fdba74" strokeWidth="2" />
          <ellipse cx={STEM_X} cy={POT_Y - 10} rx="64" ry="8" fill={wet ? '#3b2412' : '#a16207'} stroke={wet ? '#7dd3fc' : '#fcd34d'} strokeWidth="1.5" />
          {!wet && [[-30, -11], [6, -9], [32, -12]].map(([x, y], k) => <path key={k} d={`M ${STEM_X + x} ${POT_Y + y} l 6 3 l -3 4`} stroke="#713f12" strokeWidth="1.5" fill="none" />)}
          {/* the stem, with water climbing it while the soil is wet */}
          <path d={`M ${STEM_X} ${POT_Y - 10} C ${STEM_X - 6} 300 ${STEM_X + 6} 250 ${STEM_X} ${LEAF.y + 30}`} stroke="#4d7c0f" strokeWidth="12" fill="none" strokeLinecap="round" />
          <path d={`M ${STEM_X} ${POT_Y - 10} C ${STEM_X - 6} 300 ${STEM_X + 6} 250 ${STEM_X} ${LEAF.y + 30}`} stroke="#84cc16" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
          {wet && <path className="lkUp" d={`M ${STEM_X} ${POT_Y - 12} C ${STEM_X - 6} 300 ${STEM_X + 6} 250 ${STEM_X} ${LEAF.y + 30}`} stroke="#38bdf8" strokeWidth="4" strokeDasharray="10 5" fill="none" strokeLinecap="round" />}
          {Array.from({ length: jars }, (_, k) => newLeaf(k))}
        </g>
        {/* the big leaf, cut away to show its kitchen */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${LEAF.x - 150} ${LEAF.y} C ${LEAF.x - 90} ${LEAF.y - 96} ${LEAF.x + 90} ${LEAF.y - 96} ${LEAF.x + 150} ${LEAF.y} C ${LEAF.x + 90} ${LEAF.y + 96} ${LEAF.x - 90} ${LEAF.y + 96} ${LEAF.x - 150} ${LEAF.y} Z`} fill="url(#lkLeaf)" stroke="#86efac" strokeWidth="2.5" />
          <path d={`M ${LEAF.x - 146} ${LEAF.y} H ${LEAF.x + 140}`} stroke="#d9f99d" strokeWidth="3" opacity="0.7" />
          {[-100, -60, 60, 100].map(dx => <path key={dx} d={`M ${LEAF.x + dx} ${LEAF.y} l ${dx > 0 ? 26 : -26} -40 M ${LEAF.x + dx} ${LEAF.y} l ${dx > 0 ? 26 : -26} 40`} stroke="#bbf7d0" strokeWidth="1.6" opacity="0.6" />)}
          <path d={`M ${LEAF.x - 150} ${LEAF.y} C ${LEAF.x - 90} ${LEAF.y - 96} ${LEAF.x + 90} ${LEAF.y - 96} ${LEAF.x + 150} ${LEAF.y} C ${LEAF.x + 90} ${LEAF.y + 96} ${LEAF.x - 90} ${LEAF.y + 96} ${LEAF.x - 150} ${LEAF.y} Z`} fill={Art.fill.sheen} />
          <circle cx={LEAF.x + 8} cy={LEAF.y} r="47" fill="#052e16" stroke="#fef08a" strokeWidth="2.5" />
          <g clipPath="url(#lkCut)">{Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => <g key={r + '-' + c} transform={`translate(${LEAF.x - 32 + c * 20} ${LEAF.y - 40 + r * 20 + (c % 2) * 8})`}>
            <rect x="-9" y="-8" width="18" height="16" rx="6" fill="#14532d" stroke="#4ade80" strokeWidth="1.2" />
            <ellipse className={working ? 'lkCell' : ''} rx="5" ry="3" fill={working ? '#a3e635' : '#3f6212'} />
          </g>))}</g>
          {/* the air holes on the leaf, and air going in while they are open */}
          {[[-112, 22], [-96, 36], [-80, 46]].map(([dx, dy], k) => <g key={k} transform={`translate(${LEAF.x + dx} ${LEAF.y + dy})`}>
            <ellipse rx="7" ry="4.5" fill="#bbf7d0" /><ellipse rx="3.5" ry="1.6" fill="#052e16" />
            {air && <g className="lkAir" style={{ animationDelay: k * 0.4 + 's' }}><circle r="4" fill="#e2e8f0" opacity="0.8" /></g>}
          </g>)}
        </g>
        {/* the tape over the air holes */}
        {taped && <g id="tape" onClick={peel} style={{ cursor: 'pointer' }} aria-label="tape">
          <rect x={LEAF.x - 158} y={LEAF.y + 6} width="114" height="44" fill="transparent" />
          <g transform={`translate(${LEAF.x - 98} ${LEAF.y + 34}) rotate(28)`}><rect x="-50" y="-11" width="100" height="22" rx="2" fill="#e5e7eb" opacity="0.94" stroke="#f8fafc" strokeWidth="1.5" /><path d="M -50 -11 l -4 5 l 4 5 l -4 5 l 4 6 M 50 -11 l 4 5 l -4 5 l 4 5 l -4 6" stroke="#f8fafc" strokeWidth="1.2" fill="none" /></g>
        </g>}
        {!taped && params.taped && <rect id="holes" onClick={peel} x={LEAF.x - 158} y={LEAF.y + 6} width="114" height="44" fill="transparent" style={{ cursor: 'pointer' }} aria-label="air holes" />}
        {/* sugar drops running from the leaf down into the jar */}
        <path d={`M ${LEAF.x + 120} ${LEAF.y + 30} C ${LEAF.x + 170} ${LEAF.y + 80} 520 240 530 300`} stroke="#fef3c7" strokeWidth="2" strokeDasharray="3 6" fill="none" opacity="0.5" style={{ pointerEvents: 'none' }} />
        {working && [0, 0.33, 0.66].map(d => <circle key={d} className="lkDrop" r="6" fill="#fde68a" stroke="#fffbeb" strokeWidth="1.5"
          style={{ offsetPath: `path('M ${LEAF.x + 120} ${LEAF.y + 30} C ${LEAF.x + 170} ${LEAF.y + 80} 520 240 530 300')`, animationDelay: d + 's', pointerEvents: 'none' }} />)}
        {/* the jar of sugar, and the jars already filled */}
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={530} y={392} w={70} />
          <rect x="496" y={392 - 78 * jarFill} width="68" height={78 * jarFill} fill="#fde68a" />
          <path d="M 492 300 h 76 v 88 q 0 6 -6 6 h -64 q -6 0 -6 -6 z" fill="url(#lkGlass)" stroke="#e0f2fe" strokeWidth="2.5" />
          <rect x="488" y="292" width="84" height="12" rx="4" fill="#a16207" stroke="#fcd34d" strokeWidth="1.5" />
          {Array.from({ length: jars }, (_, k) => <g key={k} transform={`translate(${600 + (k % 2) * 34} ${352 - Math.floor(k / 2) * 46})`}>
            <path d="M -14 -18 h 28 v 34 q 0 3 -3 3 h -22 q -3 0 -3 -3 z" fill="#fde68a" stroke="#fef3c7" strokeWidth="1.5" /><rect x="-16" y="-22" width="32" height="6" rx="2" fill="#a16207" />
          </g>)}
        </g>
        {Object.keys(ZONES).map(z => <rect key={z} {...dnd.zone(z)} x={ZONES[z].x} y={ZONES[z].y} width={ZONES[z].w} height={ZONES[z].h} fill="transparent" />)}
        {/* the watering can: tap it to water the pot */}
        <g id="can" onClick={pour} style={{ cursor: 'pointer' }} aria-label="watering can">
          <rect x="70" y="300" width="130" height="96" fill="transparent" />
          <g key={pouring} className={pouring ? 'lkPour' : ''}><Drawn thing="watering-can" x={136} y={350} textAnchor="middle" dominantBaseline="middle" fontSize={84} /></g>
        </g>
        {/* the light: the cloud by day, the lamp at night */}
        {night ? <g {...dnd.item('lamp')} transform={(() => { const p = dnd.pos('lamp', dnd.at.lamp === 'by-plant' ? { x: 130, y: 196 } : { x: 436, y: 346 }); return `translate(${p.x} ${p.y}) scale(${dnd.held === 'lamp' ? 1.1 : 1})`; })()} aria-label="lamp">
            {light && <circle r="80" fill="url(#lkLamp)" style={{ pointerEvents: 'none' }} />}
            <rect x="-50" y="-56" width="100" height="112" fill="transparent" />
            <g style={{ pointerEvents: 'none' }}><Drawn thing="lamp" x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize={96} /></g>
          </g>
          : <g {...dnd.item('cloud')} transform={(() => { const p = dnd.pos('cloud', dnd.at.cloud === 'over-sun' ? { x: 104, y: 70 } : { x: 560, y: 64 }); return `translate(${p.x} ${p.y}) scale(${dnd.held === 'cloud' ? 1.1 : 1})`; })()} aria-label="cloud">
            <rect x="-80" y="-46" width="160" height="92" fill="transparent" />
            <g style={{ pointerEvents: 'none' }}><Art.Cloud x={0} y={0} s={1.5} /></g>
          </g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
