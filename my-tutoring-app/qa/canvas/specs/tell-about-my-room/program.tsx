function Display({ params, lumina }) {
  // Tell about my room: the child furnishes an empty room from a tray (a bed, a box, a chair; a cat, a ball, a teddy).
  // Tap a thing, then a spot on the floor, or the top of a bed or chair, the space under it, or inside the box. Then a
  // dashed ring shows on the things the question is about, and the child taps the word for how they sit (in, on, under,
  // beside, between). Later problems print sentences about the room instead, and the child moves things until they hold.
  // params.tray: the things. params.start: { thing: spot number | 'sub:big' } things already placed.
  // params.ring: [thing, other] or [thing, one side, other side] the word is about. params.sentences: [{ text, a, rel, b }].
  // Nothing shows whether a word or a sentence is true: the lesson's Check does that.
  const BIG = { bed: { e: 'bed', subs: ['on', 'under'] }, chair: { e: 'chair', subs: ['on', 'under'] }, box: { e: 'box', subs: ['in'] } };
  const SMALL = { cat: '🐱', ball: '⚽', teddy: '🧸', shoe: '👟' };
  const tray = (Array.isArray(params.tray) && params.tray.length ? params.tray : ['bed', 'cat', 'ball']).filter(k => BIG[k] || SMALL[k]);
  const ring = Array.isArray(params.ring) ? params.ring.filter(k => tray.includes(k)) : [];
  const sentences = Array.isArray(params.sentences) ? params.sentences : [];
  const WORDS = ['in', 'on', 'under', 'beside', 'between'];
  const start = params.start && typeof params.start === 'object' ? params.start : {};

  const parse = v => (typeof v === 'number' ? { spot: v } : typeof v === 'string' && v.includes(':') ? { sub: v.split(':')[0], of: v.split(':')[1] } : null);
  const [place, setPlace] = useState(() => Object.fromEntries(tray.map(k => [k, parse(start[k])])));
  const [word, setWord] = useState(null);
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = k => { picked.current = k; setPick(k); };

  const spotOf = k => { const p = place[k]; return p && p.spot !== undefined ? p.spot : null; };
  const rel = (a, b) => {
    const A = place[a], B = place[b];
    if (!A || !B) return null;
    if (A.of === b) return A.sub;
    if (A.spot !== undefined && B.spot !== undefined && Math.abs(A.spot - B.spot) === 1) return 'beside';
    return null;
  };
  const relation = () => {
    if (ring.length === 3) { const i = spotOf(ring[0]), j = spotOf(ring[1]), k = spotOf(ring[2]); return i !== null && j !== null && k !== null && Math.abs(i - j) === 1 && Math.abs(i - k) === 1 && j !== k ? 'between' : null; }
    return ring.length === 2 ? rel(ring[0], ring[1]) : null;
  };
  const ringShown = ring.length > 0 && ring.every(k => place[k]);
  const now = relation();
  const canSay = ringShown; // the words light once the ringed things are placed, whatever their relation, so lighting is never feedback
  const goalMet = sentences.length ? sentences.every(s => rel(s.a, s.b) === s.rel) : !!now && word === now;

  const where = k => { const p = place[k]; return !p ? 'in the tray' : p.spot !== undefined ? `on the floor, spot ${p.spot + 1} of 6` : `${p.sub} the ${p.of}`; };
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      room: tray.map(k => `${k}: ${where(k)}`).join('; '),
      ...(sentences.length ? { sentences: sentences.map(s => s.text).join(' ') } : { ringedThings: ringShown ? ring.join(', ') : 'not yet (place them first)', wordTapped: word || 'none' }),
    });
  }, [place, word, goalMet]);

  const tapThing = k => choose(picked.current === k ? null : k);
  const toSpot = i => {
    const k = picked.current; if (!k) return;
    if (tray.some(x => x !== k && spotOf(x) === i)) return;
    setPlace(P => ({ ...P, [k]: { spot: i } })); choose(null);
  };
  const toSub = (sub, of) => {
    const k = picked.current; if (!k || BIG[k] || k === of) return;
    setPlace(P => ({ ...P, [k]: { sub, of } })); choose(null);
  };
  const toTray = () => {
    const k = picked.current; if (!k) return;
    setPlace(P => { const Q = { ...P, [k]: null }; for (const x of tray) if (Q[x] && Q[x].of === k) Q[x] = null; return Q; });
    choose(null);
  };

  const W = 680, TEXT_H = sentences.length ? 34 * sentences.length + 16 : 0;
  const RY = 14 + (TEXT_H ? TEXT_H + 12 : 0), RH = 250, FLOOR = RY + RH - 30;
  const SPOTS = 6, SW = 100, SX = i => (W - SPOTS * SW) / 2 + i * SW;
  const WORD_Y = RY + RH + 14, WORD_H = sentences.length ? 0 : 54;
  const TRAY_Y = WORD_Y + (WORD_H ? WORD_H + 14 : 0), TRAY_H = 92;
  const H = TRAY_Y + TRAY_H + 12;
  const subBox = (sub, big) => {
    const x = SX(spotOf(big));
    if (big === 'bed') return sub === 'on' ? { x: x + 18, y: FLOOR - 128, w: 64, h: 46 } : { x: x + 16, y: FLOOR - 48, w: 68, h: 46 };
    if (big === 'chair') return sub === 'on' ? { x: x + 30, y: FLOOR - 110, w: 56, h: 46 } : { x: x + 26, y: FLOOR - 46, w: 60, h: 44 };
    return { x: x + 14, y: FLOOR - 72, w: 72, h: 70 };
  };
  const centreOf = k => {
    const p = place[k];
    if (!p) return null;
    if (p.spot !== undefined) return [SX(p.spot) + SW / 2, BIG[k] ? FLOOR - 60 : FLOOR - 26];
    if (spotOf(p.of) === null) return null;
    const b = subBox(p.sub, p.of), sibs = tray.filter(x => place[x] && place[x].of === p.of && place[x].sub === p.sub), n = sibs.indexOf(k);
    return [b.x + b.w / 2 + (sibs.length > 1 ? (n - (sibs.length - 1) / 2) * 26 : 0), b.y + b.h / 2 - (p.sub === 'in' ? 18 : 0)];
  };
  const drawBig = (k, x) => {
    const on = pick === k;
    const stroke = on ? '#22d3ee' : '#0f172a';
    if (k === 'bed') return <g>
      <rect x={x + 6} y={FLOOR - 50} width="8" height="50" fill="#78350f" /><rect x={x + 86} y={FLOOR - 50} width="8" height="50" fill="#78350f" />
      <rect x={x + 2} y={FLOOR - 82} width="96" height="32" rx="6" fill="#2563eb" stroke={stroke} strokeWidth="3" />
      <rect x={x + 4} y={FLOOR - 104} width="10" height="54" fill="#78350f" />
      <rect x={x + 16} y={FLOOR - 92} width="26" height="12" rx="5" fill="#f8fafc" />
    </g>;
    if (k === 'chair') return <g>
      <rect x={x + 28} y={FLOOR - 62} width="62" height="12" fill="#b45309" stroke={stroke} strokeWidth="3" />
      <rect x={x + 28} y={FLOOR - 132} width="10" height="82" fill="#b45309" />
      <rect x={x + 30} y={FLOOR - 50} width="7" height="50" fill="#92400e" /><rect x={x + 82} y={FLOOR - 50} width="7" height="50" fill="#92400e" />
    </g>;
    return <g>
      <rect x={x + 10} y={FLOOR - 74} width="80" height="74" fill="#a16207" stroke={stroke} strokeWidth="3" />
      <rect x={x + 14} y={FLOOR - 74} width="72" height="12" fill="#713f12" />
      <path d={`M${x + 10} ${FLOOR - 74} l-12 -16 M${x + 90} ${FLOOR - 74} l12 -16`} stroke="#d97706" strokeWidth="4" />
    </g>;
  };
  const trayList = tray.filter(k => !place[k]);
  const trayX = j => W / 2 + (j - (trayList.length - 1) / 2) * 96;
  const smallPicked = pick && SMALL[pick];

  return (
    <Panel title="Tell About My Room" caption="Tap a thing, then a place in the room. Tap the tray to put a thing back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {TEXT_H > 0 && <g><rect x="20" y="14" width={W - 40} height={TEXT_H} rx="12" fill="#f8fafc" />
          {sentences.map((s, i) => <text key={i} x={W / 2} y={14 + 25 + i * 34} textAnchor="middle" dominantBaseline="central" fontSize="22" fill="#0f172a">{s.text}</text>)}</g>}
        <rect x="20" y={RY} width={W - 40} height={RH} rx="12" fill="#3b2f4a" />
        <rect x="20" y={FLOOR} width={W - 40} height={RY + RH - FLOOR} fill="#7c5a3a" />
        {Array.from({ length: SPOTS }, (_, i) => <rect key={i} id={'spot-' + i} x={SX(i) + 4} y={FLOOR - 140} width={SW - 8} height="140" fill="transparent" stroke={pick && !tray.some(x => x !== pick && spotOf(x) === i) ? '#22d3ee' : 'none'} strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 5" onClick={() => toSpot(i)} style={{ cursor: pick ? 'pointer' : 'default' }} />)}
        {tray.filter(k => BIG[k] && spotOf(k) !== null).map(k => <g key={k} onClick={() => tapThing(k)}>
          <rect style={{ cursor: 'pointer' }} id={'thing-' + k} x={SX(spotOf(k)) + 4} y={FLOOR - 104} width="92" height="104" fill="transparent" />
          {drawBig(k, SX(spotOf(k)))}
        </g>)}
        {smallPicked && tray.filter(k => BIG[k] && spotOf(k) !== null).flatMap(k => BIG[k].subs.map(sub => { const b = subBox(sub, k); return <rect key={k + sub} id={`${sub}-${k}`} x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill="#22d3ee" fillOpacity="0.08" stroke="#22d3ee" strokeOpacity="0.5" strokeDasharray="5 4" onClick={() => toSub(sub, k)} style={{ cursor: 'pointer' }} />; }))}
        {tray.filter(k => SMALL[k] && centreOf(k)).map(k => { const [x, y] = centreOf(k), on = pick === k;
          return <g key={k} onClick={e => { e.stopPropagation(); tapThing(k); }}>
            <circle style={{ cursor: 'pointer' }} id={'thing-' + k} cx={x} cy={y} r="24" fill={on ? '#334155' : 'transparent'} stroke={on ? '#22d3ee' : 'none'} strokeWidth="3" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="38" style={{ pointerEvents: 'none' }}>{SMALL[k]}</text>
          </g>; })}
        {ringShown && !sentences.length && ring.map(k => { const c = centreOf(k); return c ? <circle key={'r' + k} cx={c[0]} cy={c[1]} r={BIG[k] ? 58 : 30} fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="7 5" style={{ pointerEvents: 'none' }} /> : null; })}
        {WORD_H > 0 && WORDS.map((w, i) => { const x = (W - (5 * 116 + 4 * 10)) / 2 + i * 126, on = word === w;
          return <g key={w} onClick={() => canSay && setWord(w)} opacity={canSay ? 1 : 0.35}>
            <rect style={{ cursor: canSay ? 'pointer' : 'default' }} id={'word-' + w} x={x} y={WORD_Y} width="116" height={WORD_H} rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            <text x={x + 58} y={WORD_Y + WORD_H / 2 + 1} textAnchor="middle" dominantBaseline="central" fontSize="22" fill="#e2e8f0">{w}</text>
          </g>; })}
        <g id="tray" onClick={toTray} style={{ cursor: pick && place[pick] ? 'pointer' : 'default' }}><rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" /></g>
        {trayList.map((k, j) => { const on = pick === k, x = trayX(j);
          return <g key={k} onClick={e => { e.stopPropagation(); tapThing(k); }}>
            <rect style={{ cursor: 'pointer' }} id={'thing-' + k} x={x - 40} y={TRAY_Y + 8} width="80" height="76" rx="12" fill={on ? '#334155' : '#0f172a'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            {BIG[k] ? <g transform={`translate(${x - 50 * 0.6} ${TRAY_Y + 80 - FLOOR * 0.6}) scale(0.6)`} style={{ pointerEvents: 'none' }}>{drawBig(k, 0)}</g>
              : <text x={x} y={TRAY_Y + 46} textAnchor="middle" dominantBaseline="central" fontSize="40" style={{ pointerEvents: 'none' }}>{SMALL[k]}</text>}
          </g>; })}
      </svg>
    </Panel>
  );
}
