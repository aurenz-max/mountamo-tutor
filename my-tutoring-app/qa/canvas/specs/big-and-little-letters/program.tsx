function Display({ params, lumina }) {
  // Big and little letters (ready for kindergarten): a big letter and its little one. Three hens sit on nests, each with a
  // big letter; three eggs lie below, each with a little one. The child drags each egg to a nest. A nest takes any egg, and
  // an egg can be moved again. params.hens: three capitals, left to right. params.eggs: three small letters, left to right.
  const W = 680, H = 460;
  const hens = (Array.isArray(params.hens) && params.hens.length ? params.hens : ['S', 'O', 'C']).slice(0, 3);
  const eggs = (Array.isArray(params.eggs) && params.eggs.length ? params.eggs : ['o', 'c', 's']).slice(0, 3);
  const X = i => 340 + (i - 1) * 216;
  const [at, setAt] = useState(() => eggs.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(eggs.every((l, i) => at[i] >= 0 && hens[at[i]] === l.toUpperCase())); lumina.scene({ nests: hens.map((h, k) => ({ hen: `big ${h}`, eggs: eggs.filter((l, i) => at[i] === k).map(l => `little ${l}`) })), eggsInTheStraw: eggs.filter((l, i) => at[i] < 0).map(l => `little ${l}`) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setAt(a => a.map((v, j) => (j === i ? (p.y > 324 ? -1 : Math.max(0, Math.min(2, Math.round((p.x - 340) / 216) + 1))) : v))); };
  const spot = i => { if (at[i] < 0) return { x: X(i), y: 388 }; const same = at.map((v, j) => (v === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i); return { x: X(at[i]) + (k - (same.length - 1) / 2) * 62, y: 246 }; };
  // Letters are drawn by the page's own round school face where there is one; a and g keep their written shape there.
  const FONT = '"Comic Sans MS", "Comic Neue", "Chalkboard SE", "Andika", sans-serif';
  const egg = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'egg-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><path d="M 0 -48 C 26 -48 40 -12 40 8 C 40 32 22 46 0 46 C -22 46 -40 32 -40 8 C -40 -12 -26 -48 0 -48 Z" fill="#fff7e6" stroke="#b08d57" strokeWidth="3" /><path d="M 0 -48 C 26 -48 40 -12 40 8 C 40 32 22 46 0 46 C -22 46 -40 32 -40 8 C -40 -12 -26 -48 0 -48 Z" fill="url(#blBall)" /><text y={'gpqy'.includes(eggs[i]) ? 12 : 22} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="54" fill="#1e293b">{eggs[i]}</text></g>; };
  const all = eggs.map((_, i) => i), C = [['#f8fafc', '#94a3b8'], ['#c98345', '#78350f'], ['#f1c27a', '#a16207']];

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="blBall" cx="0.36" cy="0.26" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.16" /></radialGradient><linearGradient id="blWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9552f" /><stop offset="1" stopColor="#d67a4a" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#blWall)" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} 0 V 320`} stroke="#7c2d12" strokeOpacity="0.4" strokeWidth="4" />)}
          <path d={`M 0 310 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#f2d489" />{Array.from({ length: 30 }, (_, i) => <path key={i} d={`M ${(i * 97) % 660 + 8} ${330 + (i * 53) % 118} l ${i % 2 ? 22 : -18} ${i % 3 ? 7 : -8}`} stroke="#c99a3c" strokeWidth="3" strokeLinecap="round" />)}
          {hens.map((h, i) => <g key={i} transform={`translate(${X(i)} 0)`}>
            <path d="M 66 128 Q 112 84 100 64 Q 92 84 78 78 Q 84 96 60 104 Z" fill={C[i][0]} stroke={C[i][1]} strokeWidth="3" strokeLinejoin="round" /><path d="M -78 168 Q -84 92 -20 88 H 40 Q 92 104 84 168 Q 78 214 0 214 Q -72 214 -78 168 Z" fill={C[i][0]} stroke={C[i][1]} strokeWidth="3" />
            <g transform="translate(-52 58)"><path d="M -14 -30 Q -18 -50 -4 -44 Q 2 -58 12 -44 Q 24 -48 20 -28 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2" /><circle r="33" fill={C[i][0]} stroke={C[i][1]} strokeWidth="3" /><path d="M -30 -6 L -52 4 L -29 12 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2" /><path d="M -24 14 q -8 18 2 20 q 10 -2 6 -18 Z" fill="#ef4444" /><circle cx="-12" cy="-7" r="5.5" fill="#1c1917" /><circle cx="-14" cy="-9" r="1.8" fill="#fff" /></g>
            <circle cx="26" cy="138" r="48" fill="#fffdf5" stroke="#1e3a8a" strokeWidth="4" /><text x="26" y="162" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="68" fill="#1e3a8a">{h}</text>
            <ellipse cy="306" rx="104" ry="10" fill="#000" opacity="0.2" /><path d="M -104 214 Q -98 302 0 302 Q 98 302 104 214 Q 60 236 0 236 Q -60 236 -104 214 Z" fill="#c8963e" stroke="#7a5314" strokeWidth="3" /><path d="M -92 230 Q -40 262 40 250 M -84 252 Q 0 282 86 244 M -60 274 Q 0 292 64 270 M -88 224 L -50 270 M 90 224 L 44 278 M -20 240 L 10 298" fill="none" stroke="#7a5314" strokeOpacity="0.6" strokeWidth="4" strokeLinecap="round" />
          </g>)}
        </g>
        {hens.map((h, i) => <rect key={h} id={'nest-' + h} x={X(i) - 8} y="242" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(egg)}{drag && egg(drag.i)}
      </svg>
    </Panel>
  );
}
