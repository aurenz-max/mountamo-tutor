function Display({ params, lumina }) {
  // Power Up Robot (preschool, age 3): the second rung of the mouse ladder, press and hold. A toy robot is asleep beside
  // a big round button and an empty bar. While the child keeps the button pressed the bar fills from the bottom; let go
  // too soon and it slowly runs back down, so the child learns that the finger must stay down. A full bar wakes the
  // robot, and it stays awake. The whole robot, bar and button are one big thing to press. The kit's useHold and playSound,
  // in the kit's Art.Scene (a bedroom at night); a robot that wakes glows and sparkles.
  // params.secs: how long a hold fills the bar (1-4 seconds). params.robots: 1 or 2 robots, each with its own bar.
  // params.colors: a colour for each robot ('blue' | 'orange' | 'green' | 'pink').
  const W = 680, H = 440;
  const secs = Math.max(1, Math.min(4, Number(params.secs) || 1));
  const n = Number(params.robots) === 2 ? 2 : 1;
  const COL = { blue: ['#60a5fa', '#1e3a8a'], orange: ['#fb923c', '#7c2d12'], green: ['#4ade80', '#14532d'], pink: ['#f472b6', '#831843'] };
  const colors = Array.from({ length: n }, (_, i) => (Array.isArray(params.colors) && COL[params.colors[i]] ? params.colors[i] : ['blue', 'orange'][i]));
  const [level, setLevel] = useState(() => Array(n).fill(0));
  const [awake, setAwake] = useState(() => Array(n).fill(false));
  const [shortHolds, setShortHolds] = useState(0);
  const hold = useHold({ onRelease: (id, ms) => { const i = Number(String(id).slice(6)); if (!awake[i]) setShortHolds(s => s + 1); } });
  const heldRef = useRef(null); heldRef.current = hold.held;
  const awakeRef = useRef(awake); awakeRef.current = awake;

  // One clock: a held bar fills at 1/secs per second; a bar let go runs down at half that speed.
  useEffect(() => {
    let raf = 0, last = performance.now();
    const tick = now => {
      const dt = Math.min(250, now - last) / 1000; last = now; // a slow frame still counts the time held
      setLevel(lv => {
        let changed = false;
        const next = lv.map((v, i) => {
          if (awakeRef.current[i]) return 1;
          const held = heldRef.current === 'robot-' + i;
          const w = held ? Math.min(1, v + dt / secs) : Math.max(0, v - dt / (secs * 2));
          if (w !== v) changed = true;
          return w;
        });
        return changed ? next : lv;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    level.forEach((v, i) => { if (v >= 1 && !awake[i]) { setAwake(a => a.map((x, k) => (k === i ? true : x))); playSound('chime'); } });
  }, [level]);
  useEffect(() => {
    lumina.goal(awake.every(Boolean));
    // In tens, the steps this effect runs on: a finer number stayed at its last report ("5%") when the bar was empty.
    lumina.scene({ robots: colors.map((c, i) => `${c} robot ${awake[i] ? 'awake' : 'asleep'}`), barsFilled: level.map(v => Math.round(v * 10) * 10 + '%'), pressingNow: hold.held ? 'yes' : 'no', lettingGoTooSoon: shortHolds });
  }, [awake, hold.held, shortHolds, level.map(v => Math.round(v * 10)).join()]);

  const X = i => (n === 1 ? W / 2 : W / 2 + (i - 0.5) * 320);
  const robot = (i) => {
    const [c, d] = COL[colors[i]], on = awake[i], v = level[i], pressed = hold.held === 'robot-' + i;
    const glow = on ? 1 : v;
    return <g key={i} {...hold.bind('robot-' + i)} aria-label="robot" transform={`translate(${X(i)} 0)`}>
      <rect x="-150" y="40" width="300" height="390" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        {/* the robot */}
        <g transform={`translate(-50 ${on ? 0 : 14})`} style={{ transition: 'transform .35s cubic-bezier(.4,1.8,.6,1)' }}>
          <g style={{ transformOrigin: '0px 200px', animation: on ? `purDance${i} 0.8s ease-in-out infinite alternate` : 'none' }}>
            <style>{`@keyframes purDance${i} { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }`}</style>
            {on && <Art.Glow x={0} y={34} r={44} color="#fde047" />}
            <path d="M 0 60 V 40" stroke={d} strokeWidth="5" /><circle cy="34" r="10" fill={on ? '#fde047' : '#64748b'} stroke={Art.line(on ? '#fde047' : '#64748b')} strokeWidth="3" opacity={0.4 + glow * 0.6} />
            <rect x="-48" y="60" width="96" height="74" rx="18" fill={c} stroke={Art.line(c)} strokeWidth="4" />
            <rect x="-48" y="60" width="96" height="74" rx="18" fill={Art.fill.shade} />
            {[-20, 20].map(x => (on ? <g key={x}><circle cx={x} cy="94" r="13" fill="#fff" stroke={d} strokeWidth="3" /><circle cx={x} cy="96" r="6" fill="#0f172a" /></g>
              : <path key={x} d={`M ${x - 11} 96 q 11 8 22 0`} fill="none" stroke={d} strokeWidth="4" strokeLinecap="round" />))}
            <path d={on ? 'M -16 116 Q 0 130 16 116' : 'M -10 120 H 10'} fill="none" stroke={d} strokeWidth="4" strokeLinecap="round" />
            <rect x="-58" y="140" width="116" height="92" rx="16" fill={c} stroke={Art.line(c)} strokeWidth="4" />
            <rect x="-58" y="140" width="116" height="92" rx="16" fill={Art.fill.shade} />
            {[-46, 46].map(x => <circle key={x} cx={x} cy="150" r="3" fill={d} opacity="0.6" />)}
            <rect x="-34" y="156" width="68" height="40" rx="8" fill="#0f172a" />
            {[0, 1, 2].map(k => <circle key={k} cx={-20 + k * 20} cy="176" r="7" fill={glow > (k + 1) / 4 ? ['#f87171', '#fde047', '#4ade80'][k] : '#334155'} />)}
            {[-1, 1].map(s => <rect key={s} x={s < 0 ? -84 : 58} y="146" width="26" height="62" rx="12" fill={c} stroke={Art.line(c)} strokeWidth="4" transform={on ? `rotate(${s * -40} ${s * 66} 150)` : ''} />)}
            {[-28, 28].map(x => <g key={x}><rect x={x - 14} y="230" width="28" height="34" rx="8" fill={d} /><rect x={x - 14} y="230" width="28" height="34" rx="8" fill={Art.fill.cylinder} /></g>)}
          </g>
          {!on && <path d="M 56 60 h 14 l -14 15 h 14 M 78 34 h 11 l -11 12 h 11" fill="none" stroke="#e0e7ff" strokeWidth="4" strokeLinecap="round" />}
        </g>
        <Art.Shadow x={-50} y={280} w={150} />
        <Art.Burst x={-50} y={120} kind="sparkle" play={on ? 1 : 0} size={1.4} />
        {/* the bar */}
        <rect x="62" y="70" width="52" height="214" rx="16" fill="#0f172a" stroke="#e2e8f0" strokeWidth="5" />
        <rect x="62" y="70" width="52" height="214" rx="16" fill={Art.fill.glass} />
        <rect x="69" y={77 + 200 * (1 - (on ? 1 : v))} width="38" height={200 * (on ? 1 : v)} rx="10" fill="#facc15" />
        <rect x="69" y={77 + 200 * (1 - (on ? 1 : v))} width="38" height={200 * (on ? 1 : v)} rx="10" fill={Art.fill.cylinder} />
        {/* the button */}
        <ellipse cx="0" cy="372" rx="96" ry="28" fill="#000" opacity="0.25" />
        <ellipse cx="0" cy="372" rx="96" ry="30" fill="#7f1d1d" />
        <ellipse cx="0" cy={pressed ? 360 : 352} rx="86" ry="44" fill="#ef4444" stroke="#ff6e6e" strokeWidth="5" />
        <ellipse cx="0" cy={pressed ? 360 : 352} rx="86" ry="44" fill={Art.fill.sheen} />
        <ellipse cx="-22" cy={pressed ? 346 : 336} rx="30" ry="10" fill="#fff" opacity="0.45" />
        {!pressed && !on && <ellipse cx="0" cy="352" rx="100" ry="56" fill="none" stroke="#fff" strokeWidth="4" opacity="0.6">
          <animate attributeName="opacity" values="0.7;0.1;0.7" dur="1.6s" repeatCount="indefinite" /></ellipse>}
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="bedroom" time="night" ground={282} window={false} rug="#818cf8">
        {Array.from({ length: n }, (_, i) => robot(i))}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
