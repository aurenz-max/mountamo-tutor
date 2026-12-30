// Push the ball (K science). A field seen from above, a ball in the middle, a hoop somewhere. The child puts the hand on one side of
// the ball and picks a small, medium or big push. The ball goes away from the hand, and a bigger push sends it farther. With a rope
// the hand pulls instead, and the ball comes toward it. The child may try as often as they like.
// params.hoop: { side, steps }: side is 'left' | 'right' | 'up' | 'down', steps 1 to 3. params.force: 'push' | 'pull'.
// params.hand: the side the hand is already on, when only the size is asked. params.size: the size already set (1 to 3), when only the side is asked.
// params.title: the Panel's title. params.say: { choices } sizes the ask names; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 470, CX = 260, CY = 232, U = k => 28 + k * 55, SIDES = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, BACK = { left: 'right', right: 'left', up: 'down', down: 'up' }, SIZES = ['', 'small', 'medium', 'big'];
  const want = params.hoop && SIDES[params.hoop.side] ? params.hoop.side : 'right', steps = Math.max(1, Math.min(3, Number(params.hoop && params.hoop.steps) || 1)), pull = params.force === 'pull';
  const setSide = SIDES[params.hand] ? params.hand : null, setSize = [1, 2, 3].includes(params.size) ? params.size : null;
  const [hand, setHand] = useState(setSide), [size, setSizeTo] = useState(setSize), [run, setRun] = useState(0), [there, setThere] = useState(false);
  const goes = hand ? (pull ? hand : BACK[hand]) : null, ready = !!hand && !!size, svgRef = useRef(null);
  const to = run && goes ? [SIDES[goes][0] * U(size), SIDES[goes][1] * U(size)] : [0, 0];
  const now = [hand, size, run, there].join();
  useEffect(() => {
    lumina.goal(ready && goes === want && size === steps);
    lumina.scene({ hoop: `${steps} step${steps > 1 ? 's' : ''} ${{ left: 'to the left of', right: 'to the right of', up: 'above', down: 'below' }[want]} the ball`, theHand: hand ? `on the ${{ left: 'left', right: 'right', up: 'top', down: 'bottom' }[hand]} side of the ball, ready to ${pull ? 'pull' : 'push'}` : 'not placed yet', size: size ? SIZES[size] : 'not chosen yet', lastTry: run && there ? `the ball went ${size} step${size > 1 ? 's' : ''} ${goes}` : 'not tried since the last change' });
  }, [now]);
  useEffect(() => { const q = params.say; if (q && Array.isArray(q.choices)) lumina.answer(q.choices.includes('small') ? SIZES[steps] : want, Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  useEffect(() => { if (!run) return; const t = setTimeout(() => setThere(true), 950); return () => clearTimeout(t); }, [run]);
  const reset = () => { setRun(0); setThere(false); };
  const go = () => { if (!ready) return; reset(); setTimeout(() => { setRun(r => r + 1); playDrum(size === 3 ? 'big' : 'little', { loud: 0.3 + size * 0.2 }); }, 60); };
  const pic = (name, x, y, s) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>;
  const turn = { left: 90, right: -90, up: 180, down: 0 };
  return (
    <Panel title={params.title || 'Push the Ball'} caption={`Tap a side of the ball for the hand.${setSize ? '' : ' Tap a size.'} Tap Go.`}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <style>{`@keyframes pbMove{from{transform:translate(0,0)}to{transform:translate(${to[0]}px,${to[1]}px)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><rect x="8" y="8" width="504" height={H - 16} rx="18" fill="#2f8f46" />{[0, 1, 2, 3].map(k => <rect key={k} x={8 + k * 126} y="8" width="63" height={H - 16} rx={k ? 0 : 18} fill="#37a152" opacity="0.6" />)}<rect x="8" y="8" width="504" height={H - 16} rx="18" fill="none" stroke="#b7f0c1" strokeWidth="3" />
        <g style={{ pointerEvents: 'none' }}>{Object.entries(SIDES).map(([s, [dx, dy]]) => [1, 2, 3].map(k => <circle key={s + k} cx={CX + dx * U(k)} cy={CY + dy * U(k)} r="5" fill="#d9f99d" />))}
          <g transform={`translate(${CX + SIDES[want][0] * U(steps)} ${CY + SIDES[want][1] * U(steps)})`}><circle r="31" fill="#0f172a" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="8" /></g></g>
        {Object.entries(SIDES).map(([s, [dx, dy]]) => { const out = pull ? 54 : 42, x = CX + dx * out, y = CY + dy * out, on = hand === s, lock = !!setSide; return lock && !on ? null : <g key={s} id={'hand-' + s} role="button" aria-label={'hand on the ' + s} onClick={() => { if (lock) return; reset(); setHand(h => (h === s ? null : s)); }} style={{ cursor: lock ? 'default' : 'pointer' }}><circle cx={x + dx * 8} cy={y + dy * 8} r="22" fill="#1b2a4c" fillOpacity={on ? 0.9 : 0.45} stroke={on ? '#fff' : '#dbeafe'} strokeWidth={on ? 3.5 : 2.5} strokeDasharray={on ? 'none' : '6 5'} />
          {on && <g style={{ pointerEvents: 'none' }} transform={`translate(${x + dx * 8} ${y + dy * 8}) rotate(${turn[s]})`}>{!pull && pic('hand', 0, 0, 38)}</g>}</g>; })}
        <g style={{ pointerEvents: 'none' }}><g key={'b' + run} style={{ transform: `translate(${to[0]}px, ${to[1]}px)`, animation: run ? 'pbMove .85s cubic-bezier(.15,.7,.3,1) both' : 'none' }}>{pic('soccer-ball', CX, CY, 46)}
          {pull && <g fill="none" stroke="#fde68a" strokeWidth="6" strokeLinecap="round"><ellipse cx={CX} cy={CY} rx="25" ry="10" transform={`rotate(${hand && SIDES[hand][0] ? 90 : 0} ${CX} ${CY})`} />{hand ? <path d={`M ${CX + SIDES[hand][0] * 12} ${CY + SIDES[hand][1] * 12} L ${CX + SIDES[hand][0] * 62} ${CY + SIDES[hand][1] * 62}`} /> : <path d={`M ${CX + 20} ${CY + 7} q 22 12 8 24 q -16 10 -26 -2 q -4 -12 14 -10`} />}</g>}
          {pull && hand && <g transform={`translate(${CX + SIDES[hand][0] * 62} ${CY + SIDES[hand][1] * 62}) rotate(${turn[hand]})`}>{pic('hand', 0, 0, 42)}<path d="M -13 -2 H 13" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" /></g>}</g></g>
        <g>{[1, 2, 3].map(k => { const y = 14 + (k - 1) * 104, on = size === k, lock = !!setSize; return lock && !on ? null : <g key={k} id={'size-' + k} role="button" aria-label={SIZES[k]} onClick={() => { if (!lock) { reset(); setSizeTo(k); } lumina.say(SIZES[k]); }} style={{ cursor: 'pointer' }}><rect x="526" y={y} width="146" height="94" rx="16" fill={on ? '#e2e8f0' : '#1b2a4c'} stroke={on ? '#fff' : '#8fb4e8'} strokeWidth={on ? 4 : 2} /><path d={`M ${599 - 14 - k * 12} ${y + 36} H ${599 + 10 + k * 12} m ${-6 - k * 4} ${-6 - k * 4} l ${6 + k * 4} ${6 + k * 4} l ${-6 - k * 4} ${6 + k * 4}`} stroke={on ? '#b45309' : '#fbbf24'} strokeWidth={4 + k * 3} fill="none" strokeLinecap="round" strokeLinejoin="round" /><text x="599" y={y + 84} fontSize="17" fontWeight="700" textAnchor="middle" fill={on ? '#0f172a' : '#e2e8f0'}>{SIZES[k]}</text></g>; })}
          <g id="go" role="button" aria-label="Go" onClick={go} opacity={ready ? 1 : 0.4} style={{ cursor: 'pointer' }}><rect x="526" y="340" width="146" height="116" rx="18" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" /><path d="M 582 356 l 44 26 l -44 26 Z" fill="#fbbf24" /><text x="599" y="442" fontSize="24" fontWeight="800" textAnchor="middle" fill="#fef3c7">Go</text></g></g>
      </svg>
    </Panel>
  );
}
