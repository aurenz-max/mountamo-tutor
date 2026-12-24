function Display({ params, lumina }) {
  // null marks a step the child builds.
  const steps = params?.steps ?? [1, 2, 3, null, null];
  const numbersOnly = params?.numbersOnly ?? false; // the given steps show as number cards, not blocks
  const dial = params?.dial ?? [1, 2, 3, 5];

  const known = steps.map((v, i) => [i, v]).filter(([, v]) => v !== null);
  const rule = (known[1][1] - known[0][1]) / (known[1][0] - known[0][0]);
  const first = known[0][1] - known[0][0] * rule;
  const want = steps.map((_, i) => first + i * rule);
  const open = steps.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);

  const [built, setBuilt] = useState(() => steps.map(() => 0));
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    lumina.goal(open.every((i) => built[i] === want[i]) && picked === rule);
    lumina.scene({
      givenSteps: steps.map((v) => (v === null ? 'empty' : v)),
      givenStepsDrawnAs: numbersOnly ? 'numbers' : 'blocks',
      blocksInStepsYouBuilt: open.map((i) => ({ step: i + 1, blocks: built[i] })),
      growsByDialSetTo: picked === null ? 'not set' : '+' + picked,
    });
  }, [built, picked]);

  useEffect(() => {
    const last = known[known.length - 1][1];
    const rules = [
      { says: 1, because: 'thought every step adds one block' },
      { says: known[0][1], because: 'took the first step for the rule' },
      { says: last, because: 'took the biggest step for the rule' },
    ];
    const seen = new Set([rule]);
    lumina.answer(rule, rules.filter((m) => (seen.has(m.says) ? false : (seen.add(m.says), true))));
  }, []);

  const tallest = Math.max(...known.map(([, v]) => v)) + 2 * Math.max(...dial);
  const B = Math.min(26, Math.floor((300 - Math.floor(tallest / 5) * 5) / tallest));
  const W = 92, GROUND = 396;
  const colX = (i) => 24 + i * ((470 - W) / Math.max(1, steps.length - 1));

  const add = (i) => setBuilt((b) => b.map((v, k) => (k === i && v < tallest ? v + 1 : v)));
  const less = (i) => setBuilt((b) => b.map((v, k) => (k === i && v > 0 ? v - 1 : v)));

  const blocks = (x, n, fill, stroke) => Array.from({ length: n }, (_, k) => (
    // A wooden plank, lit on top; the built ones are painted.
    <g key={k} transform={`translate(${x + 10} ${GROUND - (k + 1) * B - Math.floor(k / 5) * 5})`}><rect width={W - 20} height={B - 2} rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.5" /><rect width={W - 20} height={B - 2} rx="2.5" fill={Art.fill.shade} opacity="0.7" /><path d={`M 3 1.6 H ${W - 23}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" />{B > 14 && <path d={`M 8 ${B * 0.55} q 18 -3 34 0 t 24 -1`} fill="none" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" />}</g>
  ));

  return (
    <Panel title="Stair Builder" caption="Tap a dashed step to add a block, tap its minus to take one off. Tap a sign to set how much each step grows.">
      <svg viewBox="0 0 680 420" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={680} h={420} place="room" ground={376} window={false} rug={false} life={false} />
        <rect x="0" y={GROUND} width="680" height="24" fill="#0c1428" fillOpacity="0.85" /><path d={`M 16 ${GROUND + 8} H 496 L 488 ${GROUND + 12} H 24 Z`} fill="#000" opacity="0.5" /><rect x="16" y={GROUND} width="480" height="8" rx="2" fill={Art.fill.wood} /><path d={`M 17 ${GROUND + 0.8} H 495`} stroke="#e8b883" strokeWidth="1.8" />
        {steps.map((v, i) => {
          const x = colX(i);
          if (v !== null) return (
            <g key={i}>
              {numbersOnly ? (
                <g>
                  <rect x={x + 10} y={GROUND - 70} width={W - 20} height="66" rx="8" fill="#b9ad90" /><rect x={x + 10} y={GROUND - 70} width={W - 20} height="62" rx="8" fill="#f7efdc" /><rect x={x + 11.5} y={GROUND - 68.5} width={W - 23} height="59" rx="7" fill="none" stroke="#fff" strokeWidth="2" />
                  <text x={x + W / 2} y={GROUND - 38} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#0f172a">{v}</text>
                </g>
              ) : blocks(x, v, '#d6a46c', '#7c4f24')}
              <text x={x + W / 2} y="414" textAnchor="middle" fontSize="13" fill="#94a3b8">{'step ' + (i + 1)}</text>
            </g>
          );
          return (
            <g key={i}>
              <g id={'col-' + i} onClick={() => add(i)} style={{ cursor: 'pointer' }}>
                <rect x={x + 4} y="80" width={W - 8} height={GROUND - 84} rx="10" fill="#0b1326" fillOpacity="0.55" stroke="#8aa0c4" strokeWidth="2" strokeDasharray="6 5" />
                {blocks(x, built[i], '#22d3ee', '#0e7490')}
              </g>
              <g id={'less-' + i} onClick={() => less(i)} style={{ cursor: built[i] > 0 ? 'pointer' : 'default', opacity: built[i] > 0 ? 1 : 0.3 }}>
                <rect x={x + W / 2 - 24} y="30" width="48" height="44" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
                <text x={x + W / 2} y="53" textAnchor="middle" dominantBaseline="middle" fontSize="28" fontWeight="800" fill="#e2e8f0">−</text>
              </g>
              <text x={x + W / 2} y="414" textAnchor="middle" fontSize="13" fill="#94a3b8">{'step ' + (i + 1)}</text>
            </g>
          );
        })}

        <rect x="518" y="38" width="154" height="362" rx="12" fill="#000" opacity="0.4" /><rect x="510" y="30" width="154" height="366" rx="12" fill={Art.fill.wood} /><rect x="511" y="31" width="152" height="364" rx="11" fill="none" stroke="#e0ab70" strokeOpacity="0.8" strokeWidth="2" /><rect x="518" y="40" width="138" height="28" rx="6" fill="#1b1008" fillOpacity="0.75" />{[[524, 384], [650, 384]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="4" fill={Art.fill.metal} />)}
        <text x="587" y="58" textAnchor="middle" fontSize="15" fill="#f1f5f9">each step grows by</text>
        {dial.map((d, k) => (
          <g key={d} id={'dial-' + d} onClick={() => setPicked(picked === d ? null : d)} style={{ cursor: 'pointer' }}>
            <rect x="540" y={80 + k * 62} width="94" height="50" rx="12" fill={picked === d ? '#334155' : '#0f172a'} stroke={picked === d ? '#22d3ee' : '#64748b'} strokeWidth={picked === d ? 3 : 2} />
            <text x="587" y={106 + k * 62} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="800" fill="#e2e8f0">{'+' + d}</text>
          </g>
        ))}
      </svg>
    </Panel>
  );
}
