// Push or pull (K science). One or two lanes. In each, a person stands beside a thing, and a flag stands on one side. A push moves
// the thing away from the person; a pull brings it toward them. The child chooses push or pull to get each thing to its flag, and may
// try as often as they like. Then, when marks are on, the child marks how it moved: it rolled, or it slid.
// params.lanes: 1 or 2 of { thing, person, flag }: thing is a key of THINGS, person and flag are 'left' or 'right'. params.marks: true adds roll or slide.
// params.title: the Panel's title. params.say: { choices } asks push or pull for the first lane, or rolls or slides; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const THINGS = { wagon: ['wagon', 'wagon', 'rolls', 92], box: ['box', 'box', 'slides', 78], ball: ['soccer-ball', 'big ball', 'rolls', 72], sled: ['sled', 'sled', 'slides', 92], cart: ['cart', 'shopping cart', 'rolls', 88], chair: ['chair', 'chair', 'slides', 86], bike: ['bike', 'bike', 'rolls', 92], crate: ['apple-crate', 'crate of apples', 'slides', 84], pumpkin: ['pumpkin', 'pumpkin', 'rolls', 76], desk: ['couch', 'couch', 'slides', 100] };
  const given = (Array.isArray(params.lanes) ? params.lanes : []).filter(l => l && THINGS[l.thing]).slice(0, 2), lanes = given.length ? given : [{ thing: 'wagon', person: 'left', flag: 'right' }];
  const marks = params.marks === true, W = 680, LH = 188, BH = 80, n = lanes.length, H = n * (LH + BH) + 8, MID = 340, STEP = 170;
  const [at, setAt] = useState(() => lanes.map(() => 0)), [last, setLast] = useState(() => lanes.map(() => null)), [saw, setSaw] = useState(() => lanes.map(() => null));
  const side = l => (l.person === 'right' ? 1 : -1), goalAt = l => (l.flag === 'right' ? 1 : -1);
  const go = (i, act) => { const l = lanes[i], d = (act === 'push' ? -1 : 1) * side(l), next = Math.max(-1, Math.min(1, at[i] + d)); setLast(a => a.map((x, k) => (k === i ? act : x))); setAt(a => a.map((x, k) => (k === i ? next : x))); lumina.say(act); playSound('whoosh', { loud: 0.35 }); };
  const now = [at, last, saw].join('|');
  useEffect(() => {
    lumina.goal(lanes.every((l, i) => at[i] === goalAt(l) && (!marks || saw[i] === THINGS[l.thing][2])));
    lumina.scene({ lanes: lanes.map((l, i) => `the ${THINGS[l.thing][1]}: the person stands on its ${l.person === 'right' ? 'right' : 'left'}, the flag is on the ${l.flag === 'right' ? 'right' : 'left'}, the ${THINGS[l.thing][1]} is ${at[i] === 0 ? 'in the middle' : at[i] > 0 ? 'on the right' : 'on the left'}${last[i] ? `, last move: a ${last[i]}` : ''}${marks ? `, marked: ${saw[i] || 'nothing yet'}` : ''}`) });
  }, [now]);
  useEffect(() => { const q = params.say; if (!q || !Array.isArray(q.choices)) return; const l = lanes[0]; lumina.answer(q.choices.includes('push') ? (side(l) === goalAt(l) ? 'pull' : 'push') : THINGS[l.thing][2], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);

  const pic = (name, x, y, s, flip) => <g transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : ''}><Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g>;
  // the same friend stands, pushes or pulls; s is the side of the thing they are on, reach is how far away the thing is
  const mover = (i, act, s, k = 1) => { const fur = i ? '#c9824a' : '#a5673f', a = act === 'push' ? -s * 13 : act === 'pull' ? s * 14 : 0, arm = (y, y2) => <path d={`M ${-s * 8} ${y} L ${-s * 47} ${y2}`} stroke="#7a4a22" strokeWidth="13" strokeLinecap="round" />, fill = (y, y2) => <path d={`M ${-s * 8} ${y} L ${-s * 47} ${y2}`} stroke={fur} strokeWidth="9.5" strokeLinecap="round" />;
    return <g transform={`scale(${k})`}><g transform={`rotate(${a} 0 0)`}><Buddy kind={i ? 'dog' : 'bear'} x={0} y={0} size={0.62} mood="calm" color={fur} /></g>{act && <g>{arm(-40, -41)}{arm(-26, -27)}{fill(-40, -41)}{fill(-26, -27)}</g>}</g>; };
  const lane = (l, i) => {
    const s = side(l), T = THINGS[l.thing], act = last[i], x = MID + at[i] * STEP, px = x + s * 96, fx = MID + goalAt(l) * STEP, spin = l.thing === 'ball' || l.thing === 'pumpkin';
    return <g><clipPath id={'pp' + i}><rect x="8" y="4" width={W - 16} height={LH - 8} rx="16" /></clipPath><g clipPath={`url(#pp${i})`} style={{ pointerEvents: 'none' }}><rect width={W} height={LH} fill="#2578c0" /><path d={`M 0 92 Q 220 62 420 88 T 680 80 V ${LH} H 0 Z`} fill="#256b45" /><rect y="138" width={W} height={LH - 138} fill="#94a3b8" /><rect y="138" width={W} height={LH - 138} fill={Art.fill.shade} opacity="0.5" /><path d={`M 0 138 H ${W}`} stroke="#e2e8f0" strokeWidth="3" />
      <g><path d={`M ${fx} 150 V 30`} stroke="#fef3c7" strokeWidth="6" strokeLinecap="round" /><path d={`M ${fx + 3} 30 l 42 15 l -42 16 Z`} fill="#fbbf24" stroke="#fef3c7" strokeWidth="2" /><ellipse cx={fx} cy="156" rx="52" ry="9" fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="9 6" /></g>
      <g style={{ transform: `translateX(${px}px)`, transition: 'transform .9s ease-in-out' }}><g transform="translate(0 162)">{mover(i, act, s)}</g></g>
      {act === 'pull' && <path d={`M ${s * 30} 124 H ${s * 56}`} stroke="#fde68a" strokeWidth="5" strokeLinecap="round" style={{ transform: `translateX(${x}px)`, transition: 'transform .9s ease-in-out' }} />}
      <g style={{ transform: `translateX(${x}px)`, transition: 'transform .9s ease-in-out' }}><g style={{ transform: `translateY(118px) rotate(${spin ? at[i] * 360 : 0}deg)`, transition: 'transform .9s ease-in-out' }}>{pic(T[0], 0, 0, T[3])}</g></g></g>
      <rect id={'thing-' + (i + 1)} x={x - 46} y="66" width="92" height="96" fill="transparent" onClick={() => lumina.say(T[1])} style={{ cursor: 'pointer' }} /></g>;
  };
  const btn = (id, x, w, label, art, on, click) => <g id={id} role="button" aria-label={label} onClick={click} style={{ cursor: 'pointer' }}><rect x={x} y="6" width={w} height="64" rx="16" fill={on ? '#e2e8f0' : '#1b2a4c'} stroke={on ? '#fff' : label === 'Push' || label === 'Pull' ? '#fbbf24' : '#8fb4e8'} strokeWidth="3" /><g style={{ pointerEvents: 'none' }} transform={`translate(${x + 40} 38)`}>{art}</g><text x={x + w - 14} y="46" fontSize="21" fontWeight="800" textAnchor="end" fill={on ? '#0f172a' : '#e2e8f0'} style={{ pointerEvents: 'none' }}>{label}</text></g>;
  const BWD = marks ? 148 : 190;
  return (
    <Panel title={params.title || 'Push or Pull'} caption={marks ? 'Tap Push or Pull to move it. Then tap how it moved.' : 'Tap Push or Pull to move it to the flag.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        {lanes.map((l, i) => <g key={i} transform={`translate(0 ${i * (LH + BH)})`}>{lane(l, i)}<g transform={`translate(${marks ? 14 : 140} ${LH})`}>
          {btn('push-' + (i + 1), 0, BWD, 'Push', <g><g transform="translate(-10 28)">{mover(i, 'push', -1, 0.5)}</g><rect x="16" y="-2" width="20" height="28" rx="2" fill="#d6a463" stroke="#0f172a" strokeWidth="1.5" /><path d="M 18 -17 h 20 m -8 -7 l 8 7 l -8 7" stroke="#fbbf24" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>, false, () => go(i, 'push'))}{btn('pull-' + (i + 1), BWD + 14, BWD, 'Pull', <g><g transform="translate(-10 28)">{mover(i, 'pull', -1, 0.5)}</g><rect x="22" y="-2" width="20" height="28" rx="2" fill="#d6a463" stroke="#0f172a" strokeWidth="1.5" /><path d="M 12 11 h 10" stroke="#fde68a" strokeWidth="4" /><path d="M 40 -17 h -20 m 8 -7 l -8 7 l 8 7" stroke="#fbbf24" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>, false, () => go(i, 'pull'))}
          {marks && [['rolls', 'Rolls', <g key="r"><circle r="15" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" /><path d="M 0 0 L 10 -9" stroke="#0f172a" strokeWidth="3" /><path d="M 22 -6 A 23 23 0 0 0 -4 -23" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" /></g>], ['slides', 'Slides', <g key="s"><rect x="-4" y="-14" width="26" height="25" fill="#d6a463" stroke="#0f172a" strokeWidth="1.5" /><path d="M -28 -6 h 16 M -30 3 h 18 M -28 17 H 28" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" /></g>]].map(([k, label, art], j) => <g key={k}>{btn(k + '-' + (i + 1), 2 * BWD + 42 + j * 162, 152, label, art, saw[i] === k, () => { setSaw(a => a.map((x, q) => (q === i ? (x === k ? null : k) : x))); lumina.say('it ' + k); })}</g>)}
        </g></g>)}
      </svg>
    </Panel>
  );
}
