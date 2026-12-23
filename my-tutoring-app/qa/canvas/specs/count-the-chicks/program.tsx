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
  // It stands in the kit's Art.Scene farm (no butterflies or birds to count by mistake); every touch makes the touched
  // one hop in a puff of dust, the same for a right or a wrong touch; a tapped hand squashes, whichever it is.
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
  const [picks, setPicks] = useState({});
  const [taps, setTaps] = useState({ n: 0, by: {} }); // touches of each one, for its hop and puff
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
    setTaps(t => ({ n: t.n + 1, by: { ...t.by, [i]: (t.by[i] || 0) + 1 }, last: i }));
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
    setHand(k); setPicks(p => ({ ...p, [k]: (p[k] || 0) + 1 }));
  };

  // Where the chicks stand. Row: evenly spaced. Scatter: loose, no line to follow. Ring: round a pond, no end to start from.
  const SCATTER = [[160, 250], [480, 240], [330, 165]];
  const home = i => lay === 'row' ? { x: 340 + (i - (n - 1) / 2) * 170, y: 220 }
    : lay === 'scatter' ? { x: SCATTER[i][0], y: SCATTER[i][1] }
    : { x: 340 + 150 * Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n), y: 210 + 85 * Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / n) };
  const NEST = { x: 590, y: 380 };
  const spot = i => {
    const k = order.indexOf(i);
    if (mark === 'hop' && k >= 0 && count <= n) return { x: NEST.x - 60 + k * 46, y: NEST.y - 13, s: 0.62 };
    return { ...home(i), s: 1 };
  };
  const tellUp = tell && done;
  const lastOne = glow && count ? order[count - 1] : null;

  const fingers = k => <g key={k} id={'hand-' + k} onClick={() => pick(k)} style={{ cursor: 'pointer', transform: `translate(${120 + (k - 1) * 140}px, ${hand === k ? 370 : 384}px)`, transition: 'transform .25s ease-out' }}>
    <Art.Shadow x={0} y={72} w={104} h={6} />
    <Art.Bounce play={picks[k] || 0} kind="squash">
    <rect x="-56" y="-70" width="112" height="140" rx="22" fill={hand === k ? '#fef3c7' : '#ffffff'} stroke="#f59e0b" strokeWidth="4" />
    <g fill="#fcd9b6" stroke="#b45309" strokeWidth="2.5" strokeLinejoin="round">
      {[0, 1, 2, 3].map(f => <rect key={f} x={-30 + f * 15} y={f < k ? -52 : -14} width="13" height={f < k ? 52 : 18} rx="6.5" />)}
      <rect x="-34" y="-6" width="64" height="52" rx="18" />
      {/* the thumb folded across the palm, so only the raised fingers stand up */}
      <rect x="-26" y="14" width="46" height="14" rx="7" />
    </g>
    </Art.Bounce>
  </g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="ccGlow"><stop offset="0" stopColor="#fde68a" stopOpacity="0.95" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
          <clipPath id="ccWall"><path d={`M ${NEST.x - 104} ${NEST.y - 14} Q ${NEST.x - 14} ${NEST.y + 34} ${NEST.x + 76} ${NEST.y - 14} V ${NEST.y + 50} H ${NEST.x - 104} Z`} /></clipPath>
          <style>{`.ccShake{animation:ccShake .5s ease-in-out 2}@keyframes ccShake{0%,100%{transform:translateY(0)}50%{transform:translateY(-18px)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="farm" ground={128} life={false} clouds={2} sun={{ x: 610, y: 52 }}>
        <g style={{ pointerEvents: 'none' }}>
          {who === 'fish' && <path d={`M 0 136 Q 180 110 340 132 T ${W} 128 V ${H} H 0 Z`} fill={Art.fill.water} opacity="0.85" />}
          {lay === 'ring' && <g><ellipse cx="340" cy="213" rx="104" ry="50" fill="#d9b98a" /><ellipse cx="340" cy="213" rx="104" ry="50" fill={Art.fill.shade} /><ellipse cx="340" cy="210" rx="95" ry="43" fill="#0b5f92" /><ellipse cx="340" cy="213" rx="94" ry="41" fill={Art.fill.water} /><ellipse cx="314" cy="198" rx="46" ry="9" fill="#fff" opacity="0.35" /></g>}

          {mark === 'hop' && <g><Art.Shadow x={NEST.x} y={NEST.y + 32} w={176} h={10} /><Art.Prop kind="nest" x={NEST.x - 14} y={NEST.y + 38} w={178} /></g>}

        </g>
        <g key={shake} className={shake ? 'ccShake' : ''}>
          {Array.from({ length: n }, (_, i) => {
            const p = spot(i), touched = order.includes(i);
            return <g key={i} id={'thing-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, transition: 'transform .45s ease-in-out' }}>
              <rect x="-50" y="-50" width="100" height="100" fill="transparent" />
              {lastOne === i && <circle r="62" fill="url(#ccGlow)" style={{ pointerEvents: 'none' }} />}
              <Art.Shadow x={0} y={40} w={70} h={6} />
              <Art.Bounce play={taps.by[i] || 0} kind="hop"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="80" style={{ pointerEvents: 'none' }}>{PIC[who]}</Drawn></Art.Bounce>
              {mark === 'star' && touched && <Drawn x="30" y="-42" textAnchor="middle" dominantBaseline="central" fontSize="34" style={{ pointerEvents: 'none' }}>⭐</Drawn>}
            </g>;
          })}
        </g>
        {/* the near wall of the nest again, over the feet of the ones inside it */}
        {mark === 'hop' && <g clipPath="url(#ccWall)" style={{ pointerEvents: 'none' }}><Art.Prop kind="nest" x={NEST.x - 14} y={NEST.y + 38} w={178} /></g>}
        {taps.n > 0 && <Art.Burst x={home(taps.last).x} y={home(taps.last).y + 40} kind="dust" play={taps.n} />}
        {tellUp && <g>{[1, 2, 3].map(fingers)}</g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
