function Display({ params, lumina }) {
  // A sticker on Teddy (preschool, age 3): the names of body parts. A big teddy bear and one sticker. The sticker
  // sticks wherever it is let go, on Teddy or beside, and can be moved again.
  // params.fur: 'brown' | 'grey' | 'white'. params.sticker: 'star' | 'heart' | 'moon'.
  // params.part: 'nose' | 'tummy' | 'foot' | 'ear'. params.handstand: true turns Teddy upside down, so a foot is up.
  const W = 680, H = 460, CX = 400, CY = 230;
  const turn = params.handstand ? -1 : 1;
  const PARTS = { ear: [[-62, -158], [62, -158]], nose: [[0, -84]], tummy: [[0, 54]], foot: [[-74, 158], [74, 158]], hand: [[-128, 20], [128, 20]] };
  const FUR = { brown: ['#dca35a', '#b0712a', '#713f12'], grey: ['#cbd5e1', '#8594a8', '#334155'], white: ['#ffffff', '#d6d3d1', '#78716c'] }[params.fur] || ['#dca35a', '#b0712a', '#713f12'];
  const STICKER = params.sticker === 'heart' ? 'M 0 38 C -18 22 -42 6 -40 -16 C -38 -38 -10 -42 0 -20 C 10 -42 38 -38 40 -16 C 42 6 18 22 0 38 Z' : params.sticker === 'moon' ? 'M 12 -40 A 40 40 0 1 0 34 22 A 33 33 0 0 1 12 -40 Z' : 'M 0 -42 L 11 -15 L 41 -13 L 18 6 L 26 35 L 0 19 L -26 35 L -18 6 L -41 -13 L -11 -15 Z';
  const REACH = { ear: 42, nose: 34, tummy: 62, foot: 48, hand: 40 };
  const [pos, setPos] = useState({ x: 110, y: 330 });
  const [held, setHeld] = useState(false);
  const hold = useRef(null), svgRef = useRef(null);
  const on = (() => { const x = (pos.x - CX) * turn, y = (pos.y - CY) * turn; let best = null, b = 1; for (const k of Object.keys(PARTS)) for (const [px, py] of PARTS[k]) { const d = Math.hypot(x - px, y - py) / REACH[k]; if (d < b) { b = d; best = k; } } return best; })();

  useEffect(() => {
    if (held) return;
    lumina.goal(on === (params.part || 'nose'));
    lumina.scene({ teddyIs: params.handstand ? 'upside down, doing a handstand' : 'sitting up', stickerIs: pos.x < 220 ? 'beside Teddy' : on ? `on the ${on}` : 'on Teddy, between two parts' });
  }, [held, pos]);

  const down = e => { if (hold.current) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); hold.current = { id: e.pointerId, dx: pos.x - p.x, dy: pos.y - p.y }; setHeld(true); };
  const move = e => { const h = hold.current; if (!h || e.pointerId !== h.id) return; const p = svgPoint(svgRef.current, e); setPos({ x: Math.max(44, Math.min(W - 44, p.x + h.dx)), y: Math.max(44, Math.min(H - 44, p.y + h.dy)) }); };
  const up = e => { if (!hold.current || e.pointerId !== hold.current.id) return; hold.current = null; setHeld(false); };
  const fur = 'url(#stFur)', line = { stroke: FUR[2], strokeWidth: 3 };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="stFur" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor={FUR[0]} /><stop offset="1" stopColor={FUR[1]} /></radialGradient>
          <linearGradient id="stWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c7d2fe" /><stop offset="1" stopColor="#eef2ff" /></linearGradient>
          <radialGradient id="stStar" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#f9a8d4" /><stop offset="1" stopColor="#db2777" /></radialGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#stWall)" />
          {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i % 8) * 92 + (i > 7 && i < 16 ? 64 : 22)} cy={Math.floor(i / 8) * 92 + 40} r="7" fill="#fff" />)}
          <rect y="330" width={W} height="10" fill="#fff" /><path d={`M 0 340 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#c08a58" /><ellipse cx={CX} cy="416" rx="230" ry="36" fill="#fcd34d" /><ellipse cx={CX} cy="416" rx="212" ry="28" fill="none" stroke="#b45309" strokeWidth="3" strokeDasharray="10 8" />
          <rect x="52" y="272" width="116" height="116" rx="14" fill="#fff" stroke="#64748b" strokeWidth="3" strokeDasharray="10 8" />
          <g transform={`translate(${CX} ${CY}) scale(${turn})`}>
            {[-1, 1].map(s => <g key={s}><ellipse cx={s * 110} cy="4" rx="28" ry="56" fill={fur} {...line} transform={`rotate(${s * -42} ${s * 110} 4)`} /><ellipse cx={s * 128} cy="22" rx="19" ry="18" fill="#f3d9b1" /><circle cx={s * 62} cy="-158" r="36" fill={fur} {...line} /><circle cx={s * 62} cy="-158" r="19" fill="#f3d9b1" /></g>)}
            <ellipse cy="66" rx="98" ry="92" fill={fur} {...line} /><ellipse cy="60" rx="60" ry="62" fill="#f3d9b1" />
            {[-1, 1].map(s => <g key={s}><ellipse cx={s * 74} cy="154" rx="46" ry="42" fill={fur} {...line} /><ellipse cx={s * 74} cy="162" rx="25" ry="20" fill="#f3d9b1" />{[-18, 0, 18].map(t => <circle key={t} cx={s * 74 + t} cy={t ? 134 : 130} r="6" fill="#f3d9b1" />)}</g>)}
            <circle cy="-100" r="84" fill={fur} {...line} /><ellipse cy="-72" rx="44" ry="33" fill="#f3d9b1" /><ellipse cy="-86" rx="17" ry="12" fill="#1c1917" /><ellipse cx="-5" cy="-90" rx="5" ry="3" fill="#fff" opacity="0.7" /><path d="M 0 -74 V -62 M -20 -62 Q 0 -44 20 -62" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />
            {[-34, 34].map(x => <g key={x}><circle cx={x} cy="-118" r="10" fill="#1c1917" /><circle cx={x + 3} cy="-122" r="3.5" fill="#fff" /></g>)}
          </g>
        </g>
        {Object.keys(PARTS).map(k => <rect key={k} id={'on-' + k} x={CX + PARTS[k][0][0] * turn - 10} y={CY + PARTS[k][0][1] * turn - 10} width="20" height="20" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="sticker" onPointerDown={down} transform={`translate(${pos.x} ${pos.y}) scale(${held ? 1.12 : 1})`} style={{ cursor: 'grab', touchAction: 'none' }}><circle r="44" fill="transparent" /><path d={STICKER} fill="#000" opacity="0.2" transform="translate(2 5)" /><path d={STICKER} fill="url(#stStar)" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></g>
      </svg>
    </Panel>
  );
}
