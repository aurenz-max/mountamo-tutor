function Display({ params, lumina }) {
  // Bears outside a cave and bears inside it, where they cannot be seen; a sign says how many live here. For each move
  // the child first sets the dial to how many bears will be outside after it, then taps bears outside to send them in
  // or taps the cave to bring one out, then ends the move. Each ended move is written on the slate as a number sentence.
  // params.outside, params.inside: the bears at the start. params.moves: the moves this problem has, [{ dir: 'in' | 'out', n }]
  // (only their number is shown to the child; their direction and size are what the ask names).
  // params.slate: sentences already on the slate when the problem starts.
  // params.sign: false hides the cave sign (on problems where the total is a number the child must predict).
  // Nothing shows whether a prediction or move is right: the lesson's Check does that.
  const outside0 = Math.max(0, Math.min(10, Number(params.outside) || 3));
  const inside0 = Math.max(0, Math.min(10, Number(params.inside) || 0));
  const total = outside0 + inside0;
  const moves = Array.isArray(params.moves) && params.moves.length ? params.moves : [{ dir: 'out', n: 2 }, { dir: 'in', n: 2 }];
  const given = Array.isArray(params.slate) ? params.slate : [];
  const sign = params.sign !== false;

  const [done, setDone] = useState([]); // [{ dir, n, dial, before, after }]
  const [dial, setDial] = useState(null);
  const [spots, setSpots] = useState(() => Array.from({ length: outside0 }, (_, k) => k)); // the places on the grass that hold a bear

  const base = done.length ? done[done.length - 1].after : outside0;
  const outside = spots.length;
  const net = outside - base; // bears moved in this move: + out of the cave, - into it
  const inside = total - outside;
  const finished = done.length >= moves.length;

  const goalMet = done.length === moves.length && moves.every((m, k) => {
    const d = done[k];
    return d && d.dir === m.dir && d.n === Number(m.n) && d.dial === d.after;
  });

  useEffect(() => {
    if (moves.length === 1) {
      const m = moves[0], n = Number(m.n);
      const after = m.dir === 'out' ? outside0 + n : outside0 - n;
      const again = m.dir === 'out' ? outside0 - n : outside0 + n;
      const rules = [{ says: n, because: 'said how many bears move, not how many are outside' }];
      if (again >= 0 && again !== after && again !== n) rules.push({ says: again, because: 'did the slate sentence again instead of undoing it' });
      lumina.answer(after, rules);
    }
  }, []);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      bearsOutside: outside,
      ...(sign ? { signOnCave: `${total} bears live here` } : {}),
      slate: [...given, ...done.map(d => `${d.before} ${d.dir === 'out' ? '+' : '-'} ${d.n} = ${d.after}`)].join(' | ') || 'empty',
      dialSetTo: dial === null ? 'not set' : dial,
      predictions: done.length ? done.map(d => d.dial).join(', ') : 'none yet',
      moveInProgress: net === 0 ? 'none' : `${Math.abs(net)} bear(s) ${net > 0 ? 'came out' : 'went in'} so far`,
      movesLeft: moves.length - done.length,
    });
  }, [done, dial, outside, goalMet]);

  const canMove = !finished && dial !== null;
  const sendIn = k => { if (canMove) setSpots(s => s.filter(v => v !== k)); };
  const bringOut = () => {
    if (!canMove || inside <= 0) return;
    setSpots(s => { let k = 0; while (s.includes(k)) k++; return [...s, k].sort((a, b) => a - b); });
  };
  const endMove = () => {
    if (net === 0 || dial === null) return;
    setDone(d => [...d, { dir: net > 0 ? 'out' : 'in', n: Math.abs(net), dial, before: base, after: outside }]);
    setDial(null);
  };

  const W = 680, H = 440;
  const bearPos = k => ({ x: 62 + (k % 5) * 66, y: 74 + Math.floor(k / 5) * 70 });
  const CAVE = { x: 440, y: 40, w: 210, h: 170 };
  const DY = 262, SLATE = { x: 20, y: 316, w: 500, h: 112 };
  const lines = [...given.map(t => ({ t, given: true })), ...done.map(d => ({ t: `${d.before} ${d.dir === 'out' ? '+' : '-'} ${d.n} = ${d.after}`, given: false }))];
  const dialLocked = net !== 0 || finished;
  const waiting = !finished && dial === null; // bears and cave do nothing until the dial is set

  return (
    <Panel title="Bear Cave" caption="Set the dial first. Tap a bear to send it in, tap the cave to bring one out, then end the move.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x="20" y="30" width="400" height="180" rx="14" fill="#123c2b" stroke="#34d399" strokeOpacity="0.5" strokeWidth="1.8" />
        {Array.from({ length: 34 }, (_, k) => <path key={k} d={`M${36 + ((k * 71) % 368)} ${54 + ((k * 43) % 156)} l-3 -7 m3 7 l1 -9 m-1 9 l4 -6`} stroke="#6ee7a0" strokeWidth="1.2" fill="none" opacity="0.3" />)}
        <path d={`M ${CAVE.x} ${CAVE.y + CAVE.h} Q ${CAVE.x} ${CAVE.y} ${CAVE.x + CAVE.w / 2} ${CAVE.y} Q ${CAVE.x + CAVE.w} ${CAVE.y} ${CAVE.x + CAVE.w} ${CAVE.y + CAVE.h} Z`} fill="#4b5263" stroke="#cbd5e1" strokeWidth="2.2" />
        <path d={`M ${CAVE.x} ${CAVE.y + CAVE.h} Q ${CAVE.x} ${CAVE.y} ${CAVE.x + CAVE.w / 2} ${CAVE.y} Q ${CAVE.x + CAVE.w} ${CAVE.y} ${CAVE.x + CAVE.w} ${CAVE.y + CAVE.h} Z`} fill={Art.fill.shade} pointerEvents="none" />
        <g id="cave" onClick={bringOut} style={{ cursor: canMove && inside > 0 ? 'pointer' : 'default' }} opacity={waiting ? 0.45 : 1}>
          <path d={`M ${CAVE.x + 45} ${CAVE.y + CAVE.h} Q ${CAVE.x + 45} ${CAVE.y + 60} ${CAVE.x + CAVE.w / 2} ${CAVE.y + 60} Q ${CAVE.x + CAVE.w - 45} ${CAVE.y + 60} ${CAVE.x + CAVE.w - 45} ${CAVE.y + CAVE.h} Z`} fill="#05070d" stroke="#94a3b8" strokeWidth="1.5" />
        </g>
        {sign && <rect x={CAVE.x + 35} y={CAVE.y - 30} width={CAVE.w - 70} height="34" rx="6" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="1.8" />}
        {sign && <text x={CAVE.x + CAVE.w / 2} y={CAVE.y - 12} textAnchor="middle" dominantBaseline="middle" fontSize="17" fill="#fef3c7">{total} bears live here</text>}
        {spots.map(k => {
          const p = bearPos(k);
          return <g key={k} id={'bear-' + k} onClick={() => sendIn(k)} style={{ cursor: canMove ? 'pointer' : 'default' }} opacity={waiting ? 0.55 : 1}>
            <circle cx={p.x} cy={p.y} r="27" fill="transparent" />
            <Drawn x={p.x} y={p.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="50" lift>🐻</Drawn>
          </g>;
        })}
        {!finished && <text x="20" y={DY - 30} fontSize="16" fill="#cbd5e1">Bears outside after this move:</text>}
        {Array.from({ length: 11 }, (_, v) => {
          const x = 20 + v * 58, on = dial === v, show = !finished;
          if (!show) return null;
          return <g key={v} id={'dial-' + v} onClick={() => { if (!dialLocked) setDial(v); }} style={{ cursor: dialLocked ? 'default' : 'pointer' }} opacity={dialLocked && !on ? 0.35 : 1}>
            <rect x={x} y={DY - 16} width="50" height="48" rx="10" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            <text x={x + 25} y={DY + 9} textAnchor="middle" dominantBaseline="middle" fontSize="22" fill="#e2e8f0">{v}</text>
          </g>;
        })}
        <rect x={SLATE.x} y={SLATE.y} width={SLATE.w} height={SLATE.h} rx="10" fill="#1f3b2d" stroke="#a16207" strokeWidth="5" />
        {lines.map((l, k) => <text key={k} x={SLATE.x + 24} y={SLATE.y + 32 + k * 32} fontSize="24" fill={l.given ? '#cbd5e1' : '#f8fafc'} fontFamily="Comic Sans MS, cursive">{l.t}</text>)}
        {!finished && <g id="end-move" onClick={endMove} style={{ cursor: net !== 0 ? 'pointer' : 'default' }} opacity={net !== 0 ? 1 : 0.35}>
          <rect x="540" y={SLATE.y + 28} width="120" height="56" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <text x="600" y={SLATE.y + 57} textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#e2e8f0">End move</text>
        </g>}
      </svg>
    </Panel>
  );
}
