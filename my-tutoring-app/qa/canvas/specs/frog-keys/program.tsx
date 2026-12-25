function Display({ params, lumina }) {
  // Frog Keys (preschool, age 4): a first go at the computer keyboard. Frog sits on a row of lily pads. The long key
  // (space) makes Frog jump up and catch a fly with its tongue; the arrow keys hop Frog one pad left or right. Keys on
  // a real keyboard work, and so do the same keys drawn under the pond, for a tablet. A key that does nothing here
  // makes Frog blink. Finding the space bar and the arrows, and using them on purpose. The kit's useKeys and Buddy.
  // It stands in the kit's Art.Scene (a meadow pond by day, no loose flowers or butterfly); every hop splashes.
  // params.pads: how many lily pads (3-6). params.frog: the pad Frog starts on (0 is the left). params.flies: the pads
  // with a fly over them. params.home: a pad with a flower Frog should reach (or -1). params.jumps: long-key jumps
  // wanted when there is no fly and no flower.
  const W = 680, H = 450;
  const pads = Math.max(3, Math.min(6, Number(params.pads) || 5));
  const flies0 = (Array.isArray(params.flies) ? params.flies : []).map(Number).filter(p => p >= 0 && p < pads);
  const home = Number.isInteger(params.home) && params.home >= 0 && params.home < pads ? params.home : -1;
  const jumpsWanted = Math.max(0, Number(params.jumps) || 0);
  const [at, setAt] = useState(() => Math.max(0, Math.min(pads - 1, Number(params.frog) || 0)));
  const [flies, setFlies] = useState(flies0);
  const [jumps, setJumps] = useState(0);
  const [misses, setMisses] = useState(0);
  const [blinks, setBlinks] = useState(0);
  const [act, setAct] = useState({ a: null, k: 0 });
  const [hop, setHop] = useState(0);
  const keys = useKeys((k) => {
    if (k === 'space') {
      setJumps(j => j + 1); setAct(a => ({ a: 'jump', k: a.k + 1 })); playSound('boing', { loud: 0.5 });
      if (flies.includes(at)) { setFlies(f => f.filter(p => p !== at)); playSound('munch'); } else if (flies.length) setMisses(m => m + 1);
    } else if (k === 'left' || k === 'right') {
      const to = Math.max(0, Math.min(pads - 1, at + (k === 'left' ? -1 : 1)));
      if (to !== at) { setAt(to); setHop(h => h + 1); playSound('splash', { loud: 0.3 }); } else setBlinks(b => b + 1);
    } else setBlinks(b => b + 1);
  });
  const PX = i => 90 + i * ((W - 180) / (pads - 1));
  const met = flies0.length ? flies.length === 0 && misses === 0 : home >= 0 ? at === home : jumps >= jumpsWanted;
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      lilyPads: pads, frogIsOnPad: `${at + 1} from the left`,
      ...(flies0.length ? { fliesLeft: flies.map(p => `over pad ${p + 1}`), tongueMissedAFly: misses } : {}),
      ...(home >= 0 ? { flowerIsOnPad: `${home + 1} from the left` } : {}),
      ...(!flies0.length && home < 0 ? { frogJumped: jumps } : {}),
      keysThatDoNothingHere: blinks,
    });
  }, [at, flies, jumps, misses, blinks]);

  const key = (id, x, w, label, name) => {
    const down = keys.down === name;
    return <g key={id} id={id} onClick={() => keys.press(name)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={down ? 374 : 368} width={w} height="62" rx="10" fill={down ? '#cbd5e1' : '#f8fafc'} stroke="#334155" strokeWidth="3" />
      <rect x={x} y={down ? 374 : 368} width={w} height="62" rx="10" fill="none" stroke="#94a3b8" strokeWidth="1" />
      {label && <text x={x + w / 2} y={(down ? 374 : 368) + 41} textAnchor="middle" fontSize="28" fontWeight="700" fill="#334155" style={{ pointerEvents: 'none' }}>{label}</text>}
    </g>;
  };
  return (
    <Panel title="Frog Pond" caption="Use the keys on your keyboard, or tap the keys here.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={236} decor={false} life={false} sun={{ x: 590, y: 70 }}>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 14 262 Q 30 238 120 240 H ${W - 120} Q ${W - 30} 238 ${W - 14} 262 V 352 H 14 Z`} fill="#133341" />
          <path d={`M 14 262 Q 30 238 120 240 H ${W - 120} Q ${W - 30} 238 ${W - 14} 262 V 352 H 14 Z`} fill={Art.fill.water} opacity="0.75" />
          <path d={`M 14 262 Q 30 238 120 240 H ${W - 120} Q ${W - 30} 238 ${W - 14} 262`} fill="none" stroke="#a16207" strokeWidth="6" opacity="0.45" />
          {[[150, 336], [330, 344], [520, 334]].map(([x, y]) => <path key={x} d={`M ${x - 30} ${y} q 15 -6 30 0 t 30 0`} fill="none" stroke="#e0f2fe" strokeWidth="3" opacity="0.6" />)}
          {[60, W - 60].map(x => <g key={x}>{[-12, 0, 12].map(d => <path key={d} d={`M ${x + d} 262 q ${d * 0.4} -40 ${d * 0.8} -70`} stroke="#15803d" strokeWidth="5" fill="none" strokeLinecap="round" />)}<rect x={x - 5} y="186" width="10" height="26" rx="5" fill="#78350f" /></g>)}
        </g>
        {Array.from({ length: pads }, (_, i) => <g key={i} style={{ pointerEvents: 'none' }}>
          <ellipse cx={PX(i)} cy="306" rx="56" ry="12" fill="#0c4a6e" opacity="0.35" />
          <ellipse cx={PX(i)} cy="300" rx="58" ry="20" fill="#22c55e" stroke="#6effa3" strokeWidth="4" />
          <ellipse cx={PX(i)} cy="300" rx="58" ry="20" fill={Art.fill.shade} />
          <path d={`M ${PX(i)} 300 L ${PX(i) + 40} 286`} stroke="#38bdf8" strokeWidth="6" />
          {home === i && <g transform={`translate(${PX(i) + 30} 281)`}>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy="-10" rx="7.5" ry="10" fill="#f9a8d4" stroke="#fbcfe8" strokeWidth="1.5" transform={`rotate(${a})`} />)}<circle r="5" fill="#fde047" /></g>}
          {flies.includes(i) && <g transform={`translate(${PX(i)} 184)`}>
            {[-1, 1].map(d => <ellipse key={d} cx={d * 13} cy="-10" rx="15" ry="8" fill="#e0f2fe" fillOpacity="0.85" stroke="#fff" strokeWidth="1.5" transform={`rotate(${d * -28} ${d * 13} -10)`} />)}
            <ellipse cx="0" cy="2" rx="11" ry="14" fill="#334155" stroke="#cbd5e1" strokeWidth="2" />
            {[-6, 6].map(x => <g key={x}><circle cx={x} cy="-9" r="6" fill="#fff" stroke="#334155" strokeWidth="1.5" /><circle cx={x} cy="-8" r="2.6" fill="#0f172a" /></g>)}
          </g>}
        </g>)}
        <g style={{ transform: `translateX(${PX(at)}px)`, transition: 'transform .3s ease-out', pointerEvents: 'none' }}>
          <Buddy kind="frog" x={0} y={302} size={0.62} mood="happy" act={act.a} actKey={act.k} />
        </g>
        <Art.Burst x={PX(at)} y={300} kind="splash" play={hop || null} />
        <rect x="16" y="356" width={W - 32} height="86" rx="12" fill="#1e293b" />
        {key('key-a', 30, 62, 'A', 'a')}{key('key-s', 100, 62, 'S', 's')}
        {key('key-space', 172, 300, '', 'space')}
        {key('key-left', 484, 62, '◀', 'left')}{key('key-right', 556, 62, '▶', 'right')}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
