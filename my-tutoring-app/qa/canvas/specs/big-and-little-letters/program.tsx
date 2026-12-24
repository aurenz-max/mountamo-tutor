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
  const egg = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'egg-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>{!held && at[i] < 0 && <Art.Shadow x={0} y={45} w={74} />}<path d="M 0 -48 C 26 -48 40 -12 40 8 C 40 32 22 46 0 46 C -22 46 -40 32 -40 8 C -40 -12 -26 -48 0 -48 Z" fill="#f6e3c4" stroke="#ffe9c4" strokeWidth="2" /><path d="M 0 -48 C 26 -48 40 -12 40 8 C 40 32 22 46 0 46 C -22 46 -40 32 -40 8 C -40 -12 -26 -48 0 -48 Z" fill="url(#blBall)" /><text y={'gpqy'.includes(eggs[i]) ? 12 : 22} textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="54" fill="#1e293b">{eggs[i]}</text></g>; };
  const all = eggs.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="blBall" cx="0.36" cy="0.26" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.16" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          {/* a henhouse at night: a plank wall with a lantern's light on it, and straw on the floor */}
          <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="#3a2417" />
          {Array.from({ length: 9 }, (_, i) => <g key={i}><rect x={i * 76 - 2} y="0" width="74" height="312" fill={['#54341f', '#4a2d1b', '#5a3922'][i % 3]} /><path d={`M ${i * 76 + 18} 0 q 6 90 -2 170 t 4 142 M ${i * 76 + 48} 0 q -7 70 2 150 t -4 162`} fill="none" stroke="#2c1a0f" strokeWidth="2" opacity="0.55" /><path d={`M ${i * 76 - 1} 0 V 312`} stroke="#8a5f3b" strokeWidth="1.5" opacity="0.6" /><circle cx={i * 76 + 35} cy="16" r="3" fill="#94a3b8" /></g>)}
          <Art.Glow x={340} y={60} r={330} color="#f5b04a" />
          <path d={`M 0 310 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#5b3d1c" /><path d={`M 0 310 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={Art.fill.shade} opacity="0.7" />
          <g strokeLinecap="round">{Array.from({ length: 90 }, (_, i) => { const x = (i * 97) % 664 + 8, y = 322 + (i * 53) % 126, a = (i * 47) % 180; return <path key={i} d={`M ${x} ${y} l ${Math.cos(a) * 20} ${Math.sin(a) * 6}`} stroke={['#a67a2c', '#c99a3c', '#7c5a20'][i % 3]} strokeWidth="3" />; })}</g>
          {hens.map((h, i) => <g key={i} transform={`translate(${X(i)} 0)`}>
            <Drawn thing="hen" x={-4} y={134} textAnchor="middle" dominantBaseline="central" fontSize="188" />
            <path d="M -100 226 Q -76 176 0 178 Q 76 176 100 226 Q 60 244 0 244 Q -60 244 -100 226 Z" fill="#6b4a1c" /><g fill="none" strokeLinecap="round" strokeWidth="4">{Array.from({ length: 26 }, (_, k) => <path key={k} d={`M ${-82 + (k * 37) % 150} ${200 + (k * 13) % 30 - (k % 3) * 4} q 12 ${k % 2 ? -8 : 6} 26 ${k % 2 ? 3 : -4}`} stroke={['#c99a44', '#a67a2c', '#e0b45c'][k % 3]} />)}</g>
            <circle cx="26" cy="138" r="48" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="4" /><circle cx="26" cy="138" r="46" fill={Art.fill.sheen} opacity="0.5" /><text x="26" y="162" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="68" fill="#1e3a8a">{h}</text>
            <ellipse cy="306" rx="104" ry="10" fill="#020617" opacity="0.5" />
            <path d="M -104 214 Q -98 302 0 302 Q 98 302 104 214 Q 60 236 0 236 Q -60 236 -104 214 Z" fill="#8a6229" stroke="#d9a951" strokeWidth="2.5" />
            <g fill="none" strokeLinecap="round">{Array.from({ length: 34 }, (_, k) => { const t = (k % 17) / 16 * 2 - 1, r = Math.floor(k / 17), y = 246 + r * 26 - t * t * (r ? 34 : 16), x = t * (r ? 72 : 88); return <path key={k} d={`M ${x - 17} ${y + (k % 3) * 4 - 4} q 17 ${k % 2 ? 9 : 3} 34 ${k % 2 ? -3 : 5}`} stroke={['#e0b45c', '#b98a3a', '#5e4117', '#cfa04a'][k % 4]} strokeWidth="4" />; })}<path d="M -102 216 Q -60 238 0 238 Q 60 238 102 216" stroke="#e8c06a" strokeWidth="5" /></g>
            <path d="M -104 214 Q -98 302 0 302 Q 98 302 104 214 Q 60 236 0 236 Q -60 236 -104 214 Z" fill={Art.fill.shade} />
          </g>)}
        </g>
        {hens.map((h, i) => <rect key={h} id={'nest-' + h} x={X(i) - 8} y="242" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(egg)}{drag && egg(drag.i)}
      </svg>
    </Panel>
  );
}
