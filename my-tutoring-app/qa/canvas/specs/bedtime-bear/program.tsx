function Display({ params, lumina }) {
  // Bedtime Bear (preschool, age 3): what comes next in a day the child knows. Pictures on the wall show what Bear has done
  // so far tonight; the next frame is empty. Three things lie on the rug. The child taps one and Bear holds it; another tap
  // swaps it. Bear holds every thing the same way.
  // params.done: how many of the five steps are over (1-4): supper, bath, towel, pyjamas, bed. params.things: three of
  // THING's names, left to right, one of them the next step.
  // It stands in the kit's Art.Scene (a bedroom at night); each tap makes Bear bounce and a puff pop at his hands.
  const W = 680, H = 450;
  const STEPS = ['supper', 'bath', 'towel', 'pyjamas', 'bed'];
  const SAY = { supper: 'supper', bath: 'a bath tub', towel: 'a towel', pyjamas: 'pyjamas', bed: 'a bed', boots: 'rain boots', bike: 'a bike', ball: 'a ball', ice: 'an ice cream', umbrella: 'an umbrella', backpack: 'a school bag', sunglasses: 'sunglasses', swing: 'a swimsuit', kite: 'a kite' };
  const PIC = { supper: '🍝', bath: '🛁', bed: '🛏️', boots: '👢', bike: '🚲', ball: '⚽', ice: '🍦', umbrella: '☂️', backpack: '🎒', sunglasses: '🕶️', swing: '🩱', kite: '🪁' };
  const done = Math.max(1, Math.min(4, Number(params.done) || 1));
  const things = (Array.isArray(params.things) && params.things.length === 3 ? params.things : ['boots', 'bath', 'ball']);
  const [held, setHeld] = useState(null);
  const [taps, setTaps] = useState(0);
  const X = i => 330 + i * 130, HOME = 350, HANDS = { x: 148, y: 306 };

  useEffect(() => {
    lumina.goal(held !== null && things[held] === STEPS[done]);
    lumina.scene({ bearHasDone: STEPS.slice(0, done), bearLooks: ['muddy', 'wet', 'clean and dry, not dressed', 'dressed in pyjamas and yawning'][done - 1], onTheRug: things.map(t => SAY[t]), bearHolds: held === null ? 'nothing' : SAY[things[held]] });
  }, [held]);

  const pic = (t, s) => t === 'towel' ? <g transform={`scale(${s})`}><rect x="-34" y="-42" width="68" height="84" rx="7" fill="#67e8f9" stroke="#0e7490" strokeWidth="3" /><path d="M -34 -22 H 34 M -34 22 H 34" stroke="#fff" strokeWidth="8" /><path d="M -30 42 v 8 M -18 42 v 8 M -6 42 v 8 M 6 42 v 8 M 18 42 v 8 M 30 42 v 8" stroke="#0e7490" strokeWidth="3" /></g>
    : t === 'pyjamas' ? <g transform={`scale(${s})`} stroke="#4338ca" strokeWidth="3" strokeLinejoin="round"><path d="M -18 -44 L -46 -26 L -38 -6 L -24 -14 V 8 H 24 V -14 L 38 -6 L 46 -26 L 18 -44 Q 0 -32 -18 -44 Z" fill="#a5b4fc" /><path d="M -24 12 H 24 L 28 48 H 6 L 0 26 L -6 48 H -28 Z" fill="#a5b4fc" />{[[-12, -18], [12, -24], [10, -2], [-14, 2], [-14, 30], [15, 34]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#fde047" stroke="none" />)}</g>
    : <text textAnchor="middle" dominantBaseline="central" fontSize={92 * s}>{PIC[t]}</text>;
  const pj = done === 4, fur = '#b7791f', line = '#713f12';

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="bbBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.26" /></radialGradient>
          <style>{`.bbDrip{animation:bbD 1.4s ease-in infinite}@keyframes bbD{0%{transform:translateY(-3px);opacity:1}100%{transform:translateY(20px);opacity:0}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="bedroom" time="night" ground={276} window={{ x: 546, y: 122, w: 116, h: 110 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Glow x={604} y={178} r={110} color="#c7d2fe" />
          {/* tonight so far: one picture for each step that is over, then an empty frame */}
          <path d="M 40 14 H 640" stroke="#e2e8f0" strokeWidth="3" />
          {STEPS.slice(0, done + 1).map((s, i) => <g key={s} transform={`translate(${84 + i * 112} 62)`}><path d="M 0 -48 V -38" stroke="#e2e8f0" strokeWidth="3" /><rect x="-45" y="-38" width="90" height="84" rx="10" fill={i < done ? '#fffbeb' : '#c7d2fe'} stroke={i < done ? '#b45309' : '#e0e7ff'} strokeWidth="5" strokeDasharray={i < done ? 'none' : '11 8'} />{i < done && <g transform="translate(0 4)">{pic(s, 0.62)}</g>}</g>)}
          {/* rug for the things, mat for Bear */}
          <Art.Rug x={460} y={384} rx={206} ry={50} color="#f9a8d4" />
          <Art.Shadow x={148} y={404} w={230} h={12} /><ellipse cx="148" cy="396" rx="110" ry="27" fill="#5eead4" /><ellipse cx="148" cy="396" rx="110" ry="27" fill={Art.fill.shade} />
          <g id="bear" transform="translate(148 0)"><Art.Bounce play={taps} kind="squash">
            <Buddy kind="bear" x={0} y={402} size={1.75} mood={pj ? 'sleepy' : 'calm'} suit={pj ? '#a5b4fc' : undefined} />
            {pj && <g fill="#fde047">{[[-34, 290], [-44, 330], [36, 296], [44, 340], [-14, 364], [4, 280], [8, 326]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" />)}</g>}
            {done === 1 && <g fill="#4a2c12" transform="translate(0 16)">{[[-42, 160, 13], [38, 218, 11], [-30, 270, 14], [44, 300, 12], [-48, 346, 13], [28, 362, 12], [14, 134, 10]].map(([x, y, r], i) => <path key={i} transform={`translate(${x} ${y}) scale(${r / 10})`} d="M -10 0 Q -12 -9 -2 -9 Q 6 -14 10 -4 Q 15 4 6 8 Q 0 13 -6 8 Q -13 8 -10 0 Z" />)}</g>}
            {done === 2 && <g fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.5">{[[-60, 190], [58, 170], [-22, 128], [24, 126], [-62, 310], [62, 300], [-28, 250], [40, 262]].map(([x, y], i) => <path key={i} className="bbDrip" style={{ animationDelay: `${-i * 0.23}s` }} d={`M ${x} ${y} q 10 15 0 22 q -10 -7 0 -22 Z`} />)}</g>}
          </Art.Bounce></g>
        </g>
        {things.map((t, i) => {
          const p = held === i ? HANDS : { x: X(i), y: HOME };
          return <g key={t} id={'thing-' + t} onClick={() => { setHeld(i); setTaps(n => n + 1); }} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .4s ease-out' }}>
            <rect x="-60" y="-60" width="120" height="120" fill="transparent" /><g style={{ pointerEvents: 'none' }}>{held !== i && <Art.Shadow x={0} y={50} w={84} />}{pic(t, 1)}</g>
          </g>;
        })}
        {held !== null && <g style={{ pointerEvents: 'none' }}>{[-1, 1].map(s => <Buddy key={s} part="arm" kind="bear" x={HANDS.x + s * 68} y={318} size={1.5} turn={s * 26} suit={pj ? '#a5b4fc' : undefined} />)}</g>}
        <Art.Burst x={HANDS.x} y={HANDS.y} kind="pop" play={taps} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
