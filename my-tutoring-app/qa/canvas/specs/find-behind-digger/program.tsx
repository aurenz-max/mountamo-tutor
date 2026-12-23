function Display({ params, lumina }) {
  // Preschool. A digger in 3D with one or more small animals around it. The child turns it with a finger (or the two
  // round arrows) to see what was behind it, and taps the animal that was hiding. Tapping again takes the pick back.
  // params.friends: { slot: animal }, who stands where. params.hiding: the slots that cannot be seen at the start.
  // params.start: how far from its front the digger is turned at the start, in degrees.
  const friends = params.friends || { far: 'frog' }, hiding = params.hiding || ['far'], start = params.start == null ? -90 : Number(params.start);
  const [picked, setPicked] = useState([]);
  const [inView, setInView] = useState([]);
  const [view, setView] = useState({ yaw: start, pitch: 14 });
  const [turnTo, setTurnTo] = useState(null);
  const [turned, setTurned] = useState(false);
  const names = (slots) => slots.map(s => friends[s]).filter(Boolean).sort();

  useEffect(() => {
    lumina.goal(picked.length === hiding.length && hiding.every(s => picked.includes(s)));
    lumina.scene({ animalsInViewNow: names(inView), animalsTheChildPicked: names(picked), howManyWereHidingAtTheStart: hiding.length, childHasTurnedTheDigger: turned ? 'yes' : 'no' });
  }, [picked, inView, turned]);

  const tap = (slot) => {
    if (!slot || slot === 'thing') return;
    playSound('pop');
    setPicked(p => p.includes(slot) ? p.filter(s => s !== slot) : hiding.length === 1 ? [slot] : [...p, slot]);
  };
  const seen = (v) => {
    if (Math.abs(v.yaw - start) > 8) setTurned(true);
    setView(k => (Math.abs(k.yaw - v.yaw) + Math.abs(k.pitch - v.pitch) > 0.5 ? { yaw: v.yaw, pitch: v.pitch } : k));
  };
  const turn = (by) => setTurnTo({ yaw: view.yaw + by, pitch: 14 });
  const horizon = 47 - (view.pitch - 14) * 0.9; // the ground tips with the digger

  const arrow = (id, by, side) => (
    <button id={id} aria-label={by > 0 ? 'Turn it one way' : 'Turn it the other way'} onClick={() => turn(by)}
      style={{ position: 'absolute', top: 16, [side]: 16, width: 80, height: 80, borderRadius: 40, border: '3px solid #e0f2fe', background: '#0f3a5f', cursor: 'pointer', padding: 0 }}>
      <svg viewBox="0 0 80 80" width="74" height="74" style={{ display: 'block', transform: side === 'left' ? 'scaleX(-1)' : 'none' }}>
        <path d="M 16 32 C 18 58, 46 62, 58 42" fill="none" stroke="#e0f2fe" strokeWidth="8" strokeLinecap="round" /><path d="M 44 38 L 64 28 L 64 51 Z" fill="#e0f2fe" stroke="#e0f2fe" strokeWidth="4" strokeLinejoin="round" />
        {!turned && <circle cx="40" cy="40" r="36" fill="none" stroke="#67e8f9" strokeWidth="4"><animate attributeName="opacity" values="0;1;0" dur="1.8s" repeatCount="indefinite" /></circle>}
      </svg>
    </button>
  );

  return (
    <Panel>
      <div style={{ position: 'relative', height: 470, borderRadius: 16, overflow: 'hidden', userSelect: 'none', WebkitUserSelect: 'none', background: `linear-gradient(#5aa9dc 0, #b9e0f4 ${horizon}%, #c9a878 ${horizon}%, #a98351 100%)` }}>
        <Spin id="digger" thing="excavator" riders={friends} marks={picked} yaw={start} pitch={14} low={5} high={38} zoom={1.14} turnTo={turnTo}
          onTurn={seen} onTap={tap} onRest={setInView} label="A digger to turn" style={{ height: 470, aspectRatio: 'auto', overflow: 'visible' }} />
        {arrow('turn-left', -60, 'left')}
        {arrow('turn-right', 60, 'right')}
      </div>
    </Panel>
  );
}
