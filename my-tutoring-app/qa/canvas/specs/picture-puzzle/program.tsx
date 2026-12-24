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
  const PIC = {
    duck: <g><rect width="296" height="296" fill="#a9defa" /><circle cx="248" cy="48" r="27" fill="#fde047" /><path d="M 18 70 q -2 -22 20 -20 q 8 -20 30 -10 q 24 -4 24 16 q 18 2 12 14 Z" fill="#fff" /><path d="M 0 190 Q 40 176 80 190 T 160 190 T 240 190 T 320 190 V 296 H 0 Z" fill="#3b9bd4" /><path d="M 60 170 Q 52 246 146 250 Q 236 248 240 168 Q 210 190 172 172 Q 160 130 152 120 Q 160 60 108 58 Q 58 62 66 112 Q 70 134 84 142 Q 64 152 60 170 Z" fill="#fcd34d" stroke="#ffdd6e" strokeWidth="5" strokeLinejoin="round" /><path d="M 66 96 L 22 108 L 66 124 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="4" strokeLinejoin="round" /><circle cx="96" cy="94" r="9" fill="#1c1917" /><circle cx="99" cy="91" r="3" fill="#fff" /><path d="M 122 190 Q 160 232 208 190" fill="none" stroke="#a16207" strokeWidth="6" strokeLinecap="round" /><path d="M 10 264 q 16 -10 32 0 t 32 0 M 190 272 q 16 -10 32 0 t 32 0" fill="none" stroke="#e0f2fe" strokeWidth="6" strokeLinecap="round" /></g>,
    truck: <g><rect width="296" height="296" fill="#cdeafc" /><path d="M 0 150 Q 70 108 150 146 T 296 136 V 296 H 0 Z" fill="#8cc768" /><rect y="222" width="296" height="74" fill="#64748b" /><path d="M 14 262 h 46 M 124 262 h 46 M 234 262 h 46" stroke="#fef08a" strokeWidth="8" /><rect x="26" y="92" width="154" height="116" rx="8" fill="#ef4444" stroke="#ff6e6e" strokeWidth="5" /><path d="M 103 122 l 9 19 l 21 2 l -16 14 l 5 21 l -19 -11 l -19 11 l 5 -21 l -16 -14 l 21 -2 Z" fill="#fde047" stroke="#ffe86e" strokeWidth="3" /><path d="M 180 126 H 232 Q 244 126 250 142 L 262 170 H 270 V 208 H 180 Z" fill="#3b82f6" stroke="#6ea5ff" strokeWidth="5" strokeLinejoin="round" /><path d="M 196 140 H 226 Q 234 140 238 152 L 244 168 H 196 Z" fill="#e0f2fe" stroke="#6ec5ff" strokeWidth="4" />{[74, 222].map(x => <g key={x}><circle cx={x} cy="212" r="30" fill="#1e293b" /><circle cx={x} cy="212" r="13" fill="#e2e8f0" /></g>)}<circle cx="40" cy="40" r="22" fill="#fde047" /><path d="M 178 60 q -2 -22 20 -20 q 8 -20 30 -10 q 24 -4 24 16 q 18 2 12 14 Z" fill="#fff" /></g>,
    cat: <g><rect width="296" height="296" fill="#fbcfe8" />{[[30, 40], [262, 30], [268, 250], [26, 244]].map(([x, y]) => <path key={x + ',' + y} transform={`translate(${x} ${y})`} d="M 0 14 C -20 0 -14 -18 0 -8 C 14 -18 20 0 0 14 Z" fill="#ec4899" />)}<path d="M 58 150 L 54 34 L 124 76 Z M 238 150 L 242 34 L 172 76 Z" fill="#fb923c" stroke="#ffaf6e" strokeWidth="5" strokeLinejoin="round" /><path d="M 72 106 L 70 62 L 102 82 Z M 224 106 L 226 62 L 194 82 Z" fill="#fbcfe8" /><ellipse cx="148" cy="166" rx="106" ry="98" fill="#fb923c" stroke="#ffaf6e" strokeWidth="5" /><path d="M 148 70 V 106 M 118 76 L 124 106 M 178 76 L 172 106" stroke="#7c2d12" strokeWidth="9" strokeLinecap="round" /><ellipse cx="148" cy="204" rx="48" ry="36" fill="#fff7ed" /><circle cx="104" cy="148" r="20" fill="#bef264" stroke="#caff6e" strokeWidth="4" /><ellipse cx="104" cy="148" rx="7" ry="15" fill="#1c1917" /><circle cx="192" cy="148" r="20" fill="#bef264" stroke="#caff6e" strokeWidth="4" /><ellipse cx="192" cy="148" rx="7" ry="15" fill="#1c1917" /><path d="M 136 184 H 160 L 148 198 Z" fill="#ec4899" stroke="#ff6eb6" strokeWidth="3" /><path d="M 148 198 V 210 Q 130 228 116 212 M 148 210 Q 166 228 180 212" fill="none" stroke="#1c1917" strokeWidth="5" strokeLinecap="round" /><path d="M 92 196 L 22 184 M 92 208 L 24 218 M 204 196 L 274 184 M 204 208 L 272 218" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" /></g>,
    house: <g><rect width="296" height="296" fill="#bfe6fb" /><circle cx="46" cy="44" r="27" fill="#fde047" /><path d="M 0 226 Q 80 206 150 224 T 296 218 V 296 H 0 Z" fill="#7fbf5f" /><rect x="64" y="130" width="150" height="124" fill="#fde7b8" stroke="#ffd16e" strokeWidth="5" /><path d="M 42 136 L 139 46 L 236 136 Z" fill="#dc4a3d" stroke="#ff7a6e" strokeWidth="5" strokeLinejoin="round" /><rect x="180" y="54" width="26" height="46" fill="#a8552f" stroke="#ff9c6e" strokeWidth="4" /><circle cx="206" cy="36" r="11" fill="#fff" /><circle cx="226" cy="20" r="15" fill="#fff" /><rect x="84" y="158" width="46" height="42" fill="#7dd3fc" stroke="#fff" strokeWidth="7" /><path d="M 152 254 V 180 Q 152 162 172 162 Q 192 162 192 180 V 254 Z" fill="#2563eb" stroke="#6e9bff" strokeWidth="4" /><circle cx="182" cy="212" r="5" fill="#fde047" /><path d="M 250 254 V 184" stroke="#78350f" strokeWidth="13" /><circle cx="252" cy="164" r="38" fill="#4d9a3a" stroke="#8bff6e" strokeWidth="4" />{[[238, 156], [264, 150], [256, 178]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="#ef4444" />)}{[[22, 268], [48, 276], [108, 276], [226, 278]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="8" fill="#f472b6" /><circle cx={x} cy={y} r="3.5" fill="#fde047" /></g>)}</g>,
  };
  const piece = i => { const held = drag && drag.i === i, inn = !held && at[i] >= 0, p = held ? drag : inn ? spotIn(at[i]) : SIDE[order.indexOf(i)]; return <g key={i} style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}>{!inn && <rect x={-S / 2 + 5} y={-S / 2 + 8} width={S} height={S} rx="4" fill="#000" opacity="0.28" />}<Art.Bounce play={lands.i === i ? lands.n : 0} kind="squash"><svg x={-S / 2} y={-S / 2} width={S} height={S} viewBox={`${(i % 2) * S} ${i > 1 ? S : 0} ${S} ${S}`}>{PIC[params.picture] || PIC.duck}</svg></Art.Bounce><rect id={'piece-' + i} x={-S / 2} y={-S / 2} width={S} height={S} fill="transparent" stroke="#fff" strokeWidth={inn ? 1.5 : 5} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none' }} /></g>; };
  const all = [0, 1, 2, 3];
  const restAt = i => (at[i] >= 0 ? spotIn(at[i]) : SIDE[order.indexOf(i)]);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="ppWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d4320" /><stop offset="1" stopColor="#472c15" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="table" decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x={FX - 16} y={FY - 14} width={2 * S + 36} height={2 * S + 40} rx="14" fill="#000" opacity="0.25" /><rect x={FX - 22} y={FY - 22} width={2 * S + 44} height={2 * S + 44} rx="14" fill="#0f766e" stroke="#6efff4" strokeWidth="4" /><rect x={FX - 22} y={FY - 22} width={2 * S + 44} height={2 * S + 44} rx="14" fill={Art.fill.shade} opacity="0.6" /><rect x={FX} y={FY} width={2 * S} height={2 * S} fill="#f5ead3" stroke="#ffd06e" strokeWidth="3" /><path d={`M ${FX + S} ${FY} V ${FY + 2 * S} M ${FX} ${FY + S} H ${FX + 2 * S}`} stroke="#c9b48a" strokeWidth="3" strokeDasharray="9 8" />
        </g>
        {all.map(k => <rect key={k} id={'place-' + k} x={spotIn(k).x - 8} y={spotIn(k).y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(piece)}{drag && piece(drag.i)}
        {lands.n > 0 && <Art.Burst x={restAt(lands.i).x} y={restAt(lands.i).y + S / 2} kind="dust" play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
