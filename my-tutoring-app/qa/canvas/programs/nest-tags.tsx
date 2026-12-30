// Count each set and hang the number that says how many (K math), with an empty set. Three nests of eggs (or bowls of
// fruit) and more number tags than nests.
// params.sets: [0..10] how many in each. params.tags: the numbers on the tags. params.thing: an emoji.
// params.messy: true scatters the things; otherwise they sit in rows of five.
// Goal: every set wears the tag that says how many are in it. A tap on a tag says its number word.
function Display({ params, lumina }) {
  const sets = (Array.isArray(params.sets) ? params.sets : [3, 1, 5]).map(Number).slice(0, 3), tags = (Array.isArray(params.tags) ? params.tags : [1, 2, 3, 5]).map(Number).slice(0, 6);
  const thing = params.thing || '🥚', messy = params.messy === true, WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const W = 680, H = 440, n = sets.length, BW = 212, svgRef = useRef(null), bx = k => W / 2 + (k - (n - 1) / 2) * 222;
  const zones = {};
  sets.forEach((_, k) => { zones['hook-' + (k + 1)] = { x: bx(k) - 40, y: 222, w: 80, h: 80 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 34, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const onHook = k => { const l = dd.inZone('hook-' + (k + 1)); return l.length === 1 ? tags[Number(l[0].split('-')[1]) - 1] : null; };
  const met = sets.every((v, k) => onHook(k) === v);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ places: ['left', 'middle', 'right'].slice(0, n).map((w, k) => `${w} box: ${onHook(k) === null ? 'no tag yet' : 'tag ' + onHook(k)}`), tagsLeft: tags.filter((_, k) => !dd.at['tag-' + (k + 1)]) });
  }, [dd.at, met]);
  useEffect(() => { if (dd.lifted) lumina.say(WORDS[tags[Number(dd.lifted.split('-')[1]) - 1]]); }, [dd.lifted]);
  const SPOTS = [[-62, -52], [10, -60], [60, -34], [-26, -18], [30, 0], [-70, 6], [66, 30], [-14, 36], [-60, 54], [24, 58]];
  const spot = (k, v, s) => { if (messy) return SPOTS[(k * 3 + s * 2) % 10]; const row = Math.floor(k / 5), rows = Math.ceil(v / 5), inRow = Math.min(5, v - row * 5); return [((k % 5) - (Math.min(5, v) - 1) / 2) * 38 + (inRow < 0 ? 0 : 0), (row - (rows - 1) / 2) * 56]; };
  return (
    <Panel title="Tag the Boxes" caption="Drag a number under a box. Tap a number to hear it.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {sets.map((v, s) => <g key={s} id={'box-' + (s + 1)}>
          <rect x={bx(s) - BW / 2} y="12" width={BW} height="196" rx="16" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" /><rect x={bx(s) - BW / 2 + 8} y="20" width={BW - 16} height="180" rx="11" fill="#16223a" />
          {Array.from({ length: v }, (_, k) => { const [x, y] = spot(k, v, s); return <Drawn key={k} lift x={bx(s) + x} y={110 + y} textAnchor="middle" dominantBaseline="middle" fontSize={messy ? 34 : 34}>{thing}</Drawn>; })}
          <rect {...dd.zone('hook-' + (s + 1))} x={bx(s) - 38} y="224" width="76" height="76" rx="14" fill={dd.hover === 'hook-' + (s + 1) ? '#334155' : 'transparent'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
        </g>)}
        <rect x="16" y={H - 114} width={W - 32} height="100" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tags.map((v, k) => { const id = 'tag-' + (k + 1), z = zones[dd.at[id]], home = z ? { x: z.x + 40, y: z.y + 40 } : { x: W / 2 + (k - (tags.length - 1) / 2) * 98, y: H - 64 }, p = dd.pos(id, home), it = dd.item(id); return (
          <g key={id} {...it} transform={`translate(${p.x}, ${p.y})`}><rect x="-34" y="-34" width="68" height="68" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="42" fontWeight="800" fill="#e2e8f0">{v}</text></g>); })}
      </svg>
    </Panel>
  );
}
