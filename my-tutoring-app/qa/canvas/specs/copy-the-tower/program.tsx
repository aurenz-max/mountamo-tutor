function Display({ params, lumina }) {
  // Copy the tower (ready for kindergarten): look at a picture of a building and make the same one. The plan hangs on a board.
  // The child drags blocks from the ground onto the building place; a block lands on top of whatever stands in that column,
  // and can be taken off again. The same building a step to the left or right is still the same building.
  // params.plan: 3 columns, each a list of colours from the ground up. params.blocks: the colours of the blocks on the ground.
  const W = 680, H = 470, B = 76, COL = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e' };
  const plan = (Array.isArray(params.plan) ? params.plan : [['red', 'blue'], ['yellow'], []]).slice(0, 3).map(c => (Array.isArray(c) ? c : []).filter(x => COL[x]).slice(0, 3));
  const blocks = (Array.isArray(params.blocks) ? params.blocks : ['blue', 'yellow', 'red']).filter(x => COL[x]).slice(0, 6);
  const [stacks, setStacks] = useState([[], [], []]); // block numbers, from the ground up
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const trim = cols => { const a = [...cols]; while (a.length && !a[0].length) a.shift(); while (a.length && !a[a.length - 1].length) a.pop(); return JSON.stringify(a); };
    const built = stacks.map(s => s.map(i => blocks[i]));
    lumina.goal(trim(built) === trim(plan));
    lumina.scene({ planFromLeftToRight: plan.map(c => (c.length ? c.join(' then ') + ' on top' : 'empty')), builtFromLeftToRight: built.map(c => (c.length ? c.join(' then ') + ' on top' : 'empty')), blocksOnTheGround: blocks.filter((b, i) => !stacks.some(s => s.includes(i))) });
  }, [stacks]);

  const GX = 486, GY = 318, cx = k => GX + (k - 1) * (B + 6), home = i => ({ x: 340 + (i - (blocks.length - 1) / 2) * 106, y: 410 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    const k = p.x > 330 && p.y < 362 ? Math.max(0, Math.min(2, Math.round((p.x - GX) / (B + 6)) + 1)) : -1;
    setStacks(s => { const out = s.map(c => c.filter(x => x !== i)); if (k >= 0 && out[k].length < 3) out[k] = [...out[k], i]; return out; });
  };
  const brick = (c, s) => <g style={{ pointerEvents: 'none' }}>
    <path d={`M ${-s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} h ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill={COL[c]} /><path d={`M ${-s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} h ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill="#fff" opacity="0.5" />
    <path d={`M ${s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} v ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill={COL[c]} /><path d={`M ${s / 2} ${-s / 2} l ${s * 0.12} ${-s * 0.12} v ${s} l ${-s * 0.12} ${s * 0.12} Z`} fill="#000" opacity="0.42" />
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.04} fill={COL[c]} /><rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.04} fill={Art.fill.shade} opacity="0.3" />
    {/* a painted wooden block: a pressed-in panel, lit along its lower edge, and a lit top edge */}
    <rect x={-s / 2 + s * 0.15} y={-s / 2 + s * 0.15} width={s * 0.7} height={s * 0.7} rx={s * 0.08} fill="#000" fillOpacity="0.1" stroke="#000" strokeOpacity="0.28" strokeWidth={s * 0.035} /><path d={`M ${-s * 0.31} ${s * 0.37} H ${s * 0.31} Q ${s * 0.37} ${s * 0.37} ${s * 0.37} ${s * 0.31} V ${-s * 0.3}`} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth={s * 0.03} strokeLinecap="round" />
    <path d={`M ${-s / 2 + 2} ${s / 2 - 3} V ${-s / 2 + 1.5} H ${s / 2 - 2}`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.5" strokeLinejoin="round" />
  </g>;
  const block = i => {
    const k = stacks.findIndex(s => s.includes(i)), held = drag && drag.i === i, p = held ? drag : k >= 0 ? { x: cx(k), y: GY - B / 2 - stacks[k].indexOf(i) * B } : home(i);
    return <g key={i} id={'block-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-in' }}>
      {k < 0 && !held && <Art.Shadow x={5} y={B / 2} w={B + 26} />}<rect x={-B / 2} y={-B / 2 - 9} width={B + 9} height={B + 9} fill="#fff" fillOpacity="0.001" />{brick(blocks[i], B)}</g>;
  };
  // Lower blocks first, so a block's top face is covered by the one that stands on it.
  const order = blocks.map((_, i) => i).sort((a, b) => Math.max(...stacks.map(s => s.indexOf(a))) - Math.max(...stacks.map(s => s.indexOf(b)))).filter(i => !(drag && drag.i === i));
  const S = 54, used = plan.map((c, k) => (c.length ? k : -1)).filter(k => k >= 0), mid = used.length ? (used[0] + used[used.length - 1]) / 2 : 1;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="ctView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#ctView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="meadow" ground={300} sun={false} moon={false} clouds={0} life={false} decor={false}><Art.Cloud x={590} y={74} s={0.8} /></Art.Scene>
            <path d="M 0 316 Q 170 302 340 312 T 680 306 V 470 H 0 Z" fill={Art.fill.soil} /><path d="M 0 316 Q 170 302 340 312 T 680 306" fill="none" stroke="#c08a52" strokeOpacity="0.7" strokeWidth="3" />{[[26, 380], [300, 356], [660, 372], [214, 448], [470, 456]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="5" fill="#8d6b49" />)}
            {/* road barriers behind the building place */}
            {[372, 486, 600].map(x => <Drawn key={x} thing="road-barrier" x={x} y={270} textAnchor="middle" dominantBaseline="middle" fontSize={96} />)}
            <Art.Shadow x={GX} y={GY + 16} w={300} /><path d={`M ${GX - 134} ${GY - 2} l 14 -14 H ${GX + 148} l -14 14 Z`} fill="#b9c2ce" /><rect x={GX - 134} y={GY - 2} width="268" height="20" rx="2" fill="#7f8b9a" /><rect x={GX - 134} y={GY - 2} width="268" height="20" rx="2" fill={Art.fill.shade} /><path d={`M ${GX - 134} ${GY - 2} H ${GX + 134}`} stroke="#eef3f8" strokeWidth="2" />
            {/* the plan on its board */}
            <Art.Shadow x={155} y={342} w={270} /><path d="M 60 340 L 84 60 M 262 340 L 238 60" stroke="#4a2c14" strokeWidth="15" strokeLinecap="round" /><path d="M 58 339 L 82 60 M 260 339 L 236 60" stroke="#b9814a" strokeWidth="8" strokeLinecap="round" /><rect x="38" y="42" width="248" height="248" rx="8" fill="#000" opacity="0.35" /><rect x="24" y="24" width="262" height="262" rx="10" fill={Art.fill.woodLight} stroke="#5b3517" strokeWidth="2" /><rect x="36" y="36" width="238" height="238" rx="3" fill="#1c4b85" /><rect x="36" y="36" width="238" height="238" rx="3" fill={Art.fill.shade} opacity="0.5" />
            {[1, 2, 3, 4].map(q => <path key={q} d={`M ${30 + q * 50} 36 V 274 M 36 ${30 + q * 50} H 274`} stroke="#fff" strokeOpacity="0.13" strokeWidth="2" />)}<path d="M 56 248 H 254" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
            {plan.map((c, k) => c.map((x, r) => <g key={k + '-' + r} transform={`translate(${152 + (k - mid) * (S + 5)} ${245 - S / 2 - r * S})`}>{brick(x, S)}</g>))}
          </g>
          {[0, 1, 2].map(k => <rect key={k} id={'col-' + k} x={cx(k) - 8} y={GY - B - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {order.map(block)}{drag && block(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
