function Display({ params, lumina }) {
  // Make It Happen (kindergarten grammar, 2026-12-30): the child tells a sentence and the world acts it out. Two or
  // three animal friends stand in a meadow. The ask names one of them and what the sentence must have: who and what
  // they do, a word for how it looks, or two things joined with and. The child says the sentence out loud (the tutor
  // judges it against lumina.answer({ tell, has, example }); the words the child says (useHeard) reach the page at once and the
  // friend does what the words say: "the happy bear sleeps" and the bear smiles and sleeps). A child who does not talk
  // builds the same sentence with picture tiles (each tile says its word), and the strip of tiles is the goal.
  // params.friends: kinds on stage (bear, dog, cat, bunny, frog, lion, mouse, fox). params.about: the one to tell about.
  // params.has: 'who-does' | 'describes' | 'and'. params.actions / params.looks: the tiles offered.
  const W = 680, H = 552, GROUND = 250;
  const KINDS = ['bear', 'dog', 'cat', 'bunny', 'frog', 'lion', 'mouse', 'fox'];
  const ALIAS = { bunny: ['bunny', 'rabbit'], dog: ['dog', 'puppy'], cat: ['cat', 'kitty', 'kitten'], bear: ['bear', 'teddy'], frog: ['frog'], lion: ['lion'], mouse: ['mouse'], fox: ['fox'] };
  const ACTS = {
    jumps: { act: 'jump', pic: '🤸', words: ['jump', 'jumps', 'jumped', 'jumping', 'hop', 'hops'] },
    dances: { act: 'dance', pic: '💃', words: ['dance', 'dances', 'danced', 'dancing', 'sing', 'sings', 'play', 'plays', 'wiggle', 'wiggles'] },
    sleeps: { act: 'sleep', pic: '😴', words: ['sleep', 'sleeps', 'slept', 'sleeping', 'naps', 'nap'] },
    eats: { act: 'eat', pic: '🍽️', words: ['eat', 'eats', 'ate', 'eating'] },
    waves: { act: 'wave', pic: '👋', words: ['wave', 'waves', 'waved', 'waving'] },
    spins: { act: 'spin', pic: '🌀', words: ['spin', 'spins', 'spun', 'spinning', 'twirl', 'twirls', 'flip', 'flips', 'handstand', 'cartwheel', 'somersault', 'tumble', 'tumbles', 'roll', 'rolls'] },
    hides: { act: 'hide', pic: '🙈', words: ['hide', 'hides', 'hid', 'hiding'] },
  };
  const LOOKS = {
    happy: { mood: 'happy', pic: '😀', words: ['happy', 'glad', 'smiley'] },
    sad: { mood: 'sad', pic: '😢', words: ['sad', 'unhappy'] },
    sleepy: { mood: 'sleepy', pic: '🥱', words: ['sleepy', 'tired'] },
    big: { size: 1.25, words: ['big', 'huge', 'giant', 'large'] },
    little: { size: 0.7, words: ['little', 'small', 'tiny'] },
  };
  const has = ['who-does', 'describes', 'and'].includes(params.has) ? params.has : 'who-does';
  const friends = (Array.isArray(params.friends) ? params.friends : ['frog', 'bear']).filter(k => KINDS.includes(k)).slice(0, 3);
  const about = friends.includes(params.about) ? params.about : friends[0];
  const actions = (Array.isArray(params.actions) ? params.actions : ['jumps', 'sleeps', 'dances', 'eats']).filter(a => ACTS[a]).slice(0, 4);
  const looks = (Array.isArray(params.looks) ? params.looks : ['happy', 'sad', 'big', 'little']).filter(l => LOOKS[l]).slice(0, 4);
  const example = has === 'describes' ? `The ${looks[0]} ${about} ${actions[0]}.`
    : has === 'and' ? `The ${about} ${actions[0]} and ${actions[1]}.` : `The ${about} ${actions[0]}.`;

  // The sentence the hands built: { who, look, does, does2 }. A tile tap fills its slot; a strip tap empties it.
  const [strip, setStrip] = useState({ who: null, look: null, does: null, does2: null });
  // What the stage is acting out: from a full strip, or from the sentence the child said (useHeard).
  const [show, setShow] = useState(null);
  const [play, setPlay] = useState(0);
  const [tapped, setTapped] = useState({});
  const bump = id => setTapped(t => ({ ...t, [id]: (t[id] || 0) + 1 }));

  useEffect(() => { lumina.answer({ tell: `the ${about}`, has: [has], example }); }, []);

  const full = !!strip.who && !!strip.does && (has !== 'describes' || !!strip.look) && (has !== 'and' || (!!strip.does2 && strip.does2 !== strip.does));
  const met = full && strip.who === about;
  // A full strip plays itself out, whichever friend it names: the world answers, it never says right or wrong.
  useEffect(() => {
    if (!full) return;
    setShow({ who: strip.who, look: strip.look, acts: [strip.does, strip.does2].filter(Boolean) });
    setPlay(p => p + 1);
  }, [full, strip.who, strip.look, strip.does, strip.does2]);

  // The sentence said out loud and credited: the friend it names does what it says. Heard words never meet the goal.
  // The friend acts out what the child says as soon as it is heard, while the tutor answers (12-30: a sentence acted out
  // only on the tutor's credit arrived after the next problem had opened). Like a full strip, it never says right or wrong.
  const actOut = text => {
    const who = friends.find(k => heardWord(text, ALIAS[k])) || null;
    if (!who) return;
    const look = Object.keys(LOOKS).find(l => heardWord(text, LOOKS[l].words)) || null;
    const acts = Object.keys(ACTS).filter(a => heardWord(text, ACTS[a].words)).slice(0, 2);
    setShow({ who, look, acts });
    setPlay(p => p + 1);
    playSound('chime', { loud: 0.4 });
  };
  useHeard((text, done) => { if (done) actOut(text); });
  useSaid(actOut);

  // The acted moves, one after the other.
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    if (!show || show.acts.length < 2) return;
    const t = setTimeout(() => setStep(1), 1400);
    return () => clearTimeout(t);
  }, [play]);

  const words = s => [s.look ? 'the ' + s.look : 'the', s.who, s.does, s.does2 ? 'and ' + s.does2 : null].filter(Boolean).join(' ');
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      friends: friends.map(k => 'the ' + k),
      tilesInTheSentence: strip.who || strip.look || strip.does ? words(strip) : 'none yet',
      acting: show ? `the ${show.who}${show.look ? ', looking ' + show.look : ''}${show.acts.length ? ', ' + show.acts.join(' and ') : ''}` : 'nobody yet',
    });
  }, [strip, show]);

  const pick = (slot, value, word) => {
    lumina.say(word);
    bump(slot + '-' + value);
    playSound('pop', { loud: 0.35 });
    setStrip(s => {
      if (slot === 'does' && has === 'and' && s.does && s.does !== value && !s.does2) return { ...s, does2: value };
      return { ...s, [slot]: value };
    });
  };
  const clear = slot => setStrip(s => ({ ...s, [slot]: null, ...(slot === 'does' ? { does: s.does2, does2: null } : {}) }));

  // The stage.
  const xs = friends.length === 3 ? [150, 340, 530] : [220, 460];
  const actOf = k => (show && show.who === k && show.acts.length ? ACTS[show.acts[Math.min(step, show.acts.length - 1)]].act : null);
  const moodOf = k => (show && show.who === k && show.look && LOOKS[show.look].mood ? LOOKS[show.look].mood : 'calm');
  const sizeOf = k => (show && show.who === k && show.look && LOOKS[show.look].size ? LOOKS[show.look].size : 1) * (friends.length === 3 ? 0.72 : 0.85);

  const tile = (id, x, y, onTap, face, word, on) => (
    <g key={id} id={id} onClick={onTap} style={{ cursor: 'pointer' }}>
      <Art.Bounce play={tapped[id] || 0} kind="squash">
        <rect x={x - 38} y={y - 34} width="76" height="68" rx="12" fill="#60a5fa" fillOpacity={on ? 0.28 : 0.1} stroke="#60a5fa" strokeOpacity={on ? 1 : 0.7} strokeWidth={on ? 4 : 2} />
        <g transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>{face}</g>
      </Art.Bounce>
      <title>{word}</title>
    </g>
  );
  const sizeFace = l => <circle r={l === 'big' ? 24 : 11} fill="#fbbf24" stroke={Art.line('#fbbf24')} strokeWidth="3" />;
  const emoji = (p, s = 34) => <text textAnchor="middle" dominantBaseline="central" fontSize={s}>{p}</text>;
  const mini = k => <Buddy kind={k} x={0} y={28} size={0.3} mood="calm" />;

  const rows = [
    { name: 'who', y: 358, items: friends.map(k => ({ v: k, word: k, face: mini(k) })) },
    ...(has === 'describes' ? [{ name: 'look', y: 434, items: looks.map(l => ({ v: l, word: l, face: LOOKS[l].pic ? emoji(LOOKS[l].pic) : sizeFace(l) })) }] : []),
    { name: 'does', y: has === 'describes' ? 510 : 434, items: actions.map(a => ({ v: a, word: a, face: emoji(ACTS[a].pic) })) },
  ];
  const slots = ['look', 'who', 'does', 'does2'].filter(s => (s !== 'look' || has === 'describes') && (s !== 'does2' || has === 'and'));
  const slotFace = (s, v) => (s === 'who' ? mini(v) : s === 'look' ? (LOOKS[v].pic ? emoji(LOOKS[v].pic, 28) : sizeFace(v)) : emoji(ACTS[v].pic, 28));

  return (
    <Panel title="Make It Happen" caption="Say it, or tap a picture in each row.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={GROUND} life={false} decor={false} sun={{ x: 620, y: 50 }}>
          <g style={{ pointerEvents: 'none' }}>
            {friends.map((k, i) => <g key={k}>
              <Art.Shadow x={xs[i]} y={GROUND + 4} w={110 * sizeOf(k)} h={7} />
              <Art.Bounce play={show && show.who === k ? play * 10 + step : 0} kind="hop">
                <Buddy id={'friend-' + k} kind={k} x={xs[i]} y={GROUND} size={sizeOf(k)} mood={moodOf(k)} act={actOf(k)} actKey={play * 10 + step} />
              </Art.Bounce>
            </g>)}
            {show && <Art.Burst x={xs[friends.indexOf(show.who)] || W / 2} y={GROUND - 10} kind="sparkle" play={play} />}
          </g>
          {/* The sentence strip: the tiles chosen, in sentence order. A tap on one takes it back. */}
          <rect x="110" y="250" width="460" height="64" rx="14" fill="#0f172a" fillOpacity="0.45" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="2" style={{ pointerEvents: 'none' }} />
          {slots.map((s, i) => {
            const x = 340 + (i - (slots.length - 1) / 2) * 92, v = strip[s];
            return v
              ? <g key={s} id={'strip-' + s} onClick={() => clear(s)} style={{ cursor: 'pointer' }}>
                  <rect x={x - 40} y="256" width="80" height="52" rx="10" fill="#1e293b" stroke="#93c5fd" strokeWidth="2" />
                  <g transform={`translate(${x} 282)`} style={{ pointerEvents: 'none' }}>{slotFace(s === 'does2' ? 'does' : s, v)}</g>
                </g>
              : <rect key={s} x={x - 40} y="256" width="80" height="52" rx="10" fill="none" stroke="#e2e8f0" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />;
          })}
          {rows.map(r => r.items.map((it, i) => {
            const x = 340 + (i - (r.items.length - 1) / 2) * 96;
            const on = strip[r.name] === it.v || (r.name === 'does' && strip.does2 === it.v);
            return tile(`${r.name}-${it.v}`, x, r.y, () => pick(r.name, it.v, it.word), it.face, it.word, on);
          }))}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
