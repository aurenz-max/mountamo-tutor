function Display({ params, lumina }) {
  // Art kit tour (USER 2026-12-17): the model for the kit's Art. One ball in a place; each tap bounces it and plays a
  // burst. It shows Art.Scene in every place and time, Art.Shadow, Art.fill.sheen, Art.Burst and Art.Bounce, so an
  // author can copy the idioms. params.place, params.time: the Art.Scene place and time. params.taps: taps wanted.
  // params.burst: the burst a tap plays.
  const W = 680, H = 440;
  const place = String(params.place || 'meadow'), time = String(params.time || 'day'), weather = params.weather ? String(params.weather) : undefined;
  const taps = Number(params.taps) || 1, burst = String(params.burst || 'sparkle');
  const indoor = place === 'room' || place === 'bedroom' || place === 'kitchen';
  const G = indoor ? 264 : 317;
  const [n, setN] = useState(0);
  useEffect(() => {
    lumina.goal(n >= taps);
    lumina.scene({ place, time, weather: weather || 'clear', ballTaps: n });
  }, [n]);
  const tap = () => { playSound('boing'); setN(k => k + 1); };
  const bx = W / 2, by = G + 70;
  return (
    <Panel title="Art Kit Tour" caption="Tap the ball.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={place} time={time} weather={weather} ground={G} rug={indoor} front={!indoor}>
          {!indoor && place !== 'underwater' && <Art.Tree x={92} y={G + 40} s={0.9} kind={place === 'snow' ? 'pine' : 'apple'} />}
          {!indoor && place !== 'underwater' && <Art.Bush x={W - 110} y={G + 50} s={0.9} berries={place === 'farm'} />}
          {!indoor && <Art.Rock x={W - 210} y={G + 96} s={0.8} />}
          <Art.Shadow x={bx} y={by} w={110} />
          <g id="ball" onClick={tap} style={{ cursor: 'pointer' }} transform={'translate(' + bx + ' ' + by + ')'}>
            <rect x="-70" y="-130" width="140" height="140" fill="transparent" />
            <Art.Bounce play={n} kind="squash">
              <circle cx="0" cy="-52" r="52" fill="#f472b6" stroke="#831843" strokeWidth="3.5" />
              <path d="M -50 -64 Q 0 -40 50 -64 L 48 -34 Q 0 -12 -48 -34 Z" fill="#fef08a" stroke="#831843" strokeWidth="3" />
              <circle cx="0" cy="-52" r="52" fill={Art.fill.sheen} />
            </Art.Bounce>
          </g>
          <Art.Burst x={bx} y={by - 52} kind={burst} play={n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
