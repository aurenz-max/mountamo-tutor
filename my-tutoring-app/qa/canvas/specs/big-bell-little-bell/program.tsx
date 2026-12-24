function Display({ params, lumina }) {
  // Big bell, little bell (preschool, age 3): a big bell sounds low and a little one sounds high. Three bells hang from a
  // beam. A tap rings one: it swings and sounds, and stays marked with sound lines until another is rung. Every bell may
  // be tried as often as the child likes; the last one rung is the one that counts.
  // params.bells: 3 sizes left to right, 0 little, 1 middle, 2 big. params.want: the size that was asked for.
  // params.friend: 'mouse' or a Buddy kind that listens. params.colors: the 3 bells' colours. params.sky: a tint on the sky.
  // It stands in the kit's Art.Scene (a meadow); a rung bell sends out a burst of notes, whichever bell it is.
  const W = 680, H = 460, bells = (Array.isArray(params.bells) && params.bells.length ? params.bells : [1, 2, 0]).slice(0, 3).map(Number), colors = params.colors || ['#facc15', '#f59e0b', '#fde047'];
  const [last, setLast] = useState(-1), [n, setN] = useState(0);
  const NAME = ['the little bell', 'the middle bell', 'the big bell'], HZ = [1046.5, 466, 174.6], S = [0.5, 0.78, 1.14], X = [148, 344, 538];

  useEffect(() => { lumina.goal(last >= 0 && bells[last] === Number(params.want)); lumina.scene({ bellsFromTheLeft: bells.map(b => NAME[b]), lastBellRung: last < 0 ? 'none yet' : NAME[bells[last]], soundOfIt: last < 0 ? 'none yet' : ['high', 'in between', 'low'][bells[last]] }); }, [last, n]);

  const ring = i => { setLast(i); setN(v => v + 1); playNote(HZ[bells[i]], { len: [0.9, 1.4, 2.2][bells[i]], loud: 0.9 }); };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <style>{'@keyframes bbSwing{0%{transform:rotate(0)}15%{transform:rotate(13deg)}40%{transform:rotate(-11deg)}65%{transform:rotate(7deg)}85%{transform:rotate(-3deg)}100%{transform:rotate(0)}}'}</style>
        <defs><linearGradient id="bbShine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.22" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={362} sun={false} clouds={0} decor={false} front>
        <g style={{ pointerEvents: 'none' }}>
          {params.sky && <rect width={W} height={330} fill={params.sky} opacity="0.3" />}
          {[26, 654].map(x => <Art.Shadow key={x} x={x} y={390} w={60} />)}
          {[26, 654].map(x => <g key={x}><rect x={x - 14} y="26" width="28" height="364" rx="5" fill="#a8682f" stroke="#ffb26e" strokeWidth="4" /><rect x={x - 12} y="28" width="24" height="360" rx="4" fill={Art.fill.cylinder} /><path d={`M ${x - 6} 60 V 370`} stroke="#c98a4e" strokeWidth="4" /></g>)}<rect x="6" y="24" width="668" height="32" rx="8" fill="#a8682f" stroke="#ffb26e" strokeWidth="4" /><rect x="8" y="26" width="664" height="28" rx="7" fill={Art.fill.shade} /><path d="M 22 34 H 656" stroke="#c98a4e" strokeWidth="5" strokeLinecap="round" />
          {params.friend === 'mouse' ? <g><Art.Shadow x={340} y={434} w={92} /><Drawn x="340" y="398" textAnchor="middle" dominantBaseline="central" fontSize="76">🐭</Drawn></g> : <Buddy kind={params.friend || 'bear'} x={340} y={446} size={0.72} mood={last >= 0 ? 'happy' : 'calm'} act={last >= 0 ? 'nod' : null} actKey={n} />}
        </g>
        {bells.map((b, i) => { const s = S[b], on = last === i; return <g key={i} id={'bell-' + i} onClick={() => ring(i)} style={{ cursor: 'pointer' }} transform={`translate(${X[i]} 56)`}><rect x="-98" y="0" width="196" height="256" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}><g key={on ? n : 'still'} style={{ transformOrigin: '0px 0px', animation: on ? `bbSwing ${[0.7, 1, 1.5][b]}s ease-in-out` : 'none' }}><path d="M 0 0 V 34" stroke="#5b3413" strokeWidth="7" /><g transform={`translate(0 30) scale(${s})`}><circle cy="158" r="16" fill="#6b4a1a" stroke="#ffc46e" strokeWidth="4" /><path d="M 0 0 C 46 0 46 44 52 92 C 56 122 68 134 80 146 Q 0 166 -80 146 C -68 134 -56 122 -52 92 C -46 44 -46 0 0 0 Z" fill={colors[i]} stroke="#6b4a1a" strokeWidth="5" strokeLinejoin="round" /><path d="M 0 0 C 46 0 46 44 52 92 C 56 122 68 134 80 146 Q 0 166 -80 146 C -68 134 -56 122 -52 92 C -46 44 -46 0 0 0 Z" fill="url(#bbShine)" /><path d="M -56 112 Q 0 126 56 112" stroke="#6b4a1a" strokeWidth="4" fill="none" opacity="0.6" /></g></g>
            {on && [-1, 1].map(d => [0, 1].map(k => <path key={d + ':' + k} d={`M ${d * (82 * s + 8 + k * 13)} ${30 + 60 * s} q ${d * 12} ${26 * s} 0 ${52 * s}`} fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" opacity={0.75 - k * 0.3} />))}</g></g>; })}
        {last >= 0 && <Art.Burst x={X[last]} y={86 + 150 * S[bells[last]]} kind="notes" play={n} color="#4338ca" size={1.4} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
