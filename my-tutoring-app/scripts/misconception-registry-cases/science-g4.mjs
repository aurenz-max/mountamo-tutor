// Fictional evidence for the Grade 4 science registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'SCIENCE';
export const grade = '4';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['SCI001-04-a', 'circuit.open-means-on', ev('Predict if the bulb lights.',
    [['The switch is open', 'off', 'on'], ['The switch is closed', 'on', 'off, the electricity is shut out'], ['Both wires are joined and the switch is open', 'off', 'on, it can go through']])],
  ['SCI001-02-c', 'energy.speed-only', ev('Compare the energy given to the block in two collisions.',
    [['A bowling ball and a tennis ball, both at 2 m/s', 'the bowling ball gives more', 'the same, they have the same speed'],
     ['A large block and a small block, both at 1 m/s', 'the large block gives more', 'the same'],
     ['A metal marble and a plastic marble, both at 3 m/s', 'the metal marble gives more', 'the same, only speed counts']])],
  ['SCI002-01-c', 'wave.amplitude-bottom-to-top', ev('Read the amplitude and the wavelength from the wave graph.',
    [['Peaks at +3 cm, low points at −3 cm. Amplitude', '3 cm', '6 cm'], ['Peaks at +5 cm, low points at −5 cm. Amplitude', '5 cm', '10 cm'],
     ['Peaks at +2 cm, low points at −2 cm. Amplitude', '2 cm', '4 cm']])],
  ['SCI004-03-a', 'rock.top-layer-oldest', ev('Order the rock layers from oldest to newest. The layers lie flat.',
    [['From the bottom: sand, mud, ash', 'sand, mud, ash', 'ash, mud, sand'], ['From the bottom: shells, clay, gravel', 'shells, clay, gravel', 'gravel, clay, shells'],
     ['Which layer is the oldest?', 'the bottom layer', 'the top layer']])],
  ['SCI003-05-a', 'sense.organ-acts-alone', ev('Put the steps in order from the signal to the action.',
    [['A deer hears a twig snap and runs', 'ears, brain, legs', 'ears, legs'], ['A cat sees a mouse and pounces', 'eyes, brain, paws', 'eyes, paws'],
     ['What tells the legs to run?', 'the brain', 'the ears tell the legs']])],
  ['SCI005-05-a', 'resource.natural-means-endless', ev('Sort each resource as renewable or nonrenewable.',
    [['Coal', 'nonrenewable', 'renewable, the ground makes it'], ['Petroleum', 'nonrenewable', 'renewable, it comes from nature'], ['Iron ore', 'nonrenewable', 'renewable, it is natural']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['SCI002-01-c', null, ev('Read the amplitude and the wavelength from the wave graph.',
    [['Peaks at +3 cm, peaks 8 cm apart. Amplitude', '3 cm', '1 cm'], ['Peaks at +5 cm, peaks 4 cm apart. Amplitude', '5 cm', '17 cm'],
     ['Peaks at +2 cm, peaks 6 cm apart. Wavelength', '6 cm', '25 cm']])],
  // A consistent wrong rule that is not offered (the longest line is the highest).
  ['SCI004-05-a', null, ev('Say what the contour lines show.',
    [['Outer ring 100 m, inner ring 300 m. Which is the highest?', 'the inner ring', 'the outer ring, because it is the longest line'],
     ['Outer ring 50 m, inner ring 90 m. Which is the lowest?', 'the outer ring', 'the inner ring, because it is the shortest line'],
     ['Three rings inside each other, numbers going up to the middle. Where is the top?', 'the middle', 'the edge, because that line is the biggest']])],
];
