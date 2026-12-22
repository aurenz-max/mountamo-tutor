// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PipCharacter } from './PipCharacter';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('never draws a shape with an undefined size (the browser logs an error for each)', async () => {
  const bad: string[] = [];
  const set = Element.prototype.setAttribute;
  vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
    if (String(value) === 'undefined') bad.push(`${this.tagName} ${name}`);
    set.call(this, name, value);
  });
  for (const mood of ['happy', 'thinking', 'speaking', 'listening', 'excited'] as const) {
    render(<PipCharacter mood={mood} talking={mood === 'speaking'} />);
    await new Promise(r => setTimeout(r, 60));
    cleanup();
  }
  expect(bad).toEqual([]);
});
