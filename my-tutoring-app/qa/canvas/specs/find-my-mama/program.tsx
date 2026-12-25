function Display({ params, lumina }) {
  // Find my mama (preschool, age 3): baby animals belong with their own kind. Three mothers stand in a farmyard, each on her
  // own straw. The child drags a baby to one of them. A baby stays beside any mother it is left with, and can be moved.
  // params.mothers: three of 'pig' | 'cow' | 'sheep' | 'dog' | 'hen' | 'horse' | 'cat', left to right. params.babies: 1-2 of the same.
  // It stands in the kit's Art.Scene (a farm); a baby that is put down hops and lands in a puff of dust, wherever it is.
  const W = 680, H = 450, GROUND = 250;
  const PIC = { pig: '🐖', cow: '🐄', sheep: '🐑', dog: '🐕', horse: '🐎', cat: '🐈' };
  const BABY = { pig: 'piglet', cow: 'calf', sheep: 'lamb', dog: 'puppy', hen: 'chick', horse: 'foal', cat: 'kitten' };
  const mothers = (Array.isArray(params.mothers) && params.mothers.length === 3 ? params.mothers : ['cow', 'pig', 'sheep']);
  const babies = (Array.isArray(params.babies) && params.babies.length ? params.babies : ['pig']).slice(0, 2);
  const X = i => 112 + i * 222;
  const home = i => ({ x: W / 2 + (i - (babies.length - 1) / 2) * 180, y: 376 });
  const [at, setAt] = useState(() => babies.map(() => -1));
  const [drag, setDrag] = useState(null);
  const [hop, setHop] = useState(() => babies.map(() => 0));
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(babies.every((b, i) => at[i] >= 0 && mothers[at[i]] === b));
    lumina.scene({ mothers, babies: babies.map((b, i) => `the ${BABY[b]} is ${at[i] < 0 ? 'alone in the yard' : `beside the ${mothers[at[i]]}`}`) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const m = p.y > 322 ? -1 : [0, 1, 2].reduce((a, k) => (Math.abs(p.x - X(k)) < Math.abs(p.x - X(a)) ? k : a), 0);
    setAt(a => a.map((x, j) => (j === i ? m : x)));
    setHop(a => a.map((x, j) => (j === i ? x + 1 : x)));
  };
  const spot = i => { const same = at.map((x, j) => (x === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i); return { x: X(at[i]) + (same.length > 1 ? (k ? 44 : -44) : 38), y: 262 }; };

  const baby = i => {
    const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? spot(i) : home(i);
    return <g key={i} id={'baby-' + babies[i]} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <circle r="48" fill="transparent" />{!held && <Art.Shadow x={0} y={34} w={64} h={6} />}
      <Art.Bounce play={hop[i]} kind="hop"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="70" style={{ pointerEvents: 'none' }}>{babies[i] === 'hen' ? '🐤' : PIC[babies[i]]}</Drawn></Art.Bounce>
    </g>;
  };
  const order = babies.map((_, i) => i).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="farm" ground={186} decor={false} sun={{ x: 616, y: 50 }} front>
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx="340" cy="402" rx="170" ry="30" fill="#5a4630" /><ellipse cx="340" cy="402" rx="170" ry="30" fill={Art.fill.shade} opacity="0.5" />
        </g>
        {mothers.map((m, i) => <g key={i} id={'mother-' + m} style={{ pointerEvents: 'none' }} transform={`translate(${X(i)} 0)`}>
          <ellipse cy="274" rx="104" ry="34" fill="#7a5a26" /><ellipse cy="274" rx="104" ry="34" fill="none" stroke="#c99a3c" strokeWidth="3" strokeDasharray="7 9" /><Art.Shadow x={0} y={GROUND} w={130} h={9} />
          {m === 'hen' ? <Drawn thing="hen" y="196" textAnchor="middle" dominantBaseline="central" fontSize="112" /> : <Drawn y="192" textAnchor="middle" dominantBaseline="central" fontSize="132">{PIC[m]}</Drawn>}
        </g>)}
        {order.map(baby)}
        {babies.map((b, i) => { const p = at[i] >= 0 ? spot(i) : home(i); return <Art.Burst key={'d' + i} x={p.x} y={p.y + 34} kind="dust" play={hop[i] || null} />; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
