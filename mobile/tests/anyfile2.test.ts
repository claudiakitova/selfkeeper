// What a tester broke in the reader of unknown files, each once: real chats, long texts, passwords, words of others, untrue days, and nothing
// left out in silence (core/anyfile.ts, anytable.ts, anytext.ts, anydate.ts).

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { strToU8 } from 'fflate';

import { cantRead, cleanName, either, insideOf, keptLines, lookInto, MOST, oneByte, otherWay, staysOut, type Looked } from '../src/core/anyfile.ts';
import { LONGEST } from '../src/core/anytable.ts';
import { isLifeFile } from '../src/core/link.ts';
import type { Towns } from '../src/core/places.ts';
import { FileLife, readFiles, saysNothing } from '../src/core/readers.ts';

const TODAY = '2026-12-26';
const look = async (name: string, content: string | Uint8Array, today = TODAY): Promise<Looked> => {
  const data = typeof content === 'string' ? strToU8(content) : content;
  return lookInto(name, name.endsWith('.zip') ? await insideOf(data) : [{ name, size: data.length, read: () => data }], today, true);
};
const lines = async (name: string, content: string | Uint8Array) => (await look(name, content)).parts.flatMap((part) => part.lines);
const two = (n: number) => String(n).padStart(2, '0');

test('long chats and diaries are read as words, however much they look like a table', async () => {
  const line = `[LINE] Chat history with Leo\nSaved on: 2024/08/01 10:00\n${Array.from({ length: 6 }, (_, d) => `\n2024/05/0${d + 1}(Fri)\n${Array.from({ length: 8 }, (_, i) => `1${i}:05\t${i % 2 ? 'Irene' : 'Leo'}\tHello ${d} ${i}`).join('\n')}`).join('\n')}`;
  const said = await lines('[LINE] Chat with Leo.txt', line);
  assert.equal(said.length, 48);
  assert.deepEqual(said[1], ['2024-05-01', 'Irene: Hello 0 1']);
  const kakao = `KakaoTalk Chats with Leo\nDate Saved : May 5, 2024 at 10:00\n\n${Array.from({ length: 20 }, (_, i) => `May ${1 + i}, 2024 at 10:0${i % 6}, ${i % 2 ? 'Irene' : 'Leo'} : Hello ${i}`).join('\n')}`;
  assert.deepEqual((await lines('KakaoTalkChats.txt', kakao)).filter(([, text]) => /Hello/.test(text)).slice(0, 2), [['2024-05-01', 'Leo: Hello 0'], ['2024-05-02', 'Irene: Hello 1']]);
  assert.deepEqual((await lines('leo.txt', '2024년 5월 3일 금요일\n[Leo] [오전 10:00] 안녕하세요\n2024년 5월 4일 토요일\n[Irene] [오전 10:00] 안녕')).map(([day]) => day), ['2024-05-03', '2024-05-04']);
  const diary = Array.from({ length: 6 }, (_, i) => `May ${i + 3}, 2024, planted beans number ${i}`).join('\n');
  assert.deepEqual((await lines('diary.txt', diary))[0], ['2024-05-03', 'planted beans number 0']);
  const menu = '<table><tr><td>Home</td><td>About</td></tr><tr><td>Old</td><td>New</td></tr><tr><td>Tags</td><td>More</td></tr></table>';
  assert.deepEqual(await lines('diary.html', `<html><body>${menu}<p>May 3, 2024</p><p>Planted beans</p><p>May 4, 2024</p><p>It rained</p></body></html>`), [['2024-05-03', 'Planted beans'], ['2024-05-04', 'It rained']]);
});

test('a day with thousands of lines after it is read at once', async () => {
  const start = performance.now();
  const [[day, text]] = await lines('log.txt', `May 3, 2024\n${'Planted some beans in the garden with Leo again and again.\n'.repeat(40_000)}May 4, 2024\nRain`);
  assert.equal(day, '2024-05-03');
  assert.ok(text.length > LONGEST - 60 && text.length <= LONGEST + 1);
  assert.ok(performance.now() - start < 4000);
});

test('what a reader takes by its name and finds nothing in is known as such', async () => {
  const alone = async (name: string, text: string) => readFiles([{ name, read: () => strToU8(text) }], [], {} as Parameters<typeof readFiles>[2]);
  for (const [name, text] of [['mood.csv', 'Date,Mood,Note\n5/3/2024,good,Planted beans\n5/4/2024,okay,Rain\n'], ['positions.csv', 'Date,Symbol,Quantity,Note\n2024-05-03,ACME,3,bought more\n2024-05-04,ACME,4,bought more\n'], ['posts.json', JSON.stringify([1, 2, 3].map((i) => ({ media: [], created_at: `2024-05-0${i}T10:00:00Z`, text: `Planted beans ${i}` })))], ['chat.json', JSON.stringify({ participants: ['Leo', 'Irene'], messages: [1, 2, 3].map((i) => ({ from: 'Leo', date: `2024-05-0${i}T10:00:00Z`, body: `Beans? ${i}` })) })], ['what I wrote in whatsapp.txt', 'May 3, 2024\nPlanted beans\nMay 4, 2024\nRain']]) {
    const life = await alone(name, text);
    assert.ok(life.taken.has(name) && saysNothing(life), name);
    assert.ok((await look(name, text)).parts.length, name);
  }
  assert.ok(!saysNothing(await alone('mood.csv', 'full_date,mood,note\n2024-05-03,good,Planted beans\n')));
  assert.ok(saysNothing(new FileLife(['Irene Brooks'])));
});

test('nothing stays out in silence', async () => {
  // a long entry is whole, also where words have no spaces between them
  const long = `Planted beans. ${'It rained and rained. '.repeat(200)}`.trim();
  assert.equal((await lines('diary.txt', `May 3, 2024\n${long}\nMay 4, 2024\nSoup`))[0][1], long);
  const japanese = `日記 ${'今日は豆を植えました。'.repeat(280)}`;
  assert.equal((await lines('diary.csv', `Date,Entry\n2024-05-03,${japanese}\n2024-05-04,雨\n`))[0][1], japanese);
  // more parts than anybody chooses from
  const { zipSync } = await import('fflate');
  const names = Array.from({ length: 30 }, (_, i) => `room${String.fromCharCode(97 + (i % 26))}${i > 25 ? 'x' : ''}`);
  const slack = zipSync(Object.fromEntries(names.map((name, i) => [`${name}/2024-05-03.json`, strToU8(JSON.stringify([{ ts: '1714730400.0002', user: 'U2', text: `Hello ${name}` }, { ts: '1714730401.0002', user: 'U1', text: `Bye ${i}` }]))])));
  const { parts } = await look('slack.zip', slack);
  assert.deepEqual([parts.length, parts[12].name, parts.reduce((n, part) => n + part.lines.length, 0)], [13, '18 more', 60]);
  // more lines than a phone keeps
  const many = Array.from({ length: MOST + 500 }, (_, i) => `20${two(10 + (i % 15))}-0${1 + (i % 9)}-${two(1 + (i % 28))},Beans ${i}`).join('\n');
  const big = (await look('beans.csv', `Date,Note\n${many}\n`)).parts;
  assert.equal(big[0].lines.length, MOST + 500);
  assert.deepEqual(staysOut(big), ['The newest 20,000 come in. The 500 before them stay out.']);
  assert.equal(keptLines('Beans', 'beans.csv', big).lines.length, MOST);
  const some = (await look('plans.csv', 'Date,Note\n2024-05-03,Beans\n,Peas\n2027-02-01,Sow again\n2024-05-04,Rain\n')).parts;
  assert.deepEqual(staysOut(some), ['1 more has no date and stays out.', '1 line is of a day still to come and stays out.']);
  assert.deepEqual(staysOut(some.map((part) => ({ ...part, on: false }))), []);
});

test('passwords, codes and card numbers stay out', async () => {
  for (const name of ['Password', 'Passwort', 'Пароль', 'Contraseña', 'login_password', 'TOTP', 'Mot de passe']) {
    const looked = await look('vault.csv', `Title,Username,${name},Notes,Created\nBank,irene,hunter22,my secret answer,2024-05-03\nMail,irene,swordfish,none,2024-05-04\n`);
    assert.deepEqual([looked.parts, looked.why], [[], 'secret'], name);
    assert.equal(cantRead(looked), "vault.csv is a list of passwords, and those stay out of Selfkeeper. Nothing from it came in, and the file isn't kept on this phone.");
  }
  for (const name of ['PIN', 'CVV', 'SSN', 'API key', 'apiKey', 'ПИН']) {
    const said = await lines('x.csv', `Date,Note,${name}\n2024-05-03,Beans,qwerty4711\n2024-05-04,Rain,asdf4712\n`);
    assert.deepEqual(said, [['2024-05-03', 'Beans'], ['2024-05-04', 'Rain']], name);
  }
  assert.deepEqual(await lines('pay.csv', 'Date,Note\n2024-05-03,Paid with 4111 1111 1111 1111 at the market\n2024-05-04,Order 1234 5678 9012 3456\n'), [['2024-05-03', 'Paid with …1111 at the market'], ['2024-05-04', 'Order 1234 5678 9012 3456']]);
});

test('words of someone else have their name, address or number before them', async () => {
  const slack = [['U2', 'I am pregnant, tell nobody'], ['U1', 'Oh no, come over']].map(([user, text], i) => ({ ts: `${1714730400 + i * 86400}.0002`, user, text }));
  assert.deepEqual(await lines('chat.json', JSON.stringify(slack)), [['2024-05-03', 'U2: I am pregnant, tell nobody'], ['2024-05-04', 'U1: Oh no, come over']]);
  assert.deepEqual(await lines('mails.csv', 'Date,Sender email,Message\n2024-05-03,leo@example.org,Are you home?\n2024-05-04,irene@example.org,Yes\n'), [['2024-05-03', 'leo@example.org: Are you home?'], ['2024-05-04', 'irene@example.org: Yes']]);
  const ids = await lines('chat.csv', 'Date,Author ID,Content\n2024-05-03,812345678901234567890123,Are you home?\n2024-05-04,912345678901234567899876,Yes\n');
  assert.deepEqual(ids, [['2024-05-03', 'someone …0123: Are you home?'], ['2024-05-04', 'someone …9876: Yes']]);
  // my own comments, all under one name of mine, need no name
  assert.deepEqual((await lines('comments.csv', `date,user_id,body\n${Array.from({ length: 6 }, (_, i) => `2024-05-0${i + 1},81234567,Beans ${i}`).join('\n')}\n`))[0], ['2024-05-01', 'Beans 0']);
});

test('days that are none: where a clock starts, the end of a card, a birthday in a list of people', async () => {
  assert.deepEqual((await look('x.csv', 'Date,Note\n1970-01-01,Beans\n2024-05-03,Rain\n2024-05-04,Soup\n2024-05-05,Peas\n')).parts.map(({ lines: l, undated }) => [l.length, undated]), [[3, 1]]);
  const [card] = (await look('x.csv', 'Date,Note\n01/15/27,Renew the card\n01/15/24,Beans\n01/16/24,Peas\n')).parts;
  assert.deepEqual([card.lines.map(([day]) => day), card.later.map(([day]) => day)], [['2024-01-15', '2024-01-16'], ['2027-01-15']]);
  const people = await look('people.csv', 'Name,Birthday,Note\nGrandpa,1931-03-04,Loves maps\nLeo,1990-06-07,Climbs\n');
  assert.deepEqual([people.parts, people.why], [[], 'no days']);
});

test('turning day and month around twice brings every line back, and leaves sure days alone', async () => {
  const [part] = (await look('x.csv', 'Date,Note\n01/02/2027,Apples\n01/03/2027,Beans\n01/04/2027,Corn\n05/06/2026,Dill\n2024-05-03,Sure\n', '2027-01-05')).parts;
  assert.ok(either(part));
  assert.equal(part.lines.length, 5);
  const once = otherWay(part, '2027-01-05');
  assert.deepEqual([once.lines.map(([, text]) => text), once.later.map(([, text]) => text)], [['Sure', 'Dill'], ['Apples', 'Beans', 'Corn']]);
  assert.equal(once.lines[0][0], '2024-05-03');
  assert.deepEqual(otherWay(once, '2027-01-05').lines, part.lines);
  assert.deepEqual(keptLines('X', 'x.csv', [part]).lines[0], ['2024-05-03', 'Sure']);
});

test('letters of an old Windows program are read as they were written', async () => {
  const old = (text: string, code: (ch: string) => number) => new Uint8Array([...text].map((ch) => (ch.charCodeAt(0) < 128 ? ch.charCodeAt(0) : code(ch))));
  const west = old('Datum;Zweck;Betrag\n03.05.2024;Brötchen für Leo;-4,20\n04.05.2024;Käse;-3,10\n', (ch) => ch.charCodeAt(0));
  assert.match((await lines('umsatz.csv', west))[0][1], /^Brötchen für Leo/);
  const east = old('Дата;Заметка\n03.05.2024;Посадила бобы, ёлки\n04.05.2024;Дождь\n', (ch) => (ch === 'ё' ? 0xb8 : ch === 'Ё' ? 0xa8 : ch.charCodeAt(0) - 0x410 + 0xc0));
  assert.deepEqual((await lines('дневник.csv', east))[0], ['2024-05-03', 'Посадила бобы, ёлки']);
  assert.equal(oneByte(new Uint8Array([0x80, 0x31])), '€1');
  assert.deepEqual(await lines('note.rtf', "{\\rtf1\\ansi\\ansicpg1252 May 3, 2024\\par Br\\'f6tchen f\\'fcr Leo\\par May 4, 2024\\par Rain\\par}"), [['2024-05-03', 'Brötchen für Leo'], ['2024-05-04', 'Rain']]);
});

test('no name I give an app makes its file look like the one from the computer', () => {
  assert.ok(!isLifeFile(`${cleanName('me.selfkeeper')}.json`));
  assert.equal(cleanName('Last.fm'), 'Last.fm');
});

test('one chat of mine is enough to know which words are mine', async () => {
  const entry = (name: string, words: string) => ({ name, read: async () => new TextEncoder().encode(words) });
  const nowhere = { placeName: () => null, spotOf: () => '' } as unknown as Towns;
  const chat = "03/13/24, 12:24 - Mark: Are you home?\n03/13/24, 12:26 - Irene: I'll call after work\n03/19/24, 09:00 - Irene: Good morning\n";
  const answer = ['2024-03-13', 'Mark', 'Are you home?', "I'll call after work"];
  for (const [name, me] of [['WhatsApp Chat with Mark.txt', []], ['WhatsApp Chat - Mark.zip/_chat.txt', []], ['WhatsApp Chat with Mark.txt', ['irene brooks']]] as [string, string[]][]) {
    const life = await readFiles([entry(name, chat)], me, nowhere);
    assert.deepEqual(life.replies, [answer], name);
    assert.deepEqual(life.said, [['2024-03-19', 'Mark', '', 'Good morning']], name);
  }
  // a file that doesn't say whose chat it is: each line is its writer's, never the other person's
  const alone = await readFiles([entry('_chat.txt', chat)], [], nowhere);
  assert.deepEqual([alone.replies.length, alone.said.map(([, , by]) => by)], [0, ['Mark', 'Irene', 'Irene']]);
  // somebody else's chat among mine makes nobody me
  const two = await readFiles([entry('WhatsApp Chat with Mark.txt', chat), entry('WhatsApp Chat with Leo.txt', '05/03/24, 12:24 - Leo: Hi\n05/03/24, 12:26 - Zoe: Hello\n')], ['irene'], nowhere);
  assert.deepEqual([...two.me], ['irene']);
});
