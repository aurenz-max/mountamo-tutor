/** The parts of the brain. The rest of what it does cannot be seen by looking inside, so it has no other view. */
/** Which lobe the wall under the folds belongs to. */
const lobe = ([x, y]) => (y < -0.6 && x > -3.7 && x < 4.2 ? 'side' : x > 4.3 + 0.3 * Math.max(0, y) ? 'back' : x > 0.35 * y - 0.45 ? 'top' : 'front');
const of = (name) => [name, (n, p) => n === 'core' && lobe(p) === name];

export const views = {
  topics: ['brain', 'brains'],
  whole: { says: 'This is a brain. Yours is soft, and your skull keeps it safe.' },
  parts: {
    says: 'Each part of your brain is busy with its own jobs.',
    shows: [
      { name: 'Front part', hue: 'blue', of: of('front'), tells: 'It helps you plan and choose.' },
      { name: 'Top part', hue: 'amber', of: of('top'), tells: 'It feels what you touch.' },
      { name: 'Back part', hue: 'pink', of: of('back'), tells: 'It works out what you see.' },
      { name: 'Side part', hue: 'cyan', of: of('side'), tells: 'It works out what you hear.' },
      { name: 'Little brain', hue: 'purple', of: ['little'], tells: 'It helps you keep your balance.' },
      { name: 'Brain stem', hue: 'orange', of: ['stem'], tells: 'It keeps you breathing, even asleep.' },
    ],
  },
};
