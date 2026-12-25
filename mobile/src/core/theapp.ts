// Questions about Selfkeeper itself: "What can I ask?", "Is this private?", "Who are you?", "How do I add WhatsApp?",
// "Help", in English and Russian. They are the first thing a new person types, and nothing in my life answers them: the
// search found "Shall we go to Lisbon again?" for "What can I ask you?". Each is answered in a sentence or two that the
// app's own pages say as well, with a button to the page that says more. A question counts only when it is made of such
// words from its first to its last: "Is it safe to walk in Lisbon?" goes on to the search.
//
// Phone only, like the pages behind the buttons.

import { yearComing } from './coming.ts';
import { joined } from './dates.ts';
import type { Reply } from './lead.ts';
import type { KeptKind } from './me.ts';
import { SOURCES } from './sources.ts';
import { isCyrillic } from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;
const whole = (...patterns: string[]) => new RegExp(`^(?:${patterns.join('|')})$`, 'u');

/** Small letters, "ё" as "е", no punctuation. */
const cleaned = (question: string) =>
  question.toLowerCase().replace(/[’‘`]/g, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}'+]+/gu, ' ').trim();
/** Without the words a question may start with: "So, is this private?" */
const started = (q: string) => q.replace(/^(?:(?:so|ok|okay|and|but|hey|hi|hello|please|now|wait|well|um|а|и|ну|так|слушай|скажи|привет|пожалуйста)\s+)+(?=\S)/u, '');

const IT = "(?:you|this|it|this app|the app|this thing|selfkeeper|my digital self)";
const MINE = '(?:(?:all |all of )?(?:my|the|this|these) )?(?:data|stuff|things|information|info|messages|chats|texts|photos|pictures|notes|diary|posts|answers|questions|words|life)';
const ANY = `(?:this|it|that|them|these|everything|anything|something|it all|all of it|all this|all of this|${MINE}|what i (?:write|type|ask|say|wrote|typed|asked|said)(?: here)?)`;
const HERE = '(?: (?:here|in here|in this app|in the app|in selfkeeper|with you|to you|on this phone|on my phone))?';
const AWAY = '(?: (?:anywhere|somewhere|outside|online|out|to (?:anyone|someone|anybody|others|other people|apple|google|a server|your server|your servers|the cloud|the internet|the web|you)|with (?:anyone|someone|anybody|others|other people|apple|google)|in the cloud|on (?:a|your|the) servers?|on the internet|(?:for|to) (?:training|train ai|train)))*';
const ALL_RU = '(?:это|это все|все это|тут все|все|приложение|это приложение|selfkeeper|мои данные|мои сообщения|мои переписки|мои фото|мои заметки)';

/** Where my data goes. */
const PRIVATE = whole(
  'privacy(?: policy)?', 'security', 'data privacy',
  `(?:is|are) (?:${ANY}|${IT}) (?:really |still |all |kept |completely |totally |fully |100 )*(?:private|safe|secure|secret|confidential)${HERE}`,
  `how (?:private|safe|secure) (?:is|are) (?:${ANY}|${IT})${HERE}`,
  `(?:is|are) ${ANY} (?:ever |being |getting )*(?:sent|shared|uploaded|sold|stored|saved|kept|backed up|collected|used|online)${HERE}${AWAY}`,
  `(?:do|does|will|can|could|would|are|is) ${IT} (?:ever |really |secretly |going to |gonna )*(?:send|share|sell|upload|store|save|keep|collect|track|use|see|read|sending|sharing|selling|uploading|storing|saving|keeping|collecting|tracking|using|reading|spy on|spying on|listening to)(?: (?:me|${ANY}))?${AWAY}${HERE}`,
  `(?:does|do|will|can|could) ${ANY} (?:ever )?(?:leave|go|get out|get sent|get shared|get uploaded)(?: (?:my|this|the) (?:phone|iphone|device))?${AWAY}`,
  `where (?:is|are|does|do) ${ANY} (?:kept|stored|saved|go|live|sent|end up)${AWAY}`,
  `where (?:do|does) ${IT} (?:keep|store|save|send) ${ANY}`,
  `what (?:do|does|will) ${IT} do with ${ANY}`,
  `(?:это |насколько это |здесь |тут )?(?:приватно|безопасно|конфиденциально|секретно)(?: ли это| ли здесь)?`, 'приватность', 'конфиденциальность', 'безопасность',
  `${ALL_RU} (?:в безопасности|безопасно|приватно|защищено|защищены|приватны)`,
  `(?:куда|где) (?:отправляются|уходят|идут|хранятся|хранится|лежат|лежит|сохраняются|сохраняется) ${ALL_RU}`,
  `${ALL_RU} (?:куда то |куда нибудь )?(?:отправляются|отправляется|уходят|уходит|передаются|передается|хранятся|хранится)(?: (?:куда то|куда нибудь|в интернет|в облако|на сервер|в облаке|на сервере|кому то|кому нибудь))?`,
  `(?:ты|приложение|это приложение|selfkeeper) (?:куда то |куда нибудь )?(?:отправляешь|отправляет|передаешь|передает|продаешь|продает|собираешь|собирает|хранишь|хранит|сохраняешь|сохраняет|читаешь|читает) (?:куда то |куда нибудь |кому то |кому нибудь )?${ALL_RU}(?: (?:куда то|куда нибудь|кому то|кому нибудь))?`,
);
/** Whether it is encrypted: a yes or no, and who does it. */
const ENCRYPTED = whole(
  'encrypted', 'encryption', `(?:is|are) (?:${ANY}|${IT}) (?:really |all |also |still |ever |being |end to end )*encrypted${HERE}${AWAY}`,
  `(?:do|does|will|can) ${IT} (?:ever |really )?(?:encrypt|use encryption)(?: ${ANY})?${HERE}`, `(?:is there|do you have|does it have|does (?:selfkeeper|this app|the app) have) (?:any )?encryption${HERE}`,
  `(?:${ALL_RU} |данные |здесь |тут |ли |это )*(?:зашифрован[аоы]?|шифруется|шифруются)(?: (?:ли|${ALL_RU}|данные|здесь|тут))*`, `(?:ты |приложение |selfkeeper )*(?:шифруешь|шифрует)(?: (?:${ALL_RU}|данные))?`, '(?:есть ли |есть |здесь |тут )*шифрование(?: здесь| тут)?',
);
/** How to take it with me: a file, a computer, a new phone. */
const MY_OUT = `(?:${ANY}|(?:my |the )?(?:selfkeeper )?(?:backup|copy))`;
const OUT = whole(
  `(?:(?:how (?:do|can|could|would|to)(?: i| we)?|can (?:i|we|you)|could i|will i be able to|is there (?:a|any) way to|is it possible to|i want to|let me|where (?:do|can) i) )?(?:get|take|move|copy|transfer|save|send|pull|bring|back up|export) ${MY_OUT}${HERE}(?: back)?(?: (?:out|elsewhere|somewhere else|anywhere else|with me|(?:out of|from) (?:here|it|this|this app|the app|selfkeeper|this phone|my phone)|(?:to|onto|on|in|into|as|for) (?:an? |my |the |another |some )*(?:new |other |old |next )?(?:file|files|computer|laptop|pc|mac|phone|iphone|ipad|android|device|drive|icloud|icloud drive|google drive|csv|json|pdf)))+`,
  `(?:(?:how (?:do|can|could|to)(?: i| we)?|can (?:i|we|you)|is there (?:a|any) way to|i want to) )?(?:(?:export|back up)(?: ${MY_OUT})?|back ${ANY} up)${HERE}`,
  `(?:what|what (?:happens|will happen|about)|will i lose ${ANY}|do i lose ${ANY})(?: (?:to|with) ${ANY})?${HERE} (?:if|when) i (?:get|buy|have|switch to|change to|move to|lose|break|change|replace) (?:an? |my |to )*(?:new |other |another )?(?:phone|iphone|phones|device)`,
  `(?:how (?:do|can) i )?(?:move|switch|change|go)(?: (?:this|it|selfkeeper|everything|my data))? (?:to|over to) (?:an? |my |another )*(?:new |other )?(?:phone|iphone|device)`,
  `(?:как |можно |можно ли |хочу |где )*(?:выгрузить|экспортировать|вытащить|забрать|сохранить|перенести|скопировать|скачать) ${ALL_RU}(?: (?:отсюда|из приложения|из selfkeeper|из телефона|в файл|файлом|на компьютер|на другой телефон|на новый телефон|себе|обратно))+`,
  `(?:как |можно |можно ли |хочу )*(?:экспортировать|выгрузить)(?: ${ALL_RU})?`, 'экспорт(?: данных| моих данных)?',
  `(?:а )?(?:что )?(?:(?:будет|станет|случится) )?(?:с (?:моими )?данными )?(?:если|когда) (?:я )?(?:куплю|поменяю|сменю|потеряю|сломаю|заменю) (?:новый )?(?:телефон|айфон|iphone)`,
);
/** Who can read it. */
const SEEN = whole(
  `who (?:else )?(?:can|could|will|gets to|is able to) (?:see|read|access|look at|open|hear) ${ANY}${HERE}`,
  `who (?:else )?(?:has|gets) access(?: to ${ANY})?${HERE}`,
  `can (?:anyone|anybody|someone|somebody|others|other people|people|strangers|apple|google|hackers|the developers?|my \\p{L}+)(?: else)? (?:see|read|access|look at|open|hear) (?:${ANY}|me)${HERE}`,
  `кто (?:еще )?(?:это |все это |мои данные |мои сообщения )?(?:видит|читает|может видеть|может читать|может увидеть|может прочитать|может прочесть|увидит|прочитает)(?: ${ALL_RU})?`,
  `кто нибудь (?:это )?(?:видит|читает|увидит|прочитает)(?: ${ALL_RU})?`,
);
const FREE = whole(
  `(?:is|are) ${IT} (?:really |still |completely |totally |always )*(?:free|paid)(?: forever| to use)*`,
  `(?:how much|what) (?:does|do|is|will|would) ${IT} (?:cost|going to cost|the price)(?: me)?`,
  `(?:do|will|must|should) i (?:have to |need to |ever )*pay(?: for ${IT})?(?: later)?`,
  'is there (?:a |any )*(?:subscription|fee|paid version|premium|premium version|pro version|trial)', 'are there (?:any )?ads',
  '(?:это |приложение |selfkeeper )*(?:бесплатно|бесплатное|платно|платное)', '(?:сколько|и сколько) (?:это |приложение |selfkeeper )*стоит(?: это| приложение| selfkeeper)?', '(?:надо|нужно) ли (?:за это )?платить',
);
/** What answers me. */
/** "Do I need an account?" */
const ACCOUNT = whole(
  `(?:do|will|must) i (?:need|have|want) (?:to )?(?:have |make |create |open |set up )?(?:an? )?(?:account|login|password|email|subscription)(?: (?:for|to use) ${IT})?`,
  `(?:do|must) i (?:need to |have to )?(?:sign up|sign in|log in|register|subscribe|pay)(?: (?:for|to use|to) ${IT})?`,
  `(?:does|do|is) ${IT} (?:need|require|have) (?:an? )?(?:account|login|registration|subscription)`,
  '(?:мне )?(?:нужен|нужна|нужно|надо)(?: ли)?(?: мне)? (?:аккаунт|учетная запись|регистрация|регистрироваться|подписка|пароль)', '(?:аккаунт|регистрация|подписка) (?:нужен|нужна|обязательна)',
);
/** "Do I need the internet?", "Do you work offline?" */
const OFFLINE = whole(
  `(?:do i need|(?:does|do) ${IT} (?:need|use|require)) (?:the |an? )?(?:internet|wifi|wi fi|connection|internet connection|network)(?: (?:for ${IT}|to use ${IT}))?`,
  `(?:does|do|will|can) ${IT} (?:work|run)(?: (?:when i am|when im|if i am))? (?:offline|without (?:the |an? )?(?:internet|wifi|wi fi|connection|internet connection|network)|in airplane mode|on a plane)`,
  `is ${IT} offline`, '(?:оно |это |ты |приложение |selfkeeper )?работает(?:шь)?(?: ли)?(?: оно| приложение)? (?:без интернета|офлайн|оффлайн|в самолете)', '(?:мне )?нужен(?: ли)? (?:интернет|вайфай)',
);
/** "Does it work on Android?", "Is there a computer version?" */
const DEVICE = '(?:an? |my |the )?(?:android|iphone|ipad|ios|phone|tablet|mac|macbook|pc|windows|linux|laptop|computer|desktop)(?: phone| app| version| computer)?';
const RUNS_ON = whole(
  `(?:does|do|will|can) ${IT} (?:also )?(?:work|run)(?: also| too)? (?:on|with) ${DEVICE}(?: too| as well)?`, `(?:is there|do you have) ${DEVICE}`, `is ${IT} (?:available |out )?(?:on|for) ${DEVICE}`,
  '(?:оно |это |ты |приложение |selfkeeper )?работает(?:шь)?(?: ли)?(?: оно| приложение)? на (?:android|андроиде?|айфоне|iphone|компьютере|ноутбуке|маке|mac|windows|планшете|ipad)', '(?:а )?(?:есть|существует)(?: ли)? (?:версия )?(?:для|на) (?:android|андроида?|айфона|iphone|компьютера|ноутбука|мака|mac|windows)',
);
const AI = whole(
  '(?:are you|am i talking to) (?:an? |just an? |some )*(?:ai|artificial intelligence|bot|robot|machine|computer|program|llm|chatbot|language model|model|chatgpt|claude|gemini|siri|apple intelligence)(?: or (?:an? )?(?:human|person|real|me))?',
  `is ${IT} (?:an? |just |using )*(?:ai|artificial intelligence|bot|chatbot|chatgpt|claude|gemini)`,
  `(?:do|does|are|is) ${IT} (?:use|using|run on|running on|need|have|powered by|based on) (?:an? |any )*(?:ai|artificial intelligence|ai model|language model|llm|model|machine learning|chatgpt|claude|gemini|apple intelligence)`,
  `(?:what|which|whose) (?:ai|model|models|ai model|llm) (?:are|is|do|does) ${IT}(?: (?:use|using|run on|running on))?`,
  '(?:ты |это |тут |ты это )(?:ии|бот|робот|нейросеть|искусственный интеллект|чат бот|чатбот|chatgpt|claude|gemini|siri)(?: или человек)?',
  `(?:ты |приложение |selfkeeper |здесь |тут )*(?:используешь|использует|используется|работаешь на|работает на) (?:ии|нейросеть|искусственный интеллект|chatgpt)`,
);
const WHAT = whole(
  `(?:who|what) (?:are|is) (?:you|this|selfkeeper|this app|the app|this thing|my digital self|a digital self)(?: exactly| really| for| all about| about)*`,
  "(?:what|who)(?:'s|s) (?:this|this app|the app|this thing|selfkeeper|my digital self|a digital self)(?: for| about| all about)*",
  `what (?:do|does) (?:selfkeeper|this app|the app|this thing) do`,
  '(?:are you|am i talking to) (?:really )?(?:me|myself|real|human|a human|a person|a real person|alive|my twin|my digital twin|my digital self|someone|somebody|anyone)',
  `(?:tell me|explain) (?:about |more about )?(?:yourself|selfkeeper|this app|the app|what this is|what you are)`, 'about', 'introduce yourself',
  '(?:кто|что) (?:же )?(?:ты|это)(?: (?:такой|такая|такое|за приложение))?', 'ты (?:кто|что)(?: такой| такая| такое)?', 'что (?:такое |за приложение )(?:selfkeeper|это|это приложение)?', 'ты (?:это )?(?:я|человек|настоящий|живой|живая|реальный)', 'расскажи о себе', 'расскажи про (?:себя|приложение|selfkeeper)',
);
const HOW = whole(
  `how (?:do|does|did|can|would) ${IT} (?:actually |even )?(?:work|know|know this|know that|know it|know all this|know these things|find this|find that|find out|do this|do that|do it|answer|answer me|answer this|answer questions)`,
  `how (?:this|it|selfkeeper|this app|the app) works`,
  `where (?:does|do|did) (?:this|it|that|these|this answer|that answer|the answers?|all this|all of this) come from`, "where(?:'s| is) (?:this|it|that|this answer|the answer|all this) from", `where (?:do|did) you get (?:this|that|it|all this|these|the answers?|your answers?|your data)(?: from)?`,
  `how do you know(?: (?:about )?me)?`,
  'как (?:ты |это |оно |приложение |selfkeeper |все это )*(?:работаешь|работает|устроено|устроен)(?: это| приложение| selfkeeper)?', 'откуда (?:ты )?(?:это |все это )?(?:знаешь|взялось|взято|берется|известно)(?: это| все это)?', 'откуда (?:это|ответ|ответы|данные)',
);
/** "What can I do?" alone may be about anything, so it needs "here" or "with this". */
const ASK = whole(
  `what (?:else |all )?(?:can|could|should|do|may|shall|might) (?:i|we) (?:ask|type|write|say|try)(?: (?:you|here|in here|this|it|now|next|first|about|for|with (?:this|you|it|selfkeeper|this app|the app)|this app|the app|selfkeeper))*`,
  `what (?:else )?can i do (?:here|in here|with this|with you|with it|with this app|with selfkeeper|in this app|in selfkeeper)`,
  `what (?:else )?(?:can|could|do) you (?:do|answer|know|help with|help me with|tell me|offer)(?: (?:here|now|for me))*`, `what (?:can|could) ${IT} (?:do|answer|tell me|help with|help me with)(?: (?:here|now|for me))*`,
  `what (?:kind of |sort of |kinds of |sorts of )?(?:questions|things) (?:can|could|should|do) (?:i|you) (?:ask|answer)(?: (?:you|here))*`,
  `how (?:do|can|should|to)(?: i| we)? (?:use|start|begin|ask|get started|talk to)(?: (?:this|you|it|this app|the app|selfkeeper|with this|with you|questions|a question|something|here))*`,
  'where (?:do|should|can) i (?:start|begin)', '(?:give me |show me |any |some |an? |more )*(?:examples?|example questions?|suggestions|ideas|tips)(?: please| of questions)*', 'what are you for', 'what are you able to do',
  'menu', 'commands', 'options', 'instructions', 'tutorial', 'test', 'testing', 'start',
  '(?:что|о чем|про что|чего) (?:еще )?(?:можно |я могу |мне |здесь |тут |тебя |у тебя )*(?:спросить|спрашивать|написать|узнать|спросить тебя)(?: (?:тебя|здесь|тут|у тебя|сначала))*', 'что (?:ты |приложение |оно |selfkeeper )(?:умеешь|умеет|можешь|может|знаешь|знает)(?: делать)?', 'как (?:этим |тобой |приложением |этим приложением )?пользоваться(?: этим| приложением| тобой)?', 'с чего начать', '(?:дай |покажи )?(?:примеры?|примеры вопросов)', 'что (?:здесь|тут) можно(?: делать| сделать)?', 'что делать дальше',
);
/** It may be about the app or about me, so the way to a person comes first. */
const HELP = whole(
  '(?:i|we) (?:really |just )*need (?:some |your |a little |any )*help(?: (?:now|please|right now|with this|here|with this app|with selfkeeper))*',
  '(?:help ?)+(?:me ?)?(?: ?(?:please|now|out|here|with this|with this app|with selfkeeper))*', '(?:can|could|will|would) (?:you|anyone|anybody|someone|somebody) (?:please )?help(?: me| us)?(?: (?:please|now|out|with this))*', 'how can you help(?: me)?',
  '(?:мне |срочно |очень )*(?:нужна |нужна срочная )?помощь', 'нужна помощь', 'помоги(?:те)?(?: (?:мне|пожалуйста|срочно))*', '(?:ты )?(?:можешь|можете) (?:мне )?помочь', 'как ты можешь (?:мне )?помочь',
);
/** Said when someone needs a person now. */
const NOW = whole('(?:sos ?)+', "(?:it's |its |this is |i have )?(?:an? )?emergency", '(?:please )?call (?:911|999|112|988|an? ambulance|the police|for help)', 'спасите(?: (?:меня|помогите))*', '(?:срочно )?(?:вызови(?:те)?|вызвать) (?:скорую|полицию)');
const THANKS = whole('(?:thanks|thank you|thx|thank u|many thanks|great thanks|ok thanks)(?: (?:a lot|so much|very much|again|you|selfkeeper|me|for (?:this|that|it)))*', '(?:большое |огромное )?спасибо(?: (?:большое|тебе|огромное|за это))*');
const HELLO = whole(
  "how are you(?: (?:doing|today|now))*", "how(?:'s| is) it going", "what's up|sup|wassup", '(?:как )(?:дела|ты|поживаешь|жизнь)(?: (?:сегодня|сейчас))?',
  '(?:hi|hello|hey|hiya|howdy|yo|greetings|good (?:morning|afternoon|evening|day))(?: (?:hi|hello|there|you|again|selfkeeper|me|myself|digital self|my digital self|everyone))*',
  '(?:привет|приветик|хай|салют|здравствуй|здравствуйте|доброе утро|добрый день|добрый вечер|доброй ночи)(?: (?:привет|тебе|снова|selfkeeper|я|всем))*',
);

const SERVICE_NAMES = [...SOURCES.map((s) => s.name.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '')).flatMap((name) => [name, ...name.split(' ')]), 'messenger', 'imessages?', 'notes', 'texts?', 'sms', 'chats?', 'messages?', 'photos?', 'pictures?', 'data', 'files?', 'downloads?', 'archive', 'export', 'calendar', 'contacts?', 'health', 'steps', 'sleep', 'reminders', 'books', 'music', 'movies', 'posts', 'diary', 'journal', 'tiktok', 'snapchat', 'discord', 'viber', 'signal', 'gmail', 'emails?', 'apple music', 'youtube', 'claude', 'gemini', 'vk'];
const SERVICE_NAMES_RU = 'сообщени[а-я]*|сообщеньк[а-я]*|смс|фото|фотографи[а-я]*|заметк[а-я]*|переписк[а-я]*|чат[а-я]*|данны[а-я]*|файл[а-я]*|архив[а-я]*|календар[а-я]*|контакт[а-я]*|шаг[а-я]*|здоровь[а-я]*|дневник[а-я]*|пост[а-я]*|музык[а-я]*|книг[а-я]*|вотсап|ватсап|телеграм|телеграмм|инстаграм|фейсбук|вк|вконтакте';
const FILL = "my|all|the|more|old|new|other|in|into|here|to|from|on|off|and|of|or|it|this|you|app|selfkeeper|iphone|phone|computer|mac|pc|another|service|services|apps|accounts?|please|too|again|google's|apple's|own|life|past";
const FILL_RU = 'мои|мой|мою|все|всю|весь|сюда|в|из|с|со|и|еще|новые|старые|другие|приложение|selfkeeper|айфона|телефона|компьютера|свои|себя|тебе|к|на|другой|сервис';
const ADD = whole(
  `(?:(?:how|where) (?:do|can|could|to|should|would)(?: (?:i|we|you))?|can (?:i|we|you)|i want to|let me)? ?(?:add|import|connect|upload|bring in|bring|put|load|sync|link|include|transfer|give you|give it|get|export|download)(?: (?:${FILL}|${SERVICE_NAMES.join('|')}))+`,
  `(?:how|where) (?:do|can|should) i (?:add|import|connect|upload|sync)`,
  `(?:как|куда|где|можно|можно ли|хочу) (?:мне )?(?:добавить|подключить|загрузить|импортировать|перенести|залить|закинуть|привязать)(?: (?:${FILL_RU}|${SERVICE_NAMES_RU}|${SERVICE_NAMES.join('|')}))*`,
);
/** What it is that I want to add, for the words of the answer: my iPhone's own messages and notes come in another way. */
const OF_THE_PHONE = /\b(?:imessages?|messages?|texts?|sms|notes)\b|сообщени|смс|заметк/u;

/** "How do I add a birthday?", "Where can I put in Leo's birthday?" */
const ADD_DATE = whole(
  "(?:(?:how|where) (?:do|can|could|to|should)(?: (?:i|we))?|can i|i want to) ?(?:add|enter|put in|put|write down|write|save|set|type in|type|note down)(?: (?:a|an|the|my|our|another|new|more|someone's|somebody's|people's|\\p{L}+'s))* (?:birthdays?|anniversar(?:y|ies)|dates?)(?: (?:to|in|on|into) .+)?",
  '(?:(?:как|где|куда|можно|можно ли|хочу) )?(?:мне )?(?:добавить|записать|внести|вписать|указать)(?: (?:чей то|свой|мой|еще один))? (?:день рождения|дни рождения|дату|даты|годовщину)(?: \\p{L}+)?',
);
/** Reminded of a date, not to do something ("remind me to call Leo" is a plan), and not of what was ("about our trip"). */
const OF_DATES = "(?:about|of|on|before|when|for) (?:.+ )?(?:birthdays?|dates?|anniversary|anniversaries|events?|holidays?|appointments?|something|things?|anything)(?: .+)?";
/** "Can you remind me?", "Do you send notifications?" */
const REMINDS = whole(
  `(?:can|could|will|would|do|does) (?:you|it|selfkeeper|this app|the app) (?:please |also |ever )*(?:(?:remind|notify|alert) me(?: ${OF_DATES})?|send(?: me)? (?:any )?(?:reminders?|notifications?|alerts?)(?: .+)?)`, 'are there (?:any )?(?:reminders|notifications|alerts)(?: here)?',
  '(?:(?:ты|можешь|можешь ли|умеешь|будешь|selfkeeper|приложение) )+(?:мне )?(?:(?:напоминать|напомнить|напоминаешь|напоминает)(?: (?:мне )?(?:о|об|про) (?:дн(?:е|ях|и|ень) рождени[яй]|дат\\p{L}*|годовщин\\p{L}*|праздник\\p{L}*))?|присылать уведомления|присылаешь уведомления)', '(?:есть|есть ли) (?:(?:тут|здесь) )?(?:напоминания|уведомления)',
);

const DELETE = whole(
  `(?:(?:how (?:do|can|to)(?: i| we)?|can (?:i|you)|could you|will you|i want to|please) )?(?:delete|erase|remove|wipe|clear|reset|forget) (?:everything|it all|all of it|all of this|all this|all|this app|the app|you|${MINE}|my account|my history|me)${HERE}(?: from (?:here|this phone|my phone|selfkeeper|this app|the app))?`,
  '(?:how (?:do|can) i |i want to |can i )?start (?:over|again from scratch|from scratch)', `(?:how (?:do|can) i |i want to )?(?:uninstall|get rid of) (?:this|it|selfkeeper|this app|the app|you)`,
  '(?:как |можно |можно ли |хочу )?(?:удалить|удали|стереть|сотри|очистить|очисти|забудь) (?:все|все это|все данные|все мои данные|мои данные|приложение|меня|историю)(?: (?:отсюда|здесь|с телефона))?', '(?:как |хочу )?начать (?:все )?(?:сначала|заново)',
);

// ---------- what the companies know ----------

/** Whose copy each kind came from, and what a Russian answer calls it. WhatsApp's chats and Apple's Health aren't here:
 * they come from my own phone, and those companies say they can't read them. */
const HAD: Record<string, [company: string, russian: string]> = {
  searches: ['Google', 'поиск'], 'location history files': ['Google', 'мои места'], 'YouTube videos watched': ['Google', 'просмотры на YouTube'], 'calendar events': ['Google', 'календарь'], 'Keep notes': ['Google', 'заметки'],
  'Facebook posts': ['Facebook', 'посты'], 'Messenger chats': ['Facebook', 'переписки'],
  'Instagram posts': ['Instagram', 'посты'], 'Instagram stories': ['Instagram', 'сторис'], 'Instagram chats': ['Instagram', 'переписки'],
  'X posts': ['X', 'посты'], 'Telegram chats': ['Telegram', 'переписки'], 'songs played (Spotify)': ['Spotify', 'музыка'], 'Netflix titles watched': ['Netflix', 'просмотры'],
  'books read': ['Goodreads', 'книги'], 'AI chats': ['ChatGPT', 'разговоры'], 'LinkedIn positions': ['LinkedIn', 'работа'], 'periods (Flo)': ['Flo', 'цикл'],
};
/** What a company is called when I type it. Meta is both of its apps here. */
const CALLED: Record<string, string[]> = {
  google: ['Google'], гугл: ['Google'], youtube: ['Google'], ютуб: ['Google'], facebook: ['Facebook'], фейсбук: ['Facebook'], instagram: ['Instagram'], инстаграм: ['Instagram'], meta: ['Facebook', 'Instagram'], мета: ['Facebook', 'Instagram'], twitter: ['X'], твиттер: ['X'], x: ['X'],
  telegram: ['Telegram'], телеграм: ['Telegram'], spotify: ['Spotify'], netflix: ['Netflix'], goodreads: ['Goodreads'], chatgpt: ['ChatGPT'], openai: ['ChatGPT'], linkedin: ['LinkedIn'], flo: ['Flo'],
};
const WHOSE = `(${Object.keys(CALLED).join('|')}|companies|they|all these companies|the companies|big tech|these apps|компании|они|все эти компании|корпорации)`;
const KNOWS = whole(
  `(?:what|how much) (?:do|does|did|has|have) ${WHOSE} (?:really |actually |already )?(?:know|knows|have|has|got|keep|store|collect|collected|remember)(?: (?:on|about|of|from))? me`,
  `what (?:data|information) (?:do|does|did|has|have) ${WHOSE} (?:have|keep|store|collect|collected|got)(?: (?:on|about|of|from))? me`,
  `(?:что|сколько) ${WHOSE} (?:про меня |обо мне |на самом деле )?(?:знает|знают|хранит|хранят|собрал|собрали|собирает|собирают|помнит)(?: (?:обо мне|про меня))?`,
);
const WHO_HAS = whole('(?:who|which companies|what companies) (?:has|have|knows|know|collects|collect)(?: (?:the most|most))? (?:my data|about me|data about me|data on me)', '(?:у кого|у каких компаний) (?:есть )?мои данные', 'кто (?:собирает|хранит) мои данные');

/** "What does Google know about me?": what was in the copy I got from it, a line for each kind, so at least that much. Null
 * when the question is another one. `kept` is everything Selfkeeper has read (me.ts: keptKinds). */
export function whatTheyHad(question: string, kept: () => KeptKind[]): Answered | null {
  const q = started(cleaned(question));
  const named = KNOWS.exec(q);
  if (!named && !WHO_HAS.test(q)) return null;
  const russian = isCyrillic(q);
  const answer = (en: string, ru: string, open: Answered['open']): Answered => ({ kind: 'answer', say: russian ? ru : en, from: 'app', lines: [], rest: [], sure: true, open });
  const wanted = CALLED[named?.slice(1).find(Boolean) ?? ''] ?? null;
  const all = kept().filter(({ what }) => HAD[what]);
  const mine = wanted ? all.filter(({ what }) => wanted.includes(HAD[what][0])) : all;
  const names = [...new Set((mine.length ? mine : []).map(({ what }) => HAD[what][0]))];
  if (!mine.length) {
    const who = wanted ? joined(wanted) : null;
    return answer(
      who ? `I haven't added my copy from ${who} yet. Once it's here, this says what ${who} had.` : "I haven't added a copy from any company yet. Once one is here, this says what it had.",
      who ? `Моей копии из ${who} здесь пока нет. Когда она появится, здесь будет видно, что в ней было.` : 'Здесь пока нет ни одной копии моих данных от компаний. Когда появится, будет видно, что в ней было.',
      'more',
    );
  }
  if (!wanted) {
    return answer(
      `At least what was in the copies I got. ${names.length === 1 ? `One of them is here: ${names[0]}.` : `${names.length} of them are here: ${joined(names)}.`} I can ask about one, like "What does ${names[0]} know about me?"`,
      `По крайней мере то, что было в моих копиях. Здесь есть копии: ${names.join(', ')}. Можно спросить про одну: «Что ${names[0]} знает обо мне?»`,
      'kept',
    );
  }
  const line = ({ what, line: words }: KeptKind) => (what === 'location history files' ? `Where I was${words.includes(', ') ? words.slice(words.indexOf(', ')) : ''}` : words);
  const lineRu = ({ what, line: words }: KeptKind) => (what === 'location history files' ? HAD[what][1] : `${HAD[what][1]}: ${/^[\d,]+/.exec(words)?.[0].replace(/,/g, '\u00a0') ?? ''}`);
  return answer(
    `At least this, when ${joined(names)} gave me my copy. ${mine.map(line).join('. ')}.`,
    `По крайней мере это было в моей копии из ${names.join(' и ')}. ${mine.map(lineRu).map((one) => one[0].toUpperCase() + one.slice(1)).join('. ')}.`,
    'kept',
  );
}

/** Questions to try, for someone who asks in Russian: about the year one of the English ones names, and what comes next. */
export const toTryInRussian = (tries: string[], next: string[]): string[] => [
  ...tries.flatMap((one) => {
    const year = /^What happened in (\d{4})\?$/.exec(one)?.[1];
    return year ? [`Что было в ${year} году?`] : [];
  }),
  ...next.slice(0, 3),
];

/** Whether a text asks for a person's help now, in one or two words: "SOS", "emergency", «вызовите скорую». */
export const asksForHelpNow = (question: string): boolean => NOW.test(started(cleaned(question)));

/** The answer to a question about Selfkeeper itself, or null when it is one about my life. `android`: which phone this is. */
export function aboutTheApp(question: string, android = false, today = ''): Answered | null {
  const all = cleaned(question);
  if (!all || all.length > 90) return null;
  const q = started(all);
  const russian = isCyrillic(all);
  const answer = (en: string, ru: string, more: Partial<Answered> = {}): Answered => ({ kind: 'answer', say: russian ? ru : en, from: 'app', lines: [], rest: [], sure: true, ...more });
  const RANGE = 'my past, my life now and the year ahead';
  const RANGE_RU = 'прошлое, мою жизнь сейчас и год впереди';
  if (HELLO.test(all)) return answer(`Hi. I can ask about ${RANGE}.`, `Привет. Здесь можно спросить про ${RANGE_RU}.`, { offer: true });
  if (THANKS.test(all) || THANKS.test(q)) return answer('Any time.', 'Всегда пожалуйста.');
  if (HELP.test(q)) {
    return answer(`If I need a person now, the numbers are one tap away. Selfkeeper can tell me about ${RANGE}.`, `Если мне сейчас нужен человек, номера в одном касании. А Selfkeeper может рассказать про ${RANGE_RU}.`, { urgent: true, offer: true });
  }
  if (ASK.test(q)) return answer(`Anything about ${RANGE}, in my own words.`, `Что угодно про ${RANGE_RU}, своими словами.`, { offer: true });
  if (SEEN.test(q)) {
    return answer(
      'Anyone who can open my phone. Selfkeeper sends nothing to anyone, and with the lock in Settings on, it asks for me before it opens.',
      'Любой, кто может открыть мой телефон. Selfkeeper никому ничего не отправляет, а с замком в настройках он сначала проверит, что это я.',
      { open: 'kept' },
    );
  }
  if (ENCRYPTED.test(q)) {
    const [lock, lockRu] = android ? ['a screen lock', 'Если на телефоне есть блокировка экрана'] : ['a passcode', 'Если на телефоне есть код-пароль'];
    return answer(
      `My phone does that: with ${lock} on, it encrypts what its apps keep. Selfkeeper adds no encryption of its own, and it sends nothing.`,
      `Это делает сам телефон. ${lockRu}, он шифрует всё, что хранят приложения. Своего шифрования у Selfkeeper нет, и он ничего никуда не отправляет.`,
      { open: 'kept' },
    );
  }
  if (OUT.test(q)) {
    return answer(
      `My photos and downloads stay where they are. Selfkeeper only reads them. What I typed here, like notes and names, can be saved as a file that opens in any browser and that Selfkeeper on another phone reads back.${android ? '' : ' A new iPhone set up from this one, or from its backup, gets all of it by itself.'}`,
      `Мои фото и скачанные файлы остаются на своих местах. Selfkeeper их только читает. То, что записано здесь, например заметки и имена, можно сохранить файлом: он открывается в любом браузере, и Selfkeeper на другом телефоне его прочитает.${android ? '' : ' На новый iPhone всё это и само переходит с этого или из его резервной копии.'}`,
      { open: 'kept' },
    );
  }
  if (PRIVATE.test(q)) {
    const [cloud, who, cloudRu] = android ? ["Google backup", 'Google', 'резервная копия Google'] : ['iCloud backup', 'Apple', 'резервная копия iCloud'];
    return answer(
      `What's here stays on this phone. Selfkeeper sends nothing. If my phone's ${cloud} is on, ${who} keeps a copy of what's here.`,
      `Всё, что здесь есть, остаётся на этом телефоне. Selfkeeper ничего не отправляет. Если на телефоне включена ${cloudRu}, копия есть у ${who}.`,
      { open: 'kept' },
    );
  }
  if (OFFLINE.test(q)) return answer('Selfkeeper works without the internet. What’s here is on this phone.', 'Selfkeeper работает без интернета. Всё, что здесь есть, лежит на этом телефоне.');
  if (RUNS_ON.test(q)) return answer('Selfkeeper runs on phones and on computers.', 'Selfkeeper работает на телефонах и на компьютерах.');
  if (FREE.test(q) || ACCOUNT.test(q)) return answer('Selfkeeper is free: no ads, no subscription and no account.', 'Selfkeeper бесплатный: без рекламы, подписки и аккаунта.');
  if (AI.test(q)) {
    return answer(
      'Selfkeeper searches, counts and quotes what it has read here, with no AI. Where the phone has an AI of its own, that one writes some of the answers, on this phone, and each of them says so. Nothing goes to ChatGPT or any other service.',
      'Selfkeeper ищет, считает и цитирует то, что здесь прочитано, без ИИ. Если у телефона есть свой ИИ, часть ответов пишет он, прямо на телефоне, и под каждым таким ответом это сказано. В ChatGPT и другие сервисы ничего не уходит.',
    );
  }
  if (WHAT.test(q)) {
    return answer(
      'This is my digital self. Selfkeeper answers from what it has read on this phone: my photos, chats, posts, notes and whatever else I add.',
      'Это моя цифровая копия. Selfkeeper отвечает по тому, что прочитано на этом телефоне: мои фото, переписки, посты, заметки и всё, что я ещё добавлю.',
      { offer: true },
    );
  }
  if (HOW.test(q)) {
    return answer(
      'Selfkeeper reads what I give it and searches and counts it when I ask, all on this phone. Under an answer it says where it comes from.',
      'Selfkeeper читает то, что я ему даю, а когда я спрашиваю, ищет и считает, всё на этом телефоне. Под ответом сказано, откуда он.',
      { open: 'kept' },
    );
  }
  if (DELETE.test(q)) {
    return answer(
      'In Settings, at the bottom: Delete everything and start over. It deletes what Selfkeeper kept on this phone. My photos and files stay where they are.',
      'В настройках, внизу: Delete everything and start over. Удалится всё, что Selfkeeper хранит на этом телефоне. Мои фото и файлы останутся на месте.',
      { open: 'settings' },
    );
  }
  const year = today ? `My ${yearComing(today)}` : 'the page of my year';
  if (ADD_DATE.test(q)) {
    return answer(
      `With "Add a birthday" at the end of ${year}, or on that person's page. The ones in my Contacts and my calendar come in by themselves once those are turned on.`,
      `Кнопкой «Add a birthday» в конце ${today ? year : 'страницы моего года'} или на странице этого человека. Те, что есть в контактах и в календаре, приходят сами, когда они включены.`,
      { open: 'ahead' },
    );
  }
  if (REMINDS.test(q)) {
    return answer(
      `No, Selfkeeper sends no reminders. Today shows a birthday when it's near, and ${year} has every date I know.`,
      `Нет, напоминаний Selfkeeper не присылает. Близкий день рождения видно в Today, а все даты, которые здесь известны, в ${today ? year : 'странице моего года'}.`,
      { open: 'ahead' },
    );
  }
  if (ADD.test(q)) {
    if (OF_THE_PHONE.test(q) && !android) {
      return answer(
        "On the page Add to my digital self. My iPhone's messages and notes come in with one shortcut, and every other service has its own steps there.",
        'На странице «Добавить мои данные». Сообщения и заметки с моего iPhone приносит одна быстрая команда, а у каждого другого сервиса там свои шаги.',
        { open: 'more' },
      );
    }
    return answer('On the page Add to my digital self. Each service has its steps there, and a button that opens the place to start.', 'На странице «Добавить мои данные». У каждого сервиса там свои шаги и кнопка, которая открывает нужное место.', { open: 'more' });
  }
  return null;
}
