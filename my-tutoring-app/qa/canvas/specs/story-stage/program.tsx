function Display({ params, lumina }) {
  // A stage with a pond, ducks waiting in the wings, and a card with a number sentence. Act mode: the child taps a duck
  // in the wings to bring it on and a duck on stage to walk it off; the clapperboard ends the first part of the story,
  // and the moves after it are the second part. "Play it back" replays the two parts. Write mode: the stage shows a
  // story already acted (some ducks on the bank, more swimming in or walking away) and the child builds the card from
  // numeral and sign tiles.
  // params.mode: 'act' | 'write'. params.a, params.op ('+' | '-'), params.b: the sentence. params.dots: dot groups under
  // the numerals on the card (act mode).
  // Nothing shows whether the story or card is right: the lesson's Check does that.
  const mode = params.mode === 'write' ? 'write' : 'act';
  const a = Math.max(0, Math.min(9, Number(params.a) || 3));
  const b = Math.max(0, Math.min(9, Number(params.b) || 2));
  const op = params.op === '-' ? '-' : '+';
  const dots = params.dots === true;
  const N = 10;

  const [onStage, setOnStage] = useState([]); // duck ids on stage, in arrival order
  const [log, setLog] = useState([]); // [{ part, on: true | false }]
  const [part, setPart] = useState(1);
  const [show, setShow] = useState(null); // playback: null, 0, 1, 2
  const [snap, setSnap] = useState([]); // the stage when the first part ended
  const [card, setCard] = useState([null, null, null]);
  const [pickTile, setPickTile] = useState(null);
  const timers = useRef([]);

  const tally = p => { const m = log.filter(x => x.part === p); return { on: m.filter(x => x.on).length, off: m.filter(x => !x.on).length }; };
  const p1 = tally(1), p2 = tally(2);
  const goalMet = mode === 'write'
    ? card[0] === a && card[1] === op && card[2] === b
    // Each part is judged by its net change, so a duck tapped on by mistake and tapped back does not spoil the story.
    : part === 2 && p1.on - p1.off === a && p2.on - p2.off === (op === '+' ? b : -b);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene(mode === 'write'
      ? {
        stage: `${a} ducks stand on the bank and ${b} ${op === '+' ? 'more swim in to join them' : 'of them walk away'}`,
        card: card.map(v => (v === null ? '_' : v)).join(' '),
      }
      : {
        card: `${a} ${op} ${b}`,
        ducksOnStage: onStage.length,
        ducksInWings: N - onStage.length,
        storyPart: part,
        firstPart: `${p1.on} came on${p1.off ? `, ${p1.off} walked off` : ''}`,
        onStageWhenFirstPartEnded: part === 2 ? snap.length : 'first part not ended',
        secondPart: part === 2 ? `${p2.on} came on, ${p2.off} walked off` : 'not started',
      });
  }, [onStage, part, card, goalMet]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapWing = id => { if (show !== null) return; setOnStage(s => [...s, id]); setLog(l => [...l, { part, on: true }]); };
  const tapStage = id => { if (show !== null) return; setOnStage(s => s.filter(x => x !== id)); setLog(l => [...l, { part, on: false }]); };
  const clap = () => { if (part === 1 && log.length) { setSnap(onStage); setPart(2); } };
  const playBack = () => {
    timers.current.forEach(clearTimeout);
    setShow(0);
    timers.current = [setTimeout(() => setShow(1), 900), setTimeout(() => setShow(2), 2100), setTimeout(() => setShow(null), 3400)];
  };

  const W = 680, H = 420;
  const STAGE = { x: 190, y: 128, w: 470, h: 190 };
  const stagePos = k => ({ x: STAGE.x + 60 + (k % 6) * 70, y: STAGE.y + 60 + Math.floor(k / 6) * 70 });
  const wingPos = id => ({ x: 62 + (id % 2) * 62, y: 150 + Math.floor(id / 2) * 50 });
  // What playback shows: the stage after part 1, then after part 2.
  const shown = show === null || show === 2 ? onStage : show === 0 ? [] : snap;

  const numeral = (v, x, y, withDots) => <g>
    <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="44" fontWeight="700" fill="#0f172a">{v === '-' ? '−' : v}</text>
    {withDots && typeof v === 'number' && Array.from({ length: v }, (_, k) => <circle key={k} cx={x - ((Math.min(v, 5) - 1) * 12) / 2 + (k % 5) * 12} cy={y + 34 + Math.floor(k / 5) * 12} r="4.5" fill="#0f172a" />)}
  </g>;

  const cardBox = <g>
    <rect x="230" y="12" width="220" height={dots ? 106 : 82} rx="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
    {mode === 'act'
      ? <g>{numeral(a, 285, 50, dots)}{numeral(op, 340, 50, false)}{numeral(b, 395, 50, dots)}</g>
      : [0, 1, 2].map(k => {
        const x = 285 + k * 55;
        return <g key={k} id={'slot-' + k} onClick={() => { if (pickTile !== null) { setCard(c => c.map((v, j) => (j === k ? pickTile : v))); setPickTile(null); } else setCard(c => c.map((v, j) => (j === k ? null : v))); }} style={{ cursor: 'pointer' }}>
          <rect x={x - 24} y="24" width="48" height="54" rx="8" fill={card[k] === null ? '#e2e8f0' : '#f8fafc'} stroke="#64748b" strokeWidth="2" strokeDasharray={card[k] === null ? '6 5' : 'none'} />
          {card[k] !== null && numeral(card[k], x, 51, false)}
        </g>;
      })}
  </g>;

  const duck = (key, x, y, onClick, id) => <g key={key} id={id} onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
    <circle cx={x} cy={y} r="24" fill="transparent" />
    <Drawn x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="46" lift>🦆</Drawn>
  </g>;

  return (
    <Panel title="Story Stage" caption={mode === 'act'
      ? 'Tap a duck in the wings to bring it on, tap a duck on stage to walk it off. Tap Clap to start the next part.'
      : 'Tap a tile, then a box on the card. Tap a box to clear it.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {cardBox}
        <rect x={STAGE.x} y={STAGE.y} width={STAGE.w} height={STAGE.h} rx="14" fill="#123c2b" stroke="#34d399" strokeOpacity="0.5" strokeWidth="2" />
        <ellipse cx={STAGE.x + STAGE.w / 2} cy={STAGE.y + STAGE.h / 2 + 10} rx={STAGE.w / 2 - 20} ry={STAGE.h / 2 - 22} fill="#0b4a73" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="2" />
        {mode === 'act' && <g>
          <rect x="20" y="120" width="160" height="282" rx="12" fill="#5f1220" stroke="#fb7185" strokeWidth="2" />
        {[1, 2, 3, 4, 5, 6].map(k => <path key={'fold' + k} d={`M ${20 + k * 22.8} 124 V 398`} stroke="#fb7185" strokeOpacity="0.16" strokeWidth="6" pointerEvents="none" />)}
          <text x="100" y="140" textAnchor="middle" fontSize="15" fill="#fecaca">wings</text>
          {Array.from({ length: N }, (_, id) => id).filter(id => !shown.includes(id)).map(id => { const p = wingPos(id); return duck('w' + id, p.x, p.y + 14, () => tapWing(id), 'duck-' + id); })}
          {shown.map((id, k) => { const p = stagePos(k); return duck('s' + id, p.x, p.y, () => tapStage(id), 'duck-' + id); })}
          <g id="clap" onClick={clap} style={{ cursor: part === 1 && log.length ? 'pointer' : 'default' }} opacity={part === 1 && log.length ? 1 : 0.35}>
            <rect x="190" y="338" width="200" height="56" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="290" y="367" textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#e2e8f0">Clap</text>
          </g>
          <g id="playback" onClick={playBack} style={{ cursor: log.length ? 'pointer' : 'default' }} opacity={log.length ? 1 : 0.35}>
            <rect x="410" y="338" width="200" height="56" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="510" y="367" textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#e2e8f0">Play it back</text>
          </g>
          <text x="646" y="150" textAnchor="end" fontSize="16" fill="#e2e8f0">part {part}</text>
        </g>}
        {mode === 'write' && <g>
          {Array.from({ length: a }, (_, k) => duck('bank' + k, STAGE.x + 50 + (k % 3) * 52, STAGE.y + 50 + Math.floor(k / 3) * 56, null))}
          {Array.from({ length: b }, (_, k) => {
            const x = op === '+' ? STAGE.x + 330 + (k % 3) * 52 : STAGE.x + 330 + (k % 3) * 52;
            const y = STAGE.y + 80 + Math.floor(k / 3) * 56;
            return <g key={'mv' + k}>
              {duck('mv' + k, x, y, null)}
              <path d={op === '+' ? `M ${x + 24} ${y + 4} l 18 0` : `M ${x - 24} ${y + 4} l -18 0`} stroke="#bae6fd" strokeWidth="3" strokeDasharray="5 4" />
            </g>;
          })}
          <path d={op === '+' ? `M ${STAGE.x + 320} ${STAGE.y + 36} L ${STAGE.x + 220} ${STAGE.y + 36}` : `M ${STAGE.x + 220} ${STAGE.y + 36} L ${STAGE.x + 320} ${STAGE.y + 36}`} stroke="#fbbf24" strokeWidth="4" markerEnd="url(#arrowhead)" />
          <defs><marker id="arrowhead" markerUnits="userSpaceOnUse" markerWidth="18" markerHeight="18" refX="9" refY="9" orient="auto"><path d="M 0 0 L 18 9 L 0 18 Z" fill="#fbbf24" /></marker></defs>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, '+', '-'].map((v, k) => {
            const x = 52 + k * 52, on = pickTile === v;
            return <g key={'t' + k} id={'tile-' + (v === '+' ? 'plus' : v === '-' ? 'minus' : v)} onClick={() => setPickTile(p => (p === v ? null : v))} style={{ cursor: 'pointer' }}>
              <rect x={x - 23} y="338" width="46" height="56" rx="8" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
              <text x={x} y="367" textAnchor="middle" dominantBaseline="middle" fontSize="26" fill="#e2e8f0">{v === '-' ? '−' : v}</text>
            </g>;
          })}
        </g>}
      </svg>
    </Panel>
  );
}
