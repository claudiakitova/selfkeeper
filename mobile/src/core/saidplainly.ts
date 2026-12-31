// "Surprise me", "What was the last thing I posted?", "Who is my favorite author?", «Сколько я работаю в Люмене?»: asked the way people type,
// and read the way the rules below know it: "What surprised you about me?", "What did I post last?", "my favorite writer", «в Lumen».
//
// In English and Russian. Phone-only.

import type { LeadLife } from './lead.ts';
import { everyJob } from './workedat.ts';
import * as ru from './words.ts';

const END = '[?!.\\s]*$';
const re = (text: string) => new RegExp(`^(?:(?:so|and|ok|okay|please|hey|а|и|ну|пожалуйста),? )*(?:${text})${END}`, 'iu');
const SAME: [asked: RegExp, read: string][] = [
  [re('tell me (?:something|anything)(?: (?:interesting|new|fun|surprising|cool|unusual))* about (?:me|myself|my life)'), 'What surprised you about me?'],
  [re('(?:расскажи|скажи)(?: мне)? (?:что-нибудь|что-то|что нибудь|чего-нибудь)(?: (?:интересное|интересного|новое|новенькое|необычное))* (?:обо мне|про меня|о моей жизни)'), 'Что тебя удивило обо мне?'],
  [re("surprise me|tell me (?:something|anything)(?: (?:interesting|new|fun|surprising|cool|i don'?t know|i forgot))*(?: about (?:me|myself|my life))?"), 'Tell me something'],
  [re('who (?:texted|wrote|messaged|wrote to|sent) (?:to )?me (?:a message )?(?:last|most recently)|who (?:was|is) the last (?:person|one) (?:who|that|to) (?:text|texted|write|wrote|message|messaged)(?: to)? me'), 'Who did I talk to last?'],
  [re('кто (?:мне )?(?:писал|написал) (?:мне )?(?:последним|в последний раз|последний)'), 'С кем я последний раз переписывалась?'],
  [re('(?:which|what) countries (?:have|did) i (?:never (?:been to|visited?|gone to)|not (?:been to|visited?))(?: yet)?'), 'How many countries have I been to?'],
  [re('в каких странах я (?:еще |ещё |никогда )*не (?:был|бывал)[аи]?|какие страны я (?:еще |ещё )?не (?:видел|посетил|посещал)[аи]?'), 'В скольких странах я была?'],
  [re("what(?:'s| is|s) (?:interesting|unusual|surprising) about (?:me|my life)"), 'What surprised you about me?'],
  [re('удиви меня|(?:расскажи|скажи)(?: мне)? (?:что-нибудь|что-то|что нибудь|чего-нибудь)(?: (?:интересное|интересного|новое|новенькое|необычное|удивительное))*(?: (?:обо мне|про меня|о моей жизни|из моей жизни))?'), 'Расскажи что-нибудь'],
  [re('что (?:во мне|обо мне) (?:интересного|необычного)'), 'Что тебя удивило обо мне?'],
  [re("what(?:'s| is| was|s) the (?:last|latest|most recent) thing (?:that )?i (?:posted|shared|published)(?: online)?|what(?:'s| is| was|s) the (?:last|latest) i posted"), 'What did I post last?'],
  [re('что я (?:запостила|запостил|постила|постил|опубликовала|опубликовал|выложила|выложил) (?:последним|в последний раз)|что я последн(?:ее|им) (?:запостила|запостил|постила|постил|опубликовала|опубликовал|выложила|выложил)'), 'Мой последний пост'],
  [re("(?:in )?(?:what|which) (?:cities|towns|places|countries)(?: and (?:cities|towns|countries))? (?:have i|did i|i(?:'ve)?) (?:ever )?live[d]?(?: in)?|(?:list|show)(?: me)? (?:all )?(?:the |my )?(?:cities|towns|places|homes)(?: (?:where )?i(?:'ve| have)? lived(?: in)?)?"), 'Where have I lived?'],
  [re('(?:в|во) как(?:их|ом) (?:городах|городе|местах|странах|стране) я (?:уже |вообще |раньше )?(?:жил[аи]?|пожил[аи]?)|как(?:ие|их) города(?:х)? я жил[аи]?|где я (?:уже |вообще )?жил[аи]? раньше'), 'Где я жила?'],
];
/** «Ходить к психологу» and "see a therapist" are therapy, and not a person called that. */
const THERAPY: [RegExp, string][] = [
  [/(?<!\p{L})(start|started|begin|began|stop|stopped|quit|finish|finished) (?:going to|seeing|visiting|with) (?:a |an |my |the )?(?:psychologist|therapist|shrink|counselor|psychotherapist)(?!\p{L})/iu, '$1 therapy'],
  [/(?<!\p{L})(нача|переста|броси|закончи|прекрати)(л[аи]?) (?:ходить |ездить )?(?:к |ко )?(?:своему |моему )?(?:психологу|психотерапевту|терапевту|терапию|психотерапию)(?!\p{L})/iu, '$1$2 терапию'],
];
/** The same asked in a way fewer rules know. */
const AS_SAID: [RegExp, string][] = [
  [/(?<!\p{L})(wish(?:ed|es)?) me (?:a )?(?:very )?(?:happy birthday|hbd)(?!\p{L})/iu, '$1 me a happy birthday'], [/(?<!\p{L})(did i|have i|i) tweet(?:ed)?(?= about )/iu, '$1 post'],
  [/^((?:(?:so|and) )?)how do i know ((?!(?:it|that|this|if|when|what|who|why|how|you|whether|these|those|them|him|her|me|about|for|my|the|a|an)(?!\p{L}))\p{L}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+)?)(?=[?!.\s]*$)/iu, '$1How did I meet $2'],
  // "when did I finally paint the fence", "what was that song, I loved it": said by the way
  [/^((?:(?:so|and) )?(?:when|why|where|how|what) (?:did|have) (?:i|we)) (?:finally|actually|eventually) /iu, '$1 '], [/^((?:(?:а|и|ну) )?когда (?:я|мы)) (?:наконец(?:-то)?|все-таки|всё-таки) /iu, '$1 '],
  // only of a thing: "did Grandma know I loved her" is all of it
  [/^((?:(?:so|and) )?(?:what (?:was|is|kind of|brand)|which) (?!.*(?<!\p{L})(?:know|say|think|feel|love)(?!\p{L})).{12,}?),? (?:and )?i (?:really |just )?(?:loved|hated|liked|adored) it(?: so much| a lot)?(?=[?!.\s]*$)/iu, '$1'], [/^((?:(?:а|и|ну) )?(?:что за|какой|какая|какое|как назывался|как называлась) .{12,}?),? я (?:его|ее|её) (?:так |очень )?(?:обожал|любил|ненавидел)[аи]?(?=[?!.\s]*$)/iu, '$1'],
  [/^((?:(?:а|и|ну) )?когда) у ((?!меня(?!\p{L}))\p{L}+(?: \p{Lu}\p{L}+)?) (?:день рождения|день рожденья|др|днюха)(?=[?!.\s]*$)/iu, '$1 день рождения у $2'],
  // nobody writes down whom they were closest to; whom I wrote with most is known
  [/^((?:(?:so|and) )?who) (?:was|were) (?:i|we) (?:the )?(?:closest|close) (?:to|with) (?=(?:in|during|last|this|back) )/iu, '$1 did I write with most '],
  [/^((?:(?:а|и|ну) )?с кем) я (?:был[аи]? )?(?:ближе всего|близко) (?:общал\p{L}+ |дружил\p{L}* )?(?=(?:в|во|прошл|этим) ?)/iu, '$1 я больше всего общаюсь '],
  // of that very day, as people mean it on New Year's Eve
  [/^((?:(?:so|and) )?what (?:was i doing|did i do|happened)) ((?:a|one|two|three|\d+) years? ago)(?=[?!.\s]*$)/iu, '$1 $2 today'], [/^((?:(?:а|и|ну) )?что (?:я делал[аи]?|(?:у меня )?было|происходило)) (?:ровно )?(год назад)(?=[?!.\s]*$)/iu, '$1 в этот день $2'],
];
/** The firm right after «работать в» is one though its name is a word too. */
const AT_THE_FIRM = /(?<!\p{L})работ\p{L}*\s+в(?:о)?\s+$/iu;
const OF_A_JOB = /(?<!\p{L})(?:работ\p{L}*|устро\p{L}+|увол\p{L}+|уш(?:ла|[её]л)|взял[аи]?|нанял[аи]?|наняли|собеседован\p{L}*|компани\p{L}+|зарплат\p{L}*|коллег\p{L}*)(?!\p{L})/iu;

/** «в Люмене»: the firm as my jobs have it, for only that name is in them. */
function firmIn(question: string, life: LeadLife): string {
  if (!ru.isCyrillic(question) || !OF_A_JOB.test(question)) return question;
  const firms = [...new Set(everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today)).map(({ at }) => at))].filter((at) => !ru.isCyrillic(at));
  return question.replace(/\p{L}{4,}/gu, (word, place: number) => {
    if (!ru.isCyrillic(word) || (ru.isReal(word.toLowerCase()) && !AT_THE_FIRM.test(question.slice(0, place))) || OF_A_JOB.test(word)) return word;
    const typed = ru.typedName(word.toLowerCase());
    // Finance is «финанс», with its c as an s
    return firms.find((at) => ru.nameHasTyped(at, typed) || ru.nameHasTyped(at.replace(/c(?=[eiy])/gu, 's'), typed)) ?? word;
  });
}

/** The question in the words the rules know, or as it is. */
export function saidPlainly(question: string, life: LeadLife): string {
  const its = question.replace(/[’‘`]/gu, "'").replace(/\s+/gu, ' ').trim();
  const same = SAME.find(([asked]) => asked.test(its));
  if (same) return same[1];
  let said = question;
  for (const [asked, read] of [...THERAPY, ...AS_SAID]) said = said.replace(asked, read);
  return firmIn(said.replace(/(?<!\p{L})(favou?rite) (?:author|novelist)(s?)(?!\p{L})/giu, '$1 writer$2').replace(/(?<!\p{L})(любим\p{L}+) автор(\p{L}*)(?!\p{L})/giu, '$1 писател$2').replace(/(любим\p{L}+) писател(?!\p{L})/giu, '$1 писатель'), life);
}
