// The page where I take out one chat or one service (without.ts does it): what each service has here, where a chat is, and what is still
// here after all, in words. Phone-only.

import { count, joined, when } from './dates.ts';
import { kindOf } from './me.ts';
import type { FileLife } from './readers.ts';
import { isChats, SERVICES, type Out, type Service } from './without.ts';

/** What a service has here, in words: "15 Facebook posts and 4 Messenger chats". '' for nothing. */
export function serviceHas(files: Pick<FileLife, 'held' | 'read'>, service: Service): string {
  const parts = service.kinds.flatMap((what) => {
    if (what.endsWith(' left out')) return [];
    if (what.endsWith(' comments')) {
      const n = [...(files.held.get(what)?.months.values() ?? [])].reduce((sum, one) => sum + one, 0);
      return n ? [count(n, 'comment')] : [];
    }
    const n = files.read.get(what) ?? 0;
    return n ? [kindOf(what, n)] : [];
  });
  return joined(parts);
}

/** The services something of is here, in the order of SERVICES. */
export const servicesIn = (files: FileLife): { service: Service; has: string }[] => SERVICES.flatMap((service) => {
  const has = serviceHas(files, service);
  return has ? [{ service, has }] : [];
});

/** Where a chat is, in words: "WhatsApp and Telegram". */
export function chatIn(files: FileLife, name: string): string {
  const where = SERVICES.filter(({ kinds }) => kinds.some((what) => isChats(what) && files.held.get(what)?.people.has(name))).map((service) => (service.id === 'facebook' ? 'Messenger' : service.id === 'texts' ? 'text messages' : service.name));
  return joined(where);
}

/**
 * What of a service I took out is here after all, and why, or null: the file from my computer has the chats of one person added together,
 * and what I read or watched in one list, whichever app it came from.
 */
export function stillHere(files: Pick<FileLife, 'held' | 'read' | 'computer'>, service: Service): { people: string[]; words: string } | null {
  const why = (words: string) => (files.computer ? words : 'It goes when my files are read again.');
  const people = [...new Set(service.kinds.filter(isChats).flatMap((what) => [...(files.held.get(what)?.people.keys() ?? [])]))];
  if (people.length) {
    const who = people.length > 3 ? `${people.slice(0, 2).join(', ')} and ${people.length - 2} more` : joined(people);
    return { people, words: `Still here: ${who}. ${why('We wrote elsewhere too, and the file from my computer has it added together. I can take out the whole chat below.')}` };
  }
  const has = serviceHas(files, service);
  return has ? { people, words: `Still here: ${has}. ${why('In the file from my computer it is in one list with what came from other apps.')}` } : null;
}

/** "Taken out on Dec 26, 2026" */
export const outOn = (out: Out): string => (out.on ? `Taken out on ${when(out.on)}` : 'Taken out');
