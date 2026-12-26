// A download that comes only as web pages: my entries from Apple's Journal. Here a page is turned into what it says;
// readers.ts puts it into my life. toolkit/selfkeeper/pages.py reads the same pages (journal_page), and the two must agree
// (tests/readers.test.ts).

import { pad, SHORT } from './dates.ts';
import { squash, unescapeHtml } from './text.ts';

/** An entry in the folder that Journal makes: AppleJournalEntries/Entries/2024-05-04_The lake.html. Without the outer folder it needs its day. */
export const JOURNAL_PAGE = /(?:^|\/)(?:AppleJournalEntries[^/]*\/(?:.*\/)?Entries\/[^/]+|Entries\/\d{4}-\d\d-\d\d[^/]*)\.html?$/i;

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
