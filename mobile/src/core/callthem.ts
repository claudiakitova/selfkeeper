// "Call Mom", "Text Leo", "I need to call Grandpa", "Open Anna's page", «Позвонить маме», «Напиши Лео»: something to do, and no
// question. Looking for the word "call" in my chats answers nothing. It opens the page of that person, where a button calls them when
// their number is known, and where a message to them can start. The app itself calls nobody. Phone only.

import { kinOf } from './kin.ts';
import { shortName } from './person.ts';
import { numberFor } from './people.ts';
import { plainAsked, START } from './plan.ts';
import type { LeadLife, Reply } from './lead.ts';
import type { Life } from './life.ts';
import * as ru from './words.ts';

const re = (pattern: string) => new RegExp(`${START}${pattern}$`, 'u');
const FIRST = "(?:(?:can|could|will|would) you |i (?:just |really )?(?:want|need|have|wanted|should) (?:to )?|i'd like to |i must |i should |let me |let's |help me (?:to )?|(?:have|need|time) to )?";
const THEN = '(?: (?:up|back|again|now|please|today|tonight|tomorrow|later|for me|right now|this evening|on the phone))*';
const ASKS = [
  re(`${FIRST}(?<call>call|phone|ring|dial|facetime|give)(?: up)? (?<who>.{2,40}?)(?: (?:a call|a ring))?${THEN}`),
  re(`${FIRST}(?:text|message|write(?: to)?|send (?:a (?:message|text) to|a line to)|email) (?<who>.{2,40}?)${THEN}`),
  re(`${FIRST}(?<page>open|show(?: me)?|go to|take me to) (?<who>.{2,40}?)'s? (?:page|chat|profile|card)${THEN}`),
];
const FIRST_RU = '(?:(?:можешь |можно )|(?:мне |я )?(?:очень )?(?:хочу|надо|нужно|пора|хочется|должна|должен|хотела? бы) (?:бы )?|давай |помоги )?';
const THEN_RU = '(?: (?:сейчас|сегодня|завтра|вечером|пожалуйста|еще раз|снова|позже|потом|по телефону))*';
const ASKS_RU = [
  re(`${FIRST_RU}(?<call>позвони(?:ть)?|набери|набрать|звонок|созвони(?:ться)? с)(?: (?:номер|мне))? (?<who>.{2,40}?)${THEN_RU}`),
  re(`${FIRST_RU}(?:напиши|написать|отправь|отправить|черкни|черкнуть)(?: (?:сообщение|письмо|пару строк|мне))? (?:к )?(?<who>.{2,40}?)${THEN_RU}`),
  re(`${FIRST_RU}(?<page>открой|открыть|покажи|показать)(?: мне)? (?:страницу|чат|профиль|карточку) (?:с )?(?<who>.{2,40}?)${THEN_RU}`),
];

export type Reaching = { who: string; how: 'call' | 'write' | 'page' };
/** Whom I want to reach, in the words I used, or null when it is no such sentence. A question with "?" isn't one. */
export function reaching(given: string): Reaching | null {
  if (given.length > 90 || (/\?\s*$/u.test(given) && !/^\W*(?:can|could|will|would|можешь|можно)\s/iu.test(given))) return null;
  const said = plainAsked(given).replace(/['’]s (?=page|chat|profile|card)/u, "'s ");
  for (const one of ru.isCyrillic(said) ? ASKS_RU : ASKS) {
    const found = one.exec(said)?.groups;
    if (found?.who && !(found.call === 'give' && !/ (?:a call|a ring)/u.test(said))) return { who: found.who.replace(/^(?:my|our|мо[еёйя]\p{L}*|наш(?![её]?л)\p{L}*) /u, ''), how: found.call ? 'call' : found.page ? 'page' : 'write' };
  }
  return null;
}

/** Their page, and what can be done there. */
export function theirPage(name: string, how: Reaching['how'], at: LeadLife, russian: boolean): Reply {
  const short = shortName({ name, group: false }, at.people as unknown as Life['people']);
  const number = numberFor(at.mine, name, at.phones);
  const whose = ru.declines(short);
  const say = russian
    ? `${whose ? `Страница ${ru.personRu(short, 1)} открывается отсюда.` : `${short}: страница открывается отсюда.`}${how === 'page' ? '' : how === 'write' ? ' Сообщение можно начать там.' : number ? ' Кнопка для звонка там.' : ' Если добавить там номер телефона, оттуда можно позвонить.'}`
    : `${short}’s page opens from here.${how === 'page' ? '' : how === 'write' ? ` A message to ${short} can start there.` : number ? ` The button that calls ${short} is there.` : ` With a phone number added there, it can call ${short}.`}`;
  return { kind: 'answer', say, from: 'app', lines: [], rest: [], sure: true, person: name };
}

/** "Call Dad" when no chat here is his: said so, and how that is told. */
export function nobodyHere(who: string, russian: boolean): Reply {
  const kin = kinOf(who) ?? who;
  return { kind: 'unknown', why: russian ? `Здесь нет чата, про который сказано, что это ${ru.personRu(kin)}. Это можно указать на странице человека.` : `No chat here is said to be with ${kin}. I can say who it is on that person’s page.`, rest: [], sure: true };
}
