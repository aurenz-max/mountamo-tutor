/** What things are made of. Colours are the real paint or metal in plain daylight; the light does the rest. */
export const paint = (color, gloss = 0.55, dust = 0) => ({ color, gloss, dust });
export const M = {
  digger: paint('#f0a008', 0.55, 0.7), diggerDark: paint('#c47f06', 0.5, 0.7),
  black: paint('#1c2230', 0.45), frame: paint('#2b3445', 0.4, 0.45), graphite: paint('#3a4456', 0.35, 0.5), seat: paint('#20293a', 0.15), gap: paint('#0b1020', 0.05),
  rubber: paint('#1a1e27', 0.22), hose: paint('#141925', 0.5),
  steel: { color: '#8d97a6', metal: 1, gloss: 0.55 }, worn: { color: '#a3a7ad', metal: 1, gloss: 0.42 }, track: { color: '#67655f', metal: 0.85, gloss: 0.34, dust: 0.75 },
  chrome: { color: '#e8edf5', metal: 1, gloss: 0.92 }, dark: { color: '#4d5058', metal: 0.8, gloss: 0.4, dust: 0.6 },
  glass: { color: '#5bb8e8', clear: true, gloss: 1 },
  lamp: { color: '#fff4cf', glow: 1.2, gloss: 0.8 }, red: paint('#c8202f'), white: paint('#e9edf2'), amber: { color: '#ff9d1c', glow: 0.5, gloss: 0.7 },
};
/** Lumina's own glass, for shapes and counters: the app's cyan, blue, amber, emerald, pink and indigo. */
export const crystal = (color, solid) => ({ color, gloss: 0.9, crystal: true, solid });
