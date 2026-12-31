// "Have I been to Asia?", "How many continents have I been to?", «Была ли я в Африке?»: by the countries of my trips and my homes. A
// country in two parts of the world is named with both.
//
// Phone-only.

import { tidy, trips } from './again.ts';
import { careHidden, type Marks } from './ask.ts';
import type { Countries } from './countries.ts';
import { joined, monthTitle } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const PARTS: Record<string, [ru: string, where: string, lands: string]> = {
  Europe: ['Европа', 'в Европе', 'Albania Andorra Austria Belarus Belgium Bosnia_and_Herzegovina Bulgaria Croatia Cyprus Czechia Czech_Republic Denmark Estonia Finland France Germany Gibraltar Greece Hungary Iceland Ireland Isle_of_Man Italy Jersey Guernsey Kosovo Latvia Liechtenstein Lithuania Luxembourg Malta Moldova Monaco Montenegro Netherlands The_Netherlands North_Macedonia Macedonia Norway Poland Portugal Romania Russia San_Marino Serbia Slovakia Slovenia Spain Sweden Switzerland Turkey Türkiye Ukraine United_Kingdom UK England Scotland Wales Northern_Ireland Vatican Vatican_City Faroe_Islands Georgia Armenia Azerbaijan'],
  Asia: ['Азия', 'в Азии', 'Afghanistan Armenia Azerbaijan Bahrain Bangladesh Bhutan Brunei Cambodia China Cyprus Georgia Hong_Kong India Indonesia Iran Iraq Israel Japan Jordan Kazakhstan Kuwait Kyrgyzstan Laos Lebanon Macau Macao Malaysia Maldives Mongolia Myanmar Nepal North_Korea Oman Pakistan Palestine Philippines Qatar Russia Saudi_Arabia Singapore South_Korea Korea Sri_Lanka Syria Taiwan Tajikistan Thailand Timor-Leste Turkey Türkiye Turkmenistan United_Arab_Emirates UAE Uzbekistan Vietnam Yemen'],
  Africa: ['Африка', 'в Африке', 'Algeria Angola Benin Botswana Burkina_Faso Burundi Cameroon Cape_Verde Cabo_Verde Central_African_Republic Chad Comoros Congo Democratic_Republic_of_the_Congo Republic_of_the_Congo Djibouti Egypt Equatorial_Guinea Eritrea Eswatini Ethiopia Gabon Gambia The_Gambia Ghana Guinea Guinea-Bissau Ivory_Coast Kenya Lesotho Liberia Libya Madagascar Malawi Mali Mauritania Mauritius Morocco Mozambique Namibia Niger Nigeria Réunion Reunion Rwanda São_Tomé_and_Príncipe Senegal Seychelles Sierra_Leone Somalia South_Africa South_Sudan Sudan Tanzania Togo Tunisia Uganda Zambia Zimbabwe'],
  'North America': ['Северная Америка', 'в Северной Америке', 'Antigua_and_Barbuda Aruba Bahamas The_Bahamas Barbados Belize Bermuda Canada Cayman_Islands Costa_Rica Cuba Curaçao Dominica Dominican_Republic El_Salvador Greenland Grenada Guadeloupe Guatemala Haiti Honduras Jamaica Martinique Mexico Nicaragua Panama Puerto_Rico Saint_Kitts_and_Nevis Saint_Lucia Saint_Vincent_and_the_Grenadines Trinidad_and_Tobago Turks_and_Caicos_Islands United_States United_States_of_America USA US'],
  'South America': ['Южная Америка', 'в Южной Америке', 'Argentina Bolivia Brazil Chile Colombia Ecuador French_Guiana Guyana Paraguay Peru Suriname Uruguay Venezuela'],
  Oceania: ['Океания', 'в Океании', 'Australia Fiji French_Polynesia Guam Kiribati Marshall_Islands Micronesia Nauru New_Caledonia New_Zealand Palau Papua_New_Guinea Samoa Solomon_Islands Tonga Tuvalu Vanuatu Cook_Islands'],
  Antarctica: ['Антарктида', 'в Антарктиде', 'Antarctica'],
};
const LANDS = new Map(Object.entries(PARTS).map(([name, [, , lands]]) => [name, new Set(lands.split(' ').map((land) => land.replace(/_/gu, ' ')))]));
const PART = "(?<part>europe|asia|africa|north america|south america|latin america|central america|oceania|australia and oceania|antarctica)";
const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const BEEN = re(`(?:have|did|was|when (?:was|did|have)|how many times (?:was|did|have)) i (?:ever |last |first )?(?:been (?:to|in)|go(?:ne)? to|visit(?:ed)?|travel(?:l?ed)? to|in|to) ${PART}(?: before| yet| last)?`);
const BEEN_RU = re('(?:(?:а )?(?:был[аи]?|ездил[аи]?|летал[аи]?|бывал[аи]?)(?: ли)?(?: я)?|(?:когда )?я (?:(?:уже|когда нибудь|хоть раз) )*(?:был[аи]?|ездил[аи]?|летал[аи]?|бывал[аи]?))(?: (?:уже|когда нибудь|хоть раз))* (?:в|на) (?<part>европ[еу]|ази[июя]|африк[еу]|северн\\p{L}+ америк[еу]|южн\\p{L}+ америк[еу]|латинск\\p{L}+ америк[еу]|океани[июя]|антарктид[еу])');
const ALL = re('(?:how many|which|what) (?:continents|parts of the world) (?:have i (?:ever )?(?:been (?:to|on|in)|visited|seen)|did i (?:visit|see|go to))(?: so far)?');
const ALL_RU = re('(?:на )?(?:скольких|сколько|каких|какие) (?:континент\\p{L}*|материк\\p{L}*|част\\p{L}+ света) (?:я )?(?:был[аи]?|побывал[аи]?|посетил[аи]?|видел[аи]?)');
const ON: [RegExp, string][] = [[/^north|^северн/u, 'North America'], [/^south|^latin|^южн|^латинск/u, 'South America'], [/^central/u, 'North America'], [/^euro|^европ/u, 'Europe'], [/^asia|^ази/u, 'Asia'], [/^africa|^африк/u, 'Africa'], [/^antarct|^антаркт/u, 'Antarctica'], [/^(?:australia|oceania|океани)/u, 'Oceania']];

export function aboutContinents(question: string, life: LeadLife, marks: Marks, counted?: () => Countries): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const part = (russian ? BEEN_RU : BEEN).exec(q)?.groups?.part;
  const every = (russian ? ALL_RU : ALL).test(q);
  if (!part && !every) return null;
  const { all, home }: { all: string[]; home: string[] } = counted?.() ?? { all: [], home: [] };
  if (!all.length) return null;
  const say = (text: string, lines = trips(life).filter(({ entry }) => !careHidden(marks, question, life.today)?.(entry as never)).map(({ entry }) => entry)): Reply => ({ kind: 'answer', say: text, from: 'trips', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true });
  const named = (lands: string[]) => (russian ? ru.inWords(lands.map((land) => ru.placeRu(land))) : joined(lands));
  if (every) {
    // a country in two parts of the world is counted where no other one already is
    const sure = [...LANDS].filter(([, lands]) => all.some((land) => lands.has(land) && [...LANDS.values()].filter((its) => its.has(land)).length === 1)).map(([name]) => name);
    const left = all.filter((land) => ![...LANDS].some(([name, lands]) => lands.has(land) && sure.includes(name)));
    const others = left.flatMap((land) => [...LANDS].find(([, lands]) => lands.has(land))?.[0] ?? []);
    const been = [...new Set([...sure, ...others])];
    if (!been.length) return null;
    const list = been.map((name) => `${russian ? PARTS[name][0] : name} (${named(all.filter((land) => LANDS.get(name)!.has(land) && (sure.includes(name) || left.includes(land))))})`);
    return say(russian ? `Частей света: ${been.length}. ${list.join(', ')}.` : `${been.length === 1 ? 'One' : been.length}: ${joined(list)}.`.replace(/^(\d+):/u, (_, n: string) => `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][Number(n)] ?? n}:`));
  }
  const name = ON.find(([one]) => one.test(part!))![1];
  const latin = /^latin|^латинск|^central/u.test(part!);
  const its = all.filter((land) => LANDS.get(name)!.has(land) || (latin && /^(?:Mexico|Costa Rica|Cuba|Guatemala|Panama|Nicaragua|Honduras|El Salvador|Belize|Dominican Republic)$/u.test(land)));
  const [, where] = PARTS[name];
  const title = part!.replace(/(?<!\p{L})\p{L}/gu, (letter) => letter.toUpperCase()).replace(' And ', ' and ');
  if (!its.length) return say(russian ? `Нет, ни поездок, ни дома ${where} у меня не было.` : `No, no trip of mine and no home was in ${title}.`, []);
  const lived = its.filter((land) => home.includes(land));
  const both = its.filter((land) => [...LANDS.values()].filter((lands) => lands.has(land)).length > 1);
  const there = trips(life).filter(({ country }) => its.some((land) => country.split(/,| and /u).map((one) => one.trim()).includes(land)));
  const list = its.filter((land) => !lived.includes(land)).map((land) => {
    const one = there.find(({ country }) => country.includes(land));
    return `${russian ? ru.placeRu(land) : land}${one ? ` (${russian ? ru.monthLabel(Number(one.start.slice(0, 4)) * 12 + Number(one.start.slice(5, 7)) - 1) : monthTitle(one.start.slice(0, 7))})` : ''}`;
  });
  const shared = both.length && both.length < its.length ? (russian ? ` ${ru.inWords(both.map((land) => ru.placeRu(land)))}: в двух частях света.` : ` ${joined(both)} ${both.length === 1 ? 'is' : 'are'} in two parts of the world.`) : '';
  const home_ = lived.length ? (russian ? `мой дом, ${named(lived)}` : `my home was in ${named(lived)}`) : '';
  const went = list.length ? (russian ? ru.inWords(list.slice(0, 8)) : `I went to ${joined(list.slice(0, 8))}`) : '';
  return say(russian ? `Да: ${[home_, went].filter(Boolean).join('; ')}.${shared}` : `Yes: ${[home_, went].filter(Boolean).join(', and ')}.${shared}`, there.map(({ entry }) => entry));
}
