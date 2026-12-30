// Every way a line may write somebody's name: "Vera", "vera", "Vera's", «Веру», «с Верой», «Верочка», "Liz" for Elizabeth, «Аня» for Анна and
// for Anna, "Mrs. Holm". Whoever has passed away or is kept out isn't brought up by any of them (thisday.ts: markedNames). One line too many
// that stays away costs nothing, and one too few can hurt, so a doubt is read as their name.
//
// A name that is a very common word too ("Will", "Hope", «Марта») is theirs only with a capital letter, or half of all lines would be about them.
//
// Phone-only.

import { kinOf } from './kin.ts';
import { isName, ofPerson, wordOf } from './names.ts';
import { isHandle, shortForms } from './same.ts';
import * as ru from './words.ts';

/** More short names than the question's table has (words.ts: NAMES_TEXT), written the same way: the short ones, then what they are short for. */
export const MORE_NAMES = `
Аннушка, Нюра, Нюша, Анюта = Анна
Саня, Санёк, Шурик, Сашок, Аля = Александр, Александра
Лёха, Лёшик = Алексей
Катерина, Катюха, Катюня = Екатерина
Настя, Настёна, Стася, Ася = Анастасия
Лёля, Лёка, Ляля = Ольга, Елена
Алёна, Алёнка = Елена
Маруся, Маня, Муся = Мария
Ланочка, Лана = Светлана
Жека = Евгений, Евгения
Миха, Мишаня = Михаил
Димон, Митяй = Дмитрий
Колян = Николай
Серый, Серж = Сергей
Вован = Владимир
Тоша, Антоша = Антон
Тоня, Тося = Антонина
Стёпа = Степан
Сёма = Семён
Жора, Гера = Георгий, Герман
Валера, Лера = Валерий, Валерия
Лида = Лидия
Лиля = Лилия
Рая = Раиса
Аля, Алинка = Алина, Алла
Ксана, Ксюха, Ксеня = Ксения, Оксана
Варя = Варвара
Тася = Таисия
Эля = Эльвира, Элина, Элеонора
Эдик = Эдуард
Гарик, Игорёша = Игорь
Олежка, Олежек = Олег
Мотя = Матвей
Рус, Русик = Руслан
Даня = Даниил, Данила, Богдан
Ярик = Ярослав
Паулина, Полинка = Полина
Мариша = Марина
Крис, Кристя = Кристина
Johnny, Jack, Jon = John
Jimmy, Jamie = James
Bobby, Robbie, Bert = Robert
Rich, Rick, Ricky, Dick, Richie = Richard
Ed, Eddie, Ted, Teddy, Ned = Edward, Edwin
Charlie, Chuck, Chas = Charles
Harry, Hank = Henry
Tony, Ant = Anthony, Antonio
Andy, Drew = Andrew
Matt, Matty = Matthew
Nick, Nicky, Nico = Nicholas, Nicole
Pat, Paddy, Patty, Trish, Tricia = Patrick, Patricia
Pete = Peter
Steve, Stevie, Steph = Stephen, Steven, Stephanie
Tim, Timmy = Timothy
Theo, Ted, Teddy = Theodore
Walt, Wally = Walter
Larry = Lawrence, Laurence
Leo, Len, Lenny = Leonard, Leonardo
Fred, Freddie, Freddy = Frederick, Alfred
Frank, Frankie, Fran = Francis, Frances
Gerry, Jerry = Gerald
Jeff = Jeffrey, Geoffrey
Ken, Kenny = Kenneth
Ron, Ronnie = Ronald, Veronica
Don, Donnie = Donald
Doug = Douglas
Ray = Raymond
Sue, Susie, Suzy = Susan, Suzanne
Dot, Dottie, Dolly = Dorothy
Barb, Barbie, Babs = Barbara
Deb, Debbie = Deborah, Debra
Pam = Pamela
Kim = Kimberly
Cindy = Cynthia
Tina, Chrissy, Christy, Chris = Christina, Christine
Jackie = Jacqueline
Vicky, Vicki, Tori = Victoria
Ginny = Virginia
Abby = Abigail
Mandy = Amanda
Angie = Angela
Gabe, Gabby, Gabi = Gabriel, Gabriella, Gabrielle
Izzy, Bella, Belle = Isabel, Isabella
Jo, Josie = Josephine, Joanna
Judy = Judith
Kathy, Kat, Cat, Kit, Kitty = Kathleen, Katherine, Catherine
Maddie = Madeline, Madison
Molly, Polly = Mary
Tilly = Matilda
Rosie = Rose, Rosemary
Sandy = Sandra
Terry, Tess = Theresa, Teresa, Terence
Zach, Zack = Zachary
Jonny, Jon = Jonathan
Nate = Nathan, Nathaniel
Al, Albie = Albert, Alfred, Alan
Art, Artie = Arthur
Bernie = Bernard, Bernadette
Cliff = Clifford
Gene = Eugene
Hal, Harry = Harold
Lou, Louie = Louis, Louise
Marty = Martin, Martha
Max = Maxwell, Maximilian
Ollie = Oliver, Olivia
Phil = Philip, Phillip
Russ = Russell
Stan = Stanley
Vince, Vinny = Vincent
Meg, Maggie, Peggy, Greta, Marge, Madge = Margaret
Betty, Betsy, Bess, Eliza, Lisa, Libby = Elizabeth
Mick, Mickey, Mikey = Michael
Willie, Wills, Billy, Liam = William
Ellie, Nell, Nora = Eleanor, Ellen, Helen
Jess = Jessica, Jesse
Alex, Lexi, Sandy = Alexandra, Alexander, Alexis
Beth = Bethany, Elizabeth
Cass, Cassie = Cassandra
Dave, Davy = David
Greg = Gregory
Jen, Jenny, Jenna = Jennifer
Jerry, Jem = Jeremy, Jerome
Lottie, Charlie = Charlotte
Manny = Emmanuel, Manuel
Mel = Melanie, Melissa
Nat, Tally = Natalie, Natalia
Pip = Philippa
Reg = Reginald
Sam, Sammy = Samuel, Samantha
Sid = Sidney
Tom, Tommy = Thomas
Уильям, Вильям, Билли, Билл = William
Джон, Джонни = John
Майкл, Майк = Michael
Джеймс, Джим = James
Элизабет, Лиз, Бет = Elizabeth
Дэвид, Дейв = David
Дэниел, Дэн = Daniel
`;
/** Words of every day that are somebody's name too, and stand in too many lines to be theirs in small letters ("will", «марта»), besides the lists
 * the search has (words.ts: COMMON, ORDINARY). «вера» and "rose" aren't here: a line about faith that stays away costs nothing. */
const WORDS_TOO = new Set(
  `will wills may mark marks art bill bills hope hopes eve june april august summer autumn olive sky chase drew grant rich guy guys buddy angel baby babies sunny miles dean dale glen heath lane stone van brook star stars lucky shadow pepper ginger
honey sugar cookie cookies king prince queen love loves major christian harmony chance charity patience rocky page parker porter winter jan mar an al ed li long so my do bo jo ant cat cats kit dot wolf bear bears bell bird birds church wood woods hill
field ford lake green black white brown gray grey gold young short little cook baker potter carter walker cooper miller
любовь любви любовью любой марта марте марту мир мира миру миром мире том тому тома дан дано рад рада рады свете жене кости кость поле поля полей тема темы теме тему темой лень лени семь май мая мае лука луку луки серый серая серые дань лады`.split(/\s+/),
);
/** Whether a word in small letters says something else than a name. */
export const everyday = (word: string): boolean => WORDS_TOO.has(word) || ru.COMMON.has(word) || ru.ORDINARY.has(word);

type NameRow = { shorts: string[]; fulls: string[] };
let byName: Map<string, NameRow[]> | null = null;
/** The rows of both tables a name stands in, by the name in small letters. */
function rowsOf(name: string): NameRow[] {
  if (!byName) {
    byName = new Map();
    for (const sides of [...ru.NAMES, ...ru.table(MORE_NAMES)]) {
      const [shorts, fulls] = sides.map((side) => side.map((one) => ru.fold(one.replace(/\*$/u, ''))));
      if (kinOf(fulls[0])) continue; // «мама» is a family word, which kin.ts knows
      for (const one of new Set([...shorts, ...fulls])) byName.set(one, [...(byName.get(one) ?? []), { shorts, fulls }]);
    }
  }
  return byName.get(name) ?? [];
}
/** The names one name stands for, in both alphabets: "billy" is William, Will and Bill; "vera" is «вера». */
function calledAlso(name: string): Set<string> {
  const out = new Set<string>();
  const add = (one: string) => {
    out.add(one);
    for (const { shorts, fulls } of rowsOf(one)) {
      for (const short of shorts) out.add(short);
      if (shorts.includes(one)) for (const full of fulls) { out.add(full); for (const row of rowsOf(full)) if (row.fulls.includes(full)) for (const short of row.shorts) out.add(short); }
    }
    for (const form of shortForms(one)) out.add(ru.fold(form));
  };
  add(name);
  for (const one of [...out]) add(ru.isCyrillic(one) ? ru.latin(one) : ru.cyrillic(one));
  for (const one of [...out]) if (ru.isCyrillic(one)) out.add(ru.latin(one)); // and the short ones those brought
  return out;
}

/** The cases of a Russian name, and whose something is: «Веры», «Верой», «Верин». */
function casesOf(name: string): string[] {
  const [stem, end] = [name.slice(0, -1), name.slice(-1)];
  const with_ = (from: string, ends: string): string[] => ends.split(' ').map((one) => from + one);
  if (name === 'лев' || name === 'павел') return [name, ...with_(name === 'лев' ? 'льв' : 'павл', 'а у ом е')];
  if (end === 'а') return with_(stem, 'а ы и е у ой ою ей ею ин ина ины ину иной ино');
  if (end === 'я') return with_(stem, 'я и е ю ей ею ин ина ины ину иной ино');
  if (end === 'й') return with_(stem, 'й я ю ем е');
  if (end === 'ь') return with_(stem, 'ь я ю ем е и ью');
  return /[бвгджзклмнпрстфхцчшщ]$/u.test(name) ? [name, ...with_(name, 'а у ом ем е')] : [name];
}
/** A last name with its other endings, his and hers: Холмов, Холмова, Холмовой; Вольская, Вольского. */
function lastOf(name: string): string[] {
  if (!ru.isCyrillic(name)) return [name, `${name}s`];
  const own = /^(.+(?:ов|ев|ин|ын))а?$/u.exec(name)?.[1];
  if (own) return ['', 'а', 'у', 'ым', 'е', 'ой', 'ы', 'ых', 'ыми'].map((end) => own + end);
  const like = /^(.+(?:ск|цк|н|т))(?:ий|ый|ой|ая)$/u.exec(name)?.[1];
  return like ? ['ий', 'ый', 'ой', 'ая', 'ого', 'ому', 'им', 'ым', 'ом', 'ую', 'ие', 'ые', 'их', 'ых'].map((end) => like + end) : casesOf(name);
}

const END = '(?:а|я|и|ы|е|у|ю|ой|ей|ою|ею|ом|ем|ам|ин|ин[ауыо])?$';
/** What makes a tender or a rough name of a stem: «Вер-очка», «Саш-ка», «Кол-ян». In small letters only what no other word ends with. */
const TENDER = new RegExp(`^(?:[ое]чк|[ое]ньк|[уюие]шк|[уюиа]шеньк|унчик|улечк|усик|ульк)${END}`, 'u');
const ROUGH = new RegExp(`^(?:ьк|к|ик|чик|[ое]к|[уюиа]ш|[ая]шк|[уюа]л|[уя]н(?:ьк|ечк)?|[уюа]с(?:ьк)?|[уюа]х|[юя]т|[юя]тк|енок|енк|ен|он|ец)${END}`, 'u');
const NOT_TENDER = /^(?:катушк|петушк|галушк|полочк|косточк|марочк|розочк|оленьк|миленьк|маленьк|сереньк|серочк)/u;
/** The same in Latin letters: "Verochka", "Mashenka". */
const TENDER_LATIN = /^(?:[oeiy]chk|[oe]n'?k|[uy]+shk|ulechk|ul'?k|unchik|usik)(?:a|i|e|u|oy|oi)?$/u;

/** What is looked for of the people under one mark. */
export type Forms = {
  /** names of more than one word, and what isn't made of letters, as they are written */
  whole: Set<string>;
  /** first names in every form they have, in small letters */
  first: Set<string>;
  /** a word of a name that is nobody's own name ("Book" of "Book club"), and one I typed in small letters */
  capital: Set<string>;
  small: Set<string>;
  /** the last names, which others have too */
  last: Set<string>;
  /** the first names themselves, for the other alphabet, and their stems, for what is made of them */
  bases: Set<string>;
  stems: Set<string>;
};
export const noForms = (): Forms => ({ whole: new Set(), first: new Set(), capital: new Set(), small: new Set(), last: new Set(), bases: new Set(), stems: new Set() });

const RELATIVE = /^(?:aunt(?:ie|y)?|uncle|cousin|тетя|тетушка|дядя|баба|дед|деда)$/u;
const TITLE = /^(?:mrs?|ms|miss|mx|dr|doctor|prof(?:essor)?|sir|lady|rev(?:erend)?|coach|captain|доктор|профессор|господин|госпожа)\.?$/iu;

const made = new Map<string, Forms>(); // by the name: many things are typed while the marks stay
/** Every form of one name, as my chats or my page about them have it. */
export function formsOf(name: string): Forms {
  let out = made.get(name);
  if (!out) {
    if (made.size > 2000) made.clear();
    made.set(name, (out = read(name)));
  }
  return out;
}
function read(name: string): Forms {
  const out = noForms();
  const word = wordOf(name);
  for (const one of [name, word]) if ([...one].length >= 2 && !/^[\p{L}\p{N}]+$/u.test(one)) out.whole.add(one);
  const own = ofPerson(name);
  const parts: string[] = own.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (/^[\p{L}\p{N}]{2,}$/u.test(word)) (word === word.toLowerCase() ? out.small : out.capital).add(ru.fold(word));
  if (!parts.length || name.endsWith(' (group)') || !isName(own)) return out;
  if (isHandle(own) && parts.length > 1) {
    // "vera.holm" on Instagram: only a name I know as one
    if (rowsOf(ru.fold(parts[0])).length) addFirst(out, parts[0]);
    return out;
  }
  let at = parts.findIndex((part) => ru.fold(part) === ru.fold(word));
  if (at >= 0 && RELATIVE.test(ru.fold(parts[at]))) at += 1; // "Aunt Rose"
  else if (at >= 0 && kinOf(parts[at]) !== null) at = ru.isCyrillic(parts[at]) ? -1 : at + 1; // "Grandpa Joe"; «Мама Тани» is not Таня
  const first = at >= 0 ? parts[at] : undefined;
  if (first && first.length > 1 && !/\d/u.test(first) && !/['’]s /u.test(own)) addFirst(out, first);
  const last = parts[parts.length - 1];
  if (parts.length > 1 && last !== first && last.length > 2 && /^\p{Lu}\p{L}+$/u.test(last) && kinOf(last) === null && (first !== undefined || TITLE.test(own.split(' ')[0]))) {
    for (const one of [last, ru.isCyrillic(last) ? ru.latin(ru.fold(last)) : ru.cyrillic(ru.fold(last))]) for (const form of lastOf(ru.fold(one))) if (form.length > 2) out.last.add(form);
  }
  return out;
}
function addFirst(out: Forms, name: string): void {
  for (const one of calledAlso(ru.fold(name))) {
    if (one.length < 2) continue;
    out.bases.add(one);
    const russian = ru.isCyrillic(one);
    for (const form of russian ? casesOf(one) : [one, `${one}s`]) if (form.length > 1) out.first.add(form);
    const stem = one.replace(russian ? /[аяйь]$/u : /[aeiouy]$/u, '');
    if (stem.length > (russian ? 1 : 2)) out.stems.add(stem);
  }
}
/** The forms of several names as one. */
export function joinForms(all: Forms[]): Forms {
  const out = noForms();
  for (const forms of all) for (const key of Object.keys(out) as (keyof Forms)[]) for (const one of forms[key]) out[key].add(one);
  return out;
}

/** «Верю» is no Вера and «Любим» no Люба, though they end as a name does. */
const A_VERB = /^(?:вер|люб)(?:л?ю|им|ишь|ит|ите|ят|ил[аи]?)$/u;

/** What one word of a line is: their name, a last name that somebody else may have too, or neither. */
export type Verdict = 'them' | 'last' | null;
export function wordIs(word: string, forms: Forms): Verdict {
  const low = ru.fold(word);
  const capital = /^\p{Lu}/u.test(word);
  if (forms.small.has(low) || (capital && forms.capital.has(low))) return 'them';
  if (forms.first.has(low) && (capital || !everyday(low))) return 'them';
  if (forms.stems.size && low.length > 4) {
    const russian = ru.isCyrillic(low);
    for (const stem of forms.stems) {
      if (!low.startsWith(stem) || low === stem) continue;
      const rest = low.slice(stem.length);
      if (russian ? (TENDER.test(rest) && !NOT_TENDER.test(low)) || (capital && stem.length > 2 && ROUGH.test(rest)) : TENDER_LATIN.test(rest)) return 'them';
    }
  }
  if (capital && low.length > 2 && !A_VERB.test(low)) for (const one of forms.bases) if (ru.sameName(one, low)) return 'them';
  return forms.last.has(low) ? 'last' : null;
}

/** What a sentence may begin with before somebody's last name: "Met Holm", and not "Omar Holm". */
const BEGINS = /^(?:met|saw|told|with|and|but|had|the|poor|old|dear|for|from|to|by|so|then|when|if|my|our|both|only|young|big|little|с|со|у|к|и|а|но|от|для|про|без|за|на|в|о|об|когда|если|наш|наша|мой|моя|\p{L}{2,}ed|\p{L}+[аеиоуыя]л[аи]?)$/iu;
/** Whether a last name at this place may be theirs: it stands alone or after a title, and not after somebody else's first name. */
export function lastIsTheirs(text: string, at: number): boolean {
  const before = /(\p{L}[\p{L}'’-]*)\.?\s+$/u.exec(text.slice(Math.max(0, at - 40), at))?.[1];
  const titled = !!before && TITLE.test(before);
  if (!/^\p{Lu}/u.test(text.slice(at))) return titled;
  return !before || titled || [...before].length === 1 || !/^\p{Lu}/u.test(before) || BEGINS.test(before);
}
