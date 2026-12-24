function Display({ params, lumina }) {
  // Who said that (preschool, age 3). A barn yard with a hay stage. The tutor makes a sound; the child taps who makes it,
  // and that one jumps onto the stage. Another tap sends a different one up. Every one jumps the same way: Check judges.
  // params.who: three of the WHO keys, left to right. params.sound: the key whose sound the ask makes.
  // params.place: 'farm' | 'room' (the second place is for things that make a sound and are not animals).
  // It stands in the kit's Art.Scene (farm or room); the one sent up lands on the stage in a puff of dust.
  const W = 680, H = 440, GROUND = 250;
  const WHO = {
    cow: ['🐄', 'cow'], duck: ['🦆', 'duck'], cat: ['🐈', 'cat'], dog: ['🐕', 'dog'], sheep: ['🐑', 'sheep'], pig: ['🐖', 'pig'],
    lion: ['🦁', 'lion'], train: ['🚂', 'train'], drum: ['🥁', 'drum'], bell: ['🔔', 'bell'], frog: ['🐸', 'frog'],
  };
  const who = (Array.isArray(params.who) && params.who.length ? params.who : ['cow', 'duck', 'cat']).filter(k => WHO[k]).slice(0, 3);
  const sound = params.sound || who[0];
  const room = params.place === 'room';
  const [up, setUp] = useState(null);
  const [hops, setHops] = useState(0);

  useEffect(() => {
    lumina.goal(up !== null && who[up] === sound);
    lumina.scene({ inTheYard: who.filter((k, i) => i !== up).map(k => WHO[k][1]), onTheStage: up === null ? 'nobody yet' : WHO[who[up]][1] });
  }, [up]);

  const tap = i => { setUp(i); setHops(n => n + 1); };
  const home = i => ({ x: W / 2 + (i - (who.length - 1) / 2) * 200, y: 350 });
  const stage = { x: W / 2, y: 168 };
  const straw = [[-86, 12], [-60, 34], [-34, 8], [-10, 40], [16, 14], [40, 36], [66, 10], [88, 30]];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <style>{`.wsHop{animation:wsHop .5s ease-out}@keyframes wsHop{0%{transform:translateY(40px)}45%{transform:translateY(-34px)}75%{transform:translateY(0)}88%{transform:translateY(-8px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place={room ? 'room' : 'farm'} ground={GROUND} window={room ? 112 : false} sun={room ? false : { x: 612, y: 56 }} front={!room} decor={false}>
        {room && <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={570} y={134} w={140} />
          <rect x="504" y="120" width="132" height="10" rx="2" fill={Art.fill.wood} />{[[514, 40, '#ef4444'], [530, 50, '#3b82f6'], [546, 36, '#f59e0b'], [562, 46, '#10b981']].map(([x, h, c]) => <g key={x}><rect x={x} y={120 - h} width="14" height={h} rx="2" fill={c} /><rect x={x} y={120 - h} width="14" height={h} rx="2" fill={Art.fill.cylinder} /></g>)}
        </g>}
        {/* the stage: one hay bale, or a round rug box in the room */}
        <g id="stage" style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={W / 2 + 10} y={286} w={270} />
          <path d="M 222 226 L 242 206 H 478 L 458 226 Z" fill={room ? '#c4b5fd' : '#fde68a'} /><path d="M 458 226 L 478 206 V 264 L 458 284 Z" fill={room ? '#5b21b6' : '#b7791f'} />
          <rect x="222" y="226" width="236" height="58" fill={room ? '#8b5cf6' : '#eab308'} /><rect x="222" y="226" width="236" height="58" fill={Art.fill.shade} />
          {!room && straw.map(([x, y]) => <path key={x} d={`M ${340 + x} ${232 + y} l 22 5`} stroke="#a16207" strokeWidth="2.5" />)}
          {[270, 410].map(x => <rect key={x} x={x - 5} y="226" width="10" height="58" fill={room ? '#ddd6fe' : '#92400e'} opacity="0.75" />)}
        </g>
        {who.map((k, i) => {
          const on = up === i, p = on ? stage : home(i);
          return <g key={k} id={'who-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .35s ease-out' }}>
            <circle r="66" fill="transparent" />
            {!on && <Art.Shadow x={0} y={52} w={104} />}
            <g key={on ? 'u' + hops : 'd'} className={on ? 'wsHop' : ''}><Drawn y="0" textAnchor="middle" dominantBaseline="central" fontSize="116" style={{ pointerEvents: 'none' }}>{WHO[k][0]}</Drawn></g>
          </g>;
        })}
        <Art.Burst x={stage.x} y={224} kind="dust" play={hops || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
