// @vitest-environment jsdom
import React from 'react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import list from '../things/changes.json';
import { changeIn, changeOf } from '../things/changes';
import { LuminaChange } from './LuminaChange';

const film = () => document.querySelector<HTMLImageElement>('[data-picture="moving"]');
let made = 0;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => new Blob(['<svg/>']) })));
  URL.createObjectURL = () => `blob:${++made}`;
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const wait = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe('the changes', () => {
  it('have their files, and steps in order that begin at the start', () => {
    for (const id of Object.keys(list)) {
      const c = changeOf(id)!, at = c.steps.map(s => s[0]);
      for (const f of [c.file, c.still]) expect(existsSync(resolve('public/changes', f)), f).toBe(true);
      expect(at[0]).toBe(0);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(at[at.length - 1]).toBeLessThan(1);
    }
    expect(changeOf('constructor')).toBeNull();
  });
  it.each([
    ['The life cycle of a butterfly', 'butterfly'], ['How a caterpillar becomes a butterfly', 'butterfly'], ['How do seeds grow into plants?', 'sunflower'], ['Life Cycle of a Plant', 'sunflower'],
    ['How an egg hatches into a chick', 'chick'], ['Life cycle of a chicken', 'chick'], ['Phases of the Moon', 'moon'], ['Why does the moon change shape?', 'moon'], ['How ice melts', 'ice-cube'],
  ])('belong to the topic %s', (topic, id) => expect(changeIn(topic)).toBe(id));
  it.each(['Parts of a butterfly', 'How a bean plant grows', 'Life cycle of a frog', 'The water cycle', 'How plants make food', 'Life cycle of a sea turtle', 'Eclipses and moon phases', 'How a power plant works', 'Melting glaciers and sea ice', 'Growing up', 'How chickens and plants grow'])(
    'are not shown for %s', topic => expect(changeIn(topic)).toBeUndefined());
});

describe('a change that plays once', () => {
  it('says each step, stays at its end, and plays from the start again at a tap', async () => {
    render(<LuminaChange change="ice-cube" />);
    await wait();
    const c = changeOf('ice-cube')!, first = film()!.src;
    fireEvent.load(film()!);
    await wait();
    expect(screen.getByText(c.steps[0][1])).toBeTruthy();
    await wait(c.seconds * 600);
    expect(screen.getByText(c.steps[2][1])).toBeTruthy();
    await wait(c.seconds * 500);
    expect(film()).toBeNull();
    expect(screen.getByText(c.says)).toBeTruthy();
    fireEvent.click(document.querySelector('[data-moving]')!);
    await wait();
    // The same address would show the end of the first run.
    expect(film()!.src).not.toBe(first);
  });
  it('starts over when it is tapped halfway', async () => {
    render(<LuminaChange change="ice-cube" />);
    await wait();
    const c = changeOf('ice-cube')!, first = film()!.src;
    fireEvent.load(film()!);
    await wait(c.seconds * 600);
    fireEvent.click(screen.getByText('Play again'));
    await wait();
    expect(film()!.src).not.toBe(first);
    fireEvent.load(film()!);
    await wait();
    expect(screen.getByText(c.steps[0][1])).toBeTruthy();
  });
  it('holds still and tells every step when the device asks for less motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<LuminaChange change="butterfly" />);
    await wait();
    expect(film()).toBeNull();
    expect(screen.queryByText('Play again')).toBeNull();
    expect(screen.getByText(/chrysalis.*Now it is a butterfly/)).toBeTruthy();
  });
});
