function Display({ params, lumina }) {
  // Rhyme Time: words that end the same, in three small steps, each its own spec.
  // mode 'same': two pictures sit on a swing. Do they rhyme? Bunny nods for yes, Bear shakes his head for no.
  // mode 'finish': a silly line loses its last word. Drag up the picture that rhymes. A tap on a picture says its name.
  // mode 'odd': three balloons carry pictures; let go of the one that does not rhyme with the other two.
  // params.pics: [[name, emoji], ...]: same 2, finish 3, odd 3. params.word: the answer (finish, odd). params.rhyme: true or
  // false (same). params.line: [name, emoji] the picture whose word must be rhymed (finish).
  // params.wrong: [{ says, because }] | params.choices (odd): the words the ask says. params.ends: a help. The end of the word is said by Owl when tapped, such as 'at'.
  const W = 680, H = 450, mode = ['same', 'finish', 'odd'].includes(params.mode) ? params.mode : 'same';
  const pics = (Array.isArray(params.pics) && params.pics.length ? params.pics : [['cat', '🐱'], ['hat', '🎩']]).slice(0, 3), word = params.word ? String(params.word) : null;
  const line = params.line || ['cat', '🐱'], ends = params.ends ? String(params.ends) : null;
  const [pick, setPick] = useState(null), [tap, setTap] = useState({ id: null, n: 0 }), [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  useEffect(() => { if (mode === 'same') lumina.answer(params.rhyme ? 'yes' : 'no', [], ['yes', 'no']); else if (params.choices) lumina.answer(word, [], params.choices); else lumina.answer(word, params.wrong || []); }, []);
  useEffect(() => {
    lumina.goal(pick !== null && (mode === 'same' ? pick === (params.rhyme ? 'yes' : 'no') : pics[pick][0] === word));
    lumina.scene(mode === 'same' ? { pictures: pics.map(p => p[0]), friendTapped: pick === null ? 'nobody' : pick === 'yes' ? 'Bunny, who nods' : 'Bear, who shakes his head' }
      : mode === 'finish' ? { pictureInTheLine: line[0], picturesBelow: pics.map(p => p[0]), inTheGap: pick === null ? 'nothing' : pics[pick][0] }
      : { balloons: pics.map(p => p[0]), letGo: pick === null ? 'none' : pics[pick][0] });
  }, [pick]);
  const poke = id => setTap(t => ({ id, n: t.n + 1 })), hop = id => (tap.id === id ? tap.n : 0);
  // A picture is Lumina's own drawing of the emoji. The pan emoji holds an egg, so a pan is drawn by name, empty.
  const NAMED = { '🍳': 'pan' };
  const art = (e, size) => <Drawn thing={NAMED[e]} y="0" textAnchor="middle" dominantBaseline="central" fontSize={size} style={{ pointerEvents: 'none' }}>{e}</Drawn>;
  const hear = (id, w) => { poke(id); lumina.say(w); };
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 14) { hear('pic-' + i, pics[i][0]); return; }
    if (p.y < 268) { setPick(i); playSound('pop'); } else if (pick === i) setPick(null);
  };
  const card = (e, size, held) => <><rect x="-62" y="-62" width="124" height="124" rx="22" fill="#fff7e0" stroke={held ? '#0891b2' : '#8a5a2b'} strokeWidth={held ? 9 : 5} /><rect x="-62" y="-62" width="124" height="124" rx="22" fill={Art.fill.shade} />{art(e, size)}</>;
  const owl = ends && <g id="owl" onClick={() => hear('owl', ends)} style={{ cursor: 'pointer' }} transform={mode === 'same' ? 'translate(340 360)' : mode === 'odd' ? 'translate(632 48) scale(0.8)' : 'translate(610 90)'}><circle r="50" fill="#fff" fillOpacity="0.9" stroke="#6366f1" strokeWidth="5" /><Art.Bounce play={hop('owl')} kind="hop">{art('🦉', 66)}</Art.Bounce></g>;

  const same = () => <>
    <g style={{ pointerEvents: 'none' }}><path d="M 150 24 H 530 M 170 24 L 130 250 M 510 24 L 550 250" stroke="#8a5a2b" strokeWidth="13" strokeLinecap="round" fill="none" />
      {[270, 410].map(x => <path key={x} d={`M ${x - 40} 24 V 100 M ${x + 40} 24 V 100`} stroke="#cbd5e1" strokeWidth="5" />)}</g>
    {pics.slice(0, 2).map((p, i) => <g key={i} id={'pic-' + i} onClick={() => hear('pic-' + i, p[0])} style={{ cursor: 'pointer' }} transform={`translate(${270 + i * 140} 154)`}><Art.Bounce play={hop('pic-' + i)} kind="hop">{card(p[1], 84)}</Art.Bounce></g>)}
    {[['yes', 'bunny', 130], ['no', 'bear', 550]].map(([id, kind, x]) => <g key={id} id={'friend-' + id} onClick={() => { setPick(id); poke('friend-' + id); }} style={{ cursor: 'pointer' }}>
      <Art.Shadow x={x} y={430} w={110} /><rect x={x - 80} y="236" width="160" height="200" fill="transparent" />
      {pick === id && <ellipse cx={x} cy="432" rx="84" ry="14" fill="none" stroke="#0891b2" strokeWidth="6" />}
      <Buddy kind={kind} x={x} y={430} size={0.95} mood="calm" act={tap.id === 'friend-' + id ? (id === 'yes' ? 'nod' : 'shake') : null} actKey={tap.n} />
      <g transform={`translate(${x + (id === 'yes' ? 88 : -88)} 262)`} style={{ pointerEvents: 'none' }}><circle r="30" fill="#fff" stroke="#64748b" strokeWidth="3.5" />{id === 'yes' ? <path d="M 0 -15 V 15 M -9 6 L 0 16 L 9 6 M -9 -6 L 0 -16 L 9 -6" stroke="#334155" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M -15 0 H 15 M 6 -9 L 16 0 L 6 9 M -6 -9 L -16 0 L -6 9" stroke="#334155" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}</g>
    </g>)}
  </>;
  const finish = () => <>
    <g transform="translate(300 140)"><rect x="-230" y="-104" width="460" height="208" rx="34" fill="#fff" stroke="#38bdf8" strokeWidth="6" style={{ pointerEvents: 'none' }} />
      <g id="line" onClick={() => hear('line', line[0])} style={{ cursor: 'pointer' }} transform="translate(-116 0)"><circle r="76" fill="#e0f2fe" /><Art.Bounce play={hop('line')} kind="hop">{art(line[1], 122)}</Art.Bounce></g>
      <path d="M -24 0 H 14 M 4 -11 L 17 0 L 4 11" stroke="#38bdf8" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />
      <rect id="gap" onClick={() => { const i = Number(String(tap.id).split('pic-')[1]); if (pics[i]) { setPick(i); playSound('pop'); } }} style={{ cursor: 'pointer' }} x="46" y="-72" width="144" height="144" rx="24" fill="#f8fafc" stroke="#64748b" strokeWidth="4" strokeDasharray="10 8" /></g>
    {pics.map((p, i) => { const held = drag && drag.i === i, q = held ? drag : pick === i ? { x: 418, y: 140 } : { x: 340 + (i - (pics.length - 1) / 2) * 180, y: 364 }; return <g key={i} id={'pic-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px) scale(${held ? 1.07 : 1})`, transition: held ? 'none' : 'transform .3s cubic-bezier(.4,1.4,.6,1)' }}><Art.Bounce play={hop('pic-' + i)} kind="wobble">{card(p[1], 84, tap.id === 'pic-' + i && pick !== i)}</Art.Bounce></g>; })}
  </>;
  const odd = () => pics.map((p, i) => { const x = 140 + i * 200, away = pick === i, c = ['#f87171', '#fbbf24', '#a78bfa'][i]; return <g key={i} id={'balloon-' + i} onClick={() => { setPick(i); hear('balloon-' + i, p[0]); }} style={{ cursor: 'pointer', transform: `translate(${x}px, ${away ? 118 : 190}px)`, transition: 'transform .8s ease-out' }}>
    <path d={`M 0 104 Q ${away ? 26 : 0} 150 ${away ? -14 : 0} ${away ? 190 : 206}`} stroke="#cbd5e1" strokeWidth="3.5" fill="none" style={{ pointerEvents: 'none' }} />
    <Art.Float amp={5} s={3 + i * 0.4}><path d="M -10 100 L 0 86 L 10 100 Z" fill={c} /><ellipse rx="80" ry="92" fill={c} /><ellipse rx="80" ry="92" fill={Art.fill.sheen} /><circle r="56" fill="#fffdf5" opacity="0.92" />{art(p[1], 80)}</Art.Float>
  </g>; });

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={Art.places.includes(params.place) ? params.place : 'park'} ground={mode === 'odd' ? 330 : 270} decor={false} life={false} sun={{ x: 646, y: 36 }}>
          {mode === 'odd' && <g style={{ pointerEvents: 'none' }}><Art.Shadow x={340} y={408} w={480} /><rect x="110" y="392" width="460" height="16" rx="8" fill="#8a5a2b" /><rect x="110" y="392" width="460" height="16" rx="8" fill={Art.fill.cylinder} />{[150, 530].map(x => <rect key={x} x={x - 8} y="400" width="16" height="36" rx="4" fill="#6b3f1a" />)}</g>}
          {mode === 'same' ? same() : mode === 'finish' ? finish() : odd()}
          {owl}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
