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
    <rect key={k} x={x + 10} y={GROUND - (k + 1) * B - Math.floor(k / 5) * 5} width={W - 20} height={B - 2} rx="3" fill={fill} stroke={stroke} strokeWidth="1.5" />
  ));

  return (
    <Panel title="Stair Builder" caption="Tap a dashed step to add a block, tap its minus to take one off. Tap a sign to set how much each step grows.">
      <svg viewBox="0 0 680 420" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="420" fill="#0f172a" />
        <rect x="16" y={GROUND} width="480" height="8" rx="3" fill="#57534e" />
        {steps.map((v, i) => {
          const x = colX(i);
          if (v !== null) return (
            <g key={i}>
              {numbersOnly ? (
                <g>
                  <rect x={x + 10} y={GROUND - 70} width={W - 20} height="62" rx="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                  <text x={x + W / 2} y={GROUND - 38} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#0f172a">{v}</text>
                </g>
              ) : blocks(x, v, '#d6a46c', '#7c4f24')}
              <text x={x + W / 2} y="414" textAnchor="middle" fontSize="13" fill="#94a3b8">{'step ' + (i + 1)}</text>
            </g>
          );
          return (
            <g key={i}>
              <g id={'col-' + i} onClick={() => add(i)} style={{ cursor: 'pointer' }}>
                <rect x={x + 4} y="80" width={W - 8} height={GROUND - 84} rx="10" fill="#1e293b" fillOpacity="0.35" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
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

        <rect x="510" y="30" width="154" height="366" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="587" y="58" textAnchor="middle" fontSize="16" fill="#cbd5e1">each step grows by</text>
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
