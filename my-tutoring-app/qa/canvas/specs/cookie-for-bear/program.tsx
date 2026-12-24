function Display({ params, lumina }) {
  // Cookie for Bear (preschool, age 3): the fourth rung of the mouse ladder, press, hold, move and let go on a place.
  // A hungry friend sits with a big plate; a cookie lies on the floor. The child drags the cookie to the friend. The
  // place to aim at is big and anything near it counts, so this is the first aimed drag, before the toy box asks for
  // two or three toys and a smaller target. A cookie let go on the way stays where it fell, ready to pick up again.
  // The kit's useDragDrop (drops, near misses and taps) and Buddy.
  // params.friends: [{ kind, x, y }] each friend, standing on (x, y). params.cookies: [{ x, y }] where each cookie starts.
  const W = 680, H = 440;
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ kind: 'bear', x: 470, y: 330 }]).slice(0, 2)
    .map(f => ({ kind: ['bear', 'dog', 'cat', 'bunny', 'lion', 'frog'].includes(f.kind) ? f.kind : 'bear', x: Number(f.x) || 470, y: Number(f.y) || 330 }));
  const cookies = (Array.isArray(params.cookies) && params.cookies.length ? params.cookies : [{ x: 260, y: 380 }]).slice(0, 2)
    .map(c => ({ x: Number(c.x) || 260, y: Number(c.y) || 380 }));
  const svgRef = useRef(null);
  const ids = cookies.map((c, i) => 'cookie-' + i), fids = friends.map((f, i) => 'friend-' + i);
  const zones = Object.fromEntries(friends.map((f, i) => [fids[i], { x: f.x - 115, y: f.y - 190, w: 230, h: 230 }]));
  const [floor, setFloor] = useState({});
  const dnd = useDragDrop({ svgRef, zones, reach: 60, onDrop: (item, zone, p) => { if (!zone) setFloor(f => ({ ...f, [item]: { x: Math.max(50, Math.min(W - 50, p.x)), y: Math.max(120, Math.min(400, p.y)) } })); } });
  const [munch, setMunch] = useState({});
  const last = useRef({});
  useEffect(() => {
    fids.forEach(z => {
      const n = dnd.inZone(z).length;
      if (n > (last.current[z] || 0)) { setMunch(m => ({ ...m, [z]: (m[z] || 0) + 1 })); playSound('munch'); }
      last.current[z] = n;
    });
    const fed = fids.map(z => dnd.inZone(z).length > 0);
    lumina.goal(ids.every(id => dnd.at[id]) && fed.every(Boolean));
    lumina.scene({ friends: friends.map((f, i) => `${f.kind} ${fed[i] ? 'has a cookie' : 'is hungry'}`), cookiesOnTheFloor: ids.filter(id => !dnd.at[id]).length, holding: dnd.held ? 'a cookie' : 'nothing' });
  }, [dnd.at, dnd.held]);

  const onPlate = id => { const z = dnd.at[id], f = friends[fids.indexOf(z)], k = dnd.inZone(z).indexOf(id); return { x: f.x + (k - (dnd.inZone(z).length - 1) / 2) * 50, y: f.y + 6 }; };
  const cookie = () => <g>
    <circle r="34" fill="#d97706" stroke="#ffbc6e" strokeWidth="4" />
    {[[-12, -10], [10, -14], [0, 6], [-16, 12], [15, 10]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="5" fill="#451a03" />)}
  </g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="kitchen" ground={300} window={friends.some(f => f.y < 280 && Math.abs(f.x - 340) < 230) ? 110 : 340}>
        <g style={{ pointerEvents: 'none' }}>
          {friends.filter(f => f.y < 280).map((f, i) => <g key={i}><Art.Shadow x={f.x} y={f.y + 24} w={240} h={6} /><rect x={f.x - 130} y={f.y} width="260" height="18" rx="6" fill={Art.fill.wood} /><rect x={f.x - 130} y={f.y} width="260" height="6" rx="3" fill="#fff" opacity="0.25" /></g>)}
          {friends.map((f, i) => <Buddy key={i} id={fids[i] + '-face'} kind={f.kind} x={f.x} y={f.y} size={0.85} mood={munch[fids[i]] ? 'happy' : 'calm'} act={munch[fids[i]] ? 'eat' : null} actKey={munch[fids[i]] || 0} />)}
          {friends.map((f, i) => <Art.Burst key={'h' + i} x={f.x} y={f.y - 150} kind="hearts" play={munch[fids[i]] || 0} />)}
        </g>
        {friends.map((f, i) => <ellipse key={i} {...dnd.zone(fids[i])} id={fids[i] + "-plate"} cx={f.x} cy={f.y + 4} rx="92" ry="22" fill="#dbe4f0" stroke={dnd.hover === fids[i] ? '#22d3ee' : '#ffffff'} strokeWidth={dnd.hover === fids[i] ? 5 : 3} />)}
        {friends.map((f, i) => <ellipse key={'in' + i} cx={f.x} cy={f.y + 5} rx="64" ry="13" fill="#f8fafc" stroke="#a9b8cc" strokeWidth="2" pointerEvents="none" />)}
        {friends.map((f, i) => <rect key={'hit' + i} {...dnd.zone(fids[i])} id={fids[i]} x={f.x - 100} y={f.y - 170} width="200" height="160" fill="transparent" />)}
        {cookies.map((c, i) => {
          const id = ids[i], held = dnd.held === id, p = dnd.pos(id, dnd.at[id] ? onPlate(id) : floor[id] || c);
          return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.2 : dnd.at[id] ? 0.7 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}>
            <circle r="50" fill="transparent" />
            {held && !dnd.dragging && <circle r="44" fill="none" stroke="#22d3ee" strokeWidth="4" strokeDasharray="6 5" />}
            {cookie()}
          </g>;
        })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
