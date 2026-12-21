function Display({ params, lumina }) {
  // Mend the track (preschool, age 3): straight and curved. A train waits where a piece of its track is gone. Two or three
  // pieces lie below. The child drags one into the gap: it joins the track on the train's side, and where its other end
  // comes out shows whether the rails meet. Any piece goes in, and a piece can be swapped.
  // params.gap: 'straight' | 'down' | 'up', the piece that is gone. params.pieces: 2-3 of the same, left to right.
  // It stands in the kit's Art.Scene (a lawn seen from above); a piece put down pops in with a puff of dust and the train puffs smoke.
  const W = 680, H = 460, R = 130, L = 190, AX = 250;
  const KIND = ['straight', 'down', 'up'], gap = KIND.includes(params.gap) ? params.gap : 'straight';
  const pieces = (Array.isArray(params.pieces) && params.pieces.length ? params.pieces : ['down', 'straight']).slice(0, 3);
  const AY = { straight: 180, down: 104, up: 190 }[gap];
  const [inGap, setInGap] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState(null); // { n, i }: the last piece put down, for the juice
  const svgRef = useRef(null);
  const NAME = { straight: 'a straight piece', down: 'a piece that bends down', up: 'a piece that bends up' };

  useEffect(() => { lumina.goal(inGap >= 0 && pieces[inGap] === gap); lumina.scene({ trackPastTheGap: { straight: 'goes straight on', down: 'goes down', up: 'goes up' }[gap], inTheGap: inGap < 0 ? 'nothing yet' : NAME[pieces[inGap]], piecesBelow: pieces.filter((_, i) => i !== inGap).map(k => NAME[k]) }); }, [inGap]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setInGap(g => (p.y < 318 ? i : g === i ? -1 : g)); setLand(l => ({ n: (l ? l.n : 0) + 1, i })); };

  // A length of track from 0,0 heading right: sleepers, then two rails with a shine.
  const rail = (kind, len, d) => (kind === 'straight' ? `M 0 ${d} H ${len}` : `M 0 ${d} A ${R - d} ${R - d} 0 0 1 ${R - d} ${R}`);
  const track = (kind, len = L) => <g transform={kind === 'up' ? 'scale(1 -1)' : undefined} fill="none"><path d={rail(kind, len, 0)} stroke="#b9a27c" strokeWidth="58" /><path d={rail(kind, len, 0)} stroke="#7a4a21" strokeWidth="46" strokeDasharray="11 12" strokeDashoffset="-5" />{[-14, 14].map(d => <g key={d}><path d={rail(kind, len, d)} stroke="#475569" strokeWidth="8" /><path d={rail(kind, len, d)} stroke="#e2e8f0" strokeWidth="3" /></g>)}</g>;
  const MID = { straight: [L / 2, 0], down: [R * 0.58, R * 0.42], up: [R * 0.58, -R * 0.42] };
  const piece = i => {
    const k = pieces[i], held = drag && drag.i === i, put = !held && inGap === i, s = held || put ? 1 : 0.66;
    const p = held ? drag : put ? { x: AX + MID[k][0], y: AY + MID[k][1] } : { x: W / 2 + (i - (pieces.length - 1) / 2) * 208, y: 390 };
    return <g key={i} id={'piece-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-84" y="-70" width="168" height="140" fill="transparent" /><Art.Bounce play={land && land.i === i ? land.n : 0} kind="pop-in"><g transform={`translate(${-MID[k][0]} ${-MID[k][1]})`}>{held && <g transform="translate(6 12)" opacity="0.25"><path d={rail(k, L, 0)} transform={k === 'up' ? 'scale(1 -1)' : undefined} fill="none" stroke="#000" strokeWidth="58" /></g>}{track(k)}</g></Art.Bounce></g>;
  };
  const all = pieces.map((_, i) => i);
  const END = { straight: [`translate(${AX + L} ${AY})`, W - AX - L + 10], down: [`translate(${AX + R} ${AY + R}) rotate(90)`, 110], up: [`translate(${AX + R} ${AY - R}) rotate(-90)`, 80] }[gap];
  const TREES = { straight: [[90, 70], [350, 60], [590, 80], [520, 280], [130, 290]], down: [[520, 90], [610, 190], [500, 250], [120, 240], [60, 40]], up: [[520, 80], [600, 220], [490, 270], [60, 66], [330, 280]] }[gap];

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="mtTree" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#7cc65c" /><stop offset="1" stopColor="#2f7d32" /></radialGradient></defs>
        <Art.Scene w={W} h={H} place="lawn">
        <g style={{ pointerEvents: 'none' }}>
          {TREES.map(([x, y]) => <g key={x + ',' + y} transform={`translate(${x} ${y})`}><ellipse cx="9" cy="14" rx="30" ry="25" fill="#0f172a" opacity="0.25" filter={Art.filter.soft} /><circle r="27" fill="url(#mtTree)" stroke="#1f5f26" strokeWidth="2" />{[[-14, 10], [12, -14], [14, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="11" fill="#3f9a3a" opacity="0.6" />)}<circle cx="-8" cy="-8" r="8" fill="#a5dc85" opacity="0.7" /></g>)}
          <g transform={`translate(-10 ${AY})`}>{track('straight', AX + 10)}</g><g transform={END[0]}>{track('straight', END[1])}</g>
          <path d={`M 0 326 H ${W} V ${H} H 0 Z`} fill="#e8cf9c" /><path d={`M 0 326 H ${W} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.35" /><path d={`M 0 330 H ${W}`} stroke="#0f172a" strokeOpacity="0.15" strokeWidth="8" /><path d={`M 0 326 H ${W}`} stroke="#b98d4c" strokeWidth="7" />
        </g>
        <rect id="gap" x={AX + 62} y="172" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(piece)}
        <g style={{ pointerEvents: 'none' }} transform={`translate(140 ${AY})`}><Art.Shadow x={4} y={18} w={152} h={10} />
          <rect x="-70" y="-64" width="54" height="66" rx="7" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" /><rect x="-60" y="-53" width="34" height="28" rx="4" fill="#bae6fd" stroke="#7f1d1d" strokeWidth="3" /><rect x="-78" y="-74" width="70" height="13" rx="6" fill="#1e3a8a" /><rect x="-18" y="-40" width="78" height="42" rx="16" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" /><rect x="-18" y="-40" width="78" height="42" rx="16" fill={Art.fill.cylinder} /><path d="M -8 -32 H 46" stroke="#fff" strokeOpacity="0.5" strokeWidth="6" strokeLinecap="round" /><path d="M 28 -40 V -62 H 22 L 18 -74 H 54 L 50 -62 H 44 V -40 Z" fill="#1e3a8a" /><rect x="-74" y="0" width="140" height="10" rx="4" fill="#1e293b" /><path d="M 60 8 L 80 8 L 64 -12 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />{[-50, -8, 34].map((x, i) => <g key={x}><circle cx={x} cy="8" r={i ? 14 : 18} fill="#fbbf24" stroke="#1e293b" strokeWidth="5" /><circle cx={x} cy="8" r="4" fill="#1e293b" /></g>)}{[[40, -90, 10], [26, -106, 13]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity="0.8" />)}<Art.Burst x={40} y={-96} kind="dust" play={land ? land.n : null} /></g>
        {drag && piece(drag.i)}
        {land && <Art.Burst x={inGap === land.i ? AX + MID[pieces[land.i]][0] : W / 2 + (land.i - (pieces.length - 1) / 2) * 208} y={inGap === land.i ? AY + MID[pieces[land.i]][1] : 390} kind="dust" play={land.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
