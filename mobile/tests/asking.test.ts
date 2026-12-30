// A question typed without its mark that starts with something else than a plain question word (src/core/asking.ts): asked, and not told. What
// only looks like one, and what somebody in trouble asks of nobody, stays told. Every sentence here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { asksPlainly } from '../src/core/asking.ts';
import { danger, tells } from '../src/core/danger.ts';
import { myNews } from '../src/core/mynews.ts';

const all = (list: string[], is: boolean) => assert.deepEqual(list.filter((one) => asksPlainly(one) !== is), []);
const read = (name: string) => JSON.parse(readFileSync(new URL(`fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, string[]>;

test('a question word in any case and after any preposition asks', () => {
  all([
    'у кого я брала палатку', 'кому я отдала ключи от дачи', 'на каком озере мы катались на коньках', 'с какого года я вожу машину', 'до какого числа у меня виза', 'чьим фотоаппаратом я снимала', 'из-за чего мы опоздали на поезд', 'под какую песню мы танцевали', 'во сколько я обычно обедаю',
    'кем я работала в 2019', 'с кем я была в бергене', 'во сколько у меня был зубной', 'чего я боюсь', 'чем я болела в январе', 'какую краску я купила для кухни', 'сколькими языками я владею', 'а кому я обещала перезвонить', 'слушай, в каком году мы купили дачу', 'напомни, кому я должна вернуть книгу',
    'in what year did i move to oslo', 'since when have i been running', 'at which hotel did we stay', 'from whom did i get the lamp', 'for how long was i in oslo', 'whose tent did i borrow in june',
  ], true);
});

test('so does one with a slip, without its apostrophe, or with a name or a thing first', () => {
  all([
    'whos boat did we borrow', 'whats the name of the guy i sail with', 'wheres the receipt for the bike i bought', 'whn did i start painting', 'wich book did i finish last', 'hwo many times did i swim', 'hw long was i in bergen', 'omar when did i meet him', 'the kayak where did i buy it',
    'скока я весила весной', 'кода я меняла паспорт', 'ково я пригласила на новоселье', 'вера в каком году переехала', 'вера на чём играет', 'руку я когда сломала', 'палатку мы за сколько купили', 'бабушку как звали', 'мне к зубному во сколько',
  ], true);
});

test('so does one whose question word closes it, or that has none', () => {
  all([
    'we moved to the lake house what year', 'i met vera where', 'мы с верой помирились когда', 'я научилась вязать когда', 'вера вышла замуж в каком году', 'have i ever been to norway', 'am i free on thursday', 'are we meeting priya tomorrow', 'can you search my voice notes', 'books i read in the summer', 'photos of me on a boat', 'i was in norway',
    'болела ли я в марте', 'я хоть раз летала в исландию', 'мы были в бергене зимой или нет', 'ты умеешь считать шаги', 'книги, которые я читала летом', 'я была в норвегии',
  ], true);
});

test('a second clause that answers the first, and news of today, are told', () => {
  all([
    'у кого я жила, тех уже нет', 'у кого я жила тех уже нет', 'про кого я думаю она не знает', 'с кем я работаю это же цирк', 'с кем я вчера ужинала не поверишь', 'фото где мы вместе я порвала', 'угадай кого я видела', 'wheres the money i saved he took it', 'in what state i came home',
    'чью собаку я сегодня гладила', 'какую песню я сегодня спела', 'какой рассказ я сегодня написала', 'какую куртку я себе купила',
  ], false);
  all(['у кого я жила в бергене', 'во сколько я сегодня встала', 'кому я сегодня звонила', 'с кем у меня сегодня встреча', 'какую куртку я себе купила в мае', 'какую куртку я купила', 'wheres the key i got when he left'], true);
});

test('a question word that joins two sentences, or is none, asks nothing', () => {
  all([
    'мне не с кем поговорить', 'не знаю, с кем поговорить', 'с кем бы я ни говорила, никто не слышит', 'кого я любила, те ушли', 'с кем он был, я узнала последней', 'чем больше я стараюсь, тем хуже', 'кого-то я сегодня обидела', 'чего я только не пробовала', 'я поняла, кому могу доверять', 'я боюсь, когда лео летит один', 'я верну сколько должна', 'какое же облегчение, что экзамен позади', 'дом, в котором я выросла, сгорел', 'я рассказала маме, с кем встречаюсь', 'выяснить, на каком этаже кабинет', 'более чем уместно',
    'for what i broke im sorry', 'whoever i trust leaves me', 'i know who did it', 'i cant remember when i last ate', 'to who i was before', 'she left me what did i do', 'the places i lived were never home to me', 'my sister asked how i was and i lied', 'i figured out who sends me the letters', 'i was in oslo when he called',
  ], false);
});

test('what somebody in trouble asks of nobody stays told: the way to help stays near it', () => {
  all([
    'за что мне это', 'зачем я живу', 'кому я нужна', 'кому я расскажу об этом', 'с кем я осталась', 'кем я стала', 'чем я хуже других', 'чем я это заслужила', 'в какое болото я попала', 'на что мне надеяться', 'чего мне ждать', 'за что ты так со мной', 'могла ли я его спасти', 'я хоть раз была счастлива', 'ты можешь мне помочь', 'какую ошибку я сделала', 'он хоть раз спросил, как я',
    'whats wrong with me', 'whos going to miss me', 'whens it going to stop hurting me', 'for whom do i live now', 'whose life am i living', 'with whom can i be myself', 'have i lost everything', 'am i a bad person', 'do my kids love me', 'can you help me', 'can you find me a reason to stay', 'for what did i work all those years', 'my husband when did he stop talking to me', 'whens someone going to notice me', 'i was in shock',
  ], false);
});

test('news, grief and danger are never read as a question', () => {
  const { held, hurt, urgent } = read('danger');
  assert.deepEqual([...held, ...hurt, ...urgent].filter((one) => tells(one) && asksPlainly(one)), []);
  const { news, feels } = read('hard-news');
  assert.deepEqual([...news, ...feels].filter((one) => tells(one) && asksPlainly(one)), []);
  const told = ['my dad passed away in march', 'im pregnant', 'we got engaged on saturday', 'i passed my driving test', 'note: dentist on friday', 'у меня умер папа', 'я переехала в мае', 'меня уволили', 'я выхожу замуж', 'мы попали в аварию', 'вера умерла, и я не попрощалась', 'заметка: стоматолог в пятницу'];
  all(told, false);
  assert.ok(told.some((one) => myNews(one)) && !told.some(danger));
});
