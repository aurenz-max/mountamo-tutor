function Display({ params, lumina }) {
  // Story train (ready for kindergarten): first, next, last. An engine pulls three open cars. Three pictures of one small
  // story lie beside the track in a muddle. The child drags them into the cars, the first one behind the engine. A car
  // takes any picture; a picture put in a full car sends the other back to the grass.
  // params.story: 'chick' | 'flower' | 'apple' | 'snowman' | 'candle'. params.muddle: the pictures' places on the grass,
  // left to right, as steps 0 (first), 1, 2 (last).
  const W = 680, H = 460, TRACK = 216;
  const STORY = { chick: ['a whole egg', 'a chick peeping out of the egg', 'a chick out of the egg'], flower: ['a seed in the ground', 'a small sprout', 'a tall flower'], apple: ['a whole apple', 'an apple with a bite gone', 'an apple core'], snowman: ['one snowball', 'two snowballs, one on the other', 'a snowman with a hat'], candle: ['a tall candle', 'a half burnt candle', 'a tiny candle'] };
  const story = STORY[params.story] ? params.story : 'chick';
  const muddle = Array.isArray(params.muddle) && params.muddle.length === 3 ? params.muddle.map(Number) : [1, 0, 2];
  const CAR = i => 260 + i * 158, home = s => ({ x: 130 + muddle.indexOf(s) * 210, y: 376 });
  const [at, setAt] = useState([-1, -1, -1]); // the car each step's picture is in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at.every((c, s) => c === s));
    lumina.scene({ carsFromTheEngine: [0, 1, 2].map(c => (at.indexOf(c) < 0 ? 'empty' : STORY[story][at.indexOf(c)])), onTheGrass: muddle.filter(s => at[s] < 0).map(s => STORY[story][s]) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (s, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ s, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), s = drag.s;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const c = p.y > 282 || p.x < 170 ? -1 : [0, 1, 2].reduce((a, k) => (Math.abs(p.x - CAR(k)) < Math.abs(p.x - CAR(a)) ? k : a), 0);
    setAt(a => a.map((x, j) => (j === s ? c : x === c ? -1 : x)));
  };

  // One picture, 120 x 112 around 0,0, each with its own place behind it.
  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const place = (c, floor, y) => <g><rect x="-57" y="-53" width="114" height="106" fill={c} /><rect x="-57" y="-53" width="114" height="106" fill={Art.fill.shade} opacity="0.7" /><path d={`M -57 ${y} Q 0 ${y - 7} 57 ${y} V 53 H -57 Z`} fill={floor} /><path d={`M -57 ${y} Q 0 ${y - 7} 57 ${y} V 53 H -57 Z`} fill={Art.fill.shade} /></g>;
  const straw = <g stroke="#f0cf7a" strokeOpacity="0.8" strokeWidth="1.8" strokeLinecap="round">{[[-44, 42, 14, -4], [-30, 47, 15, 2], [-8, 46, 14, -3], [14, 48, 15, 2], [30, 42, 14, -4], [40, 49, 10, -1], [-52, 50, 12, -2]].map(([x, y, dx, dy]) => <path key={x} d={`M ${x} ${y} l ${dx} ${dy}`} />)}</g>;
  const SHELL = 'M -30 12 L -20 1 L -9 11 L 2 0 L 12 11 L 22 1 L 30 12 Q 28 45 0 45 Q -28 45 -30 12 Z';
  const balls = list => list.map(([y, r]) => <g key={y}><circle cy={y} r={r} fill="#eef4fc" stroke="#fff" strokeWidth="1.5" /><circle cy={y} r={r} fill={Art.fill.sheen} /><path d={`M ${-r * 0.35} ${y + r * 0.72} Q ${r * 0.35} ${y + r * 0.86} ${r * 0.78} ${y + r * 0.25}`} fill="none" stroke="#8fa9cc" strokeOpacity="0.8" strokeWidth="4" strokeLinecap="round" /></g>);
  const plate = <g><ellipse cx="2" cy="45" rx="44" ry="8" fill="#020617" opacity="0.5" filter={Art.filter.soft} /><ellipse cy="42" rx="42" ry="8" fill="#e5ecf6" /><ellipse cy="42" rx="42" ry="8" fill={Art.fill.shade} stroke="#fff" strokeWidth="1.5" /><ellipse cy="41" rx="30" ry="4.5" fill="none" stroke="#5b8fc7" strokeWidth="1.8" /></g>;
  const picture = s => {
    if (story === 'chick') return <g>{place('#2c4a7c', '#8a5a26', 26)}{straw}<Art.Shadow x={0} y={43} w={64} h={6} />{s === 0 ? pic('egg', 0, 4, 76) : s === 1 ? <g>{pic('chick', 0, 4, 74)}<path d={SHELL} fill="#d2a56e" stroke="#f7dcb8" strokeWidth="2" strokeLinejoin="round" /><path d={SHELL} fill={Art.fill.sheen} opacity="0.75" /></g> : pic('chick', 0, 4, 82)}</g>;
    if (story === 'flower') return <g>{place('#2c4a7c', '#5b3417', 22)}{[[-40, 34], [-22, 46], [24, 47], [42, 32], [36, 40], [-34, 28]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="3.5" ry="2.4" fill="#9a6a3c" />)}{s === 0 ? <g><ellipse cy="37" rx="19" ry="12" fill="#1c0d04" /><path d="M -11 38 Q -4 27 11 33 Q 13 42 0 45 Q -9 45 -11 38 Z" fill="#d9a03c" stroke="#ffdf9a" strokeWidth="1.5" /><path d="M -11 38 Q -4 27 11 33 Q 13 42 0 45 Q -9 45 -11 38 Z" fill={Art.fill.sheen} /></g> : s === 1 ? pic('seedling', 0, 4, 62) : <g><Art.Shadow x={0} y={30} w={34} h={5} />{pic('sunflower', 0, -10, 74)}</g>}</g>;
    if (story === 'apple') return <g>{place('#2c4a7c', '#7a4a20', 26)}{plate}{s < 2 ? <g mask={s === 1 ? 'url(#stBite)' : undefined}>{pic('apple', 0, 0, 70)}</g> : <g><path d="M 0 -22 Q -1 -34 6 -42" stroke="#7a4f28" strokeWidth="4.5" strokeLinecap="round" fill="none" /><path d="M -21 -24 Q 0 -16 21 -24 Q 8 -4 8 8 Q 10 26 20 38 Q 0 45 -20 38 Q -10 26 -8 8 Q -8 -4 -21 -24 Z" fill="#f3e2b0" /><path d="M -21 -24 Q 0 -16 21 -24 Q 8 -4 8 8 Q 10 26 20 38 Q 0 45 -20 38 Q -10 26 -8 8 Q -8 -4 -21 -24 Z" fill={Art.fill.cylinder} stroke="#fff3cf" strokeWidth="1.5" />{['M -21 -24 Q 0 -16 21 -24 L 15 -14 Q 0 -9 -15 -14 Z', 'M -14 30 Q 0 34 14 30 L 20 38 Q 0 45 -20 38 Z'].map(d => <g key={d}><path d={d} fill="#c8372c" /><path d={d} fill={Art.fill.cylinder} /></g>)}<ellipse cx="-1" cy="8" rx="3" ry="6.5" fill="#5a3413" /><ellipse cx="-2" cy="5" rx="1" ry="2" fill="#fff" opacity="0.5" /></g>}{s === 1 && <g><path d="M 27 -20 Q 13 -17 15 -6 Q 4 1 13 10 Q 13 20 26 22 Q 24 12 22 9 Q 14 1 22 -5 Q 21 -13 27 -20 Z" fill="#f6e7b6" stroke="#fff6da" strokeWidth="1.2" strokeLinejoin="round" /></g>}</g>;
    if (story === 'snowman') return <g>{place('#27467a', '#c4d6ee', 32)}{[[-42, -36], [-26, -12], [36, -30], [46, 0], [-46, 12], [22, -44]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#fff" opacity="0.85" />)}<Art.Shadow x={2} y={44} w={58} h={6} />{s === 0 ? balls([[20, 25]]) : s === 1 ? balls([[20, 25], [-14, 18]]) : pic('snowman', 0, 0, 82, { style: { filter: 'brightness(1.25)' } })}</g>;
    const h = [66, 38, 14][s];
    return <g>{place('#221f5c', '#5a3519', 30)}<Art.Glow x={0} y={24 - h} r={42} color="#fcd34d" pulse={false} /><ellipse cx="3" cy="42" rx="36" ry="8" fill="#020617" opacity="0.5" filter={Art.filter.soft} /><ellipse cy="37" rx="33" ry="9" fill="#d9a93a" /><ellipse cy="37" rx="33" ry="9" fill={Art.fill.shade} stroke="#ffe9a8" strokeWidth="1.5" /><ellipse cy="36" rx="22" ry="5" fill="#8a6516" opacity="0.6" />
      <path d={`M -12 ${36 - h} Q 0 ${32 - h} 12 ${36 - h} V 35 Q 0 40 -12 35 Z`} fill="#efe9dc" /><path d={`M -12 ${36 - h} Q 0 ${32 - h} 12 ${36 - h} V 35 Q 0 40 -12 35 Z`} fill={Art.fill.cylinder} /><ellipse cy={36 - h} rx="12" ry="3.4" fill="#fffaf0" /><path d={`M -12 ${36 - h} v ${Math.min(12, h * 0.5)} q 3 4 5 0 v ${-Math.min(9, h * 0.4)} Z`} fill="#fffaf0" /><path d={`M 0 ${36 - h} v -8`} stroke="#3a2a1c" strokeWidth="2.5" /><path d={`M 0 ${11 - h} q 11 13 0 19 q -11 -6 0 -19 Z`} fill="#f59e0b" /><path d={`M 0 ${18 - h} q 6 8 0 12 q -6 -4 0 -12 Z`} fill="#fff3b0" /></g>;
  };
  const card = s => {
    const held = drag && drag.s === s, inCar = at[s] >= 0, p = held ? drag : inCar ? { x: CAR(at[s]), y: 122 } : home(s);
    return <g key={s} id={'picture-' + muddle.indexOf(s)} onPointerDown={e => grab(s, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <rect x="-58" y="-52" width="124" height="118" rx="10" fill="#020617" opacity="0.6" filter={Art.filter.soft} /><rect x="-62" y="-58" width="124" height="116" rx="10" fill="#eef3fb" stroke="#fff" strokeWidth="1.5" /><g style={{ pointerEvents: 'none' }} clipPath="url(#stCard)">{picture(s)}</g>
    </g>;
  };
  const wheel = (x, r = 19) => <g key={x} transform={`translate(${x} ${TRACK + 8})`}><circle r={r} fill="#3a4659" stroke="#8d9db8" strokeWidth="1.5" /><circle r={r * 0.68} fill="#172033" />{[0, 45, 90, 135].map(a => <path key={a} d={`M 0 ${-r * 0.66} V ${r * 0.66}`} stroke="#cbd8ee" strokeWidth="2.6" transform={`rotate(${a})`} />)}<circle r={r * 0.7} fill="none" stroke="#cbd8ee" strokeWidth="2.5" /><circle r={r * 0.26} fill="#fcd34d" /><circle r={r} fill={Art.fill.sheen} opacity="0.45" /></g>;
  const steps = [0, 1, 2].sort((a, b) => (drag && drag.s === a ? 1 : 0) - (drag && drag.s === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="stCard"><rect x="-57" y="-53" width="114" height="106" rx="7" /></clipPath>
          <mask id="stBite" maskUnits="userSpaceOnUse" x="-60" y="-60" width="120" height="120"><rect x="-60" y="-60" width="120" height="120" fill="#fff" /><path d="M 60 -28 L 27 -20 Q 21 -13 22 -5 Q 14 1 22 9 Q 24 12 26 22 L 60 30 Z" fill="#000" /></mask>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={206} sun={{ x: 632, y: 44 }} clouds={0} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the track: gravel, wooden sleepers, two lit rails */}<path d={`M 0 ${TRACK + 16} H ${W} V ${TRACK + 54} H 0 Z`} fill="#3a4456" /><path d={`M 0 ${TRACK + 16} H ${W} V ${TRACK + 54} H 0 Z`} fill={Art.fill.shade} />{Array.from({ length: 60 }, (_, i) => <ellipse key={i} cx={(i * 67) % 680} cy={TRACK + 20 + ((i * 11) % 32)} rx="3.4" ry="2.2" fill={i % 2 ? '#6b7890' : '#1e2736'} />)}{Array.from({ length: 18 }, (_, i) => <g key={i}><rect x={i * 40 + 4} y={TRACK + 24} width="22" height="22" rx="2" fill="#7a4a22" /><rect x={i * 40 + 4} y={TRACK + 24} width="22" height="22" rx="2" fill={Art.fill.shade} /></g>)}<rect y={TRACK + 25} width={W} height="7" fill="#5b6a82" /><rect y={TRACK + 25} width={W} height="2.5" fill="#dbe7f7" /><rect y={TRACK + 40} width={W} height="6" fill="#46536a" /><rect y={TRACK + 40} width={W} height="2" fill="#a9b9d2" />
          {/* the engine, heading left */}
          <g><Art.Float amp={3} s={4}>{[[78, 66, 13], [92, 48, 18], [70, 38, 14], [112, 36, 15]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#dbe4f0" /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} opacity="0.8" /></g>)}</Art.Float>
            <path d="M 52 146 L 49 102 H 77 L 74 146 Z" fill="#46546b" /><path d="M 52 146 L 49 102 H 77 L 74 146 Z" fill={Art.fill.cylinder} /><rect x="42" y="90" width="42" height="14" rx="5" fill="#5f6f89" /><rect x="42" y="90" width="42" height="14" rx="5" fill={Art.fill.cylinder} stroke="#a9b9d2" strokeWidth="1.5" />
            <path d="M 88 140 Q 88 122 98 122 Q 108 122 108 140 Z" fill={Art.fill.gold} /><rect x="24" y="140" width="96" height="66" rx="26" fill="#c81e1e" /><rect x="24" y="140" width="96" height="66" rx="26" fill={Art.fill.shade} stroke="#ff8a8a" strokeWidth="2" /><path d="M 46 152 H 100" stroke="#fff" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />{[58, 86].map(x => <path key={x} d={`M ${x} 141 V 205`} stroke="#fcd34d" strokeWidth="4" />)}
            <rect x="104" y="96" width="66" height="112" rx="6" fill="#a81818" /><rect x="104" y="96" width="66" height="112" rx="6" fill={Art.fill.shade} stroke="#ff8a8a" strokeWidth="2" /><rect x="116" y="110" width="42" height="36" rx="5" fill="#fde9a8" /><rect x="116" y="110" width="42" height="36" rx="5" fill={Art.fill.glass} stroke="#fcd34d" strokeWidth="3" /><path d="M 114 160 H 160 V 194 H 114 Z" fill="none" stroke="#fcd34d" strokeOpacity="0.8" strokeWidth="2" /><path d="M 94 96 Q 137 74 180 96 Z" fill="#46546b" /><path d="M 94 96 Q 137 74 180 96 Z" fill={Art.fill.shade} stroke="#a9b9d2" strokeWidth="1.5" />
            <Art.Glow x={26} y={172} r={34} color="#fde68a" /><circle cx="28" cy="172" r="12" fill="#fcd34d" /><circle cx="28" cy="172" r="12" fill={Art.fill.sheen} stroke="#fff3c4" strokeWidth="2" /><rect x="18" y="204" width="158" height="12" rx="4" fill="#46546b" /><rect x="18" y="204" width="158" height="12" rx="4" fill={Art.fill.shade} /><path d="M 18 206 L 2 232 H 34 Z" fill="#7c8ba3" /><path d="M 18 206 L 2 232 H 34 Z" fill={Art.fill.shade} />{[50, 98].map(x => wheel(x))}{wheel(148, 23)}<path d="M 50 226 H 148" stroke="#cbd8ee" strokeWidth="5" strokeLinecap="round" /></g>
          {[0, 1, 2].map(i => <g key={i}><path d={`M ${CAR(i) - 90} 208 H ${CAR(i) - 64}`} stroke="#8494ad" strokeWidth="7" strokeDasharray="6 2" /><rect x={CAR(i) - 68} y="76" width="136" height="114" rx="8" fill="#fff" fillOpacity="0.1" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="10 8" /></g>)}
        </g>
        {steps.filter(s => at[s] >= 0 && !(drag && drag.s === s)).map(card)}
        {[0, 1, 2].map(i => <g key={i} id={'car-' + i} style={{ pointerEvents: 'none' }}><rect x={CAR(i) - 72} y="60" width="144" height="152" fill="#fff" fillOpacity="0.001" /><rect x={CAR(i) - 72} y="176" width="144" height="38" rx="6" fill="#1f56c9" /><rect x={CAR(i) - 72} y="176" width="144" height="38" rx="6" fill={Art.fill.shade} stroke="#8fb4ff" strokeWidth="2" /><path d={`M ${CAR(i) - 62} 185 H ${CAR(i) + 62} V 204 H ${CAR(i) - 62} Z`} fill="none" stroke="#fcd34d" strokeOpacity="0.75" strokeWidth="2" /><rect x={CAR(i) - 66} y="210" width="132" height="8" rx="3" fill="#46546b" />{wheel(CAR(i) - 42)}{wheel(CAR(i) + 42)}</g>)}
        {steps.filter(s => at[s] < 0 || (drag && drag.s === s)).map(card)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
