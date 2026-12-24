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
  const art = (k, x) => ({
    eye: <g><circle r="11" fill="#1c1917" stroke="#6b7280" strokeWidth="1.5" /><circle r="11" fill={Art.fill.sheen} opacity="0.6" /><circle cx="-3" cy="-4" r="3.5" fill="#fff" opacity="0.8" /></g>,
    nose: <g><path d="M -12 -10 Q -18 0 -12 10 Q 20 10 46 4 Q 20 -8 -12 -10 Z" fill="#f97316" stroke="#ffb37a" strokeWidth="1.5" strokeLinejoin="round" /><path d="M -12 -10 Q -18 0 -12 10 Q 20 10 46 4 Q 20 -8 -12 -10 Z" fill={Art.fill.shade} /><path d="M -4 -9 q 4 4 1 8 M 8 9 q 3 -4 0 -7 M 20 -4 q 2 3 0 5" fill="none" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" /></g>,
    hat: <g><ellipse cy="24" rx="58" ry="11" fill="#1e2a3d" stroke="#8ba0bf" strokeWidth="1.5" /><path d="M -37 -38 Q -33 -8 -36 20 Q 0 30 36 20 Q 33 -8 37 -38 Z" fill="#2c3a50" /><path d="M -35 2 Q 0 12 35 2 L 36 17 Q 0 28 -36 17 Z" fill="#dc2626" /><path d="M -37 -38 Q -33 -8 -36 20 Q 0 30 36 20 Q 33 -8 37 -38 Z" fill={Art.fill.cylinder} /><ellipse cy="-38" rx="37" ry="7" fill="#44556f" stroke="#8ba0bf" strokeWidth="1.5" /></g>,
    scarf: <g transform="translate(0 -14)"><path d="M -58 -12 Q 0 18 58 -12 L 60 10 Q 0 40 -60 10 Z" fill="#dc2626" stroke="#ff8d8d" strokeWidth="1.5" strokeLinejoin="round" /><path d="M -46 -8 l -2 21 M -30 -2 l -2 21 M -12 2 l -1 21 M 34 -4 l 2 21" stroke="#fff" strokeWidth="6" /><path d="M -58 -12 Q 0 18 58 -12 L 60 10 Q 0 40 -60 10 Z" fill={Art.fill.shade} /><path d="M 18 14 L 44 10 L 50 60 L 24 62 Z" fill="#ef4444" stroke="#ff8d8d" strokeWidth="1.5" strokeLinejoin="round" /><path d="M 20 27 l 25 -2 M 22 44 l 26 -2" stroke="#fff" strokeWidth="6" /><path d="M 26 62 v 9 M 32 62 v 9 M 38 61 v 9 M 44 61 v 9 M 49 60 v 9" stroke="#ff8d8d" strokeWidth="2.5" strokeLinecap="round" /><path d="M 18 14 L 44 10 L 50 60 L 24 62 Z" fill={Art.fill.cylinder} opacity="0.8" /></g>,
    ear: <g><circle r="27" fill="url(#snBall)" stroke="#94a3b8" strokeWidth="2" /><circle r="14" fill="#f7b9d6" /><circle r="14" fill={Art.fill.shade} opacity="0.5" /></g>,
    tall: <g><ellipse rx="19" ry="46" fill="url(#snBall)" stroke="#94a3b8" strokeWidth="2" /><ellipse rx="9" ry="31" fill="#f7b9d6" /><ellipse rx="9" ry="31" fill={Art.fill.shade} opacity="0.5" /></g>,
    arm: <g transform={`scale(${x < CX ? -1 : 1} 1)`}><path d="M -44 22 Q 0 8 42 -24 M 14 -2 L 46 4 M 22 -8 L 24 -36" fill="none" stroke="#6b3d1c" strokeWidth="9" strokeLinecap="round" /><path d="M -43 19 Q 0 5 41 -27 M 15 -4 L 45 2 M 20 -9 L 22 -35" fill="none" stroke="#c08a58" strokeWidth="2.5" strokeLinecap="round" /></g>,
    button: <g><circle r="17" fill="#2563eb" stroke="#8db4ff" strokeWidth="1.5" /><circle r="17" fill={Art.fill.sheen} opacity="0.7" /><circle r="12" fill="none" stroke="#1e3a8a" strokeWidth="2" />{[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([a, b]) => <circle key={a + ',' + b} cx={a} cy={b} r="2.6" fill="#1e3a8a" />)}</g>,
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
          {[[52, 178, 1], [250, 170, 0.8], [628, 176, 1.1]].map(([x, y, s]) => <Art.Tree key={x} x={x} y={y + 54 * s} s={0.72 * s} kind="pine" sway={false} />)}
          <path d="M 0 330 Q 200 300 420 340 T 680 326" fill="none" stroke="#dbe7f5" strokeWidth="10" />
          {/* the sledge the parts lie on */}
          <Art.Shadow x={120} y={432} w={230} h={8} /><rect x="8" y="206" width="216" height="222" rx="18" fill="#c47a3b" stroke="#ffb16e" strokeWidth="4" /><rect x="8" y="206" width="216" height="222" rx="18" fill={Art.fill.woodLight} opacity="0.45" /><rect x="8" y="206" width="216" height="222" rx="18" fill={Art.fill.shade} opacity="0.6" />{[0, 1, 2, 3].map(i => <path key={i} d={`M 14 ${258 + i * 44} H 218`} stroke="#8a4b1c" strokeOpacity="0.5" strokeWidth="3" />)}<path d="M 6 434 H 206 Q 240 434 240 406" fill="none" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" /><path d="M 6 431 H 206 Q 236 431 237 406" fill="none" stroke="#ffb0b0" strokeWidth="2.5" strokeLinecap="round" />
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
