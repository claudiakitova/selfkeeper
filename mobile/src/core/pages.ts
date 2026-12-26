// Downloads that come only as web pages: my entries from Apple's Journal, and VK's archive. Here a page is turned into
// what it says; readers.ts puts it into my life. toolkit/selfkeeper/selfkeeper.py reads the same pages (journal_page,
// vk_messages, vk_wall, vk_comments), and the two must agree (tests/readers.test.ts).

import { pad, SHORT } from './dates.ts';
import { squash, unescapeHtml } from './text.ts';

/** An entry in the folder that Journal makes: AppleJournalEntries/Entries/2024-05-04_The lake.html. */
export const JOURNAL_PAGE = /(?:^|\/)AppleJournalEntries[^/]*\/(?:.*\/)?Entries\/[^/]+\.html?$/i;
/** The pages of VK's archive that hold my words: messages/2002/messages50.html, wall/wall0.html, comments/comments2.html. */
export const VK_PAGE = /(?:^|\/)(?:messages\/-?\d+\/messages\d+|wall\/wall\d+|comments\/comments\d*)\.html?$/i;

/** VK writes its pages in the old Russian encoding: what the bytes from 128 on stand for. */
const CP1251 =
  'ЂЃ‚ѓ„…†‡€‰Љ‹ЊЌЋЏђ‘’“”•–\u2014\ufffd™љ›њќћџ\u00a0ЎўЈ¤Ґ¦§Ё©Є«¬\u00ad®Ї°±Ііґµ¶·ё№є»јЅѕїАБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмнопрстуфхцчшщъыьэюя';
export function decode1251(bytes: Uint8Array): string {
  const parts: string[] = [];
  let out = '';
  for (const byte of bytes) {
    out += byte < 128 ? String.fromCharCode(byte) : CP1251[byte - 128];
    if (out.length > 8192) {
      parts.push(out);
      out = '';
    }
  }
  return parts.join('') + out;
}

/** The words of a piece of a page: a line for each paragraph, none of them empty. */
function words(html: string): string {
  const lines = html.replace(/<br\s*\/?>|<\/(?:p|li|div)>/gi, '\n').replace(/<[^>]*>/g, '');
  return unescapeHtml(lines).split('\n').map(squash).filter(Boolean).join('\n');
}

/** One entry of my Journal: [day, my words], its title first. The day is in the file's name, and at the top of the page for
 * a file that was renamed. The question that Journal had asked isn't mine, so it is left out. Null without a day. */
export function journalPage(name: string, html: string): [day: string, said: string] | null {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(name)?.[0] ?? headerDay(/class=["']pageHeader["'][^>]*>([^<]*)</.exec(html)?.[1] ?? '');
  if (!day) return null;
  const title = /class=["']title["'][^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
  const from = /class=["']bodyText["'][^>]*>/.exec(html);
  const body = from ? html.slice(from.index + from[0].length).split(/<\/body>/i)[0] : '';
  return [day, [words(title), words(body)].filter(Boolean).join('\n')];
}

/** "Sunday, 17 December 2023" and "Monday, June 9, 2025". */
function headerDay(header: string): string | null {
  const found = /(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/.exec(header) ?? /([A-Za-z]{3})[a-z]* (\d{1,2}), (\d{4})/.exec(header);
  if (!found) return null;
  const [day, month] = /^\d/.test(found[1]) ? [found[1], found[2]] : [found[2], found[1]];
  const at = SHORT.indexOf(month[0].toUpperCase() + month.slice(1).toLowerCase());
  return at < 0 ? null : `${found[3]}-${pad(at + 1)}-${pad(Number(day))}`;
}

const VK_MONTHS = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const VK_DATE = /(\d{1,2}) ([а-яё]+|[A-Za-z]{3})[a-z]* (\d{4}) (?:в|at) (\d{1,2}):(\d{2})(?::(\d{2}))?(?: ([ap])m)?/;

/** "21 мая 2017 в 21:55:18" → its day, and its time in seconds on the clock VK wrote it by. */
function vkDate(text: string): [day: string, at: number] | null {
  const found = VK_DATE.exec(text);
  if (!found) return null;
  const said = found[2].toLowerCase();
  // "мар" before "ма": March is found first
  const month = VK_MONTHS.findIndex((name) => said.startsWith(name)) + 1 || SHORT.findIndex((name) => name.toLowerCase() === said) + 1;
  if (!month) return null;
  const hour = (Number(found[4]) % (found[7] ? 12 : 24)) + (found[7] === 'p' ? 12 : 0);
  const at = Date.UTC(Number(found[3]), month - 1, Number(found[1]), hour, Number(found[5]), Number(found[6] ?? 0)) / 1000;
  return [`${found[3]}-${pad(month)}-${pad(Number(found[1]))}`, at];
}

/** A message on one of VK's pages: `who` is the number of the one who wrote it, '' for me. */
export type VkMessage = { id: string; who: string; name: string; day: string; at: number; said: string };
const VK_MESSAGE = /<div class="message" data-id="(\d+)">\s*<div class="message__header">([\s\S]*?)<\/div>\s*<div>([\s\S]*?)<div class="kludges">/g;
const VK_WRITER = /<a href="https?:\/\/[^/"]+\/([a-z]+)(\d+)"[^>]*>([\s\S]*?)<\/a>/;

/** One page of a chat: what it is called, and its messages, the newest first as VK lists them. What was attached has no
 * words of anyone's. */
export function vkMessages(html: string): { title: string; messages: VkMessage[] } {
  const title = [...html.matchAll(/<div class="ui_crumb"[^>]*>([\s\S]*?)<\/div>/g)].pop()?.[1] ?? '';
  const messages: VkMessage[] = [];
  for (const [, id, header, said] of html.matchAll(VK_MESSAGE)) {
    const writer = VK_WRITER.exec(header);
    const date = vkDate(writer ? header.slice(writer.index + writer[0].length) : header);
    if (!date) continue;
    messages.push({ id, who: writer ? `${writer[1]}${writer[2]}` : '', name: writer ? squash(words(writer[3])) : '', day: date[0], at: date[1], said: words(said) });
  }
  return { title: squash(words(title)), messages };
}

const ITEMS = /<div class="item">/;
const lines = (html: string) => html.split(ITEMS).slice(1);
const wallNumber = (item: string) => /\/(wall-?\d+_\d+(?:\?reply=\d+)?)/.exec(item)?.[1] ?? '';

/** What I posted on my own wall in VK: [its number, day, my words]. A post I passed on is somebody else's. */
export function vkWall(html: string): [id: string, day: string, said: string][] {
  const out: [string, string, string][] = [];
  for (const item of lines(html)) {
    const said = /<div class=["']item__main["']>\s*<div>([\s\S]*?)<div class="kludges">/.exec(item);
    const mine = /<span>\s*(?:Вы|You)[,\s]([\s\S]*?)<\/span>/.exec(item);
    const date = mine && vkDate(mine[1]);
    if (!said || !date || /class="repost"/.test(item)) continue;
    const text = words(said[1]);
    if (text) out.push([wallNumber(item) || String(date[1]), date[0], text]);
  }
  return out;
}

/** The comments I wrote in VK: [its number, day, my words]. */
export function vkComments(html: string): [id: string, day: string, said: string][] {
  const out: [string, string, string][] = [];
  for (const item of lines(html)) {
    const said = /<div class=["']item__main["']>([\s\S]*?)<\/div>/.exec(item);
    const date = vkDate(item.slice(item.lastIndexOf('item__tertiary')));
    const text = said && !/^\s*<a [^>]*\/wall-?\d/.test(said[1]) ? squash(words(said[1])) : '';
    if (date && text) out.push([wallNumber(item) || String(date[1]), date[0], text]);
  }
  return out;
}
