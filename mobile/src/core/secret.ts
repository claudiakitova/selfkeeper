// What I wrote or was sent that never stands on a page by itself: a password or the number of a card, where somebody may look over my
// shoulder, and a link with nothing of mine beside it, which is no memory.
//
// Phone only, so there is no Python twin.

import { maySecret } from './maysecret.ts';

export const LINK = /https?:\/\/|www\./i;
export const wordCount = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

const withoutLinks = (text: string): string => (LINK.test(text) ? text.replace(/(?:https?:\/\/|www\.)\S+/giu, '') : text);
/** How many words stand beside the links in what I wrote; null when it has no link. */
export const besideLinks = (text: string): number | null => (LINK.test(text) ? wordCount(withoutLinks(text)) : null);

/** A password, a PIN or the number of a card: never on a page that opens by itself, where somebody may look over my shoulder. */
const SECRET = /(?<!\p{L})(?:passwords?|passcodes?|passphrases?|cvv|cvc|pin (?:code|number|is)|парол\p{L}*|пин-?код\p{L}*)(?!\p{L})|(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/iu;
/** A code that a service sends to let somebody in: "Login code: 12345", "123-456 is your verification code", «Код для входа: 12345». The
 * number stands beside the words, so "I never got the verification code" is a line like any other. */
const LOGIN = /(?:(?:log-?in|sign-?in|verification|confirmation|authentication|activation|one-time|two-factor|2fa|access|sms|whatsapp|telegram|signal|google|apple id) (?:pass)?code|\botp|one-time password|код\p{L}* (?:для входа|подтверждени\p{L}*|доступа|авторизаци\p{L}*|активаци\p{L}*|из (?:смс|sms))|одноразов\p{L}+ (?:код|пароль)\p{L}*)(?:\s+|[^\n.\d]{0,25}?(?:(?<!\p{L})is(?!\p{L})|[:\u2013\u2014-])\s*)\d{3}[ -]?\d{1,5}(?!\d)|(?<!\d)\d{3}[ -]?\d{1,5}(?!\d)[^\n\d]{0,20}(?:is your|это ваш|[-\u2013\u2014:] ваш)[^\n]{0,30}(?:code|код)/iu;
/** The key of a program or a wallet, which nobody types by heart: by how it begins, with ten signs and more of letters and digits together
 * ("sk-learn-tutorial-2024" has none), or by its look: long, with digits all through it. A game of chess looks like that as well. */
const KEY = /(?<![\w-])(?:sk|pk|rk|api|key|token|hf|npm|gh[pousr]|github_pat|glpat|xox[abprs])[-_](?:[A-Za-z0-9]*[-_])*(?=[A-Za-z]*\d)(?=\d*[A-Za-z])[A-Za-z0-9]{10,}|(?<![\w-])(?:AKIA[A-Z0-9]{12,}|AIza[\w-]{20,}|ya29\.[\w-]{10,}|eyJ[\w-]{8,}\.[\w-]+|\d{8,10}:AA[\w-]{30,}|(?=(?:[A-Z-]*\d){3})[A-Z\d]{4,6}(?:-[A-Z\d]{4,6}){3,}(?![\w-]))|-----BEGIN [A-Z ]*PRIVATE KEY/u;
const LOOKS_A_KEY = /(?<![\w/.-])(?![a-h1-8KQRBNOx]+(?!\w))(?:(?=[A-Za-z0-9]{22,}(?![\w/]))[A-Za-z]*(?:\d+[A-Za-z]+){3}\d|(?=[A-Za-z0-9]{32,}(?![\w/]))[A-Za-z]*\d+[A-Za-z]+\d)/u;
/** The settings of a VPN. */
const VPN = /(?<!\p{L})(?:vless|vmess|trojan|wireguard|hysteria2?|hy2|ssconf|ss):\/\/\S|(?:PrivateKey|PresharedKey)\s*=\s*\S/iu;
/** "12.05.2026", "2026-05-12", "12 05 2026": the day a passport is ready, and no number of it. */
const DATE = '(?:\\d{1,2}[ ./-]\\d{1,2}[ ./-](?:19|20)\\d\\d|(?:19|20)\\d\\d[ ./-]\\d{1,2}[ ./-]\\d{1,2})(?!\\d)';
/** The number of a person for the state: a tax number, a passport, a license. "123-45-6789" has a shape of its own, the others stand beside
 * their word. */
const TAX = new RegExp([
  '(?<![\\w-])\\d{3}([ -])\\d{2}\\1\\d{4}(?![\\w-])', '(?<!\\d)\\d{3}-\\d{3}-\\d{3}[ -]\\d{2}(?!\\d)', '(?<!\\p{L})ein[^\\p{L}\\d]{0,3}\\d{2}-\\d{7}(?!\\d)',
  `(?<!\\p{L})(?:ssn|social security(?: number| no\\.?)?|my social|itin|tax id|passport(?: number| no\\.?)?|инн|снилс|(?:загран)?паспорт\\p{L}*)(?!\\p{L})[^\\p{L}\\d]{0,3}(?:(?:is|number|номер|серия)(?!\\p{L})[^\\p{L}\\d]{0,3})?(?!${DATE})\\d(?:[ -]?\\d){5,}`,
  '(?<!\\p{L})сери[яи][^\\p{L}\\d]{0,3}\\d{2} ?\\d{2}[^\\p{L}\\d]{0,3}(?:номер)?[^\\p{L}\\d]{0,3}\\d{6}(?!\\d)', '(?<!\\p{L})passport(?: number| no\\.?)?[^\\p{L}\\d]{0,3}(?:is )?(?=(?:[a-z]*\\d){5})[a-z\\d]{8,9}(?![\\p{L}\\d])',
  '(?<!\\p{L})(?:driver.?s?|driving) licen[cs]e[^\\p{L}\\d]{0,3}(?:is |number |no\\.? )?[a-z]?\\d[\\d -]{6,}', '(?<!\\p{L})права[^\\p{L}\\d]{1,3}\\d{2} ?\\d{2} ?\\d{6}(?!\\d)',
].join('|'), 'iu');
/** An account at a bank, and a card written with dots or a line for each four. */
const ACCOUNT = /(?<![\d.,/=-])\d{20}(?!\d)|(?<!\d)\d{4}([.\n])\d{4}\1\d{4}\1\d{4}(?!\d)|(?<!\p{L})(?:account (?:number|no\.?)|routing)[^\p{L}\d]{0,4}\d{6,}/iu;
const IBAN = /(?<![A-Za-z\d])[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?(?![A-Za-z\d])/gu;
/** Whether it is one by its own check: the first four signs at the end, letters as numbers, and 1 left when it is divided by 97. */
function iban(text: string): boolean {
  for (const [found] of text.matchAll(IBAN)) {
    const signs = found.replace(/ /gu, '');
    let left = 0;
    for (const sign of signs.slice(4) + signs.slice(0, 4)) left = Number(`${left}${parseInt(sign, 36)}`) % 97;
    if (left === 1) return true;
  }
  return false;
}
/** A PIN, a pass or a code with the thing itself behind the word: "pin 4815", "pass: heron22", "the code is 4815", «код от карты 4815». A year is
 * none, nor what stands after an area, an error or a discount. */
const YEAR = '(?!(?:19|20)\\d\\d(?!\\d))';
const TYPED = new RegExp([
  '(?<!\\p{L})(?:pass|pwd?|psw|passwd|пасс?|пороль)\\s*[:=]\\s*\\S{5,}', '(?<!\\p{L})(?:pass|pwd?|psw|пасс|пороль) (?=[^\\s\\d]*\\d)(?=[^\\s\\p{L}]*\\p{L})(?!\\d+(?:st|nd|rd|th|%))\\S{6,}',
  '(?<!\\p{L})(?:pass?words?|passwrods?|passwrds?|paswrods?|праоль)(?!\\p{L})',
  '(?<!\\p{L})(?:contraseñas?|passwort|kennwort|mot de passe|şifre\\p{L}*|гасло|hasło|senha)(?!\\p{L})',
].join('|'), 'iu');
const SAID = new RegExp([
  `(?<!\\p{L})(?:pin|пин)(?!\\p{L})(?:['’]s |[^\\p{L}\\d\\n]{1,4}| (?:is|for|of|to|от|на|к) (?:\\p{L}+ ){0,3})${YEAR}\\d{4}(?!\\d)`,
  `(?<!\\p{L})(?<!(?:zip|postal|area|country|promo|source|error|status|discount|city|dress|product|bar|qr|http|exit|item|voucher|coupon|morse|color|почтовый|телефонный|штрих|промо|qr)[ -]?)(?:codes?|код)(?!\\p{L})(?: (?:is|for|to|от|на|к|\\p{L}+)(?: \\p{L}+){0,2})?[^\\p{L}\\d\\n]{1,3}${YEAR}\\d{4,8}(?!\\d)`,
  '(?<!\\p{L})(?:use|enter|введите) \\d{4,8} (?:to (?:log|sign|verify|confirm)|as|для)(?!\\p{L})',
].join('|'), 'iu');
/** A link that carries the password with it. */
const IN_LINK = /[?&#](?:pwd|passwd|password|pass)=[^\s&]{4,}|[?&](?:access_)?token=[^\s&]{12,}/iu;
/** Two messages sent in a row stand in one line with a wider space between them (ask.ts: NEXT), and a number typed in four of them is one number. */
const evenly = (text: string): string => (text.includes('\u2002') ? text.replace(/\u2002/gu, ' ') : text);
export const secret = (text: string): boolean => maySecret(text) && isSecret(text);
function isSecret(text_: string): boolean {
  const text = evenly(text_);
  const words = withoutLinks(text);
  if (SECRET.test(words) || TYPED.test(words) || (words !== text && IN_LINK.test(text)) || (/:\/\/|=/.test(text) && VPN.test(text)) || (/[\w-]{10}/.test(words) && (KEY.test(words) || LOOKS_A_KEY.test(words)))) return true;
  // all the others are numbers: most lines have none, and to look for each kind in every line of a life takes seven times as long
  return /\d(?:\D{0,2}\d){3}/.test(words) && (LOGIN.test(words) || TAX.test(words) || ACCOUNT.test(words) || SAID.test(words) || iban(words));
}
/** What was typed into a search and is no search: a number of seven digits and more (a phone, an account, a parcel), an address. Years don't count. */
const NUMBER = /(?<!\d)\d(?:[ ()./-]{0,2}\d){6,}(?!\d)|\S@\S+\.\p{L}/u;
export const noSearch = (query: string): boolean => secret(query) || NUMBER.test(query.replace(/(?<!\d)(?:19|20)\d\d(?!\d)/gu, 'y'));
/** What a page shows instead, where other lines of mine stand around it. The page of the line itself has the words, a tap further. */
export const HELD = 'Something with a password or a code';
export const covered = (text: string): string => (secret(text) ? HELD : text);
/** A note and its title: the word "password" can stand in one and the password itself in the other. */
export const coveredNote = (title: string, note: string): [title: string, note: string] => (secret(`${title}\n${note}`) ? [HELD, ''] : [title, note]);
/** The same for a message and the answer to it. */
export const coveredTalk = <T extends readonly string[]>(...said: T): string[] => (secret(said.join('\n')) ? said.map(() => HELD) : [...said]);
/** What opens a door or an account: a password, a PIN, the code of a gate. In Ask it comes up only when it is asked for. */
export const holdsSecret = (text: string): boolean => maySecret(text) && (isSecret(text) || /(?<!\p{L})(?:(?:gate|door|alarm|entry|lock(?:er|box)?|garage|security) code|wi-?fi|код (?:от|домофона|двери|подъезда|сейфа)|вай-?фа\p{L}+)(?!\p{L})/iu.test(text));
/** The same, and any other code beside its number: "Garage: code 4410", «код 1234». */
export const hasCode = (text: string): boolean => holdsSecret(text) || (/(?<!\p{L})(?:codes?|pin|combination|код\p{L}{0,3}|пин)(?!\p{L})/iu.test(text) && /\d{3}/u.test(text));
/** The word for a secret, which says nothing of the secret itself. */
const ITS_WORD = /(?<!\p{L})(?:passwords?|passcodes?|passphrases?|cvv|cvc|pin (?:code|number|is)|парол\p{L}*|пин-?код\p{L}*)(?!\p{L})/giu;
/** The thing itself behind its word: "my password is tulip", "wifi: tulip", «пароль от почты tulip», or anywhere letters and digits in one, or three digits that are no year. */
const ITSELF = new RegExp([
  '(?:passwords?|passcodes?|passphrases?|wi-?fi|codes?|парол\\p{L}*|вай-?фа\\p{L}+|код\\p{L}{0,2})(?: \\p{L}+){0,4}\\s*[:=]\\s*\\S{3,}',
  '(?:passwords?|passcodes?|passphrases?) (?:is|was) (?!(?:not|no|too|still|now|the|a|an|in|on|so|very|never|always|wrong|right|gone|old|expired|long|weak|strong|lost|same|different|changed|saved|written)(?!\\p{L}))\\S{4,}',
  'парол\\p{L}*(?: [а-яё]+){0,3} [a-z][\\w!@#$%^&*-]{3,}',
  '(?<![\\p{L}\\d])(?=[^\\s\\d]*\\d)(?=[^\\s\\p{L}]*\\p{L})[^\\s:,]{5,}', '(?<![\\d:.])(?!(?:19|20)\\d\\d(?!\\d))\\d{3,}',
].join('|'), 'iu');
const LONG = /\+\d[\d ()-]{8,}\d|(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/gu;
/** What makes any long number one: "backup codes 8841 2093 7765". */
const SAYS_SO = /(?<!\p{L})(?:cards?|visa|mastercard|amex|codes?|pins?|pass(?:words?|codes?)|карт\p{L}{0,2}|код\p{L}{0,3}|пин\p{L}*|парол\p{L}*)(?!\p{L})/iu;
/** Whether a long number can be a card's, by the check of its own last digit: a phone, a parcel or an order seldom passes it. */
function cards(number: string): boolean {
  const digits = number.replace(/\D/gu, '');
  if (number.startsWith('+') || !/^[2-6]\d{12,15}$/u.test(digits)) return false;
  const sum = [...digits].reverse().reduce((all, one, n) => { const twice = Number(one) * (n % 2 ? 2 : 1); return all + (twice > 9 ? twice - 9 : twice); }, 0);
  return sum % 10 === 0;
}
/** Whether somebody who reads the line has the secret: "I forgot my password again" and "the wifi never worked" tell none, nor does the number of a parcel. */
export function tellsSecret(text: string): boolean {
  if (!hasCode(text)) return false;
  if (ACCOUNT.test(text) || iban(text)) return true;
  const its = SAYS_SO.test(text) ? text : text.replace(LONG, (one) => (cards(one) ? one : ' '));
  return (its === text || hasCode(its)) && (secret(its.replace(ITS_WORD, ' ')) || ITSELF.test(its));
}
/** Whether a question asks for one. */
const ASKS_SECRET = /(?<!\p{L})(?:pass(?:words?|codes?|phrases?)|pins?|codes?|wi-?fi|log-?ins?|card|cvv|парол\p{L}*|пин\p{L}*|код\p{L}{0,2}|вай-?фа\p{L}*|логин\p{L}*|карт\p{L}{0,2})(?!\p{L})/iu;
export const asksSecret = (question: string): boolean => ASKS_SECRET.test(question);
