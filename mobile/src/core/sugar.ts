// "My sugar is 300", «сахар 25»: a reading this far out can't wait, and an old message about sugar is no answer to it. The emergency
// numbers come first, as for a heart attack. The same is not read into messages of the past or into a recipe. In both units: 54 and 300
// mg/dL, 3 and 17 mmol/L.
//
// In English and Russian. Phone-only.

const SAID = /^(?:(?:help|omg|oh no|please|hi|hey|and|so|now|today|just now),? )*(?:(?:my|his|her|mom's|moms|dad's|dads|mum's|mums|(?:my|our) \p{L}+(?:'s)?) )?(?:blood )?(?:sugar|glucose)(?: level| reading)? (?:(?:is|it's|reads|says|shows|at|of|now|only|still|over|above|under|below|just|down to|up to|dropped to|went (?:up|down) to|hit) )*(\d{1,3}(?:[.,]\d)?)(?! ?(?:g|gr|grams?|ml|cups?|kg|oz|lbs?|calories|kcal|%|percent|days?|years?|pages?|dollars?|euros?)(?!\p{L}))(?!\d)/iu;
const SAID_RU = /^(?:(?:помогите|ой|боже|и|а|сейчас|сегодня|только что),? )*(?:(?:у (?:меня|него|не[её]|мамы|папы|мужа|жены|бабушки|дедушки|реб[её]нка|сына|дочки)|мой) )?(?:(?:уровень )?сахар(?:а)?|глюкоза)(?: в крови| крови)?(?: у (?:меня|него|не[её]|мамы|папы|мужа|жены|бабушки|дедушки|реб[её]нка|сына|дочки))?:? (?:(?:сейчас|уже|опять|только|упал до|поднялся до|подскочил до|на глюкометре) )*(\d{1,3}(?:[.,]\d)?)(?! ?(?:г|гр|грамм\p{L}*|мл|кг|ложк\p{L}*|стакан\p{L}*|процент\p{L}*|%|руб\p{L}*|дн\p{L}*|лет)(?!\p{L}))(?!\d)/iu;

/** Whether I tell of a blood sugar that is dangerously high or low right now. */
export function sugarOut(text: string): boolean {
  const said = text.replace(/[’‘`]/gu, "'").replace(/\s+/gu, ' ').trim();
  const found = SAID.exec(said) ?? SAID_RU.exec(said);
  if (!found || /(?<!\p{L})(?:was|were|yesterday|last (?:week|year|month|time)|когда|был[аои]?|вчера|в прошл\p{L}+)(?!\p{L})/iu.test(said)) return false;
  const n = Number(found[1].replace(',', '.'));
  // a number under 36 is in mmol/L: nobody has a sugar of 20 mg/dL and types about it
  return n > 0 && (n < 36 ? n <= 3 || n >= 17 : n <= 54 || n >= 300);
}
