// Who somebody is to me (src/core/whois.ts), for a person who told the app nothing, one who wrote it down somewhere, and one whose lines
// only look like it. All made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { say, small, type Made } from './small.ts';

const CHAT = 'We have written 100 messages here since January 2019, the last on Dec 1, 2026.';
/** A life with Leo Hart and Anna Berg in its chats, and these notes, a month apart. */
const life = (notes: string[], more: Partial<Made> = {}) => small({ people: ['Leo Hart', 'Anna Berg'], notes: notes.map((text, i) => [`2026-0${i + 3}-14`, text] as [string, string]), today: '2026-12-26', ...more });

test('with only a chat, what is counted is said, and that I can say who they are', async () => {
  const reply = await life([])('Who is Leo?');
  assert.equal(say(reply), 'Leo and I have written 100 messages here since January 2019, the last on Dec 1, 2026.');
  assert.ok(reply.kind === 'answer' && reply.tell === 'person:Leo Hart' && reply.sure, 'offered to say who, and not written over by the phone’s AI');
  assert.match(say(await life([])('Who is my husband?')), /^\? I haven’t said who my husband is/u);
});

test('a line of mine says who they are, in a note, a post or a diary, in English and Russian', async () => {
  for (const line of ['My husband Leo made soup', 'Leo is my husband now', 'Мой муж Лео сварил суп']) {
    assert.equal(say(await life([line])('Who is Leo?')), `Leo Hart is my husband. ${CHAT}`, line);
    assert.equal(say(await life([line])('Who is my husband?')), `Leo Hart is my husband. ${CHAT}`, line);
    assert.match(say(await life([line])('Кто такой Лео?')), /^Leo Hart: мой муж\. Мы написали/u, line);
  }
  assert.equal(say(await life([], { posts: [['2026-05-02', 'Lunch with my sister Anna']] })('Who is Anna?')), `Anna Berg is my sister. ${CHAT}`);
  assert.equal(say(await life([], { diary: [['2026-05-02', 'My best friend Anna moved']] })('Who is Anna?')), `Anna Berg is my best friend. ${CHAT}`);
});

test('a wedding is told with its day', async () => {
  assert.equal(say(await life(['Leo and I got married'])('Who is Leo?')), `Leo Hart and I got married on Mar 14, 2026. ${CHAT}`);
  assert.equal(say(await life(['Leo and I got married', 'My husband Leo burned the pancakes'])('Who is Leo?')), `Leo Hart is my husband. We got married on Mar 14, 2026. ${CHAT}`);
  assert.match(say(await life(['Two years ago Leo and I got married'])('Who is Leo?')), /^Leo and I have written/u);
});

test('what only looks like it says nothing', async () => {
  const ask = life(["My friend's husband Leo came", 'My sister, Anna and Dad ate cake', 'I wish Leo was my brother', 'If Leo is my boss I quit', 'My mother-in-law Anna called', 'Leo is my sister in law’s friend']);
  assert.match(say(await ask('Who is Leo?')), /^Leo and I have written/u);
  assert.match(say(await ask('Who is Anna?')), /^Anna and I have written/u);
  assert.match(say(await ask('Who is my husband?')), /^\? I haven’t said/u);
});

test('someone I parted from, an old love and an old boss', async () => {
  assert.match(say(await life(['My husband Leo made soup', 'Leo and I split up'])('Who is Leo?')), /^Leo and I have written/u);
  const old = life([], { notes: [['2015-03-14', 'My boyfriend Leo sings'], ['2015-04-14', 'My boss Anna shouted']] });
  assert.doesNotMatch(say(await old('Who is Leo?')), /boyfriend/u);
  assert.match(say(await old('Who is Anna?')), /^In April 2015 I called Anna Berg my boss\./u);
});

test('what I said on their page comes before any line', async () => {
  assert.match(say(await life(['My friend Leo sings'], { mine: { [mineKey.personIs('Leo Hart')]: 'my husband' } })('Who is Leo?')), /^Leo Hart is my husband\./u);
});

test('with two people called Anna, a line that says only "Anna" is nobody’s', async () => {
  const ask = small({ people: ['Anna Berg', 'Anna Novak'], notes: [['2026-03-14', 'My sister Anna came'], ['2026-04-14', 'My cousin Anna Novak left']], today: '2026-12-26' });
  assert.doesNotMatch(say(await ask('Who is Anna Berg?')), /sister|cousin/u);
  assert.match(say(await ask('Who is Anna Novak?')), /^Anna Novak is my cousin\./u);
});

test('somebody else’s family isn’t mine', async () => {
  const nobody = async (line: string, who: 'Leo' | 'Anna') => assert.doesNotMatch(say(await life([line])(`Who is ${who}?`)), / is my |мой|моя/u, line);
  await nobody('Аня пришла со своим мужем Лео', 'Leo');
  await nobody('I told Anna my mom is sick', 'Anna');
  await nobody("Anna is my brother Leo's wife", 'Anna');
  await nobody("Leo is my sister Anna's husband", 'Leo');
  await nobody('Anna wrote "my husband Leo is late again"', 'Leo');
  await nobody('Anna wrote “my husband Leo is late again”', 'Leo');
  assert.match(say(await life(["Leo is my sister Anna's husband"])('Who is Anna?')), /^Anna Berg is my sister\./u);
  assert.match(say(await life(['Лео мой муж'])('Кто такой Лео?')), /^Leo Hart: мой муж\./u);
});

test('a role is of the first name, and not of somebody saved under that word', async () => {
  const ask = small({ people: ['Tom James', 'Mom', 'Anna Berg'], notes: [['2026-03-14', 'My brother James came for lunch'], ['2026-04-14', 'My mom Anna turned 60']], today: '2026-12-26' });
  assert.doesNotMatch(say(await ask('Who is Tom James?')), /brother/u);
  assert.doesNotMatch(say(await ask('Who is Anna?')), /mom/iu);
});

test('a wedding told later, or somebody else’s, has no day of mine', async () => {
  for (const line of ['Leo and I got married in 2015. Best party ever.', 'Throwback to the day Leo and I got married', 'Throwback! Leo and I got married here', 'Leo and I got married in June', 'Мы с Лео поженились в июне', "I married Leo's brother", 'Married Leo and Anna today, my first wedding as an officiant', 'I married Leo Hart and Anna today']) {
    assert.doesNotMatch(say(await life([line])('Who is Leo?')), /got married|поженились/u, line);
  }
  assert.match(say(await life(['Married Leo today!'])('Who is Leo?')), /^Leo Hart and I got married on Mar 14, 2026\./u);
});

test('a marriage that ended, and a newer husband', async () => {
  const over = life([], { notes: [['2012-03-14', 'My husband Leo made soup'], ['2024-04-14', 'The divorce is final']] });
  assert.match(say(await over('Who is Leo?')), /^Leo and I have written/u);
  assert.match(say(await over('Who is my husband?')), /^\? I haven’t said/u);
  const hers = life([], { notes: [['2012-03-14', 'My husband Leo made soup'], ['2024-04-14', "Anna's divorce is final"]] });
  assert.match(say(await hers('Who is Leo?')), /^Leo Hart is my husband\./u, 'her divorce isn’t mine');
  const newer = small({ people: ['Leo Hart', 'Adam Reed'], notes: [['2012-03-14', 'My husband Leo made soup'], ['2024-04-14', 'My husband Adam made soup']], today: '2026-12-26' });
  assert.doesNotMatch(say(await newer('Who is Leo?')), /husband/u);
  assert.match(say(await newer('Who is my husband?')), /^Adam Reed is my husband\./u);
});
