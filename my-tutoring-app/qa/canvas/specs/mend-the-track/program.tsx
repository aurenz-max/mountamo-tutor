function Display({ params, lumina }) {
  // Mend the track (preschool, age 3): straight and curved. A train waits where a piece of its track is gone. Two or three
  // pieces lie below. The child drags one into the gap: it joins the track on the train's side, and where its other end
  // comes out shows whether the rails meet. Any piece goes in, and a piece can be swapped.
  // params.gap: 'straight' | 'down' | 'up', the piece that is gone. params.pieces: 2-3 of the same, left to right.
  // It stands in the kit's Art.Scene (a lawn seen from above); a piece put down pops in with a puff of dust and the train puffs smoke.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // A steam engine seen from the side, facing left, its wheels on y = 0: about 150 wide and 112 high.
  const drive = (x, r) => <g key={x} transform={`translate(${x} ${-r})`}><circle r={r} fill="#7f1d1d" stroke="#fca5a5" strokeWidth="2" /><circle r={r * 0.74} fill="#1a2236" />{[0, 36, 72, 108, 144].map(a => <path key={a} d={`M ${-r * 0.76} 0 H ${r * 0.76}`} stroke="#dc2626" strokeWidth={r * 0.15} transform={`rotate(${a})`} />)}<circle r={r * 0.28} fill="#e2e8f0" /></g>;
  const engine = () => (
    <g>
      {paint('#1f2937', <path d="M -44 -92 L -49 -108 H -25 L -30 -92 V -66 H -44 Z" />)}<rect x="-51" y="-113" width="28" height="7" rx="3" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="1.4" />
      {paint('#2c3a55', <rect x="-62" y="-70" width="24" height="44" rx="5" />)}<ellipse cx="-62" cy="-48" rx="5" ry="20" fill="#475a7d" stroke="#b8c6e0" strokeWidth="1.4" /><circle cx="-65" cy="-48" r="3" fill="#fde68a" />
      <rect x="-39" y="-70" width="60" height="44" fill="#1f8a55" stroke="#7df0b2" strokeWidth="1.8" /><rect x="-39" y="-70" width="60" height="44" fill="url(#enBarrel)" />
      {[-34, -13, 8].map(x => <rect key={x} x={x} y="-71" width="4" height="46" fill={Art.fill.gold} />)}
      <path d="M -26 -70 V -78 Q -20 -90 -14 -78 V -70 Z" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="1.4" /><path d="M -4 -70 V -75 Q 1 -84 6 -75 V -70 Z" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="1.2" />
      {paint('#1f8a55', <rect x="18" y="-98" width="42" height="74" rx="3" />)}<rect x="25" y="-88" width="28" height="26" rx="3" fill="#17466b" stroke="#fde68a" strokeWidth="1.8" /><path d="M 28 -65 L 38 -85 H 45 L 35 -65 Z" fill="#e0f2fe" opacity="0.45" /><path d="M 24 -55 H 54 V -32 H 24 Z" fill="none" stroke="#fde68a" strokeWidth="1.4" opacity="0.8" />
      {paint('#b91c1c', <path d="M 10 -98 Q 12 -110 26 -110 H 54 Q 66 -110 68 -98 Z" />)}
      <rect x="-60" y="-28" width="122" height="9" rx="2" fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.5" /><path d="M -56 -24 L -78 -3 H -54 Z" fill="#991b1b" stroke="#fca5a5" strokeWidth="1.6" strokeLinejoin="round" /><path d="M -58 -20 L -70 -4 M -57 -18 L -62 -4" stroke="#fca5a5" strokeWidth="1.4" />
      {drive(-44, 9)}{drive(-16, 14)}{drive(15, 14)}{drive(46, 14)}
      <rect x="-54" y="-24" width="20" height="11" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" /><path d="M -36 -18 L -16 -11 H 46" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />{[-16, 15, 46].map(x => <circle key={x} cx={x} cy="-11" r="2.6" fill="#475569" />)}
      <rect x="-60" y="-82" width="12" height="13" rx="3" fill="#1f2937" stroke="#fde68a" strokeWidth="1.4" /><circle cx="-59" cy="-76" r="5" fill="#fff7c2" />
      <defs><linearGradient id="enBarrel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.25" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></linearGradient></defs>
    </g>
  );
  // A leafy tree seen from above, r to its edge: lobes of leaves, darker below and right, lit from the upper left.
  const topTree = (x, y, r, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${r / 34})`} style={{ pointerEvents: 'none' }}>
      <ellipse cx="9" cy="13" rx="36" ry="33" fill="#020617" opacity="0.45" filter={Art.filter.soft} />
      {[[25, 10, '#14532d', '#2f9e55'], [17, 9, '#1c7038', '#4cc06b'], [8, 8, '#2b8f47', '#7ddc8a']].map(([d, q, c, l], k) => <g key={k} transform={`translate(${-k * 2.6} ${-k * 3})`}>{Array.from({ length: 11 - k * 3 }, (_, i) => { const a = (i / (11 - k * 3)) * 6.283 + k * 0.5 + x; return <path key={i} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${(a * 180) / Math.PI})`} d={`M ${-q} 0 Q ${-q * 0.6} ${-q} ${q * 0.2} ${-q * 0.85} Q ${q * 1.1} ${-q * 0.6} ${q} 0 Q ${q * 1.1} ${q * 0.6} ${q * 0.2} ${q * 0.85} Q ${-q * 0.6} ${q} ${-q} 0 Z`} fill={c} stroke={l} strokeWidth="1.1" />; })}</g>)}
      <circle cx="-7" cy="-9" r="6" fill="#4cb866" /><path d="M -13 -13 q 5 -6 11 -4 M -21 -5 q 1 -7 6 -11" stroke="#c4f7c5" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7" />
    </g>
  );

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
  const track = (kind, len = L) => <g transform={kind === 'up' ? 'scale(1 -1)' : undefined} fill="none"><path d={rail(kind, len, 0)} stroke="#d8c7a4" strokeWidth="59" /><path d={rail(kind, len, 0)} stroke="#a3967f" strokeWidth="55" /><path d={rail(kind, len, 0)} stroke="#6f6452" strokeWidth="52" strokeDasharray="2 21" strokeDashoffset="-1" opacity="0.6" /><path d={rail(kind, len, 0)} stroke="#7a4a21" strokeWidth="46" strokeDasharray="11 12" strokeDashoffset="-5" /><path d={rail(kind, len, 0)} stroke="#b57a42" strokeWidth="44" strokeDasharray="3 20" strokeDashoffset="-6" />{[-14, 14].map(d => <g key={d}><path d={rail(kind, len, d)} stroke="#475569" strokeWidth="8" /><path d={rail(kind, len, d)} stroke="#e2e8f0" strokeWidth="3" /></g>)}</g>;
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
        <Art.Scene w={W} h={H} place="lawn">
        <g style={{ pointerEvents: 'none' }}>
          {TREES.map(([x, y]) => topTree(x, y, 32, x + y))}
          <g transform={`translate(-10 ${AY})`}>{track('straight', AX + 10)}</g><g transform={END[0]}>{track('straight', END[1])}</g>
          <path d={`M 0 326 H ${W} V ${H} H 0 Z`} fill={Art.fill.wood} /><path d={`M 0 326 H ${W} V ${H} H 0 Z`} fill="#120a06" opacity="0.45" /><path d={`M 0 330 H ${W}`} stroke="#0f172a" strokeOpacity="0.15" strokeWidth="8" /><path d={`M 0 326 H ${W}`} stroke="#f0b574" strokeWidth="4" />
        </g>
        <rect id="gap" x={AX + 62} y="172" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(piece)}
        <g style={{ pointerEvents: 'none' }} transform={`translate(140 ${AY})`}><Art.Shadow x={4} y={18} w={152} h={10} />
          <g transform="translate(0 24) scale(-0.98 0.98)">{engine()}</g>{[[42, -98, 10], [28, -114, 13]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#e8eefb" opacity="0.75" filter={Art.filter.soft} />)}<Art.Burst x={40} y={-96} kind="dust" play={land ? land.n : null} /></g>
        {drag && piece(drag.i)}
        {land && <Art.Burst x={inGap === land.i ? AX + MID[pieces[land.i]][0] : W / 2 + (land.i - (pieces.length - 1) / 2) * 208} y={inGap === land.i ? AY + MID[pieces[land.i]][1] : 390} kind="dust" play={land.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
