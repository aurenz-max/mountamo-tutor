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
  const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const toNum = t => (NUM[t] != null ? NUM[t] : /^\d+$/.test(t) ? Number(t) : null);
  const [inPond, setInPond] = useState([]); // frog indexes, in the order they hopped
  const [waited, setWaited] = useState(0);
  // Principle 6 (PRINCIPLES.md): a counted word hops a frog in, so the child sees they were heard, but only frogs
  // tapped in finish the task on the screen. Whether the counting said was right is the tutor's call against
  // lumina.answer (the counting words, or how many), never this page's word matching.
  const [voiced, setVoiced] = useState([]);
  const base = useRef(0);
  const counted = inPond.length;
  // The numbers said in this breath, in order, from where the count stood when the child began talking.
  useHeard((text, done) => {
    const nums = String(text).toLowerCase().split(/[^a-z0-9]+/).map(toNum).filter(v => v != null);
    let k = base.current;
    for (const v of nums) { if (v === k + 1 && k < n) k++; else if (v !== k) break; }
    const want = Math.min(n, k);
    setInPond(p => {
      if (want <= p.length) return p;
      const add = Array.from({ length: n }, (_, i) => i).filter(i => !p.includes(i)).slice(0, want - p.length);
      setVoiced(v => v.concat(add));
      return p.concat(add);
    });
    if (done) { if (nums.length && k === base.current) setWaited(w => w + 1); base.current = want; }
  });
  useEffect(() => { base.current = inPond.length; }, [inPond.length]);
  const tap = i => {
    if (inPond.includes(i)) { setInPond(p => p.filter(x => x !== i)); setVoiced(v => v.filter(x => x !== i)); playSound('splash', { loud: 0.3 }); return; }
    lumina.say(WORDS[inPond.length]);
    setInPond(p => [...p, i]); playSound('splash', { loud: 0.5 });
  };
  useEffect(() => {
    if (howMany) lumina.answer(n, [{ says: n + 1, because: 'counted one frog twice' }, { says: n - 1, because: 'skipped a frog' }]);
    else { const words = WORDS.slice(0, n).join(' '); lumina.answer(words.length <= 40 ? words : Array.from({ length: n }, (_, i) => i + 1).join(' ')); }
  }, []);
  useEffect(() => {
    lumina.goal(counted === n && !voiced.length);
    lumina.scene({ frogsOnTheLog: n - counted, frogsInThePond: counted, timesTheFrogsWaitedForTheRightNumber: waited });
  }, [counted, waited, voiced.length]);

  const LOG = { x: 40, y: 250, w: 300 };
  const logX = i => LOG.x + 30 + (i % 5) * 58, logY = i => (i < 5 ? 250 : 150);
  const pondSpot = k => ({ x: 430 + (k % 4) * 58, y: 330 + Math.floor(k / 4) * 40 });
  // A log lying on the grass: round bark lit from above, the cut end with its rings on the right, where no frog sits.
  const log = (y, h) => <g key={y}><Art.Shadow x={LOG.x + LOG.w / 2} y={y + h - 1} w={LOG.w + 10} h={10} />
    <rect x={LOG.x} y={y} width={LOG.w} height={h} rx={h / 2} fill="#8a5427" /><rect x={LOG.x} y={y} width={LOG.w} height={h} rx={h / 2} fill={Art.fill.shade} />
    <path d={`M ${LOG.x + 20} ${y + 5} H ${LOG.x + LOG.w - 26}`} stroke="#e0a765" strokeOpacity="0.8" strokeWidth="4" strokeLinecap="round" />
    {[[24, 0.36, 60], [104, 0.52, 74], [206, 0.38, 48], [46, 0.72, 96], [170, 0.76, 82]].map(([x, f, w]) => <path key={x} d={`M ${LOG.x + x} ${y + h * f} q ${w / 2} 5 ${w} 0`} fill="none" stroke="#4a2810" strokeOpacity="0.75" strokeWidth="2.5" strokeLinecap="round" />)}
    <ellipse cx={LOG.x + LOG.w - 10} cy={y + h / 2} rx="13" ry={h / 2 - 1} fill="#dba968" stroke="#5f3714" strokeWidth="3" />{[8, 4].map(r => <ellipse key={r} cx={LOG.x + LOG.w - 10} cy={y + h / 2} rx={r} ry={r * (h / 26)} fill="none" stroke="#9a6430" strokeWidth="1.8" />)}
  </g>;
  return (
    <Panel title="Frog Pond" caption="Count out loud, or tap a frog.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={96} sun={{ x: 600, y: 48 }} clouds={1} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {[[470, 128, 0.42], [560, 118, 0.36], [420, 112, 0.3]].map(([x, y, s]) => <Art.Bush key={x} x={x} y={y} s={s} />)}
          {/* the pond: a wet bank, deep water lit from the upper left, rings and reeds */}
          <ellipse cx="520" cy="366" rx="168" ry="86" fill="#020617" opacity="0.4" filter={Art.filter.soft} />
          <ellipse cx="520" cy="360" rx="160" ry="82" fill="#7c5a34" /><ellipse cx="520" cy="360" rx="160" ry="82" fill={Art.fill.shade} />
          <ellipse cx="520" cy="362" rx="149" ry="73" fill="#075985" /><ellipse cx="520" cy="365" rx="149" ry="70" fill={Art.fill.water} />
          <path d="M 384 338 Q 440 296 540 293" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
          {[[610, 416, 26], [430, 414, 22], [560, 424, 18]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.24} fill="none" stroke="#e0f2fe" strokeOpacity="0.5" strokeWidth="2.5" />)}
          {[[655, 312, 0], [664, 322, 7], [646, 303, -6]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M 0 0 V -62" stroke="#3f8f4a" strokeWidth="4" strokeLinecap="round" /><rect x="-5" y="-74" width="10" height="28" rx="5" fill="#8b5426" /><rect x="-5" y="-74" width="10" height="28" rx="5" fill={Art.fill.cylinder} /></g>)}
          {log(LOG.y, 44)}{n > 5 && log(LOG.y - 100, 40)}
        </g>
        {Array.from({ length: n }, (_, i) => {
          const k = inPond.indexOf(i), p = k >= 0 ? pondSpot(k) : { x: logX(i), y: logY(i) };
          return <g key={i} id={'frog-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .45s ease-out' }}>
            <rect x="-28" y="-62" width="56" height="64" fill="transparent" />
            <g style={{ pointerEvents: 'none' }}><Buddy kind="frog" x={0} y={0} size={0.34} mood={k >= 0 ? 'happy' : 'calm'} /></g>
          </g>;
        })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
