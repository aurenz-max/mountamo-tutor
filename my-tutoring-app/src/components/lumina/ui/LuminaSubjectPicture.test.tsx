// @vitest-environment jsdom
/**
 * PRINCIPLES.md 8: a profile of a thing the library has drawn shows our drawing at once, and asks the image model only
 * when the library has none.
 */
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { drawnThingNamed } from '../things/things';

vi.mock('../hooks/useLuminaAI', () => ({ useLuminaAI: () => ({ sendText: vi.fn(), isAudioPlaying: false, isConnected: true }) }));
vi.mock('../utils/SoundManager', () => ({ SoundManager: new Proxy({}, { get: () => vi.fn() }) }));

import SpeciesProfile from '../primitives/biology-primitives/SpeciesProfile';

describe('drawnThingNamed', () => {
  it('finds a drawing by its whole name, in any case and as a plural', () => {
    expect(drawnThingNamed('Polar Bear')?.id).toBe('polar-bear');
    expect(drawnThingNamed('bulldozer')?.id).toBe('bulldozer');
    expect(drawnThingNamed('Fire Engine')?.id).toBe('fire-truck');
    expect(drawnThingNamed('owls')?.id).toBe('owl');
    // A name is first the drawing's own: a bat is the animal, not the cricket bat; a mouse is not the computer's.
    expect(drawnThingNamed('Bat')?.id).toBe('bat');
    expect(drawnThingNamed('Mouse')?.id).toBe('mouse');
    expect(drawnThingNamed('Train')).toBeNull();
  });
  it('never shows a near kind as the thing itself', () => {
    expect(drawnThingNamed('Poison Dart Frog')).toBeNull();
    expect(drawnThingNamed('Sea Lion')).toBeNull();
    expect(drawnThingNamed('')).toBeNull();
    expect(drawnThingNamed(undefined)).toBeNull();
  });
});

const profile = (commonName: string) => render(<SpeciesProfile data={{
  commonName, scientificName: 'x', imagePrompt: `a ${commonName} in the wild`, gradeBand: 'K-2', category: 'mammal',
} as never} />);

describe('a profile shows the library drawing first', () => {
  it('shows our polar bear and no button to make a picture', () => {
    const { container, queryByText } = profile('Polar Bear');
    expect(container.querySelector('[data-subject-picture="polar-bear"] img')).not.toBeNull();
    expect(queryByText(/Generate Visual/)).toBeNull();
    cleanup();
  });
  it('keeps the request for a picture when the library has none', () => {
    const { container, queryByText } = profile('Poison Dart Frog');
    expect(container.querySelector('[data-subject-picture]')).toBeNull();
    expect(queryByText(/Generate Visual/)).not.toBeNull();
    cleanup();
  });
});
