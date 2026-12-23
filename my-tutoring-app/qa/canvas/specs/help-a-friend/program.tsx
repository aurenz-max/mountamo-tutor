function Display({ params, lumina }) {
  // Help a friend (preschool, age 4): what helps someone who is sad. Bunny is sad and the picture shows why. Three small
  // pictures show things Bear could do. The child taps one and Bear does it, large, beside Bunny; another tap changes it.
  // Bunny's face stays as it is whatever Bear does, so the child decides, not the screen.
  // params.why: 'knee' | 'cookie' | 'tower' | 'lost'. params.deeds: three of 'bandage' | 'share' | 'build' | 'hug' | 'laugh' |
  // 'leave' | 'eat' | 'drum', left to right. params.helps: the one that helps. It stands in the kit's Art.Scene (a
  // meadow with one tree); each card tap makes Bear hop and the card pop, the same for any card.
  const W = 680, H = 460;
  const SAY = { bandage: 'brings a bandage', share: 'gives half of the cookie', build: 'builds the tower again with Bunny', hug: 'gives a hug', laugh: 'points and laughs', leave: 'walks away', eat: 'eats all the cookies', drum: 'bangs a drum' };
  const WHY = { knee: 'Bunny fell and has a hurt knee', cookie: 'Bunny dropped a cookie in the mud', tower: "Bunny's block tower fell down", lost: "Bunny is crying because Mama went to work" };
  const why = WHY[params.why] ? params.why : 'knee';
  const deeds = Array.isArray(params.deeds) && params.deeds.length === 3 ? params.deeds : ['laugh', 'bandage', 'leave'];
  const helps = params.helps || 'bandage';
  const [pick, setPick] = useState(null), [taps, setTaps] = useState(0);

  useEffect(() => {
    lumina.goal(pick !== null && deeds[pick] === helps);
    lumina.scene({ whatHappened: WHY[why], thingsBearCouldDo: deeds.map(d => SAY[d]), bearNow: pick === null ? 'stands and waits' : SAY[deeds[pick]] });
  }, [pick]);


  const E = (t, x, y, s, r = 0) => <text transform={`translate(${x} ${y}) rotate(${r})`} textAnchor="middle" dominantBaseline="central" fontSize={s}>{t}</text>;
  const paw = (x, y, r) => <Buddy part="arm" kind="bear" x={x} y={y} size={1.16} turn={r} />;
  // Bear, feet on 0,0, about 190 tall, facing left towards Bunny.
  const bear = deed => {
    return <g>
      <Buddy kind="bear" x={0} y={0} size={1.16} mood={deed === 'laugh' ? 'happy' : 'calm'} away={deed === 'leave'} arms={deed === null ? 'down' : 'none'} />
      {deed === 'leave' && <g><g stroke="#64748b" strokeWidth="4" strokeLinecap="round"><path d="M -86 -70 h -20 M -82 -50 h -26 M -86 -30 h -20" /></g></g>}
      {deed === 'laugh' && <g>{paw(-62, -66, 78)}{paw(44, -46, -24)}<path d="M -96 -152 l -14 -8 M -92 -172 l -12 -14 M -100 -132 l -16 0" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" /></g>}
      {deed === 'bandage' && <g><g transform="translate(-74 -56) rotate(-35)"><rect x="-32" y="-13" width="64" height="26" rx="13" fill="#f5c99b" stroke="#9a5b2b" strokeWidth="2.5" /><rect x="-12" y="-13" width="24" height="26" fill="#fff1de" stroke="#9a5b2b" strokeWidth="1.5" />{[-22, 22].map(x => <g key={x} fill="#9a5b2b"><circle cx={x} cy="-5" r="1.8" /><circle cx={x} cy="5" r="1.8" /></g>)}</g>{paw(-50, -50, 60)}{paw(40, -46, -24)}</g>}
      {deed === 'share' && <g>{E('🍪', -76, -56, 46)}{paw(-50, -54, 64)}{E('🍪', 52, -44, 46)}{paw(40, -52, -40)}</g>}
      {deed === 'eat' && <g>{E('🍪', -6, -98, 42)}{E('🍪', 46, -34, 40)}{E('🍪', -44, -30, 40)}{paw(-32, -78, 36)}{paw(32, -74, -36)}</g>}
      {deed === 'build' && <g stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2"><rect x="-100" y="-36" width="36" height="36" rx="3" fill="#3b82f6" /><rect x="-100" y="-72" width="36" height="36" rx="3" fill="#facc15" /><rect x="-98" y="-112" width="36" height="36" rx="3" fill="#ef4444" />{paw(-54, -80, 56)}{paw(40, -46, -24)}</g>}
      {deed === 'hug' && <g>{paw(-58, -70, 74)}{paw(-50, -42, 100)}<path d="M -64 -150 C -78 -164 -92 -170 -90 -184 C -86 -200 -68 -198 -64 -184 C -60 -198 -42 -200 -38 -184 C -36 -170 -50 -164 -64 -150 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="2.5" /></g>}
      {deed === 'drum' && <g>{E('🥁', -44, -36, 62)}{paw(-52, -66, 40)}{paw(36, -62, -50)}<path d="M -84 -62 l -14 -10 M -90 -38 l -16 0 M -72 -80 l -8 -14" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" /></g>}

    </g>;
  };
    const bunny = <g>
    <Buddy kind="bunny" x={0} y={0} size={1.04} mood="sad" />
    {why === 'knee' && <g><ellipse cx="26" cy="-13" rx="11" ry="7" fill="#ef4444" /><path d="M 50 -34 l 10 -8 M 54 -18 l 13 -2 M 50 -4 l 11 5" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" /></g>}
  </g>;
  const X = i => 122 + i * 218;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={204} decor={false} sun={{ x: 520, y: 60 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Tree x={612} y={228} s={0.8} kind="round" /><Art.Bush x={540} y={236} s={0.6} />
          <path d={`M 0 282 H ${W} V ${H} H 0 Z`} fill="#fde68a" /><rect y="282" width={W} height={H - 282} fill={Art.fill.shade} opacity="0.5" /><path d={`M 0 282 H ${W}`} stroke="#d97706" strokeWidth="4" />
          {why === 'tower' && <g transform="translate(96 262)" stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2"><rect x="-44" y="-30" width="34" height="34" rx="3" fill="#3b82f6" /><rect x="-2" y="-22" width="34" height="34" rx="3" fill="#facc15" transform="rotate(24 14 -6)" /><rect x="-66" y="-2" width="34" height="34" rx="3" fill="#ef4444" transform="rotate(-18 -50 14)" /></g>}
          {why === 'cookie' && <g transform="translate(112 264)"><ellipse rx="56" ry="13" fill="#78502c" /><ellipse cx="-12" cy="-3" rx="22" ry="5" fill="#a0744a" />{E('🍪', 6, -10, 44, 24)}</g>}
          {why === 'knee' && <g transform="translate(92 260)"><ellipse cy="10" rx="46" ry="8" fill="#000" opacity="0.2" /><path d="M -40 10 Q -42 -24 -10 -28 Q 34 -30 38 10 Z" fill="#94a3b8" stroke="#475569" strokeWidth="2.5" /></g>}
          {why === 'lost' && <g transform="translate(92 196)"><Buddy kind="bunny" x={0} y={0} size={0.55} />{E('👜', 30, -14, 34)}</g>}
          <g id="bunny" transform="translate(232 262)">{bunny}</g>
          <g id="bear" transform="translate(408 262)"><Art.Bounce play={taps} kind="hop">{bear(pick === null ? null : deeds[pick])}</Art.Bounce></g>
        </g>
        {deeds.map((d, i) => <g key={d} id={'deed-' + d} onClick={() => { setPick(i); setTaps(n => n + 1); }} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 372)`}>
          <rect x="-98" y="-70" width="202" height="148" rx="16" fill="#000" opacity="0.2" /><Art.Bounce play={pick === i ? taps : 0} kind="pop-in"><rect x="-101" y="-76" width="202" height="148" rx="16" fill={pick === i ? '#e0e7ff' : '#fffdf5'} stroke={pick === i ? '#4338ca' : '#b45309'} strokeWidth={pick === i ? 7 : 3} />
          <g style={{ pointerEvents: 'none' }} transform="translate(14 64) scale(.66)">{bear(d)}</g></Art.Bounce>
        </g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
