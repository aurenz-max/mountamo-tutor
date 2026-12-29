import { expect, it } from 'vitest';
import { withoutTutorName } from './storyNames';

it('no story character has the tutor\'s name', () => {
  expect(withoutTutorName('{"name":"Pip","s":"Pip saw Max. Pipes leak."}')).toBe('{"name":"Nora","s":"Nora saw Max. Pipes leak."}');
  expect(withoutTutorName('{"name":"Mia"}')).toBe('{"name":"Mia"}');
});
