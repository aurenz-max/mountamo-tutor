function Display({ params, lumina }) {
  // Big bed, small bed (preschool, age 3): big and small. Two beds, one big and one small, and one or two sleepy friends on
  // the rug. The child drags a friend to a bed. Any friend gets into any bed: a big one hangs over the sides of the small
  // bed, a small one is lost in the big bed. A friend put in a full bed sends the other back to the rug. It stands in the
  // kit's Art.Scene bedroom at night; every drop squashes the friend (Art.Bounce) in a puff (Art.Burst), wherever it lands.
  // params.friends: [{ who: 'bear' | 'rabbit' | 'cat', size: 'big' | 'small' }] (1-2). params.beds: ['big', 'small'] in
  // either order. params.covers: the two covers' colours, left to right.
  const W = 680, H = 460, BASE = 288;
  const PIC = { bear: '🧸', rabbit: '🐇', cat: '🐈' };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ who: 'bear', size: 'big' }]).slice(0, 2);
  const beds = params.beds && params.beds[0] === 'small' ? ['small', 'big'] : ['big', 'small'];
  const covers = Array.isArray(params.covers) && params.covers.length === 2 ? params.covers : ['#60a5fa', '#f472b6'];
  const font = f => (f.size === 'big' ? 136 : 74), K = b => (b === 'big' ? 1 : 0.56);
  const BX = beds[0] === 'big' ? [196, 524] : [156, 484];
  const home = i => ({ x: W / 2 + (i - (friends.length - 1) / 2) * 200, y: friends[i].size === 'big' ? 382 : 408 });
  const [at, setAt] = useState(() => friends.map(() => -1));
  const [drag, setDrag] = useState(null);
  const [drops, setDrops] = useState(0);
  const [puff, setPuff] = useState(null); // where the last drop landed
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(friends.every((f, i) => at[i] >= 0 && beds[at[i]] === f.size));
    lumina.scene({ friends: friends.map((f, i) => `the ${f.size} ${f.who} is ${at[i] < 0 ? 'on the rug' : `in the ${beds[at[i]]} bed`}`), beds: `${beds[0]} bed on the left, ${beds[1]} bed on the right` });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const b = p.y > 322 ? -1 : Math.abs(p.x - BX[0]) < Math.abs(p.x - BX[1]) ? 0 : 1;
    setAt(a => a.map((x, j) => (j === i ? b : x === b ? -1 : x)));
    setDrops(d => d + 1);
    setPuff({ i, ...(b >= 0 ? { x: BX[b], y: BASE - 40 * K(beds[b]) } : { x: home(i).x, y: 440 }) });
  };

  const friend = i => {
    const f = friends[i], held = drag && drag.i === i, b = at[i], k = b >= 0 ? K(beds[b]) : 1;
    const p = held ? drag : b >= 0 ? { x: BX[b], y: BASE - 82 * k - font(f) * 0.2 } : home(i);
    return <g key={i} id={"friend-" + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.06 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <circle r={Math.max(50, font(f) * 0.52)} fill="transparent" />
      {!held && b < 0 && <Art.Shadow x={0} y={font(f) * 0.49} w={font(f) * 0.92} />}
      <Art.Bounce play={puff && puff.i === i ? drops : 0} kind="squash"><Drawn textAnchor="middle" dominantBaseline="central" fontSize={font(f)} style={{ pointerEvents: 'none' }}>{PIC[f.who] || PIC.bear}</Drawn></Art.Bounce>
    </g>;
  };
  const inBed = b => friends.map((_, i) => i).filter(i => at[i] === b && !(drag && drag.i === i));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="bsShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="bedroom" time="night" ground={254} window={BX[beds.indexOf('small')]}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Rug x={340} y={412} rx={260} ry={42} color="#99f6e4" />
        </g>
        {beds.map((b, i) => <g key={b} transform={`translate(${BX[i]} ${BASE}) scale(${K(b)})`} style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={0} y={22} w={320} />
          <path d="M -136 18 V -176 Q -136 -216 -96 -216 Q 0 -250 96 -216 Q 136 -216 136 -176 V 18 Z" fill="#b45309" stroke="#78350f" strokeWidth="4" /><path d="M -136 18 V -176 Q -136 -216 -96 -216 Q 0 -250 96 -216 Q 136 -216 136 -176 V 18 Z" fill="url(#bsShade)" />
          <rect x="-116" y="-120" width="232" height="90" rx="10" fill="#f8fafc" /><path d="M -82 -94 Q -92 -150 -54 -148 Q 0 -156 54 -148 Q 92 -150 82 -94 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="3" />
        </g>)}
        {[0, 1].map(b => inBed(b).map(friend))}
        {beds.map((b, i) => <g key={b} id={"bed-" + b} transform={`translate(${BX[i]} ${BASE}) scale(${K(b)})`} style={{ pointerEvents: 'none' }}>
          <path d="M -124 -78 Q 0 -98 124 -78 V -8 H -124 Z" fill={covers[i]} /><path d="M -124 -78 Q 0 -98 124 -78 V -8 H -124 Z" fill="url(#bsShade)" /><path d="M -124 -74 Q 0 -94 124 -74" fill="none" stroke="#fff" strokeWidth="14" />
          {[-80, -27, 27, 80].map(x => <circle key={x} cx={x} cy="-38" r="9" fill="#fff" opacity="0.6" />)}
          <rect x="-144" y="-14" width="288" height="34" rx="7" fill="#b45309" stroke="#78350f" strokeWidth="4" /><rect x="-144" y="-14" width="288" height="34" rx="7" fill={Art.fill.wood} opacity="0.5" />{[-1, 1].map(s => <g key={s}><circle cx={s * 136} cy="-18" r="13" fill="#d97706" stroke="#78350f" strokeWidth="3" /><circle cx={s * 136} cy="-18" r="13" fill={Art.fill.sheen} /></g>)}
        </g>)}
        {friends.map((_, i) => i).filter(i => at[i] < 0 || (drag && drag.i === i)).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0)).map(friend)}
        {puff && <Art.Burst x={puff.x} y={puff.y} kind="dust" play={drops} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
