function Display({ params, lumina }) {
  // What makes Bear jump? (preschool, age 3): try things and find out what each one does. A friend stands on a small
  // stage with three instruments in front. Each plays its own sound and makes the friend do one thing: jump, dance, spin
  // or sleep. The child tries them, then goes back to the one that was asked for. Every instrument always does the same.
  // The stage stands in the kit's Art.Scene room at night; every instrument tapped sends up the same notes (Art.Burst).
  // params.friend: a Buddy kind. params.band: 3 of { toy: 'drum' | 'bell' | 'horn' | 'shaker', act: 'jump' | 'dance' |
  // 'spin' | 'sleep' | 'wave' }, left to right. params.want: the act asked for.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  const PIC = { 'drum': [1.268, 0.954], 'bell': [1.107, 1.093], 'trumpet': [1.300, 0.465], 'maracas': [1.252, 0.967] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 460, band = (Array.isArray(params.band) && params.band.length ? params.band : [{ toy: 'drum', act: 'jump' }, { toy: 'bell', act: 'sleep' }]).slice(0, 3);
  const [hit, setHit] = useState({ i: -1, n: 0 });
  const DOES = { jump: 'jumped', dance: 'danced', spin: 'spun around', sleep: 'fell asleep', wave: 'waved' }, last = band[hit.i];

  useEffect(() => { lumina.goal(!!last && last.act === params.want); lumina.scene({ friend: params.friend, instruments: band.map(b => b.toy), lastPlayed: last ? last.toy : 'nothing yet', ...(last ? { andTheFriend: DOES[last.act] } : {}), timesPlayed: hit.n }); }, [hit]);

  const play = i => { const t = band[i].toy; if (t === 'drum') playDrum('big'); else if (t === 'shaker') playDrum('shaker'); else if (t === 'horn') playNote('E4', { voice: 'pipe' }); else playNote('C5', { voice: 'bell' }); setHit(h => ({ i, n: h.n + 1 })); };
  const TOY = {
    drum: pic('drum', '🥁', 0, 58, 134),
    bell: pic('bell', '🔔', 0, 60, 116),
    horn: pic('trumpet', '🎺', 0, 50, 156),
    shaker: pic('maracas', '🪇', 0, 58, 130),
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="wjCurtain" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="34" y2="2" spreadMethod="repeat"><stop offset="0" stopColor="#5e0a20" /><stop offset="0.4" stopColor="#d3213f" /><stop offset="0.55" stopColor="#f0506a" /><stop offset="0.75" stopColor="#b3152f" /><stop offset="1" stopColor="#5e0a20" /></linearGradient><linearGradient id="wjDrape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.45" /><stop offset="0.4" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient><style>{'.wjHit{animation:wjHit .35s ease-out;transform-box:fill-box;transform-origin:50% 60%}@keyframes wjHit{0%{transform:scale(.86) rotate(-7deg)}50%{transform:scale(1.1) rotate(6deg)}100%{transform:none}}'}</style></defs>
        <Art.Scene w={W} h={H} place="room" time="night" ground={288} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          {[[190, 70], [250, 120], [300, 52], [400, 60], [452, 124], [494, 74]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M 0 -11 L 3 -3 L 11 0 L 3 3 L 0 11 L -3 3 L -11 0 L -3 -3 Z" fill="#fde68a" opacity="0.75" />)}<path d="M 340 -10 L 190 292 H 490 Z" fill="#fff" opacity="0.13" />
          <path d="M 0 0 H 150 Q 138 130 84 170 Q 112 220 96 290 H 0 Z" fill="url(#wjCurtain)" stroke="#ff8fa3" strokeWidth="1.5" /><path d="M 0 0 H 150 Q 138 130 84 170 Q 112 220 96 290 H 0 Z" fill="url(#wjDrape)" /><path d="M 680 0 H 530 Q 542 130 596 170 Q 568 220 584 290 H 680 Z" fill="url(#wjCurtain)" stroke="#ff8fa3" strokeWidth="1.5" /><path d="M 680 0 H 530 Q 542 130 596 170 Q 568 220 584 290 H 680 Z" fill="url(#wjDrape)" /><g strokeLinecap="round"><path d="M 0 176 Q 50 190 92 168" stroke="#8a5c0c" strokeWidth="9" fill="none" /><path d="M 0 175 Q 50 189 92 167" stroke="#ffe08a" strokeWidth="5" fill="none" strokeDasharray="6 5" /><path d="M 680 176 Q 630 190 588 168" stroke="#8a5c0c" strokeWidth="9" fill="none" /><path d="M 680 175 Q 630 189 588 167" stroke="#ffe08a" strokeWidth="5" fill="none" strokeDasharray="6 5" /></g><path d="M 0 0 H 680 V 28 Q 637.5 56 595 28 Q 552.5 56 510 28 Q 467.5 56 425 28 Q 382.5 56 340 28 Q 297.5 56 255 28 Q 212.5 56 170 28 Q 127.5 56 85 28 Q 42.5 56 0 28 Z" fill="url(#wjCurtain)" stroke="#ffd76e" strokeWidth="3" strokeLinejoin="round" /><path d="M 0 0 H 680 V 28 Q 637.5 56 595 28 Q 552.5 56 510 28 Q 467.5 56 425 28 Q 382.5 56 340 28 Q 297.5 56 255 28 Q 212.5 56 170 28 Q 127.5 56 85 28 Q 42.5 56 0 28 Z" fill="url(#wjDrape)" />
          <rect y="288" width={W} height={H - 288} fill={Art.fill.wood} opacity="0.55" /><path d="M 0 288 H 680" stroke="#7a4a1e" strokeWidth="5" /><Art.Glow x={340} y={292} r={96} color="#fde68a" /><ellipse cx="340" cy="290" rx="118" ry="20" fill="#fde68a" opacity="0.55" />
          <Buddy kind={params.friend} x={340} y={286} size={1.12} mood={hit.n ? 'happy' : 'calm'} act={last ? last.act : null} actKey={hit.n} />
        </g>
        {band.map((b, i) => <g key={i} id={'toy-' + i} onClick={() => play(i)} style={{ cursor: 'pointer' }} transform={`translate(${W / 2 + (i - (band.length - 1) / 2) * 190} 380)`}><rect x="-84" y="-64" width="168" height="136" fill="transparent" /><Art.Shadow x={0} y={58} w={128} /><g key={hit.i === i ? hit.n : 'still'} className={hit.i === i ? 'wjHit' : ''}>{TOY[b.toy] || TOY.drum}</g><Art.Burst x={0} y={-50} kind="notes" play={hit.i === i ? hit.n : 0} /></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
