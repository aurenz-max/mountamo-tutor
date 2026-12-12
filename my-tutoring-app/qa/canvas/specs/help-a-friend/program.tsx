function Display({ params, lumina }) {
  // Help a friend (preschool, age 4): what helps someone who is sad. Bunny is sad and the picture shows why. Three small
  // pictures show things Bear could do. The child taps one and Bear does it, large, beside Bunny; another tap changes it.
  // Bunny's face stays as it is whatever Bear does, so the child decides, not the screen.
  // params.why: 'knee' | 'cookie' | 'tower' | 'lost'. params.deeds: three of 'bandage' | 'share' | 'build' | 'hug' | 'laugh' |
  // 'leave' | 'eat' | 'drum', left to right. params.helps: the one that helps.
  const W = 680, H = 460;
  const SAY = { bandage: 'brings a bandage', share: 'gives half of the cookie', build: 'builds the tower again with Bunny', hug: 'gives a hug', laugh: 'points and laughs', leave: 'walks away', eat: 'eats all the cookies', drum: 'bangs a drum' };
  const WHY = { knee: 'Bunny fell and has a hurt knee', cookie: 'Bunny dropped a cookie in the mud', tower: "Bunny's block tower fell down", lost: "Bunny is crying because Mama went to work" };
  const why = WHY[params.why] ? params.why : 'knee';
  const deeds = Array.isArray(params.deeds) && params.deeds.length === 3 ? params.deeds : ['laugh', 'bandage', 'leave'];
  const helps = params.helps || 'bandage';
  const [pick, setPick] = useState(null);

  useEffect(() => {
    lumina.goal(pick !== null && deeds[pick] === helps);
    lumina.scene({ whatHappened: WHY[why], thingsBearCouldDo: deeds.map(d => SAY[d]), bearNow: pick === null ? 'stands and waits' : SAY[deeds[pick]] });
  }, [pick]);

  const fur = '#b7791f', line = '#713f12', tan = '#e7c78f';
  const E = (t, x, y, s, r = 0) => <text transform={`translate(${x} ${y}) rotate(${r})`} textAnchor="middle" dominantBaseline="central" fontSize={s}>{t}</text>;
  const paw = (x, y, r) => <ellipse cx={x} cy={y} rx="12" ry="27" fill={fur} stroke={line} strokeWidth="2.5" transform={`rotate(${r} ${x} ${y})`} />;
  // Bear, feet on 0,0, about 190 tall, facing left towards Bunny.
  const bear = deed => {
    const back = deed === 'leave';
    return <g>
      {[-1, 1].map(s => <g key={s}><circle cx={s * 34} cy="-166" r="16" fill={fur} stroke={line} strokeWidth="2.5" />{!back && <circle cx={s * 34} cy="-166" r="8" fill={tan} />}<ellipse cx={s * 24} cy="-8" rx="22" ry="12" fill={fur} stroke={line} strokeWidth="2.5" /></g>)}
      <path d="M -42 -10 Q -56 -80 0 -86 Q 56 -80 42 -10 Z" fill={fur} stroke={line} strokeWidth="2.5" />{back ? <circle cy="-28" r="11" fill={tan} stroke={line} strokeWidth="2.5" /> : <ellipse cy="-44" rx="26" ry="30" fill={tan} />}
      <circle cy="-130" r="48" fill={fur} stroke={line} strokeWidth="2.5" /><circle cy="-130" r="48" fill="url(#hfBall)" />
      {!back && <g><ellipse cx="-4" cy="-114" rx="25" ry="18" fill={tan} />{deed === 'laugh' ? [-21, 15].map(x => <path key={x} d={`M ${x - 8} -134 l 8 -8 l 8 8`} fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />) : [-21, 15].map(x => <g key={x}><circle cx={x} cy="-137" r="6.5" fill="#1c1917" /><circle cx={x + 2} cy="-140" r="2.2" fill="#fff" /></g>)}<ellipse cx="-4" cy="-123" rx="7.5" ry="5.5" fill="#1c1917" />{deed === 'laugh' ? <path d="M -20 -112 H 12 Q 8 -92 -4 -92 Q -16 -92 -20 -112 Z" fill="#7f1d1d" /> : <path d="M -14 -110 Q -4 -101 6 -110" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />}</g>}
      {back && <g>{paw(-48, -50, 20)}{paw(48, -50, -20)}<g stroke="#64748b" strokeWidth="4" strokeLinecap="round"><path d="M -86 -70 h -20 M -82 -50 h -26 M -86 -30 h -20" /></g></g>}
      {deed === 'laugh' && <g>{paw(-62, -66, 78)}{paw(44, -46, -24)}<path d="M -96 -152 l -14 -8 M -92 -172 l -12 -14 M -100 -132 l -16 0" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" /></g>}
      {deed === 'bandage' && <g><g transform="translate(-74 -56) rotate(-35)"><rect x="-32" y="-13" width="64" height="26" rx="13" fill="#f5c99b" stroke="#9a5b2b" strokeWidth="2.5" /><rect x="-12" y="-13" width="24" height="26" fill="#fff1de" stroke="#9a5b2b" strokeWidth="1.5" />{[-22, 22].map(x => <g key={x} fill="#9a5b2b"><circle cx={x} cy="-5" r="1.8" /><circle cx={x} cy="5" r="1.8" /></g>)}</g>{paw(-50, -50, 60)}{paw(40, -46, -24)}</g>}
      {deed === 'share' && <g>{E('🍪', -76, -56, 46)}{paw(-50, -54, 64)}{E('🍪', 52, -44, 46)}{paw(40, -52, -40)}</g>}
      {deed === 'eat' && <g>{E('🍪', -6, -98, 42)}{E('🍪', 46, -34, 40)}{E('🍪', -44, -30, 40)}{paw(-32, -78, 36)}{paw(32, -74, -36)}</g>}
      {deed === 'build' && <g stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2"><rect x="-100" y="-36" width="36" height="36" rx="3" fill="#3b82f6" /><rect x="-100" y="-72" width="36" height="36" rx="3" fill="#facc15" /><rect x="-98" y="-112" width="36" height="36" rx="3" fill="#ef4444" />{paw(-54, -80, 56)}{paw(40, -46, -24)}</g>}
      {deed === 'hug' && <g>{paw(-58, -70, 74)}{paw(-50, -42, 100)}<path d="M -64 -150 C -78 -164 -92 -170 -90 -184 C -86 -200 -68 -198 -64 -184 C -60 -198 -42 -200 -38 -184 C -36 -170 -50 -164 -64 -150 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="2.5" /></g>}
      {deed === 'drum' && <g>{E('🥁', -44, -36, 62)}{paw(-52, -66, 40)}{paw(36, -62, -50)}<path d="M -84 -62 l -14 -10 M -90 -38 l -16 0 M -72 -80 l -8 -14" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" /></g>}
      {deed === null && <g>{paw(-46, -44, 22)}{paw(46, -44, -22)}</g>}
    </g>;
  };
  const coat = '#e7e5e4', pink = '#fbcfe8', grey = '#78716c';
  const bunny = <g>
    {[-1, 1].map(s => <g key={s} transform={`rotate(${s * 24} 0 -140)`}><ellipse cx={s * 14} cy="-186" rx="12" ry="32" fill={coat} stroke={grey} strokeWidth="2.5" /><ellipse cx={s * 14} cy="-184" rx="5.5" ry="22" fill={pink} /></g>)}
    <ellipse cy="-46" rx="38" ry="42" fill={coat} stroke={grey} strokeWidth="2.5" /><ellipse cy="-40" rx="22" ry="28" fill={pink} />{[-1, 1].map(s => <g key={s}><ellipse cx={s * 26} cy="-10" rx="20" ry="12" fill={coat} stroke={grey} strokeWidth="2.5" /><ellipse cx={s * 32} cy="-52" rx="10" ry="22" fill={coat} stroke={grey} strokeWidth="2.5" transform={`rotate(${s * 30} ${s * 32} -52)`} /></g>)}
    <circle cy="-116" r="43" fill={coat} stroke={grey} strokeWidth="2.5" /><circle cy="-116" r="43" fill="url(#hfBall)" />{[-17, 17].map(x => <g key={x}><circle cx={x} cy="-120" r="6.5" fill="#1c1917" /><circle cx={x + 2} cy="-123" r="2.2" fill="#fff" /><path d={`M ${x - 9} ${x < 0 ? -132 : -137} L ${x + 9} ${x < 0 ? -137 : -132}`} stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" /><path d={`M ${x + (x < 0 ? -8 : 8)} -108 q 7 11 0 17 q -7 -6 0 -17 Z`} fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" /></g>)}<ellipse cy="-108" rx="6" ry="4.5" fill={grey} /><path d="M -12 -90 Q 0 -102 12 -90" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />
    {why === 'knee' && <g><ellipse cx="26" cy="-13" rx="11" ry="7" fill="#ef4444" /><path d="M 50 -34 l 10 -8 M 54 -18 l 13 -2 M 50 -4 l 11 5" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" /></g>}
  </g>;
  const X = i => 122 + i * 218;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="hfBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
          <linearGradient id="hfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9bd5f5" /><stop offset="1" stopColor="#e8f7ff" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#hfSky)" />
          <path d="M 0 176 Q 160 136 330 168 T 680 160 V 240 H 0 Z" fill="#b4dba0" /><g transform="translate(606 78)"><rect x="-9" y="40" width="18" height="66" fill="#92400e" /><circle cy="20" r="42" fill="#5fa052" /><circle cx="-28" cy="36" r="27" fill="#6cb05e" /><circle cx="28" cy="38" r="26" fill="#549547" /></g>
          <path d={`M 0 204 H ${W} V 290 H 0 Z`} fill="#83bb6a" /><path d={`M 0 282 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#fde68a" /><path d={`M 0 282 H ${W}`} stroke="#d97706" strokeWidth="4" />
          {why === 'tower' && <g transform="translate(96 262)" stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2"><rect x="-44" y="-30" width="34" height="34" rx="3" fill="#3b82f6" /><rect x="-2" y="-22" width="34" height="34" rx="3" fill="#facc15" transform="rotate(24 14 -6)" /><rect x="-66" y="-2" width="34" height="34" rx="3" fill="#ef4444" transform="rotate(-18 -50 14)" /></g>}
          {why === 'cookie' && <g transform="translate(112 264)"><ellipse rx="56" ry="13" fill="#78502c" /><ellipse cx="-12" cy="-3" rx="22" ry="5" fill="#a0744a" />{E('🍪', 6, -10, 44, 24)}</g>}
          {why === 'knee' && <g transform="translate(92 260)"><ellipse cy="10" rx="46" ry="8" fill="#000" opacity="0.2" /><path d="M -40 10 Q -42 -24 -10 -28 Q 34 -30 38 10 Z" fill="#94a3b8" stroke="#475569" strokeWidth="2.5" /></g>}
          {why === 'lost' && <g transform="translate(92 196)"><g transform="scale(.5)"><ellipse cy="-46" rx="38" ry="42" fill="#d6d3d1" stroke={grey} strokeWidth="4" /><circle cy="-116" r="43" fill="#d6d3d1" stroke={grey} strokeWidth="4" />{[-1, 1].map(s => <ellipse key={s} cx={s * 18} cy="-180" rx="13" ry="38" fill="#d6d3d1" stroke={grey} strokeWidth="4" transform={`rotate(${s * 10} ${s * 18} -150)`} />)}<circle cy="-24" r="13" fill="#fff" /></g>{E('👜', 30, -14, 34)}</g>}
          <ellipse cx="232" cy="262" rx="62" ry="10" fill="#000" opacity="0.22" /><g id="bunny" transform="translate(232 262)">{bunny}</g>
          <ellipse cx="408" cy="262" rx="66" ry="10" fill="#000" opacity="0.22" /><g id="bear" transform="translate(408 262)">{bear(pick === null ? null : deeds[pick])}</g>
        </g>
        {deeds.map((d, i) => <g key={d} id={'deed-' + d} onClick={() => setPick(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 372)`}>
          <rect x="-98" y="-70" width="202" height="148" rx="16" fill="#000" opacity="0.2" /><rect x="-101" y="-76" width="202" height="148" rx="16" fill={pick === i ? '#e0e7ff' : '#fffdf5'} stroke={pick === i ? '#4338ca' : '#b45309'} strokeWidth={pick === i ? 7 : 3} />
          <g style={{ pointerEvents: 'none' }} transform="translate(14 64) scale(.66)">{bear(d)}</g>
        </g>)}
      </svg>
    </Panel>
  );
}
