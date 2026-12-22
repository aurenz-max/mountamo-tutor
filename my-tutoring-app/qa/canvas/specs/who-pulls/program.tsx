function Display({ params, lumina }) {
  // Who pulls the wagon (preschool, age 4): the order of the words tells who does what. The child puts one friend at
  // the handle and one in the wagon; the wagon rolls toward the house and back, the same way whoever is where.
  // params.friends: Buddy kinds on the grass, left to right. params.pulls / params.rides: the pair that was asked for.
  // params.seated: a friend already in the wagon. params.faces: 'right' or 'left', the way the wagon goes.
  const W = 680, H = 460, FEET = 300, REACH = 130;
  const left = params.faces === 'left';
  const mx = x => (left ? W - x : x);
  const dir = left ? -1 : 1;
  const onGrass = Array.isArray(params.friends) && params.friends.length ? params.friends.slice(0, 3) : ['dog', 'cat'];
  const seated = params.seated && !onGrass.includes(params.seated) ? params.seated : null;
  const kinds = seated ? [...onGrass, seated] : onGrass;
  const SIZE = k => (onGrass.length === 3 && k === 'lion' ? 0.75 : onGrass.length === 3 && k === 'frog' ? 0.52 : 0.62);
  const id = k => 'friend-' + k;
  const svgRef = useRef(null);
  const zones = { 'place-wagon': { x: mx(235) - 60, y: 170, w: 120, h: 150 }, 'place-handle': { x: mx(440) - 60, y: 170, w: 120, h: 150 } };
  const dnd = useDragDrop({ svgRef, zones, reach: 44, start: seated ? { [id(seated)]: 'place-wagon' } : {} });
  const at = dnd.at;
  const puller = kinds.find(k => at[id(k)] === 'place-handle') || null;
  const rider = kinds.find(k => at[id(k)] === 'place-wagon') || null;
  const pair = puller && rider ? puller + '+' + rider : '';

  const [roll, setRoll] = useState(0); // 0 standing, 1 rolling out, 2 rolling back
  const [rode, setRode] = useState('');
  const [lands, setLands] = useState({});
  const prev = useRef(null);
  const missed = useRef(false);

  // One friend to a place: whoever was there goes where the newcomer came from (the other place, or the grass).
  useEffect(() => {
    const before = prev.current || at;
    for (const zone of ['place-wagon', 'place-handle']) {
      const there = dnd.inZone(zone);
      if (there.length < 2) continue;
      const fresh = there.find(f => before[f] !== zone) || there[there.length - 1];
      there.filter(f => f !== fresh).forEach(f => dnd.move(f, before[fresh] || null));
      return;
    }
    const moved = kinds.filter(k => at[id(k)] && at[id(k)] !== before[id(k)]);
    if (prev.current && moved.length) {
      playSound('boing', { loud: 0.3 });
      setLands(l => moved.reduce((m, k) => ({ ...m, [k]: (m[k] || 0) + 1 }), l));
    }
    prev.current = at;
  }, [at]);

  useEffect(() => {
    setRode('');
    if (!pair) return undefined;
    const t = [
      setTimeout(() => setRoll(1), 500),
      setTimeout(() => setRoll(2), 1600),
      setTimeout(() => {
        setRoll(0); setRode(pair);
        if ((puller !== params.pulls || rider !== params.rides) && !missed.current) { missed.current = true; lumina.event('wrong-try', 'the ' + puller + ' pulling the ' + rider); }
      }, 2700),
      ...[0, 1, 2, 3, 4, 5].map(i => setTimeout(() => playDrum('little', { loud: 0.2 }), 500 + i * 370)),
    ];
    return () => t.forEach(clearTimeout);
  }, [pair]);

  useEffect(() => {
    lumina.goal(puller === params.pulls && rider === params.rides && rode === pair);
    lumina.scene({
      onTheGrass: kinds.filter(k => !at[id(k)]).join(', ') || 'nobody',
      atTheHandle: puller || 'nobody',
      inTheWagon: rider || 'nobody',
      wagon: roll ? 'rolling' : 'standing still',
      road: 'leads to a little house on the ' + (left ? 'left' : 'right'),
    });
  }, [at, roll, rode]);

  const busy = !!pair && rode !== pair;
  const off = roll === 1 ? dir * REACH : 0;
  const rolling = { transform: 'translateX(' + off + 'px)', transition: roll ? 'transform 1.05s ease-in-out' : 'none' };
  const home = k => ({ x: k === seated ? 570 : W / 2 + (onGrass.indexOf(k) - (onGrass.length - 1) / 2) * (onGrass.length === 3 ? 180 : 210), y: 438 });
  const place = k => (at[id(k)] === 'place-wagon' ? { x: mx(235), y: FEET - 26 } : at[id(k)] === 'place-handle' ? { x: mx(440), y: 262 + 54 * SIZE(k) } : home(k));

  const friend = k => {
    const held = dnd.held === id(k), where = at[id(k)];
    const p = dnd.pos(id(k), place(k));
    // While a finger drags, the friend hangs under it by the middle.
    const drag = dnd.dragging && held;
    const y = drag ? p.y + 45 : p.y;
    const props = dnd.item(id(k));
    const moves = where && !held ? rolling : null;
    return (
      <g key={k} style={moves || {}}>
        <g {...props} onPointerDown={e => { if (busy) return; lumina.say(k); props.onPointerDown(e); }}
          style={{ ...props.style, pointerEvents: busy ? 'none' : 'auto', transform: 'translate(' + p.x + 'px, ' + y + 'px) scale(' + (held ? 1.12 : 1) + ')', transition: drag ? 'none' : 'transform .4s ease-out' }}>
          <rect x="-48" y="-112" width="96" height="120" fill="transparent" />
          {!where && <Art.Shadow x={0} y={2} w={86} />}
          {held && !drag && <ellipse cx="0" cy="0" rx="52" ry="14" fill="none" stroke="#fff7d6" strokeWidth="5" />}
          <g style={{ animation: where === 'place-handle' && roll ? 'wpHop .37s ease-out infinite' : where === 'place-wagon' && roll ? 'wpBob .5s ease-in-out infinite' : 'none' }}>
            {/* the puller leans toward the house, both paws on the grip */}
            <g transform={where === 'place-handle' ? 'rotate(' + dir * 13 + ')' : undefined}>
              {/* a rider is cut off at the wagon's rim: its side covers their feet */}
              <g clipPath={where === 'place-wagon' && !held ? 'url(#wpRim)' : undefined}>
                <Art.Bounce play={lands[k] || null} kind="squash">
                  <Buddy kind={k} x={0} y={0} size={SIZE(k)} mood="happy" />
                </Art.Bounce>
              </g>
            </g>
          </g>
        </g>
      </g>
    );
  };

  const turn = off ? (dir * REACH / (2 * Math.PI * 27)) * 360 : 0;
  const wheel = x => (
    <g transform={'translate(' + x + ' 305)'}>
      <g style={{ transform: 'rotate(' + turn + 'deg)', transition: roll ? 'transform 1.05s ease-in-out' : 'none' }}>
        <circle r="24" fill="#475569" stroke="#1e293b" strokeWidth="3" />
        <circle r="17" fill="#fde68a" stroke="#b45309" strokeWidth="3" />
        {[0, 60, 120].map(a => <path key={a} d="M -16 0 H 16" stroke="#b45309" strokeWidth="4" strokeLinecap="round" transform={'rotate(' + a + ')'} />)}
        <circle r="6" fill="#ef4444" stroke="#991b1b" strokeWidth="2.5" />
      </g>
    </g>
  );
  const body = 'M 150 262 H 320 L 310 300 Q 308 306 300 306 H 170 Q 162 306 160 300 Z';
  const spot = z => {
    const lit = !!dnd.held;
    return <ellipse {...dnd.zone(z)} cx={zones[z].x + 60} cy="245" rx="60" ry="75" fill="#fff7d6" fillOpacity={at && (z === 'place-wagon' ? rider : puller) ? 0 : lit ? 0.45 : 0.16} stroke="#fff7d6" strokeWidth={lit ? 6 : 4} strokeDasharray="12 10"
      strokeOpacity={(z === 'place-wagon' ? rider : puller) ? 0 : 1} style={{ cursor: dnd.picked ? 'pointer' : 'default' }} />;
  };
  const FUR = { bear: '#b7793e', dog: '#d6a36a', cat: '#f59e0b', bunny: '#e2e8f0', lion: '#f5b041', frog: '#4ade80' };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={'0 0 ' + W + ' ' + H} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="wpRim"><rect x="-90" y="-260" width="180" height="242" /></clipPath></defs>
        <style>{'@keyframes wpHop{0%,100%{transform:translateY(0)}45%{transform:translateY(-8px)}}@keyframes wpBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}'}</style>
        <Art.Scene w={W} h={H} place="meadow" ground={200} sun={{ x: mx(80), y: 58 }} clouds={0} life={false} decor={false}>
          <g style={{ pointerEvents: 'none' }}><Art.Cloud x={mx(300)} y={70} s={0.9} /><Art.Cloud x={mx(470)} y={110} s={0.7} /></g>
          <g style={{ pointerEvents: 'none' }} transform={left ? 'translate(' + W + ' 0) scale(-1 1)' : undefined}>
            <path d="M 0 278 Q 340 264 680 278 V 330 Q 340 344 0 330 Z" fill="#ecd19a" stroke="#c49a55" strokeWidth="3" />
            {/* the little house the road leads to */}
            <Art.Shadow x={628} y={262} w={110} />
            <rect x="592" y="196" width="74" height="68" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="3" /><rect x="592" y="196" width="74" height="68" rx="4" fill={Art.fill.shade} />
            <path d="M 580 200 L 629 150 L 676 200 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="3" strokeLinejoin="round" /><path d="M 580 200 L 629 150 L 676 200 Z" fill={Art.fill.shade} />
            <path d="M 602 264 V 232 Q 614 218 626 232 V 264 Z" fill="#92400e" stroke="#451a03" strokeWidth="3" />
            <rect x="636" y="214" width="20" height="20" rx="3" fill="#bae6fd" stroke="#b45309" strokeWidth="3" />
          </g>

          {spot('place-wagon')}
          {spot('place-handle')}
          <g style={{ ...rolling, pointerEvents: 'none' }}>
            <Art.Shadow x={mx(235)} y={330} w={200} h={11} />
          </g>

          <g style={{ ...rolling, pointerEvents: 'none' }}>
            <g transform={left ? 'translate(' + W + ' 0) scale(-1 1)' : undefined}>
              <path d={body} fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" strokeLinejoin="round" />
              <path d={body} fill={Art.fill.shade} />
              <rect x="144" y="256" width="182" height="12" rx="6" fill="#fff3d6" stroke="#b45309" strokeWidth="3" />
              {/* the handle reaches forward to paw height */}
              <path d="M 312 294 L 420 274" stroke="#7a4a1e" strokeWidth="11" strokeLinecap="round" />
              <path d="M 312 294 L 420 274" stroke="#c98a45" strokeWidth="6" strokeLinecap="round" />
              <rect x="414" y="262" width="56" height="17" rx="8.5" fill="#c98a45" stroke="#7a4a1e" strokeWidth="3" />
            </g>
            {wheel(mx(184))}
            {wheel(mx(288))}
          </g>

          <g style={{ pointerEvents: 'none' }}>
            {[24, 92, 160, 520, 588, 656].map((x, i) => <Art.Flower key={x} x={x} y={360 + (i % 2) * 8} s={0.7} color={['#f472b6', '#fbbf24', '#a78bfa'][i % 3]} kind="daisy" />)}
          </g>
          {kinds.map(friend)}

          {/* with somebody at the handle, the grip lies across them and both paws hold it */}
          {puller && dnd.held !== id(puller) && <g style={{ ...rolling, pointerEvents: 'none' }}>
            <rect x={mx(440) - 28} y="262" width="56" height="17" rx="8.5" fill="#c98a45" stroke="#7a4a1e" strokeWidth="3" />
            {[-17, 17].map(dx => <ellipse key={dx} cx={mx(440) + dx} cy="270" rx="9" ry="11" fill={FUR[puller] || FUR.bear} stroke="#3b2410" strokeWidth="3" />)}
          </g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
