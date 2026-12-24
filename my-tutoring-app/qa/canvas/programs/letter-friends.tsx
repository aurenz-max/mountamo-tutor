function Display({ params, lumina }) {
  // Letter Friends: one small step at a time through letters, sounds and first words. Shared by many specs, each with
  // only a few letters (qa/canvas/programs: one program, several specs that name it).
  //
  // mode 'find': a friend stands by some signposts, each with a letter (or a word). The child hears a name or a sound in
  //   the ask and taps the signpost; the friend hops there. params.show puts the letter on a card beside the friend, so
  //   the task is to match it (meeting a letter, or a big letter's small partner). Without it a speaker button repeats what to find.
  // mode 'say': one big board holds a letter, a printed word or a picture. The child says its name, its sound or the word
  //   (lumina.answer), or drags up the shell that says it. A tap on a shell only plays it, so listening is never a choice.
  //
  // params.ask: 'name' | 'sound' | 'word': what is said. params.target: what it is about: a letter, a word, or for a
  // picture's sound the letter that spells it. params.cards (find): 2-3 letters or words on the posts.
  // params.shells (say): 2-3 things the shells say, each a letter (said as params.ask) or { name: 'm' } | { sound: 'm' } | 'word'.
  // params.told (say): the ask itself says the sound, so the child only listens for it and there is nothing to answer aloud.
  // params.of: { word, emoji, at }: a picture whose first, middle or last sound is asked; no letter is shown then.
  // Helps: params.show (find) | params.strip: the three letters before it, then the letter | params.key: { word, emoji }, a picture that
  // starts with the letter; for a word, what its picture says when tapped is a sentence with the word left out | params.slow: the picture says its word stretched | params.dots: tap each letter of the word to hear it.
  const W = 680, H = 450;
  const mode = params.mode === 'say' ? 'say' : 'find', kind = ['name', 'sound', 'word'].includes(params.ask) ? params.ask : 'name';
  const target = String(params.target || 's'), of = params.of && params.of.word ? params.of : null, key = params.key && params.key.word ? params.key : null;
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['s', 'a', 't']).slice(0, 3).map(String);
  const shells = (Array.isArray(params.shells) && params.shells.length ? params.shells : ['s', 'a', 't']).slice(0, 3);
  const place = Art.places.includes(params.place) ? params.place : 'meadow', friend = params.friend || 'frog';
  const low = s => String(s).toLowerCase();
  const say = v => { if (v && typeof v === 'object') lumina.say(v); else if (kind === 'word') lumina.say(low(v)); else lumina.say(kind === 'sound' ? { sound: low(v) } : { name: low(v) }); };
  const keyOf = v => (v && typeof v === 'object' ? (v.name ? 'name ' + low(v.name) : 'sound ' + low(v.sound)) : kind + ' ' + low(v));
  const want = kind + ' ' + low(target);

  const [at, setAt] = useState(null);       // find: the post the friend is at. say: the shell on the board
  const [hops, setHops] = useState(0);
  const [tap, setTap] = useState({ id: null, n: 0 });
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    if (params.told) return;
    if (of) lumina.answer({ sound: low(target), of: low(of.word), ...(of.at === 'last' || of.at === 'middle' ? { at: of.at } : {}) });
    else if (mode === 'say') lumina.answer(kind === 'word' ? { read: low(target) } : { [kind]: low(target) });
  }, []);
  useEffect(() => {
    if (mode === 'find') {
      lumina.goal(at !== null && low(cards[at]) === low(target));
      lumina.scene({ onTheSignposts: cards, ...(params.show ? { onTheFriendsCard: String(params.show) } : {}), friendIsAt: at === null ? 'the start' : `the sign with ${cards[at]}` });
    } else {
      lumina.goal(at !== null && keyOf(shells[at]) === want);
      lumina.scene({ ...(of ? { pictureOnTheBoard: of.word, soundAskedFor: of.at || 'first' } : { onTheBoard: target }), shellOnTheBoard: at === null ? 'none' : ['pink shell', 'blue shell', 'yellow shell'][at],
        ...(key ? { helpPicture: key.word } : {}), ...(params.strip ? { alphabetStrip: 'the letters just before this one, then this one' } : {}), ...(params.dots ? { soundDots: 'under each letter' } : {}) });
    }
  }, [at]);

  const poke = id => setTap(t => ({ id, n: t.n + 1 }));
  const hop = id => (tap.id === id ? tap.n : 0);
  // Capital I with its bars and small l with its tail: in many fonts the two are the same bare line.
  const glyph = (s, size, fill) => {
    const c = fill || '#1e293b', w = size * 0.13, h = size * 0.36;
    if (/^\S \S$/.test(s)) return <>{[0, 2].map(k => <g key={k} transform={`translate(${(k - 1) * size * 0.36} 0)`}>{glyph(s[k], size, fill)}</g>)}</>;
    if (s === 'I') return <path d={`M ${-size * 0.2} ${-h} H ${size * 0.2} M 0 ${-h} V ${h} M ${-size * 0.2} ${h} H ${size * 0.2}`} stroke={c} strokeWidth={w} fill="none" style={{ pointerEvents: 'none' }} />;
    if (s === 'l') return <path d={`M ${-size * 0.05} ${-h - size * 0.04} V ${h - size * 0.14} Q ${-size * 0.05} ${h} ${size * 0.13} ${h - size * 0.03}`} stroke={c} strokeWidth={w} fill="none" style={{ pointerEvents: 'none' }} />;
    return print(s, size, c);
  };
  const print = (s, size, fill) => <text y={size * 0.03} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="700" fontFamily="Andika, 'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill={fill || '#1e293b'} style={{ pointerEvents: 'none' }}>{s}</text>;
  // A snow house: a dome of cut blocks, rows bent round it, and an arched way in.
  const igloo = size => <g transform={`scale(${size / 100})`} strokeLinejoin="round" strokeLinecap="round" style={{ pointerEvents: 'none' }}>
    <ellipse cy="37" rx="56" ry="7" fill="#bfdbfe" />
    {['#e0f2fe', Art.fill.sheen, Art.fill.shade].map(f => <path key={f} d="M -50 36 C -50 -54 50 -54 50 36 Q 0 44 -50 36 Z" fill={f} />)}
    <path d="M -47 12 Q 0 22 47 12 M -36 -13 Q 0 -5 36 -13 M -13 -30 L -15 -9 M 12 -30 L 14 -9 M -29 -11 L -34 14 M -4 -7 V 17 M 25 -11 L 30 15 M -42 14 L -44 36 M 42 14 L 44 36" fill="none" stroke="#7da7cf" strokeWidth="2.6" />
    <path d="M -50 36 C -50 -54 50 -54 50 36 Q 0 44 -50 36 Z" fill="none" stroke="#93c5fd" strokeWidth="2.5" />
    <path d="M -26 41 V 20 C -26 -8 26 -8 26 20 V 41 Z" fill="#f0f9ff" stroke="#7da7cf" strokeWidth="2.6" /><path d="M -16 41 V 22 C -16 3 16 3 16 22 V 41 Z" fill="#1e3a5f" />
  </g>;
  // The button that says it again: a plain speaker.
  const speaker = <g fill="none" stroke="#0369a1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}><path d="M -28 -10 H -15 L 2 -25 V 25 L -15 10 H -28 Z" fill="#0369a1" /><path d="M 14 -13 Q 23 0 14 13 M 25 -23 Q 41 0 25 23" /></g>;
  const art = (e, size) => e === 'igloo' ? igloo(size) : <Drawn y="0" textAnchor="middle" dominantBaseline="central" fontSize={size} style={{ pointerEvents: 'none' }}>{e}</Drawn>;
  const solid = (el, fill) => <>{React.cloneElement(el, { fill })}{React.cloneElement(el, { fill: Art.fill.shade, stroke: 'none', style: { pointerEvents: 'none' } })}</>;

  // ── find ──
  const n = cards.length, px = i => (n === 2 ? 330 + i * 200 : 286 + i * 148), long = kind === 'word' ? Math.max(...cards.map(c => c.length)) : 1;
  const signSize = kind === 'word' ? Math.min(54, 150 / long) : 84;
  const go = i => { setAt(i); setHops(h => h + 1); playSound('boing'); };
  const findView = () => <>
    {cards.map((c, i) => <g key={i} id={'post-' + i} onClick={() => go(i)} style={{ cursor: 'pointer' }} transform={`translate(${px(i)} 0)`}>
      <Art.Shadow x={0} y={352} w={70} />
      <rect x="-9" y="210" width="18" height="142" rx="5" fill="#8a5a2b" /><rect x="-9" y="210" width="18" height="142" rx="5" fill={Art.fill.cylinder} />
      <Art.Bounce play={at === i ? hops : 0} kind="wobble">
        <g transform="translate(0 148)">
          {solid(<rect x="-66" y="-66" width="132" height="132" rx="18" stroke="#8a5a2b" strokeWidth="6" />, '#fff7e0')}
          {glyph(c, signSize)}
        </g>
      </Art.Bounce>
    </g>)}
    {params.show ? <g transform="translate(110 118)" style={{ pointerEvents: 'none' }}>
      <path d="M -30 62 L -14 92 L 6 62 Z" fill="#fff" />
      <rect x="-72" y="-72" width="144" height="138" rx="26" fill="#fff" stroke="#38bdf8" strokeWidth="5" />
      {glyph(String(params.show), String(params.show).length > 1 ? Math.min(64, 190 / String(params.show).length) : 92, '#0369a1')}
    </g> : <g id="hear" onClick={() => { poke('hear'); say(target); }} style={{ cursor: 'pointer' }} transform="translate(110 118)">
      <path d="M -30 62 L -14 92 L 6 62 Z" fill="#fff" />
      <rect x="-60" y="-56" width="120" height="120" rx="26" fill="#fff" stroke="#38bdf8" strokeWidth="5" />
      <Art.Bounce play={hop('hear')} kind="hop">{speaker}</Art.Bounce>
    </g>}
    <g style={{ pointerEvents: 'none', transform: `translate(${at === null ? 110 : px(at)}px, 0px)`, transition: 'transform .5s cubic-bezier(.3,.9,.4,1)' }}>
      <Art.Shadow x={0} y={428} w={84} />
      <Buddy kind={friend} x={0} y={426} size={0.72} mood="happy" act={hops ? 'jump' : null} actKey={hops} />
    </g>
  </>;

  // ── say ──
  const sx = i => 340 + (i - (shells.length - 1) / 2) * 176, SY = 384, COL = ['#f472b6', '#38bdf8', '#fbbf24'];
  const BX = 340, BY = 158, word = kind === 'word' ? target : null;
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 14) { poke('shell-' + i); say(shells[i]); return; }
    if (p.y < 312) { setAt(i); setHops(h => h + 1); playSound('pop'); } else if (at === i) setAt(null);
  };
  const shellArt = i => <Art.Bounce play={hop('shell-' + i)} kind="wobble">
    {solid(<path d="M 0 40 C -22 40 -26 30 -30 22 C -62 10 -62 -40 -30 -46 C -18 -62 18 -62 30 -46 C 62 -40 62 10 30 22 C 26 30 22 40 0 40 Z" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />, COL[i])}
    {[-32, -17, 0, 17, 32].map(a => <path key={a} d={`M 0 32 Q ${a * 0.7} -4 ${a * 1.15} ${-42 + Math.abs(a) * 0.35}`} fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="3.5" strokeLinecap="round" />)}
    {tap.id === 'shell-' + i && <g key={tap.n}><Art.Burst x={0} y={-50} kind="notes" play={tap.n} /></g>}
  </Art.Bounce>;
  const letters = word ? word.split('') : [], step = params.dots && letters.length === 2 ? 80 : Math.min(56, 230 / Math.max(1, letters.length));
  const sayView = () => <>
    <g transform={`translate(${BX} ${BY})`}>
      <path d="M -96 118 L -112 196 M 96 118 L 112 196" stroke="#8a5a2b" strokeWidth="12" strokeLinecap="round" />
      <g id="board" onClick={() => { if (of) { poke('board'); if (params.slow) lumina.say({ slow: low(of.word) }); else lumina.say(of.word); } }} style={{ cursor: of ? 'pointer' : 'default' }}>
        {solid(<rect x="-140" y="-128" width="280" height="250" rx="24" stroke="#8a5a2b" strokeWidth="8" />, '#fff7e0')}
        {!word && !of && <g transform="translate(0 -22)">{glyph(target, 160)}</g>}
        {of && <Art.Bounce play={hop('board')} kind="hop"><g transform="translate(0 -20)">{art(of.emoji, 160)}</g></Art.Bounce>}
      </g>
      {word && <g transform="translate(0 -26)">{letters.map((l, i) => <g key={i} transform={`translate(${(i - (letters.length - 1) / 2) * step} 0)`}>
        {glyph(l, Math.min(84, step * 1.5))}
        {params.dots && <g id={'dot-' + i} onClick={() => { poke('dot-' + i); lumina.say({ sound: low(l) }); }} style={{ cursor: 'pointer' }}>
          <rect x={-step / 2} y="-56" width={step} height="130" fill="transparent" /><Art.Bounce play={hop('dot-' + i)} kind="hop"><circle cy="66" r="11" fill="#6366f1" /></Art.Bounce></g>}
      </g>)}</g>}
      {of && params.slow && <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map(k => { const on = k === (of.at === 'last' ? 2 : of.at === 'middle' ? 1 : 0); return <circle key={k} cx={(k - 1) * 40} cy="66" r={on ? 14 : 9} fill={on ? '#6366f1' : '#cbd5e1'} />; })}<Drawn x="-102" y="-94" textAnchor="middle" dominantBaseline="central" fontSize="50">🐌</Drawn></g>}
      {/* the place a shell goes */}
      <g transform="translate(0 122)" style={{ pointerEvents: 'none' }}><ellipse rx="74" ry="26" fill="#e7c08a" stroke="#8a5a2b" strokeWidth="4" strokeDasharray={at === null ? '9 8' : 'none'} /></g>
    </g>
    {key && <g id="key" onClick={() => { poke('key'); lumina.say(key.word); }} style={{ cursor: 'pointer' }} transform="translate(96 150)">
      <circle r="66" fill="#fff" stroke="#6366f1" strokeWidth="5" /><Art.Bounce play={hop('key')} kind="hop">{art(key.emoji, 92)}</Art.Bounce></g>}
    {params.strip && (() => { const up = target === target.toUpperCase(), all = 'abcdefghijklmnopqrstuvwxyz', k = all.indexOf(low(target)), run = all.slice(Math.max(0, k - 3), k + 1).split(''); return <g style={{ pointerEvents: 'none' }} transform="translate(98 150)">
      <rect x="-90" y="-40" width="180" height="80" rx="18" fill="#312e81" />{run.map((l, i) => <g key={l} transform={`translate(${(i - (run.length - 1) / 2) * 42} 0)`}>{glyph(up ? l.toUpperCase() : l, i === run.length - 1 ? 52 : 38, i === run.length - 1 ? '#fde047' : '#e0e7ff')}</g>)}</g>; })()}
    {shells.map((_, i) => { const held = drag && drag.i === i, on = at === i, p = held ? drag : on ? { x: BX, y: BY + 112 } : { x: sx(i), y: SY }; return (
      <g key={i} id={'shell-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : 1})`, transition: held ? 'none' : 'transform .3s cubic-bezier(.4,1.4,.6,1)' }}>
        <rect x="-62" y="-62" width="124" height="112" fill="transparent" />{!held && !on && <Art.Shadow x={0} y={44} w={96} />}{shellArt(i)}
      </g>); }).sort((a, b) => (drag ? (Number(a.key) === drag.i ? 1 : 0) - (Number(b.key) === drag.i ? 1 : 0) : 0))}
  </>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={place} ground={mode === 'say' ? 290 : 312} decor={false} life={false} sun={{ x: 640, y: 40 }}>
          {mode === 'find' ? findView() : sayView()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
