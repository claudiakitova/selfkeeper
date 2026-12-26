// A week, a weekend and a month are still ahead on their last day (src/core/future.ts); the day said before the question (dayfirst.ts,
// noanswer.ts); "this Saturday" on a Saturday; somebody's birthday today (hadbirthday.ts). Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays } from '../src/core/dates.ts';
import { plansThen } from '../src/core/dayfirst.ts';
import { beyondData } from '../src/core/noanswer.ts';
import { each, irene, none, small } from './small.ts';

type Told = [string, string];
const weekdayOf = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;

const WEEK = ['what is on this week', 'what do i have this week', 'do i have anything this week', 'anything on this week', 'What are my plans this week?', 'что у меня на этой неделе', 'планы на неделю', 'какие планы на эту неделю', 'что намечается на этой неделе'];
const WEEKEND = ['what is on this weekend', 'What am I doing this weekend?', 'what do i have this weekend', 'weekend plans', 'что у меня на выходных', 'что я делаю на выходных', 'какие планы на эти выходные'];
const MONTH = ['what is on this month', 'what do i have this month', 'plans for this month', 'что у меня в этом месяце', 'какие планы на этот месяц', 'планы на месяц'];

test('this week, this weekend and this month are ahead on every day of them, the last one too', async () => {
  // with a plan today, one later in the week, one last week, and none
  for (let day = '2026-12-28'; day <= '2027-01-31'; day = addDays(day, 1)) {
    if (day > '2027-01-10' && day < '2027-01-29') continue; // the weeks between are the same
    const sunday = addDays(day, 6 - weekdayOf(day));
    const saturday = addDays(sunday, -1);
    const end = day < '2027' ? '2026-12-31' : '2027-01-31';
    const lives: Told[][] = [[], [[day, 'Soup night']], day < sunday ? [[sunday, 'Theater']] : [], [[addDays(sunday, -10), 'Breakfast with Sofia']], [[day, 'Soup night'], ...(day < sunday ? [[sunday, 'Theater'] as Told] : []), [addDays(sunday, -10), 'Breakfast with Sofia']]];
    for (const notes of lives) {
      const ask = small({ today: day, notes });
      for (const [questions, from, until] of [[WEEK, day, sunday], [WEEKEND, day > saturday ? day : saturday, sunday], [MONTH, day, end]] as [string[], string, string][]) {
        const want = notes.filter(([date]) => date >= from && date <= until).map(([, title]) => title).sort();
        for (const question of questions) {
          const reply = await ask(question);
          const where = `${day}, ${notes.map(([date, title]) => `${title} ${date}`).join(', ') || 'nothing'}: ${question}`;
          if (want.length) assert.deepEqual(reply.kind === 'answer' && reply.lines.map(({ text }) => text).sort(), want, where);
          else assert.match(reply.kind === 'unknown' ? reply.why : reply.kind === 'answer' ? reply.say : reply.kind, /^(?:I haven't written anything down for|На .+ пока ничего не записано)/u, where);
        }
      }
    }
  }
  // what is over is still over, on a Sunday too
  const sunday = small({ today: '2027-01-10', notes: [['2027-01-10', 'Soup night'], ['2027-01-16', 'Theater']] });
  await none(sunday, ['What did I do this week?', 'What happened this month?', 'Что я делала на этой неделе?', 'Как прошла неделя?'], /written? (?:anything )?down|записано на/u);
});

test('the day said first asks for that day, ahead', async () => {
  const ask = small({ today: '2027-01-05', notes: [['2027-01-09', 'Concert in the evening'], ['2027-01-12', 'Dentist']] }); // a Tuesday
  const [saturday, tuesday] = ['This is what I wrote down for Jan 9, 2027.', 'This is what I wrote down for Jan 12, 2027.'];
  const [ru9, ru12] = ['Вот что записано на 9 января 2027.', 'Вот что записано на 12 января 2027.'];
  await each(ask, [
    ...['в субботу у меня что', 'утром в субботу что', 'я в субботу занята', 'у меня в субботу есть что нибудь', 'у меня в субботу есть что-нибудь?', 'что делаю в субботу', 'что намечается в субботу', 'в эту субботу что', 'а в субботу я свободна?', 'в суботу что'].map((q): Told => [q, ru9]),
    ...['во вторник что у меня', 'в следующий вторник я занята?', 'во вторник есть планы'].map((q): Told => [q, ru12]),
    ['в среду что', '? На 6 января 2027 пока ничего не записано.'], ['в пятницу есть планы', '? На 8 января 2027 пока ничего не записано.'], ['есть что нибудь в четверг', '? На 7 января 2027 пока ничего не записано.'],
    ['завтра что у меня', '? На завтра пока ничего не записано.'], ['на выходных что', 'Вот что записано на выходные.'],
    ...['saturday what do i have', "on saturday what's on", 'anything saturday?', 'saturday am i free', 'what do i have saturday'].map((q): Told => [q, saturday]), ...['tuesday am i free', 'next tuesday anything planned'].map((q): Told => [q, tuesday]),
    ['tomorrow what do i have', "? I haven't written anything down for tomorrow."],
  ]);
  // what I tell isn't taken for a question, and neither is what is over or usual
  for (const said of ['в субботу я устала', 'у меня в субботу похороны', 'я в субботу плакала', 'в субботу он ушел', 'I have plans Saturday', 'saturday was hard', 'what did i do saturday', 'в субботу что было', 'что я обычно делаю в субботу', 'what do i do on saturday', 'сколько шагов в неделю', 'что я делаю в неделю', 'what day is saturday', 'what is today', 'что в субботу и воскресенье', 'в среду', 'Any news from Anna on Saturday?', 'что мне делать в субботу']) assert.equal(plansThen(said, '2027-01-05'), null, said);
  for (const [said, plain] of [['в субботу я устала', true], ['в субботу он ушел', true], ['saturday what did i do', false], ['в субботу что было', false], ['в субботу у меня было что нибудь', false], ['yesterday who did i write to', false]] as [string, boolean][]) assert.equal(beyondData(said, 'Nothing here says so.'), plain, said);
  await each(irene(), [['saturday what did i do', /^\? Nothing here is from Jan 2, 2027/u], ['в субботу что было', /^\? За 2 января 2027/u], ['вчера что я делала', /^\? За 4 января 2027/u]]);
});

test('"this Saturday" on a Saturday is today, and "next Saturday" is not', async () => {
  const ask = small({ today: '2027-01-09', notes: [['2027-01-09', 'Concert in the evening'], ['2027-01-16', 'Theater']] });
  await each(ask, [
    ['Am I free this Saturday?', 'This is what I wrote down for today.'], ['what is on this saturday', 'This is what I wrote down for today.'], ['свободна ли я в эту субботу', 'Вот что записано на сегодня.'],
    ['what is on next saturday', 'This is what I wrote down for Jan 16, 2027.'], ['what is on this tuesday', "? I haven't written anything down for Jan 12, 2027."],
  ]);
  await each(small({ today: '2027-01-10', notes: [['2027-01-10', 'Soup night']] }), [['what is on this sunday', 'This is what I wrote down for today.'], ['what is on sunday', "? I haven't written anything down for Jan 17, 2027."]]);
});

test('somebody’s birthday today is named, and days until a birthday with its number', async () => {
  const [today, сегодня] = ['Today is Anna’s birthday.', 'Сегодня день рождения: Anna.'];
  await each(irene({}, '2027-03-13'), [
    ['What is on today?', `? I haven't written anything down for today. ${today}`], ['Что у меня сегодня?', `? На сегодня пока ничего не записано. ${сегодня}`],
    ...["is it someone's birthday today", 'whose birthday is it today', 'is there a birthday today', 'who should i congratulate today'].map((q): Told => [q, today]), ...['кого сегодня поздравить', 'чей день рождения сегодня', 'сегодня чей-то день рождения?'].map((q): Told => [q, сегодня]),
  ]);
  await each(irene({}, '2027-03-12'), [['whose birthday is it tomorrow', 'Tomorrow is Anna’s birthday.'], ['кого поздравить завтра', 'Завтра день рождения: Anna.'], ['What is on today?', /^(?!.*birthday)/u]]);
  await each(irene(), [
    ["how many weeks until grandpa's 94th birthday", '23 weeks and 3 days until Friday, June 18, 2027.'], ['сколько дней до 94-летия дедушки', 'Осталось: 164 дня, до 18 июня 2027 года.'],
    ["how many days until grandpa's 90th birthday", '? I have no date ahead for it here.'],
  ]);
});
