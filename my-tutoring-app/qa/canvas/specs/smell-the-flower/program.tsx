function Display({ params, lumina }) {
  // Smell the Flower (preschool, age 3): a calm-down breath. Hold the flower to smell it (breathe in) slowly, then let
  // go and blow the candle (breathe out). A breath counts when the smell is slow (SLOW ms or more) and starts after the
  // last blow has finished; a quick sniff does not. A friend who is upset breathes with the child and grows calmer with
  // each slow breath, whatever the number asked. The kit's useHold, Buddy and playSound.
  // params.friend: 'bear' | 'bunny' | 'lion'. params.mood: how the friend feels at the start ('cross' | 'scared' | 'sad').
  // params.breaths: slow breaths asked for (1-3). params.ring: true draws a ring that fills while the child smells.
  // It stands in the kit's Art.Scene (a room at dusk); the flower sways in its pot, the candle glows, and every let-go
  // puffs air at the flame, slow breath or quick sniff alike.
  const W = 680, H = 450, SLOW = 2500, BLOW = 1600;
  const friend = ['bear', 'bunny', 'lion'].includes(params.friend) ? params.friend : 'bear';
  const start = ['cross', 'scared', 'sad'].includes(params.mood) ? params.mood : 'cross';
  const need = Math.max(1, Math.min(3, Number(params.breaths) || 1));
  const ring = params.ring !== false;
  const [slow, setSlow] = useState(0);
  const [quick, setQuick] = useState(0);
  const [blowing, setBlowing] = useState(false);
  const early = useRef(false);
  const hold = useHold({
    max: 8000,
    onRelease: (id, ms) => {
      if (early.current || blowing) { setQuick(n => n + 1); return; }
      if (ms >= SLOW) { setSlow(n => n + 1); playSound('whoosh', { loud: 0.4 }); } else setQuick(n => n + 1);
      setBlowing(true);
    },
  });
  // A breath started while the candle is still flickering is a hurried one: it does not count.
  useEffect(() => { if (hold.held) early.current = blowing; }, [hold.held]);
  useEffect(() => { if (!blowing) return; const t = setTimeout(() => setBlowing(false), BLOW); return () => clearTimeout(t); }, [blowing]);
  const LADDER = [start, start === 'cross' ? 'sad' : 'calm', 'calm', 'happy'];
  const mood = LADDER[Math.min(LADDER.length - 1, slow)];
  useEffect(() => {
    lumina.goal(slow >= need);
    lumina.scene({ friend, friendFeels: mood, slowBreaths: slow, quickSniffs: quick, nowTheChildIs: hold.held ? 'smelling the flower' : blowing ? 'blowing the candle' : 'resting' });
  }, [slow, quick, hold.held, blowing]);

  const f = hold.held ? Math.min(1, hold.ms / SLOW) : 0;
  const FX = 150, FY = 250, CX = 530;
  return (
    <Panel title="Calm Breaths" caption="Hold the flower to smell it. Let go to blow the candle.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Scene w={W} h={H} place="room" time="dusk" ground={350}>
        <Art.Shadow x={FX} y={FY + 112} w={92} />
        <Art.Shadow x={CX} y={362} w={86} />
        <g {...hold.bind('flower')} aria-label="flower">
          <rect x={FX - 90} y={FY - 110} width="180" height="230" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>
            {ring && <circle cx={FX} cy={FY - 30} r="78" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="10" />}
            {ring && f > 0 && <circle cx={FX} cy={FY - 30} r="78" fill="none" stroke="#f472b6" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 78 * f} ${2 * Math.PI * 78}`} transform={`rotate(-90 ${FX} ${FY - 30})`} />}
            <Art.Sway deg={3} s={4}>
            <path d={`M ${FX} ${FY + 10} V ${FY + 110}`} stroke="#15803d" strokeWidth="9" />
            <path d={`M ${FX} ${FY + 70} q -40 -10 -50 -40 q 36 0 50 40`} fill="#22c55e" />
            <g transform={`translate(${FX} ${FY - 30}) scale(${1 + f * 0.15})`}>
              {Array.from({ length: 6 }, (_, k) => <ellipse key={k} cx="0" cy="-30" rx="20" ry="32" fill="#f472b6" stroke="#9d174d" strokeWidth="3" transform={`rotate(${k * 60})`} />)}
              {Array.from({ length: 6 }, (_, k) => <ellipse key={'s' + k} cx="0" cy="-30" rx="20" ry="32" fill={Art.fill.shade} transform={`rotate(${k * 60})`} />)}
              <circle r="18" fill="#fde047" stroke="#a16207" strokeWidth="3" /><circle r="18" fill={Art.fill.sheen} />
            </g>
            </Art.Sway>
            <path d={`M ${FX - 34} ${FY + 72} H ${FX + 34} L ${FX + 26} ${FY + 112} H ${FX - 26} Z`} fill="#c2410c" stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round" />
            <path d={`M ${FX - 34} ${FY + 72} H ${FX + 34} L ${FX + 26} ${FY + 112} H ${FX - 26} Z`} fill={Art.fill.clay} />
            <rect x={FX - 38} y={FY + 66} width="76" height="12" rx="4" fill="#ea580c" stroke="#7c2d12" strokeWidth="3" />
          </g>
        </g>
        <Buddy id="friend" kind={friend} x={340} y={380} size={1} mood={mood} talking={false} />
        <g transform={`translate(${CX} 360)`} style={{ pointerEvents: 'none' }}>
          {!blowing && <Art.Glow x={0} y={-140} r={70} color="#fde68a" />}
          <ellipse cx="0" cy="-2" rx="40" ry="9" fill="#94a3b8" stroke="#475569" strokeWidth="3" /><ellipse cx="0" cy="-2" rx="40" ry="9" fill={Art.fill.metal} />
          <rect x="-20" y="-110" width="40" height="110" rx="6" fill="#fef3c7" stroke="#92400e" strokeWidth="3" />
          <rect x="-20" y="-110" width="40" height="110" rx="6" fill={Art.fill.cylinder} />
          <path d="M 0 -110 v -12" stroke="#1e293b" strokeWidth="3" />
          <g transform={`translate(0 -124) ${blowing ? 'rotate(50) scale(0.8 1.1)' : ''}`} style={{ transition: 'transform .3s' }}>
            <path d="M 0 0 Q -16 -22 0 -50 Q 16 -22 0 0 Z" fill="#f97316" /><path d="M 0 -4 Q -7 -16 0 -30 Q 7 -16 0 -4 Z" fill="#fde047" />
          </g>
          {blowing && [0, 1, 2].map(k => <path key={k} d={`M ${-70 - k * 14} ${-150 + k * 16} q 20 -8 40 0`} stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />)}
          <Art.Burst x={-30} y={-130} kind="dust" color="#f8fafc" play={slow + quick} />
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
