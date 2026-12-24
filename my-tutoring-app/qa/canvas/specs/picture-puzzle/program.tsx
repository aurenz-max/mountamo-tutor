function Display({ params, lumina }) {
  // Picture puzzle (preschool, age 4): four pieces make one picture. A frame has four places; some pieces are in already
  // and the others lie beside it. The child drags each piece to a place. A place takes any piece, a new one sends the old
  // one back, and a piece can be moved again. The picture itself shows what fits.
  // params.picture: 'duck' | 'truck' | 'cat' | 'house'. params.loose: which pieces lie beside the frame, 2-4 of 0-3
  // (0 top left, 1 top right, 2 bottom left, 3 bottom right), in the order they lie there.
  // Stands in the kit's Art.Scene (a tabletop seen from above); a piece let go lands with a squash and a puff of dust.
  const W = 680, H = 450, S = 148, FX = 192, FY = 60;
  const loose = (Array.isArray(params.loose) ? params.loose : [1, 2]).filter(i => i >= 0 && i < 4);
  const [at, setAt] = useState(() => [0, 1, 2, 3].map(i => (loose.includes(i) ? -1 : i))); // the place each piece is in
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, i: 0 });
  const svgRef = useRef(null);
  const NAME = ['top left', 'top right', 'bottom left', 'bottom right'];

  useEffect(() => { lumina.goal(at.every((p, i) => p === i)); lumina.scene({ picture: params.picture, placesFilled: at.filter(p => p >= 0).length, emptyPlaces: [0, 1, 2, 3].filter(p => !at.includes(p)).map(p => NAME[p]), piecesBesideTheFrame: at.filter(p => p < 0).length }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.x < FX - 10 || p.x > FX + 2 * S + 10 ? -1 : (p.y > FY + S ? 2 : 0) + (p.x > FX + S ? 1 : 0); setLands(q => ({ n: q.n + 1, i })); setAt(a => a.map((v, j) => (j === i ? to : v === to && to >= 0 ? -1 : v))); };
  const spotIn = k => ({ x: FX + S / 2 + (k % 2) * S, y: FY + S / 2 + (k > 1 ? S : 0) });
  // Beside the frame: each loose piece has its own spot, left, right, left, right; a piece that starts in goes to a free one.
  const order = [...loose, ...[0, 1, 2, 3].filter(i => !loose.includes(i))], SIDE = [{ x: 94, y: 128 }, { x: 586, y: 128 }, { x: 94, y: 318 }, { x: 586, y: 318 }];

  // The whole picture, 296 by 296. Every piece is a window on it.
  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const sky = <g><rect width="296" height="296" fill="#7cc4ea" /><rect width="296" height="296" fill={Art.fill.shade} opacity="0.8" /></g>;
  const hill = (d, c) => <g><path d={d} fill={c} /><path d={d} fill={Art.fill.shade} /></g>;
  const ball = (x, y, r, c) => <g key={x + ',' + y}><circle cx={x} cy={y} r={r} fill={c} /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} /></g>;
  const HEAD = 'M 148 68 C 210 68 254 112 254 166 C 254 226 206 264 148 264 C 90 264 42 226 42 166 C 42 112 86 68 148 68 Z';
  const PIC = {
    duck: <g>{sky}{ball(250, 44, 26, '#fcd34d')}{pic('cloud', 60, 34, 66)}{hill('M 0 176 Q 80 140 160 164 T 296 150 V 296 H 0 Z', '#4f9d57')}<path d="M 0 232 Q 90 214 170 228 T 296 222 V 296 H 0 Z" fill="#17699c" /><path d="M 0 232 Q 90 214 170 228 T 296 222 V 296 H 0 Z" fill={Art.fill.water} opacity="0.65" /><path d="M 10 268 q 16 -10 32 0 t 32 0 M 196 274 q 16 -10 32 0 t 32 0" fill="none" stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round" /><Art.Shadow x={162} y={256} w={120} h={9} />{pic('duck', 150, 146, 214)}</g>,
    truck: <g>{sky}{ball(40, 40, 23, '#fcd34d')}{pic('cloud', 104, 32, 46)}{hill('M 0 160 Q 70 118 150 152 T 296 142 V 296 H 0 Z', '#4f9d57')}<rect y="192" width="296" height="104" fill="#55627a" /><rect y="192" width="296" height="104" fill={Art.fill.shade} /><path d="M 14 266 h 46 M 124 266 h 46 M 234 266 h 46" stroke="#fde68a" strokeWidth="7" /><Art.Shadow x={150} y={224} w={250} h={12} />{pic('dump-truck', 150, 112, 214)}</g>,
    cat: <g><rect width="296" height="296" fill="#d98bb5" /><rect width="296" height="296" fill={Art.fill.sheen} opacity="0.6" />{[[30, 40], [262, 30], [268, 250], [26, 244]].map(([x, y]) => <g key={x + ',' + y} transform={`translate(${x} ${y})`}><path d="M 0 14 C -20 0 -14 -18 0 -8 C 14 -18 20 0 0 14 Z" fill="#c81e6a" /><path d="M 0 14 C -20 0 -14 -18 0 -8 C 14 -18 20 0 0 14 Z" fill={Art.fill.sheen} /></g>)}<ellipse cx="154" cy="250" rx="100" ry="24" fill="#4a1231" opacity="0.4" filter={Art.filter.soft} />
      {['M 58 150 L 54 34 Q 92 46 124 76 Z', 'M 238 150 L 242 34 Q 204 46 172 76 Z'].map(d => <g key={d}><path d={d} fill="#e07b22" stroke="#ffc48a" strokeWidth="2.5" strokeLinejoin="round" /><path d={d} fill={Art.fill.shade} /></g>)}<path d="M 72 106 L 70 60 Q 90 68 104 84 Z M 224 106 L 226 60 Q 206 68 192 84 Z" fill="#f3a9bd" />
      <path d={HEAD} fill="#ee8a2b" stroke="#ffc48a" strokeWidth="2.5" /><path d={HEAD} fill={Art.fill.sheen} />{[[148, 74, 0], [118, 80, -10], [178, 80, 10]].map(([x, y, a]) => <path key={x} d={`M ${x - 6} ${y} Q ${x} ${y - 5} ${x + 6} ${y} L ${x} ${y + 38} Z`} fill="#8a3d10" transform={`rotate(${a} ${x} ${y})`} />)}{[[50, 150, 1], [50, 176, 1], [246, 150, -1], [246, 176, -1]].map(([x, y, s]) => <path key={x + ',' + y} d={`M ${x} ${y - 6} L ${x + s * 28} ${y + 2} L ${x} ${y + 6} Z`} fill="#8a3d10" />)}{Array.from({ length: 22 }, (_, i) => { const a = i * 0.2856, x = 148 + Math.cos(a) * 88, y = 166 + Math.sin(a) * 80; return <path key={i} d={`M ${x} ${y} l ${Math.cos(a) * 11} ${Math.sin(a) * 10}`} stroke="#ffd2a3" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />; })}
      <ellipse cx="124" cy="206" rx="29" ry="25" fill="#fff4e4" /><ellipse cx="172" cy="206" rx="29" ry="25" fill="#fff4e4" /><ellipse cx="148" cy="224" rx="26" ry="18" fill="#fff4e4" /><ellipse cx="148" cy="210" rx="52" ry="33" fill={Art.fill.shade} opacity="0.45" />{[104, 192].map(x => <g key={x}><circle cx={x} cy="148" r="22" fill="#3b1a07" /><circle cx={x} cy="148" r="19" fill="#a3d13c" /><circle cx={x} cy="148" r="19" fill={Art.fill.sheen} opacity="0.7" /><ellipse cx={x} cy="148" rx="7" ry="15" fill="#120a05" /><circle cx={x - 6} cy="140" r="5" fill="#fff" /></g>)}<path d="M 135 184 Q 148 179 161 184 Q 158 196 148 199 Q 138 196 135 184 Z" fill="#d9467e" /><path d="M 135 184 Q 148 179 161 184 Q 158 196 148 199 Q 138 196 135 184 Z" fill={Art.fill.sheen} /><path d="M 148 198 V 210 Q 130 228 116 212 M 148 210 Q 166 228 180 212" fill="none" stroke="#2a140a" strokeWidth="4.5" strokeLinecap="round" /><path d="M 92 198 Q 58 186 20 186 M 92 209 Q 58 210 22 222 M 204 198 Q 238 186 276 186 M 204 209 Q 238 210 274 222" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /></g>,
    house: <g>{sky}{ball(46, 44, 26, '#fcd34d')}{pic('cloud', 250, 34, 54)}{hill('M 0 206 Q 80 180 150 200 T 296 192 V 296 H 0 Z', '#4f9d57')}<Art.Tree x={250} y={234} s={0.72} sway={false} /><Art.Shadow x={136} y={250} w={210} h={12} />{pic('house', 132, 156, 192)}{[[24, 280, '#f472b6', 'daisy'], [58, 288, '#fde047', 'tulip'], [112, 290, '#f472b6', 'daisy'], [226, 286, '#ef4444', 'tulip'], [274, 278, '#ffffff', 'daisy']].map(([x, y, c, k]) => <Art.Flower key={x} x={x} y={y} s={0.62} color={c} kind={k} sway={false} />)}</g>,
  };
  const piece = i => { const held = drag && drag.i === i, inn = !held && at[i] >= 0, p = held ? drag : inn ? spotIn(at[i]) : SIDE[order.indexOf(i)]; return <g key={i} style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}>{!inn && <rect x={-S / 2 + 5} y={-S / 2 + 8} width={S} height={S} rx="4" fill="#020617" opacity="0.65" filter={Art.filter.soft} />}<Art.Bounce play={lands.i === i ? lands.n : 0} kind="squash"><svg x={-S / 2} y={-S / 2} width={S} height={S} viewBox={`${(i % 2) * S} ${i > 1 ? S : 0} ${S} ${S}`}>{PIC[params.picture] || PIC.duck}</svg></Art.Bounce><rect id={'piece-' + i} x={-S / 2} y={-S / 2} width={S} height={S} fill="transparent" stroke="#fff" strokeWidth={inn ? 1.5 : 5} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none' }} /></g>; };
  const all = [0, 1, 2, 3];
  const restAt = i => (at[i] >= 0 ? spotIn(at[i]) : SIDE[order.indexOf(i)]);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="table" decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x={FX - 16} y={FY - 14} width={2 * S + 36} height={2 * S + 44} rx="14" fill="#020617" opacity="0.7" filter={Art.filter.soft} /><rect x={FX - 22} y={FY - 22} width={2 * S + 44} height={2 * S + 44} rx="14" fill="#b0743a" /><rect x={FX - 22} y={FY - 22} width={2 * S + 44} height={2 * S + 44} rx="14" fill={Art.fill.shade} stroke="#ecc08a" strokeWidth="2" /><path d={`M ${FX - 22} ${FY - 22} L ${FX} ${FY} M ${FX + 2 * S + 22} ${FY - 22} L ${FX + 2 * S} ${FY} M ${FX - 22} ${FY + 2 * S + 22} L ${FX} ${FY + 2 * S} M ${FX + 2 * S + 22} ${FY + 2 * S + 22} L ${FX + 2 * S} ${FY + 2 * S}`} stroke="#5f3a17" strokeWidth="2" /><rect x={FX} y={FY} width={2 * S} height={2 * S} fill="#dccfb2" /><path d={`M ${FX} ${FY + 2 * S} V ${FY} H ${FX + 2 * S}`} fill="none" stroke="#3a2410" strokeOpacity="0.55" strokeWidth="6" /><path d={`M ${FX + S} ${FY} V ${FY + 2 * S} M ${FX} ${FY + S} H ${FX + 2 * S}`} stroke="#8f7a52" strokeWidth="3" strokeDasharray="9 8" />
        </g>
        {all.map(k => <rect key={k} id={'place-' + k} x={spotIn(k).x - 8} y={spotIn(k).y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(piece)}{drag && piece(drag.i)}
        {lands.n > 0 && <Art.Burst x={restAt(lands.i).x} y={restAt(lands.i).y + S / 2} kind="dust" play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
