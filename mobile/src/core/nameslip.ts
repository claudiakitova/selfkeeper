// "What's vra's job", «что у Омра с работой»: a name with a slip of the finger in it, or the word a keyboard put in its place. The rules that mend
// a question (ask.ts: corrected, respell.ts, lookedfor.ts) leave a real word alone, a short one, and one with an apostrophe behind it, and none
// of them asks who is near to me. So the question found lines that share its other words, and named nobody.
//
// Here a word is read as the first name of somebody near to me when all of this holds: it stands where a person stands, it is no name itself and
// no word of mine, it is one slip away from that name, and nobody else fits as well. A name typed right stays what it is, whoever is near: "Mara"
// is no Mary, and "who is Karl" asks about somebody I don't know. Whoever passed away or is kept out is never brought in by a slip.
//
// In English and Russian, and a name of my chats in either alphabet. Phone-only.

import { placeAsked } from './again.ts';
import { everyday, MORE_NAMES } from './allnames.ts';
import { linesWith, notUnasked, oneEdit, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { danger } from './danger.ts';
import { asksHard, isGrave } from './hard.ts';
import { kinOf } from './kin.ts';
import { OWN, type LeadLife } from './lead.ts';
import { firstOf, isName } from './names.ts';
import { isKnownName, oneName } from './onename.ts';
import { whoIs } from './people.ts';
import { cases, isPetOf } from './pets.ts';
import { nameOnly } from './relatives.ts';
import { shortForms } from './same.ts';
import { tellsALoss } from './toldloss.ts';
import { rowsOf } from './twotongues.ts';
import * as ru from './words.ts';

const low = (text: string): string => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'");
const cap = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

// ---------- names that are names ----------

/** First names the tables of short names don't have (words.ts, allnames.ts). One of them is somebody, however near it is to a name of mine. */
const MORE = `
aan aina aja amet andri anni aya baya dara daya haya jina kaja kata katka kaya kiri lei maha maisha mari masa mia nia niki nima roya saha saya shira tai taya vila yaya zaya алма ая дара мая ная рая тая яна
aaliyah aaron abdul abel abigail abraham ada adam adan addison adel adele adeline adil adrian adriana adrien agata agatha agnes ahmad ahmed ahmet aida aidan aiden aileen aisha akira alain alan alana alba albert alberto aldo alec alejandra
alejandro alena alessandra alessandro alessia alex alexa alexander alexandra alexandre alexei alexey alexia alexis alfonso alfred alfredo ali alia alice alicia alina alison alla allan allen allison alma alona alonso alvaro alvin alya
alyssa amal amalia amanda amar amara amber amelia amelie amina amir amira amit amy ana anahit anais anand anastasia anatoly anders andre andrea andreas andreea andrei andres andrew andrey andy anelia angel angela angelica angelina angelo
angus anika anil anish anita anja anju ann anna annabel anne annie annika ansel anthony antje antoine anton antonia antonio anya april ara aram archie aria ariana ariel arina arjun armando armen arnold aron arsen art artem arthur
arturo arun arya asel asha asher ashley asif aslan asma astrid athena aubrey audrey august aurora austin ava avery avi axel aya ayan ayla aylin aziz aziza barbara barry beata beatrice beatriz becca becky bella ben benjamin bennett berit
bernard bert beth betty beverly bianca bill billy birgit bjorn blake blanca bob bobby boris brad bradley brady brandon brenda brendan brett brian brianna bridget britta brooke bruce bruna bruno bryan bryce caleb calvin cameron camila
camilla camille cara carina carl carla carlo carlos carly carmen carol carolina caroline carrie carson carter casey caspar cassandra catalina caterina catherine cecilia cedric celeste celia celine cem cesar chad chandra charlene charles
charlie charlotte chelsea chen cheryl chiara chloe chris christa christian christina christine christopher cindy claire clara clare clark claude claudia claudio clay clement clemens clive cody colette colin colleen connie connor conrad
constance cora corey corinne cornelia cory courtney craig cristian cristina crystal curtis cynthia cyril dahlia daisy dale damian damir damien damon dan dana dani dania daniel daniela daniele danielle danil danila danny dante daria darin
darina dario darius darko darla darlene darren darryl darya dave david davide dawn dean deanna debbie deborah debra deepa deepak delia della demi demir dena deniz denis denise dennis derek derya desmond devon diana diane dick diego dieter
dilara dima dimitri dina dinah dinara dirk dmitri dmitriy dmitry dolores dominic dominik don donald donna donnie dora doreen doris dorothy doug douglas dov drew duncan dustin dwight dylan ebba ebru ed eddie eden edgar edith edmund eduard
eduardo edward edwin eileen ekaterina elaine elena eleanor eleni eli elia eliana elias elif elijah elina elisa elisabeth elise elizabeth ella elle ellen ellie elliot elliott elma elmer elsa elsie elton elvin elvira elvis emanuel emerson
emil emilia emilie emilio emily emin emir emma emmanuel emre enrico enrique enzo eric erica erich erik erika erin erkan ernest ernesto erwin esme esra esteban estela estelle esther ethan ettore eugene eugenia eva evan evangeline eve evelina
evelyn evgenia evgeni evgeniy evgeny ewa ewan ezra fabian fabio faith faisal fadi fahad farah farid fares farida fatih fatima fatma faye federica federico felicia felicity felipe felix ferdinand fergus fernando filip fiona flavia fleur flora
florence florian frances francesca francesco francis francisco franco frank franz fred freda freddie frederick frederik freya frida frieda fritz gabriel gabriela gabriele galina galya gareth garrett gary gavin gemma gena gene genevieve
geoffrey george georgia gerald gerard gerhard gert gianna gil gina ginger giorgio giovanna giovanni gita giulia giulio giuseppe gleb glen glenn gloria goran gordon grace graham grant greg gregor gregory greta grigory guido guillermo gulnara
gunnar gus gustav gustavo guy gwen habib hadi hakan haley halima halina hamid hamza hana hanna hannah hannes hans harold haris harriet harris harry haruki harvey hasan hassan hazel heather hector heidi heike helen helena helene helga helmut
hendrik henri henrik henry herbert herman hilary hilda hiro holly homer hope horst howard hubert hugh hugo hussein ian ibrahim ida ignacio igor ilan ilana ildar iliya ilona ilya iman imran ina ines inez inga inge ingrid inna ira irena irene
irina iris irma isa isaac isabel isabella isabelle isaiah isla ismail israel issa ivan ivana ivar ivo ivy izabela jack jackie jackson jacob jacqueline jacques jade jaime jake jakob jakub jamal james jamie jan jana jane janet janice janina
janine janis jared jasmin jasmine jason jasper javier jay jean jeanette jeanne jeff jeffrey jelena jemma jen jenna jennifer jenny jens jeremiah jeremy jerome jerry jesper jess jesse jessica jesus jill jim jimena jimmy joan joana joanna
joanne joao joaquin jocelyn jodie joe joel joelle johan johann johanna johannes john johnny jon jonah jonas jonathan jordan jordi jorge jose josef joseph josephine josh joshua joy joyce juan juana juanita judith judy jules julia julian
juliana julianna julie julien juliet julieta juliette julio julius june jurgen justin justina kai kaia kamal kamil kamila kamilla kara karel karen karim karin karina karl karla karol karolina kasia kaspar kate katerina katharina katherine
kathleen kathryn kathy katia katie katja katrin katrina katy katya kay kayla keith kelly kelsey ken kenneth kenny kent kerem kerim kerry kevin khalid khaled kieran kim kimberly kira kiran kiril kirk kirsten kirsty kit klara klaus
kostas kristen kristian kristin kristina kristine krystyna krzysztof kumar kurt kyle kyra lana lara larisa larissa larry lars latifa laura laurel lauren laurence laurent laurie lavinia lawrence layla lea leah leandro lee leif leila lena
leo leon leona leonard leonardo leonid leonie leonor leora leroy lesley leslie lev levan levi lewis leyla lia liam liana libby lidia lila lili lilia lilian liliana lillian lily lina linda lindsay lionel lior lisa lise liv livia liya liza lloyd
lois lola lora lorena lorenzo loretta lorraine louis louisa louise lourdes luc luca lucas lucia luciana luciano lucie lucille lucinda lucy ludmila ludwig luis luisa luka lukas luke luna luther luz lydia lyle lyn lynn lyra lyuba mabel maddie
madeleine madeline madison mads magda magdalena maggie magnus mahmoud mahmud maia maisie maja malcolm malia malik malin mandy manfred manon manuel manuela mara marat marc marcel marcela marcello marcia marcin marco marcos marcus margaret margarita
margherita margo margot marguerite maria mariam mariana marianna marianne marie marija marika marilyn marin marina marino mario marion marisa marisol marissa marius marjorie mark marko marla marlene marlon marsha marshall marta martha martin
martina marvin mary maryam masha mason massimo mateo mateus mathias mathieu matilda matt matteo matthew matthias maura maureen maurice mauricio mauro maverick max maxim maxime maximilian maxwell maya megan mehdi mehmed mehmet melanie melinda
melissa melody mercedes meredith merle meryem mia micah michael michaela michal michel michele michelle miguel mikael mike mikhail mila milan milana milena miles millie milo mina mindy minh mira miranda mirela miriam miroslav mitchell mohamed
mohammad mohammed moira molly mona monica monika monique morgan moritz morris moses muhammad murat murray mustafa myra myriam myron nabil nada nadia nadya nadine naomi nara nash nasir nastya nat natalia natalie nataliya natalya natasha nathan nathaniel
neal ned neil nell nelly nelson nestor nevin niall nick nicholas nick nicola nicolas nicole niels nigel nika nikita nikki nikola nikolai nikolaj nikolay nils nina nino noa noah noel noelle nora norah norbert noreen norma norman nour nuno nuria
octavia odette ola olaf oleg olena olga olive oliver olivia olivier ollie olya omar omer ondrej ophelia orhan oriana orla orlando oscar osama oskar osman otis otto owen oxana oksana ozan pablo paige paloma pam pamela paola paolo parker pascal
pasha pat patience patrice patricia patricio patrick patrik paul paula paulina pauline paulo pavel pearl pedro peggy penelope penny percy per perry petar pete peter petr petra peyton phil philip philippa philippe phillip phoebe pierre pieter pilar
pippa polina polly pooja pradeep preston priscilla priya quentin quinn rachel rada radek rafael rafal rahul raisa raj rajesh ralph ramiro ramon ramona randall randy rania raphael raquel rashid raul raven ravi ray raymond rebecca reem regina reid
reinhard rem remi rena renata renate rene renee reuben rex reza rhea rhoda rhonda rhys ria ricardo riccardo richard rick rickey rida rima rina rita rob robert roberta roberto robin robyn rocio roderick rodney rodrigo roger rohan rohit roland rolf
roma roman romain romeo ron ronald ronan ronja ronnie rory rosa rosalie rosalind rosanna rose rosemary rosie ross rowan roxana roxanne roy ruben ruby rudi rudolf rudy rufus rupert ruslan russell rustam ruth ryan sabina sabine sabrina sadie said sal
salim sally salma salman salome sam samantha samara sami samir samira samuel sana sandra sandro sandy sanjay sanya santiago sara sarah sasha saskia saul savannah scarlett scott sean sebastian selena selim selin selina selma semyon serena serge sergei
sergey sergio seth sevda shana shane shannon sharon shaun shawn sheila shelby sheldon shelley sherry shirin shirley shiva shreya sibel sid sidney sienna sierra signe silas silke silvana silvia simon simona simone sina siobhan skye slava sofia sofie sofya
sol solange soledad solomon sonia sonja sonya sophia sophie soren spencer stacey stacy stan stanislav stanley stefan stefania stefanie stefano stella stephan stephanie stephen steve steven stewart stig stuart sue sultan sunil sunita susan susana susanna
susanne suzanne svea sven svetlana sybil sydney sylvia sylvie tamar tamara tamer tamika tania tanja tanner tanya tara tarek tariq taras tasha tatiana tatjana tatyana taylor ted teddy tehila teo teodor teresa terrance terrence terry tess tessa thea thelma
theo theodora theodore theresa therese thiago thomas thor tia tiago tiffany tilda till tim timofey timothy tina tobias todd tom tomas tomasz tommy toni tony tonya tor tove tracey tracy travis trent trevor tricia trina trisha tristan troy trudy
tuomas tyler tyra ugo uli ulla ulrich ulrike uma ursula vadim valentin valentina valentine valeria valerie valery valeriy vanessa varvara vasily vasilisa vasya vera verna vernon veronica veronika veta vicky victor victoria vida vijay vik vika
viktor viktoria vilma vince vincent vincenzo viola violet violeta violetta virginia vishal vitaly vito vittorio vivian viviana vivien vlad vladimir vladislav volker volodymyr vova wade walid wallace walter wanda warren wayne wendy werner wes wesley
wilfred wilhelm will willa willem william willie wilma winston wolfgang xander xavier xenia yaakov yael yan yana yara yaroslav yasemin yasmin yasmina yasmine yasser yegor yevgeny yolanda yosef yulia yuliya yuri yusuf yusef yvette yvonne zach zachary zack zahra zain
zaira zara zarina zaur zeynep zhanna zina zinaida zlata zoe zoey zora zoran zosia zoya zuzana
азамат азат азиз аида айгуль айдар айнур айша алан алена алеся али алия алиса алсу альберт альбина амалия амина амир амира анвар ангелина анзор анита анфиса ара арам арина аркадий арман армен арсен арсений артем артур асель аслан ася ахмед
ахмет аян белла берта богдан борис булат вадим валентин валентина вальтер ваня василий василиса велимир венера вероника виолетта виталий влад владислав владлен всеволод вячеслав гоша галия гела генрих герман гиви гульнара дамир дана
данияр даниэль дарина дарья демид демьян денис джамал джамиля диана дилара дина динар динара дима ева евдокия егор елисей есения ефим жанна зарина захар зина зинаида злата зоя ибрагим ивета игнат ида илона ильдар ильнур инга инесса инна иннокентий
иоланта ирма ислам камила карен карим карина карл карла кира клавдия клара клим константин кузьма лана лариса лаура лев левон леван леонид лея лиана лидия лилиана лилит лина линда лола лора луиза люсия мадина макар максим малика мансур мара
марат марго мариам мариана марианна марианн марина марк марта мартин матвей мехмет мила милана милена мира мирон мирослав мирослава михаил мурат муслим мустафа нана нара наргиз наргиза нелли нигора ника никита нино нина нонна нора оксана олеся омар
отар оскар пелагея платон прохор рада рамазан рамиль рания расул рафаэль рашид регина рената ренат рима римма рина рита роберт родион роза роман ростислав руслан рустам русалина сабина савва саида салават самира сания севда серафима серафим снежана соня
станислав стелла степан стефан стефания султан сусанна таисия тамара тамерлан тарас тигран тимофей тина ульяна ума фарид фарида фатима феликс филипп хасан эвелина эдгар эдуард эльвира эльдар эльмира эмилия эмиль эмин эмма эрик эрика юлиан юлиана
юнус юсуф яков ян яна яника ярослав ярослава ясмина`;
type Table = { /** every name, by its letters */ latin: Set<string>; /** every case of a Russian one, to the names it may be */ russian: Map<string, string[]> };
let table: Table | undefined;
function namesTable(): Table {
  if (table) return table;
  const all = new Set(MORE.trim().split(/\s+/u));
  for (const [some, fulls] of [...ru.NAMES, ...ru.table(MORE_NAMES)]) if (!ru.isFamily(fulls[0])) for (const one of [...some, ...fulls]) all.add(low(one.replace(/\*$/u, '')));
  table = { latin: new Set(), russian: new Map() };
  for (const name of all) {
    if (!ru.isCyrillic(name)) { table.latin.add(name); continue; }
    for (const form of new Set([name, ...cases(name).map(low)])) table.russian.set(form, [...(table.russian.get(form) ?? []), name]);
  }
  return table;
}

// ---------- who is near to me ----------

/** `weight`: how much I write with them and of them. `out`: passed away, or kept out. `told`: only my notes name them. */
type Near = { name: string; weight: number; out: boolean; told: boolean };
type Named = { /** a first name of the tables, and in how many of my own lines it stands inside a sentence */ names: Map<string, number>; /** the same of any other word with a capital letter: a name no table has, a town, a shop */ others: Map<string, number> };
const NAMED = new WeakMap<Entry[], Named>();
/** Whom my own lines name: once for a life, with stops (readahead.ts). */
export function* readNamed(found: Entry[]): Generator<void, Named> {
  const had = NAMED.get(found);
  if (had) return had;
  const { latin, russian } = namesTable();
  const its: Named = { names: new Map(), others: new Map() };
  const more = (of: Map<string, number>, name: string): void => { of.set(name, (of.get(name) ?? 0) + 1); };
  let n = 0;
  for (const { kind, text } of found) {
    if (!OWN.has(kind)) continue;
    for (const word of new Set(text.match(/(?<=[\p{Ll}\d,] )\p{Lu}\p{Ll}{2,}(?!\p{L})/gu))) {
      const small = low(word);
      if (everyday(small)) continue;
      const names = latin.has(small) ? [small] : russian.get(small);
      if (names) for (const name of names) more(its.names, name); else more(its.others, small);
    }
    if (++n % 200 === 0) yield;
  }
  NAMED.set(found, its);
  return its;
}
function named(found: Entry[]): Named {
  const steps = readNamed(found);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
/** So many messages with somebody, some of them mine, or so many of my own lines that name them; and no more people than these. */
const [WRITE, MINE, TELL, MOST] = [20, 5, 4, 80];
/** A line of mine about somebody says more than a message to them. */
const A_LINE = 5;
/** So many times nearer than the next one who fits. */
const FAR_NEARER = 5;
let kept: { found: Entry[]; people: LeadLife['people']; marks: Marks; near: Near[] } | null = null;
/** My people by first name, the nearest first. */
export function nearTo(life: LeadLife, marks: Marks): Near[] {
  if (kept?.found === life.found && kept.people === life.people && kept.marks === marks) return kept.near;
  const me = low(firstOf(life.me?.name ?? ''));
  const by = new Map<string, Near>();
  const add = (name: string, weight: number, out: boolean, told: boolean): void => {
    const had = by.get(low(name));
    if (!had) by.set(low(name), { name, weight, out, told });
    // of two called so the one who is here is asked about
    else by.set(low(name), { name: had.told ? name : had.name, weight: had.weight + weight, out: had.out && out, told: had.told && told });
  };
  for (const { name, group, messages, mine } of life.people) {
    const out = notUnasked(marks, name);
    const kin = name.split(' ').some((word) => kinOf(word) !== null) || whoIs(life.mine, name) !== null;
    if (group || !(out || kin || (messages >= WRITE && (mine ?? messages) >= MINE))) continue;
    const first = firstOf(name).split(' ').pop() ?? '';
    if (!/^\p{L}[\p{L}\p{M}]{2,}$/u.test(first) || kinOf(first) !== null || low(first) === me) continue;
    if (!isKnownName(first) && !namesTable().latin.has(low(first)) && (!isName(name) || !/^\p{Lu}/u.test(first) || everyday(low(first)))) continue;
    add(first, messages + (kin ? 1000 : 0), out, false);
  }
  for (const [name, lines] of named(life.found).names) if (lines >= TELL && name !== me) add(cap(name), lines * A_LINE, false, true);
  const near = [...by.values()].sort((a, b) => b.weight - a.weight);
  kept = { found: life.found, people: life.people, marks, near: near.filter(({ out }, i) => out || i < MOST) };
  return kept.near;
}

// ---------- one slip ----------

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю'];
const KEYS = new Map(ROWS.flatMap((row, n) => [...row].map((letter, x): [string, [number, number]] => [letter, [x + [0, 0.25, 0.75][n % 3], n]])));
/** Whether two letters lie side by side under a thumb. */
const side = (a: string, b: string): boolean => { const [one, two] = [KEYS.get(a), KEYS.get(b)]; return !!one && !!two && Math.floor(one[1] / 3) === Math.floor(two[1] / 3) && Math.abs(one[0] - two[0]) <= 1 && Math.abs(one[1] - two[1]) <= 1; };
const VOWEL = /^[aeiouyаеиоуыэюя]$/u;
const once = (word: string): string => word.replace(/(\p{L})\1/gu, '$1');
/** How a name was typed. `size`: the letters of the name before its case ending. `capital`: typed as a name. `own`: my chats have the name so,
 * and not only a table. `thing`: what was typed is a word of its own, so a keyboard may have put it there. */
type Typed = { size?: number; capital?: boolean; own?: boolean; thing?: boolean };
/** Whether a word is a name with one slip in it. The shorter the name, the more other names lie one letter away ("Kaya", "Maya", "Taya"), so of a
 * short one only what is no name counts. A vowel at the end makes another person: Karl and Karla, Mario and Maria. */
export function isSlipOf(typed: string, name: string, { size = name.length, capital = false, own = true, thing = false }: Typed = {}): boolean {
  if (typed === name || size < 3) return false;
  if (once(typed) === once(name)) return true;
  const [a, b] = [[...typed], [...name]];
  if (size < 4 || !oneEdit(a, b)) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const last = Math.max(a.length, b.length) - 1;
  if (a.length === b.length) {
    if (a[i + 1] !== b[i + 1]) return true; // two letters in the other order
    if (i === last && VOWEL.test(a[i]) && VOWEL.test(b[i])) return false;
    if (size === 4) return own && side(a[i], b[i]) && (thing || (VOWEL.test(b[i]) && !VOWEL.test(a[i])));
    return side(a[i], b[i]) || (size > 5 && i > 0 && i < last && !capital);
  }
  const one = (a.length > b.length ? a : b)[i];
  if (i === last && VOWEL.test(one)) return false;
  return size > 4 || (own && i > 0 && i < last && (a.length > 3 || VOWEL.test(one)));
}

// ---------- where a person stands ----------

const OF_SOMEBODY = 'birthday|bday|b-day|job|profession|occupation|career|boss|salary|wife|husband|girlfriend|boyfriend|fianc[eé]e?|partner|sister|brother|mom|mother|dad|father|parents|son|daughter|kids?|children|wedding|phone|phone number|number|email|surname|last name|full name|age';
const DOES = `do|does|work(?:s|ed|ing)?|live[sd]?|living|call(?:s|ed)?|say|says|said|tells?|told|writes?|wrote|text(?:s|ed)?|messaged?|thinks?|thought|wants?|wanted|stud(?:y|ies|ied|ying)|earns?|marr(?:y|ied)|get married|got married|divorced?|moved?|moving|come|comes|came
|coming|arrived?|leave|left|leaving|visit(?:s|ed)?|gave|give|ask(?:s|ed)?|turn(?:s|ed|ing)?|knows?|knew|promised?|invited?|len[dt]|owes?|borrow(?:ed)?|quit|retired?|graduated?|meet|met|go|went|going|dating|engaged|single|pregnant|angry|mad at|born|and i|and me|as a kid`.replace(/\n/gu, '');
/** What is said of a thing, what is done with it, and who speaks of pills and illnesses: then the word may be the thing itself. */
const A_THING = /(?<!\p{L})(?:cook(?:ed|ing)?|eat|ate|eaten|eating|recipe|bake[ds]?|fry|boil|dos(?:e|es|age)|oil|pills?|capsules?|supplements?|vitamins?|calories|protein|ingredients?|taste[ds]?|flavou?r|price|benefits?|brand|doctors?|nurse|vet|рецепт\p{L}*|(?:при)?готов(?:ить|лю|ят|ила?)|(?:с|от)?вар(?:ить|ю|ят|ила?)|(?:по)?жар(?:ить|ю|ят|ила?)|съел\p{L}?|доз\p{L}*|капсул\p{L}*|таблет\p{L}*|витамин\p{L}*|калори\p{L}*|вкус\p{L}*|масл\p{L}|цена|цену|польза|врач\p{L}{0,2}|доктор\p{L}{0,2}|ветеринар\p{L}{0,2})(?!\p{L})/u;
/** How somebody feels, and what frightens: there nothing is guessed. */
const FEELING = /(?<!\p{L})(?:feel(?:s|ing|ings)?|felt|sad|scared|afraid|lonely|alone|hurts?|cr(?:y|ied|ying)|anxi\p{L}+|depress\p{L}+|hates?|hated|loves?|loved|miss|missed|missing|panic|abus\p{L}+|чувств\p{L}+|груст\p{L}+|страш\p{L}+|бо(?:юсь|ялась|ялся|ится)|одинок\p{L}*|больно|плач\p{L}*|плакал\p{L}?|тревож\p{L}+|тревог\p{L}|скуча\p{L}+|люби\p{L}*|люблю|ненави\p{L}+|обиж\p{L}+|обидел\p{L}*|паник\p{L}+)(?!\p{L})/u;
const at = (before: string, after = ''): [RegExp, RegExp] => [new RegExp(`(?:${before})$`, 'u'), new RegExp(`^(?:${after})`, 'u')];
const EDGE = '(?<!\\p{L})';
const END = '(?!\\p{L})';
/** What stands before the word and what stands after it, where the word is somebody. "Who is ..." isn't here: that is asked of somebody I don't know. */
const PLACES: Record<'en' | 'ru', [RegExp, RegExp][]> = {
  en: [
    at('', `'s(?: (?!(?:size|colou?r|cost|weather|capital|population|menu|website)${END})|$|[?!.,])`),
    at('', ` (?:${OF_SOMEBODY})${END}`),
    at('', ` (?:${DOES})${END}`),
    at(`${EDGE}(?:talk(?:ed|ing)?|sp(?:eak|oke|oken)|liv(?:e|ed|ing)|work(?:ed|ing)?|mee?t|hang|hung|stay(?:ed)?|go|went|going|gone|travel(?:l?ed)?|fight|fought|argued?|quarrel(?:l?ed)?|broke up|break up|chat(?:ted)?|trip|vacation|date|dinner|lunch|breakfast|coffee|drinks|friends|do|did|last (?:day|time|call|talk)|call|conversation|messages) (?:[\\p{L}']+ ){0,2}with `),
    at(`${EDGE}(?:writ(?:e|ing|ten)|wrote|talk(?:ed|ing)?|sp(?:eak|oke|oken)|say|said|gave|give|sent|send|text(?:ed)?|messages?|married|engaged|promised?|owe) (?:[\\p{L}']+ ){0,2}to `),
    at(`${EDGE}(?:hear|heard|texts?|messages?|calls?|letters?|news|gifts?|presents?|emails?|borrow(?:ed)?) (?:[\\p{L}']+ )?from `),
    at(`${EDGE}(?:gifts?|presents?|buy|bought|get|got|gave|birthday|phone|number) (?:[\\p{L}']+ )?for `),
    at(`${EDGE}(?:${OF_SOMEBODY}) of `),
    at(`${EDGE}(?:meet|met|call|called|text|texted|ask|asked|tell|told|marry|married|dated|messaged|hug|hugged|kissed|invite|invited|thanked|email|emailed|phoned|see) `, `(?:$|[?!.,]| (?:first|last|again|yesterday|today|tomorrow|in|on|that|about|for|to|and|this|when|if))`),
    at(`${EDGE}(?:says?|said|tells?|told|writ(?:e|ten)|wrote|think|thought|hear|heard|know|talk(?:ed)?|news|ask(?:ed)?) (?:[\\p{L}']+ ){0,2}about `, '(?:$|[?!.,])'),
    at(`${EDGE}(?:me and|how old is|how old was|how old'?s|how old will) `),
    at(`${EDGE}(?:how is|how'?s|how has|how was) `, '(?:$|[?!.]| (?:doing|been|these days|lately|now))'),
    at(`${EDGE}(?:where is|where'?s|where was) `, ' (?:now|these days|living|working|from|staying)'),
  ],
  ru: [
    at(`${EDGE}у `),
    at(`${EDGE}(?:мы|ты|и я) со? `),
    at(`${EDGE}(?:познаком|знаком|встре|вид|обща|говор|разгов|руга|ссор|поссор|помир|друж|жи[лв]|езди|съезди|лета|слета|гуля|погуля|работа|расста|поеха|ходи|сходи|спис|созв|переписыв|учи|отдыха|болта|проработа)\\p{L}* (?:\\p{L}+ ){0,3}со? `),
    at(`${EDGE}со? `, ' (?:\\p{L}+ ){0,2}(?:познаком|знаком|встре|вид|обща|говор|разгов|руга|поруга|ссор|поссор|помир|друж|расста|переписыв|созван|болта)'),
    at(`${EDGE}(?:езди|съезди|поеха|приеха|ходи|сходи|заш|заходи|приходи|лета|полет|в гости)\\p{L}* (?:\\p{L}+ )?ко? `),
    at(`${EDGE}(?:сообщени|письм|подар|новост|вест|звон)\\p{L}* от `),
    at(`${EDGE}(?:сказа|говори|писа|написа|дума|слыша|зна[лею]|новост|рассказ|спраш|спроси)\\p{L}* (?:\\p{L}+ ){0,2}(?:про|обо?|о) `, '(?:$|[?!.,])'),
    at(`${EDGE}(?:д(?:ень|ня|нюх[аи]) рождения|др|работа|профессия|должность|жен[ау]|муж[а]?|сын[а]?|доч(?:ь|ка|ери|ку)|брат[а]?|сестр[ауы]|мам[ауы]|пап[ауы]|дети|детей|телефон|номер|номер телефона|возраст|свадьб[ау]|зарплата|фамили[яю]|начальник|девушк[ау]|парень|отчество|сколько лет|сколько исполн\\p{L}+|как там|как дела у) `),
    at('', ' (?:день рождения|др|профессия|работа|телефон|номер телефона|возраст|фамилия|жена|муж|дети|и я)(?!\\p{L})'),
    at(`${EDGE}(?:работа(?:ет|л[аи]?)|жив[её]т|жил[а]?|учи(?:тся|л(?:ся|ась))|(?:по)?звони(?:т|л[аи]?|ть)|(?:на)?писа(?:л[аи]?|ть)|пишет|напишет|(?:с)?каз(?:ал[аи]?|ать)|говори(?:т|л[аи]?)|приех(?:ал[аи]?)|приедет|уехал[аи]?|уедет|переехал[аи]?|роди(?:л(?:ся|ась))|жени(?:лся|тся)|обещал[аи]?|(?:по)?дари(?:л[аи]?|ть|т)|спросил[аи]?|ответил[аи]?|занимается|занимался|занималась|зарабатывает|встретил[аи]?|пригласил[аи]?|познакомил[аи]?|навестил[аи]?|дал[аи]?|должн[аы]|должен|вернул[аи]?) (?:я |мне |мы |нам |меня |сейчас |в последний раз )?`),
    at('', ' (?:мне |меня |нам |сейчас |теперь |в последний раз |опять |снова |впервые |не )?(?:работа(?:ет|л[аи]?)|жив[её]т|жил[а]?|учи(?:тся|лся|лась)|(?:по)?звони(?:т|л[аи]?)|(?:на)?писал[аи]?|пишет|сказал[аи]?|говори(?:т|л[аи]?)|приехал[аи]?|приедет|прилетел[аи]?|прилетит|уехал[аи]?|уедет|переехал[аи]?|родил(?:ся|ась)|женился|женат|замужем|вышла замуж|обещал[аи]?|подарил[аи]?|спросил[аи]?|ответил[аи]?|делает|делал[аи]?|занимается|занимал(?:ся|ась)|зарабатывает|приш(?:ла|[её]л)|уш(?:ла|[её]л)|думает|хочет|хотел[аи]?|уволил(?:ся|ась)|болеет|заболел[аи]?|познакомил[аи]?|дал[аи]?|должна|должен|вернул[аи]?)(?!\\p{L})'),
  ],
};
const MOVES = /^ (?:c[oa]me|comes|coming|arrived?|le(?:ave|ft|aving)|go|went|going|turn\p{L}*|mov(?:e|ed|ing)|(?:приш|уш|при[ел]|при[её]|у[ех]|пере)\p{L}+)(?!\p{L})/u;
const DETERMINED = /(?<!\p{L})(?:the|an?|some|any|my|our|your|his|her|their|its|this|these|those|no|more|much|many|every|each|which|мой|моя|мою|моей|моего|наш(?![её]?л)\p{L}{0,3}|этот|эта|эту|этого|этой|какой|какая|какую|который|которая) $/u;
const personStands = (before: string, after: string, russian: boolean): boolean => !DETERMINED.test(before) && PLACES[russian ? 'ru' : 'en'].some(([left, right]) => left.test(before) && right.test(after));

// ---------- the name meant ----------

export type NameRead = { /** the question with the name in it */ question: string; /** as typed, and the name it is read as (ask.ts: meant) */ meant: [typed: string, used: string]; /** whether a line of mine has the word as it was typed */ seen: boolean };
/** The case a word before a Russian name asks for: of two forms one slip away the fitting one is taken. */
const CASE: [RegExp, number][] = [[/(?<!\p{L})(?:у|от|для|без|рождения|др|профессия|телефон|жена|муж) $/u, 1], [/(?<!\p{L})(?:ко?|лет|\p{L}+ила|\p{L}+ала) $/u, 2], [/(?<!\p{L})со? $/u, 4], [/(?<!\p{L})об? $/u, 5]];

/** A name in the letters of the question. */
const lettersOf = (name: string, russian: boolean): string => { const small = low(name); return russian ? (ru.isCyrillic(small) ? small : ru.cyrillic(small)) : ru.isCyrillic(small) ? ru.latin(small) : ru.plain(small); };
/** The forms it may be typed in, the one that the word before asks for first. */
function formsOf(name: string, russian: boolean, before: string): string[] {
  const base = lettersOf(name, russian);
  if (!russian) return [base];
  const all = [base, ...cases(base).map(low)];
  const wants = CASE.find(([is]) => is.test(before))?.[1];
  return [...new Set(wants === undefined ? all : [low(cases(base)[wants] ?? base), ...all])];
}
/** Of the names the tables have, those one slip away: "Dasha", when my chats have her as Daria. */
function tableSlips(word: string, russian: boolean, typed: Typed): [form: string, name: string][] {
  const { latin, russian: forms } = namesTable();
  const near = (form: string, name: string): boolean => Math.abs(form.length - word.length) < 2 && isSlipOf(word, form, { ...typed, size: name.length, own: false });
  return russian ? [...forms].flatMap(([form, names]) => names.filter((name) => near(form, name)).map((name): [string, string] => [form, name])) : [...latin].filter((name) => near(name, name)).map((name) => [name, name]);
}
/** Whether one name is the other in its short or its Russian form: Dasha and Daria, and not Helen and Elena. */
const isShortOf = (name: string, other: string): boolean => oneName(name, other) === 2 && (ru.isCyrillic(name) !== ru.isCyrillic(other) || [[name, other], [other, name]].some(([a, b]) => isPetOf(a, b) || shortForms(a).some((form) => low(form) === low(b))));
/** A name of nobody I write with, whom one of my own lines mourns, stays away from a slip. */
const mourned = (name: string, life: LeadLife): boolean => linesWith(life.found, stemsOf(name)).some(({ kind, text }) => OWN.has(kind) && isGrave(text));

/** Whom the word is a slip of, with the form it is typed in. */
function meantBy(word: string, before: string, russian: boolean, typed: Typed, life: LeadLife, marks: Marks): string | null {
  const near = nearTo(life, marks);
  const fits = new Map<Near, string>();
  for (const one of near) { const form = formsOf(one.name, russian, before).find((its) => isSlipOf(word, its, { ...typed, size: lettersOf(one.name, russian).length })); if (form) fits.set(one, form); }
  for (const [form, name] of tableSlips(word, russian, typed)) for (const one of near) if (!fits.has(one) && isShortOf(name, one.name)) fits.set(one, form);
  // a name no table has, of somebody only my lines tell of
  for (const [name, lines] of named(life.found).others) if (lines >= TELL && Math.abs(name.length - word.length) < 2 && isSlipOf(word, name, typed) && name !== low(firstOf(life.me?.name ?? '')) && nameOnly(name, life)) fits.set({ name: cap(name), weight: lines * A_LINE, out: false, told: true }, name);
  // whoever passed away or is kept out: nothing is guessed, unless somebody who is here has the same name
  if (!fits.size || [...fits.keys()].some(({ out, name }) => out && ![...fits.keys()].some((one) => !one.out && oneName(one.name, name) === 2))) return null;
  const [first, ...others] = [...fits.keys()].filter(({ out }) => !out).sort((a, b) => b.weight - a.weight);
  const other = others.find(({ name }) => oneName(name, first.name) !== 2);
  if ((other && first.weight < other.weight * FAR_NEARER) || (first.told && mourned(first.name, life))) return null;
  return fits.get(first) as string;
}
const FIRSTS = new WeakMap<LeadLife['people'], { words: Set<string>; firsts: string[] }>();
/** Every word of the names in my chats, and the first names, once for a life. */
function chatNames(people: LeadLife['people']): { words: Set<string>; firsts: string[] } {
  let its = FIRSTS.get(people);
  if (!its) FIRSTS.set(people, (its = { words: new Set(people.flatMap(({ name }) => low(name).split(/[^\p{L}\p{M}]+/u))), firsts: [...new Set(people.filter(({ group }) => !group).map(({ name }) => firstOf(name)))] }));
  return its;
}
/** Whether a word is somebody's name as it stands, by its letters: in the tables, or in my chats. */
const isWritten = (word: string, life: LeadLife): boolean => namesTable().latin.has(ru.plain(word)) || namesTable().russian.has(word) || chatNames(life.people).words.has(word);
/** The same by its sounds, in the other alphabet. */
const soundsLikeOne = (word: string, life: LeadLife): boolean => isKnownName(word) || chatNames(life.people).firsts.some((first) => oneName(word, first) === 2);
/** Whether my lines have the word more than once or twice, or as a name: then it is what I meant. The index keeps words without their ends, so a
 * slip in the end of a name (`form`) has the lines of the name itself: there only the very word counts. */
function isMine(word: string, form: string, found: Entry[]): 'mine' | 'seen' | null {
  const stems = stemsOf(word);
  const lines = stems.length ? [false, true].flatMap((chats) => linesWith(found, stems, chats)) : [];
  const same = stemsOf(form)[0] === stems[0];
  if (!same && lines.length > 2) return 'mine';
  const [whole, asName] = [new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'u'), new RegExp(`(?<=[\\p{Ll}\\d,] )${cap(word)}(?!\\p{L})`, 'u')];
  let has = 0;
  for (const { text } of lines.slice(-500)) { const small = low(text); if (small.includes(word) && whole.test(small) && (asName.test(text) || ++has > 2)) return 'mine'; }
  return has ? 'seen' : null;
}

let last: { question: string; found: Entry[]; people: LeadLife['people']; marks: Marks; read: NameRead | null } | null = null;
/** The question with a slip in somebody's name read right; null when it has none. */
export function nameRead(question: string, life: LeadLife, marks: Marks): NameRead | null {
  if (last?.question === question && last.found === life.found && last.people === life.people && last.marks === marks) return last.read;
  const read = reading(question, life, marks);
  last = { question, found: life.found, people: life.people, marks, read };
  return read;
}
function reading(question: string, life: LeadLife, marks: Marks): NameRead | null {
  const q = low(question);
  if (q.length !== question.length || A_THING.test(q) || FEELING.test(q)) return null;
  const russian = ru.isCyrillic(q);
  for (const { 0: whole, index } of q.matchAll(/\p{L}[\p{L}\p{M}]{2,}/gu)) {
    if (ru.isCyrillic(whole) !== russian) continue;
    const before = q.slice(0, index);
    // "vras birthday": the apostrophe is left out as often as not
    const bare = !russian && whole.length > 3 && whole.endsWith('s') && new RegExp(`^ (?:${OF_SOMEBODY})${END}`, 'u').test(q.slice(index + whole.length)) ? whole.slice(0, -1) : null;
    // a name typed right, with or without that s, is no slip
    if (isWritten(whole, life) || (bare && isWritten(bare, life))) continue;
    for (const word of bare ? [bare, whole] : [whole]) {
      if (!personStands(before, q.slice(index + whole.length), russian)) continue;
      if (ru.isReal(word) || ru.SMALL.has(word) || everyday(word) || kinOf(word) !== null || (russian && ru.looksLikePast(word))) continue;
      const thing = rowsOf(word).length > 0;
      // "when did mail come": a thing comes and goes too
      if (thing && MOVES.test(q.slice(index + whole.length))) continue;
      const form = meantBy(word, before, russian, { capital: index > 0 && /^\p{Lu}/u.test(question.slice(index)), thing }, life, marks);
      const mine = form ? isMine(word, form, life.found) : null;
      if (!form || mine === 'mine' || (once(word) !== once(low(form)) && soundsLikeOne(word, life)) || placeAsked(cap(word)).known.length > 0) continue;
      if (danger(question) || asksHard(question) || tellsALoss(question)) return null;
      const typed = question.slice(index, index + word.length);
      return { question: `${question.slice(0, index)}${cap(form)}${word === bare ? "'s" : ''}${question.slice(index + whole.length)}`, meant: [typed, cap(form)], seen: mine === 'seen' };
    }
  }
  return null;
}
