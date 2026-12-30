// Natural or made by people (K social studies). One picture of a place holds things from nature and things people built.
// params.find: 'nature' or 'made'. params.things: [{ is, x, y, s }] with is one of KINDS, x and y where it stands.
// The ground is flat and bare on purpose: a hill in the background would be from nature too and could not be tapped. The river is drawn across the picture when params.river is true and can be tapped.
// The child taps every thing asked for; a tapped thing gets a ring, and a second tap takes it off. Goal: exactly those.
// The said answer is how many there are.
function Display({ params, lumina }) {
  const KINDS = { mountain: ['⛰️', 'a mountain', 1], tree: ['🌳', 'a tree', 1], pine: ['🌲', 'a pine tree', 1], rock: ['🪨', 'a rock', 1], flowers: ['🌼', 'a flower', 1], cloud: ['☁️', 'a cloud', 1], river: ['', 'a river', 1],
    house: ['🏠', 'a house', 0], bridge: ['', 'a bridge', 0], car: ['🚗', 'a car', 0], castle: ['🏰', 'a castle', 0], tent: ['⛺', 'a tent', 0], lighthouse: [':lighthouse', 'a lighthouse', 0], windmill: [':windmill', 'a windmill', 0], boat: ['⛵', 'a sailboat', 0], bench: [':picnic-table', 'a picnic table', 0], office: ['🏢', 'a tall building', 0], light: ['🚦', 'a traffic light', 0], sun: ['☀️', 'the sun', 1], shell: ['🐚', 'a shell', 1] };
  const things = (Array.isArray(params.things) ? params.things : [{ is: 'tree', x: 120, y: 260, s: 90 }, { is: 'house', x: 400, y: 260, s: 100 }]).filter(t => KINDS[t.is]).slice(0, 9);
  const want = params.find === 'made' ? 0 : 1, isRight = t => KINDS[t.is][2] === want, count = things.filter(isRight).length;
  const [on, setOn] = useState(() => things.map(() => false)), [hit, setHit] = useState({});
  const met = things.every((t, k) => on[k] === isRight(t));
  useEffect(() => { lumina.answer(count, [{ says: things.length - count, because: want ? 'counts the things people built' : 'counts the things from nature' }, { says: things.length, because: 'counts everything in the picture' }, { says: count - 1, because: 'leaves one out' }].filter((r, i, a) => r.says !== count && r.says > 0 && a.findIndex(x => x.says === r.says) === i)); }, []);
  useEffect(() => { lumina.goal(met); lumina.scene({ picture: things.map((t, k) => KINDS[t.is][1] + (on[k] ? ' (tapped)' : '')) }); }, [on, met]);
  const tap = k => { playSound('pop'); setHit(h => ({ ...h, [k]: (h[k] || 0) + 1 })); lumina.say(KINDS[things[k].is][1].replace(/^(a|the) /, '')); setOn(o => o.map((v, j) => (j === k ? !v : v))); };
  const W = 680, H = 430, RY = 318;
  const art = t => { const e = KINDS[t.is][0]; if (t.is === 'bridge') { const s = t.s / 100; return <g transform={`scale(${s})`}><path d="M -88 14 H 88 V 28 H -88 Z" fill="#b45309" stroke="#fcd34d" strokeWidth="1.5" /><path d="M -88 14 Q 0 -58 88 14" fill="none" stroke="#fbbf24" strokeWidth="8" />{[-60, -36, -12, 12, 36, 60].map(q => <path key={q} d={`M ${q} 14 V ${-22 + (q * q) / 110}`} stroke="#fbbf24" strokeWidth="4" />)}<path d="M -70 28 V 58 M 70 28 V 58" stroke="#92400e" strokeWidth="12" /></g>; }
    return <Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize={t.s} thing={e.startsWith(':') ? e.slice(1) : undefined}>{e.startsWith(':') ? undefined : e}</Drawn>; };
  return (
    <Panel title="Look Around" caption="Tap a thing to ring it and hear its name. Tap it again to take the ring off.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <g><Art.Sky w={W} h={H} time="day" /><Art.Defs /><rect y="196" width={W} height={H - 196} fill="#3f8f4a" /><rect y="196" width={W} height={H - 196} fill={Art.fill.shade} />
          {things.map((t, k) => (t.is === 'river' ? <g key={k} id={'thing-' + (k + 1)} onClick={() => tap(k)} style={{ cursor: 'pointer' }}>
            <path d={`M 0 ${RY} Q 170 ${RY - 26} 340 ${RY} T ${W} ${RY} V ${RY + 58} Q 510 ${RY + 84} 340 ${RY + 58} T 0 ${RY + 58} Z`} fill="#1d6fb8" /><path d={`M 0 ${RY} Q 170 ${RY - 26} 340 ${RY} T ${W} ${RY} V ${RY + 58} Q 510 ${RY + 84} 340 ${RY + 58} T 0 ${RY + 58} Z`} fill={Art.fill.water} opacity="0.6" stroke={on[k] ? '#22d3ee' : '#d9f99d'} strokeWidth={on[k] ? 11 : 4} />{on[k] && <path d={`M 0 ${RY} Q 170 ${RY - 26} 340 ${RY} T ${W} ${RY} V ${RY + 58} Q 510 ${RY + 84} 340 ${RY + 58} T 0 ${RY + 58} Z`} fill="#a5f3fc" opacity="0.3" />}{[70, 250, 560].map(x => <path key={x} d={`M ${x} ${RY + 30} q 14 -7 28 0 t 28 0`} fill="none" stroke="#e0f2fe" strokeWidth="2.5" />)}
          </g> : null))}
          {things.map((t, k) => (t.is === 'river' ? null : <g key={k} id={'thing-' + (k + 1)} onClick={() => tap(k)} transform={`translate(${t.x}, ${t.y})`} style={{ cursor: 'pointer' }}>
            <ellipse rx={(t.is === 'bridge' ? 0.92 : 0.6) * t.s} ry={(t.is === 'bridge' ? 0.62 : 0.6) * t.s} fill={on[k] ? '#22d3ee' : 'transparent'} fillOpacity="0.16" stroke={on[k] ? '#22d3ee' : 'none'} strokeWidth="5" /><Art.Bounce play={hit[k] || null} kind="squash">{art(t)}</Art.Bounce></g>))}
        </g>
      </svg>
    </Panel>
  );
}
