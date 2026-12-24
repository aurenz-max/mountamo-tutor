function Display({ params, lumina }) {
  // Count the Sounds: a word is made of sounds, one after another. The child says the word and puts down one stone for each
  // sound they hear, or says how many. A tap on the bag puts a stone down; a tap on a stone takes it back.
  // params.word, params.emoji. params.sounds: the word's sounds in order, each { sound: 'd' } or a text to say ('sh').
  // params.slow: a help. The picture says the sounds one by one, one for each tap; the tap after the last sound says the whole word, and then it starts again.
  const W = 680, H = 440, word = String(params.word || 'dog'), sounds = Array.isArray(params.sounds) && params.sounds.length ? params.sounds : [{ sound: 'd' }, { sound: 'o' }, { sound: 'g' }], n = sounds.length;
  const [count, setCount] = useState(0), [tap, setTap] = useState({ id: null, n: 0 }), [step, setStep] = useState(0);
  useEffect(() => { lumina.answer(n, (params.wrong || []).slice(0, 3)); }, []);
  // Wait for the hands to rest: the right count is passed on the way to a bigger one.
  const [rested, setRested] = useState(0);
  useEffect(() => { const t = setTimeout(() => setRested(count), 1000); return () => clearTimeout(t); }, [count]);
  useEffect(() => { lumina.goal(rested === count && count === n); lumina.scene({ picture: word, stonesPutDown: count, ...(params.slow ? { snail: 'the picture says one sound for each tap, then the whole word' } : {}) }); }, [count, rested]);
  const poke = id => setTap(t => ({ id, n: t.n + 1 })), hop = id => (tap.id === id ? tap.n : 0);
  const COL = ['#f472b6', '#38bdf8', '#fbbf24', '#a78bfa', '#34d399'];
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={Art.places.includes(params.place) ? params.place : 'garden'} ground={270} decor={false} life={false} sun={{ x: 640, y: 40 }}>
          <g id="picture" onClick={() => { poke('picture'); if (params.slow) { const k = step % (n + 1); lumina.say(k < n ? sounds[k] : word); setStep(s => s + 1); } else lumina.say(word); }} style={{ cursor: 'pointer' }} transform="translate(340 126)">
            <rect x="-100" y="-104" width="200" height="200" rx="30" fill="#fff7e0" stroke="#8a5a2b" strokeWidth="7" /><rect x="-100" y="-104" width="200" height="200" rx="30" fill={Art.fill.shade} />
            <Art.Bounce play={hop('picture')} kind="hop"><Drawn y="0" textAnchor="middle" dominantBaseline="central" fontSize="136" style={{ pointerEvents: 'none' }}>{String(params.emoji || '🐶')}</Drawn></Art.Bounce>
            {params.slow && <Drawn lift x="-116" y="-78" textAnchor="middle" dominantBaseline="central" fontSize="66" style={{ pointerEvents: 'none' }}>🐌</Drawn>}
          </g>
          {/* a long plank for the stones: it never shows how many */}
          <g style={{ pointerEvents: 'none' }}><Art.Shadow x={400} y={404} w={480} /><rect x="176" y="372" width="470" height="24" rx="10" fill="#b5763a" /><rect x="176" y="372" width="470" height="24" rx="10" fill={Art.fill.cylinder} /></g>
          {Array.from({ length: count }, (_, i) => <g key={i} id={'stone-' + i} onClick={() => { setCount(c => Math.max(0, c - 1)); playSound('pop'); }} style={{ cursor: 'pointer' }} transform={`translate(${226 + i * 92} 332)`}>
            <Art.Bounce play={1} kind="squash"><ellipse rx="40" ry="38" fill={COL[i]} stroke="#1e293b" strokeOpacity="0.35" strokeWidth="3" /><ellipse rx="40" ry="38" fill={Art.fill.sheen} /></Art.Bounce></g>)}
          <g id="bag" onClick={() => { poke('bag'); setCount(c => Math.min(5, c + 1)); playSound('click'); }} style={{ cursor: 'pointer' }} transform="translate(88 340)">
            <Art.Shadow x={0} y={66} w={120} />
            <Art.Bounce play={hop('bag')} kind="squash"><path d="M -40 -40 Q -80 10 -62 48 Q -40 70 0 68 Q 40 70 62 48 Q 80 10 40 -40 Z" fill="#c2843f" stroke="#5b3410" strokeWidth="4" /><path d="M -40 -40 Q -80 10 -62 48 Q -40 70 0 68 Q 40 70 62 48 Q 80 10 40 -40 Z" fill={Art.fill.shade} />
              <ellipse cy="-40" rx="42" ry="13" fill="#5b3410" />{[[-18, -50], [10, -54], [26, -46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="15" fill={COL[i]} stroke="#1e293b" strokeOpacity="0.35" strokeWidth="2" />)}</Art.Bounce></g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
