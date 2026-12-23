function Display({ params, lumina }) {
  // Boo-boo bandage (preschool, age 3): see where a friend is hurt and look after it. One to three toy friends sit on a
  // blanket, and a red scrape shows where somebody is hurt. The child drags a bandage to a friend and it sticks on the
  // nearest part: head, tummy, hand or knee, hurt or not. A heart floats up wherever a bandage goes. It can be moved.
  // params.friends: 1-3 of { kind: 'bear' | 'bunny' | 'cat', hurt: parts of 'head' | 'tummy' | 'hand' | 'knee' }, left to
  // right. There is one bandage for each scrape.
  // It stands in the kit's Art.Scene (a meadow by day); every drop lands with a pop-in and a puff of hearts, or dust in the box.
  const W = 680, H = 460, PARTS = { head: [0, -76], tummy: [0, 48], hand: [80, 50], knee: [-52, 92] };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ kind: 'bear', hurt: ['knee'] }]).slice(0, 3);
  const S = friends.length === 1 ? 1.1 : friends.length === 2 ? 1 : 0.92, FY = 196, X = i => W / 2 + (i - (friends.length - 1) / 2) * (friends.length === 2 ? 270 : 220);
  const hurt = friends.flatMap((f, i) => (f.hurt || []).map(p => `${i} ${p}`)), n = Math.max(1, hurt.length);
  const [at, setAt] = useState(() => Array(n).fill(null)); // 'friend part' for each bandage, or null in the box
  const [drag, setDrag] = useState(null);
  const [drop, setDrop] = useState(null); // { n, x, y, kind }: the last drop, for the burst
  const svgRef = useRef(null);
  const spots = friends.flatMap((f, i) => Object.keys(PARTS).map(p => ({ key: `${i} ${p}`, x: X(i) + PARTS[p][0] * S, y: FY + PARTS[p][1] * S })));

  useEffect(() => { lumina.goal(hurt.every(h => at.includes(h))); lumina.scene({ friends: friends.map(f => f.kind), bandages: at.map(a => { if (!a) return 'still in the box'; const [i, p] = a.split(' '); return `on ${friends[i].kind}'s ${p}`; }) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const s = spots.reduce((a, b) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(p.x - a.x, p.y - a.y) ? b : a)); const to = p.y > 352 || Math.hypot(p.x - s.x, p.y - s.y) > 110 ? null : s.key; setAt(a => a.map((v, j) => (j === i ? to : v === to && to ? null : v))); setDrop(d => ({ n: (d ? d.n : 0) + 1, i, x: to ? s.x : home(i).x, y: to ? s.y : home(i).y, kind: to ? 'hearts' : 'dust' })); };
  const home = i => ({ x: W / 2 + (i - (n - 1) / 2) * 120, y: 408 });
  const friend = (f, i) => { const sad = (f.hurt || []).length > 0; return <g key={i} transform={`translate(${X(i)} ${FY}) scale(${S})`}>
    <Buddy kind={f.kind} x={0} y={116} size={1.36} sit mood={sad ? 'sad' : 'calm'} />
    {(f.hurt || []).map(p => <g key={p} transform={`translate(${PARTS[p][0]} ${PARTS[p][1]})`} stroke="none"><ellipse rx="19" ry="14" fill="#fca5a5" /><ellipse rx="13" ry="9" fill="#ef4444" /><path d="M -8 -3 l 6 6 M -1 -5 l 6 8 M 6 -4 l 3 5" stroke="#7f1d1d" strokeWidth="2.5" strokeLinecap="round" /></g>)}</g>; };
  const bandage = i => { const held = drag && drag.i === i, s = at[i] && spots.find(q => q.key === at[i]), p = held ? drag : s || home(i); return <g key={i} id={'bandage-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-54" y="-50" width="108" height="100" fill="transparent" /><Art.Bounce play={drop && drop.i === i ? drop.n : 0} kind="pop-in"><g transform={s && !held ? 'rotate(-16) scale(0.86)' : 'rotate(-8)'}><rect x="-42" y="-11" width="84" height="26" rx="13" fill="#000" opacity="0.2" /><rect x="-42" y="-15" width="84" height="28" rx="14" fill="#f8b886" stroke="#b4632a" strokeWidth="3" /><rect x="-15" y="-13.5" width="30" height="25" fill="#fde4cd" />{[-31, -23, 23, 31].map(x => <g key={x} fill="#c97b43"><circle cx={x} cy="-6" r="1.9" /><circle cx={x} cy="4" r="1.9" /></g>)}</g></Art.Bounce></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={222} decor={false} sun={{ x: 626, y: 50 }} clouds={1}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={340} y={346} w={680} h={8} opacity={0.18} /><path d="M 40 258 H 640 L 676 344 H 4 Z" fill="#f6c7d6" /><path d="M 40 258 H 640 M 24 298 H 656 M 190 258 L 172 344 M 340 258 V 344 M 490 258 L 508 344" stroke="#fff" strokeWidth="7" opacity="0.65" />
          {/* the open first-aid box */}<Art.Shadow x={340} y={446} w={440} h={10} /><rect x="136" y="356" width="408" height="88" rx="16" fill="#fff" stroke="#cbd5e1" strokeWidth="4" /><rect x="136" y="356" width="408" height="88" rx="16" fill={Art.fill.shade} opacity="0.5" /><rect x="150" y="368" width="380" height="64" rx="10" fill="#e6eef6" />{[[100, 400], [580, 400]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="27" fill="#ef4444" stroke="#991b1b" strokeWidth="3" /><circle cx={x} cy={y} r="27" fill={Art.fill.sheen} /><path d={`M ${x} ${y - 14} V ${y + 14} M ${x - 14} ${y} H ${x + 14}`} stroke="#fff" strokeWidth="9" strokeLinecap="round" /></g>)}
          {friends.map(friend)}
          {at.map((a, i) => { const s = a && !(drag && drag.i === i) && spots.find(q => q.key === a); return s ? <path key={i} transform={`translate(${s.x + 40} ${s.y - 34})`} d="M 0 15 C -22 0 -15 -19 0 -8 C 15 -19 22 0 0 15 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="2.5" /> : null; })}
        </g>
        {at.map((_, i) => i).filter(i => !drag || drag.i !== i).map(bandage)}
        {spots.map(s => <rect key={s.key} id={'part-' + spots.indexOf(s)} x={s.x - 8} y={s.y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {drag && bandage(drag.i)}
        {drop && <Art.Burst x={drop.x} y={drop.y} kind={drop.kind} play={drop.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
