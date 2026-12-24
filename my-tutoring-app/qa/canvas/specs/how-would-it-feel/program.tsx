function Display({ params, lumina }) {
  // How would it feel? (preschool, age 4): what happened tells how somebody feels. Something has just happened to a
  // friend: a present came, an ice cream fell, thunder banged, a tower was knocked down. Three face cards show three
  // feelings. The child taps one and the friend makes that face, whichever it is; another tap changes it.
  // params.friend: a Buddy kind. params.what: 'present' | 'dropped' | 'thunder' | 'tower'. params.faces: 3 moods, left
  // to right, each 'happy' | 'sad' | 'scared' | 'cross' | 'sleepy'. params.feels: the mood that fits.
  // It stands in the kit's Art.Scene (a room, or a park for the ice cream); each card tap makes the friend wobble and
  // the card pop, the same for any card.
  const W = 680, H = 460, faces = (Array.isArray(params.faces) && params.faces.length ? params.faces : ['happy', 'sad', 'scared']).slice(0, 3);
  const [pick, setPick] = useState(-1), [taps, setTaps] = useState(0);
  const what = params.what || 'present', storm = what === 'thunder';
  const SEEN = { present: 'a big present and balloons have come', dropped: 'the ice cream has fallen on the ground', thunder: 'there is lightning and thunder outside', tower: 'a kitten has knocked the block tower down' };

  useEffect(() => { lumina.goal(faces[pick] === params.feels); lumina.scene({ friend: params.friend, whatHappened: SEEN[what], faceCards: faces, friendsFace: pick < 0 ? 'plain, waiting' : faces[pick] }); }, [pick]);

  const choose = i => { setPick(i); setTaps(n => n + 1); playSound('pop'); };
  const block = (x, y, a, c) => <g key={x + ',' + y} transform={`translate(${x} ${y}) rotate(${a})`}><rect x="-23" y="-23" width="46" height="46" rx="6" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><rect x="-23" y="-23" width="46" height="46" rx="6" fill={Art.fill.shade} /><rect x="-14" y="-14" width="28" height="28" rx="4" fill="#fff3d6" /><rect x="-14" y="-14" width="28" height="28" rx="4" fill={Art.fill.shade} /></g>;
  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const PROP = {
    present: <g>{[[548, 116, 200], [622, 108, 50], [586, 90, 0]].map(([x, y, turn], i) => <Art.Float key={x} amp={4} s={3 + i * 0.4}>{pic('balloon', x, y, 124, { style: { filter: `hue-rotate(${turn}deg)${turn === 50 ? ' brightness(1.6)' : ''}` } })}</Art.Float>)}<Art.Shadow x={478} y={308} w={190} h={11} />{pic('gift', 478, 214, 176)}</g>,
    dropped: <g><Art.Shadow x={470} y={314} w={200} h={12} /><path d="M 376 306 Q 380 290 412 290 Q 440 278 476 282 Q 530 280 548 292 Q 572 296 562 309 Q 530 322 470 321 Q 396 322 376 306 Z" fill="#f29abf" /><path d="M 376 306 Q 380 290 412 290 Q 440 278 476 282 Q 530 280 548 292 Q 572 296 562 309 Q 530 322 470 321 Q 396 322 376 306 Z" fill={Art.fill.shade} stroke="#ffd0e3" strokeWidth="2" />{pic('ice-cream', 470, 236, 128, { transform: 'rotate(171 470 236)' })}<path d="M 424 300 Q 430 284 446 296 Q 462 306 478 294 Q 494 284 508 298 Q 522 308 500 314 Q 460 320 432 312 Q 420 308 424 300 Z" fill="#f7b3d0" /><path d="M 424 300 Q 430 284 446 296 Q 462 306 478 294 Q 494 284 508 298 Q 522 308 500 314 Q 460 320 432 312 Q 420 308 424 300 Z" fill={Art.fill.shade} />{[[388, 284, 7], [560, 284, 8], [582, 304, 6]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#f29abf" /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} /></g>)}</g>,
    thunder: <g><Art.Glow x={532} y={140} r={170} color="#a5b4fc" /><rect x="424" y="34" width="216" height="196" rx="8" fill="#131a45" /><path d="M 430 176 Q 480 150 540 172 T 634 166 V 224 H 430 Z" fill="#0b2a33" />{pic('thunderstorm', 532, 128, 158)}<path d="M 440 44 L 500 44 L 440 128 Z" fill="#fff" opacity="0.07" /><path d="M 532 34 V 230 M 424 132 H 640" stroke="#0b1026" strokeOpacity="0.5" strokeWidth="9" /><path d="M 532 34 V 230 M 424 132 H 640" stroke="#cbd5e1" strokeOpacity="0.7" strokeWidth="5" /><rect x="424" y="34" width="216" height="196" rx="8" fill="none" stroke="#7a4a22" strokeWidth="15" /><rect x="418" y="28" width="228" height="208" rx="11" fill="none" stroke="#d9a066" strokeOpacity="0.8" strokeWidth="2.5" /><rect x="408" y="232" width="248" height="15" rx="5" fill="#8a5528" /><rect x="408" y="232" width="248" height="15" rx="5" fill={Art.fill.shade} /></g>,
    tower: <g>{[[368, 48], [424, 48], [480, 62]].map(([x, w]) => <Art.Shadow key={x} x={x} y={307} w={w} h={8} />)}{block(368, 280, 8, '#ef4444')}{block(424, 284, 0, '#3b82f6')}{block(402, 234, 38, '#facc15')}{block(480, 272, 52, '#22c55e')}<Buddy kind="cat" x={588} y={304} size={0.92} mood="happy" /></g>,
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={what === 'dropped' ? 'park' : 'room'} time={storm ? 'dusk' : 'day'} wall={storm ? '#6b739e' : undefined} ground={262} window={storm || what === 'dropped' ? false : { x: 296, y: 28, w: 96, h: 84 }} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={196} y={314} w={190} />
          {PROP[what] || PROP.present}
          <Art.Bounce play={taps} kind="wobble"><Buddy kind={params.friend} x={196} y={312} size={1.34} mood={pick < 0 ? 'calm' : faces[pick]} /></Art.Bounce>
          <path d={`M 0 334 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#1a2039" /><rect y="334" width={W} height={H - 334} fill={Art.fill.shade} /><path d={`M 0 334 H ${W}`} stroke="#2e3c78" strokeWidth="5" />
        </g>
        {faces.map((f, i) => <g key={i} transform={`translate(${W / 2 + (i - (faces.length - 1) / 2) * 184} 397)`}><rect x="-66" y="-54" width="132" height="108" rx="18" fill="#000" opacity="0.25" /><Art.Bounce play={pick === i ? taps : 0} kind="pop-in"><rect id={'face-' + i} onClick={() => choose(i)} style={{ cursor: 'pointer' }} x="-66" y="-58" width="132" height="108" rx="18" fill="#26345f" stroke={pick === i ? '#f1f5f9' : '#a9b4d6'} strokeWidth={pick === i ? 8 : 4} /><svg x="-50" y="-54" width="100" height="100" viewBox="-56 -170 112 112" style={{ pointerEvents: 'none' }}><Buddy kind={params.friend} x={0} y={0} size={1} mood={f} /></svg></Art.Bounce></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
