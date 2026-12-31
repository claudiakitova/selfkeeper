// Family, health and animals (src/core/kinfacts.ts): a fact told in other words than it is asked in is found, it is told of the one who is
// asked about and of nobody else, and a number is worked out only from lines that are said with it. The people here are made up.

import { test } from 'node:test';

import { each, none, small, type Made } from './small.ts';

const LIFE: Made = {
  notes: [['2025-04-11', 'Allergies', 'peanuts (hives) and bee stings']],
  calendar: [
    ['2021-05-08', 'Pickle vet shots'], ['2023-09-05', 'Nora first day of school'], ['2027-03-02', 'Tess baby due date'], ['2024-06-18', 'Shoulder surgery Dr Hale'],
  ],
  said: [
    ['2021-04-02', 'Nina Park', '', 'we got a dog!! her name is Pickle'],
    ['2021-04-02', 'Nina Park', 'Nina Park', 'where from'],
    ['2021-04-02', 'Nina Park', '', 'the shelter on Fifth'],
    ['2022-10-09', 'Tess Sister', 'Tess Sister', "She's here!! Ivy Rose, 6 lbs 14 oz, 3:20 am. We're both fine"],
    ['2022-10-09', 'Tess Sister', '', "I'm an aunt!!!"],
    ['2023-01-15', 'Nina Park', 'Nina Park', 'my mom had a stroke, i am flying out'],
    ['2023-03-04', 'Nina Park', '', 'took the kid in, her throat is on fire. dr says its strep'],
    ['2023-05-24', 'Ravi Shah', 'Ravi Shah', 'the whole office has covid'],
    ['2023-06-20', 'Nina Park', '', 'tested positive for covid, day 2 of fever'],
    ['2024-02-02', 'Ravi Shah', '', 'got covid again, at least i can still taste the soup'],
    ['2024-05-06', 'Nina Park', '', 'went to dr hale. he says its a torn rotator cuff'],
    ['2024-05-06', 'Nina Park', 'Nina Park', 'ouch. from what'],
    ['2024-08-12', 'Mom', 'Mom', 'Dad is in the hospital, his heart. They took him by ambulance'],
    ['2024-08-13', 'Mom', 'Mom', 'they are putting a stent in now'],
    ['2024-08-19', 'Mom', 'Mom', 'Dad is home! discharged this morning'],
    ['2025-01-14', 'Nina Park', '', 'pickle swallowed a sock. shes in surgery'],
    ['2025-01-15', 'Nina Park', 'Nina Park', 'oh no. how much was it'],
    ['2025-01-15', 'Nina Park', '', '1850 dollars. shes ok, asleep in her cone'],
    ['2025-03-03', 'Tess Sister', '', 'dr says my iron is fine, the thyroid is not. hypothyroid'],
    ['2025-03-04', 'Tess Sister', '', 'started synthroid 75 mcg this morning'],
    ['2026-08-20', 'Tess Sister', 'Tess Sister', "so... I'm pregnant again"],
  ],
  replies: [['2025-06-02', 'Ravi Shah', 'did they put you on ibuprofen', 'no, just ice']],
};
const ask = small(LIFE);

test('a birth is told by the news of it', async () => {
  await each(ask, [
    ['how much did Ivy weigh when she was born', /6 lbs 14 oz/u],
    ['when was ivy born', /Oct 9, 2022/u],
    ['what time was ivy born', /3:20 am/u],
    ['when did i become an aunt', /Oct 9, 2022/u],
    ['how many days until the baby', /^56 days\. .*Mar 2, 2027/u],
    ['am i going to be an aunt again', /pregnant again/u],
  ]);
});

test('an illness is told of the one who had it', async () => {
  await each(ask, [
    ['when was i diagnosed', /(?:rotator cuff|hypothyroid)/u],
    ['how many times did i have covid', /^Twice.*Jun 20, 2023.*Feb 2, 2024/u],
    ['whats my synthroid dose', /75 mcg/u],
    ['what pills do i take', /synthroid 75/u],
    ['what did the dr say about my shoulder', /torn rotator cuff/u],
  ]);
  await none(ask, ['when did i have a stroke', 'did i have a stroke', 'when did my mom have a stroke'], /flying out/u);
  await none(ask, ['when did i have strep'], /strep/u);
});

test('days in the hospital are counted from the first news to the way home', async () => {
  await each(ask, [
    ['how many days was dad in the hospital', /^7 days\. .*Aug 12, 2024.*Aug 19, 2024/u],
    ['when did dad get out of the hospital', /Aug 19, 2024/u],
  ]);
  await none(ask, ['how many days was i in the hospital', 'how many days was mom in the hospital'], /\d+ days\./u);
});

test('an animal is known by its name, and what it cost by the talk about it', async () => {
  await each(ask, [
    ['when did i get pickle', /Apr 2, 2021/u],
    ['how long have i had pickle', /^5 years and 9 months\. .*got a dog/u],
    ['how much did pickles surgery cost', /1850 dollars/u],
    ['what happened to pickle in 2025', /swallowed a sock/u],
  ]);
});

const ЖИЗНЬ: Made = {
  calendar: [['2022-09-01', 'Гриша первый класс, линейка']],
  said: [
    ['2020-06-05', 'Сестра', 'Сестра', 'я родила! мальчик, 3650, назвали Лёвой'],
    ['2021-03-02', 'Даша Лунева', '', 'нашла котёнка у подъезда, назвала Плюшка'],
    ['2021-03-09', 'Даша Лунева', '', 'плюшка спит на клавиатуре'],
    ['2022-09-01', 'Даша Лунева', '', 'гриша в первом классе, я реву'],
    ['2023-02-10', 'Сестра', 'Сестра', 'папу забрали на скорой, пневмония'],
    ['2023-02-22', 'Мама', 'Мама', 'Папу выписали, едем домой'],
    ['2023-05-11', 'Даша Лунева', 'Даша Лунева', 'у меня мама в больнице, сердце'],
    ['2024-01-18', 'Даша Лунева', '', 'у меня ангина, голоса нет'],
    ['2024-03-12', 'Даша Лунева', '', 'у плюшки цистит, капли и диета'],
    ['2025-10-03', 'Даша Лунева', '', 'была у врача. мигрень, прописали ризатриптан'],
  ],
};
const спроси = small(ЖИЗНЬ);

test('то же по-русски', async () => {
  await each(спроси, [
    ['сколько весил лёва при рождении', /3650/u],
    ['когда я стала тётей', /5 июня 2020/u],
    ['сколько дней папа лежал в больнице', /^12 дней\. .*10 февраля 2023.*22 февраля 2023/u],
    ['когда гриша пошёл в первый класс', /1 сентября 2022/u],
    ['когда у меня была ангина', /18 января 2024/u],
    ['что я пью от мигрени', /ризатриптан/u],
    ['чем лечили плюшку', /капли/u],
    ['когда у меня появилась кошка', /2 марта 2021/u],
  ]);
  await none(спроси, ['сколько дней мама лежала в больнице', 'когда мама лежала в больнице'], /сердце/u);
  await none(спроси, ['когда я болела пневмонией', 'у меня был цистит'], /(?:пневмония|цистит)/u);
});

// lines that share the words and tell something else: each of them was an answer once
const TRAPS: Made = {
  diary: [['2025-10-12', 'Ravi had his appendix out by surgery. I read a whole book during the surgery'], ['2026-02-03', 'Slow day. The flu season is here and half the town is coughing']],
  posts: [['2024-03-01', 'first week of my new job at the swimming school']],
  said: [
    ['2025-05-01', 'Nina Park', '', 'finally bought ibuprofen for mom, 12 dollars'],
    ['2025-06-10', 'Nina Park', 'Nina Park', 'we walked past the street where that old painter was born'],
    ['2026-01-10', 'Nina Park', '', 'the bakery has a cat now, it sleeps by the register'],
    ['2025-07-30', 'Nina Park', '', 'our neighbor got a kitten named Biscuit, he brings it to the porch'],
    ['2025-08-02', 'Nina Park', '', 'Biscuit the kitten is on the porch again'],
    ['2025-11-11', 'Nina Park', '', 'we had dinner with Tess and now im heading home by bus'],
    ['2025-11-20', 'Nina Park', '', 'i only miss practice for a good reason. for example a flood. a broken arm'],
    ['2026-09-02', 'Tess Sister', '', 'we lost the baby last week. so no, not pregnant anymore. please dont tell anyone yet'],
  ],
  replies: [['2025-08-08', 'Nina Park', 'did Ravi ever have covid', 'he did, yes']],
};
const trap = small(TRAPS);

test('a line that only shares the words is no answer', async () => {
  await none(trap, ['when was my surgery', 'when did i have surgery'], /appendix/u);
  await none(trap, ['did i have the flu', 'when did i have the flu'], /flu season/u);
  await none(trap, ['when did i start school'], /swimming school/u);
  await none(trap, ['what pills do i take', 'what medicine do i take'], /ibuprofen/u);
  await none(trap, ['who had a baby'], /singer/u);
  await none(trap, ['when did i get my cat', 'when did i get my kitten'], /bakery|Biscuit/u);
  await none(trap, ['when was i discharged from the hospital'], /heading home/u);
  await none(trap, ['when did i break my arm'], /good reason|broken arm/u);
  await none(trap, ['who is pregnant', 'when is the baby due'], /lost the baby/u);
  await none(trap, ['when did i have covid', 'how many times did i have covid'], /he did/u);
});

const ЛОВУШКИ: Made = {
  said: [
    ['2025-02-02', 'Мама', '', 'запишись на пап-тест, это анализ на рак'],
    ['2025-03-03', 'Даша Лунева', '', 'в этой квитанции ногу сломать можно, пять листов'],
    ['2025-04-04', 'Даша Лунева', '', 'в этот раз ковид нас обошёл стороной'],
    ['2025-07-07', 'Мама', '', 'эутирокс это гормон, его пьют утром'],
    ['2025-09-09', 'Мама', '', 'к врачу сходила, антибиотик выписали'],
    ['2025-10-10', 'Даша Лунева', '', 'я у мамы художник сегодня, раскрасила круги под глазами'],
  ],
};
const ловушка = small(ЛОВУШКИ);

test('и по-русски строка с теми же словами ещё не ответ', async () => {
  await none(ловушка, ['чем болел папа', 'у папы был рак'], /тест/u);
  await none(ловушка, ['когда я сломала ногу'], /квитанции/u);
  await none(ловушка, ['когда меня выписали из больницы'], /антибиотик/u);
  await none(ловушка, ['что у мамы с глазами'], /художник/u);
  await none(ловушка, ['сколько раз я болела ковидом', 'когда я болела ковидом'], /обош/u);
});
