function Display({ params, lumina }) {
  // Pop the balloon (preschool, age 3): know a colour by its name. Three balloons on strings at a garden party. A tapped
  // balloon pops into scraps of its own colour and is gone, whichever it is. Check asks whether the named colour, and
  // nothing else, was popped; the lesson's Start over brings them all back. It stands in the kit's Art.Scene garden;
  // every pop plays the same Art.Burst in the balloon's own colour, whichever balloon it is.
  // params.balloons: [{ colour, shape: 'round' | 'star' | 'heart', size: 'big' | 'small' }], left to right. params.pop: the
  // colour named.
  const W = 680, H = 450;
  const COL = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e', orange: '#f97316', purple: '#a855f7' };
  const balloons = (Array.isArray(params.balloons) && params.balloons.length ? params.balloons : [{ colour: 'blue' }, { colour: 'red' }, { colour: 'yellow' }]).slice(0, 3);
  const want = params.pop || 'red';
  const [gone, setGone] = useState([]);
  const audio = useRef(null);

  useEffect(() => {
    lumina.goal(balloons.every((b, i) => (b.colour === want) === gone.includes(i)));
    lumina.scene({ balloonsLeft: balloons.filter((b, i) => !gone.includes(i)).map(b => b.colour), popped: gone.length ? gone.map(i => balloons[i].colour) : 'none' });
  }, [gone]);

  const bang = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current, t = ctx.currentTime;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(620, t); osc.frequency.exponentialRampToValueAtTime(120, t + 0.09);
      gain.gain.setValueAtTime(0.35, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + 0.15);
    } catch (e) { /* no sound device: the balloon still pops */ }
  };
  const tap = i => { if (gone.includes(i)) return; bang(); setGone(g => [...g, i]); };

  const SHAPE = {
    round: 'M 0 -74 C 44 -74 62 -42 62 -10 C 62 32 24 64 0 72 C -24 64 -62 32 -62 -10 C -62 -42 -44 -74 0 -74 Z',
    star: 'M 0 -78 Q 8 -74 22 -30 Q 66 -30 74 -22 Q 72 -12 38 14 Q 52 58 44 66 Q 34 68 0 42 Q -34 68 -44 66 Q -52 58 -38 14 Q -72 -12 -74 -22 Q -66 -30 -22 -30 Q -8 -74 0 -78 Z',
    heart: 'M 0 70 C -30 44 -70 12 -68 -26 C -66 -66 -18 -76 0 -38 C 18 -76 66 -66 68 -26 C 70 12 30 44 0 70 Z',
  };
  const X = i => W / 2 + (i - (balloons.length - 1) / 2) * 200, Y = i => [150, 128, 158][i];
  const cloth = ['#f9a8d4', '#93c5fd', '#fde68a', '#c4b5fd', '#fdba74', '#86efac'];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="pbBall" cx="0.34" cy="0.26" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></radialGradient>
          <style>{`.pbSway0,.pbSway1,.pbSway2{transform-origin:0 250px;animation:pbS 4s ease-in-out infinite}.pbSway1{animation-delay:-1.3s}.pbSway2{animation-delay:-2.6s}@keyframes pbS{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(2.2deg)}}.pbBit{animation:pbB .7s ease-out forwards}@keyframes pbB{0%{transform:translate(0,0) scale(1);opacity:1}60%{opacity:1}100%{transform:translate(var(--bx),var(--by)) scale(.5) rotate(160deg);opacity:0}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="garden" ground={324} sun={false} clouds={1} life={false} decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 0 16 Q 170 62 340 22 T 680 16" fill="none" stroke="#94a3b8" strokeWidth="3" />
          {Array.from({ length: 12 }, (_, i) => { const x = 22 + i * 57, y = 16 + Math.sin((x / 340) * Math.PI) * (x < 340 ? 22 : 4) + 3; return <path key={i} d={`M ${x - 15} ${y} H ${x + 15} L ${x} ${y + 26} Z`} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />; })}
          {/* a picnic table with a patchwork cloth that holds the strings */}
          <Art.Shadow x={340} y={434} w={600} /><rect x="86" y="392" width="16" height="40" fill="#a16207" /><rect x="578" y="392" width="16" height="40" fill="#a16207" /><rect x="86" y="392" width="16" height="40" fill={Art.fill.cylinder} /><rect x="578" y="392" width="16" height="40" fill={Art.fill.cylinder} />
          <path d="M 72 352 H 608 L 640 384 H 40 Z" fill="#fff" /><path d="M 40 384 H 640 V 404 Q 620 420 600 404 T 560 404 T 520 404 T 480 404 T 440 404 T 400 404 T 360 404 T 320 404 T 280 404 T 240 404 T 200 404 T 160 404 T 120 404 T 80 404 T 40 404 Z" fill="#394b6e" stroke="#cbd5e1" strokeWidth="2" /><path d="M 40 384 H 640 V 404 Q 620 420 600 404 T 560 404 T 520 404 T 480 404 T 440 404 T 400 404 T 360 404 T 320 404 T 280 404 T 240 404 T 200 404 T 160 404 T 120 404 T 80 404 T 40 404 Z" fill={Art.fill.shade} />
          {cloth.map((c, i) => <rect key={c} x={92 + i * 84} y="388" width="76" height="8" rx="4" fill="#cbd5e1" />)}
          {balloons.map((b, i) => <g key={i}><rect x={X(i) - 15} y="346" width="30" height="24" rx="5" fill="#64748b" /><rect x={X(i) - 15} y="346" width="30" height="9" rx="4" fill="#94a3b8" /><rect x={X(i) - 15} y="346" width="30" height="24" rx="5" fill={Art.fill.metal} opacity="0.5" /></g>)}
        </g>
        {balloons.map((b, i) => {
          const c = COL[b.colour] || COL.red, small = b.size === 'small', s = small ? 0.78 : 1.06, out = gone.includes(i);
          return <g key={i} transform={`translate(${X(i)} ${Y(i)})`}>
            {out ? <g style={{ pointerEvents: 'none' }}>
              <path d={`M 0 ${348 - Y(i)} q 22 -8 34 4 q 12 10 -4 14`} fill="none" stroke="#64748b" strokeWidth="3" />
              <Art.Burst x={0} y={0} kind="pop" color={c} size={s * 1.3} play={gone.indexOf(i) + 1} />
              {Array.from({ length: 9 }, (_, k) => { const a = k * 0.698; return <path key={k} className="pbBit" style={{ '--bx': `${(Math.cos(a) * 130).toFixed(0)}px`, '--by': `${(Math.sin(a) * 110 + 40).toFixed(0)}px` }} d="M -14 -8 Q 4 -18 16 -4 Q 10 12 -8 12 Z" fill={c} />; })}
            </g> : <g className={'pbSway' + i}>
              <path d={`M 0 ${(b.shape === 'star' ? 60 : 78) * s} Q -10 ${(348 - Y(i)) * 0.6} 0 ${348 - Y(i)}`} fill="none" stroke="#64748b" strokeWidth="3" style={{ pointerEvents: 'none' }} />
              <g id={'balloon-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }} transform={`scale(${s})`}><circle r="78" fill="transparent" /><path d={b.shape === 'star' ? 'M -10 62 L 10 62 L 0 40 Z' : 'M -10 82 L 10 82 L 0 66 Z'} fill={c} stroke={Art.line(c)} strokeOpacity="0.4" strokeWidth="2" /><path d={SHAPE[b.shape] || SHAPE.round} fill={c} stroke={Art.line(c)} strokeOpacity="0.35" strokeWidth="2.5" /><path d={SHAPE[b.shape] || SHAPE.round} fill="url(#pbBall)" /><ellipse cx="-24" cy="-34" rx="9" ry="16" fill="#fff" opacity="0.6" transform="rotate(28 -24 -34)" /></g>
            </g>}
          </g>;
        })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
