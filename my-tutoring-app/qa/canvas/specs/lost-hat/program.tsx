function Display({ params, lumina }) {
  // The lost hat (preschool, age 3): look, and remember. A friend stands in the wind with a hat on. The wind blows, the
  // hat is gone, and three hats hang on a line. The child taps a hat and the friend puts it on, whichever it is; another
  // tap changes it. Tapping the cloud blows again from the start, so the child can have another look.
  // params.friend: a Buddy kind. params.hats: 3 of 'shape colour', shape 'cap' | 'party' | 'crown' | 'top', colour 'red' |
  // 'blue' | 'green' | 'yellow' | 'purple', left to right. params.wore: the place of the friend's own hat, from 0.
  // It stands in the kit's Art.Scene (a meadow by day, with no sun and no scene clouds beside the cloud that is tapped); the wind shakes
  // leaves off the tree, the cloud squashes when tapped, and a hat that lands on the head pops, whichever hat it is.
  const W = 680, H = 460, hats = (Array.isArray(params.hats) && params.hats.length ? params.hats : ['cap red', 'crown yellow', 'party blue']).slice(0, 3);
  const [step, setStep] = useState(0); // 0 hat on, 1 the wind, 2 hats on the line
  const [go, setGo] = useState(0);
  const [pick, setPick] = useState(-1);
  const [taps, setTaps] = useState(0);
  const SAY = h => { const [s, c] = h.split(' '); return `${c} ${{ cap: 'cap', party: 'party hat', crown: 'crown', top: 'tall hat' }[s]}`; };

  useEffect(() => { setStep(0); setPick(-1); const t = [setTimeout(() => { setStep(1); playSound('whoosh'); }, 2200), setTimeout(() => setStep(2), 3000)]; return () => t.forEach(clearTimeout); }, [go]);
  useEffect(() => { lumina.goal(step === 2 && pick === Number(params.wore)); lumina.scene({ friend: params.friend, wind: ['still', 'blowing', 'has blown'][step], hatsOnTheLine: step === 2 ? hats.filter((_, i) => i !== pick).map(SAY) : 'none yet', friendWears: step === 0 ? 'a hat, for a moment' : pick < 0 ? 'no hat' : `the ${SAY(hats[pick])}` }); }, [step, pick]);

  const COL = { red: ['#ef4444', '#7f1d1d'], blue: ['#3b82f6', '#1e3a8a'], green: ['#22c55e', '#14532d'], yellow: ['#facc15', '#854d0e'], purple: ['#a855f7', '#581c87'] };
  const hat = h => { const [s, k] = h.split(' '), [c, d] = COL[k] || COL.red; return <g stroke={d} strokeWidth="4" strokeLinejoin="round">{s === 'party' ? <g><path d="M -32 0 L 0 -66 L 32 0 Q 0 11 -32 0 Z" fill={c} />{[[-11, -12], [10, -20], [0, -38]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="5" fill="#fff" stroke="none" />)}<circle cy="-67" r="9" fill="#fff" strokeWidth="3" /></g> : s === 'crown' ? <g><path d="M -38 2 L -44 -42 L -20 -20 L 0 -52 L 20 -20 L 44 -42 L 38 2 Q 0 13 -38 2 Z" fill={c} />{[-20, 0, 20].map(x => <circle key={x} cx={x} cy={-4} r="5" fill="#fff" strokeWidth="2" />)}</g> : s === 'top' ? <g><path d="M -27 -4 L -31 -62 H 31 L 27 -4 Z" fill={c} /><ellipse cy="-62" rx="31" ry="7" fill={c} /><path d="M -28 -20 Q 0 -12 28 -20 L 27 -6 Q 0 2 -27 -6 Z" fill="#fff" strokeWidth="2" /><ellipse cy="0" rx="48" ry="10" fill={c} /></g> : <g><path d="M -38 0 Q -40 -46 0 -46 Q 40 -46 38 0 Q 0 10 -38 0 Z" fill={c} /><path d="M 20 -4 Q 62 -10 68 8 Q 40 15 12 6 Z" fill={c} /><path d="M 0 -44 V 4 M -20 -40 Q -26 -18 -22 2 M 20 -40 Q 26 -18 22 2" fill="none" strokeWidth="2.5" opacity="0.6" /><circle cy="-46" r="6" fill="#fff" strokeWidth="2.5" /></g>}</g>; };
  const HEAD = { x: 340, y: 146 }, line = i => ({ x: W / 2 + (i - (hats.length - 1) / 2) * 196, y: 404 });
  const blowing = step === 1, leaf = [[60, 210], [150, 130], [470, 240], [560, 120], [620, 260], [250, 70]];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={250} sun={false} clouds={0}>
        <defs><radialGradient id="lhTree" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#f9b24a" /><stop offset="1" stopColor="#d9691e" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={596} y={288} w={110} />
          <path d="M 578 286 Q 588 210 580 160 H 606 Q 600 220 614 286 Z" fill="#8a5426" stroke="#ffb16e" strokeWidth="3" /><path d="M 578 286 Q 588 210 580 160 H 606 Q 600 220 614 286 Z" fill={Art.fill.cylinder} /><g fill="url(#lhTree)" stroke="#a84a10" strokeWidth="3"><circle cx="558" cy="146" r="40" /><circle cx="628" cy="146" r="40" /><circle cx="593" cy="108" r="46" /></g><g fill={Art.fill.shade}><circle cx="558" cy="146" r="40" /><circle cx="628" cy="146" r="40" /></g><circle cx="593" cy="108" r="46" fill={Art.fill.sheen} />
          <Art.Burst x={593} y={130} kind="leaves" color="#ea8a2e" play={blowing ? go + 1 : 0} size={1.3} />
          {leaf.map(([x, y], i) => <path key={x} style={{ transform: `translate(${x + (blowing ? 60 : 0)}px, ${y + (blowing ? -22 : 0)}px) rotate(${i * 50 + (blowing ? 140 : 0)}deg)`, transition: 'transform .8s ease-out' }} d="M -10 0 Q 0 -10 12 0 Q 0 10 -10 0 Z" fill={i % 2 ? '#ea8a2e' : '#e2534a'} />)}
          {blowing && [[200, 150], [180, 200], [230, 100]].map(([x, y]) => <path key={y} d={`M ${x} ${y} h 90 q 24 0 24 -16 q 0 -12 -12 -12 q -10 0 -10 10`} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.9" />)}
          <Buddy kind={params.friend} x={340} y={296} size={1.02} mood={blowing ? 'surprised' : 'calm'} act={pick >= 0 ? 'nod' : null} actKey={pick} />
          {step === 2 && <g><path d="M 20 330 Q 340 352 660 330" fill="none" stroke="#7a4a1e" strokeWidth="5" /><path d="M 22 316 V 452 M 658 316 V 452" stroke="#8a5426" strokeWidth="11" strokeLinecap="round" />{hats.map((_, i) => <path key={i} d={`M ${line(i).x} ${i === 1 ? 341 : 337} V ${line(i).y - 44}`} stroke="#94a3b8" strokeWidth="3" />)}</g>}
          <Art.Burst x={HEAD.x} y={HEAD.y - 30} kind="pop" play={taps} />
        </g>
        <g id="cloud" onClick={() => setGo(g => g + 1)} style={{ cursor: 'pointer' }} transform="translate(104 84)"><rect x="-84" y="-58" width="168" height="112" fill="transparent" /><Art.Bounce play={go} kind="squash"><path d="M -62 30 Q -86 26 -78 2 Q -72 -18 -50 -14 Q -40 -48 -4 -40 Q 30 -50 44 -18 Q 76 -20 76 8 Q 76 30 52 30 Z" fill="#fff" stroke="#7fa3c0" strokeWidth="4" strokeLinejoin="round" />{[-18, 14].map(x => <circle key={x} cx={x} cy="-8" r="5" fill="#334155" />)}<ellipse cx="-2" cy="9" rx="8" ry={blowing ? 9 : 5} fill="#7f9fbb" stroke="#6ebbff" strokeWidth="2.5" />{[-32, 28].map(x => <circle key={x} cx={x} cy="5" r="8" fill="#f9a8c0" opacity="0.7" />)}</Art.Bounce></g>
        {step === 0 && <g style={{ pointerEvents: 'none' }} transform={`translate(${HEAD.x} ${HEAD.y})`}>{hat(hats[Number(params.wore)] || hats[0])}</g>}
        {step === 2 && hats.map((h, i) => { const p = pick === i ? HEAD : line(i); return <g key={i} id={'hat-' + i} onClick={() => { setPick(i); setTaps(n => n + 1); }} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .35s ease-out' }}><rect x="-66" y="-72" width="132" height="104" fill="transparent" />{hat(h)}</g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
