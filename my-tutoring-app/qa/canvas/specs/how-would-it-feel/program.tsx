function Display({ params, lumina }) {
  // How would it feel? (preschool, age 4): what happened tells how somebody feels. Something has just happened to a
  // friend: a present came, an ice cream fell, thunder banged, a tower was knocked down. Three face cards show three
  // feelings. The child taps one and the friend makes that face, whichever it is; another tap changes it.
  // params.friend: a Buddy kind. params.what: 'present' | 'dropped' | 'thunder' | 'tower'. params.faces: 3 moods, left
  // to right, each 'happy' | 'sad' | 'scared' | 'cross' | 'sleepy'. params.feels: the mood that fits.
  const W = 680, H = 460, faces = (Array.isArray(params.faces) && params.faces.length ? params.faces : ['happy', 'sad', 'scared']).slice(0, 3);
  const [pick, setPick] = useState(-1);
  const what = params.what || 'present', storm = what === 'thunder';
  const SEEN = { present: 'a big present and balloons have come', dropped: 'the ice cream has fallen on the ground', thunder: 'there is lightning and thunder outside', tower: 'a kitten has knocked the block tower down' };

  useEffect(() => { lumina.goal(faces[pick] === params.feels); lumina.scene({ friend: params.friend, whatHappened: SEEN[what], faceCards: faces, friendsFace: pick < 0 ? 'plain, waiting' : faces[pick] }); }, [pick]);

  const choose = i => { setPick(i); playSound('pop'); };
  const block = (x, y, a, c) => <g key={x + ',' + y} transform={`translate(${x} ${y}) rotate(${a})`}><rect x="-23" y="-23" width="46" height="46" rx="6" fill={c} stroke="#1e293b" strokeWidth="3.5" /><rect x="-13" y="-13" width="26" height="26" rx="4" fill="#fff" opacity="0.35" /></g>;
  const PROP = {
    present: <g><path d="M 590 190 Q 576 130 560 108 M 590 190 Q 600 130 616 96 M 590 190 Q 590 110 588 70" fill="none" stroke="#64748b" strokeWidth="3" />{[[556, 80, '#ef4444'], [620, 70, '#3b82f6'], [588, 44, '#facc15']].map(([x, y, c]) => <g key={x}><ellipse cx={x} cy={y} rx="27" ry="32" fill={c} stroke="#334155" strokeWidth="3" /><ellipse cx={x - 9} cy={y - 12} rx="6" ry="9" fill="#fff" opacity="0.6" /></g>)}<ellipse cx="482" cy="306" rx="98" ry="11" fill="#000" opacity="0.2" /><rect x="400" y="200" width="164" height="104" rx="6" fill="#a855f7" stroke="#581c87" strokeWidth="4" /><rect x="390" y="172" width="184" height="38" rx="6" fill="#c084fc" stroke="#581c87" strokeWidth="4" /><path d="M 482 172 V 304" stroke="#fde047" strokeWidth="24" /><path d="M 482 170 Q 430 120 424 152 Q 424 172 482 172 Q 540 172 540 152 Q 534 120 482 170 Z" fill="#fde047" stroke="#a16207" strokeWidth="4" strokeLinejoin="round" /></g>,
    dropped: <g><ellipse cx="470" cy="304" rx="92" ry="17" fill="#f9a8c9" stroke="#be5b86" strokeWidth="4" /><g transform="translate(470 284) rotate(172)"><path d="M -27 0 H 27 L 0 92 Z" fill="#e3a857" stroke="#92581c" strokeWidth="4" strokeLinejoin="round" /><path d="M -18 12 L 10 58 M 4 4 L 17 30 M 18 12 L -10 58 M -4 4 L -17 30" stroke="#92581c" strokeWidth="2.5" /></g><path d="M 430 296 Q 428 266 470 264 Q 512 266 510 296 Q 470 308 430 296 Z" fill="#fbc2da" stroke="#be5b86" strokeWidth="4" />{[[392, 288], [552, 290], [566, 270]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#f9a8c9" stroke="#be5b86" strokeWidth="3" />)}</g>,
    thunder: <g><rect x="424" y="34" width="216" height="196" rx="8" fill="#232a5c" stroke="#f1f5f9" strokeWidth="11" /><path d="M 446 100 Q 438 66 474 68 Q 488 40 520 54 Q 552 40 572 66 Q 612 62 614 92 Q 612 112 590 112 H 470 Q 450 114 446 100 Z" fill="#64748b" stroke="#334155" strokeWidth="3" /><path d="M 540 104 L 506 158 H 530 L 512 212 L 566 146 H 540 L 560 104 Z" fill="#fde047" stroke="#a16207" strokeWidth="3.5" strokeLinejoin="round" />{[[460, 130], [480, 176], [454, 198], [588, 134], [606, 178], [584, 204]].map(([x, y]) => <path key={x + ',' + y} d={`M ${x} ${y} l -6 18`} stroke="#93c5fd" strokeWidth="4" strokeLinecap="round" />)}<path d="M 532 34 V 230" stroke="#f1f5f9" strokeWidth="7" opacity="0.5" /></g>,
    tower: <g><ellipse cx="450" cy="306" rx="120" ry="11" fill="#000" opacity="0.18" />{block(368, 280, 8, '#ef4444')}{block(424, 284, 0, '#3b82f6')}{block(402, 234, 38, '#facc15')}{block(480, 272, 52, '#22c55e')}<Buddy kind="cat" x={588} y={304} size={0.92} mood="happy" /></g>,
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="hfWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={storm ? '#5b6390' : what === 'dropped' ? '#8fd0f5' : '#fbd9a0'} /><stop offset="1" stopColor={storm ? '#8d94bd' : what === 'dropped' ? '#e4f5fe' : '#fdf1d9'} /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#hfWall)" />{what === 'dropped' ? <g><circle cx="618" cy="56" r="28" fill="#fde047" /><path d="M 360 84 q -4 -24 20 -22 q 8 -24 32 -14 q 26 -6 28 18 q 20 2 14 18 Z" fill="#fff" /></g> : Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 72 + 10} width="24" height="262" fill="#fff" opacity={storm ? 0.06 : 0.3} />)}
          <path d="M 0 262 H 680 V 340 H 0 Z" fill={what === 'dropped' ? '#8ecb6c' : storm ? '#7b5f58' : '#c9935c'} /><path d="M 0 262 H 680" stroke={what === 'dropped' ? '#6cad4b' : '#fff'} strokeWidth="7" opacity="0.7" />
          {PROP[what] || PROP.present}
          <Buddy kind={params.friend} x={196} y={312} size={1.34} mood={pick < 0 ? 'calm' : faces[pick]} />
          <path d={`M 0 334 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#4c5fa8" /><path d={`M 0 334 H ${W}`} stroke="#2e3c78" strokeWidth="5" />
        </g>
        {faces.map((f, i) => <g key={i} id={'face-' + i} onClick={() => choose(i)} style={{ cursor: 'pointer' }} transform={`translate(${W / 2 + (i - (faces.length - 1) / 2) * 184} 397)`}><rect x="-66" y="-54" width="132" height="108" rx="18" fill="#000" opacity="0.25" /><rect x="-66" y="-58" width="132" height="108" rx="18" fill="#fffaf0" stroke={pick === i ? '#f1f5f9' : '#a9b4d6'} strokeWidth={pick === i ? 8 : 4} /><svg x="-50" y="-54" width="100" height="100" viewBox="-56 -170 112 112" style={{ pointerEvents: 'none' }}><Buddy kind={params.friend} x={0} y={0} size={1} mood={f} /></svg></g>)}
      </svg>
    </Panel>
  );
}
