'use client';
import ScaleSpectrum from '@/components/lumina/primitives/ScaleSpectrum';
import type { ScaleSpectrumData } from '@/components/lumina/types';

const g4: ScaleSpectrumData = {
  title: 'How much light gets through?',
  description: 'Some materials let light pass, some let a little through, some block it all.',
  spectrum: {
    leftLabel: 'All light passes', rightLabel: 'No light passes', leftColor: '#fde68a', rightColor: '#1e293b',
    anchors: [
      { position: 0, label: 'Clear', example: 'air' },
      { position: 25, label: 'Mostly clear', example: 'a clear plastic bag' },
      { position: 50, label: 'Some light', example: 'a lampshade' },
      { position: 75, label: 'A little light', example: 'thick curtains' },
      { position: 100, label: 'No light', example: 'a brick wall' },
    ],
  },
  items: [
    { id: 1, title: 'Window glass', description: 'A flat, clear pane in a window.', correctPosition: 4, tolerance: 8, explanation: 'You can see right through window glass, so almost all the light passes. That makes it transparent.' },
    { id: 2, title: 'Sunglasses lens', description: 'The dark plastic lens of a pair of sunglasses.', correctPosition: 30, tolerance: 15, explanation: 'You can still see through sunglasses, but the tint stops some of the light. Most light still passes.' },
    { id: 3, title: 'Wax paper', description: 'Kitchen paper coated with a thin layer of wax.', correctPosition: 55, tolerance: 15, explanation: 'Light glows through wax paper, but you cannot see shapes clearly. It is translucent: some light passes, scattered.' },
    { id: 4, title: 'Wooden door', description: 'A thick door made of wood.', correctPosition: 100, tolerance: 6, explanation: 'Wood this thick blocks all the light. It is opaque, so it casts a dark shadow.' },
    { id: 5, title: 'Frosted bathroom glass', description: 'Glass with a bumpy, cloudy surface.', correctPosition: 40, tolerance: 15, explanation: 'Frosted glass lets a lot of light in, but the bumps scatter it, so you only see blurry shapes.' },
  ],
};

/** Try the scale spectrum without a lesson: /lumina/lab/scale-spectrum (grade 4). The component uses no AI hook. */
export default function ScaleSpectrumLab() {
  return <div className="py-8 px-4"><ScaleSpectrum data={g4} instanceId="lab" /></div>;
}
