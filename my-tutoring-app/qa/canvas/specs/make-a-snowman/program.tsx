function Display({ params, lumina }) {
  // Make a snowman (preschool, age 4): put the parts of a face and body in place. Two snowballs stand in a garden; parts
  // lie on a sledge. The child drags each part onto the snow. It stays exactly where it is let go, also in a funny place.
  // Stands in the kit's Art.Scene (snow, falling flakes); a part let go lands with a squash and a puff of snow.
  // params.parts: 3-4 of PART's names, left to right; a name may come twice (two eyes, two ears).
  const W = 680, H = 460, CX = 440, CY = 150;
  // Where a part belongs, from the middle of the head, and how near counts.
  const HOME = { eye: [[-26, -16], [26, -16]], nose: [[0, 8]], hat: [[0, -74]], scarf: [[0, 76]], ear: [[-50, -52], [50, -52]], tall: [[-26, -92], [26, -92]], arm: [[-118, 130], [118, 130]], button: [[0, 122], [0, 176]] };
  const NEAR = { eye: 25, nose: 25, hat: 40, scarf: 34, ear: 36, tall: 40, arm: 52, button: 44 };
  const SAY = { eye: 'an eye', nose: 'the carrot nose', hat: 'the hat', scarf: 'the scarf', ear: 'a round ear', tall: 'a long ear', arm: 'a stick arm', button: 'a button' };
  const parts = (Array.isArray(params.parts) && params.parts.length ? params.parts : ['hat', 'nose', 'scarf']).filter(p => HOME[p]).slice(0, 4);
  const [at, setAt] = useState(() => parts.map(() => null));
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, i: 0, x: 0, y: 0 });
  const svgRef = useRef(null);
  const right = (i, p) => { const a = at[i]; return !!a && Math.hypot(a.x - CX - p[0], a.y - CY - p[1]) < NEAR[parts[i]]; };

  useEffect(() => {
    // Two of a kind must fill both places, whichever is which.
    lumina.goal(parts.every((k, i) => { const twins = parts.map((q, j) => (q === k ? j : -1)).filter(j => j >= 0); return twins.length === 1 ? HOME[k].some(p => right(i, p)) : HOME[k].every(p => twins.some(j => right(j, p))); }));
    lumina.scene({ onTheSledge: parts.filter((p, i) => !at[i]).map(p => SAY[p]), onTheSnow: parts.filter((p, i) => at[i]).map(p => SAY[p]) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const home = i => ({ x: 64 + (i % 2) * 104, y: 262 + Math.floor(i / 2) * 108 });
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; { const on = p.x > 250 && p.x < 640 && p.y > 10 && p.y < 420, h = home(i); setLands(q => ({ n: q.n + 1, i, x: on ? p.x : h.x, y: on ? p.y : h.y })); } setAt(a => a.map((v, j) => (j === i ? (p.x > 250 && p.x < 640 && p.y > 10 && p.y < 420 ? { x: p.x, y: p.y } : null) : v))); };

  // On the sledge the wide parts lie a little smaller and the eyes larger, so each is easy to see and to take.
  const LYING = { hat: 0.82, scarf: 0.78, eye: 1.7, arm: 0.9 };
  const L = { stroke: '#1e293b', strokeOpacity: 0.6, strokeWidth: 2.5, strokeLinejoin: 'round' };
  const art = (k, x) => ({
    eye: <g><circle r="11" fill="#1c1917" /><circle cx="-3" cy="-4" r="3.5" fill="#fff" opacity="0.8" /></g>,
    nose: <g><path d="M -12 -10 Q -18 0 -12 10 Q 20 10 46 4 Q 20 -8 -12 -10 Z" fill="#f97316" {...L} /><path d="M -2 -6 v 7 M 10 2 v 6" stroke="#9a3412" strokeWidth="2.5" /></g>,
    hat: <g><rect x="-36" y="-40" width="72" height="62" rx="5" fill="#334155" {...L} /><rect x="-36" y="2" width="72" height="14" fill="#ef4444" /><rect x="-56" y="18" width="112" height="13" rx="6" fill="#1e293b" {...L} /></g>,
    scarf: <g transform="translate(0 -14)"><path d="M -58 -12 Q 0 18 58 -12 L 60 10 Q 0 40 -60 10 Z" fill="#dc2626" {...L} /><path d="M 18 14 L 44 10 L 50 60 L 24 62 Z" fill="#ef4444" {...L} /><path d="M -38 0 l -3 20 M -12 8 l -1 20 M 22 38 l 24 -2" stroke="#fff" strokeWidth="5" /></g>,
    ear: <g><circle r="27" fill="#eef4fb" stroke="#94a3b8" strokeWidth="2.5" /><circle r="14" fill="#fbcfe8" /></g>,
    tall: <g><ellipse rx="19" ry="46" fill="#eef4fb" stroke="#94a3b8" strokeWidth="2.5" /><ellipse rx="9" ry="31" fill="#fbcfe8" /></g>,
    arm: <g transform={`scale(${x < CX ? -1 : 1} 1)`}><path d="M -44 22 Q 0 8 42 -24 M 14 -2 L 46 4 M 22 -8 L 24 -36" fill="none" stroke="#78350f" strokeWidth="9" strokeLinecap="round" /></g>,
    button: <g><circle r="17" fill="#2563eb" {...L} />{[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([a, b]) => <circle key={a + ',' + b} cx={a} cy={b} r="2.6" fill="#1e3a8a" />)}</g>,
  })[k];
  const part = i => { const held = drag && drag.i === i, p = held ? drag : at[i] || home(i); return <g key={i} id={'part-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}><circle r={at[i] ? 30 : 44} fill="transparent" /><Art.Bounce play={lands.i === i ? lands.n : 0} kind="squash"><g transform={held || at[i] ? undefined : `scale(${LYING[parts[i]] || 1})`}>{art(parts[i], held || at[i] ? p.x : CX + 1)}</g></Art.Bounce></g>; };
  const all = parts.map((_, i) => i), twin = {};
  const spots = parts.map(k => { twin[k] = (twin[k] ?? -1) + 1; return [k, HOME[k][twin[k]] || HOME[k][0], twin[k]]; });

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="snBall" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#eaf1fa" /><stop offset="1" stopColor="#afc3de" /></radialGradient>
        </defs>
        <Art.Scene w={W} h={H} place="snow" ground={214} sun={{ x: 552, y: 48 }} clouds={1}>
        <g style={{ pointerEvents: 'none' }}>
          {[[52, 178, 1], [250, 170, 0.8], [628, 176, 1.1]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><Art.Shadow x={0} y={54} w={80} h={6} /><rect x="-7" y="30" width="14" height="24" fill="#78350f" /><path d="M 0 -86 L 34 -28 H 18 L 46 34 H -46 L -18 -28 H -34 Z" fill="#2f7d5b" /><path d="M 0 -86 L 20 -52 Q 6 -44 -4 -54 Q -14 -46 -20 -52 Z M -40 22 Q -20 8 0 22 Q 20 8 40 22 L 46 34 H -46 Z" fill="#fff" /></g>)}
          <path d="M 0 330 Q 200 300 420 340 T 680 326" fill="none" stroke="#dbe7f5" strokeWidth="10" />
          {/* the sledge the parts lie on */}
          <Art.Shadow x={120} y={432} w={230} h={8} /><rect x="8" y="206" width="216" height="222" rx="18" fill="#c47a3b" stroke="#78350f" strokeWidth="4" /><rect x="8" y="206" width="216" height="222" rx="18" fill={Art.fill.woodLight} opacity="0.45" />{[0, 1, 2, 3].map(i => <path key={i} d={`M 14 ${258 + i * 44} H 218`} stroke="#8a4b1c" strokeOpacity="0.5" strokeWidth="3" />)}<path d="M 6 434 H 206 Q 240 434 240 406" fill="none" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" />
          {/* the snowman */}
          <Art.Shadow x={CX + 8} y={424} w={260} h={16} /><circle cx={CX} cy="308" r="116" fill="url(#snBall)" stroke="#94a3b8" strokeWidth="2.5" /><circle cx={CX} cy={CY} r="72" fill="url(#snBall)" stroke="#94a3b8" strokeWidth="2.5" />
          <path d={`M ${CX - 24} ${CY + 34} Q ${CX} ${CY + 50} ${CX + 24} ${CY + 34}`} fill="none" stroke="#1c1917" strokeWidth="5" strokeLinecap="round" />
        </g>
        {spots.map(([k, p, n]) => <rect key={k + n} id={`for-${k}-${n}`} x={CX + p[0] - 8} y={CY + p[1] - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(part)}{drag && part(drag.i)}
        <Art.Burst x={lands.x} y={lands.y} kind="dust" color="#f8fafc" play={lands.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
