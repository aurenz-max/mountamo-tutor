function Display({ params, lumina }) {
  // Count Out Loud (ready for kindergarten): frogs sit on a log. The child counts out loud, "one, two, three...", and
  // each time they say the next number in order the next frog hops into the pond; a number out of order (or said twice)
  // and the frogs wait. A child who does not talk taps a frog on the log: it hops in and the tutor says its number;
  // a tap on a frog in the pond sends it back to the log. Then, on the later problems, how many frogs are in the pond:
  // the last number said. Saying the counting words in order, one for each, and the last number tells how many.
  // The kit's useHeard (the child's voice), lumina.say and Buddy (the frogs).
  // params.n: frogs on the log (2-10). params.howMany: true also asks how many are in the pond.
  const W = 680, H = 450;
  const n = Math.max(2, Math.min(10, Number(params.n) || 3));
  const howMany = params.howMany === true;
  const NUM = { one: 1, won: 1, two: 2, to: 2, too: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7, eight: 8, ate: 8, nine: 9, ten: 10 };
  const toNum = t => (NUM[t] != null ? NUM[t] : /^\d+$/.test(t) ? Number(t) : null);
  const [inPond, setInPond] = useState([]); // frog indexes, in the order they hopped
  const [waited, setWaited] = useState(0);
  const base = useRef(0);
  const counted = inPond.length;
  // The numbers said in this breath, in order, from where the count stood when the child began talking.
  useHeard((text, done) => {
    const nums = String(text).toLowerCase().split(/[^a-z0-9]+/).map(toNum).filter(v => v != null);
    let k = base.current;
    for (const v of nums) { if (v === k + 1 && k < n) k++; else if (v !== k) break; }
    const want = Math.min(n, k);
    setInPond(p => (want > p.length ? p.concat(Array.from({ length: n }, (_, i) => i).filter(i => !p.includes(i)).slice(0, want - p.length)) : p));
    if (done) { if (nums.length && k === base.current) setWaited(w => w + 1); base.current = want; }
  });
  useEffect(() => { base.current = inPond.length; }, [inPond.length]);
  const tap = i => {
    if (inPond.includes(i)) { setInPond(p => p.filter(x => x !== i)); playSound('splash', { loud: 0.3 }); return; }
    lumina.say(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][inPond.length]);
    setInPond(p => [...p, i]); playSound('splash', { loud: 0.5 });
  };
  useEffect(() => { if (howMany) lumina.answer(n, [{ says: n + 1, because: 'counted one frog twice' }, { says: n - 1, because: 'skipped a frog' }]); }, []);
  useEffect(() => {
    lumina.goal(counted === n);
    lumina.scene({ frogsOnTheLog: n - counted, frogsInThePond: counted, timesTheFrogsWaitedForTheRightNumber: waited });
  }, [counted, waited]);

  const LOG = { x: 40, y: 250, w: 300 };
  const logX = i => LOG.x + 30 + (i % 5) * 58, logY = i => (i < 5 ? 250 : 150);
  const pondSpot = k => ({ x: 430 + (k % 4) * 58, y: 330 + Math.floor(k / 4) * 40 });
  return (
    <Panel title="Frog Pond" caption="Count out loud, or tap a frog.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="#bbf7d0" />
        <ellipse cx="520" cy="360" rx="160" ry="80" fill="#38bdf8" stroke="#0369a1" strokeWidth="5" style={{ pointerEvents: 'none' }} />
        <rect x={LOG.x} y={LOG.y} width={LOG.w} height="44" rx="22" fill="#a16207" stroke="#713f12" strokeWidth="4" style={{ pointerEvents: 'none' }} />
        {n > 5 && <rect x={LOG.x} y={LOG.y - 100} width={LOG.w} height="40" rx="20" fill="#92400e" stroke="#713f12" strokeWidth="4" style={{ pointerEvents: 'none' }} />}
        {Array.from({ length: n }, (_, i) => {
          const k = inPond.indexOf(i), p = k >= 0 ? pondSpot(k) : { x: logX(i), y: logY(i) };
          return <g key={i} id={'frog-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .45s ease-out' }}>
            <rect x="-28" y="-62" width="56" height="64" fill="transparent" />
            <g style={{ pointerEvents: 'none' }}><Buddy kind="frog" x={0} y={0} size={0.34} mood={k >= 0 ? 'happy' : 'calm'} /></g>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
