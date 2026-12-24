function Display({ params, lumina }) {
  // Dino dance (preschool, age 4): two moves, over and over. A strip of move pictures has one empty place. The child drags
  // in one of three moves and the dinosaur dances the whole strip, so two alike in a row can be seen. Any move goes in, the
  // dance is the same show for each, and a move can be swapped. A tap on the dinosaur dances it again.
  // params.moves: 4-5 of 'stomp' | 'jump' | 'roar' | 'sleep'. params.gap: the empty place, from 0. params.tray: three moves.
  // It stands in the kit's Art.Scene (a room with a purple wall); a card put down puffs dust and every dance plays notes,
  // the same for any move.
  const W = 680, H = 470, BEAT = 520;
  const moves = (Array.isArray(params.moves) && params.moves.length > 2 ? params.moves : ['stomp', 'jump', 'stomp', 'jump']).slice(0, 5);
  const gap = Math.max(0, Math.min(moves.length - 1, Number(params.gap) || 0)), tray = (Array.isArray(params.tray) && params.tray.length ? params.tray : ['roar', 'jump', 'stomp']).slice(0, 3);
  const [put, setPut] = useState(-1); // which tray card is in the gap
  const [show, setShow] = useState({ n: 0, step: -1 });
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0 });
  const svgRef = useRef(null);
  const strip = moves.map((m, i) => (i === gap ? (put < 0 ? null : tray[put]) : m));

  useEffect(() => { lumina.goal(put >= 0 && tray[put] === moves[gap]); lumina.scene({ danceStrip: strip.map(m => m || 'empty place'), movesBelow: tray.filter((_, i) => i !== put) }); }, [put]);
  useEffect(() => { if (!show.n || show.step < 0) return; const t = setTimeout(() => setShow(s => ({ ...s, step: s.step + 1 < moves.length ? s.step + 1 : -1 })), BEAT); return () => clearTimeout(t); }, [show]);
  const dance = () => setShow(s => ({ n: s.n + 1, step: 0 }));

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setLand(l => ({ n: l.n + 1, x: p.y < 342 ? SX(gap) : p.x, y: p.y < 342 ? SY + 40 : 440 })); if (p.y < 342) { setPut(i); dance(); } else if (put === i) setPut(-1); };

  // One dinosaur, drawn facing the child, with its arms and eyes set by the move.
  const lit3 = (cx, cy, rx, ry, turn) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={Art.fill.sheen} stroke="none" transform={turn} />;
  const armD = (m, s) => (m === 'jump' ? `M ${s * 34} 14 Q ${s * 54} -2 ${s * 54} -22` : m === 'roar' ? `M ${s * 34} 14 Q ${s * 58} 12 ${s * 62} -4` : `M ${s * 34} 14 Q ${s * 50} 20 ${s * 46} 34`);
  const dino = m => <g stroke="#1b4a30" strokeWidth="2.5" strokeLinejoin="round">
    <path d="M 30 40 Q 76 46 84 10 Q 60 26 34 12 Z" fill="#3c8a55" /><path d="M 30 40 Q 76 46 84 10 Q 60 26 34 12 Z" fill={Art.fill.shade} stroke="none" /><path d="M 52 36 l 8 -13 M 64 32 l 7 -12" stroke="#8fd6a2" strokeWidth="2" opacity="0.7" />{[-20, 20].map(x => <ellipse key={x} cx={m === 'stomp' && x > 0 ? x + 12 : x} cy={m === 'jump' ? 52 : 58} rx="17" ry="11" fill="#357d4c" transform={m === 'jump' ? `rotate(${x > 0 ? 30 : -30} ${x} 52)` : undefined} />)}{[-20, 20].map(x => { const cx = m === 'stomp' && x > 0 ? x + 12 : x, cy = m === 'jump' ? 52 : 58; return <g key={x} transform={m === 'jump' ? `rotate(${x > 0 ? 30 : -30} ${x} 52)` : undefined}>{lit3(cx, cy, 17, 11)}{[-9, 0, 9].map(d => <ellipse key={d} cx={cx + d} cy={cy + 8} rx="3" ry="2.5" fill="#f3e7c4" stroke="none" />)}</g>; })}
    <path d="M -38 46 Q -46 -6 0 -8 Q 46 -6 38 46 Q 20 60 0 60 Q -20 60 -38 46 Z" fill="#449a5f" /><path d="M -38 46 Q -46 -6 0 -8 Q 46 -6 38 46 Q 20 60 0 60 Q -20 60 -38 46 Z" fill={Art.fill.sheen} stroke="none" /><ellipse cy="32" rx="22" ry="24" fill="#cfe3b0" stroke="none" />{lit3(0, 32, 22, 24)}<path d="M -19 22 Q 0 28 19 22 M -21 33 Q 0 39 21 33 M -18 44 Q 0 50 18 44" fill="none" stroke="#7f9c62" strokeWidth="2" opacity="0.7" />
    {[-1, 1].map(s => <path key={s} d={m === 'jump' ? `M ${s * 34} 14 Q ${s * 54} -2 ${s * 54} -22` : m === 'roar' ? `M ${s * 34} 14 Q ${s * 58} 12 ${s * 62} -4` : `M ${s * 34} 14 Q ${s * 50} 20 ${s * 46} 34`} fill="none" stroke="#1b4a30" strokeWidth="14" strokeLinecap="round" />)}{[-1, 1].map(s => <path key={s} d={m === 'jump' ? `M ${s * 34} 14 Q ${s * 54} -2 ${s * 54} -22` : m === 'roar' ? `M ${s * 34} 14 Q ${s * 58} 12 ${s * 62} -4` : `M ${s * 34} 14 Q ${s * 50} 20 ${s * 46} 34`} fill="none" stroke="#449a5f" strokeWidth="9.5" strokeLinecap="round" />)}{[-1, 1].map(s => <path key={s} d={armD(m, s)} fill="none" stroke="#a5e0b4" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />)}
    {[-22, 0, 22].map(x => <path key={x} d={`M ${x - 10} ${-62 + Math.abs(x) * 0.3} l 10 -18 l 10 18 Z`} fill="#c97f1f" stroke="#ffd083" strokeWidth="1.5" />)}<path d="M -44 -34 Q -44 -68 0 -68 Q 44 -68 44 -34 Q 48 2 0 2 Q -48 2 -44 -34 Z" fill="#449a5f" /><path d="M -44 -34 Q -44 -68 0 -68 Q 44 -68 44 -34 Q 48 2 0 2 Q -48 2 -44 -34 Z" fill={Art.fill.sheen} stroke="none" />{[[-32, -54, 3.5], [-24, -61, 2.5], [33, -52, 3.5], [25, -61, 2.5], [-37, -20, 3], [37, -18, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#2f7046" stroke="none" />)}{[-6, 6].map(x => <circle key={x} cx={x} cy="-27" r="2" fill="#1b4a30" stroke="none" />)}
    {[-19, 19].map(x => (m === 'sleep' ? <path key={x} d={`M ${x - 9} -42 q 9 9 18 0`} fill="none" strokeWidth="4" strokeLinecap="round" /> : <g key={x} stroke="none"><circle cx={x} cy="-44" r="11" fill="#fff" stroke="#cbd5e1" strokeWidth="2.5" /><circle cx={x} cy="-43" r="5.5" fill="#1c1917" /><circle cx={x + 2} cy="-45.5" r="1.9" fill="#fff" /></g>))}
    {m === 'roar' ? <g><ellipse cy="-16" rx="21" ry="14" fill="#5c1414" /><ellipse cy="-8" rx="12" ry="5.5" fill="#d96a72" stroke="none" /><path d="M -14 -25 l 4 6 l 4 -7 M 6 -26 l 4 7 l 4 -6" fill="#fff" stroke="none" /></g> : <path d="M -16 -18 Q 0 -8 16 -18" fill="none" strokeWidth="4" strokeLinecap="round" />}</g>;
  // A move picture: the dinosaur against the ground, with the marks that show the move.
  const picture = m => <g><path d="M -40 34 H 40" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
    <g transform={m === 'jump' ? 'translate(0 -8) scale(.43)' : m === 'sleep' ? 'translate(-8 8) rotate(-12) scale(.46)' : 'translate(0 3) scale(.52)'}>{dino(m)}</g>
    {m === 'jump' && <path d="M -22 30 v -9 M 0 32 v -9 M 22 30 v -9" stroke="#2563eb" strokeWidth="5" strokeLinecap="round" />}{m === 'stomp' && <path d="M -40 24 l -8 -8 M -34 18 l -4 -11 M 42 24 l 7 -9 M 36 18 l 3 -11" stroke="#b45309" strokeWidth="4.5" strokeLinecap="round" />}{m === 'roar' && <path d="M -37 -34 q -8 10 0 20 M 37 -34 q 8 10 0 20" fill="none" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />}{m === 'sleep' && <path d="M 14 -38 h 11 l -11 11 h 11 M 29 -24 h 12 l -12 13 h 12" fill="none" stroke="#4f46e5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}</g>;
  const SX = i => W / 2 + (i - (moves.length - 1) / 2) * 112, SY = 268;
  const card = (m, lit) => <g><rect x="-46" y="-44" width="96" height="96" rx="13" fill="#000" opacity="0.2" /><rect x="-48" y="-48" width="96" height="96" rx="13" fill="#fffdf5" stroke={lit ? '#1d4ed8' : '#a8b3c7'} strokeWidth={lit ? 7 : 2.5} /><rect x="-46" y="-46" width="92" height="92" rx="11" fill={Art.fill.shade} opacity="0.35" />{picture(m)}</g>;
  const option = i => { const held = drag && drag.i === i, inn = !held && put === i, p = held ? drag : inn ? { x: SX(gap), y: SY } : { x: W / 2 + (i - (tray.length - 1) / 2) * 150, y: 404 }; return <g key={i} id={'move-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>{card(tray[i], inn && show.step === gap)}</g>; };
  const now = show.step >= 0 ? strip[show.step] : null, all = tray.map((_, i) => i);
  const POSE = { stomp: 'translate(0px, 8px) scale(1.1, .88)', jump: 'translate(0px, -30px)', roar: 'scale(1.12)', sleep: 'translate(0px, 12px) rotate(-16deg) scale(1, .9)' };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="ddSpot" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff" stopOpacity="0.75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={342} window={false} wall="#7a56bd">
        <g style={{ pointerEvents: 'none' }}>{[60, 140, 220, 460, 540, 620].map((x, i) => <g key={x}><path d={`M ${x} 0 V ${26 + (i % 3) * 22}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="2" /><circle cx={x} cy={38 + (i % 3) * 22} r="13" fill={['#e0b32c', '#cf5c98', '#3fb4cc'][i % 3]} stroke={['#fff0a8', '#ffb3da', '#b5f1fc'][i % 3]} strokeWidth="1.5" /><circle cx={x} cy={38 + (i % 3) * 22} r="13" fill={Art.fill.sheen} /><rect x={x - 4} y={20 + (i % 3) * 22} width="8" height="7" rx="2" fill="#94a3b8" /><Art.Glow x={x} y={38 + (i % 3) * 22} r={34} color={['#fde047', '#f472b6', '#67e8f9'][i % 3]} /></g>)}
          <path d="M 300 0 L 190 190 H 490 L 380 0 Z" fill="#fff" opacity="0.13" /><Art.Shadow x={340} y={198} w={360} /><path d="M 170 174 V 188 A 170 26 0 0 0 510 188 V 174 Z" fill="#4a2d16" stroke="#8a5f3b" strokeWidth="1.5" /><ellipse cx="340" cy="174" rx="170" ry="26" fill="#8a5f3b" stroke="#d3a26c" strokeWidth="2" /><path d="M 226 155 L 206 192 M 284 150 L 274 199 M 340 148 V 200 M 396 150 L 406 199 M 454 155 L 474 192" stroke="#4a2d16" strokeWidth="2" opacity="0.6" /><ellipse cx="340" cy="174" rx="130" ry="18" fill="url(#ddSpot)" /><Art.Shadow x={340} y={176} w={110} />
          <rect x={SX(0) - 66} y="208" width={(moves.length - 1) * 112 + 132} height="120" rx="22" fill="#3b2a68" /><rect x={SX(0) - 66} y="208" width={(moves.length - 1) * 112 + 132} height="120" rx="22" fill={Art.fill.shade} />
          <rect x={SX(gap) - 48} y={SY - 48} width="96" height="96" rx="13" fill="#6b54a3" stroke="#fff" strokeWidth="4" strokeDasharray="10 9" />
          {moves.map((m, i) => i !== gap && <g key={i} transform={`translate(${SX(i)} ${SY})`}>{card(m, show.step === i)}</g>)}
        </g>
        <g id="dancer" onClick={dance} style={{ cursor: 'pointer' }}><rect x="270" y="20" width="140" height="170" fill="transparent" /><g transform="translate(340 112)"><g style={{ transform: now ? POSE[now] : 'none', transition: 'transform .18s ease-out' }}>{dino(now || 'rest')}</g></g></g>
        <rect id="gap" x={SX(gap) - 8} y={SY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(option)}{drag && option(drag.i)}
        <Art.Burst x={340} y={60} kind="notes" play={show.n} />
        <Art.Burst x={land.x} y={land.y} kind="dust" play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
