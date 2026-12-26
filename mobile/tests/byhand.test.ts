// People I add by hand (src/core/byhand.ts): a name without a chat, on People and in Ask, that nothing takes for a chat. Every name is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { adding, already, byHand, handNames, isByHand, lifeWithByHand, renamingByHand, wordsAbout } from '../src/core/byhand.ts';
import type { Person } from '../src/core/life.ts';
import { NO_HEALTH, withPhone } from '../src/core/phone.ts';
import { FileLife } from '../src/core/readers.ts';
import { personRowLine } from '../src/core/me.ts';
import { withMine, type Mine } from '../src/core/mine.ts';
import { myPeopleNow, searchPeople } from '../src/core/mypeople.ts';
import { beforeCall } from '../src/core/people.ts';
import { joining, sameLine } from '../src/core/same.ts';
import { ireneWithPages, say, small, TODAY } from './small.ts';

const chat = (name: string, messages = 100): Person => ({ name, first: '2019-01-01', last: '2026-12-01', messages, mine: 50, busiest: '2024', group: name.endsWith(' (group)') });
const people = [chat('Leo Hart', 900), chat('Leo Stone', 20), chat('Anna Berg'), chat('Book club (group)')];
const put = (mine: Mine, writes: [string, string | null][]) => writes.reduce((now, [key, words]) => withMine(now, key, words), mine);
const rose = put({}, adding('  Rose   Miller ', ' my aunt ', TODAY).writes);

test('a name and who they are, and they stand among my people without a message', () => {
  assert.deepEqual(rose, { 'person:Rose Miller:by-hand': TODAY, 'person:Rose Miller:is': 'my aunt' });
  const life = { people, months: new Map() };
  const whole = lifeWithByHand(life, rose);
  assert.deepEqual(whole.people.map(({ name }) => name), [...people.map(({ name }) => name), 'Rose Miller']);
  assert.equal(lifeWithByHand(life, { ...rose, 'day:2026-01-01': 'x' }), whole, 'the same life as long as they are the same');
  assert.equal(lifeWithByHand(life, {}), life);
  assert.equal(isByHand(whole.people[4]), true);
  assert.equal(people.some(isByHand), false);
  assert.deepEqual(searchPeople(whole.people, 'aunt', 'name', rose).people.map(({ name }) => name), ['Rose Miller']);
  assert.deepEqual(myPeopleNow(whole as never, { ...rose, 'person:Rose Miller:close': 'yes' }, TODAY).map(({ person }) => person.name), ['Rose Miller']);
});

test('what a page says about somebody without a chat has no date and no count', () => {
  const [one] = byHand(rose, people);
  assert.equal(personRowLine(one), 'Added by hand');
  assert.equal(sameLine(one), 'Added by hand, no chat here');
  assert.deepEqual(beforeCall(one, null, null), { last: null, before: null, theirs: null, mine: null, met: null });
});

test('a contact with the name I added by hand is theirs, and nobody else comes in from my contacts', () => {
  const contacts: [string, string | null, string[], number?][] = [['rose miller', '--04-03', ['+12025550143'], 1950], ['Dr. Teeth', '--01-02', ['+12025550100']]];
  const files = withPhone(new FileLife(), { health: NO_HEALTH, events: [], contacts }, handNames(rose));
  assert.deepEqual([[...files.phones], [...files.born.keys()], [...files.bornIn]], [[['Rose Miller', ['+12025550143']]], ['Rose Miller'], [['Rose Miller', 1950]]]);
  assert.equal(withPhone(new FileLife(), { health: NO_HEALTH, events: [], contacts }).phones.size, 0);
});

test('nobody is here twice: the name in my chats comes first', () => {
  assert.deepEqual([already('leo hart', people, {})?.person.name, already('leo hart', people, {})?.how], ['Leo Hart', 'same']);
  assert.deepEqual([already('Leo', people, {})?.person.name, already('Leo', people, {})?.how], ['Leo Hart', 'like']);
  assert.equal(already('Leo Miller', people, {}), null);
  assert.equal(already('  ', people, {}), null);
  // a chat with that name came in later: it is theirs
  assert.deepEqual(byHand(rose, [...people, chat('Rose Miller')]), []);
  // and when I say she is one with a name in my chats, she stands there once
  assert.deepEqual(byHand(put(rose, joining(rose, 'Rose Miller', 'Anna Berg')), people), []);
});

test('another name takes everything along, and taking them out leaves nothing', () => {
  const mine: Mine = { ...rose, 'person:Rose Miller:phone': '+1 202 555 0143', 'letter:Rose Miller:off': TODAY, 'person:Rose Miller Hart:is': 'someone else', 'day:2026-01-01': 'Rose came' };
  const now = put(mine, renamingByHand(mine, 'Rose Miller', 'Aunt Rose'));
  assert.deepEqual(byHand(now, people).map(({ name }) => name), ['Aunt Rose']);
  assert.equal(now['person:Aunt Rose:phone'], '+1 202 555 0143');
  assert.equal(now['letter:Aunt Rose:off'], TODAY);
  assert.deepEqual(put(mine, wordsAbout(mine, 'Rose Miller').map(([key]) => [key, null])), { 'person:Rose Miller Hart:is': 'someone else', 'day:2026-01-01': 'Rose came' });
});

const phone = { ...rose, 'person:Rose Miller:phone': '+1 202 555 0143' };
test('Ask knows them, and says that there is no chat', async () => {
  const asks = [ireneWithPages(phone), small({ mine: phone, notes: [['2027-04-03', "Rose Miller's birthday"]] })];
  for (const ask of asks) {
    assert.match(say(await ask('Who is Rose to me?')), /^Rose Miller is my aunt\./);
    for (const q of ['When did I last talk to Rose?', 'How many messages do I have with Rose?', 'Do I write to Rose less than before?']) assert.equal(say(await ask(q)), '? There is no chat with Rose here. I added Rose by hand.', q);
    assert.equal(say(await ask('Когда я в последний раз писала Rose?')), '? Переписки здесь нет (Rose): это имя добавлено вручную.');
  }
  assert.match(say(await asks[1]('When is Rose’s birthday?')), /April 3, 2027/);
  assert.equal(say(await asks[0]('Delete Rose')), 'I added Rose by hand. At the bottom of Rose’s page there is “Take Rose out”.');
  assert.match(say(await asks[0]('When did I last talk to Leo?')), /Leo/);
});

test('someone who has died is not brought up, added by hand or only named in a note', async () => {
  const ask = small({ mine: { ...phone, 'person:Rose Miller:close': 'yes' }, notes: [['2027-04-03', "Rose Miller's birthday"], ['2026-02-03', 'Rose died last night']], people: ['Leo Hart'], talk: [['2026-11', 'Leo Hart', 40]] });
  const named = small({ notes: [['2027-04-03', "Rose Miller's birthday"], ['2026-02-03', 'Rose died last night'], ['2027-05-09', "Anna Berg's birthday"]], people: ['Leo Hart'] });
  for (const q of ['Whose birthday is next?', 'Whose birthday is in April?', 'Чей день рождения следующий?']) for (const one of [ask, named]) assert.doesNotMatch(say(await one(q)), /^The .*Rose|^Ближайш.*Rose/u, q);
  assert.equal(say(await named('Whose birthday is next?')), "The next birthday is Anna Berg's on May 9.");
  // and a mark on People I remember counts for someone who never had a chat
  const marked = small({ mine: { 'person:Rose Miller:gone': '2026-02-03' }, notes: [['2027-04-03', "Rose Miller's birthday"]], people: ['Leo Hart'] });
  assert.equal(say(await marked('Whose birthday is next?')), '? Nothing here says so.');
});
