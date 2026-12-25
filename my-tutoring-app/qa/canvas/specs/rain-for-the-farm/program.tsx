function Display({ params, lumina }) {
  // Rain for the Farm (grades 1 to 2): the water cycle as one world the child runs. A lake on the left, a farm with a
  // dry pond in the middle, a tall cold mountain on the right with a river from it down to the pond. Hold the sun and
  // it warms the lake: water rises as vapour and gathers into a cloud. Drag the cloud. A small cloud only rains when it
  // rises over the cold mountain; a full, dark cloud rains wherever it is (over the lake the water just goes back into
  // the lake). Rain on the mountain runs down the river into the pond. In winter what falls on the mountain is snow,
  // and it stays until the sun melts it. The water goes round: lake, cloud, rain or snow, river, pond.
  // params.cloud: 0 (no cloud) to 1 (a full dark cloud), the cloud over the lake at the start.
  // params.snow: 0 to 1, snow lying on the mountain at the start. params.winter: true makes what falls on the mountain snow.
  // params.pond: 'small' (one cloudful fills it) | 'big' (it takes two).
  // params.say: true asks the child whether the snow must melt or freeze to fill the pond.
  const W = 680, H = 460;
  const winter = !!params.winter;
  const big = params.pond === 'big';
  const svgRef = useRef(null);
  const LAKE_X = 190, MOUNT = { x0: 450, x1: 640 }, FARM = { x0: 260, x1: 430 };
  const start = Math.max(0, Math.min(1, Number(params.cloud) || 0));
  const [w, setW] = useState(() => ({ cloud: start, cx: LAKE_X, snow: Math.max(0, Math.min(1, Number(params.snow) || 0)), river: 0, pond: 0, lake: 1, rained: { lake: 0, farm: 0, mountain: 0 } }));
  const [drag, setDrag] = useState(null);
  const hold = useHold({
    max: 12000,
    onRelease: (id, ms) => setW(o => {
      const n = { ...o }, lift = Math.min(ms / 2600, 1 - n.cloud, n.lake), melt = Math.min(ms / 2600, n.snow);
      if (n.cloud < 0.04) n.cx = LAKE_X;
      n.cloud += lift; n.lake -= lift * 0.25; n.snow -= melt; n.river += melt;
      return n;
    }),
  });
  const sunOn = hold.held === 'sun';

  const placeOf = x => (x >= MOUNT.x0 - 10 ? 'mountain' : x >= FARM.x0 - 10 ? 'farm' : 'lake');
  const cloudX = drag ? drag.x : (w.cloud < 0.04 ? LAKE_X : w.cx);
  const raining = (() => {
    if (drag || sunOn || w.cloud < 0.04) return null;
    const at = placeOf(w.cx);
    if (at === 'mountain' || w.cloud >= 0.98) return at;
    return null;
  })();
  const rainRef = useRef(null);
  rainRef.current = { raining, sunOn };

  // The world runs on its own: sun lifts vapour into the cloud, a raining cloud empties, the river carries water down.
  useEffect(() => {
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), dt = now - last;
      last = now;
      const { raining: r } = rainRef.current;
      setW(o => {
        const n = { ...o, rained: { ...o.rained } };
        if (r) {
          const fall = Math.min(dt / 2400, n.cloud);
          n.cloud -= fall; n.rained[r] += fall;
          if (r === 'mountain') { if (winter) n.snow = Math.min(1.2, n.snow + fall); else n.river += fall; }
          if (r === 'farm') n.pond = Math.min(1, n.pond + fall * (big ? 0.75 : 1.5));
          if (r === 'lake') n.lake = Math.min(1, n.lake + fall * 0.25);
          if (n.cloud < 0.04) n.cloud = 0;
        }
        if (n.river > 0) {
          const flow = Math.min(n.river, dt / 900);
          n.river -= flow; n.pond = Math.min(1, n.pond + flow * (big ? 0.75 : 1.5));
        }
        return n;
      });
    }, 60);
    return () => clearInterval(t);
  }, []);

  const onDown = e => { e.preventDefault(); e.stopPropagation(); svgRef.current.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setDrag({ x: w.cx, dx: p.x - w.cx }); };
  const onMove = e => { if (!drag) return; const p = svgPoint(svgRef.current, e); setDrag(d => ({ ...d, x: Math.max(70, Math.min(610, p.x - d.dx)) })); };
  const onUp = e => { if (!drag) return; const p = svgPoint(svgRef.current, e), x = Math.max(70, Math.min(610, p.x - drag.dx)); setDrag(null); setW(o => ({ ...o, cx: x })); };

  const live = sunOn ? hold.ms / 2600 : 0;
  const shownCloud = Math.min(1, w.cloud + Math.min(live, w.lake));
  const shownSnow = Math.max(0, w.snow - live);
  const pondWord = w.pond >= 0.95 ? 'full' : w.pond > 0.5 ? 'more than half full' : w.pond > 0.05 ? 'a little water in it' : 'dry, with cracked mud';
  const cloudWord = shownCloud < 0.04 ? 'no cloud' : shownCloud >= 0.98 ? 'a big dark cloud full of water' : shownCloud > 0.5 ? 'a middle-sized grey cloud' : 'a small white cloud';
  const met = w.pond >= 0.95;
  useEffect(() => {
    if (params.say) lumina.answer('melt', [{ says: 'freeze', because: 'thinks frozen snow flows down like water' }], ['melt', 'freeze']);
  }, []);
  const snowWord = shownSnow > 0.6 ? 'deep snow' : shownSnow > 0.05 ? 'a little snow' : 'no snow';
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      sky: cloudWord + (shownCloud >= 0.04 ? ` over the ${placeOf(cloudX)}` : ''),
      falling: raining ? `${winter && raining === 'mountain' ? 'snow' : 'rain'} falling on the ${raining}` : 'nothing',
      sun: sunOn ? 'shining hard, vapour rising from the lake' : 'shining softly',
      mountain: `${snowWord} on the mountain`,
      river: w.river > 0.02 ? 'water running down the river' : 'the river bed is dry',
      farmPond: (big ? "a big pond, " : "a small pond, ") + pondWord,
      lake: w.lake > 0.9 ? 'full' : 'a little lower',
    });
  }, [met, cloudWord, placeOf(cloudX), raining, sunOn, snowWord, w.river > 0.02, pondWord, w.lake > 0.9]);

  // Drawing.
  const cs = 0.45 + 0.75 * shownCloud, dark = shownCloud > 0.7, cloudY = placeOf(cloudX) === 'mountain' ? 96 : 118;
  const vapour = sunOn && w.lake > 0.02;
  const POND = { x: 330, y: 406 }, PR = big ? 86 : 62;
  const lakeTop = 372 + (1 - w.lake) * 20;
  return (
    <Panel title="Rain for the Farm" caption="Hold the sun to warm the lake. Drag the cloud.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="rfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={winter ? '#1b2436' : '#0f4c9e'} /><stop offset="0.75" stopColor={winter ? '#3b4a63' : '#2474c6'} /><stop offset="1" stopColor={winter ? '#4f6485' : '#69b1e6'} /></linearGradient>
          <radialGradient id="rfGlow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde047" stopOpacity="0.45" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <linearGradient id="rfWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f86b0" /><stop offset="0.35" stopColor="#1a5a82" /><stop offset="1" stopColor="#0c2b48" /></linearGradient>
          <linearGradient id="rfRock" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2c4261" /><stop offset="0.55" stopColor="#1f2f46" /><stop offset="1" stopColor="#172334" /></linearGradient>
          <linearGradient id="rfShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <filter id="rfSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <style>{`.rfRays{transform-origin:84px 74px;animation:rfSpin 20s linear infinite}@keyframes rfSpin{to{transform:rotate(360deg)}}
.rfRaysFast{animation-duration:4s}
.rfVap{animation:rfVap 1.8s ease-out infinite}@keyframes rfVap{0%{transform:translateY(0) scaleX(1);opacity:0}25%{opacity:.75}100%{transform:translateY(-190px) scaleX(1.6);opacity:0}}
.rfDrop{animation:rfDrop .7s linear infinite}@keyframes rfDrop{from{transform:translateY(0);opacity:.9}to{transform:translateY(var(--fall));opacity:.4}}
.rfFlake{animation:rfFlake 2.2s linear infinite}@keyframes rfFlake{0%{transform:translate(0,0)}50%{transform:translate(8px,calc(var(--fall) / 2))}100%{transform:translate(0,var(--fall));opacity:.3}}
.rfFlow{stroke-dasharray:14 12;animation:rfFlow .6s linear infinite}@keyframes rfFlow{to{stroke-dashoffset:-26}}
.rfRipple{animation:rfRipple 2.4s ease-out infinite}@keyframes rfRipple{from{transform:scale(.3);opacity:.8}to{transform:scale(1.4);opacity:0}}`}</style>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#rfSky)" />
        {/* the mountain, cold at the top */}
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 400 360 L 520 150 L 556 196 L 590 128 L 680 290 V 360 Z" fill="url(#rfRock)" />
          <g strokeLinejoin="round"><path d="M 520 150 L 508 214 L 528 262 L 500 318 L 520 360 H 400 Z" fill="#dbeafe" opacity="0.1" /><path d="M 590 128 L 578 190 L 602 236 L 584 300 L 606 360 H 556 L 530 300 L 556 196 Z" fill="#dbeafe" opacity="0.12" /><path d="M 590 128 L 612 200 L 604 240 L 640 300 L 630 360 H 680 V 290 Z" fill="#020617" opacity="0.32" /><path d="M 520 150 L 536 210 L 530 262 L 556 300 L 556 196 Z" fill="#020617" opacity="0.28" /><path d="M 440 300 l 26 -14 M 462 334 l 22 -20 M 640 330 l 16 -24 M 574 330 l 14 -26" stroke="#8fb4e8" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" /></g>
          <path d="M 400 360 L 520 150 L 556 196 L 590 128 L 680 290" fill="none" stroke="#8fb4e8" strokeWidth="1.8" strokeLinejoin="round" />
          <Art.Tree x={458} y={352} s={0.24} kind="pine" /><Art.Tree x={632} y={350} s={0.3} kind="pine" /><Art.Tree x={656} y={354} s={0.24} kind="pine" />
          <path d="M 590 128 L 612 168 L 598 162 L 588 176 L 576 160 L 566 172 L 556 196 Z M 520 150 L 538 182 L 526 178 L 514 186 L 506 174 Z" fill="#f8fafc" />
          <path d={`M ${470 + (1 - shownSnow) * 60} ${300 - shownSnow * 60} L 520 150 L 556 196 L 590 128 L ${676 - (1 - shownSnow) * 40} ${282 - shownSnow * 50} Q 590 ${260 - shownSnow * 50} 556 ${250 - shownSnow * 40} Q 520 ${270 - shownSnow * 50} ${470 + (1 - shownSnow) * 60} ${300 - shownSnow * 60} Z`} fill="#f8fafc" opacity={shownSnow > 0.02 ? 0.95 : 0} style={{ transition: 'opacity .4s' }} />
        </g>
        {/* land: hills, the farm field and barn, the river bed */}
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 0 360 Q 140 330 260 350 T 520 330 T 680 340 V 460 H 0 Z" fill={winter ? '#56698a' : '#2f8a5c'} /><path d="M 0 360 Q 140 330 260 350 T 520 330 T 680 340 V 460 H 0 Z" fill={Art.fill.shade} opacity="0.7" stroke={winter ? '#dbe8ff' : '#5fd6a4'} strokeWidth="1.8" />
          <path d={`M 0 380 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={winter ? '#7f93b3' : '#23703f'} /><ellipse cx="460" cy="430" rx="260" ry="34" fill="#000" opacity="0.14" />{!winter && <g><Art.Grass x={470} y={440} w={200} seed={5} /><Art.Grass x={500} y={400} w={160} seed={8} /><Art.Grass x={20} y={456} w={210} seed={3} /></g>}
          {Array.from({ length: 8 }, (_, k) => <g key={k} transform={`translate(${262 + k * 22} ${444 - (k % 2) * 6})`}><path d="M 0 0 V -12" stroke={winter ? '#94a3b8' : '#15803d'} strokeWidth="3" /><path d="M 0 -8 q -8 -2 -9 -9 q 7 0 9 9 M 0 -10 q 8 -2 9 -9 q -7 0 -9 9" fill={winter ? '#94a3b8' : '#16a34a'} /></g>)}
          <g transform="translate(296 340)">
            <ellipse cx="0" cy="34" rx="44" ry="7" fill="#0f172a" opacity="0.25" filter="url(#rfSoft)" />
            <g strokeLinejoin="round"><path d="M -34 34 V -8 L 0 -30 L 34 -8 V 34 Z" fill="#a51d1d" />{[-26, -17, 17, 26].map(x => <path key={x} d={`M ${x} 34 V ${-26 + Math.abs(x) * 0.7}`} stroke="#6d1212" strokeWidth="1.3" />)}<path d="M -34 34 V -8 L 0 -30 L 34 -8 V 34 Z" fill="url(#rfShade)" stroke="#ff8f8f" strokeWidth="1.5" /><path d="M -42 -2 L 0 -33 L 42 -2 L 37 4 L 0 -23 L -37 4 Z" fill={winter ? '#f8fafc' : '#cbd5e1'} stroke="#f8fafc" strokeWidth="1" /><rect x="-12" y="10" width="24" height="24" fill="#4c0f0f" stroke="#f1f5f9" strokeWidth="2" /><path d="M -12 10 L 12 34 M 12 10 L -12 34" stroke="#f1f5f9" strokeWidth="2" /><circle cy="-6" r="4.500" fill="#fde68a" stroke="#f1f5f9" strokeWidth="1.500" /></g>
          </g>
          {/* the river from the mountain to the pond */}
          <path d="M 516 292 Q 512 322 484 346 C 458 364 440 368 428 384 Q 412 402 372 412 L 362 394 Q 398 388 412 370 C 428 352 452 350 474 332 Q 500 312 516 292 Z" fill="#5f3a1c" stroke="#b07a48" strokeWidth="1.6" strokeLinejoin="round" />{[[494, 328, 4], [470, 346, 5], [440, 364, 4], [424, 376, 6], [398, 394, 5]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#94a3b8" opacity="0.6" />)}
          {w.river > 0.02 && <path className="rfFlow" d="M 500 318 C 470 350 440 360 420 378 S 380 400 370 402" fill="none" stroke="#38bdf8" strokeWidth="10" strokeLinecap="round" />}
          {/* the farm pond */}
          <ellipse cx={POND.x} cy={POND.y} rx={PR} ry={big ? 26 : 20} fill={Art.fill.soil} stroke="#d99a5b" strokeWidth="2.4" /><ellipse cx={POND.x} cy={POND.y + 4} rx={PR - 10} ry={big ? 18 : 13} fill="#4a240c" opacity="0.7" />
          {w.pond < 0.1 && <path d={`M ${POND.x - 34} ${POND.y - 4} l 12 6 l 10 -6 l 12 6 M ${POND.x + 4} ${POND.y + 4} l 14 -6 l 10 6`} stroke="#d99a5b" strokeOpacity="0.7" strokeWidth="2" fill="none" />}
          <ellipse cx={POND.x} cy={POND.y + 2} rx={(PR - 2) * Math.sqrt(w.pond)} ry={(big ? 24 : 18) * Math.sqrt(w.pond)} fill="url(#rfWater)" style={{ transition: 'rx .2s, ry .2s' }} />
          {/* the lake */}
          <path d={`M 10 ${lakeTop} Q 130 ${lakeTop - 8} 240 ${lakeTop} Q 250 420 200 436 Q 110 448 24 436 Q 4 420 10 ${lakeTop} Z`} fill="url(#rfWater)" stroke="#7dd3fc" strokeWidth="1.8" />
          <path d={`M 40 ${lakeTop + 16} q 14 -5 28 0 t 28 0 M 130 ${lakeTop + 30} q 14 -5 28 0 t 28 0`} stroke="#e0f2fe" strokeWidth="2.5" fill="none" opacity="0.8" />
          {winter && <path d={`M 10 ${lakeTop} Q 130 ${lakeTop - 8} 240 ${lakeTop}`} stroke="#f8fafc" strokeWidth="5" fill="none" opacity="0.7" />}
        </g>
        {vapour && <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 8 }, (_, k) => <path key={k} className="rfVap" d={`M ${40 + k * 24} ${lakeTop + 4} q 6 -10 0 -20 q -6 -10 0 -20`} stroke="#f0f9ff" strokeWidth="4" strokeLinecap="round" fill="none" style={{ animationDelay: (k * 0.21).toFixed(2) + 's' }} />)}
        </g>}
        {raining && <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 14 }, (_, k) => {
            const x = w.cx - 56 + (k % 7) * 18 + (k > 6 ? 9 : 0), y0 = cloudY + 34, ground = raining === 'mountain' ? 220 : raining === 'farm' ? 390 : 380;
            return winter && raining === 'mountain'
              ? <circle key={k} className="rfFlake" cx={x} cy={y0} r="4" fill="#fff" style={{ animationDelay: (k * 0.15).toFixed(2) + 's', '--fall': `${ground - y0}px` }} />
              : <line key={k} className="rfDrop" x1={x} y1={y0} x2={x - 3} y2={y0 + 14} stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" style={{ animationDelay: (k * 0.07).toFixed(2) + 's', '--fall': `${ground - y0}px` }} />;
          })}
        </g>}
        {raining === 'lake' && <ellipse className="rfRipple" cx={w.cx} cy={lakeTop + 22} rx="40" ry="8" fill="none" stroke="#e0f2fe" strokeWidth="3" style={{ transformOrigin: `${w.cx}px ${lakeTop + 22}px`, pointerEvents: 'none' }} />}
        {/* the cloud the child drags */}
        <g id="cloud" onPointerDown={shownCloud >= 0.04 && !sunOn ? onDown : undefined} aria-label="cloud"
          transform={`translate(${cloudX} ${cloudY}) scale(${cs})`}
          style={{ cursor: shownCloud >= 0.04 ? 'grab' : 'default', pointerEvents: shownCloud >= 0.04 ? 'auto' : 'none', opacity: shownCloud >= 0.04 ? 1 : 0, transition: drag ? 'opacity .4s' : 'opacity .4s, transform .5s ease' }}>
          <rect x="-72" y="-50" width="144" height="92" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>
            <Drawn x={0} y={-8} textAnchor="middle" dominantBaseline="middle" fontSize="136" style={{ filter: dark ? 'brightness(0.55)' : shownCloud > 0.4 ? 'brightness(0.85)' : 'brightness(1.15)' }}>☁️</Drawn>
          </g>
        </g>
        {/* the sun the child holds */}
        <g {...hold.bind('sun')} aria-label="the sun">
          <circle cx="84" cy="74" r="58" fill="transparent" />
          <circle cx="84" cy="74" r={sunOn ? 116 : 84} fill="url(#rfGlow)" opacity={sunOn ? 1 : 0.6} style={{ transition: 'r .3s', pointerEvents: 'none' }} />
          <Art.Sun x={84} y={74} r={sunOn ? 41 : 35} />
        </g>
        {/* unseen marks the plays aim at */}
        <circle id="over-lake" cx={LAKE_X} cy="118" r="2" fill="transparent" style={{ pointerEvents: 'none' }} />
        <circle id="over-farm" cx="340" cy="118" r="2" fill="transparent" style={{ pointerEvents: 'none' }} />
        <circle id="over-mountain" cx="560" cy="118" r="2" fill="transparent" style={{ pointerEvents: 'none' }} />
      </svg>
    </Panel>
  );
}
