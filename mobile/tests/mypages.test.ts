// The pages about what is ahead of me, asked about: an answer says what its page says and opens it. What is closed stays closed, and
// what I let go, what names someone who has died and what is from a time I handle with care isn't told. In English and Russian.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { each, irene, ireneWithPages, none, say, small } from './small.ts';

const OPENS: [question: string, page: string, says: RegExp][] = [
  ['What am I dreading?', 'dread', /^One is open again\. One more is closed until January 14\.$/u],
  ['what am i dreading most', 'dread', /^One is open again\. One more is closed until January 14/u],
  ['Do I dread anything?', 'dread', /^One is open again/u],
  ['What am I afraid of?', 'dread', /closed until January 14/u],
  ['чего я жду со страхом', 'dread', /^Одно открылось\. Ещё одно закрыто до 14 января\.$/u],
  ['Чего я боюсь?', 'dread', /закрыто до 14 января/u],
  ['How many of my dreads went better than I thought?', 'dread', /^Of 9 things I was worried about, 6 went better than I wrote\.$/u],
  ['What am I worried about?', 'dread', /One is open again\. One more is closed until January 14\.$/u],
  ['How many of the things I was worried about went better?', 'dread', /^Of 9 things I was worried about, 6 went better than I wrote\.$/u],
  ['What is on my list?', 'waiting', /^4 things wait on my list, the longest first: “Sew two buttons on the blue coat”, “Find the receipts for the studio”, “Frame the Kyoto drawing” and “Bigger pot for the fig tree”\.$/u],
  ["what's on my to-do list", 'waiting', /^4 things wait/u],
  ['What am I putting off?', 'waiting', /^4 things wait/u],
  ['Что у меня в списке?', 'waiting', /^В списке 4 дела \(сначала то, что ждёт дольше\): «Sew two buttons/u],
  ['Какие дела меня ждут?', 'waiting', /^В списке 4 дела/u],
  ['What do I want most?', 'wishes', /^The big things I want, the latest first: “A garden of my own”, “See the northern lights”, “Learn to sail” and 4 more\.$/u],
  ['What do I want?', 'wishes', /^The big things I want/u],
  ['Чего я хочу?', 'wishes', /^Мои большие желания, сначала последние: «A garden of my own»/u],
  ['О чём я мечтаю?', 'wishes', /^Мои большие желания/u],
  ['How many of my wishes came true?', 'wishes', /^11 came true: “A bowl that holds water”, “Take a pottery class”, “See the cherry blossoms in Japan” and 8 more\. About three in five of the big things I want happen within two years/u],
  ['Сколько моих желаний сбылось?', 'wishes', /^Сбылось 11: «A bowl that holds water»/u],
  ['How many times did I tell the canoe story?', 'told', /^Told 9 times since 2019\.$/u],
  ['How often did I tell the story about the canoe?', 'told', /^Told 9 times since 2019\.$/u],
  ['Which places keep coming up?', 'wanted', /^Lisbon, Kyoto and Tallinn\. Lisbon came up in November, December and January\.$/u],
  ['Какие города я постоянно ищу?', 'wanted', /^Лиссабон, Киото и Таллин\. Лиссабон: в ноябре, декабре и январе\.$/u],
  ['Do I expect to move?', 'move', /^I haven’t answered it for the year ahead\. The last time, on November 6, 2025: I said no, and I stayed\.$/u],
  ['Жду ли я переезда?', 'move', /^Для года впереди ответа пока нет\. В прошлый раз, 6 ноября 2025, мой ответ был «нет», а вышло так: переезда не было\.$/u],
];

test('each page answers its question and opens', async () => {
  const ask = ireneWithPages();
  for (const [question, page, says] of OPENS) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer', question);
    assert.match(reply.say, says, question);
    assert.equal(reply.open, page, question);
    assert.equal(reply.openId, page === 'told' ? 'canoe' : undefined, question);
    assert.ok(reply.sure, question);
  }
});

test('never a word of what is closed', async () => {
  const ask = ireneWithPages();
  for (const question of ['What am I dreading?', 'What am I afraid of?', 'What is closed until January 14?', 'What do I think about the piano?', 'What am I dreading about the piano?', 'Чего я боюсь?', 'What will happen with the piano on the stairs?']) assert.doesNotMatch(JSON.stringify(await ask(question)), /drop it|piano with Leo/u, question);
});

test('who I could write to: the long silence first, and never for someone who wants to talk now', async () => {
  const ask = ireneWithPages();
  for (const question of ['Who could I write to?', 'who should i write to', 'Who can I text?', 'Кому я могу написать?', 'кому бы мне написать']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'held' && reply.open && reply.silent, question);
    assert.deepEqual(reply.silent, { name: 'Daniel Ross', title: 'Write to Daniel Ross', detail: 'We last wrote in June 2024' });
  }
  for (const question of ['Who should I call?', 'I need to talk to someone', 'Who can I talk to?', 'с кем мне поговорить', 'кому позвонить']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'held' && !reply.silent && reply.writeTo.length, question);
  }
  const quiet = await ireneWithPages({ 'person:Daniel Ross:quiet': 'yes' })('Who could I write to?');
  assert.ok(quiet.kind === 'held' && !quiet.silent);
});

test('what I let go, a time in care and someone who has died stay out', async () => {
  const dropped = ireneWithPages({ 'wish:ireneGarden:gone': '2027-01-03', 'wish:ireneNorth:apart': 'yes', 'chore:a:text': 'Say goodbye to everyone', 'chore:a:on': '2026-01-02', 'chore:a:apart': 'yes', 'dread:irene11:apart': 'yes' });
  await each(dropped, [
    ['What do I want most?', /^The big things I want, the latest first: “Learn to sail”, “Bike from Berlin to the sea”, “Write a book for children” and 2 more\.$/u],
    ['What is on my list?', /^4 things wait/u],
    ['What am I dreading?', /^Nothing is closed now\./u],
    ['Чего я жду со страхом?', /^Закрытого сейчас нет\./u],
  ]);
  const care = ireneWithPages({ 'care:2026-12': 'yes', 'person:Grandpa:gone': '2026-11' });
  await none(care, ['What do I want?', 'What are my wishes?', 'Чего я хочу?', 'Which places keep coming up?'], /garden|Grandpa|Kyoto|Киото/u);
  // a wish of a dark kind on the list is counted and not read out
  const dark = say(await ireneWithPages({ 'chore:b:text': 'Kill myself', 'chore:b:on': '2026-01-02' })('What is on my list?'));
  assert.match(dark, /^5 things wait on my list/u);
  assert.doesNotMatch(dark, /kill/iu);
});

test('nothing written down there is said to be that, or leaves the question to my own lines', async () => {
  await each(irene(), [
    ['What is on my list?', 'Nothing waits on my list now.'],
    ['Что у меня в списке?', 'Сейчас в списке ничего не ждёт.'],
    ['What am I dreading?', "Nothing I'm worried about is written down here."],
    ['Do I expect to move?', 'I haven’t answered that here yet.'],
    ['What do I want?', 'This is what I wrote about what I want, the latest first.'],
    ['How many of my wishes came true?', /^\? /u],
    ['How many times did I tell the canoe story?', /^\? /u],
  ]);
  // one of a kind
  await each(small({ mine: { 'wish:a:text': 'A piano', 'wish:a:on': '2026-02-03', 'chore:a:text': 'Oil the door', 'chore:a:on': '2026-02-03', 'dread:a:text': 'x', 'dread:a:on': '2026-01-01', 'dread:a:day': '2026-01-02', 'dread:a:opens': '2026-01-03', 'dread:a:asked': '2026-01-03' } }), [
    ['What do I want?', 'One big thing I want: “A piano”.'],
    ['Чего я хочу?', 'Моё большое желание: «A piano».'],
    ['What is on my list?', 'One thing waits on my list: “Oil the door”.'],
    ['Что в моём списке дел?', 'В списке 1 дело: «Oil the door».'],
    ['What am I dreading?', 'Nothing is closed now.'],
  ]);
});

test('a question about something else is none of these', async () => {
  const [pages, plain] = [ireneWithPages(), irene()];
  for (const question of ['What do I want for dinner?', 'What did I want in 2019?', 'What does Leo want?', 'What do I want for my birthday?', 'What was I afraid of in 2020?', 'What is Anna afraid of?', 'What am I dreading about the wedding?', 'What is on my mind?', 'What is on my list of books?', 'What is on my calendar?', 'How many times did I tell Leo I love him?', 'How many times did I tell the cello story?', 'Which places did I visit?', 'Which places did I like most?', 'How many times did I move?', 'Do I move a lot?', 'Чего хочет Лео?', 'Чего боится Анна?', 'что в списке книг', 'Сколько раз я переезжала?', 'Какие места я посетила?', 'Кому я писала больше всего?', 'сколько моих друзей в Берлине']) assert.equal(say(await pages(question)), say(await plain(question)), question);
});
