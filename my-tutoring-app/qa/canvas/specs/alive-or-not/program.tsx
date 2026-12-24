function Display({ params, lumina }) {
  // Alive or not (ready for kindergarten): living things eat, drink and grow; a thing that only moves or only looks like an
  // animal does not. Pictures stand on a blanket. The child drags the ones that fit into the garden, or into the toy box
  // when the ask turns round. A tap says a picture's name. Either place takes anything, and a thing can be taken out.
  // params.things: 3 or 4 names. params.place: 'garden' (takes what is alive) or 'box' (takes what is not).
  const W = 680, H = 460;
  const THING = { dog: ['🐕', 1], 'teddy bear': ['🧸', 0], ball: ['⚽', 0], tree: ['🌳', 1], car: ['🚗', 0], bird: ['🐦', 1], rock: ['🪨', 0], robot: ['🤖', 0], snail: ['🐌', 1], train: ['🚂', 0], flower: ['🌷', 1], fish: ['🐟', 1], boat: ['⛵', 0], butterfly: ['🦋', 1], kite: ['🪁', 0], mushroom: ['🍄', 1], doll: ['🪆', 0], snowman: ['⛄', 0] };
  const things = (Array.isArray(params.things) ? params.things : []).filter(t => THING[t]).slice(0, 4);
  if (things.length < 2) things.splice(0, things.length, 'dog', 'teddy bear', 'ball');
  const box = params.place === 'box';
  const [inside, setInside] = useState([]);
  const [drag, setDrag] = useState(null);
  const [bounce, setBounce] = useState(null); // { who, n }
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(things.every((t, i) => (THING[t][1] === (box ? 0 : 1)) === inside.includes(i)));
    lumina.scene({ place: box ? 'a toy box' : 'a garden', inThePlace: inside.map(i => things[i]), onTheBlanket: things.filter((t, i) => !inside.includes(i)) });
  }, [inside]);

  const PX = 500, PY = 190;
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { lumina.say(things[i]); setBounce(b => ({ who: i, n: (b ? b.n : 0) + 1 })); return; }
    const there = p.x > 326 && p.y < 330;
    setInside(s => (there ? (s.includes(i) ? s : [...s, i]) : s.filter(x => x !== i)));
  };
  const home = i => (things.length === 4 ? { x: [96, 230][i % 2], y: [190, 340][Math.floor(i / 2)] } : { x: [96, 232, 164][i], y: [190, 190, 346][i] });
  const spot = k => { const n = inside.length, row = n > 2 ? 2 : n; return box ? { x: PX + (k - (n - 1) / 2) * 90, y: 134 } : { x: PX + ((k % 2) - (row - 1) / 2) * 134, y: n > 2 ? 134 + Math.floor(k / 2) * 104 : 210 }; };
  const thing = i => {
    const held = drag && drag.i === i, k = inside.indexOf(i), p = held ? drag : k >= 0 ? spot(k) : home(i), hop = bounce && bounce.who === i && !held;
    return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <circle r="54" fill="#fff" fillOpacity="0.001" />{!held && !(box && k >= 0) && <ellipse cy="46" rx="40" ry="7" fill="#000" opacity="0.2" />}
      <g key={hop ? 'h' + bounce.n : 'still'} className={hop ? 'alHop' : ''} style={{ pointerEvents: 'none' }}><text y="3" textAnchor="middle" dominantBaseline="central" fontSize="86">{THING[things[i]][0]}</text></g>
    </g>;
  };
  const all = things.map((_, i) => i), resting = all.filter(i => !(drag && drag.i === i));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="alSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="alBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e0a060" /><stop offset="1" stopColor="#b06f35" /></linearGradient>
          <clipPath id="alView"><rect width={W} height={H} rx="14" /></clipPath>
          <style>{`.alHop{animation:alHop .5s ease-out}@keyframes alHop{0%{transform:translateY(0)}35%{transform:translateY(-22px)}70%{transform:translateY(0)}85%{transform:translateY(-7px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <g clipPath="url(#alView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#alSky)" />
            <path d="M 0 96 Q 160 60 340 88 T 680 80 V 460 H 0 Z" fill="#153423" /><path d="M 0 132 Q 180 112 380 128 T 680 122 V 460 H 0 Z" fill="#153423" />
            {/* the blanket */}
            <path d="M 34 118 H 294 L 316 428 H 12 Z" fill="#000" opacity="0.15" transform="translate(6 8)" /><path d="M 34 118 H 294 L 316 428 H 12 Z" fill="#4a2536" stroke="#f0a58a" strokeWidth="6" strokeLinejoin="round" />{[0.25, 0.5, 0.75].map(t => <path key={t} d={`M ${34 - 22 * t} ${118 + 310 * t} H ${294 + 22 * t}`} stroke="#e7a58a" strokeWidth="5" opacity="0.6" />)}{[0.33, 0.67].map(t => <path key={t} d={`M ${34 + 260 * t} 118 L ${12 + 304 * t} 428`} stroke="#e7a58a" strokeWidth="5" opacity="0.6" />)}
            {box ? <g><ellipse cx={PX} cy="338" rx="156" ry="13" fill="#000" opacity="0.25" /><path d={`M ${PX - 142} 172 L ${PX - 126} 148 H ${PX + 126} L ${PX + 142} 172 Z`} fill="#5f3a17" stroke="#ffb46e" strokeWidth="3" strokeLinejoin="round" /></g>
              : <g><path d="M 356 98 Q 344 60 372 62 M 640 96 Q 652 62 626 60" stroke="none" fill="none" /><rect x="346" y="76" width="312" height="236" rx="34" fill="#7a5230" /><rect x="354" y="82" width="296" height="222" rx="28" fill="#1f7a45" />{[[384, 112], [430, 286], [596, 106], [626, 270], [500, 100], [392, 220]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q -6 -14 -9 -15 M ${x} ${y} q 0 -14 1 -19 M ${x} ${y} q 6 -12 10 -13`} stroke="#4ade80" strokeOpacity="0.5" strokeWidth="3.5" fill="none" strokeLinecap="round" />)}</g>}
          </g>
          {box && resting.filter(i => inside.includes(i)).map(thing)}
          {box && <g style={{ pointerEvents: 'none' }}><rect x={PX - 142} y="172" width="284" height="162" rx="10" fill="url(#alBox)" stroke="#5f3a17" strokeWidth="4" />{[226, 280].map(y => <path key={y} d={`M ${PX - 138} ${y} H ${PX + 138}`} stroke="#5f3a17" strokeOpacity="0.4" strokeWidth="3" />)}{[[-84, '#ef4444'], [0, '#3b82f6'], [84, '#facc15']].map(([x, c]) => <path key={x} transform={`translate(${PX + x} 253)`} d="M 0 -30 L 8 -10 L 30 -9 L 13 5 L 19 26 L 0 14 L -19 26 L -13 5 L -30 -9 L -8 -10 Z" fill={c} stroke={Art.line(c)} strokeWidth="2.5" strokeLinejoin="round" />)}</g>}
          {!box && <g style={{ pointerEvents: 'none' }}>{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M ${346 + i * 32} 336 V 294 L ${357 + i * 32} 282 L ${368 + i * 32} 294 V 336 Z`} fill="#fffaf0" stroke="#a8a29e" strokeWidth="2.5" strokeLinejoin="round" />)}<rect x="342" y="304" width="322" height="9" fill="#fffaf0" stroke="#a8a29e" strokeWidth="2" /></g>}
          <rect id="place" x={PX - 8} y={PY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {resting.filter(i => !(box && inside.includes(i))).map(thing)}{drag && thing(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
