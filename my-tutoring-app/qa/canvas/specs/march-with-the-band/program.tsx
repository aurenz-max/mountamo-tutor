function Display({ params, lumina }) {
  // March with the band (preschool, age 4): keep a steady beat. Three friends march in a band. Tapping the band leader
  // starts them: the big drum plays a steady beat and the friends step to it. The child taps their own drum along with
  // it. Taps that come at the band's pace, one after another, keep the beat; tapping as fast as you can, or speeding up,
  // does not. On the later problems the band plays a few beats and then rests, and the child keeps the beat going alone.
  // The kit's useBeat, playDrum and steadyTaps; the friends are the kit's Buddy.
  // params.bpm: the band's pace. params.beats: 0 plays until Check, or how many beats before the band rests.
  // params.need: steady taps in a row. params.street: 'town' | 'park'. params.band: three Buddy kinds, leader first.
  // A band that rests has a bench beside it, so the child can see the band will stop.
  // It stands in the kit's Art.Scene (a park, or a meadow with the town's houses and road); every drum tap sends up notes.
  const W = 680, H = 450;
  const bpm = Number(params.bpm) || 60, beats = Number(params.beats) || 0, need = Number(params.need) || 4;
  const park = params.street === 'park';
  const [on, setOn] = useState(false);
  const [heard, setHeard] = useState(0);
  const [taps, setTaps] = useState([]);
  const beat = useBeat(bpm, on, { sound: 'big', beats });
  const playing = on && (!beats || beat.count < beats);

  useEffect(() => {
    if (!beats || !on || beat.count < beats) return;
    const t = setTimeout(() => setOn(false), beat.period);
    return () => clearTimeout(t);
  }, [beat.count, on]);

  useEffect(() => {
    lumina.goal(heard > 0 && steadyTaps(taps, beat.period) >= need);
    lumina.scene({ band: playing ? 'marching and drumming' : heard ? 'resting' : 'waiting to start', timesTheBandPlayed: heard,
      bandFriends: kinds.join(', '), benchWhereTheBandRests: beats > 0, tapsOnTheChildsDrum: taps.length, bandPace: bpm <= 70 ? 'slow' : bpm >= 95 ? 'quick' : 'walking pace' });
  }, [taps, playing, heard]);

  const start = () => { if (on) return; setHeard(h => h + 1); setOn(true); };
  const tap = () => { playDrum('little'); setTaps(t => [...t.slice(-11), performance.now()]); };

  const kinds = Array.isArray(params.band) && params.band.length === 3 ? params.band : ['bear', 'cat', 'frog'];
  return (
    <Panel title="The Parade" caption="Tap the leader to start the band. Tap your drum.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs>
          <style>{'.mbHit{animation:mbHit .18s ease-out}@keyframes mbHit{0%{transform:scale(.92)}100%{transform:scale(1)}}.mbHit{transform-box:fill-box;transform-origin:50% 50%}'}</style>
        </defs>
        <Art.Scene w={W} h={H} place={park ? 'park' : 'meadow'} ground={230} decor={!park ? false : undefined} sun={park ? { x: 330, y: 62 } : { x: 330, y: 70 }} clouds={1}>
        {park ? <g style={{ pointerEvents: 'none' }}>
          <Art.Tree x={210} y={222} s={0.6} kind="round" />
        </g> : <g style={{ pointerEvents: 'none' }}>
          {[[20, 90, '#9f3a4a'], [130, 60, '#94702a'], [470, 80, '#4650a8'], [580, 50, '#a3592a']].map(([x, y, c]) => <g key={x}><rect x={x} y={y} width="96" height={230 - y} fill={c} stroke={Art.line(c)} strokeWidth="2" /><rect x={x} y={y} width="96" height={230 - y} fill={Art.fill.shade} /><path d={`M ${x - 6} ${y} H ${x + 102} L ${x + 92} ${y - 12} H ${x + 4} Z`} fill="#64748b" />
            {[0, 1].map(r => [0, 1].map(k => <rect key={r + '-' + k} x={x + 16 + k * 40} y={y + 18 + r * 46} width="24" height="28" fill="#e0f2fe" stroke="#6ec5ff" strokeWidth="2" />))}</g>)}
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 80} 30 l 40 22 l 40 -22`} fill="none" stroke="#f472b6" strokeWidth="2" />)}
          {Array.from({ length: 9 }, (_, i) => <path key={'f' + i} d={`M ${20 + i * 80} 41 l 10 18 l 10 -16 Z`} fill={['#f472b6', '#fbbf24', '#34d399'][i % 3]} />)}
        </g>}
        {!park && <g style={{ pointerEvents: 'none' }}><rect x="0" y="230" width={W} height="220" fill="#2d4664" /><rect x="0" y="230" width={W} height="220" fill={Art.fill.shade} opacity="0.6" /><rect x="0" y="230" width={W} height="10" fill="#23354e" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 84 + 10} y="414" width="44" height="8" rx="4" fill="#f8fafc" opacity="0.7" />)}</g>}
        {kinds.map((_, i) => <Art.Shadow key={i} x={120 + i * 130} y={302} w={100} />)}

        {beats > 0 && <g transform="translate(452 192)">
          <Art.Shadow x={58} y={58} w={150} /><rect x="-4" y="22" width="8" height="34" fill="#78350f" /><rect x="112" y="22" width="8" height="34" fill="#78350f" />
          <rect x="-12" y="10" width="140" height="14" rx="4" fill="#b45309" stroke="#ffad6e" strokeWidth="2.5" /><rect x="-12" y="-16" width="140" height="12" rx="4" fill="#b45309" stroke="#ffad6e" strokeWidth="2.5" /><rect x="-12" y="10" width="140" height="14" rx="4" fill={Art.fill.wood} opacity="0.5" />
        </g>}
        {/* the band: the leader with the big drum, then two friends */}
        <g id="band" onClick={start} style={{ cursor: 'pointer' }}>
          <rect x="40" y="96" width="400" height="210" fill="transparent" />
          {kinds.map((k, i) => {
            const x = 120 + i * 130;
            return <g key={k}>
              <Buddy kind={k} x={x} y={300} size={0.72} mood={playing ? 'happy' : 'calm'} act={playing ? (i % 2 ? 'jump' : 'nod') : null} actKey={playing ? beat.count : 0} />
              {i === 0 && <g transform={`translate(${x + 4} 258)`}><g key={playing ? beat.count : 'still'} className={playing ? 'mbHit' : ''}>
                <ellipse cx="0" cy="0" rx="34" ry="10" fill="#fef3c7" stroke="#ffe26e" strokeWidth="3" /><path d="M -34 0 V 34 Q 0 46 34 34 V 0" fill="#dc2626" stroke="#ff6e6e" strokeWidth="3" /><path d="M -34 0 V 34 Q 0 46 34 34 V 0" fill={Art.fill.cylinder} />
                <path d="M -34 8 L -12 34 L 12 8 L 34 34" fill="none" stroke="#fde68a" strokeWidth="3" /></g></g>}
              {i === 1 && <Drawn x={x + 30} y="250" fontSize="46">🎺</Drawn>}
              {i === 2 && <Drawn x={x + 26} y="250" fontSize="46">🪇</Drawn>}
            </g>;
          })}
          {!heard && <g transform="translate(120 84)"><circle r="24" fill="#fde68a" stroke="#ffe26e" strokeWidth="3" /><path d="M -6 -11 L 12 0 L -6 11 Z" fill="#92400e" /></g>}
        </g>

        {/* the child's drum */}
        <g id="my-drum" onClick={tap} style={{ cursor: 'pointer' }} transform="translate(560 350)">
          <circle r="86" fill="transparent" />
          <g key={taps.length} className={taps.length ? 'mbHit' : ''}>
            <Art.Shadow x={0} y={44} w={170} />
            <path d="M -70 -30 V 30 Q 0 54 70 30 V -30" fill="#2563eb" stroke="#6e9bff" strokeWidth="4" />
            <path d="M -70 -30 V 30 Q 0 54 70 30 V -30" fill={Art.fill.cylinder} />
            <path d="M -70 -20 L -35 30 L 0 -20 L 35 30 L 70 -20" fill="none" stroke="#fde68a" strokeWidth="4" />
            <ellipse cx="0" cy="-30" rx="70" ry="20" fill="#fef9c3" stroke="#fff36e" strokeWidth="4" />
          </g>
          <path d="M 64 -90 L 20 -42" stroke="#92400e" strokeWidth="8" strokeLinecap="round" /><circle cx="18" cy="-40" r="9" fill="#fde68a" stroke="#ffe26e" strokeWidth="3" />
        </g>
        <Art.Burst x={560} y={300} kind="notes" play={taps.length || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
