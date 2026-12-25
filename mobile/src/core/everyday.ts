// Whether a line on my list is plainly an everyday errand: "Sew two buttons on the blue coat", «Забрать посылку». Only then may
// Me name it by itself as one thing for today.
//
// The rule is the wrong way round on purpose. "Give away the cat", "Passwords for Anna, for after" and "Write my will" look like
// any other chore, and no list of bad words catches everything like them. So a line has to say something from the house, the post or
// the shop, and nothing that sounds like the last of something, like someone else's things, like health, or like a baby. What it
// can't read, also in another language, stays on the page and off Me.
//
// Phone-only.

const L = '\\p{L}';
const any = (words: string, end = `(?!${L})`) => new RegExp(`(?<!${L})(?:${words.trim().split(/\s*\n\s*/).join('|')})${end}`, 'iu');

/** What is done around a house, at the post or in a shop. */
const ERRAND = any(`
  sew|mend|darn|hem|iron|wash|clean|dust|vacuum|hoover|mop|sweep|scrub|polish|descale|defrost|unclog|unblock|bleed the radiators?|air out|empty|tidy|declutter|sort|organi[sz]e
  fix|repair|hang|mount|assemble|paint|repaint|drill|screw|tighten|oil|sand|varnish|glue|patch|seal|insulate|replace|swap|install|measure|inflate|pump up|sharpen the pencils
  change the (?:bulb|batter(?:y|ies)|filter|sheets|bedding|oil|tires|lock|address)|change my address|new (?:bulb|batter(?:y|ies)|filter|tires?|tyres?|shoelaces|curtains|doormat)|bigger pot
  water the|repot|prune|weed|mow|rake|trim the|plant the|buy|order|return|exchange|pick up|drop off|collect|bring back|book|reserve|renew|print|frame|label|back ?up|update|unpack|recycle|donate
  take out the|take the (?:bottles|glass|trash|rubbish|recycling|car|bike|coat|shoes)|send the (?:parcel|package|form|invoice)|mail the|post the|ship the|fill (?:in|out) the|find the (?:receipts?|manual|warranty|charger|keys)
  call the (?:plumber|landlord|electrician|handyman|internet company|garage|bike shop|library|city office)|cancel the (?:gym|subscription|magazine|newspaper|membership)|defrost|bake|cook
`);
const THING = any(`
  buttons?|light ?bulbs?|lamp|shel(?:f|ves)|drawers?|sink|faucet|drain|gutters?|radiators?|kettle|oven|fridge|freezer|dishwasher|washing machine|laundry|curtains?|mirror|carpet|rug|garage|basement|attic|balcony|garden|lawn|hedge
  bike|tires?|coat|jacket|shoes|boots|zipper|library books?|parcel|package|receipts?|invoice|tax return|passport|driver'?s license|plumber|electrician|landlord|subscription|warranty|printer|router|wi-?fi|charger|dry clean(?:er|ing)s?|fig tree|houseplants?|groceries|recycling
`);
const ERRAND_RU = any(`
  пришить|зашить|подшить|починить|отремонтировать|повесить (?:полк|зеркал|картин|штор|занавес|ламп|люстр)\\p{L}*|прибить|покрасить|помыть|вымыть|постирать|погладить (?:рубаш|плать|штор|брюк|бель)\\p{L}*|пропылесосить|разобрать|убрать|прибрать|почистить|прочистить|протереть
  купить|заказать|вернуть|забрать|отправить (?:посылк|бандерол|форм)\\p{L}*|распечатать|оплатить|продлить|обновить|поменять|заменить|полить|пересадить|вынести|сдать|записаться на стрижку|отнести|подключить|установить|настроить
`);
const THING_RU = any(`
  пуговиц\\p{L}*|лампочк\\p{L}*|полк[аиу]|ящик|кран|раковин\\p{L}*|чайник|духовк\\p{L}*|холодильник|посудомойк\\p{L}*|стиральн\\p{L}* машин\\p{L}*|штор\\p{L}*|зеркал\\p{L}*|ков[её]р|гараж|балкон|огород|велосипед|шин[ыу]|пальто|куртк\\p{L}*|ботинк\\p{L}*|молни\\p{L}*
  книг\\p{L}* в библиотеку|посылк\\p{L}*|чек[аи]?|квитанци\\p{L}*|загранпаспорт|сантехник\\p{L}*|электрик\\p{L}*|подписк\\p{L}*|принтер|роутер|химчистк\\p{L}*|цвет\\p{L}* в горшк\\p{L}*
`);

/** What keeps a line off Me, whatever errand it names: the last of something, what comes after me or after somebody, letters, papers
 * and passwords, an animal, things of one who isn't here, health, a child, violence, money trouble, and what could do harm. */
const NOT = any(
  `
  goodbye|good-bye|farewell|last|final|finally|forever|for good|never|anymore|after|afterwards|before i|gone|nobody|no one|nothing|everyone|everybody|everything|anyone|all my|myself|alone|for them|in case|without|instead of me|sorry|forgive
  letters?|note to|will|testament|passwords?|accounts?|papers|documents?|beneficiar\\p{L}*|life insurance|power of attorney|notary|lawyer|court|police|custody
  cats?|dogs?|pets?|kitten|puppy|rabbit|parrot|hamster|vet|give away|giving away|give .+ (?:my|to)|rehome|his|him|her|hers|their|them|mom's|mum's|dad's|grand\\p{L}+'s
  rings?|clean(?:ing)? out|clear(?:ing)? out|empty(?:ing)? (?:out|the (?!dishwasher|dryer|vacuum|trash|bins?(?!${L})|compost))|(?:the|an?) (?:flat|apartment)
  black (?:dress|suit)|suit for|flowers for|candles?|graves?|cemetery|urn|ashes|coffin|crib|cot|cradle|stroller|pram|nursery|baby|babies|diapers|toys
  doctor|clinic|hospital|pharmacy|pills?|tablets|meds|medicines?|medication|prescription|refill|therap\\p{L}*|tests?|scan|dentist|insulin|inhaler|vitamins?|wine|vodka|whiskey|beer|alcohol|cigarettes
  \\p{L}+'s (?:keys|things|stuff|clothes)|suicid\\p{L}*|kill\\p{L}*|die|dying|dead
  bruises?|locks?|rope|razors?|blades?|knife|knives|guns?|ammo|bullets|helium|charcoal|bleach|poison|gas|debts?|loan|overdue|eviction|fines?|alimony|rent
  `,
);
const NOT_RU = any(
  `
  прощ\\p{L}*|последн\\p{L}*|навсегда|насовсем|никогда|больше не|после|потом|на потом|чтобы|никому|никто|всем|всё|все|вс[её]х|один|одна|без|прости\\p{L}*|письм\\p{L}*|записк\\p{L}*|завещани\\p{L}*|парол\\p{L}*|бумаг\\p{L}*|документ\\p{L}*|аккаунт\\p{L}*
  кот\\p{L}{0,3}|кошк\\p{L}*|собак\\p{L}*|щен\\p{L}*|отдать|раздать|нотариус\\p{L}*|юрист\\p{L}*|адвокат\\p{L}*|суд\\p{L}{0,2}|полици\\p{L}*|его|е[её]|их|ему|ей|им|н[её]м|ним|ней|н[её]й|ними|них|нему|мамин\\p{L}*|папин\\p{L}*|бабушкин\\p{L}*|дедушкин\\p{L}*
  могил\\p{L}*|кладбищ\\p{L}*|венок|свеч\\p{L}*|урн\\p{L}*|кроватк\\p{L}*|коляск\\p{L}*|детск\\p{L}*|пел[её]нк\\p{L}*|игрушк\\p{L}*|врач\\p{L}*|аптек\\p{L}*|таблет\\p{L}*|лекарств\\p{L}*|рецепт\\p{L}*|анализ\\p{L}*|тест\\p{L}*|больниц\\p{L}*|вин[оа]|водк\\p{L}*|пив[оа]|сигарет\\p{L}*
  кольц\\p{L}*|кольца|освободить|вывезти|разобрать (?:квартир|вещи|шкаф|комнат)\\p{L}*
  синяк\\p{L}*|замок|замки|вер[её]вк\\p{L}*|лезви\\p{L}*|бритв\\p{L}*|нож\\p{L}{0,2}|долг\\p{L}*|кредит\\p{L}*|штраф\\p{L}*|алимент\\p{L}*
  `,
);

export function everyday(text: string): boolean {
  const said = text.replace(/[’‘]/gu, "'");
  if (/[?!…]|\n|\.\s*\S/u.test(said)) return false; // more than an errand
  return (ERRAND.test(said) || THING.test(said) || ERRAND_RU.test(said) || THING_RU.test(said)) && !NOT.test(said) && !NOT_RU.test(said);
}
