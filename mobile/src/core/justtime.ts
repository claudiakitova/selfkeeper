// "What happened a year ago in April?", «Что было в октябре?», "And February last year?": a question that names a time and asks nothing
// else, so whatever that time holds is an answer. "Did I write more in 2021?" and "What did May write to me?" ask something else, also
// when none of their words is one the search looks for.
//
// Phone-only.

const WORDS = new Set(
  `what whats what's how was were is are been being did do doing done i we me my mine our life like happen happened happening went going on up to about of in at the a an and so then ok
tell show everything anything something things thing else there it that this these those last past previous ago back year years month months week weeks day days time season decade
early late mid middle beginning start end around between from since until till through during for over whole all spring summer fall autumn winter christmas easter
january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec one two three four five six seven eight nine ten couple few
что чем как каким какой какая какое какие а и ну же было был была были происходило происходит случилось произошло творилось делала делал делали делаю занималась занимался занимались
я мы у меня нас со мной с нами моей моя мой мое моё жизни жизнь мне расскажи покажи про о об в во на за к от до с со по том тот та это этот эта этом этой этого тогда там всё все
год года году годом лет назад месяц месяца месяце месяцев неделя неделю неделе недели недель время времени день дня дни дней прошлый прошлая прошлом прошлой прошлого прошлую прошлым позапрошлом позапрошлого
начале начало конце конец середине середина ранней поздней весна весной весну весны лето летом лета осень осенью осени зима зимой зиму зимы один два две три четыре пять шесть семь восемь девять десять`.split(/\s+/),
);
const MONTH_RU = /^(?:январ|феврал|март|апрел|ма[йяе]|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-яё]{0,3}$/u;

/** Whether every word of the question is one of a time or of asking what was then. The time itself is read by the caller. */
export function justTime(question: string): boolean {
  const all = question.toLowerCase().replace(/[’‘`]/gu, "'").match(/[\p{L}\p{N}']+/gu) ?? [];
  // "how" and «как» ask how it was, and how much or how often is another question
  return all.length > 0 && all.length <= 16 && all.every((word) => WORDS.has(word) || /^\d{1,4}(?:s|th|st|nd|rd|х|го|м)?$/u.test(word) || MONTH_RU.test(word));
}
