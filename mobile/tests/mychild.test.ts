// "My son" is one of the people I write with (src/core/mychild.ts): who calls me Mom or Dad, or whom I wished a happy birthday as a son or a
// daughter. That wish is looked for once in a life, by the index of its words. It used to be looked for in every line for each person
// again, and "who was my favorite singer as a kid" took minutes on a phone. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { wordsIn } from '../src/core/ask.ts';
import { childCalled } from '../src/core/mychild.ts';
import { lifeOf, type Made } from './small.ts';

const today = '2027-01-05';
const PLAIN: Made['replies'] = [['2025-03-02', 'Omar Reyes', 'the bridge is closed again', 'then take the ferry'], ['2025-04-11', 'Vera', 'купи хлеба', 'уже купила']];

test('whom I wished a happy birthday as my son or daughter is my child', () => {
  const son = (more: Partial<Made>) => childCalled(true, lifeOf({ today, people: ['Hugo Lind', 'Omar Reyes', 'Vera'], ...more, replies: [...(PLAIN ?? []), ...(more.replies ?? [])] }));
  const daughter = (more: Partial<Made>) => childCalled(false, lifeOf({ today, people: ['Hugo Lind', 'Omar Reyes', 'Vera'], ...more, replies: [...(PLAIN ?? []), ...(more.replies ?? [])] }));
  assert.equal(son({}), null);
  assert.equal(son({ replies: [['2025-05-01', 'Hugo Lind', 'thanks', 'Happy birthday, my dear son!']] }), 'Hugo Lind');
  assert.equal(son({ said: [['2025-05-01', 'Hugo Lind', '', 'hbd son, call when you are up']] }), 'Hugo Lind');
  assert.equal(daughter({ said: [['2025-05-01', 'Vera', '', 'С днём рождения, любимая доченька!']] }), 'Vera');
  // the word inside another one, the wish of somebody else, and a wish to a whole group
  assert.equal(son({ said: [['2025-05-01', 'Hugo Lind', '', 'happy birthday sonny boy of the harbor']] }), null);
  assert.equal(son({ replies: [['2025-05-01', 'Hugo Lind', 'happy birthday son', 'you have the wrong number']] }), null);
  assert.equal(son({ said: [['2025-05-01', 'Rowing (group)', '', 'happy birthday son']] }), null);
  // two of them, and nobody can be meant
  assert.equal(son({ said: [['2025-05-01', 'Hugo Lind', '', 'happy birthday son'], ['2025-05-21', 'Omar Reyes', '', 'happy birthday son']] }), null);
});

test('a life with two thousand people is not read once for each of them', () => {
  const people = Array.from({ length: 2000 }, (_, i) => `Guest${i} Number${i}`);
  const said = Array.from({ length: 20000 }, (_, i): [string, string, string, string] => [`20${10 + (i % 16)}-0${1 + (i % 9)}-1${i % 9}`, people[i % 2000], i % 2 ? '' : people[i % 2000], `the ferry of the ${i % 97}th leaves late and nobody told the harbor`]);
  const life = lifeOf({ today, people, said: [...said, ['2025-05-01', people[7], '', 'happy birthday son']] });
  const words = performance.now();
  for (const chats of [false, true]) for (const word of wordsIn(life.found, chats)) assert.ok(word);
  const once = performance.now() - words;
  const at = performance.now();
  assert.equal(childCalled(true, life), people[7]);
  const took = performance.now() - at;
  assert.ok(took < once * 4 + 200, `${Math.round(took)} ms, the words of all lines once ${Math.round(once)} ms`);
});
