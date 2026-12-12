function Display({ params, lumina }) {
  // What makes Bear jump? (preschool, age 3): try things and find out what each one does. A friend stands on a small
  // stage with three instruments in front. Each plays its own sound and makes the friend do one thing: jump, dance, spin
  // or sleep. The child tries them, then goes back to the one that was asked for. Every instrument always does the same.
  // params.friend: a Buddy kind. params.band: 3 of { toy: 'drum' | 'bell' | 'horn' | 'shaker', act: 'jump' | 'dance' |
  // 'spin' | 'sleep' | 'wave' }, left to right. params.want: the act asked for.
  const W = 680, H = 460, band = (Array.isArray(params.band) && params.band.length ? params.band : [{ toy: 'drum', act: 'jump' }, { toy: 'bell', act: 'sleep' }]).slice(0, 3);
  const [hit, setHit] = useState({ i: -1, n: 0 });
  const DOES = { jump: 'jumped', dance: 'danced', spin: 'spun around', sleep: 'fell asleep', wave: 'waved' }, last = band[hit.i];

  useEffect(() => { lumina.goal(!!last && last.act === params.want); lumina.scene({ friend: params.friend, instruments: band.map(b => b.toy), lastPlayed: last ? last.toy : 'nothing yet', ...(last ? { andTheFriend: DOES[last.act] } : {}), timesPlayed: hit.n }); }, [hit]);

  const play = i => { const t = band[i].toy; if (t === 'drum') playDrum('big'); else if (t === 'shaker') playDrum('shaker'); else if (t === 'horn') playNote('E4', { voice: 'pipe' }); else playNote('C5', { voice: 'bell' }); setHit(h => ({ i, n: h.n + 1 })); };
  const TOY = {
    drum: <g><path d="M -54 -22 V 26 Q 0 56 54 26 V -22 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="4" /><path d="M -54 -14 L -27 38 L 0 -6 L 27 38 L 54 -14" fill="none" stroke="#fde68a" strokeWidth="5" strokeLinejoin="round" /><ellipse cy="-22" rx="54" ry="19" fill="#fef3c7" stroke="#7f1d1d" strokeWidth="4" /><path d="M -14 -26 L -46 -56 M 16 -26 L 48 -56" stroke="#a16207" strokeWidth="7" strokeLinecap="round" /><circle cx="-13" cy="-25" r="8" fill="#f59e0b" stroke="#7c4a03" strokeWidth="2.5" /><circle cx="15" cy="-25" r="8" fill="#f59e0b" stroke="#7c4a03" strokeWidth="2.5" /></g>,
    bell: <g><path d="M -10 -50 H 10 V -40 H -10 Z" fill="#92600f" stroke="#5c3a07" strokeWidth="3" /><circle cy="38" r="12" fill="#b45309" stroke="#5c3a07" strokeWidth="3" /><path d="M -50 32 Q -34 18 -32 -8 Q -30 -42 0 -42 Q 30 -42 32 -8 Q 34 18 50 32 Z" fill="#fbbf24" stroke="#92600f" strokeWidth="4" strokeLinejoin="round" /><path d="M -17 -20 Q -20 4 -28 18" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.7" /></g>,
    horn: <g><circle cx="-52" cy="8" r="19" fill="#334155" stroke="#0f172a" strokeWidth="4" /><path d="M -34 0 H 8 Q 30 -4 46 -38 Q 62 8 46 48 Q 30 20 8 16 H -34 Z" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="4" strokeLinejoin="round" /><ellipse cx="47" cy="5" rx="11" ry="42" fill="#1e40af" stroke="#1e3a8a" strokeWidth="3" /><path d="M -22 5 H 8" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" /></g>,
    shaker: <g transform="rotate(28)"><rect x="-9" y="8" width="18" height="50" rx="8" fill="#a8682f" stroke="#5b3413" strokeWidth="4" /><ellipse cy="-20" rx="34" ry="36" fill="#4ade80" stroke="#166534" strokeWidth="4" /><path d="M -33 -24 Q 0 -10 33 -24 M -31 -8 Q 0 6 31 -8" fill="none" stroke="#fef08a" strokeWidth="6" /><ellipse cx="-13" cy="-38" rx="8" ry="5" fill="#fff" opacity="0.7" /></g>,
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="wjBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c3a86" /><stop offset="1" stopColor="#7a5cb8" /></linearGradient><linearGradient id="wjCurtain" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e11d48" /><stop offset="1" stopColor="#9f1239" /></linearGradient><style>{'.wjHit{animation:wjHit .35s ease-out;transform-box:fill-box;transform-origin:50% 60%}@keyframes wjHit{0%{transform:scale(.86) rotate(-7deg)}50%{transform:scale(1.1) rotate(6deg)}100%{transform:none}}'}</style></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#wjBack)" />{[[190, 70], [250, 120], [300, 52], [400, 60], [452, 124], [494, 74]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M 0 -11 L 3 -3 L 11 0 L 3 3 L 0 11 L -3 3 L -11 0 L -3 -3 Z" fill="#fde68a" opacity="0.75" />)}<path d="M 340 -10 L 190 292 H 490 Z" fill="#fff" opacity="0.13" />
          <path d="M 0 0 H 150 Q 138 130 84 170 Q 112 220 96 290 H 0 Z" fill="url(#wjCurtain)" /><path d="M 680 0 H 530 Q 542 130 596 170 Q 568 220 584 290 H 680 Z" fill="url(#wjCurtain)" />{[30, 66, 102, 578, 614, 650].map(x => <path key={x} d={`M ${x} 22 Q ${x + (x < 340 ? -4 : 4)} 160 ${x + (x < 340 ? -10 : 10)} 286`} stroke="#7a0b2b" strokeWidth="4" fill="none" opacity="0.5" />)}<path d="M 0 0 H 680 V 26 Q 637 50 595 26 T 510 26 T 425 26 T 340 26 T 255 26 T 170 26 T 85 26 T 0 26 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="3" />
          <path d={`M 0 288 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#b87a42" /><path d="M 0 288 H 680" stroke="#7a4a1e" strokeWidth="5" />{[320, 356, 396, 434].map(y => <path key={y} d={`M 0 ${y} H 680`} stroke="#8f5c2c" strokeWidth="3" opacity="0.5" />)}<ellipse cx="340" cy="284" rx="118" ry="20" fill="#fde68a" opacity="0.55" />
          <Buddy kind={params.friend} x={340} y={286} size={1.12} mood={hit.n ? 'happy' : 'calm'} act={last ? last.act : null} actKey={hit.n} />
        </g>
        {band.map((b, i) => <g key={i} id={'toy-' + i} onClick={() => play(i)} style={{ cursor: 'pointer' }} transform={`translate(${W / 2 + (i - (band.length - 1) / 2) * 190} 380)`}><rect x="-84" y="-64" width="168" height="136" fill="transparent" /><ellipse cy="58" rx="62" ry="9" fill="#000" opacity="0.25" /><g key={hit.i === i ? hit.n : 'still'} className={hit.i === i ? 'wjHit' : ''}>{TOY[b.toy] || TOY.drum}</g></g>)}
      </svg>
    </Panel>
  );
}
