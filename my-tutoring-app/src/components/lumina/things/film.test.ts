import { describe, expect, it } from 'vitest';
import { filmLibrary, filmThings, hasBegun, placeActors, plainShots, readShot, rewardShot, secretsOf, shotAt, STAGE, withoutSecrets, type FilmActor, type FilmShot } from './film';

const actor = (thing: string, more: Partial<FilmActor> = {}): FilmActor => ({ thing, act: 'stays', size: 'medium', count: 1, ...more });
const scene = (line: string, ...actors: FilmActor[]): FilmShot => ({ line, view: 'scene', place: 'meadow', actors });

describe('a shot as the model wrote it', () => {
  it('keeps what the library has and drops the rest', () => {
    expect(readShot({ line: 'A bear.', view: 'scene', place: 'forest', actors: [{ thing: 'Bear*+=', act: 'crosses', size: 'large', count: 1 }, { thing: 'dragon' }, { thing: 'bear' }] }))
      .toEqual({ line: 'A bear.', view: 'scene', place: 'forest', actors: [{ thing: 'bear', act: 'crosses', size: 'large', count: 1 }] });
  });
  it('falls back to a drawn picture when nothing is left, and to a close-up when a view is missing', () => {
    expect(readShot({ line: 'A dragon.', view: 'scene', actors: [{ thing: 'dragon' }] })?.view).toBe('drawn');
    expect(readShot({ line: 'A happy child.', view: 'inside', thing: 'happy-face' })?.view).toBe('closeup');
    expect(readShot({ line: 'Inside.', view: 'inside', thing: 'excavator' })?.view).toBe('inside');
    expect(readShot({ line: 'It grows.', view: 'change', thing: 'sunflower' })).toEqual({ line: 'It grows.', view: 'change', thing: 'sunflower' });
    expect(readShot({ line: '  ', view: 'scene' })).toBeNull();
  });
  it('never counts a drawing that already shows several', () => {
    expect(readShot({ line: 'Coins.', view: 'scene', actors: [{ thing: 'coin', count: 5 }] })?.actors?.[0].count).toBe(1);
  });
});

describe('what the film keeps back', () => {
  const shots = [scene('A fox sleeps.', actor('fox')), scene('It eats an egg.', actor('fox'), actor('egg'))];
  const check = (question: string, ...options: string[]) => ({ question, options, correctOptionIndex: 0 });
  it('a thing whose sight is the answer', () => {
    const secrets = secretsOf(shots, check('What does it eat?', 'an egg', 'a fish', 'grass'));
    expect(secrets).toEqual(['egg']);
    expect(withoutSecrets(shots, secrets)[1].actors?.map(a => a.thing)).toEqual(['fox']);
    expect(rewardShot(shots, secrets)).toBe(shots[1]);
  });
  it('not one the question names, nor one that stands beside every wrong choice', () => {
    expect(secretsOf(shots, check('What did the egg do for the fox?', 'the egg fed it', 'it hid', 'it rolled'))).toEqual([]);
    expect(secretsOf(shots, check('Who ate?', 'the fox', 'the egg'))).toEqual([]);
  });
});

it('every thing in the library can be put on the stage, inside its edges and with its feet on the ground', () => {
  for (const thing of filmThings()) for (const size of ['small', 'large'] as const) {
    const [it] = placeActors([actor(thing, { size })]);
    expect(it, thing).toBeTruthy();
    expect(it.x >= 0 && it.x + it.w <= STAGE.w && it.y >= 0 && it.y + it.h <= STAGE.h + 0.001 && it.y + it.h > STAGE.ground, thing).toBe(true);
  }
  expect(filmLibrary()).toMatch(/\bexcavator\*\+=/);
});

it('what crosses ends in sight, and a person drawn from the chest up stands on the edge of the picture', () => {
  const [bat] = placeActors([actor('bat', { act: 'crosses', up: true })]), [doctor] = placeActors([actor('doctor', { size: 'small' })]);
  expect([bat.x, doctor.near, Math.round(doctor.y + doctor.h), placeActors([actor('girl-standing')])[0].near]).toEqual([16, true, STAGE.h, false]);
  expect(readShot({ line: 'A fire.', view: 'closeup', thing: 'fire* (a campfire)' })?.thing).toBe('fire');
});

it('a number of things is that many, all in sight, with one of them moving', () => {
  for (let count = 1; count <= 6; count++) {
    const all = placeActors([actor('duck', { count }), actor('tree', { size: 'large' })]).filter(p => p.thing === 'duck');
    expect(all).toHaveLength(count);
    expect(all.filter(p => p.star)).toHaveLength(1);
    expect(new Set(all.map(p => `${Math.round(p.x)},${Math.round(p.y)}`)).size).toBe(count);
  }
});

it('follows the voice line by line', () => {
  const shots = plainShots('The bear walks. "Is it cold?" It sleeps all winter');
  expect(shots.map(s => s.line)).toEqual(['The bear walks.', '"Is it cold?"', 'It sleeps all winter']);
  expect(shotAt(shots, 0)).toEqual({ index: 0, over: false });
  expect(shotAt(shots, 3).index).toBe(1);
  expect(shotAt(shots, 99)).toEqual({ index: 2, over: true });
  expect(hasBegun('Great job! The bear wa', 'The bear walks.')).toBe(false);
  expect(hasBegun('Great job! The bear walks', 'The bear walks.')).toBe(true);
});
