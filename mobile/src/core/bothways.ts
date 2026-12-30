// «Когда я была у зубного?» and a calendar that says "Dentist", "When did I buy the bike?" and a note «Купила велосипед»: people who live in
// two languages write in one and ask in the other. When nothing was found, the everyday things of the question are said in the other
// language and it is asked once more. The answer stays in the language of the question.
//
// Phone-only. A line of the table: the English words, then the Russian words by how they begin (`$`: the whole word).

import { isCyrillic } from './words.ts';

const TABLE = `
dentist|зубн[оы],стоматолог,дантист
doctor|врач,доктор$,доктора,доктору
hospital|больниц,госпитал
pharmacy|аптек
surgery,operation|операци
injection,shot|укол
vaccine,vaccination|прививк,вакцин
medicine,pills|лекарств,таблетк
tooth,teeth|зуб$,зуба$,зубы$,зубов$
knee|колен[оаи]
back pain|болит спина,боль в спине
headache|головн\\p{L}+ бол,мигрен
leg|ногу$,нога$,ноги$,ноге$
arm,hand|руку$,рука$,руки$,руке$
fever,temperature|температур
flu,cold|грипп,простуд
allergy|аллерги
glasses|очки$,очков$
therapist,therapy|психолог,психотерапевт,терапи
massage|массаж
haircut,hair|стрижк,подстриг,волос
tattoo|татуировк,тату$
cello|виолончел
piano|пианино,фортепиано,роял
guitar|гитар
violin|скрипк
drums|барабан
flute|флейт
choir|хор$,хоре$,хора$
singing|вокал,пение
concert|концерт
theater,theatre,play|театр,спектакл
opera|опер[аеуы]$
ballet|балет
museum|музе[йяею]
exhibition,exhibit|выставк
festival|фестивал
cinema,movies|кинотеатр
dancing,dance|танц
painting|живопис,картин
drawing|рисован,рисун
pottery,ceramics|керамик,гончар
knitting|вязани[ея]
sewing|шить[её]
photography|фотографи[яюи]
book club|книжн\\p{L}+ клуб
library|библиотек
bookstore,bookshop|книжн\\p{L}+ магазин
diary,journal|дневник
poem,poetry|стих[иао]?$,стихотворени,поэзи
lecture|лекци
course,class|курс[ыаео]?$,курсов$
lesson,class|урок
exam,test|экзамен,зач[её]т
school|школ
university,college|университет,институт
diploma,degree|диплом
thesis,dissertation|диссертаци,дипломн
graduation|выпускн
teacher|учител,преподавател
interview|собеседовани,интервью
salary|зарплат
raise,promotion|повышени
boss|начальни[кц],шеф$,шефа$
colleague,coworker|коллег
office|офис
meeting|встреч[аеуи]$,совещани
presentation|презентаци
deadline|дедлайн
contract|договор,контракт
client,customer|клиент,заказчик
business trip|командировк
vacation,holiday|отпуск,каникул
visa|виз[аеуы]$
passport|паспорт
driver's license,license|водительск\\p{L}+ прав
insurance|страховк
taxes,tax|налог
bank|банк[еауи]?$
loan,mortgage|кредит,ипотек
rent|аренд
landlord|хозяин,хозяев,хозяйк
apartment,flat|квартир
house|дом$,дома$,дому$
room|комнат
kitchen|кухн
bathroom|ванн
balcony|балкон
roof|крыш
window|окн[оаеу]
door|двер
wall|стен[аыеу]
elevator|лифт
renovation,repair|ремонт
furniture|мебел
sofa,couch|диван
bed|кроват
table,desk|стол[аеоуы]?м?$
chair|стул
shelf|полк[ауие]$
lamp|ламп
mirror|зеркал
carpet,rug|ков[её]р,ковр
curtains|штор,занавеск
fridge|холодильник
oven,stove|духовк,плит[аыеу]
washing machine|стиральн
dishwasher|посудомо
kettle|чайник
vacuum cleaner|пылесос
keys,key|ключ
wallet,purse|кошел[её]к,кошельк
phone|телефон
laptop,computer|ноутбук,компьютер
camera|фотоаппарат,камер
umbrella|зонт
backpack|рюкзак
suitcase|чемодан
bag|сумк
watch|час[ыоа]в?$
ring|кольц
necklace|ожерель,цепочк
dress|плать
coat|пальто
jacket|куртк
shoes|туфл,ботин,обув,кроссовк
boots|сапог
sweater|свитер
hat|шапк,шляп
scarf|шарф
gloves|перчатк
button,buttons|пуговиц
present,gift|подар
flowers|цвет[ыоа]в?$
card,postcard|открытк
letter|письм[оауе]
package,parcel|посылк
receipt|чек[иао]?в?$
ticket,tickets|билет
bike,bicycle|велосипед
car|машин
driving|вождени
accident|авари
garage|гараж
train|поезд$,поезда$,поезде$,поездом$
bus|автобус
tram|трамва
subway,metro|метро$
taxi|такси$
airport|аэропорт
flight|рейс,перел[её]т
plane|самол[её]т
boat|лодк
canoe|каноэ$,каное$
ship|корабл
ferry|паром
bridge|мост[ауеы]?$
road|дорог[аеиу]
hotel|отел,гостиниц
hostel|хостел
beach|пляж
sea,ocean|мор[еяю]$,океан
lake|озер
river|рек[аеиу]$
mountain,mountains|гор[аыеу]$,горах$,горы$
forest,woods|лес[ау]?$,лесу$
park|парк[еауи]?$
garden|сад[ауеы]?$,саду$,огород
island|остров
waterfall|водопад
desert|пустын
volcano|вулкан
cave|пещер
village|деревн
countryside,cottage|дач[аеиу]
castle|замок$,замк
church|церк[вио]
cathedral|собор
temple|храм
cemetery,grave|кладбищ,могил
market|рын[ок]
shop,store|магазин
bakery|пекарн,булочн
cafe|кафе$
restaurant|ресторан
bar|бар[еау]?$
coffee|кофе$
tea|чай$,чая$,чаем$
wine|вин[оа]$
beer|пив[оа]$
bread|хлеб
sourdough|закваск
soup|суп[ауеы]?$
cake|торт
pie|пирог
pancakes|блин
cookies|печень[ея]
chocolate|шоколад
ice cream|морожен
cheese|сыр[ауеы]?$
fish|рыб
meat|мяс
salad|салат
apple,apples|яблок
strawberries|клубник
mushrooms|гриб
tomatoes|помидор
potatoes|картошк,картофел
recipe|рецепт
dinner|ужин
lunch|обед
breakfast|завтрак
picnic|пикник
barbecue|шашлык,барбекю
party|вечеринк,праздник
wedding|свадьб
funeral|похорон
divorce|развод
engagement|помолвк
christening,baptism|крестин,крещени
anniversary|годовщин,юбиле
christmas tree|[её]лк[аеиу]
costume|костюм
fireworks|фейерверк,салют
cat|кошк,кот[ауе]?$,котик
kitten|кот[её]нок,котят
dog|собак,п[её]с$,пса$
puppy|щен[ок]
bird|птиц
horse|лошад,кон[ьяю]$
fish tank,aquarium|аквариум
hamster|хомяк
rabbit|кролик
vet|ветеринар
bear|медвед
duck,ducks|утк,уток,утят
bees|пч[её]л
tree|дерев
rose,roses|роз[аыеу]$
tulips|тюльпан
cherry blossom,cherry blossoms|сакур
grass|трав[аыеу]
snow|снег
rain|дожд
storm,thunderstorm|гроз[аыеу],бур[яюи]
frost|мороз
sun|солнц
moon|лун[аыеу]
stars|зв[её]зд
rainbow|радуг
northern lights|северн\\p{L}+ сияни
sunset|закат
sunrise|рассвет
eclipse|затмени
heat|жар[аыеу]$
running,run|бег[ауе]?$,пробежк,бегал
marathon|марафон
swimming,swim|плавани,плавал
swimming pool,pool|бассейн
yoga|йог
gym|спортзал,тренаж
skiing,ski|лыж
skating|конь?ки$,коньк,каток
sailing|парус
surfing|с[её]рф
hiking,hike|поход,хайкинг
climbing,bouldering|скалолаз,боулдеринг,скалодром
tennis|теннис
football,soccer|футбол
basketball|баскетбол
volleyball|волейбол
chess|шахмат
fishing|рыбалк
camping,tent|палатк,кемпинг
baby|малыш,младен
birth|роды$,родах$
pregnant,pregnancy|беремен
neighbor,neighbour|сосед
friend|подруг,друг$,друга$,другом$
guests|гост[иея]
wife|жен[аыеу]$,женой$
husband|муж[аеу]?$,мужем$
police|полици
thief,stolen|украл,вор[ыа]?$
fire|пожар
flood|потоп
war|войн
election|выбор[ыа]
protest|митинг,протест
court|суд[ауе]?$
lawyer|юрист,адвокат
moving,move|переезд
cleaning|уборк
laundry|стирк
shopping|покупк
sale|распродаж
savings|сбережени,накоплени
debt|долг
bonus|преми[яию]
dream|сон$,сны$,сне$,приснил
nightmare|кошмар
game|игр[аыеу]$
puzzle|пазл,головоломк
toy|игрушк
doll|кукл
robot|робот
website|сайт
app|приложени
password|парол
video|видео$
podcast|подкаст
radio|радио$
news|новост
newspaper|газет
magazine|журнал
translation|перевод
language|язык
accent|акцент
story|истори[яюи]
joke|шутк,анекдот
secret|секрет,тайн
promise|обещани
argument,fight|ссор,поссорил,поругал
apology|извинени
hug|обним,объяти
kiss|поцелу
`;

type Pair = { en: string[]; ru: string[] };
type Row = { pair: Pair; ru: RegExp; en: RegExp };
function rowOf(line: string): Row {
  const [en, rus] = line.split('|').map((side) => side.split(',').map((one) => one.trim()));
  const starts = rus.map((one) => (one.endsWith('$') ? `${one.slice(0, -1)}(?!\\p{L})` : `${one}\\p{L}*`));
  return { pair: { en, ru: rus }, ru: new RegExp(`(?<!\\p{L})(?:${starts.join('|')})`, 'giu'), en: new RegExp(`(?<!\\p{L})(?<!(?<!\\p{L})(?:i|we|you|he|she|they|to|did|still|ever|last|never|usually) )(?:${en.map((one) => one.replace(/'/gu, "['’]")).join('|')})s?(?!\\p{L})`, 'giu') };
}
const ROWS = TABLE.trim().split('\n');
const rows: Row[] = [];
function table(): Row[] {
  while (rows.length < ROWS.length) rows.push(rowOf(ROWS[rows.length]));
  return rows;
}
/** The same ahead of a question, with stops (readahead.ts). */
export function* readBothWays(): Generator<void, void> {
  while (rows.length < ROWS.length) {
    rows.push(rowOf(ROWS[rows.length]));
    if (rows.length % 10 === 0) yield;
  }
}

/** A Russian word the search can find by its stem: the row has only how it begins. */
const BASE: Record<string, string> = {};
/** The first Russian word of a row as it is written: "велосипед", "закваска". Rows that begin with a piece of a word get their ending back. */
function russianWord(start: string): string | null {
  if (BASE[start] !== undefined) return BASE[start];
  const plain = start.replace(/\$$/u, '');
  if (/[\\(]/u.test(plain)) return null;
  // the first letter of a choice: "зубн[оы]" is "зубно", which the stem of "зубного" begins with
  return (BASE[start] = plain.replace(/\[(.)[^\]]*\](?:\?)?/gu, '$1').replace(/\p{L}\?/gu, ''));
}

/** How the other language says the one everyday thing a few words name, "mountains" by «горы», or null when they name none or several. */
export function otherWord(text: string): RegExp | null {
  const russian = isCyrillic(text);
  const found = table().filter(({ ru, en }) => { const one = russian ? ru : en; one.lastIndex = 0; return one.test(text); });
  return found.length === 1 ? new RegExp((russian ? found[0].en : found[0].ru).source, 'iu') : null;
}

/** Whether one word says the other in the other language: "cello" and «виолончелью». A row with two things in it, "flu,cold|грипп,простуд",
 * has them in one order on both sides, each with its own forms ("theater,theatre,play|театр,спектакл"). */
export function inOtherLanguage(a: string, b: string): boolean {
  const [english, russian] = isCyrillic(a) ? [b, a] : [a, b];
  const is = (one: RegExp, word: string): boolean => { one.lastIndex = 0; return one.test(word); };
  return table().some((row) => {
    if (!is(row.en, english) || !is(row.ru, russian)) return false;
    const [en, rus] = [thingsOf(row.pair.en), thingsOf(row.pair.ru)];
    if (en.length === 1 || rus.length === 1) return true;
    const at = Math.max(0, en.findIndex((words) => words.some((one) => english.startsWith(one))));
    const same = at === en.length - 1 ? rus.slice(at).flat() : rus[at];
    return !!same?.length && is(rowOf(`x|${same.join(',')}`).ru, russian);
  });
}
/** The words of one side by what they name: forms of one word begin alike. */
function thingsOf(words: string[]): string[][] {
  const out: string[][] = [];
  for (const word of words) {
    const its = out.find(([first]) => first.slice(0, 3) === word.slice(0, 3));
    if (its) its.push(word);
    else out.push([word]);
  }
  return out;
}

/** The question with its everyday things said in the other language, the likeliest first. Empty when there are none. */
export function bothWays(question: string): string[] {
  const russian = isCyrillic(question);
  const found = table().filter(({ ru, en }) => { const one = russian ? ru : en; one.lastIndex = 0; return one.test(question); });
  if (!found.length || found.length > 3) return [];
  const most = Math.min(2, Math.max(...found.map(({ pair }) => (russian ? pair.en : pair.ru).length)));
  const out: string[] = [];
  for (let n = 0; n < most; n++) {
    let said = question;
    for (const { pair, ru, en } of found) {
      const words = russian ? pair.en : pair.ru.map(russianWord).filter((one): one is string => one !== null);
      const word = words[n] ?? words[0];
      if (word) said = said.replace(russian ? ru : en, () => word);
    }
    if (said !== question) out.push(said);
  }
  return [...new Set(out)];
}
