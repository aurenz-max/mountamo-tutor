function Display({ params, lumina }) {
  // Count the chicks (preschool, age 3): touch each one once and hear its number. The step between seeing a few at a
  // glance and making a set: one number word for each thing, none skipped and none twice. A tapped chick says its
  // number in the tutor's voice. How much the screen helps is a param:
  //   params.mark 'hop'  a counted chick hops into the nest, so only the uncounted ones are left to touch;
  //               'star' a counted chick stays and gets a star, so the child can see which are done;
  //               'none' a counted chick stays as it was, and touching it again counts it again. Counting past the
  //                      last chick is shown: they all hop up and the count starts over (wrong-try).
  // params.n: how many (1-3). params.who: 'chick' | 'duck' | 'bug' | 'fish'. params.lay: 'row' | 'scatter' | 'ring'.
  // params.tell: after counting, three hands (one, two, three fingers) come up and the child shows how many.
  // params.glow: the last chick counted keeps a glow, so "the last number tells how many" can be seen.
  const W = 680, H = 460;
  const n = Math.max(1, Math.min(3, Number(params.n) || 2));
  const PIC = { chick: '🐤', duck: '🦆', bug: '🐞', fish: '🐟' };
  const who = PIC[params.who] ? params.who : 'chick';
  const mark = ['hop', 'star', 'none'].includes(params.mark) ? params.mark : 'hop';
  const lay = ['row', 'scatter', 'ring'].includes(params.lay) ? params.lay : 'row';
  const tell = !!params.tell, glow = !!params.glow;
  const WORDS = ['', 'one', 'two', 'three', 'four'];
  const [order, setOrder] = useState([]); // the chick each number word went to, in order
  const [shake, setShake] = useState(0);
  const [hand, setHand] = useState(null);
  const missed = useRef(false);
  const count = order.length;
  const done = new Set(order).size === n && count === n;

  useEffect(() => {
    lumina.goal(done && (!tell || hand === n));
    lumina.scene({
      [`${who}s`]: n,
      numberWordsSaid: count ? WORDS.slice(1, count + 1).join(', ') : 'none yet',
      aCountedOne: mark === 'hop' ? 'hops into the nest' : mark === 'star' ? 'stays and gets a star' : 'stays as it was',
      standing: lay === 'row' ? 'in a row' : lay === 'scatter' ? 'here and there on the grass' : 'round a pond',
      ...(tell ? { hands: done ? 'three hands are up, with one, two and three fingers' : 'not up yet', handPicked: hand ? `${hand} finger${hand > 1 ? 's' : ''}` : 'none' } : {}),
    });
  }, [order, hand]);
  // The ask can be answered out loud once the counting is done: the last number said.
  useEffect(() => { if (tell) lumina.answer(n, [{ says: n + 1, because: 'counted one twice' }, ...(n > 1 ? [{ says: 1, because: 'says the number of the last one touched, not how many' }] : [])].slice(0, 2)); }, []);

  const tap = i => {
    if (done) return;
    if (mark !== 'none' && order.includes(i)) return;
    const next = [...order, i];
    lumina.say(WORDS[next.length]);
    if (next.length > n) {
      if (!missed.current) { missed.current = true; lumina.event('wrong-try', 'counted one twice'); }
      setOrder(next); setShake(s => s + 1);
      setTimeout(() => setOrder([]), 900);
      return;
    }
    setOrder(next);
  };
  const pick = k => {
    if (!done || hand === n) return;
    if (k !== n && !missed.current) { missed.current = true; lumina.event('wrong-try', `showed ${k} finger${k > 1 ? 's' : ''}`); }
    setHand(k);
  };

  // Where the chicks stand. Row: evenly spaced. Scatter: loose, no line to follow. Ring: round a pond, no end to start from.
  const SCATTER = [[160, 250], [480, 240], [330, 165]];
  const home = i => lay === 'row' ? { x: 340 + (i - (n - 1) / 2) * 170, y: 220 }
    : lay === 'scatter' ? { x: SCATTER[i][0], y: SCATTER[i][1] }
    : { x: 340 + 150 * Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n), y: 210 + 85 * Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / n) };
  const NEST = { x: 590, y: 380 };
  const spot = i => {
    const k = order.indexOf(i);
    if (mark === 'hop' && k >= 0 && count <= n) return { x: NEST.x - 46 + k * 46, y: NEST.y - 26, s: 0.62 };
    return { ...home(i), s: 1 };
  };
  const tellUp = tell && done;
  const lastOne = glow && count ? order[count - 1] : null;

  const fingers = k => <g key={k} id={'hand-' + k} onClick={() => pick(k)} style={{ cursor: 'pointer', transform: `translate(${120 + (k - 1) * 140}px, ${hand === k ? 370 : 384}px)`, transition: 'transform .25s ease-out' }}>
    <rect x="-56" y="-70" width="112" height="140" rx="22" fill={hand === k ? '#fef3c7' : '#ffffff'} stroke="#f59e0b" strokeWidth="4" />
    <g fill="#fcd9b6" stroke="#b45309" strokeWidth="2.5" strokeLinejoin="round">
      {[0, 1, 2, 3].map(f => <rect key={f} x={-30 + f * 15} y={f < k ? -52 : -14} width="13" height={f < k ? 52 : 18} rx="6.5" />)}
      <rect x="-34" y="-6" width="64" height="52" rx="18" />
      {/* the thumb folded across the palm, so only the raised fingers stand up */}
      <rect x="-26" y="14" width="46" height="14" rx="7" />
    </g>
  </g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ccSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bae6fd" /><stop offset="1" stopColor="#f0f9ff" /></linearGradient>
          <radialGradient id="ccGlow"><stop offset="0" stopColor="#fde68a" stopOpacity="0.95" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
          <style>{`.ccShake{animation:ccShake .5s ease-in-out 2}@keyframes ccShake{0%,100%{transform:translateY(0)}50%{transform:translateY(-18px)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ccSky)" />
          <path d={`M 0 130 Q 180 100 340 126 T ${W} 120 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={who === 'fish' ? '#7dd3fc' : '#a7d08c'} />
          {lay === 'ring' && <ellipse cx="340" cy="210" rx="96" ry="44" fill={who === 'fish' ? '#38bdf8' : '#93c5fd'} stroke="#0369a1" strokeWidth="3" opacity="0.8" />}
          {mark === 'hop' && <g transform={`translate(${NEST.x} ${NEST.y})`}><ellipse cy="22" rx="92" ry="14" fill="#000" opacity="0.2" /><path d="M -90 -8 Q -84 34 0 34 Q 84 34 90 -8 Z" fill="#a16207" stroke="#713f12" strokeWidth="3" /><path d="M -90 -8 Q 0 8 90 -8" fill="none" stroke="#713f12" strokeWidth="3" />{[-60, -30, 0, 30, 60].map(x => <path key={x} d={`M ${x - 12} 2 l 24 20`} stroke="#713f12" strokeWidth="2" opacity="0.6" />)}</g>}
        </g>
        <g key={shake} className={shake ? 'ccShake' : ''}>
          {Array.from({ length: n }, (_, i) => {
            const p = spot(i), touched = order.includes(i);
            return <g key={i} id={'thing-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, transition: 'transform .45s ease-in-out' }}>
              <rect x="-50" y="-50" width="100" height="100" fill="transparent" />
              {lastOne === i && <circle r="62" fill="url(#ccGlow)" style={{ pointerEvents: 'none' }} />}
              <ellipse cy="40" rx="34" ry="7" fill="#000" opacity="0.2" style={{ pointerEvents: 'none' }} />
              <text textAnchor="middle" dominantBaseline="central" fontSize="80" style={{ pointerEvents: 'none' }}>{PIC[who]}</text>
              {mark === 'star' && touched && <text x="30" y="-42" textAnchor="middle" dominantBaseline="central" fontSize="34" style={{ pointerEvents: 'none' }}>⭐</text>}
            </g>;
          })}
        </g>
        {tellUp && <g>{[1, 2, 3].map(fingers)}</g>}
      </svg>
    </Panel>
  );
}
