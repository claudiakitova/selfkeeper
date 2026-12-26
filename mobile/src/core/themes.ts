// What people do for the love of it: instruments, crafts, sports, books, games, a language, a garden. Each theme has the
// words that tell of it in English and Russian, so a search, a note or a message can be counted for it (quiet.ts).
//
// The list is general and made for anyone. Not on it, on purpose: health and the body (a gym, a diet, yoga), money, work, love,
// children, beliefs, pets (they die), moving, alcohol. A person whose thing isn't here isn't told anything.
//
// How words are written: a word beginning ("sketch"), or with $ the whole word ("knitting$"); with + words that stand
// together ("board+game"), each whole but the last. `not`: words that make a line about something else ("ski" and
// "price hike"). tests/themes.test.ts tries them against ordinary sentences: a beginning that also starts an everyday
// word is a mistake ("футболк" is a T-shirt, "йогурт" isn't yoga, "хорошо" isn't a choir).
//
// The words are English and Russian. Somebody who starts to search in German about knitting writes "stricken", so for them
// a theme may only seem to stop: quiet.ts says nothing then, but for the few whose word is the same nearly `everywhere`.
//
// Phone-only.

import { thingsOf, type Mine } from './mine.ts';

export type Theme = {
  id: string;
  /** how a sentence begins: "The cello", "Board games" */
  name: string;
  /** "Board games have been quiet", "The cello has been quiet" */
  many?: true;
  words: string;
  not?: string;
  /** its word is the same in most languages: "cello", "tennis" */
  everywhere?: true;
};

export const THEMES: readonly Theme[] = [
  // music I make
  { id: 'cello', name: 'The cello', everywhere: true, words: 'cello$ cellos$ cellist violoncello виолончел' },
  { id: 'violin', name: 'The violin', words: 'violin$ violins$ violinist viola$ скрипк скрипач' },
  { id: 'guitar', name: 'The guitar', words: 'guitar гитар', not: 'hero$' },
  { id: 'piano', name: 'The piano', everywhere: true, words: 'piano$ pianos$ pianist пианино$ фортепиан рояль$ рояля$ рояле$ роялем$' },
  { id: 'drums', name: 'The drums', many: true, words: 'drums$ drummer drumming$ drumkit барабаны$ барабанах$ барабанщи', not: 'brake washing brakes' },
  { id: 'flute', name: 'The flute', words: 'flute$ flutist flautist флейт', not: 'champagne' },
  { id: 'saxophone', name: 'The saxophone', words: 'saxophon саксофон' },
  { id: 'accordion', name: 'The accordion', words: 'accordion аккордеон баян$ баяне$' },
  { id: 'ukulele', name: 'The ukulele', everywhere: true, words: 'ukulele укулеле' },
  { id: 'singing', name: 'Singing', words: 'choir$ choirs$ choral$ karaoke$ singing+lesson singing+class vocal+lesson voice+lesson хор$ хоре$ хора$ хоровой$ хоровое$ вокал$ вокала$ вокалу$ вокалом$ караоке$' },
  // things I make
  { id: 'pottery', name: 'Pottery', words: 'pottery$ potter\'s+wheel ceramics$ kiln$ kilns$ stoneware гончар керамика$ керамики$ керамику$ керамикой$ керамике$ глина$ глины$ глину$ глиной$', not: 'barn' },
  { id: 'knitting', name: 'Knitting', words: 'knitting$ knitter crochet yarn$ yarns$ вязани вязать$ вяжу$ связать+шарф связать+свитер пряжа$ пряжи$ пряжу$ крючком$ спицами$' },
  { id: 'sewing', name: 'Sewing', words: 'sewing$ sew$ sewed$ sewn$ quilting$ quilts$ шить$ шью$ шитье$ шитья$ выкройк швейн' },
  { id: 'embroidery', name: 'Embroidery', words: 'embroider cross+stitch вышивк вышива' },
  { id: 'wood', name: 'Woodworking', words: 'woodwork woodcarving woodturning carpentry$ wood+carving wood+turning столярн деревообработ резьба+по+дереву резьбу+по+дереву' },
  { id: 'drawing', name: 'Drawing and painting', many: true, words: 'drawing$ drawings$ sketchbook sketching$ sketches$ watercolor watercolour oil+painting oil+paints acrylic+paint life+drawing рисован рисую$ рисовать$ рисовал рисунк рисунок$ акварел гуаш скетч', not: 'technical prize curtains' },
  { id: 'lettering', name: 'Calligraphy', words: 'calligraph hand+lettering lettering$ каллиграф леттеринг' },
  { id: 'photography', name: 'Photography', words: 'photography$ darkroom$ film+camera camera+lens street+photo фотоаппарат фотопленк объектив+для пленочн+фото фотографировать$', not: 'wedding passport' },
  { id: 'printing', name: '3D printing', words: '3d+print 3d+printer 3d+принтер 3d+печат 3д+принтер 3д+печат filament$' },
  { id: 'electronics', name: 'Building electronics', words: 'arduino raspberry+pi soldering$ ардуино паяльник паять$' },
  { id: 'lego', name: 'Lego', everywhere: true, words: 'lego$ legos$ лего$' },
  // food
  { id: 'baking', name: 'Baking', words: 'baking$ sourdough$ bread+recipe cake+recipe cookie+recipe выпечк закваск испечь$ пеку$ испекл рецепт+торта рецепт+хлеба рецепт+пирога', not: 'soda powder' },
  { id: 'cooking', name: 'Cooking', words: 'recipe$ recipes$ cookbook cooking$ рецепт$ рецепты$ рецептов$ кулинар', not: 'врач$ врача$ лекарств аптек антибиот электронн рецептурн очки$ очков$ disaster' },
  // what grows, and what flies over it
  { id: 'garden', name: 'The garden', words: 'garden$ gardening$ gardener seedling flowerbed compost$ raised+bed raised+beds огород садоводств рассад грядк клумб', not: 'square$ beer botanical zoological kindergarten covent olive' },
  { id: 'houseplants', name: 'House plants', many: true, words: 'houseplant house+plant monstera succulent repotting$ repot$ комнатные+растен комнатных+растен монстер суккулент фикус' },
  { id: 'birds', name: 'Birdwatching', words: 'birding$ birdwatch bird+watching bird+feeder наблюдение+за+птиц кормушк бердвотчинг' },
  { id: 'stars', name: 'Astronomy', words: 'astronomy$ telescope stargazing$ meteor+shower астрономия$ астрономии$ астрономию$ телескоп звездопад метеорный+поток' },
  // sports, water, mountains
  { id: 'running', name: 'Running', words: 'jogging$ marathon$ marathons$ parkrun 10k+run running+shoes running+plan running+club пробежк полумарафон беговы бегаю$ марафон$ марафона$', not: 'movie netflix film series харри tv telethon желаний$ сериал' },
  { id: 'cycling', name: 'Cycling', words: 'cycling$ cyclist bikepacking$ road+bike gravel+bike mountain+bike bike+ride bike+route велопоход велопрогул велосипед веломаршрут' },
  { id: 'swimming', name: 'Swimming', words: 'swimming$ swam$ плавани плаваю$ плавать$ поплавать$', not: 'trunks suit' },
  { id: 'climbing', name: 'Climbing', words: 'bouldering$ climber$ climbers$ rock+climbing climbing+gym climbing+wall climbing+shoes скалолаз скалодром боулдеринг альпинизм альпинист' },
  { id: 'hiking', name: 'Hiking', words: 'hike$ hikes$ hiking$ hiked$ trekking$ в+поход$ в+походе$ поход+в+горы походы+в+горы треккинг', not: 'price prices rate rates fare tax rent магазин врачу' },
  { id: 'camping', name: 'Camping', everywhere: true, words: 'camping$ campsite campground sleeping+bag tent$ tents$ кемпинг палатка$ палатки$ палатку$ палатке$ палаткой$ спальник', not: 'oxygen' },
  { id: 'skiing', name: 'Skiing', words: 'ski$ skis$ skiing$ skied$ snowboard лыжи$ лыжах$ лыжный$ лыжная$ лыжня$ горнолыж сноуборд' },
  { id: 'skating', name: 'Skating', words: 'ice+skating ice+rink figure+skating skateboard skatepark roller+skat фигурное+катание на+коньках$ скейтборд роликах$' },
  { id: 'surfing', name: 'Surfing', words: 'surfing$ surfboard surf+camp surf+lesson серфинг серфер', not: 'web internet net channel channels couch crowd' },
  { id: 'sailing', name: 'Sailing', words: 'sailing$ sailboat regatta яхтинг парусн', not: 'plain smooth' },
  { id: 'kayaking', name: 'Kayaking', words: 'kayak paddleboard canoeing$ байдарк каяк сапборд' },
  { id: 'diving', name: 'Diving', words: 'scuba snorkel freediving$ diving+course дайвинг фридайвинг' },
  { id: 'tennis', name: 'Tennis', everywhere: true, words: 'tennis$ теннис$ теннисн', not: 'elbow' },
  { id: 'football', name: 'Football', words: 'football$ soccer$ футбол$ футбола$ футболе$ футболом$ футболу$ футбольн футболист' },
  { id: 'basketball', name: 'Basketball', everywhere: true, words: 'basketball баскетбол' },
  { id: 'volleyball', name: 'Volleyball', everywhere: true, words: 'volleyball волейбол' },
  { id: 'badminton', name: 'Badminton', everywhere: true, words: 'badminton бадминтон' },
  { id: 'hockey', name: 'Hockey', everywhere: true, words: 'hockey$ хоккей хоккеи' },
  { id: 'golf', name: 'Golf', everywhere: true, words: 'golf$ golfing$ играть+в+гольф', not: 'vw volkswagen gti' },
  { id: 'martial', name: 'Martial arts', everywhere: true, many: true, words: 'judo$ karate$ aikido$ taekwondo$ jiu+jitsu kickboxing$ martial+arts дзюдо$ карате$ каратэ$ айкидо$ тхэквондо$ кикбоксинг' },
  { id: 'riding', name: 'Horse riding', words: 'horse+riding horseback riding+lesson equestrian dressage$ верховая+езда верховой+езд верховую+езд конный+спорт конюшн' },
  { id: 'dancing', name: 'Dancing', words: 'dancing$ ballet$ tango$ ballroom$ lindy+hop dance+class dance+lesson dance+studio swing+dance танцы$ танцам$ танцами$ танцах$ танцую$ танцевать$ балет$ балета$ танго$' },
  { id: 'fishing', name: 'Fishing', words: 'fishing$ angling$ рыбалк спиннинг', not: 'compliments phishing' },
  // games
  { id: 'chess', name: 'Chess', words: 'chess$ шахмат' },
  { id: 'boardgames', name: 'Board games', many: true, words: 'board+game boardgame catan$ dungeons+and+dragons dnd$ настольные+игры настольную+игру настольных+игр настолки$ настолку$ настолка$' },
  { id: 'puzzles', name: 'Puzzles', many: true, words: 'jigsaw$ jigsaws$ sudoku$ crossword судоку$ кроссворд пазл' },
  { id: 'videogames', name: 'Video games', many: true, words: 'video+game videogame playstation$ nintendo$ xbox$ steam+deck minecraft$ видеоигр компьютерные+игры компьютерных+игр майнкрафт' },
  // to read, to see, to hear
  { id: 'books', name: 'Books', many: true, words: 'books$ novels$ audiobook book+club bookshop bookstore книга$ книги$ книгу$ книге$ книгой$ книг$ книжный$ книжного$ аудиокниг', not: 'accounting tax' },
  { id: 'poetry', name: 'Poetry', words: 'poetry$ poem$ poems$ стихи$ стихов$ стихотворен поэзи' },
  { id: 'writing', name: 'Writing stories', many: true, words: 'short+story short+stories creative+writing writing+workshop my+novel nanowrimo мой+роман мой+рассказ писательск' },
  { id: 'films', name: 'Films', many: true, words: 'movie$ movies$ cinema$ film+festival фильм$ фильма$ фильмы$ фильмов$ кинотеатр кинофестивал' },
  { id: 'theater', name: 'The theater', words: 'theatre$ theater$ opera$ operas$ театр$ театра$ театре$ театры$ спектакл оперу$', not: 'movie soap browser home операции$' },
  { id: 'museums', name: 'Museums', many: true, words: 'museum$ museums$ art+gallery exhibition$ exhibitions$ музей$ музея$ музее$ музеи$ музеев$ выставк' },
  { id: 'concerts', name: 'Concerts', many: true, words: 'concert$ concerts$ gig+tickets концерт$ концерта$ концерты$ концерте$ концертов$' },
  { id: 'vinyl', name: 'Vinyl records', many: true, words: 'vinyl$ turntable record+player record+store виниловые+пластинк виниловую+пластинк виниловых+пластин проигрыватель+пластин', not: 'floor flooring siding fence gloves' },
  { id: 'travel', name: 'Travel', words: 'flights$ itinerary$ things+to+do+in road+trip city+break travel+guide авиабилет путешестви путеводител что+посмотреть+в' },
];

/** Languages I may be learning. Not the ones someone needs to live where they moved: the words are those of a lesson. */
const LANGUAGES: [id: string, name: string, english: string, russian: string][] = [
  ['spanish', 'Spanish', 'spanish', 'испанск'], ['french', 'French', 'french', 'французск'], ['german', 'German', 'german', 'немецк'], ['italian', 'Italian', 'italian', 'итальянск'],
  ['portuguese', 'Portuguese', 'portuguese', 'португальск'], ['japanese', 'Japanese', 'japanese', 'японск'], ['korean', 'Korean', 'korean', 'корейск'], ['chinese', 'Chinese', 'chinese', 'китайск'],
  ['english', 'English', 'english', 'английск'], ['russian', 'Russian', 'russian', 'русск'], ['turkish', 'Turkish', 'turkish', 'турецк'], ['polish', 'Polish', 'polish', 'польск'], ['greek', 'Greek', 'greek', 'греческ'],
  ['arabic', 'Arabic', 'arabic', 'арабск'], ['swedish', 'Swedish', 'swedish', 'шведск'], ['dutch', 'Dutch', 'dutch', 'голландск'], ['czech', 'Czech', 'czech', 'чешск'], ['latin', 'Latin', 'latin', 'латынь$'],
];
const LESSON = 'grammar lesson class course tutor vocabulary verbs$ flashcards homework textbook podcast$ exercises'.split(' ');
const ENDS = ['ий', 'ого', 'ом', 'ому', 'им'];

const learning: Theme[] = LANGUAGES.map(([id, name, english, russian]) => ({
  id: `learning-${id}`,
  name: `Learning ${name}`,
  words: [
    ...LESSON.map((word) => `${english}+${word}`), ...['learn', 'learning', 'study', 'studying', 'practice'].map((word) => `${word}+${english}$`),
    ...(russian.endsWith('$') ? ['учить', 'уроки', 'учу'].map((word) => `${word}+${russian}`) : [
      ...['учить', 'учу', 'выучить', 'изучать', 'изучаю'].map((word) => `${word}+${russian}`), ...ENDS.flatMap((end) => ['язык', 'курс', 'урок', 'грамматик'].map((word) => `${russian}${end}+${word}`)),
      ...['уроки', 'урок', 'курсы', 'грамматика', 'репетитор'].map((word) => `${word}+${russian}`),
    ]),
  ].join(' '),
}));

export const ALL: readonly Theme[] = [...THEMES, ...learning];
const byId = new Map(ALL.map((theme) => [theme.id, theme]));
export const themeOf = (id: string): Theme | null => byId.get(id) ?? null;

const restOf = new WeakMap<Mine, Set<string>>();
/** Whether a line is about something I let rest (quiet.ts): then it doesn't come up by itself. It stays where it is, and in Ask. */
export function letRest(mine: Mine, text: string): boolean {
  let rest = restOf.get(mine);
  if (!rest) restOf.set(mine, (rest = new Set(thingsOf(mine, 'theme').flatMap(({ id, parts }) => (parts.done ? [id] : [])))));
  return rest.size > 0 && themesIn(text).some((id) => rest.has(id));
}
/** "the cello", "board games": a name inside a sentence. Names of languages and "3D" stay as they are. */
export const inSentence = ({ name }: Theme): string => (/^(?:The |[A-Z][a-z]+(?: |$))/u.test(name) && !name.startsWith('Lego') ? name[0].toLowerCase() + name.slice(1) : name);

// ---------- finding them in a line ----------

type Part = { word: string; whole: boolean };
type Rule = { theme: number; parts: Part[] };
/** By the first three letters of a rule's first word: a line's word looks at a few rules, not at all of them. */
let rules: Map<string, Rule[]> | null = null;
const nots: (Part[] | null)[] = [];

const partOf = (text: string): Part => (text.endsWith('$') ? { word: text.slice(0, -1), whole: true } : { word: text, whole: false });
const matches = (token: string, { word, whole }: Part): boolean => (whole ? token === word : token.startsWith(word));

function made(): Map<string, Rule[]> {
  if (rules) return rules;
  const out = new Map<string, Rule[]>();
  ALL.forEach((theme, at) => {
    for (const one of theme.words.split(/\s+/)) {
      const words = one.replace(/ё/gu, 'е').split('+');
      const parts = words.map((word, i) => (i < words.length - 1 ? { word: word.replace(/\$$/, ''), whole: true } : partOf(word)));
      const key = parts[0].word.slice(0, 3);
      out.set(key, [...(out.get(key) ?? []), { theme: at, parts }]);
    }
    nots[at] = theme.not ? theme.not.split(' ').map(partOf) : null;
  });
  return (rules = out);
}

const TOKEN = /[\p{L}\p{N}]+(?:['’]\p{L}+)?/gu;
const NONE: readonly string[] = [];

/** The themes a line is about, by their ids. */
export function themesIn(text: string): readonly string[] {
  const all = made();
  const tokens = text.toLowerCase().replace(/ё/gu, 'е').replace(/’/gu, "'").match(TOKEN);
  if (!tokens) return NONE;
  let found: Set<number> | null = null;
  for (let i = 0; i < tokens.length; i++) {
    const some = all.get(tokens[i].slice(0, 3));
    if (!some) continue;
    for (const { theme, parts } of some) {
      if (found?.has(theme) || i + parts.length > tokens.length || !parts.every((part, k) => matches(tokens[i + k], part))) continue;
      const no = nots[theme];
      if (no && tokens.some((token) => no.some((part) => matches(token, part)))) continue;
      (found ??= new Set()).add(theme);
    }
  }
  return found ? [...found].map((at) => ALL[at].id) : NONE;
}
