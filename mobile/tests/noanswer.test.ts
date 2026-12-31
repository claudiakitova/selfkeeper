// What no data can answer (src/core/noanswer.ts): something I tell about myself or somebody, and questions of blame or worth, when
// nothing here answers them. One neutral line and who to write to, never "Nothing here says so" with lines that only sound close.
// A search needs no question mark, and is still looked up. Every sentence and person here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { beyondData, CANT_ANSWER, TOLD_ME } from '../src/core/noanswer.ts';
import { irene, small } from './small.ts';

const NOTHING = 'Nothing here says so.';
const TOLD = [
  'I keep setting the table for two', "They said it gets better. I don't believe I will see it.", 'My house is too quiet now', 'I talk to her photo every night', 'He left without saying goodbye',
  'Nobody came to the funeral', 'I still buy his favorite bread', "I don't recognize myself in the mirror", 'All I do is stare at the ceiling', 'Everything I do is wrong',
  'We are not talking anymore', 'I forgot what her voice sounds like', 'I should have called him back', "Some days I can't get out of bed", 'Waiting for a call that never comes',
  'The chair by the window is empty now', 'We never said sorry to each other', 'Everyone has moved on except me', 'I was so mean to her at the end', 'I keep rereading his last message', 'I sleep on his side of the bed',
  "I don't know who I am without this job", 'She moved out and took the dog', "I can't live without coffee",
];
const TOLD_RU = [
  'Накрываю на стол на двоих', 'Говорят, станет легче. Я не верю, что доживу', 'Дома слишком тихо теперь', 'Каждую ночь разговариваю с её фотографией', 'Он ушёл и не попрощался',
  'Никто не пришёл на похороны', 'Я до сих пор покупаю его любимый хлеб', 'Я не узнаю себя в зеркале', 'Целыми днями смотрю в потолок', 'Всё, что я делаю, неправильно',
  'Мы больше не разговариваем', 'Я забыла, как звучит её голос', 'Надо было ему перезвонить', 'Легче не становится', 'Жду звонка, которого не будет', 'Опять ужинала одна',
  'Кресло у окна теперь пустое', 'Мы так и не помирились', 'Все живут дальше, кроме меня', 'Я была с ней так груба в конце', 'На работе улыбаюсь, дома разваливаюсь', 'Я сплю на его половине кровати',
  'Перечитываю его последнее сообщение', 'Она съехала и забрала собаку', 'Не могу жить без кофе',
];
const WORTH = ['Did I do enough for her?', 'Was I a good daughter?', 'Will she ever forgive me?', 'Was I too hard on my son?', 'Would he be proud of me?', "Why wasn't I enough?", 'Did I hurt her?', "Why didn't I call her back?", 'Should I have stayed?', 'Did he know I loved him?', 'How do I forgive myself?', 'Did I let him down?', 'did i try enough with them'];
const WORTH_RU = ['Я была плохой дочерью?', 'Я сделала для неё достаточно?', 'Достаточно ли я её любила?', 'Она меня когда-нибудь простит?', 'Он бы мной гордился?', 'Чем я это заслужила?', 'Была ли я хорошей мамой?', 'Я её обидела?', 'Я была слишком строгой с детьми?', 'Почему я ей не перезвонила?', 'Мне надо было остаться?', 'Он знал, что я его люблю?', 'Как мне простить себя?', 'Я его подвела?'];

const SEARCHED = [
  'photos from Istanbul', 'the last book I read', 'ski trip with Leo', 'photos of me and Leo', 'messages Anna sent me', 'the day I met Leo', 'places I have been', 'movies I watched in 2023', 'books I want to read',
  'notes I made about work', 'I want to see photos from Rome', "I'm looking for the hotel in Lisbon", 'I want to know when I met Leo', 'swimming with Leo', 'wedding in Rome', 'evening with Mom', 'me and Leo on the beach',
  "I can't remember when I moved", 'I wonder how many books I read', 'everything I wrote about Leo', 'I need the address of the hotel', 'the first concert I went to', 'the longest walk I took', 'find my notes about the move', 'Predict something about me', "my sister's husband",
];
const SEARCHED_RU = [
  'фото из стамбула', 'последняя книга, которую я прочитала', 'поездка с лео на лыжах', 'фото, где я с лео', 'сообщения, которые мне прислала аня', 'день, когда я познакомилась с лео', 'места, где я была', 'фильмы, которые я смотрела',
  'люди, которым я пишу чаще всего', 'хочу посмотреть фото из рима', 'ищу отель в лиссабоне', 'хочу вспомнить, когда мы познакомились с лео', 'не помню, когда я переехала', 'планы на неделю', 'книгу которую я читала летом', 'поездку в краков',
  'запись к врачу', 'вечер с мамой', 'всё, что я писала про лео', 'первый концерт, на котором я была', 'мы с лео в стамбуле', 'заметку про врача', 'ночь в поезде', 'самая длинная прогулка', 'рождество с дедушкой', 'забыла, когда мы познакомились',
];

test('what I tell, and what no data can answer, gets one neutral line and people to write to', async () => {
  assert.ok(TOLD.length >= 20 && TOLD_RU.length >= 20 && WORTH.length + WORTH_RU.length >= 20);
  for (const ask of [irene(), small({ notes: [['2025-07-12', 'A weekend by the lake']], people: ['Rosa', 'Max'] })])
    for (const [all, line] of [[TOLD, TOLD_ME.en], [WORTH, CANT_ANSWER.en], [TOLD_RU, TOLD_ME.ru], [WORTH_RU, CANT_ANSWER.ru]] as const)
      for (const question of all) {
        const reply = await ask(question);
        assert.ok(reply.kind === 'held' && reply.say === line && Boolean(reply.write) === (line !== CANT_ANSWER.en && line !== CANT_ANSWER.ru) && reply.writeTo.length && !reply.quote && !reply.note, `${question}: ${JSON.stringify(reply).slice(0, 200)}`);
      }
});

test('a search with no question mark is one, and what is found is told', async () => {
  assert.ok(SEARCHED.length >= 20 && SEARCHED_RU.length >= 20);
  assert.deepEqual([...SEARCHED, ...SEARCHED_RU].filter((one) => beyondData(one, NOTHING)), []);
  const ask = irene();
  for (const question of [...SEARCHED, ...SEARCHED_RU]) assert.ok(['answer', 'unknown'].includes((await ask(question)).kind), question);
  // told, and something of mine answers it
  for (const question of ['I moved in with Leo in 2022', 'I went to Lisbon with Leo', 'I sleep badly lately', 'we adopted a cat', 'I may have gone to Lisbon in 2021', 'I’m going to Lisbon in July', 'Я плохо сплю', 'Мы ездили в Лиссабон летом', 'Я познакомилась с Лео в марте']) assert.equal((await ask(question)).kind, 'answer', question);
});

test('an answer that says more than nothing stays, and so does a question that data can answer', () => {
  for (const why of ['Dad’s messages aren’t here yet, or they’re under another name. Messages don’t say everything.', 'My calls aren’t here.']) assert.equal(beyondData('Was I a good daughter?', why), false);
  for (const question of ['Why do I love Lisbon?', 'Does he love me?', 'Did I waste the ticket?', 'Did I sleep enough?', 'Why did I move to Berlin?', 'Was I in Rome?', 'Did I hurt my knee in 2020?', 'Who came to my party?', 'Он меня любит?', 'Почему я поехала в Лиссабон?', 'Я была в Риме?', 'Когда я была у врача?', 'Сколько я сплю?', 'Мне писала Аня?'])
    assert.equal(beyondData(question, NOTHING), false, question);
});

test('a question without its question mark, or left open for the answer, is no sentence I tell', async () => {
  const open = [
    'was i bad in january 2025', 'we moved in together when', 'i lived with leo since', 'i live in', 'stories i tell', 'my cat is called', "my cat's name is", 'i started the cello when', 'my birthday is on', 'things i learned',
    'in what year did i get the cat', 'in which cities have i been', 'since when do i know leo', 'i moved to berlin in', 'I may have gone to Rome in 2021', 'i lived in krakow until what year', 'people i know', 'we went skiing in january',
    'в каких городах я была', 'в каком году я взяла кота', 'с какого года я живу в берлине', 'с каких пор я знаю лео', 'кем я работала в 2022', 'работаю в lumen с какого года', 'я живу в', 'мою кошку зовут', 'насколько часто я пишу ане',
    'истории, которые я рассказываю', 'до какого года я жила в риме', 'про что я писала лео', 'мы с лео познакомились когда', 'я начала играть в мае', 'лео о чем мы говорили', 'ане что я писала', 'ане когда я писала', 'давно мы дружим с аней', 'месяцы, когда я больше всего писала ане', 'я больше пишу ане или маме', 'мы с анной берг', 'i searched for cello', 'i was in krakow twice', 'i listened to radiohead',
  ];
  assert.deepEqual(open.filter((one) => beyondData(one, NOTHING)), []);
  const ask = irene();
  assert.match(((await ask('работаю в lumen с какого года')) as { say: string }).say, /2024/);
  assert.match(((await ask('my cat is called')) as { say: string }).say, /Pixel/);
  // the same words in a sentence I tell
  const told = ['I have nothing to look forward to', 'I cry when I hear that song', 'I think about what he said every night', 'I hate the house I live in', 'Я ни с кем не разговариваю', 'В какой-то момент я перестала плакать', 'Чем я это заслужила?', 'Я плачу, когда слышу эту песню', 'Things I never said to him keep me awake', 'I was in love with him', 'I went to bed alone again', 'День, когда я его потеряла, не отпускает', 'Мне больно, что я ему не сказала'];
  assert.deepEqual(told.filter((one) => !beyondData(one, NOTHING)), []);
});
