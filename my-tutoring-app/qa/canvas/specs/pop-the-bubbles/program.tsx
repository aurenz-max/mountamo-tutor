function Display({ params, lumina }) {
  // Pop the Bubbles (preschool, age 3): the first rung of the mouse ladder, a click and nothing else. Frog blows
  // bubbles; a tap on a bubble pops it. No choosing, no holding, no dragging: one giant bubble first, then more and
  // smaller ones, then bubbles that bob about, so the child learns to put the pointer on a thing and click.
  // A tap that misses does nothing at all. The kit's Buddy and playSound, standing in the kit's Art.Scene; a popped
  // bubble bursts (Art.Burst) and Frog hops (Art.Bounce) on every pop.
  // params.bubbles: [{ x, y, r }] where each bubble floats (viewBox units). params.bob: true makes them bob gently.
  const W = 680, H = 440;
  const bubbles = (Array.isArray(params.bubbles) && params.bubbles.length ? params.bubbles : [{ x: 380, y: 200, r: 120 }]).slice(0, 6)
    .map(b => ({ x: Number(b.x) || 380, y: Number(b.y) || 200, r: Math.max(36, Math.min(140, Number(b.r) || 80)) }));
  const bob = params.bob === true;
  const [popped, setPopped] = useState(() => bubbles.map(() => 0)); // 0: floating, else the time it popped
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!bob) return;
    let raf = 0; const t0 = performance.now();
    const tick = () => { setT((performance.now() - t0) / 1000); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const left = popped.filter(p => !p).length;
  useEffect(() => {
    lumina.goal(left === 0);
    lumina.scene({ bubblesFloating: left, bubblesPopped: bubbles.length - left });
  }, [popped]);

  const pop = i => {
    if (popped[i]) return;
    playSound('pop');
    setPopped(p => p.map((v, k) => (k === i ? Date.now() : v)));
  };
  const at = (b, i) => (bob ? { x: b.x + Math.sin(t * 0.9 + i * 1.7) * 18, y: b.y + Math.cos(t * 0.7 + i * 2.3) * 14 } : b);
  const HUES = ['#7dd3fc', '#f9a8d4', '#c4b5fd', '#86efac', '#fde68a', '#fdba74'];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="pbSheen" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#fff" stopOpacity="0.85" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.15" /><stop offset="1" stopColor="#fff" stopOpacity="0.35" /></radialGradient>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={352} front>
          <g style={{ pointerEvents: 'none' }}>
            <Art.Tree x={612} y={380} s={0.75} kind="round" />
            <Art.Bush x={196} y={404} s={0.7} />
            <Art.Bounce play={bubbles.length - left} kind="hop">
              <Buddy id="frog" kind="frog" x={78} y={420} size={0.62} mood={left < bubbles.length ? 'happy' : 'calm'} />
            </Art.Bounce>
          </g>
          {bubbles.map((b, i) => {
            const p = at(b, i), c = HUES[i % HUES.length];
            if (popped[i]) return <Art.Burst key={i} x={p.x} y={p.y} kind="pop" play={popped[i]} color={c} size={Math.max(0.8, b.r / 80)} />;
            const bubble = <g id={'bubble-' + i} onClick={() => pop(i)} aria-label="bubble" style={{ cursor: 'pointer' }} transform={`translate(${p.x} ${p.y})`}>
              <circle r={b.r} fill={c} fillOpacity="0.3" stroke={c} strokeWidth="5" />
              <circle r={b.r} fill="url(#pbSheen)" />
              <path d={`M ${-b.r * 0.75} ${b.r * 0.2} A ${b.r * 0.78} ${b.r * 0.78} 0 0 0 ${b.r * 0.2} ${b.r * 0.75}`} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth={Math.max(3, b.r * 0.06)} strokeLinecap="round" />
              <ellipse cx={-b.r * 0.38} cy={-b.r * 0.42} rx={b.r * 0.2} ry={b.r * 0.12} fill="#fff" opacity="0.9" transform={`rotate(-35 ${-b.r * 0.38} ${-b.r * 0.42})`} />
            </g>;
            return <g key={i}>
              {bob ? bubble : <Art.Float amp={10} s={2.6 + (i % 3) * 0.5} delay={-i * 0.7}>{bubble}</Art.Float>}
            </g>;
          })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
