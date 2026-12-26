// The day a job began. LinkedIn knows its month, and a line of mine its first day ("First day at Lumen. Everyone was kind."), so
// Ask, My 2027 and every other page say the same day. Phone-only.

import { dayNumber } from './dates.ts';
import { casefold } from './text.ts';

export const from1 = (day: string) => (day.length === 7 ? `${day}-01` : day);
export const daysBetween = (a: string, b: string): number => dayNumber(from1(b)) - dayNumber(from1(a));

/** A first day anywhere: it counts beside a job's name, or when the line speaks of a job itself. */
export const FIRST_DAY = /\bfirst (?:day|morning|shift)\b|\bday one\b|\b(?:started|joined|began)\b|(?<!\p{L})(?:перв\p{L}+ (?:рабоч\p{L}+ )?день|начал\p{L}*|вышл\p{L}* на|вышел на|устроил\p{L}*)/iu;
/** A line of mine that a job began: "First day at the new job", "Got the job!", "Started at the bookshop". */
export const JOB_BEGAN = /\bfirst (?:day|week) (?:at|in|on) (?:the |my )?(?:new )?(?:job|work|office|team|company)\b|\b(?:started|starting|began) (?:(?:a|my|the) )?(?:new )?(?:\p{L}+ )?(?:job|work|position|role)\b(?! (?:late|early|again|today|by|around|at (?:\d|noon|dawn|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)))|\bnew (?:\p{L}+ )?job\b|\bgot (?:the|a|my|this) (?:new |first )?(?:\p{L}+ )?job\b|^first \p{L}+ job\b|^(?:i )?(?:started|first day|joined) (?:work(?:ing)? )?(?:at|as) (?!(?:the |a |my )?(?:gym|school|colleges?|univers\p{L}*|courses?|class\p{L}*|yoga|pilates|club|choir|lessons?|training|therapy|new school)\b)|(?<!\p{L})(?:(?:перв\p{L}+ день|вышл\p{L}*|вышел) (?:на|в) (?:нов\p{L}+ )?(?:работ\p{L}*|офис\p{L}*)|нов\p{L}+ работ\p{L}*|устроил\p{L}* (?:на работу|в )|начал\p{L}* работать|перв\p{L}+ работ\p{L}*)/iu;

/** The words of a company's name that tell it from others: "Lumen" of "Lumen Studio". */
const COMMON_NAMES = new Set('the a an of and studio studios company co inc llc ltd group gmbh team labs lab school agency design media books shop store bank university institute'.split(' '));
const nameWords = (name: string) => casefold(name).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2 && !COMMON_NAMES.has(word));
export const namesIt = (text: string, name: string): boolean => { const said = new Set(casefold(text).split(/[^\p{L}\p{N}]+/u)); return nameWords(name).some((word) => said.has(word)); };

/** My own line about the first day of a job that began in this month: the earliest of them, a few weeks before or after it. */
export function firstDay<T extends { day: string; text: string }>(month: string, at: string, own: readonly T[]): T | null {
  const near = own.filter(({ day, text }) => { const off = daysBetween(month, day); return day.length === 10 && off >= -20 && off <= 45 && FIRST_DAY.test(text) && (namesIt(text, at) || JOB_BEGAN.test(text)); });
  return near.sort((a, b) => (a.day < b.day ? -1 : 1))[0] ?? null;
}
