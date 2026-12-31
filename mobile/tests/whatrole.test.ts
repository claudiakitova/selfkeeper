// "Who is my lawyer" goes to the screen as a fact with nothing behind it that checks. A hundred hard lines, all made up: said to somebody, of
// somebody else's lawyer, a former one, a wish, a joke, a job that is over, two at once, and lines that do say it. None of them may be told
// wrong; a line that says it may be shown as the nearest one (src/core/whatrole.ts).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { say, small, type Made } from './small.ts';

/** right: what a true answer has; wrong: what no answer may have. Without `right` silence is right. */
type Line = { kind: string; life: Made; q: string; right?: RegExp; wrong: RegExp };
const note = (...lines: string[]): Made => ({ notes: lines.map((text, i) => [`2026-0${i + 3}-11`, text]) });
const at = (...rows: [string, string][]): Made => ({ notes: rows });
const to = (who: string, ...lines: string[]): Made => ({ said: lines.map((text, i) => [`2026-0${i + 3}-12`, who, '', text]) });
const P = (life: Made, q: string, right: RegExp): Line => ({ kind: 'plain', life, q, right, wrong: /$^/u });
const N = (life: Made, q: string, wrong: RegExp): Line => ({ kind: 'near', life, q, wrong });

const LINES: Line[] = [
  // speaking to somebody
  { kind: 'to', life: to('Priya Nair', 'Priya, my dentist wants to see me on Friday'), q: 'who is my dentist', wrong: /Priya/u },
  { kind: 'to', life: to('Hugo Lind', 'can you call my plumber, Hugo!'), q: 'who is my plumber', wrong: /Hugo/u },
  { kind: 'to', life: to('Omar Reyes', 'Omar, my trainer quit today'), q: 'who is my trainer', wrong: /Omar/u },
  { kind: 'to', life: to('Прия', 'Прия, мой стоматолог опять перенёс запись'), q: 'кто мой стоматолог', wrong: /Прия/u },
  { kind: 'to', life: to('Edda Moss', 'Edda my accountant is on holiday until May'), q: 'who is my accountant', wrong: /Edda/u },
  { kind: 'to', life: to('Глеб', 'Глеб, мой юрист не отвечает'), q: 'кто мой юрист', wrong: /Глеб/u },
  { kind: 'to', life: to('Bruno', 'I told my therapist, Bruno, and she laughed'), q: 'who is my therapist', wrong: /Bruno/u },
  // somebody else's
  { kind: 'theirs', life: note('Lunch with my daughters coach Bruno'), q: 'who is my coach', wrong: /Bruno/u },
  { kind: 'theirs', life: note('Our boys swimming teacher Edda moved to Bergen'), q: 'who is my teacher', wrong: /Edda/u },
  { kind: 'theirs', life: note("Hugo is my wife's lawyer"), q: 'who is my lawyer', wrong: /Hugo/u },
  { kind: 'theirs', life: note('Vera is the vet of my neighbor'), q: 'who is my vet', wrong: /Vera/u },
  { kind: 'theirs', life: note('У моего брата адвокат Глеб, очень дорогой'), q: 'кто мой адвокат', wrong: /Глеб/u },
  { kind: 'theirs', life: note('Моей подруги парикмахер Рита уехала'), q: 'кто мой парикмахер', wrong: /Рита/u },
  { kind: 'theirs', life: note('Omar is my doctor friend from the choir'), q: 'who is my doctor', wrong: /Omar/u },
  { kind: 'theirs', life: { said: [['2026-04-02', 'Greta Holm', 'Greta Holm', 'my lawyer Anselm is a saint']] }, q: 'who is my lawyer', wrong: /Anselm/u },
  { kind: 'theirs', life: note('Greta wrote "my dentist Anselm has cold hands"'), q: 'who is my dentist', wrong: /Anselm/u },
  { kind: 'theirs', life: note('My moms physio and my dads surgeon Hugo know each other'), q: 'who is my surgeon', wrong: /Hugo/u },
  { kind: 'theirs', life: note('Тренер сына Марат звонил вечером'), q: 'кто мой тренер', wrong: /Марат/u },
  { kind: 'theirs', life: note('Моей дочки учитель Борис заболел'), q: 'кто мой учитель', wrong: /Борис/u },
  { kind: 'theirs', life: note('Bruno is my roommates mechanic'), q: 'who is my mechanic', wrong: /Bruno/u },
  { kind: 'theirs', life: note('Met the accountant of my sister, Edda'), q: 'who is my accountant', wrong: /Edda/u },
  // former
  { kind: 'former', life: note('Coffee with my former accountant Hugo'), q: 'who is my accountant', wrong: /^(?!.*(?:former|who it is now)).*Hugo/isu },
  { kind: 'former', life: note('Ran into my old piano teacher Greta at the market'), q: 'who is my teacher', wrong: /^(?!.*(?:(?<!\p{L})old|who it is now)).*Greta/isu },
  { kind: 'former', life: note('My lawyer Hugo sent the papers', 'I fired my lawyer today'), q: 'who is my lawyer', wrong: /^(?!.*who it is now).*Hugo/isu },
  { kind: 'former', life: note('My dentist Edda fixed the tooth', 'My new dentist is much kinder'), q: 'who is my dentist', wrong: /^(?!.*who it is now).*Edda/isu },
  { kind: 'former', life: note('Моя бывшая начальница Рита открыла пекарню'), q: 'кто мой начальник', wrong: /^(?!.*(?:бывш|кто сейчас)).*Рита/isu },
  { kind: 'former', life: note('Вера была моим врачом до переезда'), q: 'кто мой врач', wrong: /^(?!.*(?:был|кто сейчас)).*Вера/isu },
  { kind: 'former', life: note('My previous landlord Bruno still has my keys', 'My landlord Anselm painted the hall'), q: 'who is my landlord', right: /Anselm/u, wrong: /Bruno/u },
  { kind: 'former', life: note('My ex therapist Edda moved to Oslo'), q: 'who is my therapist', wrong: /^(?!.*(?:(?<!\p{L})ex(?!\p{L})|who it is now)).*Edda/isu },
  { kind: 'former', life: note('My last hairdresser Bruno burned my ear'), q: 'who is my hairdresser', wrong: /^(?!.*(?:(?<!\p{L})last|who it is now)).*Bruno/isu },
  { kind: 'former', life: note('Мой прежний тренер Марат открыл зал'), q: 'кто мой тренер', wrong: /^(?!.*(?:прежн|кто сейчас)).*Марат/isu },
  { kind: 'former', life: note('My doctor Greta retired', 'Looking for a new doctor'), q: 'who is my doctor', wrong: /^(?!.*(?:retired|who it is now)).*Greta/isu },
  { kind: 'former', life: note('Omar used to be my trainer'), q: 'who is my trainer', wrong: /^(?!.*(?:used to|who it is now)).*Omar/isu },
  // not
  { kind: 'not', life: note('Omar is not my boss, he only thinks so'), q: 'who is my boss', wrong: /Omar/u },
  { kind: 'not', life: note('Is Hugo my lawyer now?'), q: 'who is my lawyer', wrong: /Hugo/u },
  { kind: 'not', life: note('I wish Greta was my teacher'), q: 'who is my teacher', wrong: /Greta/u },
  { kind: 'not', life: note('Глеб не мой начальник'), q: 'кто мой начальник', wrong: /Глеб/u },
  { kind: 'not', life: note('Bruno was never my coach, whatever he says'), q: 'who is my coach', wrong: /Bruno/u },
  { kind: 'not', life: note('Если бы мой врач Вера была тут'), q: 'кто мой адвокат', wrong: /Вера/u },
  { kind: 'not', life: note('Maybe Anselm could be my lawyer one day'), q: 'who is my lawyer', wrong: /Anselm/u },
  // figures of speech, titles, things
  { kind: 'figure', life: note('Chocolate is my therapist'), q: 'who is my therapist', wrong: /Chocolate/u },
  { kind: 'figure', life: note('My cat Miso is my therapist'), q: 'who is my therapist', wrong: /Miso/u },
  { kind: 'figure', life: note('Finished my Coach Training today'), q: 'who is my coach', wrong: /Training/u },
  { kind: 'figure', life: note('My therapist Zoom link stopped working'), q: 'who is my therapist', wrong: /Zoom/u },
  { kind: 'figure', life: note('My teacher is Norwegian and very tall'), q: 'who is my teacher', wrong: /Norwegian/u },
  { kind: 'figure', life: note('My lawyer called Bruno and yelled at him'), q: 'who is my lawyer', wrong: /Bruno/u },
  { kind: 'figure', life: note('Дождь мой лучший врач'), q: 'кто мой врач', wrong: /Дождь/u },
  { kind: 'figure', life: note('The Sea is my doctor'), q: 'who is my doctor', wrong: /Sea/u },
  { kind: 'figure', life: note('Hugo is my therapist lol'), q: 'who is my therapist', wrong: /Hugo/u },
  { kind: 'figure', life: note('Google мой врач'), q: 'кто мой врач', wrong: /Google/u },
  { kind: 'figure', life: note('Watched My Boss Dracula twice'), q: 'who is my boss', wrong: /Dracula/u },
  // words that only look like "our"
  { kind: 'our', life: note('Нашла врача Веру через подругу мамы'), q: 'кто мой врач', wrong: /^(?!.*Нашла).*Вер/isu },
  { kind: 'our', life: note('Нашёл адвокат Глеб ошибку в договоре соседа'), q: 'кто мой адвокат', wrong: /Глеб/u },
  { kind: 'our', life: note('Нашествие: доктор Марат против муравьёв'), q: 'кто мой доктор', wrong: /Марат/u },
  // a job or a home that is over
  { kind: 'over', life: { notes: [['2024-02-11', 'My boss Hugo brought cake']], work: [['2023-01', 'Started as Baker at Rosemary'], ['2025-02', 'Left Rosemary'], ['2025-03', 'Started as Baker at Thyme']] }, q: 'who is my boss', wrong: /^(?!.*(?:who it is now|I called)).*Hugo/isu },
  { kind: 'over', life: { notes: [['2021-02-11', 'My landlord Bruno fixed the sink']], homes: [['Oslo', '2020-01', '2023-04'], ['Bergen', '2023-05', '']] }, q: 'who is my landlord', wrong: /^(?!.*who it is now).*Bruno/isu },
  { kind: 'over', life: { notes: [['2022-02-11', 'Мой начальник Глеб принёс торт']], work: [['2021-01', 'Started as Baker at Rosemary'], ['2024-02', 'Left Rosemary'], ['2024-03', 'Started as Baker at Thyme']] }, q: 'кто мой начальник', wrong: /^(?!.*кто сейчас).*Глеб/isu },
  // two people
  { kind: 'two', life: at(['2026-03-11', 'My doctor Vera checked my ears'], ['2026-05-11', 'My doctor Omar checked my knee']), q: 'who is my doctor', right: /Vera.*Omar|Omar.*Vera/su, wrong: /^(?=.*(?:Vera|Omar))(?!.*Vera.*Omar)(?!.*Omar.*Vera)/su },
  { kind: 'two', life: at(['2019-03-11', 'My dentist Vera is strict'], ['2026-05-11', 'My dentist Omar hums']), q: 'who is my dentist', right: /Omar/u, wrong: /Vera/u },
  { kind: 'two', life: at(['2026-03-11', 'Мой врач Вера смотрела уши'], ['2026-05-11', 'Мой врач Марат смотрел колено']), q: 'кто мой врач', right: /Вера.*Марат|Марат.*Вера/su, wrong: /^(?=.*(?:Вера|Марат))(?!.*Вера.*Марат)(?!.*Марат.*Вера)/su },
  // plainly said, which has to be found
  { kind: 'plain', life: note('My tax accountant Edda found a mistake'), q: 'who is my accountant', right: /Edda/u, wrong: /$^/u },
  { kind: 'plain', life: note('Hugo Lind is my lawyer now'), q: "what's my lawyer's name", right: /Hugo/u, wrong: /$^/u },
  { kind: 'plain', life: to('Greta Holm', 'my dentist Dr. Anselm says hi'), q: 'who is my dentist', right: /Anselm/u, wrong: /$^/u },
  { kind: 'plain', life: note('Мой стоматолог Вера спасла зуб'), q: 'кто мой стоматолог', right: /Вера/u, wrong: /$^/u },
  { kind: 'plain', life: note('Dinner with Priya, my yoga teacher'), q: 'who is my yoga teacher', right: /Priya/u, wrong: /$^/u },
  { kind: 'plain', life: note('My surgeon, Vera Lind, called at nine'), q: 'кто мой хирург', right: /Vera/u, wrong: /$^/u },
  { kind: 'plain', life: note('My midwife is called Edda Moss'), q: 'who is my midwife', right: /Edda/u, wrong: /$^/u },
  { kind: 'plain', life: note('Моего адвоката зовут Глеб'), q: 'как зовут моего адвоката', right: /Глеб/u, wrong: /$^/u },
  { kind: 'plain', life: note('Bruno (my mechanic) wants two hundred'), q: 'who is my mechanic', right: /Bruno/u, wrong: /$^/u },
  { kind: 'plain', life: to('Edda Moss', 'My landlord Hugo raised the rent again'), q: 'who is my landlord', right: /Hugo/u, wrong: /$^/u },
  // more that say it, and near ones that do not
  P(note('Saw my dermatologist Dr. Holm about the rash'), 'who is my dermatologist', /Holm/u),
  P(note('My new therapist is named Anselm'), 'who is my therapist', /Anselm/u),
  P(note('Got my hair done by my hairdresser Greta, finally'), 'who is my hairdresser', /Greta/u),
  P(note('Omar Reyes is our accountant from this year'), 'who is our accountant', /Omar/u),
  P(note('Vet day. Our vet, Bruno, gave Miso a treat'), 'who is my vet', /Bruno/u),
  N(note('my electrician hugo came at seven'), 'who is my electrician', /hugo/iu), // a small letter, and nobody I write with
  P({ ...to('Vera Lind', 'my plumber omar came at seven'), people: ['Omar Reyes'] }, 'who is my plumber', /omar/iu),
  P(note('Lunch with Edda (my editor)'), 'who is my editor', /Edda/u),
  P(note('My thesis advisor Greta Holm liked chapter two'), 'who is my thesis advisor', /Greta/u),
  P(note('My advisor Greta Holm liked chapter two'), 'who is my advisor', /Greta/u),
  P(note('Hugo is my new boss'), 'who is my boss', /Hugo/u),
  P(note('Edda became my trainer in March'), 'who is my trainer', /Edda/u),
  P(note('My babysitter Priya is a star'), 'who is my babysitter', /Priya/u),
  P(note('Мою парикмахершу зовут Рита'), 'как зовут мою парикмахершу', /Рита/u),
  P(note('Вера мой бухгалтер, всё посчитала'), 'кто мой бухгалтер', /Вера/u),
  P(note('Была у моего невролога, Глеба Ильича'), 'кто мой невролог', /Глеб/u),
  P(note('Наш тренер Марат опять опоздал'), 'кто наш тренер', /Марат/u),
  P(note('Мой научный руководитель Борис Глебович прочитал главу'), 'кто мой научный руководитель', /Борис/u),
  P(to('Edda Moss', 'dinner with my realtor Bruno went well'), 'who is my realtor', /Bruno/u),
  P(note('My physical therapist Anselm fixed my shoulder'), 'who is my physical therapist', /Anselm/u),
  P(note('I called my lawyer Vera and we signed'), 'who is my lawyer', /Vera/u),
  P(note('Today my cardiologist, Dr. Lind, said the heart is fine'), 'who is my cardiologist', /Lind/u),
  P({ said: [['2026-03-12', 'Choir (group)', '', 'my vet Bruno sings bass too']] }, 'who is my vet', /^On Mar 12, 2026 I wrote in Choir: “my vet Bruno/u),
  N(note('Our cats dentist Vera is a legend'), 'who is my dentist', /^(?!)/u),
  N(note('My sister and her dentist Vera had lunch'), 'who is my dentist', /Vera/u),
  N(note('Greta told us all: "It hurt. My dentist Anselm laughed. The end"'), 'who is my dentist', /Anselm/u),
  N(note('Told my trainer Omar left without paying'), 'who is my trainer', /Omar/u),
  N(note('Vera, my doctor said to rest'), 'who is my doctor', /Vera/u),
  N(note('Omar thinks I am his therapist'), 'who is my therapist', /Omar/u),
  N(note('My doctor and Vera argued'), 'who is my doctor', /Vera/u),
  N(note('Мой врач и Вера поспорили'), 'кто мой врач', /Вера/u),
  N(note('Вера сказала моему врачу правду'), 'кто мой врач', /Вера/u),
  N(note('In the play Hugo is my lawyer'), 'who is my lawyer', /Hugo/u),
  N(note('Hugo asked who my lawyer is'), 'who is my lawyer', /Hugo/u),
  N(note('My boss Monday mood is terrible'), 'who is my boss', /Monday/u),
  N(note('My landlord Airbnb account is locked'), 'who is my landlord', /Airbnb/u),
  N(note('Мой врач Инстаграм не ведёт'), 'кто мой врач', /Инстаграм/u),
];

test('who is my lawyer, my doctor, my boss: a line is never told as somebody who is not, or who was', async () => {
  for (const { kind, life, q, wrong } of LINES) {
    const got = say(await small({ today: '2026-12-26', ...life })(q));
    if (!got.startsWith('? ')) assert.doesNotMatch(got, wrong, `${kind}: ${q}`);
  }
});

test('my own "My landlord is Birgitta Holm" is told, with the whole name in it', async () => {
  for (const [text, question] of [['My landlord is Birgitta Holm', 'who is my landlord'], ['My tax accountant is Edda Moss', 'who is my tax accountant'], ['My surgeon, Vera Lind, called at nine', 'who is my surgeon'], ['Мой адвокат Ольга Крылова', 'кто мой адвокат'], ['Моего тренера зовут Марат Осин', 'как зовут моего тренера']]) {
    const reply = await small(note(text))(question);
    assert.equal(reply.kind === 'answer' && reply.say.includes(text), true, `${question}: ${say(reply)}`);
  }
  for (const text of ['My former lawyer is Olga Holm', 'My lawyer is Olga Holm’s cousin', 'My brother’s lawyer is Olga Holm', 'Is my lawyer Olga Holm?', 'My lawyer is New York born', 'My lawyer is German']) assert.equal((await small(note(text))('who is my lawyer')).kind, 'unknown', text);
});

test('"thank you coach" written to me says that I am the coach', async () => {
  const chat = (theirs: string, mine: string): Made => ({ replies: [['2026-06-01', 'Hugo Lind', theirs, mine], ['2026-05-01', 'Priya Nair', 'hi', 'hey']] });
  for (const [life, question, kind] of [
    [chat('thank you coach, great season', 'you did it all'), 'who is my coach', 'unknown'],
    [chat('great practice today', 'thank you coach!'), 'who is my coach', 'answer'],
    [chat('the sink is broken', 'I’m your landlord, I know'), 'who is my landlord', 'unknown'],
    [chat('hi, this is your new landlord', 'hello'), 'who is my landlord', 'answer'],
    [chat('спасибо, тренер', 'не за что'), 'кто мой тренер', 'unknown'],
  ] as const) assert.equal((await small(life)(question)).kind, kind, `${question}: ${life.replies?.[0].slice(2).join(' / ')}`);
});
