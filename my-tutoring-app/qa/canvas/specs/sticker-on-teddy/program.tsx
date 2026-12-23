function Display({ params, lumina }) {
  // A sticker on Teddy (preschool, age 3): the names of body parts. A big teddy bear and one sticker. The sticker
  // sticks wherever it is let go, on Teddy or beside, and can be moved again. Teddy sits in the kit's Art.Scene bedroom;
  // every time the sticker is let go it presses down (Art.Bounce) with a small pop (Art.Burst), wherever it lands.
  // params.fur: 'brown' | 'grey' | 'white'. params.sticker: 'star' | 'heart' | 'moon'.
  // params.part: 'nose' | 'tummy' | 'foot' | 'ear'. params.handstand: true turns Teddy upside down, so a foot is up.
  const W = 680, H = 460, CX = 400, CY = 230;
  const turn = params.handstand ? -1 : 1;
  const PARTS = { ear: [[-69, -146], [69, -146]], nose: [[0, -54]], tummy: [[0, 84]], foot: [[-86, 152], [86, 152]], hand: [[-150, 86], [150, 86]] };
  const COAT = { grey: '#a9b4c2', white: '#f4f4f2' }[params.fur];
  const STICKER = params.sticker === 'heart' ? 'M 0 38 C -18 22 -42 6 -40 -16 C -38 -38 -10 -42 0 -20 C 10 -42 38 -38 40 -16 C 42 6 18 22 0 38 Z' : params.sticker === 'moon' ? 'M 12 -40 A 40 40 0 1 0 34 22 A 33 33 0 0 1 12 -40 Z' : 'M 0 -42 L 11 -15 L 41 -13 L 18 6 L 26 35 L 0 19 L -26 35 L -18 6 L -41 -13 L -11 -15 Z';
  const REACH = { ear: 42, nose: 34, tummy: 62, foot: 48, hand: 40 };
  const [pos, setPos] = useState({ x: 110, y: 330 });
  const [held, setHeld] = useState(false);
  const [drops, setDrops] = useState(0);
  const hold = useRef(null), svgRef = useRef(null);
  const on = (() => { const x = (pos.x - CX) * turn, y = (pos.y - CY) * turn; let best = null, b = 1; for (const k of Object.keys(PARTS)) for (const [px, py] of PARTS[k]) { const d = Math.hypot(x - px, y - py) / REACH[k]; if (d < b) { b = d; best = k; } } return best; })();

  useEffect(() => {
    if (held) return;
    lumina.goal(on === (params.part || 'nose'));
    lumina.scene({ teddyIs: params.handstand ? 'upside down, doing a handstand' : 'sitting up', stickerIs: pos.x < 220 ? 'beside Teddy' : on ? `on the ${on}` : 'on Teddy, between two parts' });
  }, [held, pos]);

  const down = e => { if (hold.current) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); hold.current = { id: e.pointerId, dx: pos.x - p.x, dy: pos.y - p.y }; setHeld(true); };
  const move = e => { const h = hold.current; if (!h || e.pointerId !== h.id) return; const p = svgPoint(svgRef.current, e); setPos({ x: Math.max(44, Math.min(W - 44, p.x + h.dx)), y: Math.max(44, Math.min(H - 44, p.y + h.dy)) }); };
  const up = e => { if (!hold.current || e.pointerId !== hold.current.id) return; hold.current = null; setHeld(false); setDrops(d => d + 1); };
  

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>

          <radialGradient id="stStar" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#f9a8d4" /><stop offset="1" stopColor="#db2777" /></radialGradient>
        </defs>
        <Art.Scene w={W} h={H} place="bedroom" time="day" ground={340} window={110}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Rug x={CX} y={416} rx={230} ry={36} color="#fcd34d" /><Art.Shadow x={CX} y={418} w={300} />
          <Art.Shadow x={112} y={392} w={120} /><rect x="52" y="272" width="116" height="116" rx="14" fill="#fff" stroke="#64748b" strokeWidth="3" strokeDasharray="10 8" />
          <g transform={`translate(${CX} ${CY}) scale(${turn})`}>
            <Buddy kind="bear" x={0} y={190} size={2.3} sit color={COAT} floor={false} />
          </g>
        </g>
        {Object.keys(PARTS).map(k => <rect key={k} id={'on-' + k} x={CX + PARTS[k][0][0] * turn - 10} y={CY + PARTS[k][0][1] * turn - 10} width="20" height="20" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="sticker" onPointerDown={down} transform={`translate(${pos.x} ${pos.y}) scale(${held ? 1.12 : 1})`} style={{ cursor: 'grab', touchAction: 'none' }}><circle r="44" fill="transparent" /><Art.Bounce play={drops} kind="squash"><path d={STICKER} fill="#000" opacity="0.2" transform="translate(2 5)" /><path d={STICKER} fill="url(#stStar)" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></Art.Bounce></g>
        <Art.Burst x={pos.x} y={pos.y} kind="pop" color="#f9a8d4" size={0.7} play={drops} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
