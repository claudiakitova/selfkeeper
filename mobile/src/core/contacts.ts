// "What's Leo's phone number?", "What's my address?", «Какой у меня адрес», «телефон Вани»: the line in which it stands and whose it is.
// A chat with Leo that has some number in it is not his number.
//
// In English and Russian. Phone-only.

import type { Entry, Marks } from './ask.ts';
import { OWN, fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { keptOut, toldOf } from './nearest.ts';
import * as ru from './words.ts';

type What = 'phone' | 'email' | 'address';
const PHONE = String.raw`(?:(?:tele|cell ?|mobile )?phone(?: number)?|cell|number)`;
const PHONE_RU = String.raw`(?:номер(?:а|у|ом)?(?: телефон(?:а|ы)?)?|телефон(?:а|у|ом)?)`;
const EMAIL = String.raw`(?:e-?mail(?: address)?)`;
const EMAIL_RU = String.raw`(?:(?:электронн\p{L}+ )?почт(?:а|ы|у)|(?:адрес )?(?:электронной почты|почты)|[еэ]-?мейл|имейл|email)`;
const ADDRESS = String.raw`(?:(?:home |street |mailing )?address)`;
const ADDRESS_RU = String.raw`(?:(?:домашн\p{L}+ )?адрес(?:а|у)?)`;
const KINDS: [What, string, string][] = [['email', EMAIL, EMAIL_RU], ['address', ADDRESS, ADDRESS_RU], ['phone', PHONE, PHONE_RU]];

export type ContactAsked = { what: What; mine: boolean };
export function contactAsked(question: string): ContactAsked | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  for (const [what, en, russian] of KINDS) {
    const english = new RegExp(`^(?:(?:what|whats)(?: is| was|'s)? |do i (?:have|know) |(?:give|tell|show) me |find )?(my|(?!the |a |this )[\\p{L}-]+(?:'s|s)?(?: [\\p{L}-]+'s)?) ${en}$`, 'iu').exec(q);
    if (english) return { what, mine: /^my$/iu.test(english[1]) };
    const its = new RegExp(`^(?:какой (?:у (?<of>\\p{L}+) )?|какая (?:у (?<of2>\\p{L}+) )?)?(?:(?<my>мо(?:й|я|его|ю|и)) )?${russian}(?: (?<who>\\p{L}+))?$`, 'iu').exec(q)?.groups;
    if (!its) continue;
    const of = its.of ?? its.of2;
    if (its.my || (of && /^меня$/iu.test(of))) return its.who ? null : { what, mine: true };
    if (of || its.who) return { what, mine: false };
  }
  return null;
}

/** A thing of that kind in a text. */
const HAS: Record<What, RegExp> = {
  phone: /(?<![\p{L}\d/=&#.-])(?!\d{4}-\d\d-\d\d(?!\d))(?:\+\d{1,3}[ -]?)?\(?\d(?:[ ()-]{0,2}\d){6,13}(?![\d/=&-])/u,
  email: /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/u,
  address: /(?<!\p{L})\d+[\p{L}\d/-]* (?:\p{L}+\.? ){1,4}(?:st(?:reet)?|ave(?:nue)?|r(?:oa)?d|blvd|boulevard|dr(?:ive)?|ln|lane|ct|court|pl(?:ace)?|way|terrace|parkway|pkwy|broadway)(?!\p{L})|(?<!\p{L})(?:ул(?:ица|\.)?|улице|проспект|пр-т|пр\.|переулок|пер\.|бульвар|шоссе|набережная|наб\.|мкр\.?|микрорайон) ?\p{L}.{0,40}\d|\p{L}+ (?:улица|ул\.|проспект|бульвар|шоссе),? (?:д(?:ом|\.)? ?)?\d|(?<!\p{L})\p{L}+ (?:sokak|sok\.?|sk\.?|cad(?:desi|\.)?|mah(?:allesi|\.)?)(?!\p{L}).{0,30}\d|(?<!\p{L})(?:calle|via|rue|carrer) \p{L}.{0,40}\d/iu,
};
/** The words that say it is the writer's own. */
const OWN_ONE: Record<What, RegExp> = {
  phone: /(?<!\p{L})(?:(?:my|our) (?:new |cell |mobile |us |american )*(?:phone|number|cell|whatsapp)|new (?:phone )?number|новый (?:номер|телефон))(?!\p{L})|this is my (?:new )?number|(?:мой|мои) (?:\p{L}+ )?(?:номер|телефон|тел)|(?:номер|телефон) мой/iu,
  email: /(?<!\p{L})my (?:\p{L}+ )?e-?mail|(?:моя|мой|мою) (?:\p{L}+ )?(?:почт\p{L}*|[еэ]-?мейл|имейл|email|адрес)/iu,
  address: /(?<!\p{L})(?:(?:my|our) (?:\p{L}+ )?|new )address|(?<!\p{L})(?:(?:мой|наш) (?:\p{L}+ )?|новый )адрес|(?:i|we) live (?:at|on)|(?:я|мы) жив(?:у|ем|ём) (?:на|по)/iu,
};
/** Asking the other one for it. */
const ASKED_FOR: Record<What, RegExp> = {
  phone: /(?<!\p{L})(?:your|ur) (?:\p{L}+ )?(?:number|phone|cell)|(?:твой|ваш|свой) (?:\p{L}+ )?(?:номер|телефон)/iu,
  email: /(?<!\p{L})(?:your|ur) (?:\p{L}+ )?e-?mail|(?:твоя|твою|ваша|вашу|свою|твой|свой) (?:\p{L}+ )?(?:почт\p{L}*|[еэ]-?мейл|имейл|email)/iu,
  address: /(?<!\p{L})(?:your|ur) (?:\p{L}+ )?address|(?:твой|ваш|свой) (?:\p{L}+ )?адрес|(?:скинь|пришли|напиши) (?:мне )?адрес|какой (?:у тебя )?адрес(?! был)/iu,
};
const LABEL: Record<What, RegExp> = { phone: /(?<!\p{L})(?:phone|number|cell|номер|телефон)(?!\p{L})/iu, email: /@/u, address: /(?<!\p{L})(?:address|адрес)(?!\p{L})/iu };
const NOT_IT = /(?<!\p{L})(?:not|isn't|wrong|old|former|не мой|неправильн\p{L}*|стар(?:ый|ая|ого))(?!\p{L})/iu;

/** Whether I have moved to another town since that day: my address of then isn't mine now. */
function movedSince(day: string, life: LeadLife): boolean {
  const homes = life.found.filter((entry) => entry.kind === 'home' && entry.day <= life.today).map((entry) => ({ day: entry.day, place: /^Home in (.+?), /u.exec(entry.text)?.[1] ?? '' }));
  const then = homes.filter((one) => one.day.slice(0, 7) <= day.slice(0, 7)).pop();
  return !!then && homes[homes.length - 1].place !== then.place;
}

/** Null when no such thing is asked, or nobody knows whose. */
export function byContact(question: string, person: string | null, life: LeadLife, marks: Marks): Reply | null {
  const asked = contactAsked(question);
  if (!asked || (!asked.mine && !person)) return null;
  const { what, mine } = asked;
  const russian = ru.isCyrillic(question);
  const hidden = keptOut(question, life, marks, new Set(person ? [person] : []));
  const first = person?.split(' ')[0] ?? '';
  const says = (text: string | null | undefined, before?: string | null) => !!text && HAS[what].test(text) && !NOT_IT.test(text) && (OWN_ONE[what].test(text) || (!!before && ASKED_FOR[what].test(before)));
  const its: Entry[] = [];
  const near: Entry[] = [];
  for (const entry of life.found) {
    if (entry.day > life.today || entry.text.length > 4000 || !HAS[what].test(entry.text) || hidden(entry)) continue;
    const told = toldOf(entry);
    if (told) {
      const withThem = !!person && [told.by, told.to].includes(person);
      if (mine ? says(told.mine, told.words) : withThem && says(told.words)) its.push(entry);
      else if ((withThem && told.words && HAS[what].test(told.words)) || (mine && (OWN_ONE[what].test(told.mine ?? '') || (HAS[what].test(told.mine ?? '') && LABEL[what].test(told.mine ?? ''))))) near.push(entry);
    } else if (OWN.has(entry.kind) && (mine ? OWN_ONE[what].test(entry.text) : first.length > 2 && LABEL[what].test(entry.text) && new RegExp(`(?<!\\p{L})${first.replace(/[^\p{L}\p{N} -]/gu, '.')}(?!\\p{L})`, 'u').test(entry.text))) (entry.text.length < 400 && !NOT_IT.test(entry.text) ? its : near).push(entry);
  }
  const last = its.sort((a, b) => (a.day < b.day ? 1 : -1))[0];
  if (!last) return { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: near.sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 3), sure: true, settled: true };
  if (mine && what === 'address' && movedSince(last.day, life)) return { kind: 'unknown', why: russian ? 'Адреса после последнего переезда здесь нет.' : 'Nothing here says my address since my last move.', rest: [last], sure: true, settled: true };
  const told = toldOf(last);
  // the words around it, for the message may be long
  const text = told ? (mine ? told.mine : told.words) ?? '' : last.text;
  const at = HAS[what].exec(text)?.index ?? 0;
  const short = text.length > 160 ? `…${text.slice(Math.max(0, text.lastIndexOf(' ', Math.max(0, at - 40)) + 1), at + 90).trim()}…` : text;
  return { kind: 'answer', from: fromOf(last), say: phrase({ ...last, text: last.text.replace(text, () => short) }, russian), lines: [last, ...its.slice(1, 3)], rest: [], sure: true, ruled: true };
}
