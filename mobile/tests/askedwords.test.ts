// The words of a line that the question has too, marked on the page (src/core/askedwords.ts); and the page's own words around them
// (src/ui/ask/say.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchedIn, matchedWords, sameWord } from '../src/core/askedwords.ts';
import { marksOf } from '../src/core/mywords.ts';
import { replyWords } from '../src/ui/ask/say.ts';
import { lifeOf } from './small.ts';

const life = lifeOf({
  replies: [['2024-06-11', 'Nina Vogel', 'we put your poster in the window', 'you didn’t! send me a picture'], ['2024-07-01', 'Sofia Lind', 'are you going to the opening', 'yes, see you there']],
  notes: [['2024-03-09', 'New sofa', 'the cat hid under the sofa']],
  posts: [['2026-05-08', 'The cello needs a new string.']],
});
const marks = marksOf(undefined);
const marked = (question: string, text: string) => matchedIn(question, text, life, marks).map(({ text: part, same }) => (same ? `[${part}]` : part)).join('');

test('the same word is marked, in any of its forms', () => {
  for (const [question, text, want] of [
    ['Where do I get strings for the cello?', 'The cello needs a new string.', 'The [cello] needs a new [string].'],
    ['What did Sofa say?', 'New sofa: the cat hid under the sofa', 'New [sofa]: the cat hid under the [sofa]'],
    ['What did Nina do?', 'Lunch with Nina, and nothing else', 'Lunch with [Nina], and nothing else'],
    ['when did we move the shelves', 'Moved the shelf again', '[Moved] the [shelf] again'],
    ['when did I buy the kayak', 'Bought a red kayak', '[Bought] a red [kayak]'],
    ['Где моя скрипка?', 'Забрали скрипку из ремонта', 'Забрали [скрипку] из ремонта'],
    ['When were we in Krakow?', 'Back from Kraków, tired', 'Back from [Kraków], tired'],
    ['Когда мы красили забор?', 'Красили забор, у забора крапива', '[Красили] [забор], у [забора] крапива'],
  ]) assert.equal(marked(question, text), want, question);
});

test('and the same word in the other language', () => {
  assert.equal(marked('Где виолончель?', 'The cello needs a new string.'), 'The [cello] needs a new string.');
  assert.equal(marked('Where is the cello?', 'Отнесла виолончель мастеру'), 'Отнесла [виолончель] мастеру');
  assert.equal(marked('What did Nina say?', 'Нина звонила утром'), '[Нина] звонила утром');
  assert.ok(sameWord('theatre', 'театр') && sameWord('play', 'спектакль') && !sameWord('play', 'театр') && !sameWord('flu', 'простуда') && sameWord('cold', 'простуда'));
});

test('a word that is only alike, or means something near, is not', () => {
  for (const [question, text] of [
    ['when did i cut my hair', 'A cute cat and paper cuttings'],
    ['Where is the cello?', 'A ukulele is a fine gift'],
    ['when did the lamp break', 'We split the cake'],
    ['is my heart fine', 'I feel better'],
    ['when did we plan the garden', 'A plant and a planet'],
    ['Where is the harbor?', 'The cello needs a new string.'],
    ['Где моя скрипка?', 'Скрипнула дверь, скрепка упала'],
    ['Где кот?', 'Который час, у котла темно'],
  ]) assert.equal(marked(question, text), text, question);
  for (const [a, b] of [['cut', 'cute'], ['cut', 'cuttings'], ['new', 'news'], ['pan', 'pants'], ['car', 'care'], ['hop', 'hope'], ['bus', 'bu'], ['king', 'k'], ['ring', 'r'], ['red', 'r'], ['bed', 'b'], ['ion', 'one']]) assert.ok(!sameWord(a, b) && !sameWord(b, a), `${a} ${b}`);
  for (const [a, b] of [['cut', 'cuts'], ['cut', 'cutting'], ['hope', 'hoped'], ['stop', 'stopping'], ['party', 'parties'], ['box', 'boxes'], ['paint', 'painted'], ['make', 'making'], ['child', 'children'], ['swim', 'swam'], ['play', 'playing'], ['call', 'called'], ['hugo’s', 'hugo']]) assert.ok(sameWord(a, b) && sameWord(b, a), `${a} ${b}`);
});

test('a line with a password or a code has none', () => {
  for (const [question, text] of [['garage code', 'Garage: code 4410'], ['what is the wifi password', 'Wifi password: Tq7!xL92'], ['код от подъезда', 'Код от подъезда 1234'], ['какой код', 'Подвал: код 5512']]) assert.equal(marked(question, text), text, question);
  assert.equal(marked('which dress code', 'The dress code was silly'), 'The [dress] [code] was silly');
});

test('the pieces of a marked line are the whole line, and each word is said once by a screen reader', () => {
  const text = 'Sofa, sofa: “sofas”\n2024 😊 don’t';
  assert.equal(matchedIn('where is the sofa', text, life, marks).map((part) => part.text).join(''), text);
  assert.deepEqual(matchedWords('where is the sofa', 'New sofa, old Sofa', life, marks), ['Sofa']);
});

test('the page says it in the language of the question, in words that fit any person', () => {
  const [en, ru] = [replyWords('en'), replyWords('ru')];
  assert.deepEqual([en.thatDay('May 14, 2026'), ru.thatDay('14 мая 2026')], ['More from May 14, 2026', 'Ещё за 14 мая 2026']);
  assert.deepEqual([en.isIt, en.yes[0], en.no[0], ru.isIt, ru.yes[0], ru.no[0]], ['Is this it?', 'Yes', 'No', 'Это оно?', 'Да', 'Нет']);
  assert.deepEqual([en.change[0], ru.change[0]], ['Change my question', 'Изменить вопрос']);
  for (const { change } of [en, ru]) assert.ok(change[1].startsWith(change[0]), 'what is said aloud begins with what stands there');
  assert.deepEqual([en.sameWords(['cello']), en.sameWords(['cello', 'string']), ru.sameWords(['cello'])], ['Same word: cello', 'Same words: cello, string', 'То же слово: cello']);
});
