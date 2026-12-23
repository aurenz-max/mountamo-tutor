function Display({ params, lumina }) {
  // Lunch for friends (preschool, age 3): sort by who eats what. Two or three animal friends sit behind their plates;
  // the food is on a mat. The child drags each food onto a plate, or taps a food and then a plate. A drop near a plate
  // lands on it, so a small hand's near miss still counts. Whoever gets food munches it, whatever it is.
  // The kit's useDragDrop (drops, taps and reach) and Buddy (the friends).
  // params.friends: 2-3 Buddy kinds, left to right. params.food: 2-3 food keys, left to right on the mat.
  // It stands in the kit's Art.Scene kitchen at a wooden table; a friend who munches anything shows hearts.
  const W = 680, H = 450;
  const EATS = { bunny: 'carrot', dog: 'bone', cat: 'fish', bear: 'honey', frog: 'fly', lion: 'meat' };
  const FOOD = { carrot: ['🥕', 'a carrot'], bone: ['🦴', 'a bone'], fish: ['🐟', 'a fish'], honey: ['🍯', 'a pot of honey'], fly: ['🪰', 'a fly'], meat: ['🍖', 'some meat'] };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : ['bunny', 'dog']).filter(k => EATS[k]).slice(0, 3);
  const food = (Array.isArray(params.food) && params.food.length ? params.food : ['bone', 'carrot']).filter(k => FOOD[k]).slice(0, 3);
  const svgRef = useRef(null);
  const fx = i => W / 2 + (i - (friends.length - 1) / 2) * (friends.length === 3 ? 210 : 260);
  const zones = Object.fromEntries(friends.map((k, i) => [k, { x: fx(i) - 80, y: 236, w: 160, h: 70 }]));
  const dnd = useDragDrop({ svgRef, zones, reach: 44 });
  const ids = food.map((k, i) => 'food-' + i);
  const [munch, setMunch] = useState({});

  const last = useRef({});
  useEffect(() => {
    friends.forEach(k => {
      const n = dnd.inZone(k).length;
      if (n > (last.current[k] || 0)) { setMunch(m => ({ ...m, [k]: (m[k] || 0) + 1 })); playSound('munch'); }
      last.current[k] = n;
    });
    lumina.goal(ids.every((id, i) => dnd.at[id] && EATS[dnd.at[id]] === food[i]));
    lumina.scene({ friends, onTheMat: ids.filter(id => !dnd.at[id]).map(id => FOOD[food[ids.indexOf(id)]][1]),
      onThePlates: Object.fromEntries(friends.map(k => [k, dnd.inZone(k).map(id => FOOD[food[ids.indexOf(id)]][1])])),
      pickedUp: dnd.picked ? FOOD[food[ids.indexOf(dnd.picked)]][1] : 'nothing' });
  }, [dnd.at, dnd.picked]);

  const home = i => ({ x: W / 2 + (i - (food.length - 1) / 2) * 150, y: 392 });
  const onPlate = id => { const z = dnd.at[id], i = friends.indexOf(z), k = dnd.inZone(z).indexOf(id), n = dnd.inZone(z).length; return { x: fx(i) + (k - (n - 1) / 2) * 52, y: 262 }; };

  return (
    <Panel title="Lunch Time" caption="Drag the food to a plate, or tap the food and then a plate.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="kitchen" ground={340} window={friends.length === 3 ? { x: 187, y: 28, w: 96, h: 92 } : 340}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={W / 2} y={344} w={W} />
          <rect x="0" y="210" width={W} height="130" fill="#b7793e" /><rect x="0" y="210" width={W} height="130" fill={Art.fill.wood} /><rect x="0" y="210" width={W} height="12" fill="#d6a36a" /><rect x="0" y="328" width={W} height="12" fill="#7c4a1e" opacity="0.6" />
          {friends.map((k, i) => <Art.Shadow key={k} x={fx(i)} y={290} w={170} />)}
        </g>
        {friends.map((k, i) => <Buddy key={k} kind={k} x={fx(i)} y={226} size={0.78} mood={munch[k] ? 'happy' : 'calm'} act={munch[k] ? 'eat' : null} actKey={munch[k] || 0} />)}
        {friends.map((k, i) => <g key={'plate-' + k}>
          <ellipse {...dnd.zone(k)} cx={fx(i)} cy="268" rx="78" ry="30" fill="#f8fafc" stroke={dnd.hover === k ? '#22d3ee' : '#94a3b8'} strokeWidth={dnd.hover === k ? 5 : 3} style={{ cursor: dnd.picked ? 'pointer' : 'default' }} />
          <ellipse cx={fx(i)} cy="268" rx="54" ry="18" fill="none" stroke="#cbd5e1" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        </g>)}
        <Art.Shadow x={W / 2} y={438} w={W - 40} />
        <rect x="30" y="350" width={W - 60} height="86" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {friends.map((k, i) => <Art.Burst key={'love-' + k} x={fx(i)} y={120} kind="hearts" play={munch[k] || null} />)}
        {food.map((k, i) => {
          const id = ids[i], held = dnd.held === id, p = dnd.pos(id, dnd.at[id] ? onPlate(id) : home(i));
          return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.18 : dnd.at[id] ? 0.8 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}>
            <circle r="44" fill="transparent" />
            {held && !dnd.dragging && <circle r="40" fill="none" stroke="#22d3ee" strokeWidth="4" strokeDasharray="6 5" />}
            <Drawn y="18" textAnchor="middle" fontSize="50">{FOOD[k][0]}</Drawn>
          </g>;
        })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
