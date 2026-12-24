function Display({ params, lumina }) {
  // A street of work places, each shown by what is inside it (no names). Helpers and tools wait on a tray. The child
  // drags each helper to the place they work and each tool to the place where it is used. Nothing lights up.
  // params.places: [{ id, inside: [pic, ...], name, outdoor (true: a field or a site, not a building),
  //   helper (the helper who works here; never drawn or put in the scene), has (a helper already standing here) }]
  // params.helpers: [{ id, pic, name }]
  // params.tools: [{ id, pic, name, for: [helper ids who use it] }] (for is never drawn or put in the scene).
  //   No tools: the places have no tool spot.
  const places = (Array.isArray(params.places) ? params.places : [
    { id: 'bakery', inside: ['🥖', '🧁'], name: 'bread and cakes', helper: 'baker' },
    { id: 'fire', inside: ['🚒'], name: 'a fire engine', helper: 'fire' },
  ]).slice(0, 4);
  const helpers = Array.isArray(params.helpers) ? params.helpers : [{ id: 'baker', pic: '👩‍🍳', name: 'the baker' }, { id: 'fire', pic: '👨‍🚒', name: 'the firefighter' }];
  const tools = Array.isArray(params.tools) ? params.tools : [];
  const fixed = {}; places.forEach(p => { if (p.has) fixed[p.id] = p.has; });

  const [helperAt, setHelperAt] = useState(fixed); // place id -> helper id
  const [toolAt, setToolAt] = useState({});         // place id -> tool id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = places.every(p => helperAt[p.id] === p.helper
    && (tools.length === 0 || ((tools.find(t => t.id === toolAt[p.id]) || {}).for || []).includes(p.helper)));
  const nameOf = (list, id) => (list.find(x => x.id === id) || {}).name;
  const helperPlace = id => (places.find(p => helperAt[p.id] === id) || {}).id;
  const toolPlace = id => (places.find(p => toolAt[p.id] === id) || {}).id;
  const loose = [...helpers.filter(h => !Object.values(fixed).includes(h.id)).map(h => ({ ...h, kind: 'helper' })), ...tools.map(t => ({ ...t, kind: 'tool' }))];

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      places: places.map((p, i) => 'place ' + (i + 1) + ' (' + (p.outdoor ? 'outdoors, with ' : 'inside it: ') + p.name + '): helper there: ' + (nameOf(helpers, helperAt[p.id]) || 'nobody yet')
        + (tools.length ? '; tool there: ' + (nameOf(tools, toolAt[p.id]) || 'none yet') : '')),
      waitingOnTray: loose.filter(x => (x.kind === 'helper' ? !helperPlace(x.id) : !toolPlace(x.id))).map(x => x.name),
    });
  }, [helperAt, toolAt, goalMet]);

  const W = 680, n = places.length, PY = 12, PH = 196, PW = (W - 32 - (n - 1) * 14) / n, TY = 224, H = 330;
  const px = i => 16 + i * (PW + 14);
  const hSpot = i => ({ x: px(i) + (tools.length ? PW * 0.3 : PW / 2), y: PY + 150 });
  const tSpot = i => ({ x: px(i) + PW * 0.72, y: PY + 150 });
  const nHelp = loose.filter(x => x.kind === 'helper').length;
  const trayXY = k => ({ x: W / 2 + (k - (loose.length - 1) / 2) * 84 + (nHelp && nHelp < loose.length ? (k < nHelp ? -14 : 14) : 0), y: TY + 52 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const i = places.findIndex((_, k) => p.x >= px(k) - 7 && p.x <= px(k) + PW + 7 && p.y >= PY - 6 && p.y <= PY + PH + 8);
    const hit = i >= 0 ? places[i].id : null;
    const move = m => { const next = {}; Object.keys(m).forEach(k => { if (m[k] !== d.id) next[k] = m[k]; }); if (hit && !(d.kind === 'helper' && fixed[hit])) next[hit] = d.id; return next; };
    if (d.kind === 'helper') setHelperAt(move); else setToolAt(move);
  };

  // A house front: a lit wall with boards, and a roof laid in rows of tiles.
  const wallArt = (x, y, w, h, color) => <g><rect x={x} y={y} width={w} height={h} rx="4" fill={color} /><path d={Array.from({ length: Math.ceil(h / 14) - 1 }, (_, k) => `M ${x + 2} ${y + 14 * (k + 1)} H ${x + w - 2}`).join(' ')} stroke="#0b1428" strokeOpacity="0.35" strokeWidth="1.2" /><rect x={x} y={y} width={w} height={h} rx="4" fill={Art.fill.shade} stroke={Art.line(color)} strokeWidth="1.8" /></g>;
  const roofArt = (id, cx, top, half, h, color) => { const d = `M ${cx - half} ${top + h} L ${cx} ${top} L ${cx + half} ${top + h} Z`; return <g><clipPath id={'roof-' + id}><path d={d} /></clipPath><path d={d} fill={color} />
    <g clipPath={`url(#roof-${id})`}><path d={Array.from({ length: Math.ceil(h / 11) }, (_, r) => `M ${cx - half - (r % 2) * 9} ${top + r * 11} ${Array.from({ length: Math.ceil(half * 2 / 18) + 1 }, () => 'q 9 9 18 0').join(' ')}`).join(' ')} fill="none" stroke="#0b0f1c" strokeOpacity="0.4" strokeWidth="1.8" /></g>
    <path d={d} fill={Art.fill.shade} stroke={Art.line(color)} strokeWidth="2" strokeLinejoin="round" /></g>; };
  const place = (p, i) => {
    const x = px(i), h = hSpot(i), t = tSpot(i), inside = (p.inside || []).slice(0, 2);
    return <g key={p.id} id={'place-' + p.id}>
      {p.outdoor
        ? <g><g transform={`translate(${x} ${PY + 30})`}><Art.Scene w={PW} h={PH - 30} place="meadow" time="day" ground={56} sun={false} clouds={0} life={false} decor={false} /></g><rect x={x} y={PY + 30} width={PW} height={PH - 30} rx="14" fill="none" stroke="#ffcf96" strokeWidth="2.5" strokeDasharray="12 6" /></g>
        : <g>{wallArt(x, PY + 42, PW, PH - 42, '#22406e')}{roofArt(p.id, x + PW / 2, PY, PW / 2 + 4, 44, '#9a3d22')}</g>}
      {inside.map((pic, k) => <Drawn key={k} x={x + PW / 2 + (k - (inside.length - 1) / 2) * 62} y={PY + 81} textAnchor="middle" dominantBaseline="middle" lift fontSize={inside.length > 1 ? 50 : 64} style={{ pointerEvents: 'none' }}>{pic}</Drawn>)}
      <circle id={'hspot-' + p.id} cx={h.x} cy={h.y} r="32" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="7 6" />
      {tools.length > 0 && <rect id={'tspot-' + p.id} x={t.x - 30} y={t.y - 30} width="60" height="60" rx="12" fill="#0f172a" stroke="#fde68a" strokeWidth="2.5" strokeDasharray="7 6" />}
      {p.has && <Drawn x={h.x} y={h.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="56" style={{ pointerEvents: 'none' }}>{(helpers.find(q => q.id === p.has) || {}).pic}</Drawn>}
    </g>;
  };
  const token = (it, k) => {
    const held = drag && drag.id === it.id && drag.kind === it.kind;
    const at = it.kind === 'helper' ? helperPlace(it.id) : toolPlace(it.id), i = places.findIndex(p => p.id === at);
    const p = held ? drag : i >= 0 ? (it.kind === 'helper' ? hSpot(i) : tSpot(i)) : trayXY(k);
    return <g key={it.kind + it.id} id={it.kind + '-' + it.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab({ id: it.id, kind: it.kind }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      {it.kind === 'helper'
        ? <circle r="32" fill={i >= 0 && !held ? 'transparent' : '#1e293b'} stroke={i >= 0 && !held ? 'none' : '#94a3b8'} strokeWidth="2" />
        : <rect x="-30" y="-30" width="60" height="60" rx="12" fill={i >= 0 && !held ? 'transparent' : '#1e293b'} stroke={i >= 0 && !held ? 'none' : '#ca8a04'} strokeWidth="2" />}
      <Drawn y="2" textAnchor="middle" dominantBaseline="middle" fontSize={it.kind === 'helper' ? 58 : 50}>{it.pic}</Drawn>
    </g>;
  };
  const order = loose.map((it, k) => [it, k]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Tool Run" caption={tools.length && !nHelp ? 'Drag a tool into a work place. Drag it back to the tray to take it out.' : tools.length ? 'Drag a helper or a tool into a work place. Drag it back to the tray to take it out.' : 'Drag a helper into a work place. Drag them back to the tray to take them out.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x="16" y={TY + 8} width={W - 32} height="88" rx="14" fill="#111c33" stroke="#475569" strokeWidth="2" />
        {places.map(place)}
        {order.map(([it, k]) => token(it, k))}
      </svg>
    </Panel>
  );
}
