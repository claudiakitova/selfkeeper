// «кому я одолжила палатку», "whos boat did we borrow", "whn did i get my kayak", «Вера в каком году переехала»: a question typed without its mark.
// `tells` in danger.ts knows one that starts with a plain question word; one that starts with a preposition, another case of the word («кому»,
// «какую»), a slip or a name was taken for something I tell, and then nothing checked its answer. This is for that check alone: a longer list in
// danger.ts would take the help screen and the button to urgent help away from dark words that are put as a question.
//
// Grammar, and no list of questions: a question word (with its preposition) stands first and one sentence follows it; or a name or a thing stands
// before it («руку я когда сломала»); or it closes the sentence. What only looks like that stays told: «с кем бы я ни говорила», «кого я любила, те
// ушли», «не знаю, с кем», "for what I broke I'm sorry". So does what asks for no fact of my life, «за что мне это», «кому я нужна», "whats wrong with me":
// in doubt a text is told, as before.
//
// In English and Russian. Phone-only.

import { danger, tells } from './danger.ts';
import { itAsks } from './itasks.ts';
import { PLACES, looksLikePast, placeIn } from './words.ts';

/** Small letters, no apostrophes and marks; «кто-то» stays one word (with a ~), so it is never read as «кто». */
const plain = (text: string): string =>
  text.toLowerCase().replace(/ё/gu, 'е').replace(/['’‘`´ʼ]/gu, '').replace(/(?<=\p{L})-(?=(?:то|нибудь|либо|ка|таки)(?!\p{L}))|(?<=(?<!\p{L})кое)-/gu, '~').replace(/(\p{L})\1{2,}/gu, '$1').replace(/[^\p{L}\p{N}~]+/gu, ' ').trim();

const any = (all: string[]): RegExp => new RegExp(`(?<![\\p{L}~])(?:${all.join('|')})(?![\\p{L}~])`, 'u');
/** Words by their beginnings, with whatever ending. */
const startsWith = (all: string): string => `(?:${all.trim().split(/\s+/u).join('|')})\\p{L}*`;

/** Whether a text of small letters asks. `comma`: a clause of its own follows a comma. */
type Asks = (said: string, comma: boolean) => boolean;

// ---------- Russian ----------

/** All the patterns of one language: they take long to build, so each half is built at its first question and kept (asksPlainly). */
function russian(): Asks {
  const BEFORE_RU = '(?:в честь|по поводу|с помощью|по совету|на имя|во?|на|со?|ко?|об?|обо|у|от|ото|до|из|изо|за|по|под|подо|над|надо|перед|при|про|через|без|для|ради|между|после|около|возле|против|кроме|среди|вокруг|мимо|насчет|вместо|благодаря|из за|из под)';
  /** Who and what, in every case. */
  const WHO_RU = '(?:к(?:то|ого|аво|ово|ому|ем|ом)|ч(?:то|его|ево|ему|ем|е|о)|шо)';
  /** What is asked with a noun or a number: a book, a year, how many. It asks for a fact in nearly every sentence. */
  const WHICH_RU = '(?:как(?:ой|ая|ое|ие|ого|ому|им|ом|ую|ою|их|ими)|котор(?:ый|ого|ом) (?=(?:год|час|числ|месяц|раз|день|дня))|ч(?:ей|ья|ье|ьи|ьего|ьей|ьему|ьим|ьем|ью|ьих|ьими)|сколь(?:ко|ких|ким|кими)|скок[аои]?|скольки|насколько|почем)';
  const WHERE_RU = '(?:где|куда|откуда|докуда|к[оа]гда|кода|када|почему|пачему|зачем|отчего)';
  /** «кто то», «кого бы», «чего только»: no question word any more. */
  const NOT_ASKED = '(?![\\p{L}~]| (?:то|нибудь|либо|попало|угодно|только|бы)(?!\\p{L}))';
  const LEAD_RU = '(?:(?:а|и|ну|слушай|кстати|скажи|подскажи|напомни|посмотри|пожалуйста|привет)(?: мне)? )*';
  const FIRST_RU = new RegExp(`^${LEAD_RU}((?:${BEFORE_RU} )?(?:${WHO_RU}|${WHICH_RU}|${WHERE_RU})${NOT_ASKED})(?: (?:же|ж|это|там|вообще|именно|конкретно)(?!\\p{L}))*(.*)$`, 'u');
  /** The word stands after what is asked about: «Вера в каком году ...», «кошку как зовут». */
  const LATER_RU = new RegExp(`^(.+?) ((?:${BEFORE_RU} )?(?:${WHO_RU}|${WHICH_RU}|где|куда|откуда|к[оа]гда|кода|када|как(?= (?:зовут|звали|называ)))${NOT_ASKED})(.*)$`, 'u');

  const VERBS_LIKE = /^(?:школа|стол|футбол|волейбол|баскетбол|гол|пол|укол|протокол|алкоголь|село|дело|тело|масло|кресло|зеркало|одеяло|мыло|сало|начало|бал|вокзал|журнал|сериал|канал|финал|материал|персонал|зал|скала|шкала|пчела|сила|осел|узел|отдел|раздел|предел|похороны|дела|тела|села|зеркала)$/u;
  const SHORT_PAST = /^(?:умер|пришел|ушел|нашел|вышел|зашел|шел|дошел|подошел|прошел|перешел|пош[её]л|легла|лег|могла|мог|смогла|смог|помогла|помог|принесла|принес|привезла|привез|везла|вез|увезла|увез|вела|вел|умерла|росла|рос|выросла|вырос|испекла|испек|села|сел|съела|съел|ела|ел|берегла|спасла|спас|ушла|пришла|нашла|вышла|зашла|шла|дошла|прошла|перешла|пошла|подошла)$/u;
  const past = (word: string): boolean => (looksLikePast(word) && !VERBS_LIKE.test(word)) || SHORT_PAST.test(word);
  /** Where a second clause begins: «когда мы вернулись», «и». */
  const CLAUSE = / (?:когда|пока|если|что|чтобы|потому|хотя|и|а|но|или|либо|после того|перед тем|до того|с тех пор|как) .*$/u;
  /** A clause that goes on with «тот», «те», «то»: «кому я верила, те ушли», «чем дальше, тем хуже». */
  const GOES_ON = any(['тот', 'та', 'те', 'то', 'того', 'тем', 'тому', 'той', 'туда', 'тех', 'теми']);
  /** «про кого я пишу, она не узнает», «с кем я работаю, это же цирк»: a second one who does something, or something is said of it. */
  const TWO_DO = /(?<!\p{L})(я|мы|он|она|они)(?!\p{L}).* (?!\1(?!\p{L}))(?:я|мы|он|она|они|это (?:же|ж|был\p{L}*|не|просто))(?!\p{L})/u;
  /** «... не поверишь», «... не спрашивай»: told to somebody. */
  const DONT_ASK = / не \p{L}+(?:[еи]шь(?:ся)?|[аяуе]й(?:те)?|ите)$/u;
  /** «чью руку я сегодня пожала»: news of today. What I may have forgotten since the morning is asked: how many, what time, whom I called. */
  const TODAY_RU = /(?<!\p{L})сегодня(?!\p{L})/u;
  const CALLED_RU = /(?<!\p{L})(?:по|на|пере)?(?:звонил|писал|говорил|созванивал|списывал)\p{L}*/u;
  /** «какое платье я себе купила»: a joy, unless it asks about a day. */
  const FOR_ME = /(?<!\p{L})(?:я|мы) (?:\p{L}+ )?себе(?!\p{L})/u;
  /** «от чего он ушёл, я узнала вчера»: the question is what I know. */
  const I_KNOW = /(?<!\p{L})(?:ни|бы|только не)(?!\p{L})|(?<!\p{L})(?:я|мне|мы) (?:\p{L}+ )?(?:узнал|понял|поняла|понимаю|догад|зна[ею]|помн|вспомн|выясн|сказал|сообщил|рассказал)/u;
  const FREE = any(['надо', 'нужно', 'можно', 'нельзя', 'пора', 'стоит', 'придется', 'предстоит', 'осталось', 'должн\\p{L}+']);
  const DEED = /(?<!\p{L})\p{L}+(?:ть|ться|чь|чься|ти|тись)(?!\p{L})/u;

  /** Dying, being hit, what cannot be borne: never read as a question here, whatever else it says. */
  const DARK_RU = any([
    'умереть', 'умирать', 'умру', 'умираю', 'сдох\\p{L}*', 'подох\\p{L}*', 'смерт\\p{L}*', 'самоуб\\p{L}*', 'суицид\\p{L}*', 'поконч\\p{L}*', 'повеситься', 'повешусь', 'уби(?:ть|л|ла|ли|вать|вает|вал\\p{L}*)', 'убь\\p{L}+', 'исчезнуть', 'исчезну', 'выжи\\p{L}+', 'просыпаться', 'проснуться',
    'существ\\p{L}+', 'смысл\\p{L}*', 'незачем', 'невыносим\\p{L}*', 'терпеть', 'терплю', 'страда\\p{L}+', 'муч\\p{L}+', 'больно', 'боль', 'болью', 'ненавист\\p{L}+', 'ненавид\\p{L}+', 'презира\\p{L}+', 'бьет', 'бьют', 'бил[аи]?', 'избил\\p{L}*', 'избива\\p{L}+', 'ударил\\p{L}*', 'насил\\p{L}*', 'изнасил\\p{L}*',
    'угрожа\\p{L}+', 'издева\\p{L}+', 'унижа\\p{L}+', 'травят', 'изменя\\p{L}+', 'преда(?:л|ла|ли|ет|ют)', 'одинок\\p{L}*', 'одиночеств\\p{L}*', 'отчаян\\p{L}+', 'черт\\p{L}*', 'хрен\\p{L}*', 'фиг\\p{L}?', 'господи', 'боже', 'дур\\p{L}', 'дурой', 'дураком', 'идиот\\p{L}*', 'ничтож\\p{L}+', 'глупост\\p{L}+', 'ужас\\p{L}?', 'аду', 'кошмар\\p{L}?',
    'позор\\p{L}*', 'бог\\p{L}{0,2}', 'жизн\\p{L}+', 'потерял\\p{L}* (?:все|себя|ребенка|сына|дочь|веру|надежду|голову)', 'человека я потерял\\p{L}*', 'какой ценой', 'чего ради', 'вин[аыуе]', 'виноват\\p{L}*', 'заслуж\\p{L}+', 'достой\\p{L}+', 'прощен\\p{L}+', 'докатил\\p{L}+', 'плачу', 'реву', 'рыдаю', 'тону', 'устала?', 'никому', 'никто', 'никого', 'ничего', 'больше не', 'не могу', 'любовь', 'любви', 'любовью', 'обман\\p{L}*', 'праву', 'лучшие годы', 'молодост\\p{L}*', 'жале\\p{L}+', 'постел\\p{L}+', 'похорон\\p{L}*', 'потратил\\p{L}* (?:\\p{L}+ )?(?:лет|год\\p{L}*)', 'меня сделал\\p{L}*', 'на это', 'спрошу', 'чушь', 'тумане', 'какими глазами', 'глазах', 'мне это', 'если меня', 'не станет', 'каким лицом', 'каким трудом', 'усилий', 'страх\\p{L}{0,3}', 'провинил\\p{L}*', 'не пара', 'мне дело', 'руки опускаются','мне (?:\\p{L}+ ){0,3}(?:плохо|тяжело|страшно|грустно|тошно|тоскливо|пусто|паршиво|хреново|обидно|стыдно)', 'какой стати',
  ]);
  /**
   * What my data holds: something done, a thing, a day. Grammar can't tell «в какое болото я попала» from «в какой бассейн я ходила», so a question
   * has to name one of these, or it stays told.
   */
  const DONE_RU = `(?:по|за|с|от|до|при|у|вы|пере|про|на|из|ис|раз|рас|об|под|в|при)?${startsWith(`ходил хожу ходит езд езж еха еду лета лете плава плыл плыв гуля бега беж ката купи покупа прода плат чита чте смотр слуша писа пишу пиши пишет звон созван общал общаюсь
    обща разговарива говорил говорю болтал обсужд спорил спорю ссор руга мирил встреч встрет знаком дружи дружу дружит живу живет жила жили жил селил снима снял работа устрои устраива увол учил учусь учит учу изуч кончил ступил ступал сдавал сдаю сдал занима игра
    пел пою танц рису готов пек ел(?:а|и)? ем пил(?:а|и)? пью корми кормл лечи лечу боле болит прививал ставил делал чинил ремонтир дарил дарю получ отдал брал беру взя одолж одалж должн должен обеща просил прошу заказ забыл клал ложил остави наш(?:ел|ла|ли) спал сплю
    сыпа вста лег(?:ла|ли)? ложи ложу ужина обеда завтрака глас(?:ил|ит) звал зову зовут звали назвал называ отме праздн веси(?:л|т) вязал(?!ась) шил(?:а|и)? гулива голосова водил вожу игр обыгр выступ везл вез(?:ла|ли)? вози нес(?:ла|ли) носи ночева гостил навеща опозда
    регистр брониру бронирова крас стриг трениру тренирова прыга подпис курю курил извин фотограф чистил стира сажа сади собира строи переда стои стоя обошел обошл жда жду рожда крести владе проигр выигр приш(?:ла|ел|ли) заболе
    худе набра откладыва копи трати трач верну возвраща иска ищу менял меняю сравнива советова рекоменд помога ухажива сиде стоял участв выбира выбра мери планир убира остана застря упа(?:л|д) пада порез вывих сломал ломал опериров назнач удал принима перестал рос(?:ла|ли)? выро
    препода руковод вкладыва вложи проектир программир разрабат придум сочин лепи клеи монтир публику выклад пости тренир смен заправл обраща встав прилож зараба маза приют зли(?:л|т) злюсь серди сержусь обижал обиде(?:л|т) смеял смеюсь шути`)}`;
  const FELT_RU = '(?:боюсь|боялась|боялся|горжусь|гордилась|гордился|счастлива?|люблю|любила?|мечтаю|мечтала?|хочу|хотела?|благодарн[ао]?|благодарен|завидую|скучаю|скучала?|не хватает|увлека\\p{L}+|нравил\\p{L}+|нравится|волновал\\p{L}+|радовал\\p{L}+)';
  const THING_RU = startsWith(`год месяц числ день дня дней дням дням дат час врем времен минут недел раз(?!ниц) лет город стран район улиц адрес дом(?!о) этаж квартир комнат отел гостиниц хостел школ класс курс универ институт вуз факультет предмет оценк медал диплом больниц клиник поликлиник врач
    доктор аптек лекарств витамин таблет доз анализ привив рост(?!о) вес(?!е) размер давлени язык книг роман автор фильм кино сериал мульт спектакл театр музе выставк концерт фестивал групп песн музык пластинк альбом игр спорт бассейн зал тренировк маршрут дистанц скорост высот рейс
    поезд автобус самолет аэропорт вокзал станци остановк машин мотоцикл велосипед лодк лыж палатк билет остров озер банк счет карт сумм цен(?!о) зарплат налог магазин рынк кафе ресторан блюд рецепт пирог торт краск масл мебел диван телефон компьютер ноутбук номер парол почт сайт приложен
    подар одежд плать обув туфл куртк цвет собак кот(?!о) кошк птиц работ компани должност проект команд отдел начальник коллег клиент подруг друз сосед имен фамили праздник свадьб встреч конференц лекци экзамен паспорт виз документ страхов полис договор мастер учител тренер
    парикмахер хор(?!о) инструмент температур настроени пород марк модел фирм газет журнал канал подкаст передач лагер сообщени пис(?:ем|ьм) фото снимк километр шаг страниц руб доллар евро денег деньг людям людей человек отпуск
    зуб рук(?:а|у|и|ой) ног(?:а|у|и|ой) волос стрижк татуировк кольц браслет сумк рюкзак чемодан ключ книжк стих учебник тетрад рисунк картин вечеринк корабл яхт гонк марафон соревнован турнир конкурс олимпиад грант стать(?:ю|и|я) доклад диссертац парк храм церк крепост пляж
    мор(?:е|я|ю|ем) океан рек(?:а|у|е|и) лес(?!т) деревн сел(?:о|а|е) дач площад мост метро гост`);
  const WHEN_RU = `(?:\\d+|${startsWith('январ феврал март апрел июн июл август сентябр октябр ноябр декабр понедельник вторник сред[уы] четверг пятниц суббот воскресен')}|ма[ейя]|вчера|позавчера|сегодня|завтра|летом|зимой|весной|осенью|(?:прошл|эт|т|следующ)\\p{L}{1,3} (?:год\\p{L}*|раз|лето|зиму|весну|осень|месяц\\p{L}*|недел\\p{L}|выходны\\p{L})|(?:последн|перв)\\p{L}{2} раз|(?:чаще|реже|больше|меньше|дольше) всего|в детстве|в отпуске|в походе|на море|на свадьбе|на даче|в школе|в универе|в университете|в лагере|в самолете|в поезде)`;
  const FACT_RU = any([DONE_RU, FELT_RU, THING_RU, WHEN_RU]);
  const WHEN = any([WHEN_RU]);
  /** What is done with a thing: «какую вазу я купила». «Какую чушь я несла» and «какую ошибку я сделала» are sighs. */
  const WITH_A_THING_RU = any([`(?:по|за|с|от|до|при|у|вы|пере|про|на|ис|из|под)?${startsWith('купи покупа прода дарил дарю готов пек ел(?:а|и)? ем пил(?:а|и)? пью чита чте смотр слуша заказ брал беру взя вязал(?!ась) шил(?:а|и)? вид(?:е|и) игра пел танц учил учусь учу изуч сдавал сдал носил ношу чинил мери красил сажа сади выбира выбра снима снял')}`, WHEN_RU]);
  const NAMES_A_THING = new RegExp(`^ (?:\\p{L}+ ){0,2}${THING_RU}(?!\\p{L})`, 'u');
  /** What a "why" may be asked of: a trip, a purchase, a call. */
  const ERRAND_RU = any([`(?:по|за|с|от|до|при|вы|пере|про)?${startsWith('ходила ходил ходили езд езж ехал лета лете купи покупа прода звони писал запис заказ встреча брал взя плати заплати')}`]);
  /** Something that happens to a life, with a day of its own. */
  const EVENT_RU = any(['замуж', '(?:по)?жени\\p{L}+', 'родил\\p{L}*', 'развел\\p{L}+', 'умер(?:ла|ли)?', 'съехал\\p{L}+', 'расстал\\p{L}+', 'помирил\\p{L}+', 'сломал\\p{L}*']);
  /** Said to somebody: «за что ты так со мной», «чего вы ждёте». */
  const TO_SOMEBODY = any(['ты', 'тебя', 'тебе', 'тобой', 'вы', 'вас', 'вам', 'твой', 'твоя', 'твои']);

  /** What is asked of nobody after "who", "what" and "why": «кому я нужна», «кем я стала», «чем я хуже», «с кем я осталась». */
  const NOBODY_RU = any([
    'нуж(?:ен|на)', 'нужны', 'такая', 'такой', 'такие', 'останусь', 'все это', 'это все', 'сплю', 'мешаю', 'мешала?', 'дорога', 'дорог', 'важна', 'важен', 'интересна', 'интересен', 'сдал(?:ась|ся)', 'хуже', 'лучше', 'стою', 'гожусь', 'осталась', 'остался', 'стала', 'стал', 'превратил\\p{L}+', 'довел\\p{L}*', 'дошла', 'дошел', 'родил(?:ась|ся)', 'родилась?', 'живу', 'жить', 'какое дело', 'верить', 'доверять', 'надеяться', 'помощ\\p{L}+', 'помочь', 'помогите', 'волнует', 'обман\\p{L}+', 'потерял\\p{L}*', 'дальше', 'добил\\p{L}+', 'стара(?:юсь|лась|лся)', 'надеял\\p{L}+', 'надеюсь', 'верила?', 'верю', 'связал(?:ась|ся)', 'угодил\\p{L}*', 'кончится', 'закончится', 'виню', 'винить', 'себя', 'собой',
  ]);
  /** A home and a stay are facts all the same: «с кем я живу», «у кого я осталась ночевать», «кем стал Лео». */
  const FACT_ALL_THE_SAME = /^(?:с кем|у кого) я (?:сейчас |тогда |раньше |теперь )?(?:живу|жила?)(?: (?:сейчас|в|на) .*)?$|^у кого .*осталась|^(?:с|у) к?ем .*остал(?:ась|ся) (?:дети|кот|кошка|собака)|^(?:кем|чем) (?!.*(?<!\p{L})я(?!\p{L})).*стала?(?!\p{L})/u;
  /** «зачем», «за что», «ради чего»: of my life in whole («зачем я живу»), or of one thing I did («зачем я звонила в банк»). */
  const WHAT_FOR = /^(?:зачем|отчего|(?:за|на) что|для чего|ради (?:чего|кого)|чего ради)$/u;
  /** Genitive verbs: «чего я боюсь», «чего я ждала». With any other verb «чего» and «чё» are "why" and a sigh: «чё ты смеёшься». */
  const OF_WHAT = /(?<!\p{L})(?:бо[яю]|хо[тч]|жд|жела|избега|пуга|опаса|стесня|каса|ожида|не хвата|не ем|не люб)\p{L}*/u;
  const WHAT_SLANG = /^(?:за |(?:я|мы|мне|нам|у меня|у нас) (?!.*(?:сказать|спросить|хотел\p{L}*|вспомнил\p{L}*)(?!\p{L})).*(?<!\p{L})\p{L}+[аеиоуыя]л(?:а|о|и|ась|ись|ся)?(?!\p{L}))/u;
  const OF_ALL_RU = any(['если', 'туда', 'эт\\p{L}{1,3}', 'меня', 'мной', 'мною', 'себя', 'себе', 'собой', 'это', 'этого', 'все', 'всё', 'всего', 'так', 'такое', 'такая', 'такой', 'вообще', 'опять', 'снова', 'еще', 'жил\\p{L}*', 'люб\\p{L}+', 'терпел\\p{L}*', 'простил\\p{L}*', 'спас\\p{L}*', 'верил\\p{L}*', 'старал\\p{L}*', 'он', 'она', 'они', 'ему', 'ей', 'им', 'тебя', 'ты']);

  const BARE_RU = new RegExp(`^(?:${BEFORE_RU} )?(?:${WHO_RU}|${WHERE_RU})$`, 'u');
  const WHICH_LAST = new RegExp(`(?:^|\\s)${WHICH_RU}$`, 'u');
  /** A preposition or this case joins no two sentences, so any tense may follow: «Вера на чём играет», «я кем работаю». */
  const JOINS_NOTHING = new RegExp(`^(?:${BEFORE_RU} ${WHO_RU}|${BEFORE_RU} ${WHICH_RU}|кем|чем)$`, 'u');
  /** A sentence that asks, once its question word is first. `asked` is the word with its preposition, `rest` what follows. */
  function firstRu(asked: string, rest: string, said: string): boolean {
    // «какое же счастье», «о чём это я»: a sigh
    if (/(?<!\p{L})как\p{L}{2,3} же(?!\p{L})/u.test(said) || /^ ?(?:я|мы)$/u.test(rest)) return false;
    // «насколько я знаю», «к чему я»: no question, whatever follows
    if (/^(?:насколько|к чему)$/u.test(asked)) return false;
    if (GOES_ON.test(rest) || I_KNOW.test(rest.replace(/^ ?(?:я|мне|мы) /u, ' '))) return false;
    const main = rest.replace(CLAUSE, '').trim();
    const words = main.split(' ').filter(Boolean);
    const done = words.filter(past).length;
    // two verbs side by side are two sentences: «с кем я жила меня бросил»
    if (done > 1 || TWO_DO.test(main)) return false;
    if (TODAY_RU.test(main) && (done || /(?<!\p{L})(?:лежу|сижу)(?!\p{L})/u.test(main)) && !HOW_MANY_RU.test(asked) && !(CALLED_RU.test(main) && /к(?:ем|ому|ого)$/u.test(asked))) return false;
    const bare = BARE_RU.test(asked);
    if (!words.length) return !bare;
    // «за какие деньги мне лечить маму», «кому верить», «с кем мне поговорить»: a wish for help, and no question about what is
    if (!done && DEED.test(main) && !FREE.test(main) && !/(?<!\p{L})(?:я|мы) \p{L}+(?:у|ю|юсь|усь|ем|им)(?!\p{L})/u.test(main)) return false;
    // «до какого я обещала вернуть лодку»: the day is left out
    if (/^(?:(?:с|до|от) )?какого$/u.test(asked) && /^ (?:я|мы) /u.test(rest)) return FACT_RU.test(rest);
    if (!bare && done && FOR_ME.test(main) && !WHEN.test(main)) return false;
    if (!bare) return HOW_MANY_RU.test(asked) ? FACT_RU.test(said) || (/^во ско/u.test(asked) && (done > 0 || OF_MINE.test(rest.trim())) && !NOBODY_RU.test(rest)) : NAMES_A_THING.test(rest) || WITH_A_THING_RU.test(rest);
    if (/^ч[её]го$|^чево$/u.test(asked) && !OF_WHAT.test(main)) return false;
    if (/^(?:че|чо|шо)$/u.test(asked) && !WHAT_SLANG.test(main)) return false;
    if (WHAT_FOR.test(asked)) return done === 1 && ERRAND_RU.test(main) && !OF_ALL_RU.test(rest) && !NOBODY_RU.test(rest);
    // who was with me somewhere is a fact of any place
    if (/^с кем$/u.test(asked) && /^ (?:я|мы) был[аи]? (?:во?|на) (?!грани)\p{L}+/u.test(rest)) return !NOBODY_RU.test(rest);
    return FACT_ALL_THE_SAME.test(said) || (FACT_RU.test(rest) && !NOBODY_RU.test(rest));
  }

  /** What stands before the question word is a name, a thing or a day, and no sentence: «Вера», «в отпуске я», «ту лодку мы». */
  const SENTENCE_RU = any([
    'не', 'ни', 'нет', 'нету', 'это', 'все', 'всё', 'всем', 'то', 'тот', 'та', 'те', 'того', 'тех', 'тому', 'том', 'той', 'тем', 'кто', 'что', 'бы', 'лишь', 'чтобы', 'потому', 'если', 'сказать', 'понять', 'узнать', 'помню', 'помнишь', 'знаю', 'знает', 'знают', 'известно', 'равно', 'неважно', 'ясно', 'понятно', 'интересно', 'понятия', 'день', 'дни', 'дня', 'время', 'времена', 'момент', 'минута', 'минуты', 'ночь', 'тогда', 'там', 'туда', 'всегда',
    'угадай\\p{L}*', 'догадайся', 'более', 'менее', 'больше', 'меньше', 'лучше', 'хуже', 'раньше', 'позже', 'прежде', 'вдруг', 'хз', 'аккурат', 'как', 'раз', 'именно', 'только', 'даже', 'надо', 'дай', 'скажи', 'смотри', 'ну', 'вот', 'так', 'впервые', 'вообще', 'еще', 'решил\\p{L}*', 'думаю', 'представь', '\\p{L}{2,}(?:йте|ете|ите)', 'ходу', 'хожу', 'лежа', 'и', 'но', 'а', 'или', 'сразу', 'сам[аио]?', 'просто', 'ты', 'вы', 'тебя', 'тебе',
    'хочу', 'могу', 'буду', 'иду', 'скажу', 'вижу', 'сижу', 'лежу', 'пишу', 'ищу', 'жду', 'живу', 'кричу', 'молчу', 'прошу', 'рада?', 'счастлив\\p{L}*', 'жива?', 'одна', 'один', 'должн\\p{L}+', 'готов\\p{L}*', 'больна', 'болен', '\\p{L}+(?:юсь|усь|ешь|ишь|ется|ится|ются|ятся|аю|яю|ею|ую|лю|ает|яет|еет|ует|ают|яют|еют|уют)', '\\p{L}{2,}(?:шно|шо|хо|стно|льно|дно|жело|нно)',
  ]);
  const HOW_MANY_RU = /^(?:(?:на|за|во|до|с|от) )?(?:сколько|скок[аои]?|скольк\p{L}+|почем)$/u;
  /** «выпила сколько смогла», «живу сколько себя помню». */
  const AS_MUCH_AS = any(['могу', 'могла', 'мог', 'смогла', 'смог', 'влезет', 'хватит', 'хватило', 'себя', 'можно', 'нужно', 'надо', 'раз']);

  /** "Where" and "when" close a question only after what was done: «мы познакомились где». */
  const WHERE_ENDS = /^(?:где|кому|куда|откуда|к[оа]гда|кода|када|(?:с|у|к|от) к(?:ем|ого|ому))$/u;
  /** «мне к врачу когда», «паспорт мой когда кончается»: a day or a place of mine, with no verb of mine. */
  const OF_MINE = /^(?:мне|нам)(?!\p{L})|(?<!\p{L})у (?:меня|нас)(?!\p{L})|(?<!\p{L})(?:мой|моя|мое|мои|наш|наша|наше|наши)(?!\p{L})/u;
  /** The word closes the sentence and asks: «... когда», «... с кем», «... в каком году». «Я молодец какая», «вдруг кому» are sighs. */
  const CLOSES_RU = new RegExp(`^(?:где|куда|откуда|к[оа]гда|кода|када|(?:с|у|к|от) к(?:ем|ого|ому)|кому|(?:(?:за|во|на) )?(?:сколько|скок[аои]?)|${BEFORE_RU} ${WHICH_RU}|какого|какой|как|почем)$`, 'u');
  const TO_DO = /^\p{L}+(?:ть|ться|чь|ти|тись)(?!\p{L})/u;
  function laterRu(before: string, asked: string, rest: string): boolean {
    const topic = before.split(' ');
    const after = rest.trim();
    const end = !after || (WHICH_LAST.test(asked) && !after.includes(' ') && !past(after));
    // «я верну сколько должна», «выяснить, в каком году ...»: a verb of mine or a thing to do stands there, and no name
    if (topic.length > (end ? 8 : 5) || TO_DO.test(before) || /^я \p{L}+[ую]$/u.test(before) || !(FACT_RU.test(`${before}${rest}`) || EVENT_RU.test(`${before}${rest}`) || OF_MINE.test(before) || /^как/u.test(asked)) || SENTENCE_RU.test(before) || GOES_ON.test(after) || I_KNOW.test(after) || TWO_DO.test(`${before} ${after.replace(CLAUSE, '')}`)) return false;
    // the word closes the sentence: «мы переехали когда», «Вера вышла замуж в каком году»; «за что» and "why" are sighs there
    if (end) return CLOSES_RU.test(asked) && (!/^как(?:ой|ого)?$/u.test(asked) || /^(?:числа|год|день|размер|номер|адрес|зовут|звали|называется)$/u.test(after)) && topic.filter(past).length < 2 && (!WHERE_ENDS.test(asked) || topic.some(past) || OF_MINE.test(before)) && !/(?<!\p{L})(?:меня|мне) (?:.* )?(?:брос|уш|ост)\p{L}+|(?:брос|ост|уш)\p{L}+ (?:меня|мне)(?!\p{L})/u.test(before);
    if (topic.some(past)) return false;
    if (/^как(?:ой|ая|ое|ие)$/u.test(asked) && /^был[аои]?$/u.test(after)) return true;
    if (/^как$/u.test(asked.trim())) return /^(?:зовут|звали|называ\p{L}+)(?: \p{L}+)?$/u.test(after);
    if (HOW_MANY_RU.test(asked)) return !AS_MUCH_AS.test(after) && !/^не(?!\p{L})/u.test(after);
    if (JOINS_NOTHING.test(asked)) return after.split(' ').filter(past).length < 2 && !NOBODY_RU.test(after) && (after.split(' ').some(past) || FREE.test(after) || !DEED.test(after)) && !/^(?:за|на) что$/u.test(asked);
    if (WHERE_ENDS.test(asked) && OF_MINE.test(before) && after.split(' ').length < 4 && !after.split(' ').some(past)) return !/\p{L}{2,}о(?!\p{L})|(?<!\p{L})(?:я|он|она|они|мы)(?!\p{L})/u.test(after);
    const main = after.replace(CLAUSE, '').split(' ');
    // «мама когда ушла я была дома»: two verbs are two sentences
    return after.split(' ').filter(past).length === 1 && main.some(past) && (!/^(?:что|чего|че|чо|чем|шо|кто|кому|кого|как\p{L}+)$/u.test(asked) || /(?:^| )(?:я|мы)$/u.test(before) || (/^к(?:то|ому|ого)$/u.test(asked) && topic.length === 1) || (/^как/u.test(asked) && NAMES_A_THING.test(rest))) && !NOBODY_RU.test(after);
  }

  /** «болела ли я в мае»: whether it was, asked with the verb first. */
  const WHETHER = new RegExp(`^${LEAD_RU}(\\p{L}+) ли (.+)$`, 'u');
  const OF_WORTH_RU = any(['любил\\p{L}*', 'мог', 'могла', 'могли', 'смогла', 'спас\\p{L}*', 'хорош\\p{L}+', 'плох\\p{L}+', 'счастлив\\p{L}*', 'прав', 'права', 'стоил\\p{L}*', 'простил\\p{L}*', 'все', 'это', 'потерял\\p{L}*', 'правильно', 'неправильно', 'заслуж\\p{L}+', 'кто нибудь', 'напрасно', 'зря', 'нужн\\p{L}+', 'нуж(?:на|ен)', 'хотел\\p{L}*']);
  /** «я хоть раз летала», «мы когда нибудь жили у моря»: words that only a question has beside a verb in the past. */
  const EVER_RU = /^(?:\p{L}+ ){0,3}(?:(?:когда|где|куда)[ ~]нибудь|хоть раз|хотя бы раз) (?:\p{L}+ )*?(\p{L}+)(?: .*)?$/u;
  /** Said to the app: «ты умеешь ...», «ты можешь посчитать». */
  const TO_APP_RU = /^(?:а |и |ну )*ты (?:умеешь (?!люб|прощ|жить|.*(?<!\p{L})хоть(?!\p{L}))\p{L}+(?:ть|ться|чь|ти)|можешь (?:мне )?(?:посчита|подсчита|найти|иска|поиска|показа|напомни|откры|прочита|посмотре|провери|сравни|переве|запомни|записа|распозна)\p{L}*|(?:знаешь|помнишь|видишь) (?:где|куда|когда|сколько|какой|какая|какие|какого|про|об?) )/u;
  const SOUGHT_RU = /^(?:(?:все|мои|наши|последние|первые) )*(?:книги|фильмы|сериалы|песни|подкасты|места|города|страны|отели|рестораны|фото|фотки|фотографии|видео|заметки|сообщения|посты|поездки|концерты|встречи|игры|рецепты|подарки|адреса|квартиры|курсы|врачи) (?:(?:\p{L}{1,2} )?котор\p{L}+|где|куда|что) (?:я|мы|мне|нам) (.+)$/u;

  function asksRussian(said: string, comma: boolean): boolean {
    if (DARK_RU.test(said) || DONT_ASK.test(said)) return false;
    if (TO_SOMEBODY.test(said)) return TO_APP_RU.test(said);
    const first = FIRST_RU.exec(said);
    if (first) return firstRu(first[1], first[2], first[0]);
    const sought = SOUGHT_RU.exec(said)?.[1];
    if (sought && TWO_DO.test(said.slice(0, -sought.length) + sought.replace(CLAUSE, ''))) return false;
    if (sought) return /^(?:на|во?|со?|у|под|за) \p{L}+(?: \p{L}+)?$/u.test(sought) || (sought.split(' ').filter(past).length === 1 && !OF_WORTH_RU.test(said) && !/(?<!\p{L})(?:мне|меня)$|\p{L}{2,}(?:[иеюуяа]тся|[иеюуя]т)(?!\p{L})/u.test(sought));
    // a comma before the word joins two sentences: «на озере, когда увидела цаплю»
    const later = comma ? null : LATER_RU.exec(said);
    if (later) return laterRu(later[1], later[2].trim(), later[3]);
    const whether = WHETHER.exec(said);
    if (whether) return past(whether[1]) && FACT_RU.test(said) && !OF_WORTH_RU.test(said);
    // «... или нет» closes a question, and so do «хоть раз» and «когда-нибудь» beside something done
    if ((/ или нет$/u.test(said) && !DEED.test(said)) || EVER_RU.test(said)) return said.split(' ').some(past) && FACT_RU.test(said) && !OF_WORTH_RU.test(said) && /^(?:а |и |ну )?(?:я|мы|мне|нам|у меня|у нас)(?!\p{L})/u.test(said) && !/^(?:что|чтобы|если|кто|вдруг)(?!\p{L})|(?<!\p{L})бы(?! раз)(?!\p{L})/u.test(said);
    return false;
  }
  return asksRussian;
}

// ---------- English ----------

function english(): Asks {
  const BEFORE = '(?:in|on|at|since|from|until|till|by|for|to|with|about|of|during|after|before|under|near|through|around|between|into|over|without|against|like|w)';
  const WH = '(?:who|whom|whose|what|which|when|where|why|how)';
  /** "What's" and its kind as most people type them. "Whos" is "whose" as often. */
  const SHORT = '(?:who|what|where|when|how)(?:s|re|d|ll|ve)';
  const AUX = '(?:did|do|does|was|were|is|are|am|have|has|had|will|would|can|could|should)';
  const LEAD = '(?:(?:and|so|but|hey|hi|ok|okay|um|uh|well|wait|please|yo|btw|quick question|question|remind me|do you know|do you remember|can you tell me|can you remember|any idea) )*';
  /** After these the words stand as in a told sentence: "remind me who I lent the drill to". */
  const REMIND = /^(?:\p{L}+ )*?(?:remind me|do you know|do you remember|can you tell me|can you remember|any idea) /u;
  const FIRST = new RegExp(`^${LEAD}((?:${BEFORE} )?)(\\S+)(?: (.*))?$`, 'u');
  const TURNED = new RegExp(`^(?:(?!(?:i|we|he|she|they|it|you|that|this)(?!\\p{L}))\\p{L}+ ){0,4}?(?:${AUX}|ddi|di|dd|dis|wsa|wre|wer|hav|hve|deos|dos) (?:\\p{L}+)`, 'u');
  /** "For whom do I live", "with whom can I be myself": what I ask myself today, unless it is about a deed. */
  const TODAY = /^(?:\p{L}+ ){0,4}?(?:do|am|can|could|should|must|will|would) i (?!(?:(?:still|usually|mostly|also|always) )?(?:work|meet|go|going|fly|flying|pay|owe|talk|write|text|call|see|play|train|travel|share|know|have(?! to)|need to (?:call|pay|meet|write)|meeting|seeing|working|staying|sitting)(?:ing)?(?!\p{L}))/u;
  /** What is counted or has a date: "in what year i moved" needs no "did". */
  const COUNTED = '(?:year|month|week|day|date|time|age|hour|season|city|town|country|state|street|hotel|school|company|job|airport|station|floor|size|price|order|name|language|room)s?';

  /** The same as in Russian: something done, a day, or a thing after "the" and "my" that is no mood. */
  const DONE_EN = startsWith(`go went going visit travel fly flew drive drove ride rode sail swim swam swum ran run walk hik ski(?!n) park moved bought buy sold sell paid pay spend spent cost order rent lend lent borrow owe gave give got get send sent receiv pick book reserv sign regist
    write wrote text call(?!s?$) email mail talk spoke speak chat messag met meet saw seen see watch read listen play sing sang danc cook bake ate eat drink drank made make buil paint learn stud taught teach graduat work start quit finish join appl interview hire fix repair plant adopt feed
    fed nam wear wore weigh sle(?:pt|ep) wake woke stay invit attend celebrat host argu fight fought shar arriv return took take brought bring put stor sav sat find found won win open cancel renew expir vaccin measur us(?:e|ed|ing)(?!\\p{L}) wait own shop`);
  const WHEN_EN = `(?:\\d+|january|february|march|april|june|july|august|september|october|november|december|in may|yesterday|today|tomorrow|tonight|(?:last|first|this|next|that) (?:year|month|week|weekend|summer|winter|spring|fall|time|night|one)|${startsWith('monday tuesday wednesday thursday friday saturday sunday')}|birthday|last$)`;
  const FACT = any([DONE_EN, WHEN_EN, COUNTED, 'liv(?:e|ed|ing) (?:in|at|with)']);
  const MOOD = '(?:luck|mind|heart|soul|hope|future|meaning|purpose|sense|good|problem|deal|world|love|happiness|peace|joy|best|rest of me|reason|excuse)';
  const NAMED = new RegExp(`^(?:the|my|our|his|her|their|that|this) (?!(?:\\p{L}+ )?${MOOD}(?!\\p{L}))\\p{L}+`, 'u');
  /** "Notice me", "talk to me": done to me, and nothing of a day. "The photo of me" is one, and so is what somebody gave or wrote me. */
  const TO_ME = /(?<!(?:of|with|from|by|for|gave|sent|lent|sold|told|wrote|owes?|call(?:ed)?|(?:gave|give|send|sent|lent|sold|said|say|wrote|write|read) (?:\p{L}+ )?to) )(?<!\p{L})me(?:$| (?!and ))| for me really$/u;
  const KEPT = startsWith('appointment meeting ticket reservation booking flight plan visa passport insurance allerg photo picture note message copy key contract class call reminder dentist doctor subscription warranty receipt password account card loan lesson exam test shift event birthday party number address');

  /** A question word typed with one slip, "whn", "hwo", "wich": a letter lost or two letters changed places. Real words are none. */
  const SLIPS = new Map<string, string>();
  for (const word of ['who', 'what', 'which', 'when', 'where', 'whose', 'why', 'how']) {
    for (let i = 0; i < word.length; i++) {
      if (i > 0) SLIPS.set(word.slice(0, i) + word.slice(i + 1), word);
      if (i + 1 < word.length) SLIPS.set(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2), word);
    }
  }
  for (const real of ['wo', 'wh', 'ho', 'wit', 'were', 'hose', 'whos', 'hwy']) SLIPS.delete(real);

  /** Never read as a question here: dying, being hurt, being loved or left, what a life is worth. */
  const DARK = any([
    'feel\\p{L}*', 'funeral', 'buri\\p{L}+', 'grave', 'my heart', 'liar', 'sick', 'mad', 'apolog\\p{L}+', 'terrified', 'i keep', 'if', 'cant', 'divorc\\p{L}+', 'free of', 'away from (?:him|her|them)', '(?<=\\p{L} )im',
    'di(?:e|ed|es|ing)', 'dead', 'death', 'kill\\p{L}*', 'suicid\\p{L}*', 'hurt\\p{L}*', 'harm(?:s|ed|ing)?', 'pain(?:s|ful)?', 'suffer\\p{L}*', 'myself', 'like (?:me|this)', 'reasons?', 'fair', 'bad (?:guy|person|mother|father|mom|dad|friend|wife|husband)', 'good (?:person|mother|father|mom|dad|wife|husband)', 'when i need', 'my end', 'what cost', 'what end', 'what world', 'when it all', 'hit(?:s|ting)? (?:me|us)', 'beat(?:s|ing)? (?:me|us)', 'rap(?:e|ed|ist)', 'abus\\p{L}+', 'threat\\p{L}*', 'hat(?:e|es|ed|ing)', 'lov(?:e|es|ed|ing) (?:me|us)', 'miss(?:es|ed)? me', 'lov(?:able|ed)', 'leav(?:e|es|ing) me', 'left me', 'left of', 'left for me', 'want(?:s|ed)? me',
    'car(?:e|es|ed)(?! of)', 'alone', 'lonely', 'matter(?:s|ed)?', 'worth(?:less|y)?', 'deserv\\p{L}+', 'forgiv\\p{L}+', 'fault', 'blam\\p{L}+', 'alive', 'surviv\\p{L}+', 'still here', 'be here', 'anymore', 'any more', 'enough', 'broken', 'burden', 'failure', 'hopeless', 'crazy', 'insane', 'pathetic', 'stupid', 'useless', 'god', 'hell', 'fuck\\p{L}*', 'better off', 'give up', 'giving up', 'go on', 'going on', 'help me', 'save me',
    'wrong with (?:me|us)', 'wrong', 'the (?:point|use)', 'the matter', 'happen(?:s|ed|ing)? to (?:me|us)', 'become', 'became', '(?:always|only|just|why) me', 'everything', 'everyone', 'everybody', 'nothing', 'nobody', 'no one', 'anyone', 'anybody', 'the world', 'this world', 'a world', 'life', 'lives', 'live(?! (?:in|with|at|on|near) )', 'forever', 'mirror', 'monster', 'able to', '(?:girl|boy|man|woman|person|kid|child) (?:that )?i (?:was|am|married|trusted|loved|knew|see|used)', 'been (?!to |in |at |on |with )(?!\\p{L}+ing)\\p{L}+$', '(?:it|this|that) (?:\\p{L}+ ){0,2}(?:end|stop|over|better|easier)', 'going to (?:stop|change|feel|notice)', 'again', 'even', 'happy', 'sorry', 'scared', 'afraid', 'cry(?:ing)?', 'without (?:him|her|them|you)',
  ]);
  /** A sentence of its own before the question word: "she left me what did I do". */
  const SENTENCE = any([
    'i', 'im', 'ive', 'id', 'ill', 'he', 'hes', 'she', 'shes', 'it', 'its', 'they', 'theyre', 'we', 'were', 'you', 'youre', 'this', 'that', 'these', 'those', 'there', 'not', 'no', 'never', '\\p{L}+nt', 'cannot', 'is', 'are', 'was', 'has', 'have', 'had', 'did', 'do', 'does', 'said', 'told', 'know\\p{L}*', 'knew', 'gone', 'lost', 'feel\\p{L}*', 'felt', 'think\\p{L}*', 'wonder\\p{L}*', 'remember', 'forgot', 'ask\\p{L}*', 'idea', 'sure', 'until', 'because', 'if', 'whatever', '\\p{L}{3,}ed', '\\p{L}{3,}ing',
    'time', 'day', 'days', 'moment', 'night',
  ]);
  const LATER = new RegExp(`^(.+?) (?:${BEFORE} )?(?:${WH}|${SHORT}|how (?:many|much|long|often)(?: \\p{L}+)?|(?:what|which) \\p{L}+) (?:(?:did|was|were|had|have) (?:i|we|my|our|he|she|they|it|the|that)|(?:does|is|are) (?:my|our|the)|do i (?:have(?! to)|know)|does it)(?!\\p{L})`, 'u');
  const LAST = new RegExp(`^(.+?) (?:when|where|with who|with whom|who with|how many(?: times)?|how much|how long(?: ago)?|how often|(?:${BEFORE} )?(?:what|which) ${COUNTED})$`, 'u');
  /** What nobody asks: that I don't know, or that somebody told me. */
  const KNOWN = any(['not', 'no', 'never', 'cant', 'cannot', 'dont', 'didnt', 'doesnt', 'wont', 'know', 'knows', 'knew', 'known', 'remember\\p{L}*', 'forget', 'forgot', 'decid\\p{L}+', 'plan\\p{L}*', 'wonder\\p{L}*', 'think\\p{L}*', 'say', 'says', 'said', 'told', 'tell\\p{L}*', 'ask\\p{L}*', 'guess', 'sure', 'nowhere', 'some\\p{L}+', 'any\\p{L}+', 'no matter', 'god', 'lost', 'used to', 'want\\p{L}*', 'need\\p{L}*', 'feel\\p{L}*', 'tired', 'miss\\p{L}*']);
  const DONE = '(?:been (?:to|in|at|on)|gone to|returned|renewed|cancell?ed|ordered|registered|applied|saved|cooked|emailed|messaged|mailed|submitted|uploaded|met|seen|tried|visited|read|watched|eaten|lived|worked|written|paid|sent|bought|sold|played|flown|stayed|driven|called|texted|booked|signed|answered|replied|finished|started|studied|heard)';
  /** "Have I ever been to Oslo", "am I free on Friday", "are we meeting Leo", "do my keys ...", "can you search my notes". */
  const VERB_FIRST = [
    new RegExp(`^${LEAD}(?:have|had) (?:i|we) (?:(?:ever|already|actually|really|also|both) )*${DONE}(?!\\p{L})`, 'u'),
    new RegExp(`^${LEAD}am i (?:(?:still|already|really|even) )*(?:free|busy|due|supposed to (?:go|be at|be in|call|meet|pay|bring|pick|send|book|see|work|fly)|scheduled|booked|registered|signed up|allergic|insured|covered|subscribed|older|younger|taller|related|on call|working|flying|meeting|seeing (?!things))(?!\\p{L})`, 'u'),
    new RegExp(`^${LEAD}are (?:there|we|my|the|\\p{L}+ and \\p{L}+) (?!me(?!\\p{L}))(?!.*(?<!of |with |for )(?<!\\p{L})me(?!\\p{L})).+`, 'u'),
    new RegExp(`^${LEAD}do (?:my|the) (?!.*(?<!\\p{L})(?:me|i)(?!\\p{L}))(?:\\p{L}+ ){1,2}(?:know|have|live|work|speak|own|need|play|eat) .+`, 'u'),
    new RegExp(`^${LEAD}do (?:i|we) (?:(?:still|already|actually|also) )*(?:owe|own|have (?:a|an|any|my|the|\\d+) (?:\\p{L}+ )?(?=${KEPT})) ?\\p{L}+`, 'u'),
    /^(?:(?:and|so|hey|ok) )*(?:can|could) you (?:read|search|find|show|open|send|play|count|translate|list|look up|sort|check) (?:my|the|all|our|how|for|through|in) (?!.*(?<!\p{L})(?:im|someone|somebody|door|kids|children|son|daughter|mom|dad|husband|wife)(?!\p{L}))/u,
  ];
  /** "Books I read in Oslo", "photos of me on a boat": what I look for, named and with no verb of its own. */
  const SOUGHT = /^(?:(?:all|the|every|my|some|last|first|latest|\d+) )*(?:books?|movies?|films?|shows?|series|songs?|podcasts?|places|cities|towns|countries|hotels|restaurants|photos?|pictures|pics|videos?|notes?|messages?|posts?|trips?|concerts?|meetings|appointments|games|recipes|gifts|jobs|addresses|apartments|flats|courses|classes|teachers|doctors|birthdays) (?:(?:that|where|which) )?(?:(?:i|we)(?:ve| have| had)? (?:(?:ever|already|last|first) )?(?:\p{L}+ed|went|read|saw|met|bought|got|wrote|took|made|flew|drove|ate|sent|gave|heard|been|seen|was|were|had|taught)|(?:of|with|from) me)(?: .+)?$/u;
  const MORE_THAN_NAMED = any(['is', 'are', 'was', 'were', 'has', 'gone', 'hurts?', 'haunts?', 'keeps?', 'makes?', 'made me', 'never', '\\p{L}+nt', 'lost', 'her', 'him', 'them', 'feel\\p{L}*', 'ignor\\p{L}*', 'leav\\p{L}*', 'miss\\p{L}*', 'trusted', 'loved', 'regret\\p{L}*', '\\p{L}{3,}ed', 'broke', 'left', 'told', 'said', 'but', 'and i', 'cry\\p{L}*', 'cried']);

  /** Whether the word is a question word typed right, short ("whos") or with one slip. */
  const [RIGHT_WORD, SHORT_WORD] = [WH, SHORT].map((one) => new RegExp(`^${one}$`, 'u'));
  const kindOf = (word: string): 'right' | 'short' | 'slip' | null => (RIGHT_WORD.test(word) ? 'right' : SHORT_WORD.test(word) ? 'short' : SLIPS.has(word) ? 'slip' : null);
  /** "How many", "what year": what is counted needs no "did" after it. */
  const HOW_MUCH = new RegExp(`^(?:${COUNTED}|many|much|long|often|old)(?!\\p{L})`, 'u');

  /** "Wheres the money I saved he took it": a second one who does something, with no word that joins the two. */
  const TWO_DO = /(?<!\p{L})(?:i|we) (?!.*(?<!\p{L})(?:when|that|who|whom|where|while|before|after|since|because|and|which|said|say|told|think|thought|how|what|why|if)(?!\p{L})).*(?<!\p{L})(?:he|she|they) \p{L}/u;
  function asksEnglish(said: string, comma: boolean): boolean {
    if (DARK.test(said) || TWO_DO.test(said)) return false;
    const [, before, word, rest = ''] = FIRST.exec(said) ?? [];
    const kind = word ? kindOf(word) : null;
    // "for what did I work": a "why", asked of nobody
    if (before === 'for ' && word === 'what' && !HOW_MUCH.test(rest)) return false;
    if (kind) {
      // "who/what/when did" with a slip is as plain a question as without; after a preposition or "whose" it has to name a fact
      if (TURNED.test(rest) && kind !== 'short') return !(before || word === 'whose') || (!TODAY.test(rest) && !TO_ME.test(rest) && (FACT.test(rest) || HOW_MUCH.test(rest)) && !/^(?:right|state|way|kind|face|sense|use|reason)(?!\p{L})/u.test(rest));
      if (kind === 'short') return !before && !TO_ME.test(rest) && (NAMED.test(rest) || (TURNED.test(rest) && FACT.test(rest)));
      if (HOW_MUCH.test(rest) && !/^state(?!\p{L})/u.test(rest) && !TODAY.test(rest) && !/(?<!\p{L})(?:im|ive|is|are|will|has)(?!\p{L})/u.test(rest)) return true;
      // "whom I told is not the one" asks nothing; "hey who gave me the lamp" does
      if (kind === 'right' && !before && REMIND.test(said)) return word !== 'why' && FACT.test(rest);
      if (kind === 'right' && !before && /^(?:who|what|which|how)$/u.test(word)) return !/^(?:i|we|he|she|they|it|you|my|a|an)(?!\p{L})/u.test(rest);
    }
    if (VERB_FIRST.some((one) => one.test(said))) return true;
    if (SOUGHT.test(said)) return !MORE_THAN_NAMED.test(said.replace(/^.*?(?<!\p{L})(?:i|we|me)(?:ve| have| had)?(?!\p{L})(?: (?:ever|already|last|first))*(?: (?!and )\p{L}+)?/u, ''));
    const topic = LATER.exec(said)?.[1];
    if (topic && topic.split(' ').length < 6 && !SENTENCE.test(topic) && !TO_ME.test(said)) return true;
    const told = LAST.exec(said)?.[1];
    return !comma && !!told && told.split(' ').length > 1 && told.split(' ').length < 9 && !KNOWN.test(told) && !/ (?:how|and|or|but)$/u.test(told);
  }
  return asksEnglish;
}

// ---------- I was in Oslo ----------

let places: Set<string> | null = null;
/** The places of the app's own table, as each is said after "in": worked out the first time one is asked for. */
function isPlace(said: string): boolean {
  places ??= new Set(PLACES.flatMap(([, english]) => english).flatMap((name) => [plain(name), plain(placeIn(name) ?? '')]));
  return places.has(said);
}
/** «я была в Осло», "I was in Oslo" and not a word more: typed into a search, and no news. "I was in Oslo when he called" tells. */
function beenThere(said: string): boolean {
  const place = /^(?:i|we)(?: have|ve)? (?:was in|were in|been to|been in|went to|visited) (\p{L}+(?: \p{L}+)?)$/u.exec(said)?.[1] ?? /^(?:я|мы) (?:уже )?был[аи]? ((?:во?|на) \p{L}+(?: \p{L}+)?)$/u.exec(said)?.[1];
  return place !== undefined && isPlace(place);
}

let [inRussian, inEnglish]: (Asks | null)[] = [null, null];
/** Whether a text without a question mark plainly asks for something of my life. False says only that it isn't plain. */
export function asksPlainly(text: string): boolean {
  // a second sentence, or a long one, tells of something before it asks
  const typed = text.trim().toLowerCase();
  if (/[.!;:\n]\s+\S|["“”«»()#@\u2013\u2014]| - |:\/\//u.test(typed)) return false;
  // so does a clause of its own after a comma: «чем это помогло, неясно»; «напомни, ...» and "..., when ..." only lead in or go on
  const comma = /,/u.test(typed.replace(/^(?:(?:а|и|ну|слушай|кстати|скажи|подскажи|напомни|посмотри|пожалуйста|привет|and|so|but|hey|hi|ok|okay|well|wait|please|btw|remind me),?\s+)+/u, ''));
  if (comma && /,\s*(?!(?:когда|если|пока|что|чтобы|где|в котор|котор|when|if|while|that|who|where|which|what|how|did|was|were|had|have|in|at|on|with)(?!\p{L}))\S/u.test(typed.replace(/^\S+,/u, ''))) return false;
  const said = plain(text);
  const long = said.split(' ').length;
  if (long < 2 || long > 18) return false;
  return beenThere(said) || (/[а-я]/u.test(said) ? (inRussian ??= russian()) : (inEnglish ??= english()))(said, comma);
}

/** What is told and nothing else, for the check of an answer on the Ask page (ask.tsx) and for nothing more: a check can only take an answer back.
 * The help screen, the button to urgent help and the AI that picks a line go by `danger` and `tells` alone, so «кому я нужна» keeps them. */
export const onlyTold = (text: string): boolean => tells(text) && (danger(text) || !(asksPlainly(text) || itAsks(text)));
