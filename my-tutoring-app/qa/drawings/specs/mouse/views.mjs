/** The parts and the inside of the mouse. */
import { bones, fourLegs, named, outside } from '../../kit/insides.mjs';

export const views = {
  topics: ["mouse", "mice"],
  whole: { says: "A mouse is tiny and very quick." },
  parts: {
    says: "Big ears hear. Whiskers feel. A long tail helps it balance.",
    shows: outside({ nose: { name: 'Whiskers', of: ['whisker', 'nose'], tells: 'They feel the way in the dark.' }, tail: { tells: 'It helps with balance.' }, feet: { tells: 'They hold on and climb.' } }),
  },
  inside: {
    says: "Its front teeth never stop growing, so it chews to keep them short.",
    build: (body) => {
      const b = fourLegs(body, { neck: null, n: [17, 0, 24], r: 0.02 }), j = named(body, 'jaw')[0].pts.at(-1), n = named(body, 'nose')[0].pts[0];
      for (const s of [1, -1]) { b.tube('front teeth', [[n[0] + 0.05, n[1] - 0.02, s * 0.012, 0.014, 0.011], [n[0] + 0.045, j[1] + 0.01, s * 0.012, 0.009, 0.01]], { k: 0.003 }); b.tube('front teeth', [[j[0] + 0.03, j[1] - 0.01, s * 0.011, 0.013, 0.01], [j[0] - 0.01, j[1] + 0.035, s * 0.011, 0.008, 0.009]], { k: 0.003 }); }
      return b;
    },
    shows: bones({ teeth: { name: 'Front teeth', hue: 'blue', of: ['front teeth'], tells: 'They never stop growing.' }, tail: { hue: 'purple', name: 'Backbone', of: ['tail bones', 'backbone', 'neck bones', 'hip'], tells: 'It goes on into the tail.' }, back: null, legs: { tells: 'They are tiny and quick.' } }),
  },
};
