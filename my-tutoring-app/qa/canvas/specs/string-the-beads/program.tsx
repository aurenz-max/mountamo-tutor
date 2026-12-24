function Display({ params, lumina }) {
  // String the beads (preschool, age 3). A lace is tied to a peg and its stiff end points out. The child drags a big bead
  // to the end of the lace; the bead goes on and slides along to the peg. A bead let go anywhere else rolls back to the
  // tray, because a lace only has one way on. A bead on the lace can be pulled off again. It is played on the floor of
  // the kit's Art.Scene tabletop seen from above; every drop, on the lace or back in the tray, lands in a puff (Art.Burst).
  // params.beads: [{ colour, shape: 'round' | 'cube' }] in the tray (1-3). params.only: a colour when only those go on.
  // params.end: 'right' | 'left' | 'down', where the stiff end points.
  const W = 680, H = 440;
  const COL = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e' };
  const beads = (Array.isArray(params.beads) && params.beads.length ? params.beads : [{ colour: 'red' }, { colour: 'blue' }]).slice(0, 3);
  const only = params.only || '';
  const end = ['left', 'down'].includes(params.end) ? params.end : 'right';
  // Where the lace starts (the peg), the point beads slide to, the direction along it, and its stiff end.
  const L = end === 'down' ? { peg: [340, 46], tip: [340, 330], dir: [0, 1], first: [340, 96] }
    : end === 'left' ? { peg: [596, 110], tip: [150, 152], dir: [-1, 0.06], first: [538, 120] }
    : { peg: [84, 110], tip: [530, 152], dir: [1, 0.06], first: [142, 120] };
  const GAPB = end === 'down' ? 70 : 84;
  const [on, setOn] = useState([]);     // bead indexes on the lace, the first nearest the peg
  const [drag, setDrag] = useState(null);
  const [roll, setRoll] = useState(null); // { i, n } a bead that just rolled back
  const [puff, setPuff] = useState(null); // { x, y, n } where the last drop landed
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(beads.every((b, i) => (!only || b.colour === only) === on.includes(i)));
    lumina.scene({ beadsOnTheLace: on.length ? on.map(i => beads[i].colour) : 'none', beadsInTheTray: beads.filter((b, i) => !on.includes(i)).map(b => b.colour) });
  }, [on]);

  const home = i => end === 'down' ? { x: [120, 560, 560][i], y: [330, 330, 180][i] } : { x: W / 2 + (i - (beads.length - 1) / 2) * 150, y: 350 };
  const onLace = k => ({ x: L.first[0] + L.dir[0] * k * GAPB, y: L.first[1] + L.dir[1] * k * GAPB });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i, was = on.includes(i);
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { setRoll(r => ({ i, n: (r ? r.n : 0) + 1 })); return; }
    const near = Math.hypot(p.x - L.tip[0], p.y - L.tip[1]) < 92;
    setPuff(f => ({ ...(near ? (was ? onLace(on.indexOf(i)) : onLace(on.length)) : home(i)), n: (f ? f.n : 0) + 1 }));
    if (near) { if (!was) setOn(o => [...o, i]); return; }
    if (was) setOn(o => o.filter(x => x !== i));
    setRoll(r => ({ i, n: (r ? r.n : 0) + 1 }));
  };

  const bead = i => {
    const b = beads[i], held = drag && drag.i === i, k = on.indexOf(i), p = held ? drag : k >= 0 ? onLace(k) : home(i), c = COL[b.colour] || COL.red;
    const rolling = roll && roll.i === i && !held && k < 0;
    const s = k >= 0 && !held ? (end === 'down' ? 0.66 : 0.82) : held ? 1.06 : 1;
    return <g key={i} id={'bead-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: held ? 'none' : 'transform .45s cubic-bezier(.4,1.3,.6,1)' }}>
      <circle r="52" fill="transparent" />
      {k < 0 && !held && <Art.Shadow x={0} y={46} w={84} />}
      <g key={rolling ? roll.n : 'still'} className={rolling ? 'sbRoll' : ''}>
        {b.shape === 'cube' ? <g><path d="M -38 -30 L -26 -42 H 46 L 34 -30 Z" fill={c} /><path d="M -38 -30 L -26 -42 H 46 L 34 -30 Z" fill="#fff" opacity="0.4" /><path d="M 34 -30 L 46 -42 V 28 L 34 40 Z" fill={c} /><path d="M 34 -30 L 46 -42 V 28 L 34 40 Z" fill="#000" opacity="0.32" /><rect x="-38" y="-30" width="72" height="70" rx="5" fill={c} /><rect x="-38" y="-30" width="72" height="70" rx="5" fill="url(#sbShade)" /></g>
          : <g><circle r="43" fill={c} /><circle r="43" fill="url(#sbBall)" stroke="#1e293b" strokeOpacity="0.45" strokeWidth="2" /><ellipse cx="-15" cy="-21" rx="11" ry="7" fill="#fff" opacity="0.7" transform="rotate(-35 -15 -21)" /></g>}
        <ellipse cx={b.shape === 'cube' ? -2 : 0} cy={b.shape === 'cube' ? 5 : 0} rx="11" ry="13" fill="#1c1917" opacity="0.75" />
      </g>
    </g>;
  };

  const wave = end === 'down' ? `M 340 46 Q 346 180 340 304` : `M ${L.peg[0]} ${L.peg[1]} Q ${(L.peg[0] + L.tip[0]) / 2} ${152} ${L.tip[0] - L.dir[0] * 30} ${L.tip[1] - 2}`;
  const stiff = [L.tip[0] - L.dir[0] * 38, L.tip[1] - L.dir[1] * 38];

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="sbBall" cx="0.35" cy="0.28" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.42" /></radialGradient>
          <linearGradient id="sbShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <style>{`.sbRoll{animation:sbRoll .5s ease-out}@keyframes sbRoll{0%{transform:rotate(-50deg)}60%{transform:rotate(12deg)}100%{transform:rotate(0)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="table">
        <g style={{ pointerEvents: 'none' }}>
          {/* the bead tray */}
          {end !== 'down' && <g><Art.Shadow x={346} y={420} w={580} /><rect x="60" y="282" width="560" height="136" rx="26" fill="#0f766e" /><rect x="60" y="282" width="560" height="136" rx="26" fill={Art.fill.shade} /><rect x="76" y="296" width="528" height="108" rx="18" fill="#14b8a6" /><rect x="76" y="296" width="528" height="20" rx="10" fill="#000" opacity="0.15" /></g>}
          {end === 'down' && [[120, 338], [560, 338], [560, 188]].slice(0, beads.length).map(([x, y], i) => <g key={i}><Art.Shadow x={x + 4} y={y + 56} w={160} /><ellipse cx={x} cy={y} rx="76" ry="62" fill="#0f766e" /><ellipse cx={x} cy={y} rx="76" ry="62" fill={Art.fill.shade} /><ellipse cx={x} cy={y - 2} rx="62" ry="49" fill="#14b8a6" /></g>)}
          {/* the lace: peg, knot, soft part, stiff end */}
          <path d={wave} fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="11" strokeLinecap="round" transform="translate(4 7)" />
          <path d={wave} fill="none" stroke="#f8fafc" strokeWidth="11" strokeLinecap="round" /><path d={wave} fill="none" stroke="#f472b6" strokeWidth="5" strokeDasharray="10 10" />
          <circle cx={L.peg[0]} cy={L.peg[1]} r="24" fill="#92400e" stroke="#ffa56e" strokeWidth="3" /><circle cx={L.peg[0]} cy={L.peg[1]} r="24" fill={Art.fill.sheen} /><circle cx={L.peg[0]} cy={L.peg[1]} r="10" fill="#fbcfe8" />
        </g>
        {beads.map((_, i) => i).filter(i => on.includes(i) && !(drag && drag.i === i)).map(bead)}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${stiff[0]} ${stiff[1]} L ${L.tip[0]} ${L.tip[1]}`} stroke="#be185d" strokeWidth="17" strokeLinecap="round" /><path d={`M ${stiff[0]} ${stiff[1] - 3} L ${L.tip[0]} ${L.tip[1] - 3}`} stroke="#fbcfe8" strokeWidth="5" strokeLinecap="round" />
          <circle id="tip" cx={L.tip[0]} cy={L.tip[1]} r="46" fill="none" stroke="#be185d" strokeOpacity="0.55" strokeWidth="4" strokeDasharray="9 9" />
        </g>
        {puff && <Art.Burst x={puff.x} y={puff.y + 30} kind="dust" play={puff.n} />}
        {beads.map((_, i) => i).filter(i => !on.includes(i) || (drag && drag.i === i)).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0)).map(bead)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
