// Copies from an account in another language: Google and Meta write their own words around mine in it. Everybody here is made up.

import assert from 'node:assert/strict';
import test from 'node:test';

import { type FileLife, readFiles } from '../src/core/readers.ts';

const search = (title: string, words: string, time: string) => ({ header: 'Поиск', title, titleUrl: `https://www.google.com/search?q=${encodeURIComponent(words).replace(/%20/gu, '+')}`, time });
const video = (title: string, id: string, time: string, by = 'Slow Trains') => ({ header: 'YouTube', title, titleUrl: `https://www.youtube.com/watch?v=${id}`, subtitles: [{ name: by }], time });
/** A copy with these files, read as the app reads one. */
const read = (files: Record<string, unknown>): Promise<FileLife> => readFiles(Object.entries(files).map(([name, data]) => ({ name, read: () => Promise.resolve(new TextEncoder().encode(JSON.stringify(data))) })), [], {} as never);
const activity = (items: object[]) => read({ 'Takeout/Meine Aktivitäten/YouTube/MeineAktivitäten.json': items });
const said = (life: FileLife) => Object.fromEntries([...life.searches].map(([month, all]) => [month, [...all.keys()]]));

test('a search is read from its link, whatever language Google writes in', async () => {
  const life = await activity([
    search('Вы искали: рецепт медовика', 'рецепт медовика', '2024-02-03T10:00:00.000Z'),
    search('Hai cercato lezioni di violoncello', 'lezioni di violoncello', '2024-03-03T10:00:00.000Z'),
    search('„Fahrrad & Zug“ gesucht', 'Fahrrad & Zug', '2024-04-03T10:00:00.000Z'),
    { header: 'Поиск', title: 'Посещено: Медовик за час', titleUrl: 'https://www.google.com/url?q=https://example.com/', time: '2024-02-03T10:01:00.000Z' },
    { header: 'YouTube', title: 'Hai cercato bach suite 1', titleUrl: 'https://www.youtube.com/results?search_query=bach+suite+1', time: '2024-05-03T10:00:00.000Z' },
    { header: 'Поиск', title: 'Вы искали: плохая ссылка', titleUrl: 'https://www.google.com/search?q=%E0%A4%A', time: '2024-06-03T10:00:00.000Z' },
  ]);
  assert.deepEqual(said(life), { '2024-02': ['рецепт медовика'], '2024-03': ['lezioni di violoncello'], '2024-04': ['Fahrrad & Zug'], '2024-05': ['bach suite 1'] });
});

test('videos watched are told from the ones only liked, by the words most of the titles share', async () => {
  const life = await activity([
    ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((id, i) => video(`Vous avez regardé Alps by train ${i}`, `id${id}`, `2024-02-0${i + 1}T10:00:00.000Z`)),
    video('Vous avez aimé Alps by train 3', 'idd', '2024-02-05T11:00:00.000Z'),
    { header: 'YouTube', title: 'Vous avez regardé une annonce', titleUrl: 'https://www.youtube.com/watch?v=ad', subtitles: [{ name: 'Shop' }], details: [{ name: 'Google Ads' }], time: '2024-02-05T12:00:00.000Z' },
  ]);
  assert.deepEqual([...(life.watched.get('2024-02') ?? [])], [['Slow Trains', 9]]);
  const german = await activity(['a', 'b', 'c', 'd'].map((id, i) => video(`Mit dem Zug ${id.repeat(i + 2)} angesehen`, id, `2024-03-0${i + 1}T10:00:00.000Z`)));
  assert.deepEqual([...(german.watched.get('2024-03') ?? [])], [['Slow Trains', 4]]);
});

test('an English file is read as before', async () => {
  const life = await activity([
    { header: 'Search', title: 'Searched for cat names', titleUrl: 'https://www.google.com/search?q=cat+names', time: '2024-02-03T10:00:00.000Z' },
    { header: 'Search', title: 'Viewed cat names images', titleUrl: 'https://www.google.com/search?q=cat+names&tbm=isch', time: '2024-02-03T10:00:05.000Z' },
    video('Watched Alps by train', 'x1', '2024-02-04T10:00:00.000Z'), video('Liked Alps by train', 'x1', '2024-02-04T10:05:00.000Z'),
  ]);
  assert.deepEqual(said(life), { '2024-02': ['cat names'] });
  assert.deepEqual([...(life.watched.get('2024-02') ?? [])], [['Slow Trains', 1]]);
});

test('what I asked Gemini, in a file in another language', async () => {
  const life = await activity(['суп на двоих', 'поезда в Краков', 'как назвать кота', 'подарок маме'].map((words, i) => ({ header: 'Приложения с Gemini', title: `Отправлен запрос: ${words}`, time: `2025-03-0${i + 1}T10:00:00.000Z` })));
  assert.deepEqual((life.asked.get('2025-03') ?? []).map(([, words]) => words), ['суп на двоих', 'поезда в Краков', 'как назвать кота', 'подарок маме']);
});

test('"sent an attachment" is nobody’s words in any language', async () => {
  const at = (minute: number) => Date.UTC(2024, 1, 3, 10, minute);
  const thread = (messages: object[]) => ({ participants: [{ name: 'Anna Lee' }, { name: 'Irene Brooks' }], title: 'Anna Lee', thread_path: 'inbox/annalee_1', messages });
  const life = await read({ 'your_instagram_activity/messages/inbox/annalee_1/message_1.json': thread([
    { sender_name: 'Anna Lee', timestamp_ms: at(1), content: 'Anna Lee отправил(-а) вложение.', share: { link: 'https://example.com' } },
    { sender_name: 'Irene Brooks', timestamp_ms: at(2), content: 'Irene Brooks har skickat en bilaga.', photos: [{ uri: 'a.jpg' }] },
    { sender_name: 'Anna Lee', timestamp_ms: at(3), content: 'look at this one', share: { link: 'https://example.com' } },
    { sender_name: 'Irene Brooks', timestamp_ms: at(4), content: 'oh I love it' },
  ]) });
  const words = JSON.stringify([...life.replies, ...life.said]);
  assert.match(words, /look at this one/u);
  assert.match(words, /oh I love it/u);
  assert.doesNotMatch(words, /вложение|bilaga/u);
});
