// A file another app sends to Selfkeeper ("Selfkeeper" in its share sheet, "Open in" in Files). The iPhone puts a copy
// into the app's own inbox and opens the app with its place there; the page "shared" says what it is and asks before
// anything is read. Only a file from that inbox is taken, so no link from anywhere else can point at another file.

import { whatsappChatName } from './readers.ts';

export type Shared = { uri: string; name: string };

/** The file in the app's inbox a link points to, or null. */
export function sharedFile(link: string | undefined | null): Shared | null {
  const uri = link?.trim() ?? '';
  const parts = /^file:\/\/(?:localhost)?(\/[^?#]*)$/i.exec(uri);
  if (!parts) return null;
  let path: string;
  try {
    path = decodeURIComponent(parts[1]);
  } catch {
    return null;
  }
  const inbox = /\/Documents\/Inbox\/([^/\\]+)$/.exec(path);
  if (!inbox || path.split('/').includes('..') || path.includes('\0')) return null;
  return { uri, name: inbox[1] };
}

/** Where the app goes with a link the phone opened it with: a file goes to its page, everything else where it says. */
export const routeFor = (path: string): string => (/^file:/i.test(path) ? `/shared?file=${encodeURIComponent(path)}` : path);

/** A note exported from Notes as Markdown, or null when the file is something else. */
export const isNote = ({ name }: Shared): boolean => /\.(?:md|markdown)$/i.test(name);

/** The note in such a file: its first line is its title, without the marks of a heading, and the rest is the note. A file
 * with nothing in it goes by its own name. */
export function noteIn(text: string, name: string): { title: string; text: string } {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split('\n');
  const title = lines[0].replace(/^#{1,6}\s+/, '').replace(/^(\*\*|__)(.+)\1$/, '$2').trim();
  return { title: title || name.replace(/\.[^.]+$/, ''), text: lines.slice(1).join('\n').trim() };
}

/** What the page calls the file: "My chat with Grandpa" for a WhatsApp chat, or else its own name. */
export function sharedWords({ name }: Shared): { title: string; from: string | null; person: string | null; text: string } {
  const person = whatsappChatName(name);
  if (person) return { title: `My chat with ${person}`, from: 'From WhatsApp', person, text: 'Its words come into my life. Messages I already have count once.' };
  return { title: name, from: null, person: null, text: 'Selfkeeper reads what it knows in it. What I already have counts once.' };
}
