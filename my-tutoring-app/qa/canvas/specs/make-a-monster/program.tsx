function Display({ params, lumina }) {
  // Make a monster (preschool, age 4): hear how many and make it. A round monster has no eyes, horns or feet yet. Each
  // picture button gives it one more of that part; after the last one the next tap takes them all away, so a child can
  // always start that part again. A part nobody asked for is the child's to add or not.
  // params.parts: 2-3 of 'eye' | 'horn' | 'foot', the buttons. params.want: { eye, horn, foot }, only those asked for.
  // params.color, params.night: how it looks. It stands in the kit's Art.Scene (a meadow, by day or night); every button
  // tap pops at the button and the monster wobbles, the same for any tap.
  const W = 680, H = 470, parts = (Array.isArray(params.parts) && params.parts.length ? params.parts : ['eye', 'horn']).slice(0, 3), want = params.want || {}, MAX = { eye: 4, horn: 3, foot: 4 };
  const [has, setHas] = useState({ eye: 0, horn: 0, foot: 0 }), [n, setN] = useState(0), [tapped, setTapped] = useState({});
  const NAME = { eye: 'eyes', horn: 'horns', foot: 'feet' };

  useEffect(() => { lumina.goal(Object.keys(want).every(k => has[k] === want[k])); lumina.scene({ monsterHas: Object.fromEntries(parts.map(k => [NAME[k], has[k]])) }); }, [has]);

  const add = k => { setHas(h => ({ ...h, [k]: h[k] >= MAX[k] ? 0 : h[k] + 1 })); setN(v => v + 1); setTapped(t => ({ ...t, [k]: (t[k] || 0) + 1 })); if (has[k] >= MAX[k]) playSound('whoosh'); else playNote(['C4', 'E4', 'G4', 'C5'][has[k]], { voice: 'xylophone' }); };
  const body = params.color || '#a78bfa', ink = '#2e1065', edge = Art.line(body), spread = (c, gap) => Array.from({ length: c }, (_, i) => (i - (c - 1) / 2) * gap);
  const eye = <g><circle r="26" fill="#eef2f8" stroke={ink} strokeWidth="2.5" /><circle r="25" fill={Art.fill.sheen} /><circle cy="3" r="14" fill="#2f7f86" stroke="#164349" strokeWidth="2" /><g stroke="#8fd3d6" strokeWidth="1.5" opacity="0.7">{Array.from({ length: 12 }, (_, k) => <path key={k} d="M 0 -4 V -9" transform={`translate(0 3) rotate(${k * 30})`} />)}</g><circle cy="3" r="7.5" fill="#0b1220" /><circle cx="5" cy="-4" r="4.5" fill="#fff" /><circle cx="-5" cy="9" r="2" fill="#fff" opacity="0.7" /></g>;
  const horn = <g><path d="M -19 6 Q -15 -34 5 -56 Q 20 -28 19 6 Z" fill="#dcc08a" stroke="#7a5a2c" strokeWidth="2.5" strokeLinejoin="round" /><path d="M -19 6 Q -15 -34 5 -56 Q 20 -28 19 6 Z" fill={Art.fill.cylinder} opacity="0.65" /><path d="M -18 -2 Q 2 6 18 -2 M -15 -14 Q 2 -6 17 -14 M -10 -27 Q 4 -20 14 -27 M -4 -40 Q 4 -35 10 -40" stroke="#8a6630" strokeWidth="2.5" fill="none" /></g>;
  const foot = <g><path d="M -11 -34 H 11 V -8 Q 30 -6 30 10 Q 30 16 22 16 H -22 Q -30 16 -30 10 Q -30 -6 -11 -8 Z" fill={body} stroke={edge} strokeWidth="2.5" strokeLinejoin="round" /><path d="M -11 -34 H 11 V -8 Q 30 -6 30 10 Q 30 16 22 16 H -22 Q -30 16 -30 10 Q -30 -6 -11 -8 Z" fill={Art.fill.shade} /><path d="M -11 -34 H 11 V -8 H -11 Z" fill={Art.fill.cylinder} opacity="0.35" />{[-15, 0, 15].map(x => <circle key={x} cx={x} cy="13" r="6" fill="#f1dfb4" stroke="#7a5a2c" strokeWidth="1.5" />)}</g>;
  const ICON = { eye: <g transform="scale(1.15)">{eye}</g>, horn: <g transform="translate(0 24)">{horn}</g>, foot: <g transform="translate(0 10)">{foot}</g> };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="mmBody" cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></radialGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" time={params.night ? 'night' : 'day'} ground={296} decor={false} life={false} clouds={1}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={340} y={334} w={has.foot ? 270 : 200} />
          {spread(has.foot, 60).map((x, i) => <g key={'f' + i} transform={`translate(${340 + x} 318)`}>{foot}</g>)}
          {spread(has.horn, 62).map((x, i) => <g key={'h' + i} transform={`translate(${340 + x} ${92 + x * x / 420}) rotate(${x * 0.34})`}>{horn}</g>)}
          <Art.Bounce play={n} kind="wobble"><g key={n} transform="translate(340 196)"><path d="M -116 -10 q -44 6 -50 44 M 116 -10 q 44 6 50 44" fill="none" stroke={edge} strokeWidth="25" strokeLinecap="round" /><path d="M -116 -10 q -44 6 -50 44 M 116 -10 q 44 6 50 44" fill="none" stroke={body} strokeWidth="20" strokeLinecap="round" /><path d="M -112 -4 q -40 6 -46 38 M 120 -4 q 38 6 42 38" fill="none" stroke="#020617" strokeOpacity="0.28" strokeWidth="8" strokeLinecap="round" /><path d="M -116 -15 q -46 4 -54 44 M 112 -15 q 42 2 52 34" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" /><path d="M 0 -112 C 78 -112 128 -60 128 14 C 128 78 84 102 0 102 C -84 102 -128 78 -128 14 C -128 -60 -78 -112 0 -112 Z" fill={body} stroke={Art.line(body)} strokeWidth="5" /><path d="M 0 -112 C 78 -112 128 -60 128 14 C 128 78 84 102 0 102 C -84 102 -128 78 -128 14 C -128 -60 -78 -112 0 -112 Z" fill="url(#mmBody)" />
            {/* short fur, catching the light at the top and thicker at the sides */}
            <g fill="none" stroke={edge} strokeWidth="2.5" strokeLinecap="round" opacity="0.6">{Array.from({ length: 64 }, (_, k) => { const a = k * 2.399, r = 0.42 + 0.5 * ((k * 37) % 64) / 64, x = Math.cos(a) * 124 * r, y = -4 + Math.sin(a) * 104 * r; return Math.abs(x) < 78 && y > -66 && y < 62 ? null : <path key={k} d={`M ${x} ${y} q ${x * 0.03} 6 ${x * 0.05 + 1} 11`} />; })}</g>
            <ellipse cx="-46" cy="-74" rx="34" ry="13" fill="#fff" opacity="0.25" transform="rotate(-24 -46 -74)" />{[[-84, 44, 11], [-64, 70, 7], [86, 40, 9], [66, 68, 12]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity="0.28" />)}
            <path d="M -42 30 Q 0 76 42 30 Z" fill="#7f1d1d" stroke={Art.line('#7f1d1d')} strokeWidth="4" strokeLinejoin="round" /><ellipse cy="49" rx="15" ry="5" fill="#d96a72" /><path d="M -22 32 l 8 12 l 8 -12 M 8 32 l 8 12 l 8 -12" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" strokeLinejoin="round" />{spread(has.eye, 54).map((x, i) => <g key={'e' + i} transform={`translate(${x} ${-30 + Math.abs(x) * 0.12})`}>{eye}</g>)}</g></Art.Bounce>
          <path d={`M 0 350 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#1a2039" /><rect y="350" width={W} height={H - 350} fill={Art.fill.shade} /><path d="M 0 350 H 680" stroke="#2e3c78" strokeWidth="5" />
        </g>
        {parts.map((k, i) => <g key={k} id={'add-' + k} onClick={() => add(k)} style={{ cursor: 'pointer' }} transform={`translate(${W / 2 + (i - (parts.length - 1) / 2) * 180} 410)`}><circle r="49" fill="#fffaf0" stroke="#a9b4d6" strokeWidth="5" /><circle r="49" fill={Art.fill.sheen} opacity="0.6" style={{ pointerEvents: 'none' }} /><g style={{ pointerEvents: 'none' }}>{ICON[k]}</g></g>)}
        {parts.map((k, i) => <Art.Burst key={'b' + k} x={W / 2 + (i - (parts.length - 1) / 2) * 180} y={410} kind="pop" size={0.7} play={tapped[k] || 0} />)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
