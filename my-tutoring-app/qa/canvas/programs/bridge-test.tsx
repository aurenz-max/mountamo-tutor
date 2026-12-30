// Bridge test (K engineering). Little bridges stand side by side over water. In a predict round the child first marks what they think
// (it holds, or it falls), then puts the bricks on and watches, then marks what really happened. In a compare round the child loads
// each bridge a brick at a time until it breaks, and puts the ribbon on the one that works better. The bridges bend and break the
// way their stuff and shape would: thin paper bends, folded paper is stiff, wood is strong, and a post under the middle helps.
// params.round: 'predict' | 'compare'. params.bridges: 2 or 3 keys of BRIDGES. params.bricks: how many bricks one test puts on (predict, 1 to 3).
// In a compare round the ribbon counts once every weaker bridge has been loaded until it broke and the winner still stands with as many
// bricks as the others held (a child who loads them in turn can stop when the last of the others breaks): the test is the evidence. In a predict round what was seen can be marked only after the test.
// params.title: the Panel's title. params.say: { choices } the bridge names the ask offers; params.wrong: [{ says, because }].
// A sheet folded like a fan, its folds running from bank to bank: that is the way folding makes paper stiff.
function Pleats({ x1, x2, y, sag = 0, n = 6, d = 4.4 }) {
  const m = (x1 + x2) / 2, edge = i => (i % 2 ? 7 : 0);
  return <g>{Array.from({ length: n }, (_, i) => { const a = y + i * d, b = a + d, o = edge(i), q = edge(i + 1); return <path key={i} d={`M ${x1 - o} ${a} Q ${m} ${a + sag * 2} ${x2 + o} ${a} L ${x2 + q} ${b} Q ${m} ${b + sag * 2} ${x1 - q} ${b} Z`} fill={i % 2 ? '#93a9c9' : '#ffffff'} stroke="#475569" strokeWidth="0.8" />; })}</g>;
}
function Display({ params, lumina }) {
  // name, drawn as, how many bricks it holds
  const BRIDGES = { paper: ['flat paper', 'paper', 0], folded: ['folded paper', 'folded', 3], card: ['cardboard', 'card', 1], cardpost: ['cardboard with a post', 'card', 3, 1], wood: ['wood', 'wood', 5], thin: ['a thin stick', 'stick', 1], paperpost: ['flat paper with a post', 'paper', 1, 1], blocks: ['block arch', 'arch', 5], foldpost: ['folded paper with a post', 'folded', 4, 1] };
  const given = (Array.isArray(params.bridges) ? params.bridges : []).filter(b => BRIDGES[b]).slice(0, 3), bridges = given.length >= 2 ? given : ['paper', 'wood'];
  const predict = params.round !== 'compare', load = Math.max(1, Math.min(3, Number(params.bricks) || 1)), MAX = 6;
  const W = 680, H = predict ? 462 : 420, n = bridges.length, BW = (W - 16) / n, SH = 262;
  const [on, setOn] = useState({}), [guess, setGuess] = useState({}), [saw, setSaw] = useState({}), [ribbon, setRibbon] = useState(null);
  const count = b => on[b] || 0, broke = b => count(b) > BRIDGES[b][2];
  const add = b => { if (predict ? !guess[b] || count(b) : broke(b) || count(b) >= MAX) return; const next = predict ? load : count(b) + 1; setOn(o => ({ ...o, [b]: next })); setTimeout(() => (next > BRIDGES[b][2] ? playSound('splash', { loud: 0.6 }) : playDrum('tap', { loud: 0.6 })), 420); };
  const turn = (set, b, mark) => { set(o => ({ ...o, [b]: o[b] === mark ? null : mark })); lumina.say(mark === 'holds' ? 'It holds' : 'It falls'); };
  const best = Math.max(...bridges.map(b => BRIDGES[b][2]));
  const now = JSON.stringify([on, guess, saw, ribbon]);
  useEffect(() => {
    lumina.goal(predict ? bridges.every(b => guess[b] && count(b) > 0 && saw[b] === (load > BRIDGES[b][2] ? 'falls' : 'holds')) : !!ribbon && BRIDGES[ribbon][2] === best && bridges.every(b => BRIDGES[b][2] === best || broke(b)) && count(ribbon) >= Math.max(1, ...bridges.filter(b => b !== ribbon).map(b => BRIDGES[b][2])));
    lumina.scene({ bridges: bridges.map(b => `the bridge made of ${BRIDGES[b][0]}: ${count(b) ? `${count(b)} brick${count(b) > 1 ? 's' : ''} put on, ${broke(b) ? 'it broke and fell in the water' : 'it is still standing'}` : 'no bricks yet'}`),
      ...(predict ? { bricksInATest: load, theChildsGuess: bridges.map(b => `${BRIDGES[b][0]}: ${guess[b] || 'no guess yet'}`), theChildsRecord: bridges.map(b => `${BRIDGES[b][0]}: ${saw[b] || 'not marked yet'}`) } : { ribbonIsOn: ribbon ? `the bridge made of ${BRIDGES[ribbon][0]}` : 'none' }) });
  }, [now]);
  useEffect(() => {
    const q = params.say;
    if (!q || !Array.isArray(q.choices)) return;
    const b = bridges.find(k => BRIDGES[k][2] === best);
    if (bridges.filter(k => BRIDGES[k][2] === best).length === 1) lumina.answer(BRIDGES[b][0], Array.isArray(params.wrong) ? params.wrong : [], q.choices);
  }, []);

  const brick = (x, y, k) => <g key={k} transform={`translate(${x} ${y})`}><rect x="-19" y="-15" width="38" height="15" rx="2" fill="#c2452d" stroke="#fdba8c" strokeWidth="1.5" /><path d="M -10 -15 v 5 h 20 v -5" fill="#8f2f1d" opacity="0.7" /></g>;
  const bridge = b => {
    const [name, look, , post] = BRIDGES[b], c = BW / 2, L = 34, R = BW - 34, Y = 146, k = count(b), down = broke(b), bend = down ? 0 : look === 'wood' || look === 'arch' || post ? 0 : k * (look === 'folded' ? 3 : 9);
    const col = { paper: '#f8fafc', folded: '#f8fafc', card: '#c99a5b', wood: '#a86a30', stick: '#d6a463', arch: '#38bdf8' }[look], T = { paper: 4, folded: 24, card: 8, wood: 16, stick: 6, arch: 16 }[look];
    const deck = (x1, x2, sag) => (look === 'folded' ? <Pleats x1={x1 + 6} x2={x2 - 6} y={Y} sag={sag} d={4} />
      : <g><path d={`M ${x1} ${Y} Q ${(x1 + x2) / 2} ${Y + sag * 2} ${x2} ${Y} v ${T} Q ${(x1 + x2) / 2} ${Y + T + sag * 2} ${x1} ${Y + T} Z`} fill={col} stroke={look === 'paper' ? '#cbd5e1' : '#fde68a'} strokeWidth="1.5" />{look === 'wood' && <path d={`M ${x1 + 14} ${Y + 6} H ${x2 - 20} M ${x1 + 30} ${Y + 11} H ${x2 - 40}`} stroke="#6b3f1a" strokeWidth="2" />}{look === 'card' && <path d={`M ${x1 + 8} ${Y + 4} Q ${(x1 + x2) / 2} ${Y + 4 + sag * 2} ${x2 - 8} ${Y + 4}`} stroke="#7a5426" strokeWidth="2" strokeDasharray="4 3" fill="none" />}</g>);
    const bed = <path d={`M 0 250 Q ${c} 242 ${BW} 250 V 272 H 0 Z`} fill="#c99a5b" />;
    const water = <g><rect x="0" y="212" width={BW} height="60" fill="#1577ad" /><path d={`M 0 212 ${'q 10 -6 20 0 t 20 0 '.repeat(9)}`} stroke="#bae6fd" strokeWidth="3" fill="none" /></g>;
    return <g><rect width={BW} height={SH} fill="#24477e" /><rect width={BW} height={SH} fill={Art.fill.shade} opacity="0.4" />
      {down && <g key="broke" className="btFall">{[-1, 1].map(s => <g key={s} transform={`rotate(${s * -24} ${c + s * (c - 46)} ${Y})`}><rect x={s < 0 ? L : c + 4} y={Y} width={c - L - 4} height={Math.max(5, T * 0.7)} fill={col} stroke="#fde68a" strokeWidth="1" /></g>)}{Array.from({ length: k }, (_, i) => brick(c + (i % 2 ? 22 : -20) + (i > 1 ? 4 : 0), 222 + Math.floor(i / 2) * 14, i))}</g>}
      {bed}{post && <g transform={down ? `rotate(38 ${c} 240)` : ''}><rect x={c - 8} y={Y + T} width="16" height={248 - Y - T} fill="#a86a30" stroke="#f0b574" strokeWidth="1.5" /></g>}
      {look === 'arch' && !down && <path d={`M ${L} 226 V ${Y + 8} H ${R} V 226 H ${R - 22} Q ${R - 30} ${Y + 34} ${c} ${Y + 32} Q ${L + 30} ${Y + 34} ${L + 22} 226 Z`} fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />}
      {!down && deck(L - 12, R + 12, bend)}
      {[0, 1].map(s => <g key={s}><rect x={s ? R - 2 : 0} y={Y + 2} width={36} height={SH - Y} fill="#2f7d3f" /><rect x={s ? R - 2 : 0} y={Y + 2} width={36} height={SH - Y} fill={Art.fill.shade} opacity="0.5" /></g>)}
      {!down && deck(L - 12, R + 12, bend)}
      <g opacity="0.72">{water}</g>{[0, 1].map(s => <rect key={s} x={s ? R + 4 : 0} y="206" width={30} height="60" fill="#256b45" />)}
      {!down && Array.from({ length: k }, (_, i) => <g key={i} className="btDrop">{brick(c + (k > 1 ? (i % 2 ? 20 : -20) : 0), Y + bend - Math.floor(i / 2) * 15, i)}</g>)}
      <rect x={c - 96 < 4 ? 4 : c - 96} y="10" width={Math.min(192, BW - 8)} height="26" rx="13" fill="#0f172a" fillOpacity="0.75" /><text x={c} y="28" fontSize="15" fontWeight="700" fill="#e2e8f0" textAnchor="middle">{name}</text></g>;
  };
  const mark = (m, x, y, sel, id, click, dim) => <g key={id} id={id} role="button" aria-label={m} onClick={dim ? undefined : click} opacity={dim ? 0.35 : 1} style={{ cursor: dim ? 'default' : 'pointer' }}><rect x={x - 30} y={y - 25} width="60" height="50" rx="12" fill={sel ? '#e2e8f0' : '#1b2a4c'} stroke={sel ? '#fff' : '#8fb4e8'} strokeWidth={sel ? 4 : 2} />
    <g style={{ pointerEvents: 'none' }} transform={`translate(${x} ${y})`} stroke={sel ? '#0f172a' : '#e2e8f0'} strokeWidth="5" strokeLinecap="round" fill="none">{m === 'holds' ? <g><path d="M -20 4 H 20" /><rect x="-8" y="-13" width="16" height="12" rx="2" fill="#c2452d" stroke="none" /></g> : <g><path d="M -20 -4 L -4 10 M 20 -4 L 4 10" /><rect x="-8" y="8" width="16" height="11" rx="2" fill="#c2452d" stroke="none" /></g>}</g></g>;
  const rowIcon = (k, y) => <g transform={`translate(26 ${y})`} style={{ pointerEvents: 'none' }}><Drawn thing={k} x={0} y={0} fontSize="34" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g>;
  return (
    <Panel title={params.title || 'Bridge Test'} caption={predict ? 'Mark your guess. Then tap the bricks to test. Then mark what you saw.' : 'Tap the bricks to put one on. Tap the ribbon to give it to a bridge.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <style>{`.btDrop{animation:btDrop .45s ease-in both}@keyframes btDrop{from{transform:translateY(-120px)}to{transform:none}}.btFall{animation:btFall .5s ease-in both}@keyframes btFall{from{transform:translateY(-54px)}to{transform:none}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        {bridges.map((b, i) => { const x = 8 + BW * i, c = BW / 2, spent = predict ? !guess[b] || !!count(b) : broke(b) || count(b) >= MAX; return <g key={b} transform={`translate(${x} 0)`}>
          <clipPath id={'bt' + i}><rect x="3" y="4" width={BW - 6} height={SH - 4} rx="14" /></clipPath><g clipPath={`url(#bt${i})`}>{bridge(b)}</g><rect x="3" y="4" width={BW - 6} height={SH - 4} rx="14" fill="none" stroke="#8fb4e8" strokeWidth="2" /><rect id={'name-' + b} x="3" y="4" width={BW - 6} height="44" fill="transparent" style={{ cursor: 'pointer' }} onClick={() => lumina.say(BRIDGES[b][0])} />
          {predict && <g>{mark('holds', c - 24, 296, guess[b] === 'holds', 'guess-holds-' + b, () => turn(setGuess, b, 'holds'), !!count(b))}{mark('falls', c + 42, 296, guess[b] === 'falls', 'guess-falls-' + b, () => turn(setGuess, b, 'falls'), !!count(b))}</g>}
          <g id={'test-' + b} role="button" aria-label="put the bricks on" onClick={() => add(b)} opacity={spent ? 0.35 : 1} style={{ cursor: spent ? 'default' : 'pointer' }}><rect x={c - 58} y={predict ? 332 : 276} width="116" height="54" rx="14" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="2.5" /><g style={{ pointerEvents: 'none' }}>{Array.from({ length: predict ? load : 1 }, (_, k) => brick(c + 14 + (k % 2 ? 20 : predict && load > 1 ? -20 : 0) * 0.9, (predict ? 378 : 320) - Math.floor(k / 2) * 15 - (predict && load > 2 ? 0 : 8), k))}<path d={`M ${c - 38} ${predict ? 346 : 290} v 24 m -9 -9 l 9 9 l 9 -9`} stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g></g>
          {predict && <g>{mark('holds', c - 24, 424, saw[b] === 'holds', 'saw-holds-' + b, () => turn(setSaw, b, 'holds'), !count(b))}{mark('falls', c + 42, 424, saw[b] === 'falls', 'saw-falls-' + b, () => turn(setSaw, b, 'falls'), !count(b))}</g>}
          {!predict && <g style={{ pointerEvents: 'none' }}>{brick(c + 82, 300, 'n')}<text x={c + 82} y="326" fontSize="24" fontWeight="800" textAnchor="middle" fill="#fef3c7">{count(b)}</text></g>}
          {!predict && <g id={'ribbon-' + b} role="button" aria-label={'ribbon for ' + BRIDGES[b][0]} onClick={() => { setRibbon(r => (r === b ? null : b)); playSound('pop', { loud: 0.35 }); }} style={{ cursor: 'pointer' }}><rect x={c - 42} y="342" width="84" height="70" rx="16" fill="#1b2a4c" stroke={ribbon === b ? '#fff' : '#8fb4e8'} strokeWidth={ribbon === b ? 4 : 2} strokeDasharray={ribbon === b ? 'none' : '8 6'} /><g style={{ pointerEvents: 'none', opacity: ribbon === b ? 1 : 0.28 }}><Drawn thing="gold-medal" x={c} y={376} fontSize="50" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g></g>}
        </g>; })}
        {predict && bridges.map((b, i) => <g key={b} transform={`translate(${8 + BW * i + BW / 2 - 104} 0)`}>{rowIcon('thinking-face', 296)}{rowIcon('eyes', 424)}</g>)}
      </svg>
    </Panel>
  );
}
