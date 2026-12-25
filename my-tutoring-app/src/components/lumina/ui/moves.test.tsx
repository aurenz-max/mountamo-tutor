// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import index from '../../../../../backend/assets/pictures-drawn/index.json';
import { heavy } from '../../../../qa/drawings/kit/weight.mjs';
import list from '../things/moving.json';
import { movingFile, movingInside } from '../things/moving';
import { drawnSet } from '../things/things';
import { fitted, LuminaDrawn, LuminaPicture, LuminaThreeViews } from './index';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const moving = () => Array.from(document.querySelectorAll<HTMLImageElement>('img[data-picture="moving"]'));
const arrive = () => moving().forEach(m => fireEvent.load(m));
const Pic = ({ emoji, moves }: { emoji: string; moves?: boolean | 'by-itself' }) => <LuminaDrawn set={drawnSet([emoji])} emoji={emoji} moves={moves} />;

describe('the list of drawings that move', () => {
  const rows = list as unknown as Record<string, { file?: string; calm?: boolean; inside?: { file: string } }>;
  it('is made from the library as it is now', () => {
    for (const p of index.pictures as unknown as { id: string; calm?: boolean; forms: Record<string, { file: string } | undefined> }[]) {
      const row = rows[p.id.replace(/-drawing$/, '')], why = `${p.id} changed: run node scripts/drawing-moving.mjs`;
      expect(row?.file, why).toBe(p.forms.moving?.file);
      expect(row?.inside?.file, why).toBe(p.forms.insideMoving?.file);
      expect(!!row?.calm, why).toBe(!!p.calm);
      for (const f of [row?.file, row?.inside?.file]) if (f) expect(existsSync(resolve(process.cwd(), '../backend/assets/pictures-drawn', f)), f).toBe(true);
    }
  });
  it('holds none that would slow the whole page down', () => {
    for (const p of index.pictures as unknown as { id: string; forms: Record<string, { file: string } | undefined> }[])
      for (const f of [p.forms.moving?.file, p.forms.insideMoving?.file]) if (f?.endsWith('.svg')) expect(heavy(readFileSync(resolve(process.cwd(), '../backend/assets/pictures-drawn', f), 'utf8')), p.id).toEqual([]);
  });
  it('lets a pretty one move only as a reward', () => {
    expect(movingFile('star', 'thing', 'by-itself')).toBeNull();
    expect(movingFile('star', 'thing', true)).not.toBeNull();
    expect(movingFile('excavator', 'thing', 'by-itself')).not.toBeNull();
    expect(movingFile('excavator', 'thing', false)).toBeNull();
    expect(movingFile('constructor', 'thing', true)).toBeNull();
  });
  it('has the insides that work', () => {
    for (const id of ['heart-organ', 'lungs', 'toaster']) expect(movingInside(id), id).not.toBeNull();
    expect(movingInside('toaster')!.travels).toBe(true);
    expect(movingInside('spoon')).toBeNull();
  });
});

describe('a picture that moves', () => {
  it('stays still unless it is asked to', () => {
    render(<Pic emoji="🐕" />);
    expect(moving()).toHaveLength(0);
  });
  it('keeps the still one on show until the moving one is here, or when it does not come', () => {
    render(<Pic emoji="🐕" moves="by-itself" />);
    const box = document.querySelector('[data-moving]')!;
    expect(moving()).toHaveLength(1);
    expect(box.getAttribute('data-moving')).toBe('off');
    arrive();
    expect(box.getAttribute('data-moving')).toBe('on');
    fireEvent.error(moving()[0]);
    expect(box.getAttribute('data-moving')).toBe('off');
    expect(screen.getByAltText('🐕')).toBeTruthy();
  });
  it('stops at a tap, and a second tap starts it again', () => {
    render(<Pic emoji="🐕" moves="by-itself" />);
    arrive();
    fireEvent.click(document.querySelector('[data-moving]')!);
    expect(moving()).toHaveLength(0);
    fireEvent.click(document.querySelector('[data-moving]')!);
    expect(moving()).toHaveLength(1);
  });
  it('moves one at a time, and the first goes on when the second is gone', () => {
    const view = render(<><Pic emoji="🐕" moves="by-itself" /><Pic emoji="🐈" moves /></>);
    expect(moving()).toHaveLength(1);
    const cat = moving()[0].src;
    view.rerender(<><Pic emoji="🐕" moves="by-itself" /><Pic emoji="🐈" /></>);
    expect(moving()).toHaveLength(1);
    expect(moving()[0].src).not.toBe(cat);
  });
  it('holds still when the device asks for less motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<><Pic emoji="🐕" moves /><LuminaThreeViews thing="toaster" /></>);
    fireEvent.click(screen.getByText('Look inside'));
    expect(moving()).toHaveLength(0);
    expect(screen.queryByText('Stop and show the names')).toBeNull();
    expect(screen.getByText('Hot wires')).toBeTruthy();
  });
  it('is asked for by its word on a picture card', () => {
    const asked = vi.fn(() => ({ src: '/dog.svg', over: [0, 0, 1, 1] as const, ratio: 1.3 }));
    render(<LuminaPicture word="dog" emoji="🐕" emojiSize="text-4xl" moves="by-itself" set={{ state: 'pictures', formOf: () => 'drawing', srcOf: () => '/still.svg', movingOf: asked }} />);
    expect(asked).toHaveBeenCalledWith('dog', 'by-itself');
    expect(moving()[0].getAttribute('src')).toBe('/dog.svg');
  });
  it('is made smaller only when its movement would be cut off', () => {
    expect(fitted([0, -0.1, 1, 1.1], [0.15, 0.15])).toBeUndefined();
    const [, k] = /scale\(([\d.]+)\)/.exec(fitted([-0.34, 0, 1.34, 1], [0.1, 0.1])!)!;
    expect(+k).toBeCloseTo(1.2 / 1.34, 2);
  });
});

describe('the three views', () => {
  it('show the inside at work, and the names again when it is stopped', () => {
    render(<LuminaThreeViews thing="toaster" />);
    expect(moving()).toHaveLength(0);
    fireEvent.click(screen.getByText('Look inside'));
    expect(screen.getByText('Hot wires')).toBeTruthy();
    arrive();
    expect(screen.queryByText('Hot wires')).toBeNull();
    fireEvent.click(screen.getByText('Stop and show the names'));
    expect(moving()).toHaveLength(0);
    expect(screen.getByText('Hot wires')).toBeTruthy();
    fireEvent.click(screen.getByText('Make it move'));
    expect(moving()).toHaveLength(1);
  });
  it('keep the names on parts that stay in their place', () => {
    render(<LuminaThreeViews thing="heart-organ" />);
    fireEvent.click(screen.getByText('Look inside'));
    arrive();
    expect(screen.getByText('Little doors')).toBeTruthy();
    expect(document.querySelector('[data-moving="on"]')).not.toBeNull();
  });
  it('name the parts of a thing that holds still', () => {
    render(<LuminaThreeViews thing="excavator" />);
    expect(moving()).toHaveLength(1);
    fireEvent.click(screen.getByText('Name the parts'));
    expect(moving()).toHaveLength(0);
    expect(screen.queryByText('Hold it still')).toBeNull();
  });
});
