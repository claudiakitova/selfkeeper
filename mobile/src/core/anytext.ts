// Words with days among them, of a service no reader knows (anyfile.ts): a diary in one long file, a chat, a page of notes, a letter, a bank
// statement. A line that begins with a day begins an entry, and what follows without one belongs to it. A page with one day somewhere at its
// top, or in its name, is one entry of that day.
//
// Phone-only.

import { dayAtStart, orderOf, type DayFound } from './anydate.ts';
import { keepLine, LONGEST, turned, type Lined } from './anytable.ts';
import { baseName, squash } from './text.ts';

/** What stands before the words or the day of a line: bullets, headings, brackets. */
const MARKS = /^[\s#>*•\-–\u2014|"'“«[(]+/u;
const AFTER = /^[\s\])|,;:.\-–\u2014>*"'”»]+/u;
/** What can come right after a day and is still the day: "(Fri)", "г.". */
const OF_THE_DAY = /^,? ?(?:[([]?(?:\p{L}{1,3}day|mon|tues?|wed|thur?s?|fri|sat|sun|\p{L}{2,11}(?=[)\]])|понедельник|вторник|среда|четверг|пятница|суббота|воскресенье|[月火水木金土日](?=[)\]]))[)\]]?|года?|г\.)(?=$|[^\p{L}\d])\.?/iu;
/** "10:00", "10:00:15 PM", right after the day or at the start of a line of its own. */
const CLOCK = /^(?:at |um |в )?(\d{1,2}[:.]\d\d(?:[:.]\d\d)?(?: ?[ap]\.?m\.?)?)(?=[\s\])|,;:\-–\u2014]|$)/iu;
const SAYS = /^(?:date|day|created|created at|created time|created on|written|posted|published|sent|time|datum|erstellt|fecha|дата|создано|написано)\s*[:=]\s*/iu;
const PLUMBING = /^(?:-{3,}|\.{3}|={3,}|\*{3,}|(?:tags?|aliases|updated(?: at)?|modified|last edited(?: time| by)?|id|url|link|status|cssclass|author|uuid)\s*[:=].*)$/iu;
const TOP = 15; // lines where a page says its day

/** A day in a file's name: "2024-05-03.md", "Journal 3 May 2024.txt". */
export function dayInName(name: string, monthFirst: boolean, last: number): string | null {
  const stem = baseName(name).replace(/\.[a-z0-9]{1,8}$/i, '');
  for (let at = 0; at < stem.length; at++) {
    if (at && /[\p{L}\d]/u.test(stem[at - 1])) continue;
    const found = dayAtStart(stem.slice(at).replace(/_/g, '-'), monthFirst, last);
    if (found) return found.day;
  }
  return null;
}

/** Lines put together into one: what was a list or a paragraph of its own is still told apart. */
function joined(lines: readonly string[]): string {
  let out = '';
  let apart = false;
  for (const line of lines) {
    if (!line) {
      apart = true;
      continue;
    }
    const bullet = /^\s*[*•\-–\u2014] /u.test(line);
    const words = squash(line.replace(MARKS, ''));
    if (!words) continue;
    if (out.length > LONGEST) break; // it is cut there, and what comes after isn't looked at
    out = out ? `${out}${/[\p{L}\d)]$/u.test(out.slice(-2)) ? (bullet ? ',' : apart ? '.' : '') : ''} ${words}` : words;
    apart = false;
  }
  return out;
}

/** "Trip ideas" out of "Notes/Trip ideas 3f2a9c1e5b7d4f60a1b2c3d4e5f60718.md": Notion puts its own number after a page's name. */
export function titleOf(name: string): string {
  return squash(baseName(name).replace(/\.[a-z0-9]{1,8}$/i, '').replace(/[ _-]+[0-9a-f]{12,}$/i, '').replace(/[_]+/g, ' '));
}

/** "Anna\tHello" and "Anna : Hello", as chats write whose words they are after the hour. */
const whose = (rest: string): string => rest.replace(/^([^\t:]{1,40})(?:\t+| : )(?=\S)/u, '$1: ');

export function linesOfText(name: string, text: string, monthFirst: boolean, last: number): Lined {
  const raw = text.split(/\r\n|[\n\r\u2028\u2029]/).map((line) => line.trim());
  const start = (line: string, first: boolean) => {
    const bare = line.replace(MARKS, '');
    const found = bare ? dayAtStart(bare, first, last) : null;
    return found ? { found, rest: bare.slice(found.end).replace(/^T[\d:.+Z-]+/, '').replace(OF_THE_DAY, '').replace(OF_THE_DAY, '').replace(AFTER, '') } : null;
  };
  const begun = raw.map((line) => start(line, monthFirst)?.found ?? null).filter((one): one is DayFound => !!one);
  const order = orderOf(begun);
  const first = order ? order === 'month' : monthFirst;
  const out: Lined = { lines: [], undated: 0, cut: 0 };
  if (begun.length < 2) return onePage(name, raw, first, last, !order);

  let day: string | null = null;
  let other: string | undefined;
  let entry: string[] = [];
  let timed = false; // the lines under this day each have an hour of their own: a chat, so each is a line
  const close = () => {
    const words = joined(entry);
    if (day && /[\p{L}\d]/u.test(words)) keepLine(out, day, words, other);
    entry = [];
  };
  for (const line of raw) {
    if (!line) entry.push('');
    if (!line || PLUMBING.test(line)) continue;
    const here = start(line, first);
    if (here) {
      close();
      day = here.found.day;
      other = order ? undefined : turned(here.found);
      timed = false;
      const clock = CLOCK.exec(here.rest);
      const rest = clock ? here.rest.slice(clock[0].length).replace(AFTER, '') : here.rest;
      if (rest) entry.push(clock ? whose(rest) : rest);
      continue;
    }
    if (!day) continue; // what stands before the first day: a heading, an address
    const clock = CLOCK.exec(line);
    if (clock) {
      if (entry.some(Boolean) || timed) close();
      timed = true;
      entry.push(whose(line.slice(clock[0].length).replace(AFTER, '')));
    } else entry.push(line);
  }
  close();
  return out;
}

/** A page of one day: its title and its words. */
function onePage(name: string, raw: string[], monthFirst: boolean, last: number, open: boolean): Lined {
  const top = raw.filter(Boolean).slice(0, TOP);
  let on: { day: string; other?: string } | null = null;
  for (const line of top) {
    const bare = line.replace(MARKS, '').replace(SAYS, '');
    const found = dayAtStart(bare, monthFirst, last) ?? inWords(line, monthFirst, last);
    if (!found) continue;
    on = { day: found.day, other: open ? turned(found) : undefined };
    break;
  }
  const own = dayInName(name, monthFirst, last);
  if (own) on = { day: own };
  const onlyDay = (line: string): boolean => {
    const bare = line.replace(MARKS, '');
    const found = dayAtStart(bare, monthFirst, last);
    return !!found && !/\p{L}{3}/u.test(bare.slice(found.end));
  };
  const words = raw.filter((line) => !PLUMBING.test(line) && !(SAYS.test(line.replace(MARKS, '')) && line.length < 60) && !onlyDay(line));
  const title = titleOf(name);
  const first = words.findIndex(Boolean);
  if (first >= 0 && squash(words[first].replace(MARKS, '')).toLowerCase() === title.toLowerCase()) words.splice(first, 1); // its title again
  const body = joined(words);
  const out: Lined = { lines: [], undated: 0, cut: 0 };
  if (!/\p{L}{2}/u.test(body)) return out;
  const said = !title || (own && !/\p{L}{3}/u.test(titleOf(name).replace(/\b\p{L}{3,9}\b(?=[ .,-]*\d)|(?<=\d[ .-]*)\b\p{L}{3,9}\b/gu, ''))) || body.toLowerCase().startsWith(title.toLowerCase()) ? body : `${title}: ${body}`;
  if (on) keepLine(out, on.day, said, on.other);
  else out.undated = 1;
  return out;
}

/** A whole day inside a line, with its month in words or the year first: "Berlin, May 3, 2024". Numbers alone could be anything there. */
function inWords(line: string, monthFirst: boolean, last: number): DayFound | null {
  for (const hit of line.matchAll(/(?<![\p{L}\d])(?:\d{4}-\d\d-\d\d|\p{L}{3,11}\.? \d{1,2}(?:st|nd|rd|th)?,? \d{4}|\d{1,2}\.? \p{L}{3,11}\.? \d{4}|\d{1,2}\.\d{1,2}\.\d{4})(?!\d)/gu)) {
    const found = dayAtStart(hit[0], monthFirst, last);
    if (found) return found;
  }
  return null;
}
