function Display({ params, lumina }) {
  // In the tent (preschool, age 3): one more and one fewer with the group out of sight. Bunnies hop into a tent, more
  // come or some leave, the flap shuts, and the child taps the card with a carrot for each bunny inside. Then that many
  // carrots land on the blanket and the bunnies come out, so the child sees whether it came out even.
  // params.first: bunnies that hop in (1-3). params.then: how many more hop in (+) or hop out again (-).
  // Nothing on screen is written. A tap on the shut tent, before a card is picked, shows the hopping again.
  const W = 680, H = 450, FEET = 290, DOOR = 300, OFF = -70;
  const first = Math.min(3, Math.max(1, Number(params.first) || 1));
  const then = Math.max(-first + 1, Math.min(3 - first, Number(params.then) || 0));
  const inside = first + then;
  const total = first + Math.max(0, then);
  const WAIT_X = [164, 102, 40], PLACE_X = [470, 547, 624];
  // The flag has its own colour for each story, so no two problems open on the same picture.
  const FLAG = then === -2 ? ['#a78bfa', '#6d28d9'] : then === -1 ? ['#fde047', '#a16207'] : first === 2 ? ['#4ade80', '#15803d'] : ['#38bdf8', '#0369a1'];
  const WORD = ['no', 'one', 'two', 'three'];

  const start = () => Array.from({ length: total }, (_, i) => ({ x: i < first ? WAIT_X[i] : OFF, seen: i < first, hops: 0, eats: 0 }));
  const [bunnies, setBunnies] = useState(start);
  const [shut, setShut] = useState(false);
  const [cards, setCards] = useState(false);
  const [ready, setReady] = useState(false);
  const [pick, setPick] = useState(0);
  const [drop, setDrop] = useState(0); // counts card picks, so each pick lands its carrots afresh
  const [out, setOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const [wobble, setWobble] = useState(0);
  const timers = useRef([]);
  const missed = useRef(false);
  const later = (ms, fn) => { timers.current.push(setTimeout(fn, ms)); };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const change = (i, more) => setBunnies(list => list.map((b, k) => (k === i ? { ...b, ...more, hops: b.hops + 1 } : b)));

  // The story: the first group goes in, a pause, then the others come or go, and the flap shuts.
  useEffect(() => {
    clear();
    setBunnies(start()); setShut(false); setCards(false); setReady(false);
    let t = 1200;
    const goIn = i => {
      later(t, () => { change(i, { x: DOOR, seen: true }); playSound('pop', { loud: 0.4 }); });
      later(t + 800, () => { setBunnies(list => list.map((b, k) => (k === i ? { ...b, seen: false } : b))); setWobble(n => n + 1); });
      t += 1100;
    };
    for (let i = 0; i < first; i++) goIn(i);
    t += 900 - 300;
    for (let j = 0; j < then; j++) goIn(first + j);
    for (let j = 0; j < -then; j++) {
      later(t, () => { change(j, { x: DOOR, seen: true }); });
      // It stands outside the door for a moment first, so coming out does not read as another one arriving.
      later(t + 500, () => { change(j, { x: OFF }); playSound('pop', { loud: 0.4 }); });
      later(t + 1300, () => { setBunnies(list => list.map((b, k) => (k === j ? { ...b, seen: false } : b))); });
      t += 1500;
    }
    later(t, () => { setShut(true); playSound('whoosh', { loud: 0.4 }); });
    later(t + 600, () => setCards(true));
    later(t + 1100, () => setReady(true));
    return clear;
  }, [round]);

  useEffect(() => {
    const rules = [];
    const add = (says, because) => { if (says !== inside && !rules.some(r => r.says === says)) rules.push({ says, because }); };
    if (then > 0) { add(then, 'counted only the last bunny'); add(first, 'missed the one that came later'); }
    else { add(-then, 'said how many left'); add(first, 'counted every bunny, the ones that left too'); }
    lumina.answer(inside, rules.sort((a, b) => a.says - b.says));
  }, []);

  useEffect(() => {
    lumina.goal(pick === inside && out && !busy);
    const story = WORD[first] + (first === 1 ? ' bunny' : ' bunnies') + ' hopped into the tent'
      + (then > 0 ? ', then ' + WORD[then] + ' more hopped in' : then < 0 ? ', then ' + WORD[-then] + ' hopped out again and left' : '');
    lumina.scene({
      story: cards ? story : WORD[first] + (first === 1 ? ' bunny waits' : ' bunnies wait') + ' on the path by the tent, then they hop',
      tentFlap: shut ? 'shut' : 'open',
      cards: cards ? 'three cards with one, two and three carrots' : 'not out yet',
      cardPicked: pick ? 'the card with ' + WORD[pick] + (pick === 1 ? ' carrot' : ' carrots') : 'none',
      blanket: out ? 'the carrots are on the blanket and the bunnies came out to it' : 'empty',
    });
  }, [shut, cards, pick, out, busy, round]);

  const choose = n => {
    if (!ready || busy) return;
    setBusy(true); setPick(n); setDrop(d => d + 1);
    playDrum('little', { loud: 0.35 });
    if (n !== inside && !missed.current) { missed.current = true; lumina.event('wrong-try', 'the card with ' + WORD[n] + (n === 1 ? ' carrot' : ' carrots')); }
    if (out) {
      // The bunnies are already out: only the carrots change.
      const here = bunnies.map((b, i) => ({ b, i })).filter(e => e.b.seen && e.b.x > DOOR).map(e => e.i);
      setBunnies(list => list.map(b => ({ ...b, eats: 0 })));
      later(600, () => here.forEach((i, k) => eat2(i, k, n)));
      later(900, () => setBusy(false));
      return;
    }
    let t = 700;
    later(t, () => { setShut(false); playSound('whoosh', { loud: 0.3 }); });
    t += 600;
    // Whoever is inside comes out, one at a time, each to its own place.
    const indoors = then >= 0 ? Array.from({ length: inside }, (_, i) => i) : Array.from({ length: inside }, (_, i) => -then + i);
    indoors.forEach((i, k) => {
      later(t, () => setBunnies(list => list.map((b, j) => (j === i ? { ...b, x: DOOR, seen: true, hops: b.hops + 1 } : b))));
      later(t + 80, () => { change(i, { x: PLACE_X[k] }); playSound('pop', { loud: 0.4 }); });
      later(t + 900, () => eat2(i, k, n));
      t += 1100;
    });
    later(t + 100, () => { setOut(true); setBusy(false); });
  };
  // The bunny in place k munches if there is a carrot in that place.
  function eat2(i, k, n) {
    if (k >= n) return;
    setBunnies(list => list.map((b, j) => (j === i ? { ...b, eats: b.eats + 1 } : b)));
    playSound('munch', { loud: 0.4 });
  }

  const again = () => {
    if (!ready || busy || pick) return;
    playSound('boing', { loud: 0.3 });
    setRound(r => r + 1);
  };

  const carrot = (x, y, s) => (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      <path d="M -3 -24 C -16 -40 -26 -34 -24 -30 C -20 -26 -10 -24 -3 -22 C -6 -40 4 -46 6 -42 C 8 -36 4 -28 1 -23 C 10 -36 24 -36 22 -31 C 18 -26 10 -22 2 -21 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M -14 -18 C -10 -26 10 -26 14 -18 C 12 2 5 24 0 34 C -5 24 -12 2 -14 -18 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="3" strokeLinejoin="round" />
      <path d="M -14 -18 C -10 -26 10 -26 14 -18 C 12 2 5 24 0 34 C -5 24 -12 2 -14 -18 Z" fill={Art.fill.shade} />
      <path d="M -10 -6 q 6 3 11 1 M 8 6 q -5 3 -9 1" fill="none" stroke="#c2410c" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );

  const tent = 'M 300 92 L 404 ' + FEET + ' L 196 ' + FEET + ' Z';
  const doorway = 'M 300 150 L 352 ' + FEET + ' L 248 ' + FEET + ' Z';
  const carrotX = [[], [0], [-22, 22], [-40, 0, 40]];

  return (
    <Panel>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <style>{'@keyframes itHop{0%{transform:translateY(0)}25%{transform:translateY(-34px)}50%{transform:translateY(0)}72%{transform:translateY(-22px)}100%{transform:translateY(0)}}'
          + '@keyframes itUp{0%{transform:translateY(60px);opacity:0}100%{transform:translateY(0);opacity:1}}'
          + '@keyframes itDrop{0%{transform:translateY(-70px);opacity:0}30%{opacity:1}75%{transform:translateY(5px)}100%{transform:translateY(0);opacity:1}}'
          + '@keyframes itWobble{0%,100%{transform:rotate(0deg)}30%{transform:rotate(-2.5deg)}65%{transform:rotate(2deg)}}'}</style>
        <Art.Scene w={W} h={H} place="meadow" ground={215} sun={{ x: 600, y: 56 }} clouds={2} life={false} decor={false}>
          <g style={{ pointerEvents: 'none' }}>
            <path d="M 0 276 Q 90 266 190 278 L 330 278 L 340 312 Q 160 322 0 310 Z" fill="#ecd19a" stroke="#c49a55" strokeWidth="3" />
            <Art.Shadow x={547} y={306} w={250} h={14} />
            <path d="M 446 262 H 648 L 668 312 H 426 Z" fill="#fff7ed" stroke="#b91c1c" strokeWidth="3" strokeLinejoin="round" />
            {[0, 1, 2, 3].map(i => <path key={'v' + i} d={'M ' + (462 + i * 50) + ' 262 h 18 l ' + (1 + i * 3) + ' 50 h -' + 22 + ' Z'} fill="#ef4444" opacity="0.45" />)}
            <path d="M 440 277 H 654 M 432 297 H 662" stroke="#ef4444" strokeOpacity="0.45" strokeWidth="9" />
          </g>

          <Art.Shadow x={300} y={FEET + 4} w={250} h={14} />
          <g id="tent" onClick={again} style={{ cursor: 'pointer' }}>
            <g key={wobble} style={{ transformOrigin: '300px ' + FEET + 'px', animation: wobble ? 'itWobble .5s ease-out' : 'none' }}>
              <path d="M 300 92 V 58" stroke="#7a4a1e" strokeWidth="5" strokeLinecap="round" />
              <path d="M 302 58 L 338 68 L 302 80 Z" fill={FLAG[0]} stroke={FLAG[1]} strokeWidth="3" strokeLinejoin="round" />
              <path d={tent} fill="#fb7165" />
              <path d={'M 300 92 L 230 ' + FEET + ' L 214 ' + FEET + ' Z M 300 92 L 386 ' + FEET + ' L 370 ' + FEET + ' Z'} fill="#fff3d6" />
              <path d={tent} fill={Art.fill.shade} />
              <path d={tent} fill="none" stroke="#b02a30" strokeWidth="3" strokeLinejoin="round" />
              <path d={doorway} fill="#5b2a1a" stroke="#b02a30" strokeWidth="3" strokeLinejoin="round" />
              {/* the two flaps: pulled to the sides when open, meeting in the middle when shut */}
              {[-1, 1].map(d => (
                <g key={d} style={{ transform: shut ? 'scaleX(1)' : 'scaleX(0.18)', transformOrigin: (300 + d * 52) + 'px ' + FEET + 'px', transition: 'transform .45s ease-out' }}>
                  <path d={'M 300 150 L ' + (300 + d * 52) + ' ' + FEET + ' L 300 ' + FEET + ' Z'} fill="#fd9a86" stroke="#b02a30" strokeWidth="3" strokeLinejoin="round" />
                  <path d={'M 300 150 L ' + (300 + d * 52) + ' ' + FEET + ' L 300 ' + FEET + ' Z'} fill={Art.fill.shade} />
                </g>
              ))}
              {shut && <circle cx="300" cy="236" r="6" fill="#fde047" stroke="#854d0e" strokeWidth="2.5" />}
            </g>
          </g>

          {bunnies.map((b, i) => (
            <g key={round + '-' + i} style={{ pointerEvents: 'none', transform: 'translate(' + b.x + 'px, ' + FEET + 'px)', opacity: b.seen ? 1 : 0, transition: 'transform .8s ease-out, opacity .15s linear' }}>
              <g key={b.hops} style={{ animation: b.hops ? 'itHop .8s ease-out' : 'none' }}>
                <Buddy kind="bunny" x={0} y={0} size={0.58} mood={b.eats ? 'happy' : 'calm'} act={b.eats ? 'eat' : null} actKey={b.eats} />
              </g>
              {b.eats > 0 && <g transform="rotate(48 15 -42)">{carrot(15, -42, 0.64)}</g>}
            </g>
          ))}

          {/* carrots on the blanket: one in each place up to the number on the card; an eaten one is with its bunny */}
          {pick > 0 && PLACE_X.slice(0, pick).map((x, k) => {
            const taken = bunnies.some(b => b.eats > 0 && b.x === x);
            return taken ? null : (
              <g key={drop + '-' + k} style={{ pointerEvents: 'none', animation: 'itDrop .5s ease-out both' }}>
                <g transform={'rotate(72 ' + (x - 4) + ' 295)'}>{carrot(x - 4, 295, 0.8)}</g>
              </g>
            );
          })}

          {/* the card shelf comes up with the cards, so there is no empty slab while the bunnies hop */}
          {cards && <g style={{ animation: 'itUp .4s ease-out both' }}>
            <path d="M 24 328 H 656 Q 668 328 668 342 V 442 H 12 V 342 Q 12 328 24 328 Z" fill="#4d9b4a" stroke="#2f6b2e" strokeWidth="3" />
            <path d="M 24 328 H 656 Q 668 328 668 342 V 442 H 12 V 342 Q 12 328 24 328 Z" fill={Art.fill.shade} />
          </g>}
          {cards && [1, 2, 3].map(n => {
            const x = 140 + (n - 1) * 200, up = pick === n;
            return (
              <g key={n} style={{ transform: 'translate(' + x + 'px, ' + (up ? 379 : 386) + 'px)', transition: 'transform .3s ease-out' }}><g style={{ animation: 'itUp .5s ease-out both' }}>
                <rect x="-75" y="-43" width="150" height="100" rx="18" fill="#000" opacity="0.22" />
                <rect id={'card-' + n} onClick={() => choose(n)} x="-75" y="-48" width="150" height="100" rx="18" fill="#fff7e6" stroke={up ? '#3b2410' : '#c9a46a'} strokeWidth={up ? 6 : 3} style={{ cursor: 'pointer' }} />
                <g style={{ pointerEvents: 'none' }}>{carrotX[n].map(dx => <g key={dx}>{carrot(dx, 6, 1.05)}</g>)}</g>
              </g></g>
            );
          })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
