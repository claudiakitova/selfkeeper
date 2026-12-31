// Questions about the app itself, the way people really ask them: "am I speaking with some fella or is this the computer talking", "bro can my
// roommate see the stuff I type in here", «а сын увидит что я тут пишу». theapp.ts knows the plain question from its first word to its last, and
// apptopic.ts a few topics; neither knows a greeting before it, a reason after it, or a word in between.
//
// So the question is cut in pieces, each is held against what people ask of an app, and it counts only when nearly every word of the piece
// belongs to such a question: "how can I get larger print in here" has none left over, "what can I ask my landlord about the rent" has two.
// What no such sentence fits is read by its words alone (LOOSELY), only where none is left over and nothing of my life was told or asked.
// "It" and "this" are the app only where nothing was told before them: after "They fixed my tooth", "do I have to pay for this" is the dentist.
//
// In English and Russian. Phone-only.

import { type About, sayOf } from './appsays.ts';
import type { Reply } from './lead.ts';
import { aboutTheApp, unreadIn } from './theapp.ts';
import { isCyrillic } from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;
const w = (words: string) => new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, 'u');
const only = (words: string) => new RegExp(`^(?:${words})$`, 'u');

// ---------- the words, written one way ----------

const SHORT: [RegExp, string][] = ([
  ['u|ya|yall', 'you'], ['ur', 'your'], ['r', 'are'], ['cuz|coz|cus|bc', 'because'], ['gonna', 'going to'], ['wanna', 'want to'], ['gotta', 'have to'], ['n', 'and'], ['msgs?|dms?|convos?', 'messages'], ['pics?', 'photos'], ['yr', 'year'], ['yrs', 'years'], ['pls|plz', 'please'], ['rn', 'right now'], ['thru', 'through'], ['smth|sth', 'something'], ['abt', 'about'], ['w', 'with'], ['idk', 'i do not know'],
  ['im', 'i am'], ['ive', 'i have'], ['youre', 'you are'], ['its', 'it is'], ['thats', 'that is'], ['theres', 'there is'], ['whats', 'what is'], ['whos', 'who is'], ['wheres', 'where is'], ['whered', 'where did'], ['hows', 'how is'], ['whys', 'why is'],
  ['isnt|aint', 'is not'], ['arent', 'are not'], ['dont', 'do not'], ['doesnt', 'does not'], ['didnt', 'did not'], ['cant|cannot', 'can not'], ['couldnt', 'could not'], ['wont', 'will not'], ['youll', 'you will'], ['itll', 'it will'],
  ['че|чо|шо', 'что'], ['чет|чета|чето', 'что то'], ['пж|плиз|пжлст', 'пожалуйста'], ['скок|скока', 'сколько'], ['ток', 'только'], ['прив|хай', 'привет'], ['чтоб', 'чтобы'], ['щас|ща', 'сейчас'], ['ваще|вобще', 'вообще'], ['прога|приложуха|приложенька', 'приложение'], ['прогу|приложуху', 'приложение'], ['эсэмэски|смски', 'сообщения'], ['тел', 'телефон'],
] as [string, string][]).map(([typed, right]) => [new RegExp(`(?<!\\p{L})(?:${typed})(?!\\p{L})`, 'gu'), right]);
const written = (text: string): string => {
  const plain = text.toLowerCase().replace(/ё/gu, 'е').replace(/['’‘`]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // "dont you know" is "do you not know"
  return SHORT.reduce((now, [typed, right]) => now.replace(typed, right), plain).replace(/\s+/gu, ' ').replace(/(?<!\p{L})(do|does|can|could|is|are|will) not (you|it|this|i|they|we)(?!\p{L})/gu, '$1 $2 not');
};

/** Words that only fill a question: "who the heck am I talking to", «ты кто вообще». */
const FILLS = /(?<!\p{L})(?:(?:the|in the) (?:heck|hell)|awfully|terribly|quite|pretty|kinda|exactly|actually|really|honestly|basically|literally|like|even|just|lol|bro|dude|ngl|tbh|please|pls|вообще|вообщем|короче|типа|блин|прям|пожалуйста|же|ну|а|еще|слушай|скажи|скажите|то(?=$))(?!\p{L}) ?/gu;
/** Where a question begins inside what was dictated without a stop. */
const BEGINS = /\s(?=(?:(?:and|so|but|or|now|а|и|но) )?(?:(?:is|are|am|do|does|can|could|will|would) (?:i|it|this|there|you|that|my|the|any|some)|(?:who|what|where|why|how|if|whether) (?:i|it|this|you|is|are|am|do|does|can|much|my|the)|можно|сколько|почему|где|куда|кто|как|если|что)(?!\p{L}))/u;
/** A sentence, and what a comma or the beginning of a question makes of it. */
const pieces = (sentence: string): string[] => {
  const all = [sentence, ...sentence.split(/[,:()"«»“”–-]+\s|\s[–-]\s/u)];
  const cut = [...all, ...all.filter((one) => one.split(/\s+/u).length > 9).flatMap((one) => one.split(BEGINS))].map(written);
  return cut.flatMap((one) => [one, one.replace(FILLS, '').trim()]).filter((one, i, list) => one && list.indexOf(one) === i);
};

// ---------- the words such questions are made of ----------

const COMMON = new Set((
  'wait look hold i me my mine myself we our us you your yours yourself it this that these those they them their a an the some any all every everything everybody everyone anything anyone anybody nothing something someone somebody nobody thing things stuff ' +
  'and or but if so when what who whom which where why how whether then than too also just only even ever never always still again now later here there in on at to from of for with without by about into out up down off over after before until through as ' +
  'is are am was were be been being do does did done can could will would shall should must may might have has had having get gets getting got go goes going gone make makes let need needs want wants wanted like know think guess mean please thanks thank ok okay well um uh hey hi hello oh sorry dear honey baby sweetie darling sir madam maam bro bruh dude man girl nah nope lol ngl tbh fr pls plz because since like really actually literally very much many more most less little bit lot kind sort way one ones other others another same else whole half part no not yes yeah instead rather able possible try say said tell ask asked question questions ' +
  'today tomorrow yesterday tonight morning evening night day days week month months monthly year years hour time times first last once anymore already yet right away suddenly started new old own real actual possible exactly ' +
  'app apps application program programme phone telephone cell iphone android tablet device machine gadget site website page screen selfkeeper ' +
  'yo umm hmm huh guys folks damn damned freaking fucking fuck hell heck crap dumb silly quick bit confused блять бля черт нафиг фиг капец чтобы чтоб я мне меня мной мой моя мое мои моего моей моих моим мою себя мы нас нам наш наша наши ты тебя тебе тобой твой твоя твои твоего твоих вы вас вам ваш ваши это этот эта эти этого этой этим этих то тот та те его ее их им он она они что чего чем кто кого кому кем как где куда откуда когда почему зачем сколько какой какая какие какую какое какого все всё всего всех вся весь всю всегда никто ничего никому никогда кое нибудь то либо ' +
  'и а но или если ли бы же ну да нет не ни в во на с со к ко у о об от до из за по под про для без при через над так тут там здесь сюда отсюда туда еще уже только даже тоже вообще сейчас потом теперь раньше опять снова просто очень прям типа короче блин слушай скажи скажите подскажи подскажите пожалуйста спасибо здравствуйте привет алло ало извините простите можно нельзя надо нужно могу можешь может могут можете хочу хочет хотел хотела буду будет будут будешь есть быть был была было были знаю понимаю думаю интересно вдруг вот вон ведь хоть раз лет год года месяц день дня вчера сегодня завтра час мной сам сама самой самому один одна ' +
  'приложение приложения приложении приложению приложением программа программе программу программы телефон телефона телефоне телефону телефоном айфон айфоне айфона андроид андроиде экран экране экрана сайт страница').split(' '));
const DATA = 'chats?|messages?|texts?|conversations?|threads?|posts?|stories|photos?|pictures|snaps?|data|history|contacts|calendar|emails?|whats ?app|instagram|insta|ig|telegram|tg|facebook|fb|messenger|snapchat|tiktok|twitter|signal|spotify|imessages?';
const DATA_RU = 'чат\\p{L}*|переписк\\p{L}*|сообщени\\p{L}+|смс|фот\\p{L}+|данны\\p{L}+|пост(?:ы|ов)|истори\\p{L}+|вацап\\p{L}*|ватсап\\p{L}*|вотсап\\p{L}*|инст\\p{L}*|телег\\p{L}*|тг|фейсбук\\p{L}*|тикток\\p{L}*';
const KIN = 'mom|mum|mama|dad|papa|husband|wife|son|daughter|kids?|children|parents|sister|brother|boyfriend|girlfriend|bf|gf|partner|friends?|roommate|boss|family|grandma|grandson|granddaughter|neighbou?rs?|police|government|company|strangers|people';
const KIN_RU = 'мам\\p{L}+|пап\\p{L}+|муж\\p{L}*|жен\\p{L}+|сын\\p{L}*|доч\\p{L}+|дет\\p{L}+|родител\\p{L}+|сестр\\p{L}+|брат\\p{L}*|парен\\p{L}+|девушк\\p{L}+|друз\\p{L}+|подруг\\p{L}*|сосед\\p{L}*|начальник\\p{L}*|внук\\p{L}*|внучк\\p{L}+|чужи\\p{L}+|посторонн\\p{L}+|люди|другие';
const THE_APP = '(?:you|it|this|that|(?:this|the|your) (?:\\p{L}+ )?(?:app|application|program|programme|thing|machine|gadget|site|website|page|service|bot)|selfkeeper)';
/** What I type into Ask. */
const TYPED = '(?:what|whatever|the (?:stuff|things?|questions?)|things|stuff|everything|anything)(?: that)? i (?:am )?(?:ask|type|write|say|put|enter|tell|search|look up|asking|typing|writing|saying)(?!\\p{L})|(?:what|whatever|the (?:stuff|things?)|things|stuff|everything|anything)(?: that)? i (?:have )?(?:asked|typed|wrote|written|said|put|told)(?= (?:you|to you|here|in here|on here|in this|into this|in the app|down here)(?!\\p{L})| ?$)|(?:my|the|these|our) (?:questions|answers|talks?|conversations?)(?!\\p{L})|(?:this|it|all this|everything|anything|these|them|any of (?:it|this|that))(?: (?:in )?here)?$';
const TYPED_RU = '(?:что|то что|все что|чего) я (?:\\p{L}+ ){0,2}(?:пишу|спрашиваю|печатаю|говорю|ищу|ввожу|набираю|спрошу|напишу|скажу|спрашивала?|спросила?|писала?|написала?|печатала?|говорила?)(?!\\p{L})|(?:мои|эти|наши) (?:вопросы|ответы|разговоры)|наш(?:у|а) (?:переписк|бесед)\\p{L}+|(?:это|все это|все)$';

type Topic = {
  /** what is said: a sentence of its own (appsays.ts), or the plain question theapp.ts answers */
  say: About | [en: string, ru: string];
  en: RegExp; ru: RegExp; not?: RegExp;
  /** the words that belong to it, beside those of any such question */
  own?: RegExp;
  /** how many other words it may have: a name, a slip */
  spare?: number;
  /** its own words say that it is the app, so no "you" or "here" is needed */
  self?: true;
};
const TOPICS: Topic[] = [
  {
    say: 'invents', self: true,
    en: w('(?:do|are|is|did|does|can|could) (?:you|it|this|that|the app|this app) (?:\\p{L}+ ){0,3}?(?:mak(?:e|ing)(?: \\p{L}+){0,2}? up|made up|hallucinat\\p{L}+|invent(?:s|ing)?|guessing|accurate|reliable)(?: (?:stuff|things|answers|it|this|that|or|not|true|real|all))*$|how (?:accurate|reliable|sure) (?:are|is) (?:your answers|the answers|what you say)(?!\\p{L})'),
    ru: w('(?:ты|приложение|это|оно) (?:\\p{L}+ ){0,2}?(?:придумываешь|придумывает|выдумываешь|выдумывает|сочиняешь|сочиняет|не врешь|не обманываешь|выдумано|придумано|фантазируешь)(?: (?:или|правда|ответы|все|это|сам|не|нет))*$|насколько (?:ты |это |твои )(?:\\p{L}+ )?(?:точн\\p{L}+|верн\\p{L}+|надежн\\p{L}+)(?: ответы)?$'),
    not: w('he|she|they|story|он|она|история'), own: w('mak(?:e|ing)|made|hallucinat\\p{L}+|invent\\p{L}*|guessing|accurate|reliable|sure|true|answers?|придум\\p{L}+|выдум\\p{L}+|сочин\\p{L}+|фантаз\\p{L}+|врешь|обманываешь|правда|ответы|насколько|точн\\p{L}+|верн\\p{L}+|надежн\\p{L}+'),
  },
  {
    say: 'pictures', self: true,
    en: w('(?:can|could|do|does|will) (?:you|it|this app|the app) (?:\\p{L}+ ){0,2}?(?:see|look at|look into|look in|recogni[sz]e|know|tell|understand|find)(?: \\p{L}+){0,4}? (?:photos?|pictures?|faces?)(?: (?:here|too|also|or not|or (?:just|only)(?: \\p{L}+){0,2}))?$'),
    ru: w('(?:ты |приложение |оно )?(?:видишь|видит|смотришь|смотрит|узнаешь|узнает|распознаешь|распознает|понимаешь|понимает)(?: \\p{L}+){0,3}? (?:на |мои )?(?:фот\\p{L}+|лиц\\p{L}+|картинк\\p{L}+)(?: (?:или|нет|тоже))*$'),
    not: w('did|why|all|not|deleted|почему|все|не|удал\\p{L}+'), own: w('texts|messages|see|look|recogni[sz]e|tell|understand|find|photos?|pictures?|faces?|inside|вид\\p{L}+|смотр\\p{L}+|узнае\\p{L}+|распозна\\p{L}+|понимае\\p{L}+|фот\\p{L}+|лиц\\p{L}+|картинк\\p{L}+|изображено'),
  },
  {
    say: ['where can i get it', 'можно установить приложение на телефон'], self: true, spare: 1,
    en: w(`(?:can|could|may|how can|how does|how do) (?:my )?(?:${KIN}|he|she|they|others|somebody else|someone else|other people) (?:\\p{L}+ ){0,2}?(?:use|have|get|download|install) (?:this|it|you|one|the app|this app|selfkeeper)(?!\\p{L})`),
    ru: w(`(?:может|могут|можно) (?:\\p{L}+ )?(?:${KIN_RU}) (?:\\p{L}+ ){0,2}?(?:поставить|установить|скачать|пользоваться|сделать)(?: (?:это|такое|себе|приложение|его|тоже|этим))+(?!\\p{L})`),
    not: w('did|was|my (?:data|chats|life)|with me'), own: w(`${KIN}|${KIN_RU}|he|she|his|her|him|use|using|download|install|поставить|установить|скачать|пользоваться|такое|себе`),
  },
  {
    say: 'phones', self: true,
    en: w('(?:on|between|across|with) (?:\\p{L}+ ){0,2}?(?:two|2|both|my other|another|several|all my|a second|my second) (?:\\p{L}+ )?(?:phones?|devices?|iphones?|tablets?)(?!\\p{L})|(?:do|does|can|will) (?:you|it|this|the app|this app) (?:\\p{L}+ )?sync (?:between|across|with)(?!\\p{L})'),
    ru: w('на (?:двух|обоих|нескольких|втором|другом|всех) (?:\\p{L}+ )?(?:телефон\\p{L}*|устройств\\p{L}*|айфон\\p{L}*)|синхронизир\\p{L}+'),
    not: w('did|was|were|had|был[аои]?|instagram|telegram|google'), own: w('two|both|between|across|several|second|devices?|phones|ipad|sync|use|run|работает|двух|обоих|нескольких|втором|другом|устройств\\p{L}*|телефон\\p{L}+|айфон\\p{L}*|айпад\\p{L}*|синхронизир\\p{L}+|пользоваться|иметь|держать'),
  },
  {
    say: ['can you remind me', 'можешь напоминать'], self: true,
    en: w('(?:can|could|will|do) (?:you|it|this app|the app) (?:\\p{L}+ ){0,2}?(?:remind me|send me reminders|give me reminders)(?: (?:about|of|to do))?(?: (?:stuff|things|something|anything|appointments|birthdays|my))*$'),
    ru: w('(?:ты )?(?:напоминать|напоминаешь|напомнить) (?:\\p{L}+ )?(?:умеешь|можешь|будешь)$|(?:умеешь|можешь|будешь) (?:\\p{L}+ )?напоминать(?: (?:мне|о чем нибудь|про дела|о делах))*$'),
    own: w('remind|reminders|send|give|about|appointments|birthdays|напомина\\p{L}+|напомнить|умеешь|дела\\p{L}*'),
  },
  {
    say: ['how do i delete this app', 'как удалить приложение'], self: true,
    en: w('how (?:do|can) i (?:\\p{L}+ )?(?:delete|remove|uninstall|get rid of) (?:this|the|your) (?:app|application|program|thing)$'), ru: w('(?:как )?(?:мне )?(?:удалить|снести|стереть) (?:это |ваше |твое )?(?:приложение|программу)(?: (?:как|с телефона))?$'),
    not: w('если|когда|if'), own: w('delete|remove|uninstall|rid|удалить|снести|стереть|ваше|твое|телефона|программу'),
  },
  {
    say: 'nobody', spare: 1, self: true,
    en: w([
      '(?:is|are) (?:there|this|it|you|that) (?:\\p{L}+ ){0,2}?(?:a |an |any |some )?(?:(?:real|live|living|actual|human|breathing) )*(?:person|human(?: being)?|people|man|woman|lady|guy|fella|operator|robot|bot|machine|computer|recording|somebody|someone|anybody|anyone)(?=$| (?:talking|there|here|writing|answering|typing|reading|behind|on the|in there|in here|in this|or|at|home|listening|who (?:answers|reads|writes))(?!\\p{L}))',
      '(?:is|are) (?:anybody|anyone|somebody|someone) (?:there|here|home|in there|in here|listening|reading|at the other|on the)(?!\\p{L})',
      '(?:am i|i am|are we) (?:\\p{L}+ )?(?:talking|speaking|writing|typing|chatting|texting) (?:to|with) (?:(?:a|an|the|some|any|real|live|actual|human|just) )*(?:person|human(?: being)?|people|man|woman|lady|guy|fella|robot|bot|machine|computer|somebody|someone|anybody|anyone|recording)',
      '^(?:can|could|may) i (?:just )?(?:talk|speak) (?:to|with) you$|am i (?:\\p{L}+ )?(?:talking|speaking|writing) (?:to|with) you or(?!\\p{L})', '(?:who|whom|what) (?:am i|is this i am|is it i am|are we) (?:\\p{L}+ )?(?:talking|speaking|writing|typing|chatting|texting) (?:to|with)(?: (?:here|now|right now|exactly))?$', '(?:hello|hi|hey) (?:who|what) (?:is|are) (?:this|there|you|that)$', '^who is (?:answering|this answering|on the other end)(?: (?:me|here|this))*$',
    ].join('|')),
    ru: w([
      '(?:тут|здесь|там|это|вы|ты|со мной|мне|есть) (?:(?:есть|вообще|кто то|кто нибудь|живой|живые|настоящ\\p{L}+|реальн\\p{L}+|хоть|какой то|просто) )*(?:человек|люди|робот|бот|машина|программа|компьютер|оператор|автоответчик)(?=$| (?:мне |тут |здесь )?(?:отвечает|пишет|тут|здесь|там|или|говорит|сидит|разговаривает)(?!\\p{L}))',
      '^(?:\\p{L}+ )?(?:тут|здесь|там) (?:вообще |хоть )?(?:есть )?(?:кто|кто нибудь|кто то)(?: (?:живой|есть))*$', '^(?:эй |ау |алло |але )?есть (?:тут |здесь |там )?(?:кто|кто нибудь|кто то)(?: (?:живой|тут|здесь|там|дома))*$',
      '(?:я )?с кем я? ?(?:сейчас |тут |здесь |вообще )*(?:разговариваю|говорю|переписываюсь)(?: (?:сейчас|тут|здесь|вообще))*$', '^(?:алло|ало|але|эй|ау|здравствуйте|привет)(?: (?:алло|кто|ты|вы|это|там|тут|здесь|есть|такой|такая|кто нибудь|слышно|слышите|меня))+$',
      '^(?:я )?куда (?:это )?(?:я )?(?:попала?|пишу|звоню|дозвонил\\p{L}+)(?: (?:тут|сейчас))?$', '^кто (?:это )?(?:мне )?(?:тут|здесь|там|со мной)(?: (?:мне|со мной|вообще))* (?:отвечает|пишет|говорит|сидит|разговаривает)$',
    ].join('|')),
    not: w('for me|like me|scam|calling me|called|звонил\\p{L}*|photo|picture|на фото|на видео'), own: w('person|human|being|people|woman|lady|guy|fella|operator|robot|bot|computer|recording|live|living|breathing|talking|speaking|writing|typing|chatting|texting|answering|reading|listening|behind|end|home|answers|человек|люди|робот|бот|машина|компьютер|оператор|автоответчик|живой|живые|настоящ\\p{L}+|реальн\\p{L}+|отвечает|пишет|говорит|сидит|разговарива\\p{L}+|говорю|переписываюсь|попала?|пишу|звоню|дозвонил\\p{L}+|эй|ау|але|слышно|слышите|такой|такая|дома|хоть|этой|стороне'),
  },
  {
    say: 'listens', self: true,
    en: w('(?:are you|is it|is this|do you|does it|does this|is the app|does the app) (?:\\p{L}+ ){0,3}(?:listening|listen|recording|record|eavesdrop\\p{L}*)(?: (?:to|on))? ?(?:me|us|my voice|what i say|everything|all the time|always|now)?$|(?:listening|recording) (?:to )?(?:me|us) (?:all the time|right now|now|always|24 7)|^can (?:you|it) hear me(?: (?:now|there|ok|well))?$'),
    ru: w('(?:ты |вы )?меня (?:слышишь|слышите|слышно)$|(?:ты|вы|приложение|оно|он|телефон) (?:\\p{L}+ ){0,3}(?:подслушива\\p{L}+|прослушива\\p{L}+|слушаешь|слушает|записываешь|записывает) ?(?:меня|нас|мой голос|разговоры|все время|постоянно)?$|меня (?:тут |здесь )?(?:подслушивают|прослушивают|слушают|записывают)'),
    not: w('music|song|book|note|музык\\p{L}+|песн\\p{L}+'), own: w('hear|слыш\\p{L}+|listen\\p{L}*|record\\p{L}*|voice|time|secretly|eavesdrop\\p{L}*|подслушива\\p{L}+|прослушива\\p{L}+|слушае\\p{L}+|записывае\\p{L}+|голос|разговоры|время|постоянно|тайно'),
  },
  {
    say: ['who can see this', 'кто это видит'], self: true,
    en: w(`who (?:else |all )?(?:(?:can|could|will|is|gets to|actually|really) ){0,2}(?:see|sees|seeing|read|reads|reading|look at|know|knows|access|view)(?: (?:at|about|to))? (?:\\p{L}+ )?(?:${TYPED})`),
    ru: w(`кто (?:еще )?(?:\\p{L}+ )?(?:видит|увидит|читает|прочитает|прочтет|может (?:видеть|увидеть|читать|прочитать|прочесть)) (?:\\p{L}+ )?(?:${TYPED_RU})`),
    not: w('did|was|were|had|book|blog|post'), own: w('see|sees|seeing|read|reads|reading|look|know|knows|access|view|type|typing|write|writing|say|saying|put|search|enter|typed|wrote|written|told|answers?|talk|conversations?|вид\\p{L}+|увид\\p{L}+|чита\\p{L}+|прочит\\p{L}+|прочт\\p{L}+|прочесть|пишу|спрашива\\p{L}+|печата\\p{L}+|говор\\p{L}+|ищу|спро\\p{L}+|писала?|написала?|вопросы|ответы'),
  },
  {
    say: 'seen', spare: 1, self: true,
    en: w([
      // "I don't believe I will see it" asks nothing
      `(?<!(?:i|we|you|they|he|she|it) )(?:can|could|does|do|will|would|is|are|if|whether|anybody|anyone|somebody|someone) (?!i |we )(?:\\p{L}+ ){1,5}?(?:see|sees|read|reads|look at|know|find out|hear|check|access|view|spy on|get)(?: (?:about|into|at|to))? (?:\\p{L}+ ){0,2}?(?:${TYPED})`,
      `(?:do|will|would|are) you (?:\\p{L}+ )?(?:tell|telling|report|reporting|show|showing|repeat|snitch|rat)(?: on me)?(?: to)? ?(?:(?:any|some|every)(?:body|one)|people|others|(?:my )?(?:${KIN})|him|her|them|$)`, '(?:is|does|will) (?:this|it|that|everything) (?:\\p{L}+ )?(?:between (?:us|you and me)|get back to \\p{L}+)',
    ].join('|')),
    ru: w([
      `(?:видит|увидит|видят|увидят|читает|читают|прочитает|прочитают|прочтет|прочесть|прочитать|читать|видеть|увидеть|посмотреть|узнает|узнают|узнать|видно|покажешь|покажет|расскажешь) (?:\\p{L}+ ){0,2}?(?:${TYPED_RU})`, `(?:${TYPED_RU.replace('|(?:это|все это|все)$', '')}) (?:\\p{L}+ ){0,2}?(?:видит|увидит|видят|увидят|читает|читают|прочитает|прочитают|прочтет|узнает|узнают|видно)`,
      'все читает что я (?:тут |здесь |сюда )?\\p{L}+', `(?:ты|вы) (?:\\p{L}+ ){0,2}не (?:скажешь|расскажешь|покажешь|сдашь)|никому (?:\\p{L}+ ){0,2}не (?:скажешь|расскажешь|покажешь)|(?:это )?(?:останется )?между нами$`,
    ].join('|')),
    not: w('i (?:do not|can not|can|do) (?:see|read|find)|(?:can|could|do|would|should|did|will) i(?! \\p{L}+ (?:see|read))|you (?:not )?(?:\\p{L}+ )?(?:know|see|read|hear|find out)|did|was|were|had|видел\\p{L}*|читал[аи]?|ты (?:видишь|читаешь)|я (?:вижу|читаю)'), own: w(`${KIN}|her|his|him|she|he|company|see|sees|read|reads|look|find|hear|check|access|view|spy|report\\p{L}*|show\\p{L}*|snitch|repeat|between|back|private|secret|type|typing|write|writing|say|saying|put|search|enter|typed|wrote|written|told|answers?|talk|conversations?|${KIN_RU}|вид\\p{L}+|увид\\p{L}+|чита\\p{L}+|прочит\\p{L}+|прочт\\p{L}+|прочесть|посмотреть|узна\\p{L}+|покаж\\p{L}+|расскаж\\p{L}+|скажешь|пишу|спрашива\\p{L}+|печата\\p{L}+|говор\\p{L}+|ищу|спро\\p{L}+|писала?|написала?|вопросы|ответы|между|нами|останется`),
  },
  {
    say: ['is my data private', 'мои данные в безопасности'],
    en: w([
      '(?:is|are|does|do) (?:\\p{L}+ ){1,4}?(?:go|going|end up|land|sit|sitting|live|kept) (?:\\p{L}+ ){0,3}?(?:servers?|cloud|internet|web)(?!\\p{L})', '(?:leaves?|leaving|get off|gets off|goes outside) (?:my|this|the) (?:phone|device|iphone)$', '(?:is|are|does|do|will|gets?|being|get) (?:\\p{L}+ ){0,8}?(?:transmitted|transmit|sent|send|shared|share|uploaded|upload|leaked|leak|sold|sell|hacked|stored|passed on|collected)(?!\\p{L})', '(?:safe|ok|okay|secure) (?:for me )?to (?:put|type|write|keep|tell|enter|share|store|use|add|give)(?: \\p{L}+){0,5}? (?:here|in here|you|this|on here|in this|it)', '(?:can|should|how can|why should) i (?:\\p{L}+ )?trust (?:this app|the app|this thing|selfkeeper|you with)', '(?:you|this|this app|this thing|it) (?:\\p{L}+ )?(?:a scam|a virus|legit|spyware|malware|trustworthy)(?!\\p{L})',
    ].join('|')),
    ru: w('(?:улета\\p{L}+|уходят|уходит|отправля\\p{L}+|переда\\p{L}+|попада\\p{L}+|сливае\\p{L}+|хранятся|хранится|утек\\p{L}+|утеч\\p{L}+) (?:\\p{L}+ ){0,4}?(?:сервер\\p{L}*|облак\\p{L}+|интернет\\p{L}*|третьим|кому то|кому нибудь|куда то|чужим|компани\\p{L}+)|(?:можно|стоит) (?:ли )?(?:этому приложению|приложению) (?:доверять|верить)|(?:можно |могу )?(?:тебе |вам )?(?:можно )?(?:доверять|доверить|рассказать|рассказывать|писать) (?:\\p{L}+ )?(?:личн\\p{L}+|секрет\\p{L}*|тайн\\p{L}+|парол\\p{L}+)$|(?:безопасно|не опасно) (?:ли )?(?:\\p{L}+ ){0,2}(?:сюда|здесь|тут|тебе)(?: (?:писать|хранить|загружать|добавлять|вводить|рассказывать))?|(?:это |ты )(?:\\p{L}+ )?(?:мошенник\\p{L}*|развод|вирус)$'),
    not: w('did|was|were|who|to send|how do i|how can i|кто|кому (?:я|мне)|email|letter|money|parcel|package|письмо|посылк\\p{L}+|деньги'), own: w(`${DATA}|${DATA_RU}|leaves?|leaving|transmit\\p{L}*|sent|send|shared?|upload\\p{L}*|leak\\p{L}*|sold|sell|hacked|stored?|passed|collected|third|part(?:y|ies)|servers?|cloud|internet|anywhere|somewhere|outside|compan(?:y|ies)|enter|type|write|safe|secure|put|keep|trust|scam|virus|legit|spyware|malware|trustworthy|passwords?|bank|private|personal|information|info|улета\\p{L}+|уход\\p{L}+|отправля\\p{L}+|переда\\p{L}+|попада\\p{L}+|сливае\\p{L}+|хран\\p{L}+|сервер\\p{L}*|облак\\p{L}+|интернет\\p{L}*|третьим|лицам|чужим|компани\\p{L}+|доверять|верить|безопасно|опасно|писать|загружать|добавлять|вводить|рассказывать|пишу|спрашиваю|мошенник\\p{L}*|развод|вирус|парол\\p{L}+|личн\\p{L}+|секрет\\p{L}*|тайн\\p{L}+|доверить|рассказать|going|land|sit|sitting|web|работаешь|офлайн|оффлайн`),
  },
  {
    say: ['is it free', 'это бесплатно'], self: true,
    en: w([
      `(?:how much|what) (?:does|do|is|will|would|are) ${THE_APP}(?: \\p{L}+){0,2}? ?(?:cost|costing|charge|run me|the price|going to cost)|^(?:so |and )?how much (?:are |do |will |is |would )?(?:they|you|this|it) (?:\\p{L}+ ){0,3}?(?:charge|charging|cost|take|bill)(?: (?:me|us|people|for|this|it|you|the app|thing|here|a month|per month))*$|^(?:so |and )?(?:how much|what) (?:does|do|is|will) (?:it|this|you)(?: (?:a|per|each|every|for the))?(?: (?:month|year))?(?: cost)?$|^how much (?:is|for) (?:it|this|the app|this app)$`,
      '^(?:so |and )?how much (?:is it |per |for |a |each )?(?:a |per |each )?(?:month|year|week)$', '^what is the (?:catch|price|cost|fee)$', '(?:is there|do you have|are there) (?:\\p{L}+ ){0,2}?(?:paid (?:tier|version|plan|part|features?)|premium|limits?|limit|paywall)(?!\\p{L})',
      `(?:does|do|will|would|is|are) ${THE_APP} (?:\\p{L}+ ){0,2}?(?:cost|charge|bill|(?:free|paid|for free)(?=$| (?:or|to use|forever|for (?:me|ever|good|everyone)|app|version))|cost me)(?!\\p{L})`, '(?:do|will|must|should|would|if|am) i (?:have to |need to |ever |going to |still |get |be |supposed to )*(?:pay|charged|billed|a bill|billing)(?: (?:anything|money|something|extra))?(?: (?:for|to use) (?:this|it|you|here|the app|this app|this thing|using this|using it|using you))?(?: (?:later|now|monthly|every month|each month|a month|by the month|one day|in the end|afterwards))?$',
      '(?:is|are) there (?:a |any |some )?(?:monthly |hidden |extra |yearly )?(?:charges?|fees?|costs?|subscription|bill|catch|payment|price)(?=$| (?:for|to|after|later|every|each|a|per|on|with|here))', `(?:${THE_APP}|they)(?: \\p{L}+){0,3}? (?:charge|take|bill|taking|charging|want)(?: \\p{L}+){0,3}? (?:cards?|bank|money|account|credit card|card number)(?!\\p{L})`,
    ].join('|')),
    ru: w([
      'сколько (?:\\p{L}+ ){0,4}?(?:стоит|стоишь|стоите|снимут|спишут|снимете|спишете|платить|берете|берешь|берут|снимешь|спишешь|стоить|надо платить)(?!\\p{L})', '(?:это|тут|здесь|приложение|программа|ты|все) (?:\\p{L}+ )?(?:платн\\p{L}+|бесплатн\\p{L}+)', '(?:надо|нужно|придется|должна|должен|буду) (?:ли )?(?:\\p{L}+ ){0,3}?платить|платить (?:\\p{L}+ )?(?:надо|нужно|придется)(?: (?:будет|потом|за это))*$', '(?:деньги|денег|деньгу|карт\\p{L}+) (?:\\p{L}+ ){0,2}?(?:снимут|спишут|снимете|спишете|снимаете|списываете|берете|берут|возьмете|просите|попросят|снимает|спишет|списывают|снимают)(?!\\p{L})', '(?:снимут|спишут|снимете|спишете|снимаете|списываете|берете|возьмете|попросят|снимает|спишет|спишешь|снимешь) (?:\\p{L}+ ){0,3}?(?:деньги|денег|карт\\p{L}+|плату)', '(?:какая|есть) (?:тут |здесь )?(?:цена|абонентка|абонплата|подписка|оплата)(?!\\p{L})',
    ].join('|')),
    not: w('did|was|were|had|стоил\\p{L}*|сняли|списали|платил\\p{L}*|сто\\p{L}+ (?:\\p{L}+ )?(?:телефон|айфон|планшет)|(?:телефон|айфон|планшет) сто\\p{L}+'), own: w('tier|plan|premium|features?|limits?|limit|paywall|number|trial|cost|costs|costing|charge|charges|charged|charging|bill|billed|bills|free|paid|pay|payment|price|money|cards?|bank|account|credit|fees?|subscription|catch|hidden|extra|take|taking|using|use|run|per|each|end|стоит\\p{L}*|стоишь|стоить|сним\\p{L}+|спиш\\p{L}+|списыва\\p{L}+|плат\\p{L}+|бесплатн\\p{L}+|бер\\p{L}+|возьм\\p{L}+|прос\\p{L}+|попрос\\p{L}+|деньги|денег|карт\\p{L}+|цена|абон\\p{L}+|подписка|оплата|придется|должна|должен|пользование|пользоваться'),
  },
  {
    say: 'removed', self: true,
    en: w('(?:delete|remove|uninstall|get rid of|take off|deleting|removing|uninstalling) (?:\\p{L}+ )?(?:app|application|program|selfkeeper)(?!\\p{L})(?=.* (?:lose|lost|gone|go|disappear|happens|stay|deleted|keep|still|back|left|erased?)(?!\\p{L}))|(?:lose|lost|gone|go|disappear|happens|stay|deleted|keep|still|left|erased?)(?!\\p{L}).* (?:delete|remove|uninstall|get rid of|take off) (?:\\p{L}+ )?(?:app|application|program|selfkeeper)'),
    ru: w('(?:если|когда|после того как) (?:\\p{L}+ ){0,2}?(?:удалить|удалю|снести|снесу|стереть|сотру|убрать) (?:\\p{L}+ )?(?:приложение|программу|selfkeeper|тебя)|(?:если|когда) (?:приложение|программу|selfkeeper) (?:удалить|удалю|снести|снесу|стереть|сотру)'),
    not: w('did|was|were|i deleted|other app|how do i|how can i|как'), own: w(`${DATA}|${DATA_RU}|delet\\p{L}+|remov\\p{L}+|uninstall\\p{L}*|take|rid|lose|lost|disappear|happens?|happen|stay|keep|back|left|erased?|if|удал\\p{L}+|снес\\p{L}+|стер\\p{L}+|сотр\\p{L}+|убрать|останут\\p{L}+|останет\\p{L}+|пропад\\p{L}+|исчезн\\p{L}+|потеря\\p{L}+|заметк\\p{L}+|записи|если`),
  },
  {
    say: 'lost', spare: 2, self: true,
    en: w([
      '(?:if|when|once|in case|suppose|say|what if|what happens when)(?!\\p{L})(?=.* (?:phones?|telephone|cell|iphone|device|tablet)(?!\\p{L}))(?=.* (?:lose|loses|break|breaks|broke|drop|drops|dropped|steals?|stolen|dies|die|smash|crack|cracks|falls?|fell|drowns?|water|sink|toilet|steps? on|stepped on|runs? over|burns?|resets?|wiped?|get a new|replace|upgrade)(?!\\p{L})).* (?:gone|lost|lose|disappears?|vanish\\p{L}*|erased?|deleted|safe|survives?|still|back|remain|keep|happens|happen|kept|saved)(?!\\p{L})',
      '^(?:\\p{L}+ )?(?:what (?:if|happens (?:if|when))|and if) (?:\\p{L}+ ){0,3}?(?:phone|telephone|cell|iphone|device) (?:\\p{L}+ ){0,2}?(?:breaks?|dies|falls|drowns|is (?:stolen|lost|broken)|gets (?:stolen|lost|broken|wet))', '(?:gone|lost|lose|disappears?|vanish\\p{L}*|erased?|deleted|safe|survives?|keep)(?!\\p{L}).* (?:if|when|once) (?:\\p{L}+ ){0,3}?(?:phones?|telephone|cell|iphone|device) ?(?:\\p{L}+ ){0,2}?(?:breaks?|dies|falls?|drowns?|stolen|lost|broken|drops?|gone|dead)',
    ].join('|')),
    ru: w([
      '(?:если|вдруг|когда|а что)(?!\\p{L})(?=.* (?:телефон\\p{L}*|айфон\\p{L}*|трубк\\p{L}+|мобильн\\p{L}+))(?=.* (?:потеря\\p{L}+|слома\\p{L}+|разоб\\p{L}+|упад\\p{L}+|утон\\p{L}+|утоп\\p{L}+|украд\\p{L}+|сдохнет|умрет|урон\\p{L}+|сгор\\p{L}+|накроется|поменя\\p{L}+|сменю|куплю|стащат|сопрут)(?!\\p{L})).* (?:пропад\\p{L}+|исчезн\\p{L}+|потеря\\p{L}+|удал\\p{L}+|сохран\\p{L}+|остан\\p{L}+|все|всему|будет|верну\\p{L}+)(?!\\p{L})',
      '(?:телефон|айфон)(?: \\p{L}+){0,4} если(?=.* (?:пропад\\p{L}+|исчезн\\p{L}+|потеря\\p{L}+|сохран\\p{L}+|остан\\p{L}+))', '(?:пропад\\p{L}+|исчезн\\p{L}+|потеря\\p{L}+|сохран\\p{L}+|остан\\p{L}+)(?!\\p{L}).* если (?:\\p{L}+ ){0,3}?(?:телефон|айфон|трубк)\\p{L}*',
    ].join('|')),
    not: w('did|was|were|where|who|found|contacts? of|(?:his|her|their|moms|dads|wifes|husbands|sons|daughters|sisters|brothers) (?:phone|iphone)|где|кто|потерял[аи]?(?! (?:если|вдруг))|потеряли'), own: w('phones?|lose|loses|lost|break|breaks|broke|broken|drop|drops|dropped|steals?|stolen|dies|die|dead|smash|cracks?|falls?|fell|drowns?|water|sink|toilet|pool|river|lake|sea|steps?|runs?|burns?|resets?|wiped?|replace|upgrade|vanish\\p{L}*|disappears?|erased?|deleted|safe|survives?|remain|keep|kept|happens?|suppose|case|works|saved?|back|notes|data|wet|потеря\\p{L}+|слома\\p{L}+|разоб\\p{L}+|упад\\p{L}+|утон\\p{L}+|утоп\\p{L}+|украд\\p{L}+|сдохнет|умрет|урон\\p{L}+|уронил\\p{L}*|сгор\\p{L}+|накроется|поменя\\p{L}+|сменю|куплю|стащат|сопрут|пропад\\p{L}+|исчезн\\p{L}+|удал\\p{L}+|сохран\\p{L}+|остан\\p{L}+|верну\\p{L}+|вод\\p{L}+|рек\\p{L}+|унитаз\\p{L}*|ванн\\p{L}+|записи|заметк\\p{L}+|данны\\p{L}+|трубк\\p{L}+|новый|другой'),
  },
  {
    say: 'letters', self: true,
    en: w([
      '(?:make|making|get|have|want|need|turn|put|set)(?: \\p{L}+){0,3}? (?:letters|letter|writing|print|text|texts|font|fonts|words|type|lettering|characters|screen|it|this|everything) (?:\\p{L}+ ){0,2}?(?:bigger|larger|big|large|huge|smaller)(?!\\p{L})', '(?:bigger|larger) (?:letters|writing|print|text|font|fonts|words|type|lettering|size)(?=$| (?:please|here|in|on|for))', '(?:increase|enlarge|change|adjust|zoom|magnify|enhance)(?: \\p{L}+){0,3}? (?:letters|writing|print|text size|font|font size|size|words|lettering)(?!\\p{L})', '(?:how|can|could)(?: \\p{L}+){1,3} zoom in',
      '(?:letters|writing|print|text|font|fonts|words|type|lettering|screen|everything)(?: \\p{L}+){0,4}? (?:is|are|so|too|very|really|way) (?:\\p{L}+ ){0,2}?(?:small|tiny|little)(?!\\p{L})', '(?:can not|hard to|trouble|barely|hardly|difficult to)(?: \\p{L}+){0,2}? (?:read|see|reading|seeing)(?: \\p{L}+){0,2}? (?:letters|writing|print|text|font|screen|lettering)(?!\\p{L})',
    ].join('|')),
    ru: w('(?:букв\\p{L}+|шрифт\\p{L}*|текст\\p{L}*|надпис\\p{L}+)(?: \\p{L}+){0,4}? (?:крупнее|покрупнее|больше|побольше|увелич\\p{L}+|мелк\\p{L}+|маленьк\\p{L}+|крупн\\p{L}+|не вижу|не видно|не разобрать)|(?:крупнее|покрупнее|побольше|увелич\\p{L}+|мелк\\p{L}+|маленьк\\p{L}+|крупн\\p{L}+)(?: \\p{L}+){0,3}? (?:букв\\p{L}+|шрифт\\p{L}*|текст\\p{L}*|надпис\\p{L}+)|(?:тут|здесь|все|так|слишком|очень) (?:\\p{L}+ )?мелко'),
    not: w('did|was|were|who|sign|email|letter from|кто|письм\\p{L}+|вывеск\\p{L}+|был[аои]?'), own: w('letters?|writing|print|text|texts|font|fonts|words|type|lettering|characters|size|bigger|larger|big|large|huge|smaller|small|tiny|little|zoom|enlarge|increase|change|adjust|magnify|turn|put|set|read|see|reading|seeing|hard|trouble|barely|hardly|difficult|eyes|eyesight|glasses|blind|букв\\p{L}+|шрифт\\p{L}*|текст\\p{L}*|надпис\\p{L}+|крупнее|покрупнее|больше|побольше|увелич\\p{L}+|мелк\\p{L}+|маленьк\\p{L}+|крупн\\p{L}+|слишком|вижу|видно|разобрать|глаз\\p{L}*|очк\\p{L}+|плохо|сделать|сделай|поменять|изменить|размер|читать|прочитать'),
  },
  {
    say: 'aloud', self: true,
    en: w('(?:can|could|will|would|do|does) (?:you|it|this|the app|this app)(?: \\p{L}+){0,2}? (?:(?:read|say|speak|talk)(?: \\p{L}+){0,4}? (?:out loud|aloud|back to me|with a voice|back)|read(?: \\p{L}+){0,4}? to me)$|read(?: (?:it|this|that|them|answers|the answers?|everything))+ (?:out loud|aloud|to me)$'),
    ru: w('(?:вслух|голосом)(?: \\p{L}+){0,2}? (?:читать|читаешь|читает|прочитать|прочитаешь|отвечать|отвечаешь|говорить|говоришь|ответить|озвучить)(?: (?:умеешь|можешь|может))?$|(?:читаешь|прочитай|прочитать|читать|отвечаешь|отвечать|ответить|прочти|озвуч\\p{L}+)(?: \\p{L}+){0,3}? (?:вслух|голосом)$'),
    not: w('i|we|did|who|asked|я|spanish|french|german'), own: w('read|speak|talk|aloud|loud|voice|back|answers?|вслух|голосом|чита\\p{L}+|прочит\\p{L}+|прочти|отвеча\\p{L}+|ответ\\p{L}*|говор\\p{L}+|озвуч\\p{L}+|умеешь'),
  },
  {
    say: 'speak', self: true,
    en: w([
      '(?:(?:can|could|may|how do|how can|do|if) i|how to|i (?:\\p{L}+ )?(?:want|like) to|i (?:\\p{L}+ )?rather|let me|possible to|way to|able to) (?:\\p{L}+ ){0,2}?(?:speak|talk|say it|say this|dictate|use my voice|speaking|talking)(?: (?:to (?:you|it|this|the app|the phone)|into (?:it|this|the phone)|out loud|aloud|it|my questions?|this|questions?|here))*(?: (?:instead|and not type|because|rather than typing|without typing|instead of (?:typing|writing)))*(?=$| (?:because|since|my|i))',
      '(?:instead of|without|not|hate|like|tired of) (?:typing|type|to type|writing)(?!\\p{L})(?=.*(?:speak|talk|say|voice|dictate|mic|microphone))|(?:speak|talk|say|voice|dictate).* (?:instead of|without|not) (?:typing|type|writing)', '(?:where|is there|how|turn on|use|have|press|tap|find|got)(?: \\p{L}+){0,4}? (?:the |a |any )?(?:microphone|mic|voice (?:input|thing|option|mode|feature|button|typing|search)|dictation)(?!\\p{L})', '(?:ask|asking|search|type|write|put it in) (?:\\p{L}+ ){0,2}?(?:by|with|using) (?:my )?voice',
    ].join('|')),
    ru: w('(?:можно|как|хочу|куда|где|умеешь|могу|буду|нажимать|нажать|надо|лучше|а)(?: \\p{L}+){0,5}? (?:голосом|диктовать|надиктовать|наговорить|продиктовать|устно|диктовк\\p{L}+)(?!\\p{L})|голосом(?: \\p{L}+){0,2}? (?:можно|нельзя|спросить|спрашивать|писать|вводить|задать|набирать|искать)|(?:говорить|сказать|спросить|спрашивать|рассказать)(?: \\p{L}+){0,3}? (?:а не|не|вместо того чтобы|чем) (?:печатать|писать|набирать)|(?:где|есть|как включить|нажать|тут есть|куда нажать)(?: \\p{L}+){0,2}? (?:микрофон|голосовой ввод)'),
    not: w('did|was|were|had|who|whom|кто|кому|кем|not (?:want to |like to )?(?:talk|speak)(?! instead)|speak (?:german|french|spanish|english|russian|italian|chinese)|(?:want|need|like) to (?:talk|speak)$|(?:can|could|may) i (?:just )?(?:talk|speak) (?:to|with) you$|talk to (?!you|it|this|the)\\p{L}+|my mic\\p{L}*|мой микрофон|купил\\p{L}*'), own: w('option|mode|feature|speak|speaking|talk|talking|dictat\\p{L}+|voice|loud|aloud|typing|type|write|writing|microphone|mic|button|input|hands?|fingers?|hurts?|slow|easier|hate|tired|press|tap|find|use|using|turn|search|голос\\p{L}*|диктов\\p{L}+|надиктовать|наговорить|продиктовать|устно|говорить|сказать|спросить|спрашивать|рассказать|печатать|писать|набирать|вводить|задать|вопрос\\p{L}*|микрофон|ввод|включить|нажать|нажимать|кнопк\\p{L}+|пальц\\p{L}+|рук\\p{L}*|слушаются|болят|вместо|лучше|умеешь|искать|нельзя|удобнее|вслух'),
  },
  {
    say: 'deleted', self: true, spare: 0,
    en: w(`(?:can|could|do|does|will) (?:you|it|this|the app|this app)(?: \\p{L}+){0,3}? (?:see|read|find|show|get|recover|restore|bring back|know|have)(?: \\p{L}+){0,3}? (?:(?:deleted|unsent|erased|removed)(?: (?:${DATA}))?|(?:${DATA})(?: \\p{L}+){0,3}? (?:deleted|unsent|erased|removed))`),
    ru: w(`(?:видишь|читаешь|прочитать|прочитаешь|увидеть|видит|читает|найти|найдешь|восстановить|восстановишь|вернуть|покажешь|показать|достать|видны|есть)(?: \\p{L}+){0,3}? (?:удален\\p{L}+|стерт\\p{L}+)(?: (?:${DATA_RU}))?|удален\\p{L}+(?: \\p{L}+){0,2}?(?: (?:${DATA_RU}))?(?: \\p{L}+){0,2}? (?:видишь|читаешь|прочитать|прочитаешь|увидеть|видит|читает|найти|найдешь|восстановить|восстановишь|вернуть|видны|покажешь)`),
    not: w('did|was|кто|what i deleted from (?:here|this)'), own: w(`${DATA}|${DATA_RU}|deleted|unsent|erased|removed|see|read|find|show|recover|restore|bring|back|people|удален\\p{L}+|стерт\\p{L}+|вид\\p{L}+|чита\\p{L}+|прочита\\p{L}+|увидеть|найти|найдешь|восстанов\\p{L}+|вернуть|покаж\\p{L}+|показать|достать|старые`),
  },
  {
    say: 'twice', self: true, spare: 1,
    en: w('(?:if|when|will|would|does|do)(?!\\p{L})(?=.* (?:add|import|upload|export|archive|copy|put|load|send|bring|file)(?!\\p{L})).* (?:double|doubled|doubles|twice|two times|duplicates?|duplicated|repeat|repeated|repeats|counted again)(?!\\p{L})'),
    ru: w('(?:если|когда|не|будут|вдруг)(?!\\p{L})(?=.* (?:задво\\p{L}+|дублир\\p{L}+|продублир\\p{L}+|повтор\\p{L}+|дважды|два раза|дубл\\p{L}+))(?=.* (?:добав\\p{L}+|закин\\p{L}+|загру\\p{L}+|залить|залью|импорт\\p{L}*|экспорт\\p{L}*|выгруз\\p{L}+|копи\\p{L}+|архив\\p{L}*|файл\\p{L}*))'),
    not: w('did|was|were|добавил\\p{L}*'), own: w(`${DATA}|${DATA_RU}|add|import|upload|export|archive|copy|copies|put|load|send|bring|file|same|double\\p{L}*|twice|duplicat\\p{L}+|repeat\\p{L}*|count\\p{L}*|entries|entry|lines|newer|fresh|свеж\\p{L}+|нов\\p{L}+|стар\\p{L}+|втор\\p{L}+|задво\\p{L}+|дублир\\p{L}+|продублир\\p{L}+|повтор\\p{L}+|дважды|дубл\\p{L}+|добав\\p{L}+|закин\\p{L}+|загру\\p{L}+|залить|залью|импорт\\p{L}*|экспорт\\p{L}*|выгруз\\p{L}+|копи\\p{L}+|архив\\p{L}*|файл\\p{L}*|посчита\\p{L}+|записи`),
  },
  {
    say: 'answers', self: true,
    en: w('(?:save|export|download|print|share|copy|keep|send|get|put)(?: \\p{L}+){0,3}? (?:answers?|what you (?:say|said|tell|told|answer|answered|write|wrote|find|found))(?!\\p{L})(?=$| (?:\\p{L}+ ){0,4}?(?:file|csv|json|pdf|paper|excel|word|document|somewhere|me|print|image|picture|notes|email|computer)(?!\\p{L})| (?:you|please|here|somewhere|for later))'),
    ru: w('(?:сохранить|выгрузить|экспортировать|скачать|распечатать|скопировать|сохранять)(?: \\p{L}+){0,3}? (?:ответ\\p{L}*|то что ты (?:сказал|ответил|нашел|нашла|пишешь|говоришь)\\p{L}*)(?!\\p{L})|(?:ответ\\p{L}*)(?: \\p{L}+){0,3}? (?:сохранить|выгрузить|экспортировать|скачать|распечатать|скопировать)'),
    not: w('did|was|who|exam|test|homework|кто|экзамен\\p{L}*'), own: w('save|export|download|print|share|copy|keep|send|put|answers?|answered|told|find|found|file|files|csv|json|pdf|paper|excel|word|document|somewhere|image|picture|notes|email|computer|give|later|сохран\\p{L}+|выгрузить|экспортировать|скачать|распечатать|скопировать|ответ\\p{L}*|сказал\\p{L}*|наш[её]?л\\p{L}*|пишешь|говоришь|файл\\p{L}*|csv|json|pdf|таблиц\\p{L}+|куда|бумаг\\p{L}+|компьютер'),
  },
  {
    say: 'online', self: true,
    en: w('(?:can|could|will|would|do|does) (?:you|it|this app|the app|this)(?: \\p{L}+){0,3}? (?:google|browse|go online|(?:look|search|check|find)(?: \\p{L}+){0,5}? (?:online|the (?:web|internet|net)|on (?:google|the (?:web|internet|net))))(?!\\p{L})|^(?:please )?(?:google|search the (?:web|internet))(?: \\p{L}+){1,5} for me$|^(?:please )?google (?:it|this|that|something)$'),
    ru: w('(?:погугли|загугли|гугли|можешь (?:погуглить|загуглить)|(?:посмотри|найди|поищи|глянь|проверь)(?: \\p{L}+){0,4}? в (?:интернете|инете|гугле|сети)|(?:можешь|умеешь)(?: \\p{L}+){0,3}? в (?:интернете|инете|гугле|сети)(?: \\p{L}+){0,2}?(?: (?:искать|найти|посмотреть|поискать|смотреть))?)(?!\\p{L})'),
    not: w('did|my (?:google )?searches|я (?:гуглил|искал)\\p{L}*'), own: /^\p{L}+$/u, // what is to be looked up may be anything
  },
  {
    say: 'send', self: true, spare: 3,
    en: w('(?:can|could|will|would) you (?:\\p{L}+ ){0,2}?(?:send|text|message|email|write|reply|answer|forward)(?: \\p{L}+){1,6}? (?:for me|from me|from here)(?!\\p{L})|(?:can|could|will|would) you (?:please )?(?:send|text|message|email) (?!me(?!\\p{L}))\\p{L}+(?: \\p{L}+){0,5}$|(?:can|could|how do|how can) i (?:send|text|write)(?: \\p{L}+){0,4}? from (?:here|this app|the app)$'),
    ru: w('(?:можешь|можете|отправь|отправьте)(?: \\p{L}+){0,2}? ?(?:отправить|послать|написать|переслать|отправь|отправьте|скинуть)? ?(?:смс|сообщение|письмо|смску|ответ)(?: \\p{L}+){0,4}$|(?:можешь|можете) (?:написать|отправить|послать|ответить)(?: \\p{L}+){0,3}? за меня$|(?:как|можно) (?:отправить|написать|послать)(?: \\p{L}+){0,3}? отсюда$|отсюда (?:можно|как) (?:написать|отправить|послать)(?: \\p{L}+){0,3}$'),
    not: w('did|remind|show|find|answers?|покажи|найди|напиши'), own: w('send|text|message|email|write|reply|answer|forward|смс|сообщение|письмо|смску|ответ\\p{L}*|отправ\\p{L}+|послать|написать|переслать|скинуть'),
  },
  {
    say: 'call', self: true, spare: 2,
    en: w('(?:can|could|will|would) you (?:\\p{L}+ ){0,2}?(?:call|phone|ring|dial)(?: \\p{L}+){1,4}? (?:for me|please|from here|now)$|(?:how do|how can|how to|can|could|where do)(?: i| we)? (?:\\p{L}+ )?(?:call|phone|ring|dial)(?: \\p{L}+){0,3}? (?:from (?:here|this|the app|this app|this thing)|in here|here|with this|through this|in this app)$'),
    ru: w('(?:позвонить|звонить|набрать)(?: \\p{L}+){0,2}? (?:отсюда|из приложения|прямо здесь|прямо тут)(?!\\p{L})|(?:отсюда|из приложения|прямо здесь|прямо тут)(?: \\p{L}+){0,2}? (?:позвонить|звонить|набрать)(?!\\p{L})|^(?:а )?(?:ты )?(?:можешь|можете|умеешь) (?:\\p{L}+ )?(?:позвонить|набрать|звонить)(?: \\p{L}+){0,3}$'),
    not: w('did|was|called|911|112|999|ambulance|police|скор\\p{L}+|полици\\p{L}+|(?:call|called) (?:it|this|that)'), own: w('call|phone|ring|dial|somebody|people|number|позвон\\p{L}+|звонить|набрать|набери|умеешь|прямо|приложения|номер'),
  },
  {
    say: 'talk', self: true,
    en: w([
      '(?:do|can|will|would) you (?:\\p{L}+ )?(?:remember|recall|keep|save|store|forget)(?: \\p{L}+){0,3}? (?:what i (?:ask|asked|typed|type)(?: you)?|(?:my|the|our|this|these|old|previous|past|last) (?:\\p{L}+ )?(?:questions?|chats?|conversations?|talks?|history))', '(?:where|see|find|show me|open|look at|get back to|delete|clear|erase)(?: \\p{L}+){0,3}? (?:my (?:old|past|previous|last|earlier|other|first)? ?questions?|(?:our|this) (?:\\p{L}+ )?(?:conversation|talk|chat)|(?:question|ask) history|(?:what|the things?) i (?:asked|typed) (?:you|here|before|earlier|yesterday))', 'what did i (?:just |last )?ask (?:you|here)(?: \\p{L}+){0,2}$', '(?:do you|does it|does this|will it|will you) (?:\\p{L}+ )?(?:remember|save|keep) (?:this|our|the|my) (?:conversation|chat|talk|questions?)',
    ].join('|')),
    ru: w('(?:помнишь|запоминаешь|запомнишь|хранишь|сохраняешь|запоминает|сохраняются|сохраняется|хранятся)(?: \\p{L}+){0,3}? (?:что я (?:\\p{L}+ ){0,3}?(?:спрашивала?|спросила?|спрашиваю)|(?:мои|прошлые|наш(?:[аеиу]|его|ему|ем|ей|им|их|ими)?|старые|прежние) (?:\\p{L}+ )?(?:вопросы|разговор\\p{L}*|бесед\\p{L}+))|(?:где|найти|посмотреть|покажи|увидеть|открыть|удалить|стереть|очистить|куда делись)(?: \\p{L}+){0,3}? (?:(?:мои |мой |все )?(?:прошл\\p{L}+|стар\\p{L}+|прежн\\p{L}+|вчерашн\\p{L}+|предыдущ\\p{L}+) (?:мои |наш(?:[аеиу]|его|ему|ем|ей|им|их|ими)? )?(?:вопрос\\p{L}*|разговор\\p{L}*)|(?:наш|этот) (?:\\p{L}+ )?разговор|истори\\p{L}+ (?:вопросов|запросов)|мои вопросы|то что я (?:тут |здесь |у тебя )?(?:спрашивала?|спросила?))|что я (?:тут |здесь |у )?тебя (?:\\p{L}+ )?(?:спрашивала?|спросила?)'),
    not: w('exam|teacher|doctor|экзамен\\p{L}*|врач\\p{L}*'), own: w('remember|recall|keep|save|store|forget|history|conversations?|chats?|talks?|previous|past|earlier|see|find|show|open|look|delete|clear|erase|back|type|typed|search|помнишь|запом\\p{L}+|хран\\p{L}+|сохран\\p{L}+|спрашива\\p{L}+|спросила?|вопрос\\p{L}*|разговор\\p{L}*|бесед\\p{L}+|прошл\\p{L}+|стар\\p{L}+|прежн\\p{L}+|вчерашн\\p{L}+|предыдущ\\p{L}+|найти|посмотреть|покажи|увидеть|открыть|удалить|стереть|очистить|делись|запросов|истори\\p{L}+'),
  },
  {
    say: ['why cant you see all my photos', 'почему не видно мои фото'], self: true,
    en: w('why (?:\\p{L}+ ){0,5}?(?:photos|pictures)(?: \\p{L}+){0,4}? (?:missing|empty|gone|not|here|there|all)(?!\\p{L})|(?:photos|pictures)(?: \\p{L}+){0,3}? (?:missing|not (?:here|there|all|showing))(?!\\p{L})|where are (?:all )?(?:my|the) (?:other |rest of my )?(?:photos|pictures)$'),
    ru: w('почему(?: \\p{L}+){0,4}? фот\\p{L}+(?: \\p{L}+){0,3}? (?:нет|нету|мало|не видно|пропали)|почему(?: \\p{L}+){0,3}? (?:нет|нету|мало|не все|не видно)(?: \\p{L}+){0,2}? фот\\p{L}+|(?:где|куда делись|куда пропали) (?:все )?(?:мои |остальные )+фот\\p{L}+$'),
    not: w('did|was|were|of|with|from'), own: w('photos|pictures|missing|empty|showing|see|show|rest|фот\\p{L}+|нету|мало|видно|пропали|делись|остальные|видишь'),
  },
  {
    say: ['how do i add my chats', 'как добавить чаты'], self: true, spare: 2, // "how do I get my snaps in here"
    en: w(`how (?:do|can|would|could) i (?:\\p{L}+ )?(?:get|put|bring|move|load|transfer) (?:all )?(?:my |the )?(?:old |other )?(?:${DATA})(?: \\p{L}+){0,5}? (?:in|into|to|onto) (?:here|this|it|you|(?:this|the) (?:app|thing|program))$`),
    ru: w(`как (?:\\p{L}+ ){0,2}?(?:закинуть|перенести|затащить|засунуть|перекинуть|залить|скинуть|перетащить)(?: \\p{L}+){0,2}? (?:${DATA_RU})(?: \\p{L}+){0,3}? (?:сюда|в (?:это |твое )?приложение)$|как (?:\\p{L}+ )?сюда (?:\\p{L}+ )?(?:закинуть|перенести|затащить|засунуть|перекинуть|залить|скинуть|перетащить)(?: \\p{L}+){0,2}? (?:${DATA_RU})$`),
    not: w('did|out|back|photos?|pictures|фот\\p{L}+'), own: w(`${DATA}|${DATA_RU}|put|bring|move|load|transfer|into|onto|закинуть|перенести|затащить|засунуть|перекинуть|залить|скинуть|перетащить`),
  },
  {
    say: 'whatsapp', self: true, spare: 1,
    en: w('(?:where|why)(?: \\p{L}+){0,6}? whats ?app(?!\\p{L})|whats ?app(?: \\p{L}+){0,5}? (?:missing|empty|gone|not here|not there|not all|incomplete)(?!\\p{L})'),
    ru: w('(?:где|почему|куда)(?: \\p{L}+){0,5}? (?:вацап|ватсап|вотсап|whats ?app)\\p{L}*|(?:вацап|ватсап|вотсап|whats ?app)\\p{L}*(?: \\p{L}+){0,5}? (?:не все|нет|нету|пусто|мало|неполн\\p{L}+)(?!\\p{L})'),
    not: w('did|who|was|кто|почему (?:я|он|она|мама|папа)|написал\\p{L}*|удалил\\p{L}*'), own: w(`${DATA}|${DATA_RU}|missing|empty|incomplete|see|find|show|нету|пусто|мало|неполн\\p{L}+|вижу|видно|видишь|остальн\\p{L}+|делся|пропал\\p{L}*`),
  },
  {
    say: 'knows', self: true,
    en: w('you (?:\\p{L}+ )?(?:do not|never|can not) (?:\\p{L}+ )?(?:know|answer|find|remember|understand|tell me)(?: (?:anything|nothing|a thing|me|much|shit|it|about me|any of (?:it|this)|a single thing|right))+(?!\\p{L})|you know nothing|(?:why|how come) (?:do|can|are|is|does) (?:you|it|this app|the app|this thing) (?:not )?(?:\\p{L}+ )?(?:know|answer|find|useless|so (?:dumb|stupid|useless|bad)|remember|never (?:know|find|answer))(?: (?:anything|nothing|a thing|me|much|it|stuff|this|that|my life|about me|my questions?))*$|you are (?:\\p{L}+ )?(?:useless|dumb|no help|stupid)$'),
    ru: w('(?:почему |чего |что )?ты (?:\\p{L}+ ){0,2}?ничего (?:\\p{L}+ ){0,2}?не (?:знаешь|находишь|помнишь|видишь|понимаешь|можешь|умеешь|отвечаешь)|(?:почему|чего) (?:ты |оно |приложение )?(?:\\p{L}+ )?не (?:знаешь|находишь|отвечаешь|находит|отвечает|знает|помнишь)(?: (?:ничего|ответ\\p{L}*|этого|меня|про меня|мне|на вопросы?))*$|ты (?:\\p{L}+ )?(?:бесполезн\\p{L}+|тупишь|туп\\p{L}{2})$'),
    not: w('did|was|he|she|they|spanish|german|он|она|они'), own: w('answer|find|remember|understand|shit|useless|dumb|stupid|help|come|single|life|bad|знае\\p{L}+|наход\\p{L}+|помнишь|видишь|понимаешь|умеешь|отвеча\\p{L}+|ответ\\p{L}*|вопрос\\p{L}*|бесполезн\\p{L}+|туп\\p{L}+'),
  },
  {
    say: 'missing', spare: 1, self: true,
    en: w([
      `where (?:is|are|did|do|have) (?:all )?(?:of )?(?:my|the) (?:(?:other|rest of|rest of the|old|older|remaining) )*(?:my )?(?:${DATA}|stuff)(?: and(?: my)? (?:${DATA}))?(?: (?:from last (?:year|month|week)|at|go|gone|now|here|from (?:19|20)\\d\\d))*$`, `why (?:\\p{L}+ ){0,8}?(?:missing|empty|gone|incomplete|not (?:here|there|all|in here|showing|everything))(?!\\p{L})`,
      `(?:why )?(?:can|do|does) (?:you |it |this )?(?:not )(?:you |it )?(?:\\p{L}+ )?(?:see|have|find|show|read|include)(?: (?:any of|all|all of|my|the|other))* (?:${DATA})(?!\\p{L})`, `(?:why )?(?:can|do) i not (?:see|find)(?: (?:any of|all|all of|my|the|other))* (?:${DATA})(?: (?:from|in|on|with) (?:${DATA}))?(?: here)?$`, `i (?:can|do) not (?:see|find)(?: (?:any of|all|all of|my|the|other))* (?:${DATA})(?!\\p{L})(?=.*(?:here|in this|app)| ?$)`, '(?:why|how come) (?:\\p{L}+ ){0,4}?(?:only|just) (?:\\p{L}+ ){0,2}?(?:goes back|back|from|since|starts?|has|have|see|shows?) (?:\\p{L}+ ){0,2}?\\d{4}$', `(?:my|the) (?:\\p{L}+ )?(?:${DATA}) (?:is|are) (?:\\p{L}+ )?(?:missing|not (?:here|there|showing|in here))`,
    ].join('|')),
    ru: w([
      `(?:где|куда делись|куда пропали|куда делась) (?:\\p{L}+ ){0,2}?(?:остальн\\p{L}+|друг\\p{L}+|все|мо\\p{L}+|стары\\p{L}+) (?:мои )?(?:${DATA_RU})(?: (?:из (?:${DATA_RU})|тут|здесь|а))*$`, 'почему (?:\\p{L}+ ){0,4}?(?:не все|не всё|нет|нету|пусто|мало|пропал\\p{L}*|не видно|только)(?!\\p{L})(?=.*(?:тут|здесь|сюда|у тебя|приложени)|.*(?:' + DATA_RU + '))',
      'почему (?:\\p{L}+ ){0,3}?только (?:\\p{L}+ )?(?:с|за|от) \\d{4}(?: года?)?$', `(?:тут|здесь|у тебя) (?:\\p{L}+ ){0,3}?(?:не все|нет|нету|мало) (?:\\p{L}+ ){0,2}?(?:${DATA_RU})`, `(?:не вижу|не видно|не нахожу) (?:\\p{L}+ ){0,2}?(?:${DATA_RU})(?: (?:тут|здесь))*$`, `(?:почему )?ты не видишь (?:\\p{L}+ ){0,2}?(?:${DATA_RU})`,
    ].join('|')),
    not: w('who|did (?:i|he|she|we|they)|was|were|deleted?|money|кто|удалил\\p{L}*|денег|деньги|написал\\p{L}*|пришл\\p{L}*'), own: w(`${DATA}|${DATA_RU}|goes|back|starts?|rest|older|remaining|missing|empty|incomplete|showing|see|find|show|read|include|остальн\\p{L}+|друг\\p{L}+|стар\\p{L}+|делись|делась|пропал\\p{L}*|нету|пусто|мало|видно|вижу|видишь|нахожу|найти`),
  },
  {
    say: 'support', self: true, spare: 1,
    en: w('(?:it|this) (?:\\p{L}+ ){0,2}?(?:crash|crashes|crashed|crashing|freezes|freezing|glitch\\p{L}*|buggy|shuts down|closes by itself)(?!\\p{L})|(?:(?:the|this|your) (?:app|application|program|thing|site)|selfkeeper) (?:\\p{L}+ ){0,3}?(?:crash|crashes|crashed|crashing|freezes|freezing|frozen|stuck|broken|hangs|glitch\\p{L}*|buggy|not working|not work|not open|slow|stopped working|shuts down|closes by itself)(?!\\p{L})|(?:who|how|where|whom)(?: \\p{L}+){0,3}? (?:contact|write to|call|email|complain|reach|report|talk to|ask|get)(?: \\p{L}+){0,3}? (?:support|help with (?:this|the) app|developers?|you guys|customer (?:service|support)|help desk|a bug|a problem|this app|the app|when (?:it|this))|(?:customer (?:service|support)|tech support|help desk|support (?:number|email|phone))|(?:who|somebody|someone|anyone) (?:\\p{L}+ )?(?:help me|helps?) with (?:this|the) (?:app|thing|program)|(?:report|found|there is) a bug|(?:talk|speak|write) to (?:\\p{L}+ ){0,3}?(?:person|human|somebody|someone) (?:about|who made|behind) (?:this|the|your) (?:app|thing|program)'),
    ru: w('(?:приложение|программа|selfkeeper|ты|оно) (?:\\p{L}+ ){0,3}?(?:вылета\\p{L}+|завис\\p{L}+|глюч\\p{L}+|тормоз\\p{L}+|лага\\p{L}+|не работает|не открывается|сломал[оа]сь|закрывается само|крашится)|(?:куда|кому|как)(?: \\p{L}+){0,2}? (?:писать|написать|жаловаться|пожаловаться|обратиться|обращаться|сообщить|позвонить|звонить)(?: \\p{L}+){0,3}? (?:не работает|поддержк\\p{L}+|об ошибке|про ошибку|разработчик\\p{L}*|приложени\\p{L}+|завис\\p{L}+|вылета\\p{L}+)|(?:служба|техподдержк|поддержк)\\p{L}*(?: \\p{L}+)?$|(?:связаться|написать|пожаловаться)(?: \\p{L}+){0,2}? (?:с )?(?:разработчик\\p{L}*|поддержк\\p{L}+|техподдержк\\p{L}+)'),
    not: w('did|was|at work|for work|работал\\p{L}*|мама|папа'), own: w('person|human|made|behind|speak|crash\\p{L}*|freez\\p{L}+|frozen|stuck|broken|hangs|glitch\\p{L}*|buggy|working|work|open|slow|stopped|shuts|closes|itself|contact|write|call|email|complain|reach|report|talk|help|support|developers?|guys|customer|service|desk|bug|problem|number|tech|keeps|found|вылета\\p{L}+|завис\\p{L}+|глюч\\p{L}+|тормоз\\p{L}+|лага\\p{L}+|работает|открывается|сломал\\p{L}+|закрывается|само|крашится|писать|написать|жаловаться|пожаловаться|обра\\p{L}+|сообщить|позвонить|звонить|поддержк\\p{L}+|техподдержк\\p{L}+|ошибк\\p{L}+|разработчик\\p{L}*|служба|связаться|постоянно'),
  },
  {
    say: 'mixed', self: true, spare: 1,
    en: w('(?:can|could|may|do|will|ok|okay|should|is it|if)(?!\\p{L})(?=.*(?:mix|mixing|mixed|switch between|both|at once|at the same time|together|half|in one question)(?!\\p{L})).*(?:english|russian|languages?)'),
    ru: w('(?:вперемешку|вперемежку|смешива\\p{L}+|мешать|сразу на двух|на двух языках|в одном вопросе|и по русски и по английски|и на русском и на английском)(?!\\p{L})'),
    not: w('did|was|were|who|trip|кто|я (?:говорил|писал)\\p{L}*'), own: w('mix|mixing|mixed|switch|between|both|together|english|russian|languages?|write|type|understand|speak|вперемешку|вперемежку|смешива\\p{L}+|мешать|двух|языках?|языки|одном|вопрос\\p{L}*|русск\\p{L}+|английск\\p{L}+|спрашивать|спросить|писать|поймешь|понимаешь|сразу|слова'),
  },
  {
    say: ['do you speak russian', 'ты говоришь по русски'], self: true,
    en: w('(?:(?:can|could|may|should|must) i|i can|i could|(?:ok|okay|fine|possible) (?:if i|to)) (?:\\p{L}+ )?(?:ask|write|type|talk|speak|say)(?: (?:to|with|you|it|this|questions?|here))* (?:in )?(?:my language|english|russian|spanish|french|german|italian|portuguese|ukrainian|chinese|arabic|another language|other languages?)(?!\\p{L})|(?:do|does|can|will) (?:you|it|this app|the app) (?:\\p{L}+ )?(?:understand|speak|know|answer|read)(?: (?:in|me in|my))* (?:language|english|russian|spanish|french|german|italian|portuguese|ukrainian|chinese|arabic)(?!\\p{L})'),
    ru: w('(?:можно|могу)(?: \\p{L}+){0,3}? (?:по русски|по английски|на русском|на английском|на украинском|по украински|на своем языке)(?!\\p{L})|(?:по русски|по английски|на русском|на английском|на украинском)(?: \\p{L}+)? (?:можно|могу)(?: (?:спросить|спрашивать|писать))?$|(?:ты|приложение|вы)(?: \\p{L}+){0,2}? (?:по русски|по английски|на русском|на английском|русский|английский)(?: \\p{L}+)?$'),
    not: w('did|was|i speak (?:german|french|spanish|italian|chinese)$'), own: w('language|english|russian|spanish|french|german|italian|portuguese|ukrainian|chinese|arabic|write|type|speak|understand|answer|read|good|bad|poor|русск\\p{L}+|английск\\p{L}+|украинск\\p{L}+|языке?|писать|спрашивать|спросить|говор\\p{L}+|понима\\p{L}+|поймешь|отвеча\\p{L}+|своем'),
  },
  {
    say: ['do you work offline', 'работает без интернета'], spare: 0,
    en: w('(?:work|works|run|use|using|need|needs|open)(?: \\p{L}+){0,4}? (?:offline|internet|wifi|wi fi|airplane mode|on a plane|on the plane|no signal|without signal|no service|without service|a connection|mobile data|reception)(?!\\p{L})|(?:offline|internet|wifi|airplane mode)(?: \\p{L}+){0,3}? (?:work|works|you|needed|required)(?!\\p{L})'),
    ru: w('(?:работа\\p{L}+|пользоваться|нужен|открыть|спрашивать)(?: \\p{L}+){0,4}? (?:офлайн|оффлайн|интернет\\p{L}*|инет\\p{L}*|сети|вайфа\\p{L}*|самолете|связи)(?!\\p{L})|(?:без (?:интернета|инета|сети|вайфая|связи)|офлайн|оффлайн|в самолете)(?: \\p{L}+){0,3}? (?:работа\\p{L}+|пользоваться|можно|открыть)'),
    not: w('did|was|were|i work|do i work|he|she|work from|я работа\\p{L}+|он|она'), own: w('work|works|run|use|using|need|needs|open|offline|internet|wifi|wi|fi|airplane|plane|mode|signal|service|connection|mobile|data|reception|needed|required|flying|flight|работа\\p{L}+|пользоваться|нужен|открыть|спрашивать|офлайн|оффлайн|интернет\\p{L}*|инет\\p{L}*|сети|вайфа\\p{L}*|самолет\\p{L}*|связи|режим\\p{L}*|чаты|мои'),
  },
  {
    say: ['is this ai', 'это ии'], self: true,
    en: w('(?:how|why) (?:do|did|does|are|is) (?:you|it|this|the app|this app) (?:\\p{L}+ )?(?:choose|chose|pick|picking|decide|select|deciding|choosing)(?: \\p{L}+){0,5}$|(?:is|are) (?:it|this|you|that|there) (?:\\p{L}+ )?(?:a |an |some )?(?:model|ai|neural network|algorithm|search|llm|chatbot)(?: (?:or|behind|in|just)(?: \\p{L}+){0,4})?$'),
    ru: w('как (?:ты |оно |приложение |он )?(?:\\p{L}+ )?(?:выбираешь|выбирает|решаешь|решает|подбираешь|подбирает)(?: \\p{L}+){0,5}$|(?:это|ты|тут|здесь|там) (?:\\p{L}+ )?(?:модель|нейросеть|нейронка|ии|алгоритм|поиск)(?: (?:или|внутри|просто|там)(?: \\p{L}+){0,3})?$'),
    not: w('did i|was|gift|photo|phone model|подарок|машин\\p{L}+|телефон\\p{L}*'), own: w('choose|chose|pick|picking|decide|select|deciding|choosing|lines?|answers?|show|results?|model|ai|neural|network|algorithm|search|llm|chatbot|behind|выбира\\p{L}+|реша\\p{L}+|подбира\\p{L}+|строк\\p{L}*|ответ\\p{L}*|показать|показывать|модель|нейросеть|нейронка|ии|алгоритм|поиск|внутри'),
  },
  {
    say: ['how does this work', 'как это работает'], self: true,
    en: w('how (?:do|does|are|is|can) (?:you|this|it|this app|the app|this thing|selfkeeper) (?:\\p{L}+ ){0,3}?(?:work|works|working|know|find|finding|search|searching|figure|come up|look|looking|get|getting|answer)(?: \\p{L}+){0,4}$|where (?:do|does|are|is) (?:you|it|this|this app|the app) (?:\\p{L}+ ){0,2}?(?:get|getting|take|find|finding|pull|come|coming)(?: \\p{L}+){0,4}$'),
    ru: w('как (?:ты|это|оно|приложение|программа|вы|тут все|здесь все)(?: \\p{L}+){0,3}? (?:работаешь|работает|устроен\\p{L}*|находишь|находит|ищешь|ищет|узнаешь|знаешь|отвечаешь|работаете)(?: \\p{L}+){0,3}$|как (?:работаешь|находишь|ищешь|отвечаешь)(?: \\p{L}+){0,2}$|откуда (?:ты |оно |вы |приложение )?(?:\\p{L}+ ){0,2}?(?:знаешь|знает|берешь|берет|берется|взял\\p{L}*|знаете)(?: \\p{L}+){0,3}$'),
    not: w('did|was|he|she|from home|weekends?|он|она|мама|папа'), own: w('work|works|working|find|finding|search|searching|figure|come|coming|look|looking|answers?|take|pull|info|information|works?|life|працю\\p{L}*|работа\\p{L}+|устроен\\p{L}*|наход\\p{L}+|ищешь|ищет|узнаешь|знает|знаешь|знаете|отвеча\\p{L}+|ответ\\p{L}*|бере\\p{L}+|взял\\p{L}*|информаци\\p{L}+'),
  },
  {
    say: ['what is this for', 'что это'], self: true,
    en: w('what is the point of (?:this|you|it|this app|the app|this thing)$|what is (?:this|the) (?:app|thing) (?:for|about)$'), ru: w('(?:зачем|для чего) (?:ты|это|оно|это приложение|приложение|эта программа)(?: (?:мне |вообще )?(?:нужен|нужна|нужно))?$'),
    not: w('did|was|он|она'), own: w('point|нужен|нужна'),
  },
  {
    say: ['what can i ask', 'что можно спросить'], self: true,
    en: w([
      'what (?:\\p{L}+ ){0,2}?(?:can|could|should|do|am|must|may|would) (?:i|we) (?:\\p{L}+ ){0,3}?(?:ask|type|write|say|asking|typing)(?: (?:you|it|this|here|in here|in this (?:app|box|field|thing)))*(?=$| (?:that|now|first|then|about|so|if|which)(?!\\p{L}))', 'what (?:\\p{L}+ ){0,2}?(?:can|could|should|do|am) i (?:\\p{L}+ ){0,2}?do (?:with|on|in|here)(?: (?:this|it|here|the app|you|app|thing|there))*$', 'what (?:are you|is (?:this|it|this app|the app|this thing)) (?:\\p{L}+ )?for$', 'what (?:kind|sort)s? of (?:questions|things|stuff) (?:\\p{L}+ ){0,4}?(?:ask|answer|know)(?!\\p{L})',
      '^(?:show|tell) me what you (?:can|could) (?:do|answer)$', '(?:confused|lost|new (?:here|to this))(?!\\p{L}).* (?:what|how) (?:do|should|can|am) i(?: \\p{L}+){0,2}? (?:type|ask|write|do|start|use|begin)(?: (?:here|this|it|first|now|in here))*$', '(?:do not|can not|never) (?:\\p{L}+ )?(?:understand|get|know|figure out) (?:\\p{L}+ )?(?:how|what) (?:to|do i|this|it|i) (?:\\p{L}+ ){0,2}?(?:use|do with|work|works|type|write|ask|is|for)(?: (?:this|it|you|here|for|the app|app|thing|that|with))*$', 'how (?:do|can|should|am) (?:i|we) (?:\\p{L}+ ){0,2}?(?:use|work|start|begin|talk to|ask|operate|using)(?: (?:this|it|you|here|the|app|application|thing|program|with|something|a question|questions|properly|right))*$', '(?:give|show|tell) me (?:an |some |a few )?(?:examples?|ideas?)(?: (?:of|what|to|for|i|can|could|should|questions?|you|here))* (?:ask|questions?|type)(?: (?:you|here))*$', 'what (?:can|could|do) you (?:\\p{L}+ ){0,2}?(?:do|tell me|help me with|help with|answer|know)(?: (?:for me|exactly|here|then))*$',
    ].join('|')),
    ru: w([
      '(?:что|о чем|про что|чего|какие вопросы) (?:\\p{L}+ ){0,4}?(?:можно|могу|мне|надо|нужно) (?:\\p{L}+ ){0,3}?(?:спросить|спрашивать|писать|написать|печатать|вводить|задавать|задать)(?: (?:тебя|тебе|у тебя|здесь|тут|сюда|вообще|сначала))*$', '(?:что|о чем|чего) (?:\\p{L}+ ){0,4}?(?:спросить|спрашивать|писать|написать|печатать|вводить) (?:\\p{L}+ )?(?:можно|могу|надо|нужно)$', 'что (?:\\p{L}+ ){0,3}?(?:тут|здесь|сюда|с этим|с тобой|с ним) (?:\\p{L}+ ){0,2}?(?:делать|писать|спрашивать|печатать|нажимать|вводить)(?: (?:вообще|надо|можно|мне))*$',
      '(?:не (?:понимаю|понятно|пойму|знаю|разберусь|могу понять)|объясни|расскажи|подскажи|научи) (?:\\p{L}+ ){0,2}?(?:как|что) (?:(?:\\p{L}+ ){0,3}?(?:этим|с этим|тобой|тут|здесь|приложением|сюда|это) (?:\\p{L}+ )?(?:пользоваться|работать|спрашивать|делать|нажимать|писать|работает|включается)|(?:\\p{L}+ ){0,2}?(?:пользоваться|работать|спрашивать|делать|нажимать|писать|работает|включается) (?:этим|с этим|тобой|тут|здесь|приложением|сюда|это))(?: (?:вообще|надо))*$', 'как (?:\\p{L}+ ){0,2}?(?:(?:этим|тобой|приложением|всем этим|этой программой) (?:\\p{L}+ )?пользоваться|(?:пользоваться|работать с)(?: (?:этим|тобой|приложением|всем|тут|здесь|этой|программой|вообще))+)$', '(?:для чего|зачем) (?:\\p{L}+ )?(?:ты|это|это приложение|приложение|оно)(?: (?:нужно|нужен|вообще|надо|тут))*$', '^(?:покажи|расскажи) (?:мне )?что ты (?:умеешь|можешь)$', 'что (?:ты|оно|приложение) (?:\\p{L}+ )?(?:умеешь|умеет|можешь|может|знаешь)(?: (?:вообще|делать|рассказать))*$',
    ].join('|')),
    not: w('did|was|he|she|interview|always|often|usually|он|она|жить|всегда|обычно|часто'), own: w('good|confused|lost|покажи|можешь|type|typing|write|asking|using|use|used|for|kind|sort|kinds|sorts|understand|figure|work|works|begin|start|talk|operate|examples?|ideas?|show|give|box|field|help|answer|supposed|properly|спросить|спрашивать|писать|написать|печатать|вводить|задавать|задать|вопросы|делать|нажимать|понятно|пойму|разберусь|объясни|расскажи|научи|пользоваться|работать|работает|включается|сначала|умеешь|умеет|рассказать|знаешь|чего|нужен|программой'),
  },
];

/** The same matters by their words alone, in any order: "how much they gonna charge me for this thing", «а почему тут пусто». Only where no
 * other word is left and nothing is told of the past or of somebody. */
type Loosely = { say: Topic['say']; en: RegExp[]; ru: RegExp[]; not?: RegExp };
const LOOSELY: Loosely[] = [
  {
    say: 'letters',
    en: [w('letters|writing|text|font|print|words|screen|(?:make|this|it|thing) (?:\\p{L}+ )?(?:bigger|larger)|(?:see|read) (?:this|it)'), w('bigger|larger|(?:too|so|very|really|are|got|went) (?:\\p{L}+ )?(?:small|tiny|little)|enlarge|can not (?:\\p{L}+ )?(?:see|read)|hard to (?:see|read)')], ru: [w('букв\\p{L}+|шрифт\\p{L}*|текст\\p{L}*|экран\\p{L}*|тут|здесь|все'), w('мелк\\p{L}+|крупнее|покрупнее|увелич\\p{L}+|(?:шрифт|буквы) (?:\\p{L}+ )?(?:поменять|сменить|изменить|побольше|больше)|(?:поменять|сменить|изменить) (?:\\p{L}+ )?(?:шрифт|буквы)|не вижу|не видно|не разобрать')],
    not: w('you can not|you (?:do not|can) see|photos?|messages|chats?|ты не|фот\\p{L}+|сообщени\\p{L}+|переписк\\p{L}+'),
  },
  {
    say: 'speak',
    en: [w('talk|speak|speaking|talking|voice|mic|microphone|dictate|(?:not|without) (?:type|typing)'), w('(?:can|may|could|should|must) i|do i (?:have to|need to|just|talk|speak|press)|how (?:do|can|to)|where|instead')], ru: [w('голос\\p{L}*|войс\\p{L}*|микрофон\\p{L}*|диктов\\p{L}+|надиктовать|наговорить|вслух|устно|(?:куда|где|можно|просто|сюда) (?:\\p{L}+ )?говорить|(?:не|без) печата\\p{L}+'), w('можно|как|куда|где|хочу|могу|кинуть|нажать|нажимать|отправить')],
    not: w(`you (?:talk|speak)|(?:talk|speak|talking|speaking) (?:to|with) you|who|whom|кто|кому|кем|about|with|too|enough|less|more|lot|(?:talk|speak)(?:ing)? to (?!you|it|this|the app)|${KIN}|${KIN_RU}|he|she|him|her|them|слушаешь|читаешь|ей|ему`),
  },
  {
    say: 'moves', // "if I get a new phone do I start over"
    en: [w('(?:new|another|different|next) (?:phone|iphone|telephone)|(?:change|switch|upgrade) (?:\\p{L}+ )?(?:phones?|iphones?)'), w('start over|start again|lose|keep|move|moves|transfer|come along|gone|all this|everything|this|from scratch')], ru: [w('нов\\p{L}+ (?:телефон\\p{L}*|айфон\\p{L}*)|(?:телефон|айфон) (?:\\p{L}+ )?нов\\p{L}+|(?:смен\\p{L}+|поменя\\p{L}+) (?:телефон|айфон)'), w('сохран\\p{L}+|переедет|перейдет|перенес\\p{L}+|пропад\\p{L}+|заново|останется|все|это|исчез\\p{L}+')],
    not: w('when|where|who|he|she|gave|когда|где|кто|какой|он|она'),
  },
  {
    say: 'lost',
    en: [w('phone|battery|telephone|cell|iphone|device'), w('if|when|what if'), w('quits?|dies|die|breaks?|lost|lose|stolen|steals?|broken|dead|drops?|drop|falls?|gone|smash|crash|crashes|replace')], ru: [w('телефон\\p{L}*|айфон\\p{L}*|трубк\\p{L}+'), w('если|вдруг|когда'), w('сдохн\\p{L}+|слома\\p{L}+|разоб\\p{L}+|потеря\\p{L}+|украд\\p{L}+|утон\\p{L}+|умрет|упад\\p{L}+|накро\\p{L}+|сгор\\p{L}+')],
    not: w('where|who|last|(?:his|her|their|moms|dads|wifes|husbands|sons|daughters|sisters|brothers) (?:phone|iphone)|где|потерял[аи]?|сломался'),
  },
  {
    say: 'nobody',
    en: [w('somebody|someone|anybody|anyone|who|person|human|people'), w('answer|answering|answers|reading|other end|real|there|behind'), w('me|this|here|end')], ru: [w('кто|кто то|кто нибудь|человек|люди|живой|живые'), w('отвечает|ответит|ответите|тут|здесь|там'), w('мне|меня|это|тут|здесь|там')],
    not: w('for me|to me|i|my|friend|loves?|like|мой|моя|мои|я|написал\\p{L}*|читает|видит'),
  },
  {
    say: 'nobody',
    en: [w('who|whom'), w('(?:am|is|do) i|(?:do|have) i (?:have )?the pleasure'), w('talking|speaking|writing|texting|chatting')], ru: [w('кем|кому|кто'), w('я'), w('говорю|разговариваю|общаюсь|пишу')],
    not: w('about|why|always|never|usually|still|most|more|less|not|anymore|lot|ни|не|общаюсь(?! (?:тут|здесь|сейчас))|почему|всегда|постоянно|обычно|больше всего|чаще|читает|видит|увидит|прочитает'),
  },
  {
    say: 'seen', // "can the kids look at this", «вопросы мои кто нибудь читает»
    en: [w(`${KIN}|anyone|anybody|someone|somebody|who|they|he|she|others`), w('see|sees|read|reads|look|looks|looking|reading|access|spy|check|watching|notice|notified|notification'), w('this|here|what i|(?:my|these|the) (?:questions?|answers?)|any of it')], ru: [w(`${KIN_RU}|кто|кто нибудь|кто то|никто|он|она|они`), w('видит|видят|увидит|увидят|увидеть|читает|читают|прочитает|прочитают|прочтет|прочесть|прочитать|посмотреть|смотрит|подсмотр\\p{L}+|подгляд\\p{L}+'), w('это|тут|здесь|сюда|что я|(?:мои|эти) (?:вопросы|ответы)|(?:вопросы|ответы) мои')],
    not: w('see me|look like|looks like|see you|here with|меня|нас|тебя|себя|фильм|книг\\p{L}+'),
  },
  {
    say: 'send', // "can you write to my sister for me"
    en: [w('(?:can|could|will|would|are|do) you'), w('send|write|text|message|email|tell|reply|answer'), w(`${KIN}|her|him|them|someone|somebody`)], ru: [w('можешь|сможешь|будешь|умеешь|напиши|отправь|отправишь|напишешь|пошли|ответь'), w('напис\\p{L}+|напиш\\p{L}+|отправ\\p{L}+|пошли|послать|ответ\\p{L}+'), w(`${KIN_RU}|ей|ему|им|кому нибудь`)],
    not: w('about|what|when|how|who|why|find|про|что|когда|как|кто|почему|найди|мне|я'),
  },
  {
    say: 'call',
    en: [w('(?:can|could|will|would) you'), w('call|phone|ring|dial'), w(`my (?:${KIN})|her|him|them|someone|somebody`)], ru: [w('можешь|сможешь|умеешь|можно'), w('позвонить|набрать'), w(`${KIN_RU}`), w('ты|отсюда|тут|здесь|можешь|умеешь')],
    not: w('when|why|about|who|find|not|когда|почему|кто|мне|не'),
  },
  {
    say: 'aloud',
    en: [w('read|speak|say|repeat'), w('(?:can|could|will|would|do|does) (?:you|it|this|the app|this app)'), w('read (?:\\p{L}+ ){0,3}to me|aloud|loud|louder|me the answers?')], ru: [w('прочитать|прочти|прочитай|прочитаешь|читать|читаешь|читает|озвуч\\p{L}+|прочтешь|(?:ты|приложение) (?:\\p{L}+ )?(?:говорить|разговаривать)'), w('вслух|голосом|умеешь|умеет')],
    not: w('i|who|кто|он|она|мама|на|по'),
  },
  {
    say: 'listens',
    en: [w('hear|hears|listen|listens|listening|recording|records?|eavesdrop\\p{L}*'), w('(?:are|do|can|will|could) you|(?:is|does|can|will) (?:it|this|the app|this app|my phone|the phone)')], ru: [w('слышишь|слушаешь|подслушива\\p{L}+|записываешь|слышит|слушает'), w('ты|приложени\\p{L}+|телефон|оно')],
    not: w(`${KIN}|${KIN_RU}|music|song|about|he|she|they|from|what|listening to(?! (?:me|us))|музык\\p{L}+|он|она|никто|кто|про`),
  },
  {
    say: 'phones',
    en: [w('(?:on|to) (?:\\p{L}+ ){0,2}?(?:other|second|new|another|moms|dads|wifes|husbands|sons|daughters|his|her|their|sisters|brothers|friends) (?:phone|iphone|telephone)'), w('(?:can|could|may|do|does|how do|how can|will) (?:i|we|it|this|you)'), w('this|it|you|app|everything|same')], ru: [w('на (?:\\p{L}+ )?(?:втор\\p{L}+ телефон\\p{L}*|друг\\p{L}+ телефон\\p{L}*|нов\\p{L}+ телефон\\p{L}*|телефон\\p{L}* (?:сына|мужа|мамы|жены|дочки|дочери|папы|внука|внучки))'), w('можно|будет|как|могу|перенести|поставить')],
    not: w('photos?|number|chats?|messages|find|look|фот\\p{L}+|номер\\p{L}*'),
  },
  {
    say: 'invents',
    en: [w('trust|believe|lying|lie|lies|made up|making (?:this|it|things|stuff) up|honest|telling the truth|are you sure'), w('(?:are|do|can|will|would) you|(?:trust|believe) (?:you|this|it|the answers?|your answers?|what you say)|(?:you|it|this) (?:is|are) (?:not )?(?:lying|made up|true|honest)|your answers?|the answers?')], ru: [w('врешь|обманываешь|обманешь|соврешь|наврешь|верить|доверять|выдумал\\p{L}*|придумал\\p{L}*'), w('ты|тебе|ответ\\p{L}*|приложени\\p{L}+|этому')],
    not: w('he|she|they|him|her|in|(?:trust|believe) me|believe (?:it|this)|он|она|они|ему|ей|им|почему|зачем'),
  },
  {
    say: ['is my data private', 'мои данные в безопасности'], // "where does what I type go"
    en: [w('where'), w('goes?|going|end up|stored|kept|sent'), w('what i|everything i|my (?:questions|words|answers|data|messages|chats)|all (?:of )?(?:this|that)')], ru: [w('куда|где'), w('деваешь|девается|деваются|уход\\p{L}+|попада\\p{L}+|отправля\\p{L}+|денется|храни\\p{L}+|идет|идут'), w('что я|мо\\p{L} (?:вопросы|слова|данные|сообщения|переписки)|все это')],
    not: w('should|can i|he|she|мне|он|она'),
  },
  {
    say: ['is it free', 'это бесплатно'], // "will I get a bill at the end of the month"
    en: [w('(?:will|do|am|would) i (?:going to )?(?:get|receive|send|be|have)'), w('(?:a|the) bill|billed|charged|invoice')], ru: [w('счет|чек'), w('придет|пришлют|пришлете')],
    not: w('for|when|who|from|за|когда|от'),
  },
  {
    say: ['hello', 'привет'], // "hello? is this thing on"
    en: [w('(?:is|are) (?:this|you|this thing|this app|the app) (?:\\p{L}+ )?(?:on|awake|ready)$|(?:is|are) (?:it|this|you|this thing|this app|the app) (?:\\p{L}+ )?working$')], ru: [w('(?:ты|это|оно|приложение) (?:\\p{L}+ )?(?:работаешь|работает|включено|включилось)$')],
    not: w('how|why|when|where|what|not|как|почему|когда|где|что|не|опять'),
  },
  {
    say: ['is it free', 'это бесплатно'],
    en: [w('pay|cost|costs|price|charges?|charging|owe|bill|expensive|free of charge'), w('this|it|app|application|you|program|here'), w('do|does|is|are|will|am|going')], ru: [w('платить|плачу|стоит|стоить|бесплатн\\p{L}+|платн\\p{L}+|снимут|спишут|заплатить|(?:деньги|денег) (?:\\p{L}+ )*(?:возьмут|берут|берешь|просят)|(?:возьмут|берут|берешь) (?:\\p{L}+ )*(?:деньги|денег)'), w('это|эта|этот|тут|здесь|приложени\\p{L}+|программ\\p{L}+|тебя|вас|вам|тебе|эту|этим|штук\\p{L}+')],
    not: w('(?:this|that|the|a|my|new) (?:ring|phone|battery|pool|ipad|tablet)|than|other|you (?:pay|owe|charge) me|they pay|pay you|attention|pay (?:him|her|them)|who|when|кто|когда|почему|стоит ли|не стоит|стоит (?:\\p{L}+ )?(?:телефон|айфон|планшет)|(?:телефон|айфон|планшет) стоит'),
  },
  {
    say: ['does it work offline', 'работает без интернета'],
    en: [w('internet|wifi|wi fi|online|offline|data plan|connection|airplane mode'), w('needs?|works?|use|uses|using|eats?|burn|without|have to|must|required?')], ru: [w('интернет\\p{L}*|инет\\p{L}*|вайфа\\p{L}+|офлайн|оффлайн|онлайн'), w('нужен|нужно|надо|без|работа\\p{L}+|обязательно')],
    not: w('why|when|who|опять|не работает|снова|my (?:internet|wifi|connection)|at work|we|почему|когда|кто|дома|у меня|нас|мы'),
  },
  {
    say: ['what can i ask', 'что можно спросить'], // "I don't get what I'm supposed to do here"
    en: [w('what|how'), w('(?:supposed to|have to|need to|do i|can i|should i|i) (?:do|use|start|begin) (?:(?:in )?here|with (?:this|it|you|this thing|this app))')], ru: [w('что|как|чего'), w('делать|начать|начинать'), w('с тобой|с этим|с приложением|с этой штукой')],
    not: w('when|if|about|he|she|they|мне с|когда|если|про|он|она'),
  },
  {
    say: ['what can i ask', 'что можно спросить'],
    en: [w('what'), w('type|write|ask|put|say'), w('(?:can|do|should|could|may|must|am) i|to (?:type|write|ask|put|say)'), w('here|this|it|you|in here')], ru: [w('что|чего|о чем|какие'), w('писать|спрашивать|спросить|печатать|вводить|написать'), w('тут|здесь|сюда|тебя|у тебя|тебе')],
    not: w('to (?:him|her|them)|him|her|them|when|if|about|ему|ей|им|когда|если|про'),
  },
  {
    say: ['how does this work', 'как это работает'],
    en: [w('how|explain|show me'), w('this|it|you|the app|this app|thing|here'), w('works?|working|functions?|use')], ru: [w('как|объясни\\p{L}*|расскажи\\p{L}*|покажи\\p{L}*'), w('это|этим|тут|здесь|ты|приложени\\p{L}+|все'), w('работа\\p{L}+|пользоваться|устроен\\p{L}*')],
    not: w('i work|work (?:out|with|for)|at work|to work|they|he|she|can (?:this|it) work|make (?:it|this) work|он|она|они|мы|на работе|мне работать'),
  },
  {
    say: 'talk',
    en: [w('(?:my|this|our|those) (?:\\p{L}+ )?questions?|(?:this|our) conversation|chat with you|(?:the|a) questions? i|(?:what|something|the things|things) i (?:just )?ask(?:ed)?'), w('where|delete|erase|remove|clear|gone|remember|keep|kept|saved?|find|back|disappear\\p{L}*')], ru: [w('(?:мой|мои|этот|эти|прошлый|прошлые|наш) (?:\\p{L}+ )?(?:вопрос\\p{L}*|разговор\\p{L}*)|что я (?:\\p{L}+ )?(?:спросила?|спрашивала?)'), w('где|удали|удалить|сотри|стереть|убери|убрать|помнишь|сохран\\p{L}+|пропал\\p{L}*|исчез\\p{L}*|куда')],
    not: w('who|we|кто|мы|teacher|exam|экзамен\\p{L}*'),
  },
  {
    say: 'missing',
    en: [w('chats|messages|texts|posts|photos|data|stuff|whats ?app|instagram|insta|ig|telegram|facebook|messenger|snaps|this|it|here'), w('why|how come|where'), w('only|not|empty|missing|gone|rest|blank|nothing')], ru: [w('чаты|переписк\\p{L}+|сообщени\\p{L}+|фотк?\\p{L}+|данны\\p{L}+|вацап\\p{L}*|ватсап\\p{L}*|вотсап\\p{L}*|инст\\p{L}*|телег\\p{L}*|тут|здесь'), w('почему|где|куда|чего'), w('нет|нету|пусто|не все|только|мало|пропал\\p{L}*|ничего нет')],
    not: w('i am|i do|i can|he|she|they|we|nobody|no one|anybody|anyone|people|me|work|works|working|я|он|она|они|мы|никто|никого|мне|меня|тебя|работа\\p{L}+'),
  },
];
/** The words of the topics that the looser reading may use, all together. */
const THEIR_OWN = w(`put|puts|also|have|notice|notified|notification|call|calls|phone|ring|dial|sink|toilet|water|pool|lake|river|sea|bath|floor|раковин\\p{L}+|унитаз\\p{L}*|вод\\p{L}{1,2}|озер\\p{L}+|мор\\p{L}|рек\\p{L}|позвонить|набрать|eyesight|eyes|glasses|poor|bad|vision|louder|repeat|eats?|uses|burn|battery|move|moves|transfer|change|switch|upgrade|different|next|along|scratch|goes|stored|sent|receive|invoice|billed|charged|awake|ready|supposed|зрение|глаза|очки|плохое|плохо|слышу|разговаривать|поменять|сменить|изменить|побольше|больше|смен\\p{L}+|поменя\\p{L}+|переедет|перейдет|перенес\\p{L}+|пропад\\p{L}+|заново|останется|куп\\p{L}+|могут|может|зайти|зайдет|зайдут|открыть|открыв\\p{L}+|заглян\\p{L}+|зале\\p{L}+|деваешь|дева\\p{L}+|уход\\p{L}+|попада\\p{L}+|отправля\\p{L}+|денется|храни\\p{L}+|идет|идут|слова|счет|чек|придет|пришлют|работаешь|включено|включилось|делать|начать|начинать|этой|${KIN}|${KIN_RU}|he|she|his|her|him|moms|dads|wifes|husbands|sons|daughters|sisters|brothers|ipad|` +
  'reads|sees|look|looks|looking|access|spy|check|watching|send|write|message|email|reply|aloud|loud|hear|hears|listen|listens|listening|recording|records?|eavesdrop\\p{L}*|pocket|second|same|trust|believe|lying|lie|lies|accurate|honest|telling|truth|true|sure|pay|costs?|price|charges?|charging|owe|bill|expensive|free|internet|wifi|wi|fi|online|offline|connection|airplane|mode|works?|working|use|using|required?|type|writing|explain|simple|functions?|pleasure|talks|press|push|button|tap|click|whom|texting|chatting|begin|start|' +
  'видит|видят|увидит|увидят|увидеть|читает|читают|прочит\\p{L}+|прочт\\p{L}+|прочесть|посмотреть|смотрит|подсмотр\\p{L}+|подгляд\\p{L}+|ей|ему|можешь|сможешь|будешь|умеешь|будет|напис\\p{L}+|напиш\\p{L}+|отправ\\p{L}+|пошли|послать|ответь|читать|читаешь|озвуч\\p{L}+|слышишь|слышит|слушаешь|слушает|подслушива\\p{L}+|записываешь|планшет\\p{L}*|айпад\\p{L}*|втор\\p{L}+|друг\\p{L}+|нов\\p{L}+|телефон\\p{L}*|перенести|поставить|врешь|обманываешь|обманешь|соврешь|наврешь|верить|доверять|выдумал\\p{L}*|придумал\\p{L}*|ответы|ответам|платить|заплатить|плачу|стоит|стоить|бесплатн\\p{L}+|платн\\p{L}+|снимут|спишут|деньги|денег|возьмут|берут|берешь|просят|штук\\p{L}+|интернет\\p{L}*|инет\\p{L}*|вайфа\\p{L}+|офлайн|оффлайн|онлайн|нужен|обязательно|работа\\p{L}+|писать|пишу|спрашивать|спросить|печатать|вводить|какие|объясни\\p{L}*|расскажи\\p{L}*|покажи\\p{L}*|пользоваться|устроен\\p{L}*|программ\\p{L}+|говорить|говорю|разговариваю|общаюсь|словами|просты\\p{L}+|' +
  'answer|answers|answering|reading|read|see|shows?|showing|bigger|larger|small|tiny|little|enlarge|hard|letters|writing|text|texts|font|print|words|talk|speak|speaking|talking|voice|mic|microphone|dictate|instead|quits?|dies|die|breaks?|lost|lose|stolen|steals?|broken|dead|drops?|falls?|smash|crash|crashes|replace|person|human|people|end|behind|conversation|chats?|delete|erase|remove|clear|remember|keep|kept|saved?|find|back|disappear\\p{L}*|closed?|messages|posts|photos|data|whats ?app|whats|instagram|insta|ig|telegram|facebook|messenger|snaps|empty|missing|rest|blank|happens?|everything|' +
  'букв\\p{L}+|шрифт\\p{L}*|текст\\p{L}*|мелк\\p{L}+|крупнее|покрупнее|увелич\\p{L}+|вижу|видно|разобрать|сделай|сделать|голос\\p{L}*|войс\\p{L}*|микрофон\\p{L}*|диктов\\p{L}+|надиктовать|наговорить|вслух|устно|кинуть|нажать|нажимать|отправить|записать|трубк\\p{L}+|сдохн\\p{L}+|слома\\p{L}+|разоб\\p{L}+|потеря\\p{L}+|украд\\p{L}+|утон\\p{L}+|умрет|упад\\p{L}+|накро\\p{L}+|сгор\\p{L}+|человек|люди|живой|живые|отвечает|ответит|ответите|вопрос\\p{L}*|разговор\\p{L}*|удали|удалить|сотри|стереть|убери|убрать|помнишь|сохран\\p{L}+|пропал\\p{L}*|исчез\\p{L}*|спросила?|спрашивала?|прошлы\\p{L}+|чаты|переписк\\p{L}+|сообщени\\p{L}+|фотк?\\p{L}+|данны\\p{L}+|вацап\\p{L}*|ватсап\\p{L}*|вотсап\\p{L}*|инст\\p{L}*|телег\\p{L}*|нету|пусто|мало');
const PAST = w('did|was|were|had|has been|[а-я]{3,}(?:лся|лась|лись)');

// ---------- a question held against them ----------

/** A greeting, a name I give, a sigh: it asks nothing and stands before what is asked. */
const GREETS = only("(?:(?:hi|hello|hey|yo|hiya|good|morning|afternoon|evening|day|there|dear|again|sorry|excuse|me|please|ok|okay|so|well|um|wait|bro|dude|lol|ngl|tbh|honey|sweetie|baby|sir|madam|maam|to|you|thank|thanks|алло|ало|але|привет|здравствуй|здравствуйте|добрый|доброе|день|утро|вечер|извините|простите|пожалуйста|скажите|подскажите|слушай|так|ну|а|эй|блин)(?: |$))+|(?:sorry )?my (?:english|russian) (?:is )?(?:\\p{L}+ )?(?:good|bad|poor)");
/** "This is Dale Hart", «меня зовут Вера»: a name after it, or a greeting before. */
const NAMED = /(?:^|\s)(?:[Tt]his is|[Mm]y name is|[Ii]['’]?m|I am|[Ii]t['’]?s|[Мм]еня зовут|[Ээ]то) \p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?\s*$/u;
const GREETED = /^(?:hi|hello|hey|good \p{L}+|алло|привет|здравствуйте|добрый \p{L}+)[\p{L}, ]{0,12} (?:this is|my name is|i['’]?m|меня зовут) \p{L}+$/iu;
const saysName = (sentence: string) => NAMED.test(sentence) || GREETED.test(sentence);
const HELLO = /^(?:hi|hello|hey|good (?:morning|afternoon|evening|day)|алло|ало|але|привет|здравствуй(?:те)?|добрый (?:день|вечер)|доброе утро)(?!\p{L})/u;
/** Said in passing, and no question of the app: "the soup was good, thank you". What asks for help is left to those who know (danger.ts). */
const PLEASANT = /^(?:thanks?|thx|many thanks|help|sos|please help|hi|hello|hey|hiya|good (?:morning|afternoon|evening|day)|how are you|спасибо|большое спасибо|помо\p{L}+|нужна помощь|привет|здравствуй|добр(?:ый|ое|ой)|как дела)(?!\p{L})/u;
/** It is the app that is spoken of, whatever stands before. */
const TO_APP = w('you|your|here|app|application|selfkeeper|ты|тебя|тебе|тобой|твои|твой|вы|вам|вас|здесь|тут|сюда|отсюда|приложени\\p{L}+|программ\\p{L}+|servers?|cloud|сервер\\p{L}*|облак\\p{L}+');
const ASKS = /^(?:(?:and|so|but|then|also|а|и|но|еще) )*(?:who|whom|whose|what|when|where|why|how|which|did|do|does|is|are|am|was|were|have|has|can|could|will|would|should|кто|кого|кому|что|чего|когда|где|куда|откуда|почему|зачем|сколько|как|какой|какая|какие|какую|чей|чья)(?!\p{L})|(?<!\p{L})(?:i need|i want to (?:know|find)|looking for|remind me|мне нужн[оаы]?|хочу (?:узнать|знать|найти))(?!\p{L})/u;
/** I have just got the app, and what now: "So I just downloaded this and I'm not sure what I'm supposed to do". */
const NEW_HERE = w('(?:downloaded|installed|got|opened|put|set up) (?:this|it|the app|this app|you|selfkeeper)|new (?:here|to this)|(?:скачала?|установила?|поставила?|открыла?|закачала?) (?:это |ваше |себе )?(?:приложение|программу|тебя|вас|selfkeeper)');
const WHAT_NOW = w('what (?:do|should|can|am) i|what now|now what|how (?:do|does|to)|explain|supposed to|where (?:do|to) (?:i )?(?:start|begin)|что (?:дальше|теперь|мне|делать|тут|здесь)|как (?:этим|тут|пользоваться)|объясни\\p{L}*|с чего начать');
const left = (piece: string, own?: RegExp): number => piece.split(' ').filter((word) => !COMMON.has(word) && !/^\d+$/u.test(word) && !own?.test(word)).length;

/** Said by somebody who may be having a hard time: no question about an app, whatever words it shares with one. */
const HEAVY = w('(?:am i|i am|so|all) (?:so |all )?(?:alone|lonely)|(?:when|if|once|after|before) i (?:am|will be) (?:gone|dead)|(?:when|if|once|after|before|until) i die|i am dying|not need (?:this|it|my)|я (?:совсем |тут |здесь )?(?:одна|один|одинок\\p{L}*)|(?:меня|мне) не стан\\p{L}+|(?:когда|если|пока|после того как) (?:я )?(?:умру|умираю)');
const NOBODY_DOES = w('nobody|no one|никто|никому');
const I_TYPE = w('what i (?:\\p{L}+ )?(?:enter|type|write|ask|say|put)|что я (?:\\p{L}+ )?(?:пишу|печатаю|спрашиваю|ввожу)');
/** The topic of one piece of the question, or null. `opens`: nothing was told before it. */
function topicOf(piece: string, opens: boolean): Topic | null {
  return TOPICS.find((one) => (isCyrillic(piece) ? one.ru : one.en).test(piece) && !one.not?.test(piece) && left(piece, one.own) <= (one.spare ?? 0) && (opens || TO_APP.test(piece))
    && (one.self || TO_APP.test(piece) || I_TYPE.test(piece) || /(?<!\p{L})(?:it|this|это|этим|этого)(?!\p{L})/u.test(piece))) ?? null;
}

/** By its words alone; what is asked of the talk itself is told in the past ("where did my question go"). */
function looselyOf(piece: string): Loosely | null {
  const russian = isCyrillic(piece);
  if (piece.split(' ').length > 16 || left(piece, THEIR_OWN)) return null;
  return LOOSELY.find((one) => (russian ? one.ru : one.en).every((need) => need.test(piece)) && !one.not?.test(piece) && (one.say === 'talk' || !PAST.test(piece))) ?? null;
}
/** What the app says of itself, when that is what is asked in any words, or null. `sure`: asked before my life is looked through, so that only a
 * question of one piece with no other word in it counts. */
export function appAsked(question: string, android = false, today = '', sure = false): Answered | null {
  if (question.length > 400) return null;
  const read = written(question);
  if (HEAVY.test(read) || (NOBODY_DOES.test(read) && !question.includes('?') && !/(?<!\p{L})(?:app|selfkeeper|приложени\p{L}+)(?!\p{L})/u.test(read))) return null;
  const russian = isCyrillic(question);
  const sentences = question.split(/[.!?…;\n]+/u).map((one) => one.trim()).filter((one) => /\p{L}/u.test(one));
  const answered = (one: { say: string } & Partial<Answered>): Answered => ({ kind: 'answer', from: 'app', lines: [], rest: [], sure: true, ...one });
  const say = (what: Topic['say']): Answered | null => (typeof what === 'string' ? answered(sayOf(what, russian, android)) : aboutTheApp(what[russian ? 1 : 0], android, today));
  let opens = true;
  let found: Answered | null = null;
  for (const sentence of sentences) {
    const all = pieces(sentence);
    const greets = GREETS.test(all[0] ?? '') || saysName(sentence);
    if (greets && !topicOf(all[0], opens)) continue;
    let its: Answered | null = null;
    for (const piece of all) {
      const unread = /(?<!\p{L})(?:add|connect|link|hook up|import|sync|подключить|добавить|привязать|закинуть|загрузить|импортировать)(?!\p{L})/u.test(piece) ? unreadIn(piece) : null;
      const topic = unread ? null : topicOf(piece, opens);
      if (unread && left(piece) <= 6) its = aboutTheApp(russian ? `как добавить ${unread}` : `how do i add ${unread}`, android, today);
      else if (topic && !(sure && left(piece, topic.own))) its = say(topic.say);
      // the plain question of theapp.ts with a greeting before it or a reason after it
      else its = piece.split(' ').length > (sentences.length > 1 ? 2 : 1) && !PLEASANT.test(piece) && (TO_APP.test(piece) || opens) ? aboutTheApp(piece, android, today) : null;
      if (its) break;
    }
    if (!its && opens && !sure) {
      const loose = all.map((piece) => (piece.split(' ').length > (russian ? 1 : 2) ? looselyOf(piece) : null)).find(Boolean);
      if (loose) its = say(loose.say);
    }
    // something of my life is asked beside it: that is the question
    if (!its && ASKS.test(all[0] ?? '') && left(all[0]) > 1) return null;
    found = found && !its ? found : its ?? found;
    if (!greets && left(all[0] ?? '', THEIR_OWN)) opens = false; // "They fixed my tooth", and not "I'm a little lost"
  }
  if (found) return found;
  if (NEW_HERE.test(read) && WHAT_NOW.test(read) && !sure) return aboutTheApp(russian ? 'что можно спросить' : 'what can i ask', android, today);
  // "Good evening. This is Dale": only a greeting
  return sentences.length && sentences.every((one) => GREETS.test(written(one)) || saysName(one)) && HELLO.test(written(sentences[0])) ? aboutTheApp(russian ? 'привет' : 'hello', android, today) : null;
}
