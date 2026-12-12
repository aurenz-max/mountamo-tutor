function Display({ params, lumina }) {
  // Fuel the rocket (preschool, age 4): count out up to five, one at a time, and stop. Six glowing fuel balls lie on a
  // cart. The child drags them into the rocket's glass tank, as many as asked. The tank takes every ball, a puff of steam
  // rises for each one that is in, and a ball can be taken out again.
  // params.want: 1-5. params.in: how many are in the tank at the start. params.balls: how many there are in all, 4-6.
  const W = 680, H = 470;
  const n = Math.max(2, Math.min(6, Number(params.balls) || 6)), start = Math.max(0, Math.min(n, Number(params.in) || 0)), want = Number(params.want) || 1;
  const all = Array.from({ length: n }, (_, i) => i);
  const [tank, setTank] = useState(() => all.slice(0, start)); // the balls in the tank, in the order they went in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(tank.length === want); lumina.scene({ ballsInTheTank: tank.length, ballsOnTheCart: n - tank.length }); }, [tank]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const inn = p.y < 344; setTank(t => (inn ? (t.includes(i) ? t : [...t, i]) : t.filter(b => b !== i))); };
  const spot = i => { const k = tank.indexOf(i); return k >= 0 ? { x: 340 + (k % 2 ? 37 : -37), y: 274 - Math.floor(k / 2) * 68 } : { x: 340 + (i - (n - 1) / 2) * 94, y: 396 }; };
  const ball = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'ball-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><circle r="35" fill="#fb923c" opacity="0.3" /><circle r="29" fill="url(#frBall)" stroke="#c2410c" strokeWidth="3" /><path d="M -5 -15 L 8 -15 L 1 -3 H 11 L -7 18 L -2 3 H -11 Z" fill="#fff7ed" /></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="frSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16204d" /><stop offset="1" stopColor="#c57ba0" /></linearGradient><radialGradient id="frBall" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#fef08a" /><stop offset="1" stopColor="#f97316" /></radialGradient><linearGradient id="frHull" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f8fafc" /><stop offset="0.6" stopColor="#dbe4ef" /><stop offset="1" stopColor="#94a3b8" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#frSky)" />{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 151) % 660 + 10} cy={(i * 47) % 210 + 10} r={1.6 + (i % 3)} fill="#fff" opacity="0.85" />)}<circle cx="590" cy="72" r="32" fill="#fef3c7" /><circle cx="580" cy="62" r="6" fill="#e2d3a0" /><circle cx="600" cy="82" r="9" fill="#e2d3a0" />
          <path d="M 0 326 L 100 270 L 190 318 L 520 318 L 610 262 L 680 310 V 350 H 0 Z" fill="#5a3f6b" /><path d={`M 0 336 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#7d8aa8" /><path d={`M 0 337 H ${W}`} stroke="#c9d3e6" strokeWidth="6" />
          {/* the tower beside the rocket, then the rocket with its glass tank */}
          <path d="M 120 66 H 160 V 334 H 120 Z" fill="none" stroke="#b91c1c" strokeWidth="8" />{Array.from({ length: 6 }, (_, k) => <path key={k} d={`M ${k % 2 ? 160 : 120} ${68 + k * 44} L ${k % 2 ? 120 : 160} ${112 + k * 44}`} stroke="#b91c1c" strokeWidth="5" />)}<path d="M 160 160 H 240 M 160 240 H 236" stroke="#b91c1c" strokeWidth="9" />
          <path d="M 244 250 Q 190 270 186 332 L 248 316 Z M 436 250 Q 490 270 494 332 L 432 316 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="4" strokeLinejoin="round" /><path d="M 296 318 H 384 L 396 336 H 284 Z" fill="#475569" stroke="#1e293b" strokeWidth="3" /><path d="M 340 -8 Q 244 46 240 160 Q 238 260 256 320 H 424 Q 442 260 440 160 Q 436 46 340 -8 Z" fill="url(#frHull)" stroke="#475569" strokeWidth="4" /><path d="M 340 -8 Q 290 18 265 62 H 415 Q 390 18 340 -8 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="4" strokeLinejoin="round" />
          <rect x="262" y="96" width="156" height="216" rx="30" fill="#233056" stroke="#475569" strokeWidth="6" />
          {tank.map((b, k) => <g key={b} opacity="0.92" transform={`translate(${462 + k * 36} ${214 - k * 20})`}><circle r="15" fill="#fff" /><circle cx="-11" cy="6" r="10" fill="#fff" /><circle cx="11" cy="6" r="10" fill="#fff" /></g>)}
          <rect x={340 - n * 47 - 14} y="376" width={n * 94 + 28} height="62" rx="16" fill="#334155" stroke="#1e293b" strokeWidth="4" />{[-1, 1].map(s => <g key={s}><circle cx={340 + s * (n * 47 - 26)} cy="444" r="15" fill="#0f172a" /><circle cx={340 + s * (n * 47 - 26)} cy="444" r="6" fill="#cbd5e1" /></g>)}
        </g>
        <rect id="tank" x="332" y="196" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(ball)}<path d="M 278 130 V 270" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.4" style={{ pointerEvents: 'none' }} />{drag && ball(drag.i)}
      </svg>
    </Panel>
  );
}
