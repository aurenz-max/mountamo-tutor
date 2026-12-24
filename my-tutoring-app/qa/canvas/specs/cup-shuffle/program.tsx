function Display({ params, lumina }) {
  // Cup shuffle (preschool, age 4): keep your eyes on one thing while it moves. A ball lies in front of a cup, the cup
  // comes down over it, and the cups change places slowly. When they are still the child puts the star on a cup (a tap);
  // another tap moves it. The round arrow shows the whole thing again. The cups never lift while the star is out, so the
  // screen does not say where the ball is.
  // params.start: the place of the ball at first, from 0. params.swaps: [[a, b], ...] places that change, in order.
  // params.cup: the cups' colour. params.cloth: the table's colour. It stands in the kit's Art.Scene (a room with the
  // stage curtains kept); the cup lands in dust as it covers the ball, and the star pops onto whichever cup is tapped.
  const W = 680, H = 450, X = [130, 340, 550], start = Number(params.start) || 0, swaps = Array.isArray(params.swaps) ? params.swaps : [];
  // the film: [ms, where the 3 cups are, how high each is, whether the ball shows]
  const film = useMemo(() => {
    const f = [[1500, X.slice(), [0, 1, 2].map(i => (i === start ? -112 : 0)), true], [700, X.slice(), [0, 0, 0], true]]; let at = [0, 1, 2];
    swaps.forEach(([a, b]) => { const ca = at.indexOf(a), cb = at.indexOf(b), mid = (X[a] + X[b]) / 2; const xs = at.map(p => X[p]), hs = [0, 0, 0]; xs[ca] = mid; xs[cb] = mid; hs[ca] = -46; hs[cb] = 40; f.push([520, xs, hs, false]); at = at.slice(); at[ca] = b; at[cb] = a; f.push([760, at.map(p => X[p]), [0, 0, 0], false]); });
    f.push([0, at.map(p => X[p]), [0, 0, 0], false, at[start]]); return f;
  }, [JSON.stringify([start, swaps])]);
  const [step, setStep] = useState(0), [star, setStar] = useState(-1), [runs, setRuns] = useState(0), [taps, setTaps] = useState(0), done = step === film.length - 1, WHERE = ['the left cup', 'the middle cup', 'the right cup'];

  useEffect(() => { if (done) return; const t = setTimeout(() => setStep(s => Math.min(s + 1, film.length - 1)), film[step][0]); return () => clearTimeout(t); }, [step]);
  useEffect(() => { lumina.goal(done && star === film[film.length - 1][4]); lumina.scene({ cups: done ? 'still, it is the child\'s turn' : step < 2 ? 'the ball is being covered' : 'changing places', starIs: star < 0 ? 'on the table' : `on ${WHERE[star]}` }); }, [done, star]);

  const pick = i => { if (!done) return; setStar(i); setTaps(n => n + 1); playSound('pop'); };
  const again = () => { setStar(-1); setStep(0); setRuns(n => n + 1); };
  const [, xs, hs, ball] = film[step], cup = params.cup || '#ef4444', order = [0, 1, 2].sort((a, b) => hs[a] - hs[b]);

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="csShine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient><radialGradient id="csBall" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fef9c3" /><stop offset="1" stopColor="#eab308" /></radialGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={196} window={false} wall="#fbe8c8">
        <g style={{ pointerEvents: 'none' }}><path d="M 0 0 H 110 Q 96 120 20 196 H 0 Z M 680 0 H 570 Q 584 120 660 196 H 680 Z" fill="#6d3fd6" stroke="#a583ff" strokeWidth="3" /><path d="M 26 0 Q 30 100 10 196 M 54 0 Q 56 110 14 196 M 82 0 Q 78 116 18 190 M 654 0 Q 650 100 670 196 M 626 0 Q 624 110 666 196 M 598 0 Q 602 116 662 190" fill="none" stroke="#2c1370" strokeWidth="9" opacity="0.55" /><path d="M 38 0 Q 42 100 12 192 M 66 0 Q 66 112 16 192 M 642 0 Q 638 100 668 192 M 614 0 Q 614 112 664 192" fill="none" stroke="#c4adff" strokeWidth="5" opacity="0.45" /><path d="M 0 0 H 680 V 22 Q 637 42 595 22 T 510 22 T 425 22 T 340 22 T 255 22 T 170 22 T 85 22 T 0 22 Z" fill="#5a30bd" stroke="#e8c45a" strokeWidth="3" />
          <path d={`M 0 196 H ${W} V ${H} H 0 Z`} fill={params.cloth || '#3b82c4'} /><path d={`M 0 196 H ${W} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.6" />{Array.from({ length: 9 }, (_, k) => <path key={k} d={`M ${340 + (k - 4) * 76} 196 L ${340 + (k - 4) * 116} 450`} stroke="#fff" strokeWidth="2" opacity="0.1" />)}<path d="M 0 196 H 680" stroke="#fff" strokeWidth="6" opacity="0.6" />{X.map(x => <ellipse key={x} cx={x} cy="306" rx="84" ry="20" fill="#fff" opacity="0.14" />)}
          {ball && <g><ellipse cx={X[start]} cy="304" rx="30" ry="7" fill="#000" opacity="0.25" /><circle cx={X[start]} cy="276" r="28" fill="url(#csBall)" stroke="#ffe38a" strokeWidth="2" /><ellipse cx={X[start] - 10} cy="264" rx="8" ry="5" fill="#fff" opacity="0.8" /></g>}
          {order.map(i => <g key={i} style={{ transform: `translate(${xs[i]}px, ${300 + hs[i]}px)`, transition: 'transform .5s linear' }}>{hs[i] > -100 && <ellipse cy="6" rx="66" ry="11" fill="#000" opacity="0.22" />}<path d="M -42 -122 Q 0 -134 42 -122 L 62 -2 Q 0 16 -62 -2 Z" fill={cup} stroke={Art.line(cup)} strokeWidth="4" strokeLinejoin="round" /><path d="M -42 -122 Q 0 -134 42 -122 L 62 -2 Q 0 16 -62 -2 Z" fill="url(#csShine)" />{[-3, -2, -1, 0, 1, 2, 3].map(k => <path key={k} d={`M ${k * 11} ${-122 + Math.abs(k)} L ${k * 16} ${-26 - Math.abs(k)}`} stroke="#000" strokeWidth="2.5" opacity="0.14" />)}<path d="M -42 -122 Q 0 -134 42 -122 Q 0 -112 -42 -122 Z" fill="#fff" opacity="0.28" /><path d="M -62 -4 Q 0 14 62 -4 M -59 -18 Q 0 0 59 -18" fill="none" stroke="#fff" strokeWidth="5" opacity="0.75" /></g>)}
          <Art.Burst x={X[start]} y={304} kind="dust" play={step >= 1 ? runs + 1 : 0} />
        </g>
        {X.map((x, i) => <rect key={i} id={'cup-' + i} onClick={() => pick(i)} style={{ cursor: done ? 'pointer' : 'default' }} x={x - 84} y="166" width="168" height="150" fill="#fff" fillOpacity="0.001" />)}
        <g style={{ pointerEvents: 'none', transform: star < 0 ? 'translate(340px, 384px)' : `translate(${X[star]}px, 146px)`, transition: 'transform .3s ease-out' }}><Art.Bounce play={taps} kind="pop-in"><path d="M 0 -34 L 10 -12 L 34 -10 L 16 6 L 22 30 L 0 17 L -22 30 L -16 6 L -34 -10 L -10 -12 Z" fill="#fde047" stroke="#ffe86e" strokeWidth="4" strokeLinejoin="round" opacity={done ? 1 : 0.35} /><path d="M 0 -34 L 10 -12 L 34 -10 L 16 6 L 22 30 L 0 17 L -22 30 L -16 6 L -34 -10 L -10 -12 Z" fill={Art.fill.shade} opacity={done ? 0.7 : 0.25} /></Art.Bounce></g>
        <g id="again" onClick={again} style={{ cursor: 'pointer' }} transform="translate(64 386)"><circle r="38" fill="#fffaf0" stroke="#cbd5e1" strokeWidth="4" /><path d="M 15 -11 A 19 19 0 1 0 19 5" fill="none" stroke="#1e3a5f" strokeWidth="7" strokeLinecap="round" /><path d="M 21 -23 V -5 H 3 Z" fill="#1e3a5f" /></g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
