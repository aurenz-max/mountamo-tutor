function Display({ params, lumina }) {
  // Make a monster (preschool, age 4): hear how many and make it. A round monster has no eyes, horns or feet yet. Each
  // picture button gives it one more of that part; after the last one the next tap takes them all away, so a child can
  // always start that part again. A part nobody asked for is the child's to add or not.
  // params.parts: 2-3 of 'eye' | 'horn' | 'foot', the buttons. params.want: { eye, horn, foot }, only those asked for.
  // params.color, params.night: how it looks.
  const W = 680, H = 470, parts = (Array.isArray(params.parts) && params.parts.length ? params.parts : ['eye', 'horn']).slice(0, 3), want = params.want || {}, MAX = { eye: 4, horn: 3, foot: 4 };
  const [has, setHas] = useState({ eye: 0, horn: 0, foot: 0 }), [n, setN] = useState(0);
  const NAME = { eye: 'eyes', horn: 'horns', foot: 'feet' };

  useEffect(() => { lumina.goal(Object.keys(want).every(k => has[k] === want[k])); lumina.scene({ monsterHas: Object.fromEntries(parts.map(k => [NAME[k], has[k]])) }); }, [has]);

  const add = k => { setHas(h => ({ ...h, [k]: h[k] >= MAX[k] ? 0 : h[k] + 1 })); setN(v => v + 1); if (has[k] >= MAX[k]) playSound('whoosh'); else playNote(['C4', 'E4', 'G4', 'C5'][has[k]], { voice: 'xylophone' }); };
  const body = params.color || '#a78bfa', ink = '#2e1065', spread = (c, gap) => Array.from({ length: c }, (_, i) => (i - (c - 1) / 2) * gap);
  const eye = <g><circle r="25" fill="#fff" stroke={ink} strokeWidth="4" /><circle cy="3" r="12" fill="#1e293b" /><circle cx="5" cy="-3" r="5" fill="#fff" /></g>;
  const horn = <g><path d="M -19 6 Q -15 -34 5 -56 Q 20 -28 19 6 Z" fill="#fde68a" stroke={ink} strokeWidth="4" strokeLinejoin="round" /><path d="M -15 -10 Q 2 -2 17 -10 M -9 -28 Q 4 -21 14 -28" stroke="#d99a2b" strokeWidth="4" fill="none" /></g>;
  const foot = <g><path d="M -11 -34 H 11 V -8 Q 30 -6 30 10 Q 30 16 22 16 H -22 Q -30 16 -30 10 Q -30 -6 -11 -8 Z" fill={body} stroke={ink} strokeWidth="4" strokeLinejoin="round" />{[-15, 0, 15].map(x => <circle key={x} cx={x} cy="13" r="6" fill="#fef3c7" stroke={ink} strokeWidth="2.5" />)}</g>;
  const ICON = { eye: <g transform="scale(1.15)">{eye}</g>, horn: <g transform="translate(0 24)">{horn}</g>, foot: <g transform="translate(0 10)">{foot}</g> };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="mmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={params.night ? '#312e81' : '#86c8f2'} /><stop offset="1" stopColor={params.night ? '#7c6bc4' : '#e9f7ff'} /></linearGradient><radialGradient id="mmBody" cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#mmSky)" />{params.night ? <g>{[[60, 50], [130, 120], [210, 40], [470, 60], [560, 130], [620, 40], [40, 190], [640, 210]].map(([x, y]) => <path key={x} d={`M ${x} ${y - 8} L ${x + 3} ${y - 3} L ${x + 8} ${y} L ${x + 3} ${y + 3} L ${x} ${y + 8} L ${x - 3} ${y + 3} L ${x - 8} ${y} L ${x - 3} ${y - 3} Z`} fill="#fde68a" />)}</g> : <path d="M 60 90 q -4 -22 18 -20 q 7 -22 30 -13 q 24 -6 26 16 q 19 2 13 17 Z M 530 70 q -4 -22 18 -20 q 7 -22 30 -13 q 24 -6 26 16 q 19 2 13 17 Z" fill="#fff" />}
          <path d="M 0 286 Q 130 226 260 276 T 520 262 T 680 272 V 360 H 0 Z" fill={params.night ? '#4c7a5a' : '#a9d88a'} /><path d="M 0 316 Q 170 300 340 312 T 680 306 V 360 H 0 Z" fill={params.night ? '#3c6a4b' : '#8ecb6c'} />
          <ellipse cx="340" cy="334" rx={has.foot ? 128 : 96} ry="12" fill="#000" opacity="0.22" />
          {spread(has.foot, 60).map((x, i) => <g key={'f' + i} transform={`translate(${340 + x} 318)`}>{foot}</g>)}
          {spread(has.horn, 62).map((x, i) => <g key={'h' + i} transform={`translate(${340 + x} ${92 + x * x / 420}) rotate(${x * 0.34})`}>{horn}</g>)}
          <g key={n} transform="translate(340 196)"><path d="M -116 -10 q -44 6 -50 44 M 116 -10 q 44 6 50 44" fill="none" stroke={ink} strokeWidth="25" strokeLinecap="round" /><path d="M -116 -10 q -44 6 -50 44 M 116 -10 q 44 6 50 44" fill="none" stroke={body} strokeWidth="17" strokeLinecap="round" /><path d="M 0 -112 C 78 -112 128 -60 128 14 C 128 78 84 102 0 102 C -84 102 -128 78 -128 14 C -128 -60 -78 -112 0 -112 Z" fill={body} stroke={ink} strokeWidth="5" /><path d="M 0 -112 C 78 -112 128 -60 128 14 C 128 78 84 102 0 102 C -84 102 -128 78 -128 14 C -128 -60 -78 -112 0 -112 Z" fill="url(#mmBody)" />{[[-84, 44, 11], [-64, 70, 7], [86, 40, 9], [66, 68, 12]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity="0.28" />)}
            <path d="M -42 30 Q 0 76 42 30 Z" fill="#7f1d1d" stroke={ink} strokeWidth="4" strokeLinejoin="round" /><path d="M -22 32 l 8 12 l 8 -12 M 8 32 l 8 12 l 8 -12" fill="#fff" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />{spread(has.eye, 54).map((x, i) => <g key={'e' + i} transform={`translate(${x} ${-30 + Math.abs(x) * 0.12})`}>{eye}</g>)}</g>
          <path d={`M 0 350 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#4c5fa8" /><path d="M 0 350 H 680" stroke="#2e3c78" strokeWidth="5" />
        </g>
        {parts.map((k, i) => <g key={k} id={'add-' + k} onClick={() => add(k)} style={{ cursor: 'pointer' }} transform={`translate(${W / 2 + (i - (parts.length - 1) / 2) * 180} 410)`}><circle r="49" fill="#fffaf0" stroke="#a9b4d6" strokeWidth="5" /><g style={{ pointerEvents: 'none' }}>{ICON[k]}</g></g>)}
      </svg>
    </Panel>
  );
}
