// Snack jar (1.OA.A.1, take-from stories with the change or the start unknown). A cracker jar with a note stuck on it
// that says how many are left, and a plate. find 'eaten': the jar holds the start and the child taps crackers out onto
// the plate. find 'start': the plate has one dark spot for each cracker that gets eaten, the child fills the jar
// the way it was at the start, and Eat runs the story (the last crackers go to the plate). The jar can be wrapped in
// its paper label (count back from the number). No count of the plate or the jar is printed: the child counts.
function Display({ params, lumina }) {
  const find = params.find === 'start' ? 'start' : 'eaten';
  const left = Number(params.left) || 4;
  const start = Number(params.start) || 7;
  const eaten = Number(params.eaten) || 3;
  const wrapped = find === 'eaten' && params.hide === 'jar';
  const canEat = find === 'start' && params.eat !== false;
  const PLACES = 15;
  const [made, setMade] = useState(0);
  const [ran, setRan] = useState(false);
  const answer = find === 'eaten' ? start - left : eaten + left;

  useEffect(() => {
    const misrules = (find === 'eaten'
      ? [
        { says: left, because: 'gave the number on the note, which is how many are left' },
        { says: start + left, because: 'added the two numbers in the story' },
      ]
      : [
        { says: left, because: 'gave the number on the note, which is how many are left' },
        { says: Math.abs(left - eaten), because: 'took away because the story says eaten' },
      ]).filter(m => m.says !== answer && m.says > 0);
    lumina.answer(answer, misrules);
  }, []);

  useEffect(() => {
    lumina.goal(made === answer);
    lumina.scene(find === 'eaten'
      ? { crackersInJar: wrapped ? 'hidden by the paper label, which says ' + start : start - made, crackersOnPlate: made, noteOnJarSays: left + ' left' }
      : { crackersInJar: ran ? made - eaten : made, crackersOnPlate: ran ? eaten : 0, emptyPlacesOnPlate: ran ? 0 : eaten, noteOnJarSays: left + ' left', eatButton: canEat ? (ran ? 'pressed' : 'not pressed') : 'none' });
  }, [made, ran]);

  const cap = find === 'eaten' ? start : PLACES;
  const add = () => { setRan(false); setMade(n => Math.min(n + 1, cap)); };
  const take = () => { setRan(false); setMade(n => Math.max(0, n - 1)); };
  const run = () => { if (ran) setRan(false); else if (made >= eaten) setRan(true); };

  const jx = i => 78 + (i % 5) * 52, jy = i => 112 + Math.floor(i / 5) * 52;
  const px = j => 412 + (j % 5) * 52, py = j => 140 + Math.floor(j / 5) * 52;

  const cracker = (x, y) => (
    <g>
      <circle cx={x} cy={y} r="21" fill="#d6924a" stroke="#fed7aa" strokeWidth="2" />
      <circle cx={x} cy={y} r="21" fill={Art.fill.shade} />
      <circle cx={x} cy={y} r="16.5" fill="none" stroke="#fed7aa" strokeWidth="1" opacity="0.45" />
      {[[-8, -7], [8, -7], [0, 1], [-8, 9], [8, 9]].map((d, k) => <circle key={k} cx={x + d[0]} cy={y + d[1]} r="2.2" fill="#7c2d12" />)}
    </g>
  );
  const place = (x, y) => <circle cx={x} cy={y} r="21" fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="6 5" />;
  // A spot on the plate is where an eaten cracker will sit. It is not a place to tap, so it is not drawn like one.
  const spot = (x, y) => <circle cx={x} cy={y} r="22" fill="#0f172a" fillOpacity="0.7" />;
  const hit = (x, y) => <rect x={x - 26} y={y - 26} width="52" height="52" fill="#000" fillOpacity="0" />;

  const inJar = find === 'eaten' ? start - made : (ran ? made - eaten : made);
  const onPlate = find === 'eaten' ? made : (ran ? eaten : 0);
  const eatReady = ran || made >= eaten;

  return (
    <Panel title="Snack Jar" caption={find === 'eaten'
      ? 'Tap the jar to take a cracker out. Tap a cracker on the plate to put it back.'
      : (canEat ? 'Tap a place in the jar to put a cracker in. Tap Eat to see what is left.' : 'Tap a place in the jar to put a cracker in. Tap a cracker to take it out.')}>
      <svg viewBox="0 0 680 330" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="330" fill="#0f172a" /><Art.Defs />
        <rect x="0" y="312" width="680" height="18" fill={Art.fill.wood} />
        <line x1="0" x2="680" y1="312" y2="312" stroke="#fdba74" strokeWidth="1.5" />
        <rect x="70" y="50" width="224" height="30" rx="8" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="2" />
        <rect x="40" y="78" width="284" height="234" rx="22" fill={Art.fill.glass} fillOpacity="0.35" stroke="#a5d8ff" strokeWidth="3" />
        <path d="M58 118 V270" stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round" opacity="0.35" pointerEvents="none" />
        {find === 'eaten' ? (
          <g id="jar" onPointerDown={add} style={{ cursor: 'pointer' }}>
            <rect x="42" y="82" width="280" height="228" fill="#000" fillOpacity="0" />
            {wrapped ? (
              <g>
                <rect x="42" y="90" width="280" height="150" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2" />
                <text x="182" y="150" textAnchor="middle" dominantBaseline="middle" fontSize="44" fontWeight="800" fill="#451a03">{start}</text>
                <text x="182" y="200" textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#78350f">crackers</text>
              </g>
            ) : Array.from({ length: inJar }, (_, i) => <g key={i}>{cracker(jx(i), jy(i))}</g>)}
          </g>
        ) : (
          Array.from({ length: PLACES }, (_, i) => {
            const full = i < inJar;
            return (
              <g key={i} id={full ? 'cracker-' + i : 'place-' + i} onPointerDown={full ? take : add} style={{ cursor: 'pointer' }}>
                {hit(jx(i), jy(i))}
                {full ? cracker(jx(i), jy(i)) : place(jx(i), jy(i))}
              </g>
            );
          })
        )}
        <g transform="rotate(-3 182 276)">
          <rect x="122" y="254" width="120" height="44" rx="4" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2" />
          <text x="182" y="277" textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="800" fill="#451a03">{left + ' left'}</text>
        </g>
        <rect x="376" y="100" width="280" height={find === 'eaten' ? 132 : 80} rx="40" fill="#26334a" stroke="#e2e8f0" strokeWidth="3" />
        {find === 'eaten'
          ? Array.from({ length: onPlate }, (_, j) => (
            <g key={j} id={'eaten-' + j} onPointerDown={take} style={{ cursor: 'pointer' }}>
              {hit(px(j), py(j))}
              {cracker(px(j), py(j))}
            </g>
          ))
          : Array.from({ length: eaten }, (_, j) => <g key={j}>{j < onPlate ? cracker(px(j), py(j)) : spot(px(j), py(j))}</g>)}
        {canEat && (
          <g id="eat" onPointerDown={run} style={{ cursor: eatReady ? 'pointer' : 'default' }} opacity={eatReady ? 1 : 0.6}>
            <rect x="436" y="204" width="160" height="50" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="516" y="230" textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#e2e8f0">{ran ? 'Put back' : 'Eat'}</text>
          </g>
        )}
      </svg>
    </Panel>
  );
}
