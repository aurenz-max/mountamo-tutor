function Display({ params, lumina }) {
  // What made that happen? (ready for kindergarten): look at what is left and work out what came before. A picture frame shows
  // something that has happened. Beside it is an empty frame for what made it happen. The child drags a picture into it.
  // params.after: 'melted snowman' | 'broken window' | 'paw prints' | 'holes in a leaf' | 'popped balloon'.
  // params.pictures: 4 names of things that might have done it.
  const W = 680, H = 470;
  const PIC = { sun: '☀️', moon: '🌙', snowflake: '❄️', fish: '🐟', ball: '⚽', banana: '🍌', 'teddy bear': '🧸', flower: '🌷', dog: '🐶', snake: '🐍', bird: '🐦', caterpillar: '🐛', sock: '🧦', car: '🚗', cactus: '🌵', cloud: 'cloud', cookie: '🍪' };
  const CAUSE = { 'melted snowman': 'sun', 'broken window': 'ball', 'paw prints': 'dog', 'holes in a leaf': 'caterpillar', 'popped balloon': 'cactus' };
  const after = CAUSE[params.after] ? params.after : 'melted snowman', pictures = (Array.isArray(params.pictures) ? params.pictures : ['moon', 'sun', 'fish', 'ball']).filter(p => PIC[p]).slice(0, 4);
  const [on, setOn] = useState(null);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  useEffect(() => { lumina.goal(on !== null && pictures[on] === CAUSE[after]); lumina.scene({ whatTheBigPictureShows: after, pictureInTheEmptyFrame: on === null ? 'none' : pictures[on], picturesOnTheTable: pictures.filter((_, i) => i !== on) }); }, [on]);
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { lumina.say(pictures[i]); return; }
    setOn(o => (p.y < 300 ? i : o === i ? null : o));
  };
  const card = i => {
    const held = drag && drag.i === i, p = held ? drag : on === i ? { x: 134, y: 160 } : { x: 340 + (i - (pictures.length - 1) / 2) * 150, y: 392 };
    return <g key={i} id={'picture-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>
      <rect x="-54" y="-50" width="116" height="112" rx="14" fill="#000" opacity="0.2" /><rect x="-60" y="-57" width="120" height="114" rx="14" fill="#fffdf5" stroke="#78716c" strokeWidth="3" />{pictures[i] === 'cloud' ? <g style={{ pointerEvents: 'none' }}><Art.Cloud x={0} y={4} s={0.76} /></g> : <Drawn y="4" textAnchor="middle" dominantBaseline="central" fontSize="82" style={{ pointerEvents: 'none' }}>{PIC[pictures[i]]}</Drawn>}</g>;
  };
  const paw = (x, y, r) => <g key={x} transform={`translate(${x} ${y}) rotate(${r}) scale(0.95)`} fill="#6b4423"><ellipse cy="8" rx="17" ry="14" />{[[-19, -9], [-7, -18], [7, -18], [19, -9]].map(([a, b]) => <ellipse key={a} cx={a} cy={b} rx="6" ry="8" />)}</g>;
  // Each scene is drawn in a box 384 wide and 232 tall.
  const scene = {
    'melted snowman': <g><rect width="384" height="232" fill="url(#wmSky)" /><path d="M 0 130 Q 100 106 200 124 T 384 118 V 232 H 0 Z" fill="#153423" /><path d="M 60 190 Q 70 160 150 162 Q 240 150 310 168 Q 350 186 310 204 Q 200 222 100 210 Q 56 204 60 190 Z" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="4" /><path d="M 142 176 Q 150 138 190 136 Q 230 138 238 176 Q 190 192 142 176 Z" fill="#fff" stroke="#bae6fd" strokeWidth="3" /><ellipse cx="192" cy="134" rx="46" ry="8" fill="#1f2937" stroke="#7dd3fc" strokeWidth="2" /><path d="M 166 132 L 168 96 H 216 L 218 132 Z" fill="#1f2937" stroke="#7dd3fc" strokeWidth="2" /><rect x="167" y="118" width="50" height="9" fill="#ef4444" /><path d="M 252 192 l 46 8 l -44 8 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="2" strokeLinejoin="round" /><circle cx="122" cy="192" r="7" fill="#1f2937" /><circle cx="146" cy="200" r="7" fill="#1f2937" /><path d="M 318 176 l 36 -22 m -12 8 l -2 -14" stroke="#7a4a1f" strokeWidth="6" strokeLinecap="round" /></g>,
    'broken window': <g><rect width="384" height="232" fill="#d98b6a" />{[0, 1, 2, 3, 4, 5].map(r => [0, 1, 2, 3, 4].map(c => <rect key={r + '-' + c} x={c * 88 - (r % 2) * 44 + 3} y={r * 40 + 3} width="82" height="34" rx="3" fill="#e39f80" />))}<rect x="92" y="18" width="200" height="180" rx="6" fill="#fffaf0" stroke="#cbd5e1" strokeWidth="5" /><rect x="108" y="34" width="168" height="148" fill="#bae6fd" /><path d="M 192 74 L 206 96 L 236 88 L 220 112 L 240 132 L 210 130 L 198 158 L 186 130 L 152 136 L 172 112 L 148 90 L 180 96 Z" fill="#1e293b" stroke="#f8fafc" strokeWidth="4" strokeLinejoin="round" /><path d="M 240 132 L 268 156 M 148 90 L 116 60 M 198 158 L 204 180 M 236 88 L 268 58 M 152 136 L 116 160" stroke="#fff" strokeWidth="3.5" /><path d="M 120 216 l 18 -12 l 10 14 Z M 190 214 l 22 -8 l 2 14 Z M 254 218 l 10 -16 l 14 14 Z" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2.5" strokeLinejoin="round" /></g>,
    'paw prints': <g><rect width="384" height="110" fill="#fde9c8" /><rect y="96" width="384" height="14" fill="#fff" /><rect y="110" width="384" height="122" fill="#e8c592" />{[150, 190].map(y => <path key={y} d={`M 0 ${y} H 384`} stroke="#c99a63" strokeWidth="3" />)}<rect x="264" y="10" width="84" height="100" fill="#8a5a2b" stroke="#ffb66e" strokeWidth="4" /><rect x="272" y="18" width="68" height="92" fill="#8cca70" /><path d="M 272 18 h 68 v 40 h -68 Z" fill="#bfe3fa" />{[[306, 128, 200], [258, 152, 230], [204, 142, 250], [150, 168, 250], [96, 166, 270], [44, 194, 260]].map(a => paw(...a))}</g>,
    'holes in a leaf': <g><rect width="384" height="232" fill="#e6f6d9" /><path d="M 20 210 Q 60 190 96 160" stroke="#7a4a1f" strokeWidth="12" strokeLinecap="round" fill="none" /><path d="M 86 170 Q 90 40 220 30 Q 320 26 356 44 Q 350 170 230 198 Q 140 212 86 170 Z" fill="#5cb85c" stroke="#6eff6e" strokeWidth="5" strokeLinejoin="round" /><path d="M 88 168 Q 210 130 350 48 M 170 138 Q 176 96 168 62 M 236 108 Q 250 76 246 42 M 190 130 Q 220 160 222 190 M 262 96 Q 290 120 300 150" stroke="#256029" strokeWidth="3.5" fill="none" opacity="0.6" />{[[200, 82, 23], [284, 84, 19], [246, 146, 24], [150, 152, 15]].map(([x, y, r]) => <path key={x} d={`M ${x - r} ${y} q ${r * 0.1} ${-r} ${r} ${-r} q ${r} 0 ${r} ${r} q ${-r * 0.1} ${r} ${-r} ${r} q ${-r} 0 ${-r} ${-r} Z`} fill="#e6f6d9" stroke="#afff6e" strokeWidth="4" />)}<path d="M 356 44 q -30 4 -34 26 q 14 10 28 6 Z" fill="#e6f6d9" /></g>,
    'popped balloon': <g><rect width="384" height="232" fill="url(#wmSky)" /><path d="M 0 168 Q 100 146 200 162 T 384 156 V 232 H 0 Z" fill="#663e1e" />{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M 0 -56 V -84" transform={`translate(192 92) rotate(${a})`} stroke="#f59e0b" strokeWidth="8" strokeLinecap="round" />)}<path d="M 154 74 Q 168 58 184 70 Q 176 88 160 94 Z M 206 64 Q 228 60 232 82 Q 216 92 204 84 Z M 168 110 Q 186 98 200 114 Q 190 132 172 126 Z M 214 104 Q 234 102 232 122 Q 218 130 208 118 Z" fill="#ef4444" stroke="#ff6e6e" strokeWidth="3" strokeLinejoin="round" /><path d="M 190 126 Q 176 160 200 178 T 190 216" stroke="#cbd5e1" strokeWidth="4" fill="none" strokeLinecap="round" /></g>,
  }[after];
  const all = pictures.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="wmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1730" /><stop offset="1" stopColor="#17457d" /></linearGradient><linearGradient id="wmWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="wmView"><rect width={W} height={H} rx="14" /></clipPath><clipPath id="wmScene"><rect width="384" height="232" rx="6" /></clipPath></defs>
        <g clipPath="url(#wmView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#2f1c52" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height="310" fill="#dccff0" opacity="0.07" />)}
            <rect x="60" y="86" width="156" height="152" rx="16" fill="#fff" fillOpacity="0.1" stroke="#cbd5e1" strokeWidth="4" strokeDasharray="10 8" /><path d="M 226 162 h 22 m -10 -12 l 12 12 l -12 12" stroke="#6d4aa3" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="266" y="38" width="398" height="246" rx="10" fill="#000" opacity="0.18" /><g transform="translate(268 38)"><g clipPath="url(#wmScene)">{scene}</g><rect width="384" height="232" rx="6" fill="none" stroke="#7a4a1f" strokeWidth="10" /></g>
            <path d="M 0 336 L 18 312 H 662 L 680 336 V 470 H 0 Z" fill="url(#wmWood)" /><path d="M 0 336 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
          </g>
          <rect id="frame" x="130" y="152" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {all.filter(i => !(drag && drag.i === i)).map(card)}{drag && card(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
