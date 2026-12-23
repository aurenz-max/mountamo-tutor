function Display({ params, lumina }) {
  // Wipe the window (preschool, age 3): rub until it is all clean. Splats of mud sit on a window and hide a friend outside.
  // The child pushes a sponge over them; a splat goes when the sponge passes over its middle. The sponge stays where it is
  // let go. It stands in the kit's Art.Scene room, with the kit's sky, hills and tree outside the pane; a wiped splat
  // goes in a splash of water (Art.Burst) and the sponge squashes when it is picked up. params.mud: the places of the splats on the pane, 0-8, row by row. params.friend: who stands outside.
  const W = 680, H = 450;
  const mud = Array.isArray(params.mud) && params.mud.length ? params.mud : [3, 4, 5];
  const AT = k => ({ x: 190 + (k % 3) * 150, y: 84 + Math.floor(k / 3) * 98 });
  const [clean, setClean] = useState([]);
  const [pos, setPos] = useState({ x: 92, y: 396 });
  const hold = useRef(null), svgRef = useRef(null);
  const [grabs, setGrabs] = useState(0);

  useEffect(() => {
    lumina.goal(mud.every(k => clean.includes(k)));
    lumina.scene({ windowIs: clean.length === 0 ? 'muddy' : mud.length === clean.length ? 'clear' : 'partly wiped', splatsLeft: mud.length - clean.length, outside: 'someone is standing there' });
  }, [clean]);

  const down = e => { if (hold.current) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); hold.current = { id: e.pointerId, dx: pos.x - p.x, dy: pos.y - p.y, x: pos.x, y: pos.y }; setGrabs(n => n + 1); };
  const move = e => {
    const h = hold.current;
    if (!h || e.pointerId !== h.id) return;
    const p = svgPoint(svgRef.current, e), x = Math.max(50, Math.min(W - 50, p.x + h.dx)), y = Math.max(40, Math.min(H - 40, p.y + h.dy));
    // Every splat the sponge passed on the way, not only where this move ended: a quick hand skips far between moves.
    const hit = mud.filter(k => { const m = AT(k), vx = x - h.x, vy = y - h.y, t = Math.max(0, Math.min(1, ((m.x - h.x) * vx + (m.y - h.y) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(h.x + t * vx - m.x, h.y + t * vy - m.y) < 46; });
    h.x = x; h.y = y; setPos({ x, y });
    if (hit.length) setClean(c => (hit.every(k => c.includes(k)) ? c : [...new Set([...c, ...hit])]));
  };
  const up = e => { if (hold.current && e.pointerId === hold.current.id) hold.current = null; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="wwMud" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor="#a16207" /><stop offset="1" stopColor="#713f12" /></radialGradient>
          <linearGradient id="wwSponge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef08a" /><stop offset="1" stopColor="#eab308" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={366} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x="96" y="20" width="488" height="330" rx="12" fill="#000" opacity="0.18" /><rect x="90" y="12" width="500" height="330" rx="12" fill="#fffaf0" stroke="#92400e" strokeWidth="4" />
          <svg x="110" y="32" width="460" height="290" viewBox="0 0 460 290" overflow="hidden">
            <Art.Sky w={460} h={290} time="day" />
            <Art.Sun x={44} y={40} r={22} />
            <Art.Cloud x={300} y={40} s={0.7} />
            <Art.Hills y={196} w={460} h={290} color="#a7f3d0" amp={22} n={3} haze />
            <Art.Hills y={232} w={460} h={290} color="#4ade80" amp={14} n={4} />
            <Art.Tree x={404} y={262} s={0.55} kind="round" />
          </svg>
          <Drawn x="340" y="190" textAnchor="middle" dominantBaseline="central" fontSize="210">{params.friend || '🐶'}</Drawn>
          <path d="M 130 300 L 250 40 M 160 306 L 280 46" stroke="#fff" strokeOpacity="0.28" strokeWidth="10" />
          <rect x="110" y="32" width="460" height="290" fill={Art.fill.glass} opacity="0.6" />
          <rect x="78" y="334" width="524" height="20" rx="5" fill="#fffaf0" stroke="#92400e" strokeWidth="4" /><rect x="78" y="334" width="524" height="20" rx="5" fill={Art.fill.shade} />
          {mud.map(k => { const m = AT(k), gone = clean.includes(k); return <g key={k} transform={`translate(${m.x} ${m.y}) rotate(${k * 47})`} style={{ opacity: gone ? 0 : 1, transition: 'opacity .25s' }}><path d="M -62 -18 Q -76 -50 -40 -52 Q -10 -66 12 -50 Q 48 -64 62 -30 Q 82 -4 60 22 Q 58 54 22 50 Q -6 66 -30 50 Q -70 48 -62 18 Q -80 0 -62 -18 Z" fill="url(#wwMud)" /><circle cx="-22" cy="-18" r="11" fill="#fff" opacity="0.13" /><circle cx="26" cy="16" r="8" fill="#000" opacity="0.18" /></g>; })}
        </g>
        {mud.map(k => <Art.Burst key={'b' + k} x={AT(k).x} y={AT(k).y} kind="splash" play={clean.includes(k) ? 1 : 0} size={1.2} />)}
        {mud.map(k => <rect key={k} id={'spot-' + k} x={AT(k).x - 10} y={AT(k).y - 10} width="20" height="20" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="sponge" onPointerDown={down} style={{ cursor: 'grab', touchAction: 'none' }} transform={`translate(${pos.x} ${pos.y})`}>
          <rect x="-52" y="-34" width="104" height="72" rx="18" fill="#000" opacity="0.25" transform="translate(4 7)" />
          <Art.Bounce play={grabs} kind="squash">
            <rect x="-52" y="-36" width="104" height="72" rx="18" fill="url(#wwSponge)" stroke="#a16207" strokeWidth="3" /><rect x="-52" y="-36" width="104" height="72" rx="18" fill={Art.fill.shade} />
            {[[-30, -14, 7], [-6, 10, 9], [22, -10, 8], [34, 14, 5], [-34, 16, 5], [4, -20, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#ca8a04" opacity="0.55" />)}
          </Art.Bounce>
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
