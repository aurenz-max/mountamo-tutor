function Display({ params, lumina }) {
  // Whose shadow? (preschool, age 3): a shadow has the outline of the thing. Two or three shadows show on a white sheet
  // and one toy stands in front. The child drags the toy to a shadow and it stands just beside it, so the outlines can be
  // compared. It stands by any shadow, and can be taken to another.
  // params.toy: an emoji. params.shadows: 2-3 emoji, left to right, one the toy's own. params.names: what each shadow's
  // thing is called, for the tutor; params.toyName: the toy's name.
  const W = 680, H = 460;
  const shadows = (Array.isArray(params.shadows) && params.shadows.length ? params.shadows : ['🍌', '🍎']).slice(0, 3), toy = params.toy || shadows[0];
  const X = i => W / 2 + (i - (shadows.length - 1) / 2) * 200, SY = 138;
  const [by, setBy] = useState(-1);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(by >= 0 && shadows[by] === toy); lumina.scene({ toy: params.toyName || toy, shadowsOnTheSheet: shadows.length, toyStandsBy: by < 0 ? 'no shadow yet' : `the shadow ${['on the left', shadows.length === 2 ? 'on the right' : 'in the middle', 'on the right'][by]}` }); }, [by]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setBy(p.y > 318 ? -1 : shadows.map((_, i) => i).reduce((a, i) => (Math.abs(p.x - X(i)) < Math.abs(p.x - X(a)) ? i : a), 0)); };
  const p = drag || (by < 0 ? { x: 340, y: 388 } : { x: X(by), y: 258 });

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="smWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3c74" /><stop offset="1" stopColor="#7a669f" /></linearGradient><radialGradient id="smSheet" cx="0.5" cy="0.55" r="0.75"><stop offset="0" stopColor="#fffdf2" /><stop offset="1" stopColor="#f4dfae" /></radialGradient>
          <filter id="smDark" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.17  0 0 0 0 0.27  0 0 0 1 0" /></filter></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#smWall)" />
          <path d="M 20 26 H 660" stroke="#c08a4e" strokeWidth="11" strokeLinecap="round" /><path d="M 40 30 H 640 L 648 318 Q 590 306 540 318 T 440 316 T 340 318 T 240 316 T 140 318 T 32 318 Z" fill="url(#smSheet)" stroke="#b99a5b" strokeWidth="3" />{[70, 205, 340, 475, 610].map(x => <rect key={x} x={x - 7} y="14" width="14" height="34" rx="4" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" />)}{[120, 290, 420, 560].map(x => <path key={x} d={`M ${x} 34 Q ${x + 8} 170 ${x - 4} 314`} fill="none" stroke="#d9bd80" strokeWidth="3" opacity="0.5" />)}
          <path d={`M 0 336 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#9a6b43" /><rect y="330" width={W} height="9" fill="#5f3f26" /><ellipse cx="340" cy="404" rx="150" ry="42" fill="#58b5a4" /><ellipse cx="340" cy="404" rx="134" ry="33" fill="none" stroke="#d5f3ec" strokeWidth="4" strokeDasharray="14 10" />
          {/* a lamp on each side, the light that makes the shadows */}{[-1, 1].map(s => <g key={s} transform={`translate(${340 + s * 276} 396) scale(${s} 1)`}><ellipse cy="34" rx="38" ry="8" fill="#000" opacity="0.25" /><rect x="-26" y="18" width="52" height="14" rx="7" fill="#334155" /><path d="M 0 20 L 12 -18" stroke="#334155" strokeWidth="9" strokeLinecap="round" /><path d="M 26 -44 L -6 -56 L -28 -14 L 12 -4 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3.5" strokeLinejoin="round" /><ellipse cx="-19" cy="-35" rx="9" ry="22" fill="#fef9c3" transform="rotate(26 -19 -35)" /></g>)}
          {shadows.map((s, i) => <g key={i} filter="url(#smDark)"><text x={X(i)} y={SY} textAnchor="middle" dominantBaseline="central" fontSize="136">{s}</text></g>)}
        </g>
        {shadows.map((_, i) => <rect key={i} id={'shadow-' + i} x={X(i) - 8} y="206" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="toy" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: drag ? 'none' : 'transform .35s ease-out' }}><circle r="54" fill="transparent" /><text textAnchor="middle" dominantBaseline="central" fontSize="100">{toy}</text></g>
      </svg>
    </Panel>
  );
}
