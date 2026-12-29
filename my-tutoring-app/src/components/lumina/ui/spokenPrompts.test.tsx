// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LuminaPrompt } from './LuminaPrompt';
import { SpokenPrompts } from './spokenPrompts';

afterEach(cleanup);

it('a child who cannot read gets a button that says the task, not its sentence', () => {
  const say = vi.fn();
  render(<SpokenPrompts.Provider value={say}><LuminaPrompt>Which picture starts like <b>sun</b>?</LuminaPrompt><LuminaPrompt>5 frogs</LuminaPrompt></SpokenPrompts.Provider>);
  fireEvent.click(screen.getByRole('button', { name: 'Hear it again' }));
  expect(say).toHaveBeenCalledWith('Which picture starts like sun?');
  expect(screen.getByText('5 frogs').className).not.toMatch(/sr-only/);
});
it('everyone else reads it', () => {
  render(<LuminaPrompt>Which picture starts like sun?</LuminaPrompt>);
  expect(screen.queryByRole('button')).toBeNull();
});
