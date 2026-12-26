// A made-up life made to trip Ask: people called Will, May and A Berg, shows called May, News, Friends and Leo, a year in
// care, a death, two Annas, a cat with a town's name, and books and shows with no date. Nothing here is anyone's.
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { LeadLife } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import type { OfferFrom } from '../src/core/offer.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { pairs } from '../src/core/twin.ts';

export const TODAY = '2026-12-22';

const MINE: Mine = {
  [mineKey.personGone('Grandpa')]: 'March 2026',
  [mineKey.personIs('Grandpa')]: "my mother's father, born in 1933",
  'person:Grandpa:names': 'Gramps, Ivan Petrovich, Иван Петрович',
  [mineKey.personIs('Will')]: 'my brother',
  [mineKey.personQuiet('Daniel Ross')]: 'yes',
  [mineKey.care('2021')]: 'yes',
  [mineKey.about('own-1')]: 'I was born in Saratov and grew up in Brno.',
  [mineKey.about('own-2')]: 'I draw maps of places that do not exist.',
  [mineKey.answer('born')]: 'Saratov, 1990',
  [mineKey.when('show', 'Lost')]: '2010|in the dorm, with my roommate',
};

/** What the life is made of, with other words of mine added or changed. */
export function hostileFrom(more: Mine = {}): OfferFrom {
  const mine = { ...MINE, ...more };
  const files = new FileLife();
  const person = (name: string, first: string, last: string, messages: number) => files.people.set(name, { first, last, messages, mine: Math.floor(messages / 2) } as never);
  person('Will', '2018-02-03', '2026-11-20', 900);
  person('May Lee', '2019-04-05', '2026-12-01', 700);
  person('A Berg', '2020-01-10', '2026-10-01', 300);
  person('Anna Novak', '2020-06-01', '2025-05-05', 200);
  person('Leo Hart', '2021-03-14', '2026-12-10', 1200);
  person('Grandpa', '2018-01-01', '2026-02-20', 800);
  person('Mom', '2018-01-01', '2026-12-15', 1000);
  person('Daniel Ross', '2019-01-01', '2024-01-01', 90);
  files.talk.set('2026-12', new Map([['Mom', 40], ['Leo Hart', 60], ['May Lee', 20]]));
  files.talk.set('2026-11', new Map([['Mom', 30], ['Leo Hart', 70], ['Will', 50]]));
  const note = (day: string, title: string, text = '') => files.notes.set(day.slice(0, 7), [...(files.notes.get(day.slice(0, 7)) ?? []), [day, title, text]]);
  note('2019-05-04', 'Planted tomatoes on the balcony', 'I will water them in the morning. May was warm.');
  note('2021-03-14', 'Met Leo', "At Anna's birthday party.");
  note('2021-08-02', 'The worst summer', 'I may never talk about it.');
  note('2022-04-01', 'Moved in with Leo', 'The apartment near the park.');
  note('2023-06-18', 'Grandpa turned 90', 'The whole family came.');
  note('2024-03-09', 'Adopted Roma the cat');
  note('2024-07-01', 'Friends came over', 'We cooked until midnight.');
  files.posts.set('2024-06', [['2024-06-11', 'Facebook', "Promotion! Still can't believe it."]]);
  files.diary.set('2025-02', [['2025-02-03', 'A burger at a restaurant by the river. Leo was alive with stories.']]);
  files.calendar.set('2025-03', [['2025-03-13', "Anna Novak's birthday"]]);
  files.calendar.set('2025-05', [['2025-05-09', "Mom's birthday"]]);
  files.watched.set('2025-02', new Map([['Dark', 4]]));
  files.books.set('2023-02', [['2023-02-26', 'Pachinko', 'Min Jin Lee']]);
  files.undatedShows = new Map([['Friends', 240], ['Leo', 1], ['News', 12], ['May', 6], ['Lost', 121]]);
  files.undatedBooks = [['Poems', 'Anna Berg'], ['The Trial', 'Franz Kafka']];
  files.replies = [
    ['2025-06-01', 'Leo Hart', 'Did you see my keys?', 'on the shelf'],
    ['2025-06-02', 'Will', 'Love you, sis', 'love you too'],
    ['2025-06-03', 'May Lee', 'The gallery opens in May', 'I will come'],
    ['2025-06-04', 'Grandpa', 'I found your old drawings', 'Keep them for me'],
  ];
  const life = buildLife([], [], [], new Towns(''), files);
  return { life, files, notes: [], mine, today: TODAY };
}

/** The life as Ask reads it. */
export function hostile(more: Mine = {}): LeadLife {
  const at = hostileFrom(more);
  return lifeToAsk({ ...at, name: 'Irene Brooks', records: records(at.files, at.life), pairs: pairs(at.files) });
}

/** The first line Ask says, as the screen shows it. */
export async function firstLine(question: string, at: LeadLife): Promise<string> {
  const { reply } = await firstAnswer(question, at);
  if (reply.kind === 'answer') return reply.say;
  if (reply.kind === 'unknown') return `I don't know yet. ${reply.why}`;
  if (reply.kind === 'held') return `held: ${reply.quote ? `${reply.quote.who}: ${reply.quote.said}` : (reply.note ?? '')}`;
  return reply.kind;
}
