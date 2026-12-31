// Questions about Selfkeeper itself: "What can I ask?", "Is this private?", "Who are you?", "How do I add WhatsApp?",
// "Help", in English and Russian. They are the first thing a new person types, and nothing in my life answers them: the
// search found "Shall we go to Lisbon again?" for "What can I ask you?". Each is answered in a sentence or two that the
// app's own pages say as well, with a button to the page that says more. A question counts only when it is made of such
// words from its first to its last: "Is it safe to walk in Lisbon?" goes on to the search.
//
// Phone only, like the pages behind the buttons.

import { yearComing } from './coming.ts';
import { joined, when } from './dates.ts';
import type { Reply } from './lead.ts';
import type { KeptKind } from './me.ts';
import { SOURCES } from './sources.ts';
import { dayLabel, isCyrillic } from './words.ts';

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
/** "How do I set a password?", "Can I lock this app?" */
const KEY = '(?:password|passcode|pin|pin code|lock|app lock|face id|face lock|touch id|fingerprint)';
const KEY_RU = '(?:пароль|пин код|пинкод|пин|код|код пароль|замок|блокировку|face id|фейс айди|отпечаток)';
const LOCK = whole(
  `(?:(?:how (?:do|can|could) i|can i|could i|is there (?:a|any) way to|i want to|where (?:do|can) i) )?(?:set|set up|add|put|turn on|use|have|create|make|enable) (?:an? |the |my )?${KEY}(?: (?:on|for|to|here|in) ?(?:${IT}|the selfkeeper app)?)?`,
  `(?:(?:how (?:do|can|could) i|can i|could i|is there (?:a|any) way to|i want to) )?(?:lock|protect|password protect) (?:${IT}|${MINE}|the selfkeeper app)(?: with (?:an? |my )?${KEY})?`,
  `(?:does|do|is there|has) (?:${IT} (?:have|use|support) )?(?:an? )?${KEY}(?: ${HERE.trim()})?`,
  `(?:как |можно |можно ли |хочу |где )*(?:поставить|установить|включить|сделать|добавить|задать) (?:сюда |здесь |тут |на это |на приложение |на selfkeeper )*${KEY_RU}(?: (?:на |в )?(?:сюда|здесь|тут|приложение|это приложение|selfkeeper|вход|входа))?`,
  `(?:как |можно |можно ли |хочу )*(?:закрыть|защитить|заблокировать|запаролить) (?:${ALL_RU})(?: (?:на )?(?:паролем|пароль|кодом|код|замком|замок|от чужих))?`,
);
/** Who can read it. */
const SEEN = whole(
  `who (?:else )?(?:can|could|will|gets to|is able to) (?:see|read|access|look at|open|hear) ${ANY}${HERE}`,
  `who (?:else )?(?:has|gets) access(?: to ${ANY})?${HERE}`,
  `can (?:anyone|anybody|someone|somebody|others|other people|people|strangers|apple|google|hackers|the developers?|my \\p{L}+)(?: else)? (?:see|read|access|look at|open|hear) (?:${ANY}|me)${HERE}`,
  `can (?!(?:i|you|we|it|this)(?!\\p{L}))\\p{L}+(?: \\p{L}+)? (?:see|read|access|look at|open) (?:this|it|this app|the app|what i (?:write|wrote|type|ask|asked)|${MINE})${HERE}`,
  `кто (?:еще )?(?:это |все это |мои данные |мои сообщения )?(?:видит|читает|может видеть|может читать|может увидеть|может прочитать|может прочесть|увидит|прочитает)(?: ${ALL_RU})?`,
  `кто нибудь (?:это )?(?:видит|читает|увидит|прочитает)(?: ${ALL_RU})?`,
);
const FREE = whole(
  `(?:is|are) ${IT} (?:really |still |completely |totally |always )*(?:free|paid)(?: forever| to use)*`,
  `(?:how much|what) (?:does|do|is|will|would) ${IT} (?:cost|going to cost|the price)(?: me)?`,
  `(?:does|do|will|would) ${IT} (?:cost|charge)(?: me)?(?: (?:money|anything|something|extra|any money))?(?: later)?`, `(?:is|are) there (?:a |any )?(?:charges?|costs?|price)(?: for ${IT})?`,
  `(?:do|will|must|should) i (?:have to |need to |ever )*pay(?: for ${IT})?(?: later)?`,
  'is there (?:a |any )*(?:subscription|fee|paid version|premium|premium version|pro version|trial)', '(?:are there|does it have|do you have|has it|will there be) (?:any )?(?:ads|adverts|advertising|(?:in ?app |hidden )?(?:purchases|payments|costs|fees))', '(?:in ?app purchases|ads)', '(?:есть|будут|будет)(?: ли)? (?:тут |здесь |там )?(?:реклама|встроенные покупки|покупки|подписка|платная версия)', '(?:тут |здесь |там )?есть (?:реклама|встроенные покупки|покупки|подписка|платная версия)',
  '(?:это |приложение |selfkeeper )*(?:бесплатно|бесплатное|платно|платное)', '(?:сколько|и сколько) (?:это |приложение |selfkeeper )*стоит(?: это| приложение| selfkeeper)?', '(?:надо|нужно) ли (?:за это )?платить',
);
/** "Who made this?" */
/** Telegram's "Saved Messages", «Избранное»: a drawer of other people's texts, counted and never read as mine. */
const SAVED_CHAT = whole(
  "(?:what(?:'s| is| was| do i have| did i (?:save|keep))?|where are|where is|show(?: me)?|find|open|list) (?:in |to |all )?(?:my |the )?(?:telegram )?saved messages(?: (?:in|on|from) telegram)?",
  '(?:что|покажи|открой|где|найди|о чем|какие)(?: у меня| там| лежит| есть)* (?:в |во )?(?:мо[йеёи]+ |мо[её]м )?(?:избранном|избранное|сохраненках|сохраненные сообщения|сохраненных сообщениях)(?: (?:в|из) (?:телеграм\\p{L}*|телеге|тг|telegram))?',
);
const MADE_BY = whole(
  `who (?:has |is |are )?(?:made|makes|making|built|builds|created|creates|wrote|writes|developed|develops|designed|programmed|coded|behind|runs|owns|responsible for|the (?:maker|author|developer|creator|owner) of) ${IT}`, `who (?:is|are) (?:the |your )?(?:maker|author|developers?|creator|owner)(?: of ${IT})?`,
  `(?:who|what company|which company) (?:is |are )?(?:made|makes|built|owns|behind) ${IT}`, 'кто (?:это |это приложение |приложение |selfkeeper |тебя )*(?:сделал[аи]?|создал[аи]?|написал[аи]?|разработал[аи]?|придумал[аи]?|делает)(?: это| это приложение| приложение| selfkeeper| тебя)?', 'кто (?:автор|разработчик|создатель)(?: (?:этого )?приложения| selfkeeper)?',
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
/** "Does it work on Android?", "Is there a computer version?", "Is it on Google Play?" */
const DEVICE = '(?:an? |my |the |other |old )*(?:android|androids|iphones?|ipads?|ios|phones?|tablets?|mac|macs|macbook|pc|windows|linux|chromebook|laptops?|computers?|desktop|samsung|pixel)(?: phones?| app| version| computers?| laptop| tablet| pc)?';
const DEVICE_RU = '(?:android|андроид(?:е|а|ах|ов)?|айфон(?:е|а|ах|ов)?|iphone|ios|компьютер(?:е|а|ах|ов)?|компе|ноутбук(?:е|а|ах|ов)?|маке?|мака|mac|windows|винд(?:е|ы|овс)|линукс(?:е|а)?|linux|планшет(?:е|а|ах|ов)?|ipad|телефон(?:е|а|ах|ов)?|самсунг(?:е|а)?)';
const STORE = '(?:the )?(?:app store|appstore|google play|play store|google play store|play market)';
const RUNS_ON = whole(
  `(?:does|do|will|can|would) ${IT} (?:also )?(?:work|run)(?: also| too)? (?:on|with|for) ${DEVICE}(?: too| as well)?`, `(?:is there|do you have|have you got) ${DEVICE}(?: of (?:${IT}))?`, `(?:is there|do you have) (?:an? )?(?:app|version|selfkeeper) (?:for|on) ${DEVICE}`, `is ${IT} (?:also )?(?:available |out |only )?(?:on|for|in) (?:${DEVICE}|${STORE})(?: too| as well| only)?`,
  `(?:can|could) (?:i|we|he|she|they|people|my \\p{L}+) (?:use|get|have|install|download|run) ${IT} (?:also )?(?:on|for|from) (?:${DEVICE}|${STORE})(?: too| as well)?`, `(?:what|which) (?:devices|phones|platforms|computers|systems) (?:does|do|can|will) ${IT} (?:work|run)(?: on| with)?`, `where (?:can|do) i (?:get|download|install) (?:${IT})(?: (?:on|for) ${DEVICE})?`,
  `(?:а )?(?:оно |это |ты |приложение |selfkeeper )?(?:работает(?:шь)?|есть|будет работать)(?: ли)?(?: оно| приложение| selfkeeper| это)? (?:на|в) (?:${DEVICE_RU}|app store|google play|гугл плей|апп ?стор)(?: тоже)?`, `(?:а )?(?:есть|существует)(?: ли)? (?:версия |приложение |selfkeeper )*(?:для|на|под) ${DEVICE_RU}`, `(?:а )?(?:версия |приложение |selfkeeper )(?:для|на|под) ${DEVICE_RU}(?: есть)?`,
  `(?:можно|могу)(?: ли)?(?: я)? (?:им |это |этим |приложением |selfkeeper )*(?:пользоваться|установить|скачать|поставить)(?: (?:это|им|приложение|selfkeeper))? (?:на|с|для) (?:${DEVICE_RU}|компьютер|телефон|ноутбук)`,
);
/** Which of them the question means. */
const [ON_ANDROID, ON_COMPUTER, ON_LINUX, ON_TABLET] = [/\b(?:androids?|samsung|pixel|google play|play store|play market)\b|андроид|самсунг|гугл плей/u, /\b(?:macs?|macbook|pc|windows|laptops?|computers?|desktop|chromebook)\b|компьютер|компе|ноутбук|(?<!\p{L})мак(?:е|а)?(?!\p{L})|винд/u, /\b(?:linux|chromebook)\b|линукс/u, /\b(?:ipads?|tablets?)\b|планшет/u];

// ---------- the languages, and a wrong answer ----------

const LANGUAGE = '(?:any )?(?:other |more |many |different )?(?:english|russian|spanish|french|german|italian|portuguese|ukrainian|polish|chinese|japanese|korean|arabic|hebrew|turkish|hindi|dutch|languages?|another language|other languages)';
const LANGUAGES = whole(
  `(?:what|which|how many) (?:other )?languages? (?:do|does|can|are|is) ${IT}(?: (?:speak|know|understand|use|support|talk|read|write|answer|have|answer in|available in|in))*`, `(?:do|does|can|will|could) ${IT} (?:also )?(?:speak|know|understand|talk|answer|read|write|support|reply|work)(?: (?:me|to me))?(?: in)? ${LANGUAGE}(?: too| as well| also)?`,
  `(?:can|may|could) i (?:ask|write|type|speak|talk)(?: (?:you|to you|here|questions|it))*(?: in)? ${LANGUAGE}`, `is (?:${IT}|there)(?: (?:available|out|also|only|an?))*(?: in)? ${LANGUAGE}(?: version)?`, `(?:how (?:do|can) i |can i |where (?:do|can) i )?(?:change|switch|set|choose) (?:the |my )?(?:app )?language(?: (?:to|of) .{2,30})?`, `(?:how (?:do|can) i |can i )?(?:switch|change)(?: (?:it|this|the app|you))? to ${LANGUAGE}`,
  '(?:а )?(?:(?:на )?как(?:ие|их|ом) (?:ты )?язык(?:и|ах|е)? (?:ты )?(?:знаешь|говоришь|понимаешь|поддерживаешь|поддерживаются|есть)(?: ты)?)', '(?:а )?(?:есть|тут есть|здесь есть)(?: ли)? (?:русский|английский|украинский|другой|другие)(?: (?:язык|языки|интерфейс|перевод|версия))?', '(?:а )?(?:есть|будет)(?: ли)? (?:перевод |версия )?на (?:русском|русский|украинском|английском)(?: языке?)?',
  '(?:ты )?(?:говоришь|понимаешь|знаешь|отвечаешь|умеешь)(?: ли)?(?: ты)?(?: говорить| отвечать| понимать)? (?:по ?русски|русский|на русском|по ?английски|английский|на английском|по ?украински|украинский)(?: язык)?', '(?:а )?(?:можно|могу я)(?: ли)?(?: (?:спрашивать|писать|спросить|общаться|говорить|задавать вопросы))* (?:на русском|по ?русски|на английском|по ?английски|на другом языке)(?: языке)?(?: (?:спрашивать|писать|спросить|общаться))?',
  '(?:как |где |можно )*(?:сменить|поменять|изменить|переключить|выбрать) язык(?: приложения| на русский)?', 'почему (?:все )?(?:кнопки |приложение |интерфейс )?на английском',
);
const WRONG = whole(
  "(?:how|where) (?:do|can|could|should|to)(?: i| we)? (?:correct|fix|change|edit|report|flag|remove|delete|improve)(?: (?:an?|the|your|this|that|my|wrong|incorrect|false|bad))* (?:answers?|mistakes?|errors?|bugs?|it when (?:it is|its|it's|you are|you're) wrong)", "(?:can|could) i (?:correct|fix|change|edit|report)(?: (?:an?|the|your|this|that|wrong|incorrect))* (?:answers?|mistakes?|errors?|you)", "(?:how (?:do|can) i |can i )?correct you",
  `what (?:if|do i do if|can i do if|should i do if|do i do when|if) (?:${IT}|an answer|the answer|your answer|something|that) (?:is|are|gets? (?:it|something|this)) wrong`, "(?:no )?(?:that|this|it|your answer|the answer|this answer|that answer)(?:'s| is|s| was) (?:just |really |totally |completely |all |so |simply )*(?:wrong|incorrect|not right|not true|not correct|untrue|false|inaccurate|a mistake|a lie|nonsense|not what i asked|not what i meant)", "(?:no )?you(?:'re| are|re| were) (?:just |really |totally |completely |so )*(?:wrong|mistaken|incorrect|lying)", "you (?:made|make) (?:a |an )?(?:mistakes?|errors?)", 'wrong(?: answer)?', '(?:bad|incorrect) answer', 'not true',
  '(?:как |где |можно |можно ли |могу ли я )+(?:мне )?(?:исправить|поправить|изменить|удалить|сообщить об)(?: (?:неверный|неправильный|этот|твой|ошибочный))? (?:ответ|ответы|ошибку|ошибке|тебя)', '(?:нет )?(?:это|все это|ответ|твой ответ|этот ответ) (?:же )?(?:совсем |вообще |просто )?(?:неправда|не правда|неправильно|неправильный|неверно|неверный|не так|не верно|не правильно|ошибка|чушь|ерунда|вранье|ложь|не то)', '(?:нет )?ты (?:ошибаешься|ошибся|ошиблась|не прав|не права|врешь|обманываешь)', '(?:нет )?(?:неправда|неправильно|неверно|неправильный ответ|неверный ответ)', 'что (?:делать )?если (?:ответ|ты|что то) (?:неправильный|неверный|неправильно|неверно|ошибаешься|ошибся|ошиблась)',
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

/** Services whose copy this app doesn't read, as people type them, and what each is called. The ones it reads are in sources.ts. */
const UNREAD: [typed: string, name: string][] = [
  ['vk|vkontakte|вк|вконтакте', 'VK'], ['odnoklassniki|одноклассники', 'Odnoklassniki'], ['viber|вайбер|вибер', 'Viber'], ['discord|дискорд', 'Discord'], ['slack|слак', 'Slack'],
  ['skype|скайп', 'Skype'], ['wechat', 'WeChat'], ['kakaotalk|kakao', 'KakaoTalk'], ['microsoft teams|teams', 'Teams'], ['reddit|реддит', 'Reddit'], ['pinterest|пинтерест', 'Pinterest'], ['tumblr', 'Tumblr'], ['threads', 'Threads'], ['bluesky', 'Bluesky'], ['mastodon', 'Mastodon'], ['twitch', 'Twitch'], ['tinder|тиндер', 'Tinder'], ['hinge', 'Hinge'], ['bumble', 'Bumble'],
  ['strava|страва', 'Strava'], ['garmin', 'Garmin'], ['fitbit', 'Fitbit'], ['samsung health', 'Samsung Health'], ['oura', 'Oura'], ['myfitnesspal', 'MyFitnessPal'], ['clue', 'Clue'], ['notion|ноушен', 'Notion'], ['evernote', 'Evernote'], ['onenote', 'OneNote'], ['obsidian', 'Obsidian'],
  ['apple music', 'Apple Music'], ['tidal', 'Tidal'], ['deezer', 'Deezer'], ['yandex music|яндекс музык[ауи]', 'Yandex Music'], ['kindle', 'Kindle'], ['trakt', 'Trakt'], ['tv time', 'TV Time'], ['myshows', 'MyShows'], ['hulu', 'Hulu'], ['disney plus|disney', 'Disney+'], ['steam', 'Steam'],
  ['amazon|амазон', 'Amazon'], ['uber|убер', 'Uber'], ['outlook', 'Outlook'], ['yahoo', 'Yahoo'],
];
/** The ones it reads beside those (sources.ts: MORE_SOURCES), as people type them. */
const READ_TOO = ['signal', 'сигнал', 'snapchat', 'snap', 'снапчат', 'снэпчат', 'tiktok', 'tik tok', 'тикток', 'тик ток', 'apple journal', 'journal', 'day one', 'journey', 'claude', 'gemini', 'letterboxd', 'storygraph'];
const UNREAD_NAMES = UNREAD.map(([typed]) => typed).join('|');
const UNREAD_WORDS = UNREAD.flatMap(([typed]) => typed.split('|'));

const SERVICE_NAMES = [...SOURCES.map((s) => s.name.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '')).flatMap((name) => [name, ...name.split(' ')]), 'messenger', 'imessages?', 'notes', 'texts?', 'sms', 'chats?', 'messages?', 'photos?', 'pictures?', 'data', 'files?', 'downloads?', 'archive', 'export', 'calendar', 'contacts?', 'health', 'steps', 'sleep', 'reminders', 'books', 'music', 'movies', 'posts', 'diary', 'journal', 'tiktok', 'snapchat', 'discord', 'viber', 'signal', 'gmail', 'emails?', 'apple music', 'youtube', 'claude', 'gemini', 'vk', ...READ_TOO, ...UNREAD_WORDS];
const SERVICE_NAMES_RU = 'сообщени[а-я]*|сообщеньк[а-я]*|смс|фото|фотографи[а-я]*|заметк[а-я]*|переписк[а-я]*|чат[а-я]*|данны[а-я]*|файл[а-я]*|архив[а-я]*|календар[а-я]*|контакт[а-я]*|шаг[а-я]*|здоровь[а-я]*|дневник[а-я]*|пост[а-я]*|музык[а-я]*|книг[а-я]*|вотсап|ватсап|телеграм|телеграмм|инстаграм|фейсбук|вк|вконтакте|почт[ауы]|письма|снапчат|тикток|вайбер|дискорд|одноклассники|пинтерест|реддит|скайп';
const FILL = "my|all|the|more|old|new|other|in|into|here|to|from|on|off|and|of|or|it|this|you|app|selfkeeper|iphone|phone|computer|mac|pc|another|service|services|apps|accounts?|please|too|again|google's|apple's|own|life|past";
const FILL_RU = 'мои|мой|мою|все|всю|весь|сюда|в|из|с|со|и|еще|новые|старые|другие|приложение|selfkeeper|айфона|телефона|компьютера|свои|себя|тебе|к|на|другой|сервис';
const ADD = whole(
  `(?:(?:how|where) (?:do|can|could|to|should|would)(?: (?:i|we|you))?|can (?:i|we|you)|i want to|let me)? ?(?:add|import|connect|upload|bring in|bring|put|load|sync|link|include|transfer|give you|give it|get|export|download)(?: (?:${FILL}|${SERVICE_NAMES.join('|')}))+`,
  `(?:how|where) (?:do|can|should) i (?:add|import|connect|upload|sync)`,
  `(?:как|куда|где|можно|можно ли|хочу) (?:мне )?(?:добавить|подключить|загрузить|импортировать|перенести|залить|закинуть|привязать)(?: (?:${FILL_RU}|${SERVICE_NAMES_RU}|${SERVICE_NAMES.join('|')}))*`,
);
const READ_NAMES = SOURCES.flatMap(({ name }) => { const said = name.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ''); return [said, ...said.split(' ').filter((word) => word !== 'maps' && word !== 'timeline')]; }).concat(READ_TOO).join('|');
const WHAT_OF = "(?:'?s)?(?: (?:messages|chats|chat|data|posts|stories|snaps|videos|photos|history|account|messenger|dms|export|download|files|calls|likes|comments))*";
/** "Can you read my Snapchat?", "Does it work with Telegram?" */
const READS = whole(
  `(?:can|could|do|does|will|would|is) ${IT} (?:also |able to )*(?:read|support|import|use|take|open|include|see|have|show|work with|connect to|connect with|sync with|compatible with|understand)(?: (?:my|from|data from|messages from|the|chats from|chats with))* (?:${UNREAD_NAMES}|${READ_NAMES}|gmail|e ?mails?)${WHAT_OF}(?: too| as well| also)?`,
  `(?:what about|how about|and|is there|do you have) (?:my |support for )?(?:${UNREAD_NAMES}|${READ_TOO.filter((name) => !/^(?:snap|journal|journey|claude)$/.test(name)).join('|')})${WHAT_OF}`,
  `(?:а )?(?:ты |оно |приложение |selfkeeper )?(?:читаешь|читает|поддерживаешь|поддерживает|умеешь читать|понимает|видит|берет)(?: ли)?(?: (?:ты|оно|приложение|selfkeeper|мой|мои|переписку|сообщения|из|в|данные))* (?:${UNREAD_NAMES}|${READ_NAMES}|телеграм|вотсап|ватсап|инстаграм|фейсбук)`,
);
export const unreadIn = (q: string) => UNREAD.find(([typed]) => new RegExp(`(?<![\\p{L}])(?:${typed})(?:'?s)?(?![\\p{L}])`, 'u').test(q))?.[1] ?? null;
const EMAIL = /(?<!\p{L})(?:gmail|e ?mails?|mailbox|outlook|yahoo|почт[ауеы]|письма)(?!\p{L})/u;
/** What it is that I want to add, for the words of the answer: my iPhone's own messages and notes come in another way. */
const OF_THE_PHONE = /\b(?:imessages?|messages?|texts?|sms|notes)\b|сообщени|смс|заметк/u;

/** "How do I add a birthday?", "Where can I put in Leo's birthday?" */
const ADD_DATE = whole(
  "(?:(?:how|where) (?:do|can|could|to|should)(?: (?:i|we))?|can i|i want to) ?(?:add|enter|put in|put|write down|write|save|set|type in|type|note down)(?: (?:a|an|the|my|our|another|new|more|someone's|somebody's|people's|\\p{L}+'s))* (?:birthdays?|anniversar(?:y|ies)|dates?)(?: (?:to|in|on|into) .+)?",
  '(?:(?:как|где|куда|можно|можно ли|хочу) )?(?:мне )?(?:добавить|записать|внести|вписать|указать)(?: (?:чей то|свой|мой|еще один))? (?:день рождения|дни рождения|дату|даты|годовщину)(?: \\p{L}+)?',
);
/** "How do I add a person?", "Can I add my grandma by hand?": somebody who has no chat here. */
const ADD_PERSON = whole(
  "(?:(?:how|where) (?:do|can|could|to|should)(?: (?:i|we))?|can i|i want to) ?(?:add|enter|put in|put|write down|type in) (?:(?:a|an|another|new|more|my|the) )*(?:persons?|people|someone|somebody|contacts?|friends?|names?|grand(?:ma|pa|mother|father)|mom|dad|mother|father|neighbou?rs?)(?: (?:by hand|manually|myself|here|to (?:people|selfkeeper|this app|the app|the list)|without a chat|who (?:isn't|is not|isnt) here|who never wrote(?: to me)?))*",
  '(?:(?:как|где|куда|можно|можно ли|хочу) )?(?:мне )?(?:добавить|вписать|внести|записать) (?:(?:еще|одного|нового|новую|свою|своего|мою|моего) )*(?:человека|людей|кого то|друга|подругу|бабушку|дедушку|маму|папу|соседа|соседку|имя|контакт)(?: (?:вручную|самой|самому|сюда|без переписки|которого здесь нет|которой здесь нет))*',
);
/** Reminded of a date, not to do something ("remind me to call Leo" is a plan), and not of what was ("about our trip"). */
const OF_DATES = "(?:about|of|on|before|when|for) (?:.+ )?(?:birthdays?|dates?|anniversary|anniversaries|events?|holidays?|appointments?|something|things?|anything)(?: .+)?";
/** "Can you remind me?", "Do you send notifications?" */
const REMINDS = whole(
  `(?:can|could|will|would|do|does) (?:you|it|selfkeeper|this app|the app) (?:please |also |ever )*(?:(?:remind|notify|alert) me(?: ${OF_DATES})?|send(?: me)? (?:any )?(?:reminders?|notifications?|alerts?)(?: .+)?)`, 'are there (?:any )?(?:reminders|notifications|alerts)(?: here)?',
  '(?:(?:ты|можешь|можешь ли|умеешь|будешь|selfkeeper|приложение) )+(?:мне )?(?:(?:напоминать|напомнить|напоминаешь|напоминает)(?: (?:мне )?(?:о|об|про) (?:дн(?:е|ях|и|ень) рождени[яй]|дат\\p{L}*|годовщин\\p{L}*|праздник\\p{L}*))?|присылать уведомления|присылаешь уведомления)', '(?:есть|есть ли) (?:(?:тут|здесь) )?(?:напоминания|уведомления)',
);

/** "Stop asking me questions", "Don't show me memories", "What did I hide?": the page in Settings where that is chosen. */
const STOP_IT = "(?:(?:please|can you|could you|will you|would you|can i|how do i|how can i|how to|i want (?:you )?to|let me) )*(?:stop|don't|dont|do not|never|no more|turn off|switch off|disable|hide|get rid of|(?:i )?(?:don't|dont|do not) (?:want|like|need)(?: (?:to (?:see|get|have)|you to|any more|any))?)";
const DOING_IT = '(?: (?:ask|asking|show|showing|bring|bringing|suggest|suggesting|remind|reminding|send|sending|give|giving))?(?: me)?(?: (?:up|about|of|with|any|any more|all|all the|all these|the|my|these|those|so many|more|daily|old|your))*';
const COMING_UP = '(?:questions?|memories|birthdays?|dates|suggestions|(?:people|someone|anyone|friends) to (?:write to|text|call)|one thing for today)';
const FOR_GOOD = '(?: (?:up|anymore|any more|every day|all the time|again|please|at all|by itself|on me|on today|here))*';
const STOP_UP = whole(
  `${STOP_IT}${DOING_IT} ${COMING_UP}${FOR_GOOD}`,
  `(?:please )?(?:stop|don't|dont|do not) (?:ask|asking) me(?: (?:anything|stuff|things|so much|so many things))?${FOR_GOOD}`,
  // not "I don't want to call anyone": that is about me, not about the app
  `(?:please )?(?:stop|don't|dont|do not) (?:suggest|suggesting|ask|asking|tell|telling|remind|reminding)(?: me)?(?: to)? (?:write|writing|text|texting|call|calling|message|messaging)(?: to)? (?:people|anyone|anybody|someone|friends|old friends)${FOR_GOOD}`,
  '(?:пожалуйста )?(?:больше )?(?:не|хватит|перестань|прекрати)(?: (?:мне|меня))?(?: (?:надо|нужно|хочу))?(?: (?:задавай|задавать|спрашивай|спрашивать|показывай|показывать|видеть|предлагай|предлагать|напоминай|напоминать))+(?: (?:мне|меня|больше|мои|свои|эти))*(?: (?:вопросы|вопросов|воспоминания|даты|дни рождения|кому написать|писать (?:людям|друзьям|кому то)|ни о чем))?(?: больше)?',
  '(?:как |можно )?(?:отключить|выключить|убрать|отключи|выключи|убери) (?:вопросы|воспоминания|даты|предложения(?: написать)?|подсказки)',
);
const HID = whole(
  "(?:what|which (?:things|people|dates|memories|questions)|who|whom) (?:did i|have i|i|i've|ive) (?:hide|hidden|hid|take out|taken out|put away|turn off|turned off|switch off|switched off|mute|muted|remove|removed)(?: (?:here|so far|before|from (?:me|today|people)))?", '(?:show me |where (?:is|are) )?(?:everything|the things|things|what|all) (?:that )?(?:i|i\'ve|ive) (?:hid|hidden|took out|put away)',
  "(?:where|how) (?:can|do) i (?:find|see|bring back|get back|unhide|restore) (?:what|the things|things|everything) (?:that )?i (?:hid|have hidden|took out)", 'что (?:я )?(?:скрыла?|спрятала?|убрала?|отключила?)(?: здесь)?', '(?:где|как вернуть) то что я (?:скрыла?|спрятала?|убрала?)', 'как вернуть (?:скрытое|спрятанное)',
  // the question about two names, which I can hide on People
  "(?:(?:how|where) (?:can|do) i |i want to )?(?:bring back|get back|unhide|restore) (?:the )?(?:(?:question|box|section|card|part) )?(?:(?:about|with|on|for) )?(?:the )?(?:same person|two names|names that may be one person)(?: (?:question|box|section|card|part))?",
);

const DELETE = whole(
  `(?:(?:how (?:do|can|to)(?: i| we)?|can (?:i|you)|could you|will you|i want to|please) )?(?:delete|erase|remove|wipe|clear|reset|forget) (?:everything|it all|all of it|all of this|all this|all|this app|the app|this|it|selfkeeper|you|${MINE}|my account|my history|me)${HERE}(?: from (?:here|this phone|my phone|selfkeeper|this app|the app))?`,
  '(?:how (?:do|can) i |i want to |can i )?start (?:over|again from scratch|from scratch)', `(?:how (?:do|can) i |i want to )?(?:uninstall|get rid of) (?:this|it|selfkeeper|this app|the app|you)`,
  '(?:как |можно |можно ли |хочу )?(?:удалить|удали|стереть|сотри|очистить|очисти|забудь) (?:все|все это|все данные|все мои данные|мои данные|приложение|меня|историю)(?: (?:отсюда|здесь|с телефона))?', '(?:как |хочу )?начать (?:все )?(?:сначала|заново)',
);

// ---------- what the companies know ----------

/** Whose copy each kind came from, and what a Russian answer calls it. WhatsApp's chats and Apple's Health aren't here:
 * they come from my own phone, and those companies say they can't read them. */
/** "Where are my notes?", "How do I change what I wrote yesterday?": where my own words are, and what I can do with them there. */
const WHAT_I_WROTE = '(?:(?:my |the |a |an |all my |old |own )*(?:notes?|diary|journal|lines?|entry|entries|answers?|words)|(?:everything |all |(?:the|a|an|some|one) (?:things?|lines?|notes?|words?|entry) )?(?:that )?(?:what )?i(?:\'ve|ve| have)? (?:wrote|written|typed|write|type|said)(?: down)?)(?: (?:about (?:today|a day|the day)|here|in here|in this app|in the app|today|yesterday|before|earlier|last (?:week|month|year)|down))*';
/** Light or dark. */
const DARK_MODE = whole(
  '(?:(?:how (?:do|can|to)(?: i)?|can i|where (?:is|can i find)|is there(?: a| any)?|turn on|turn off|switch(?: to| on| off)?|change to|use|set|have|the|a) )*(?:dark|light|night) (?:mode|theme|look)(?: (?:on|off))?',
  '(?:(?:как|где|можно|есть ли|включить|выключить|сделать|мне|поставить) )*(?:темн|светл|ночн)\\p{L}+ (?:тем[ау]|режим|оформление)(?: (?:включить|выключить|включается))?',
);
const MY_WRITING = whole(
  `where(?:'s| is| are| did| do| does| can| will)? (?:i (?:find|see|read|open|get) )?${WHAT_I_WROTE}(?: (?:go|gone|kept|saved|stay|end up|live))?`,
  `(?:(?:how|where) (?:do|can|could|to|should)(?: i)? |can i |i want to |let me |please )*(?:find|see|read|open|search|look through|change|edit|fix|correct|rewrite|update|delete|remove|erase|take back|undo) ${WHAT_I_WROTE}`,
  '(?:show me |show |list |open )?(?:everything|all|all the (?:things|words|lines|notes)|the things) (?:that )?i(?:\'ve| have)? (?:wrote|written|typed)(?: (?:here|in here|in this app|in the app|down|so far))*', 'what (?:did i|have i) (?:write|written|type|typed)(?: down)? (?:here|in here|in this app|in the app|so far)',
  '(?:(?:где|покажи|покажи мне|открой|хочу увидеть|список) )?все,? что (?:я )?(?:здесь |тут |сюда )?(?:писала?|написала?|записала?|напечатала?)(?: (?:здесь|тут|сюда))?', 'что я (?:здесь |тут |сюда )(?:писала?|написала?|записала?)', '(?:а )?где (?:(?:все )?мо[йяи] (?:заметк[аи]|записи|дневник|слова|ответы)|(?:все )?то что я (?:писала?|написала?|записала?)|(?:найти|посмотреть) (?:мои (?:заметки|записи)|то что я (?:писала?|написала?|записала?)))(?: (?:вчера|сегодня|раньше|здесь))*',
  '(?:как|где|можно(?: ли)?) (?:мне )?(?:изменить|исправить|поправить|удалить|найти|переписать) (?:(?:мою|свою|мои|свои|эту) )?(?:заметк[уи]|запис[ьи]|строчк[уи]|то что я (?:писала?|написала?|записала?))(?: (?:вчера|сегодня|раньше|здесь))*',
);
const HAD: Record<string, [company: string, russian: string]> = {
  searches: ['Google', 'поиск'], 'location history files': ['Google', 'мои места'], 'YouTube videos watched': ['Google', 'просмотры на YouTube'], 'calendar events': ['Google', 'календарь'], 'Keep notes': ['Google', 'заметки'],
  'Facebook posts': ['Facebook', 'посты'], 'Messenger chats': ['Facebook', 'переписки'],
  'Instagram posts': ['Instagram', 'посты'], 'Instagram stories': ['Instagram', 'сторис'], 'Instagram chats': ['Instagram', 'переписки'],
  'X posts': ['X', 'посты'], 'Telegram chats': ['Telegram', 'переписки'], 'songs played (Spotify)': ['Spotify', 'музыка'], 'Netflix titles watched': ['Netflix', 'просмотры'],
  'books read': ['Goodreads', 'книги'], 'AI chats': ['ChatGPT', 'разговоры'], 'chats with Claude': ['Claude', 'разговоры'], 'chats with Gemini': ['Google', 'разговоры с Gemini'],
  'Signal chats': ['Signal', 'переписки'], 'Snapchat chats': ['Snapchat', 'переписки'], 'TikTok chats': ['TikTok', 'переписки'], 'searches on TikTok': ['TikTok', 'поиск'], 'TikTok posts': ['TikTok', 'видео'],
  'films in my Letterboxd diary': ['Letterboxd', 'фильмы'], 'books read (StoryGraph)': ['StoryGraph', 'книги'], 'Day One entries': ['Day One', 'дневник'], 'Journey entries': ['Journey', 'дневник'], 'LinkedIn positions': ['LinkedIn', 'работа'], 'periods (Flo)': ['Flo', 'цикл'],
};
/** What a company is called when I type it. Meta is both of its apps here. */
const CALLED = new Map<string, string[]>(Object.entries({
  google: ['Google'], гугл: ['Google'], youtube: ['Google'], ютуб: ['Google'], facebook: ['Facebook'], фейсбук: ['Facebook'], instagram: ['Instagram'], инстаграм: ['Instagram'], meta: ['Facebook', 'Instagram'], мета: ['Facebook', 'Instagram'], twitter: ['X'], твиттер: ['X'], x: ['X'],
  telegram: ['Telegram'], телеграм: ['Telegram'], spotify: ['Spotify'], netflix: ['Netflix'], goodreads: ['Goodreads'], chatgpt: ['ChatGPT'], openai: ['ChatGPT'], linkedin: ['LinkedIn'], flo: ['Flo'],
  signal: ['Signal'], snapchat: ['Snapchat'], снапчат: ['Snapchat'], tiktok: ['TikTok'], тикток: ['TikTok'], claude: ['Claude'], anthropic: ['Claude'], letterboxd: ['Letterboxd'], storygraph: ['StoryGraph'], 'day one': ['Day One'], journey: ['Journey'],
}));
/** "How do I delete my chat with Leo?", "Remove Instagram": one chat or one service, not everything (DELETE). */
const OUT_OF = `(?:${[...CALLED.keys()].join('|')}|whats ?app|ватсап|вотсап|imessage|google (?:searches|calendar|keep|maps|timeline)|(?:google )?maps timeline|apple journal|gemini)`;
const TAKE_OUT = whole(
  `(?:(?:how|where) (?:do|can|could|to|should|would)(?: (?:i|we|you))? |can (?:i|you) |could (?:i|you) |is there a way to |i want to |i'd like to |let me |please )*(?:delete|remove|take out|take|erase|get rid of|exclude|leave out|clear) (?:${[
    '(?:(?:just|only|one|a|an|the|my|our|this|that|these|all|single|whole|entire|some|certain) )*(?:chats?|conversations?|threads?|messages|texts)(?: (?:with|from|to|between) .{1,60}?)?',
    `(?:(?:just|only|my|all|everything|the|data|messages|chats|posts|one|from|on|of) )*${OUT_OF}(?: (?:data|chats?|messages|posts|history|copy|export))*`,
    '(?:(?:just|only|one|a|an|single|the|my) )+(?:service|source)|(?:(?:just|only|one|a|an|single|my) )+app',
  ].join('|')})(?: out)?${HERE}(?: from (?:here|this phone|my phone|selfkeeper|this app|the app))?`,
  `(?:(?:как|где|можно|можно ли|хочу|мне|нужно|пожалуйста) )*(?:удалить|удали|убрать|убери|стереть|сотри|исключить|исключи) (?:(?:мою|нашу|мои|наши|все|всю|всё|одну|только|эту|один|этот|из|данные|сообщения|чаты|посты) )*(?:(?:переписк[уи]|чаты?|сообщения|диалоги?)(?: (?:с|со|из|от) .{1,60}?)?|${OUT_OF}|(?:сервис|источник))(?: (?:отсюда|здесь|с телефона))?`,
);
const WHOSE = `(${[...CALLED.keys()].join('|')}|companies|they|all these companies|the companies|big tech|these apps|компании|они|все эти компании|корпорации)`;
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
  const wanted = CALLED.get(named?.slice(1).find(Boolean) ?? '') ?? null;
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

const MY_FILE = `(?:it|this|everything|all of it|(?:my |the )?(?:file|backup|copy|words|notes|lines|data|stuff)|my selfkeeper(?: file)?|what (?:i|i've|i have) (?:typed|wrote|written)|(?:everything|all) (?:i|i've|i have) (?:typed|wrote|written))${HERE}`;
const SAVED = whole(
  `when did i (?:last |most recently )?(?:save|back up|export) ${MY_FILE}(?: (?:as|to|in) (?:a |the |my )?files?)?(?: last| the last time)?`, `when did i (?:last )?back ${MY_FILE} up(?: last| the last time)?`, `when (?:did i last|have i last|was the last time i) (?:save|saved|back up|backed up|export|exported)(?: ${MY_FILE})?(?: (?:as|to|in) (?:a |the |my )?files?)?`,
  `when (?:was|is) (?:my|the) (?:last|latest|most recent) (?:backup|save|saved file|saved copy|copy|export)${HERE}`, `when was ${MY_FILE} (?:last )?(?:saved|backed up|exported)(?: last)?`,
  `(?:did i|have i)(?: ever| already)? (?:save|saved|back up|backed up|export|exported) ${MY_FILE}(?: (?:as|to|in) (?:a |the |my )?files?)?(?: yet| already| lately| recently)?`, `(?:is|are) ${MY_FILE} (?:saved|backed up)(?: (?:as|to|in) (?:a |the |my )?files?)?(?: yet| already)?`,
  `когда (?:я )?(?:в )?(?:последний раз )?(?:сохранял|экспортировал|копировал)а? (?:(?:мой |свой |этот )?файл|копию|все|всё|то что (?:я )?(?:здесь )?(?:писала?|написала?)|(?:мои |свои )?(?:записи|заметки|данные))(?: в файл| файлом)?(?: (?:в )?последний раз)?`,
  `когда (?:был[аио]? )?(?:последн(?:яя|ее|ий) )(?:копия|сохранение|файл|экспорт)(?: был[аио]?)?`, `(?:я )?(?:уже )?(?:сохранил|сохранял)а?(?: ли)?(?: я)? (?:(?:мой |свой |этот )?файл|копию|(?:мои |свои )?(?:записи|заметки))(?: в файл)?`,
);

/** "When did I last save my file?": the day, and whether I've written more since. Null when the question is another one. */
export function lastSaved(question: string, saved: () => { on: string | null; fresh: boolean }): Answered | null {
  const q = started(cleaned(question));
  if (!SAVED.test(q)) return null;
  const { on, fresh } = saved();
  const say = isCyrillic(q)
    ? on
      ? `Файл с тем, что записано здесь, в последний раз сохранён ${dayLabel(on)}. ${fresh ? 'С тех пор появилось новое.' : 'С тех пор ничего нового нет.'}`
      : 'На этом телефоне файл с тем, что записано здесь, ещё не сохраняли.'
    : on
      ? `I last saved what I typed as a file on ${when(on)}. ${fresh ? 'Something is new since then.' : 'Nothing is new since then.'}`
      : "I haven't saved what I typed as a file on this phone yet.";
  return { kind: 'answer', say, from: 'app', lines: [], rest: [], sure: true, open: 'kept' };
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

/** Where Selfkeeper runs, for the device a question names. True on December 26, 2026: the iPhone app is in the App Store, the Android
 * one is in a closed test on Google Play, and the one for Windows and for Macs with an Apple chip is on GitHub and no longer on the
 * website, so it is told only to who asks about a computer (README.md, docs/android-app.md). Change it when the Android app is there for everyone. */
function whereItRuns(q: string, android: boolean): [en: string, russian: string] {
  const [IPHONE, IPHONE_RU] = ['The iPhone app is in the App Store', 'Приложение для iPhone есть в App Store'];
  const [ANDROID, ANDROID_RU] = ['the Android app is in a closed test on Google Play', 'приложение для Android пока в закрытом тесте в Google Play'];
  const [COMPUTER, COMPUTER_RU] = ['there is a version for Windows and for Macs with an Apple chip on GitHub', 'версия для Windows и для Mac с чипом Apple есть на GitHub'];
  const up = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}`;
  const all: [string, string] = [`${IPHONE}, and ${ANDROID}.`, `${IPHONE_RU}, ${ANDROID_RU}.`];
  if (ON_LINUX.test(q)) return ['There is no app for Linux. The script behind the computer version runs there with Python 3.10 or later.', 'Приложения для Linux нет. Скрипт, на котором работает версия для компьютера, запускается там с Python 3.10 или новее.'];
  if (ON_TABLET.test(q)) return [`Selfkeeper is made for phones, not for tablets. ${all[0]}`, `Selfkeeper сделан для телефонов, не для планшетов. ${all[1]}`];
  if (ON_ANDROID.test(q) && android) return [`Yes, this is the Android app. It is in a closed test on Google Play. ${IPHONE}.`, `Да, это приложение для Android. Оно пока в закрытом тесте в Google Play. ${IPHONE_RU}.`];
  if (ON_ANDROID.test(q)) return [`${up(ANDROID)}, so only its testers can install it. ${IPHONE}.`, `${up(ANDROID_RU)}, поэтому поставить его могут только тестировщики. ${IPHONE_RU}.`];
  if (ON_COMPUTER.test(q)) return [`Yes, ${COMPUTER}. ${IPHONE}, and ${ANDROID}.`, `Да, ${COMPUTER_RU}. ${IPHONE_RU}, ${ANDROID_RU}.`];
  return all;
}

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
  if (SAVED_CHAT.test(q)) return answer('Telegram’s Saved Messages aren’t read here: most of what is kept there was written by somebody else. My chats with people are.', '«Избранное» из Telegram здесь не читается: там обычно лежат чужие тексты. Читаются чаты с людьми.');
  if (MADE_BY.test(q)) return answer('Claudia Kitova makes Selfkeeper. In Settings there is “Write to Claudia”.', 'Selfkeeper делает Клавдия Китова. В настройках есть «Write to Claudia».', { open: 'settings' });
  if (SEEN.test(q)) {
    return answer(
      'Anyone who can open my phone. Selfkeeper sends nothing to anyone, and with the lock in Settings on, it asks for me before it opens.',
      'Любой, кто может открыть мой телефон. Selfkeeper никому ничего не отправляет, а с замком в настройках он сначала проверит, что это я.',
      { open: 'kept' },
    );
  }
  if (LOCK.test(q)) {
    return answer(
      'With the lock in Settings. Then Selfkeeper asks for my face, my fingerprint or the phone’s passcode before it opens. It has no password of its own.',
      'Замком в настройках. Тогда Selfkeeper перед открытием проверит лицо, отпечаток или код-пароль телефона. Своего пароля у него нет.',
      { open: 'settings' },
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
  if (RUNS_ON.test(q)) return answer(...whereItRuns(q, android));
  if (LANGUAGES.test(q)) return answer('Selfkeeper answers in English and in Russian. Its buttons and pages are in English.', 'Selfkeeper отвечает на русском и на английском. Кнопки и страницы у него на английском.');
  if (WRONG.test(q)) {
    return answer(
      'I tap "This isn’t right" under the answer. There I can change the line it came from or take it out, and my own words come first: a note is enough. If the app itself gets something wrong, there is "Write to Claudia" in Settings.',
      'Под ответом есть «Это не так». Там можно исправить строку, из которой он взят, или убрать её. Мои собственные слова главнее всего: достаточно заметки. Если ошибается само приложение, в настройках есть «Write to Claudia».',
      { open: 'settings' },
    );
  }
  if (FREE.test(q) || ACCOUNT.test(q)) return answer('Selfkeeper is free: no in-app purchases, no ads, no subscription and no account.', 'Selfkeeper бесплатный: без встроенных покупок, рекламы, подписки и аккаунта.');
  if (AI.test(q)) {
    return answer(
      'Selfkeeper searches, counts and quotes what it has read here. A small model on this phone may check an answer and leave it out when it doesn’t fit. If the phone has its own AI, that one can also choose which of my lines answers, and draft replies. Nothing goes to any outside service.',
      'Selfkeeper ищет, считает и цитирует то, что здесь прочитано. Маленькая модель на этом телефоне может проверить ответ и убрать его, если он не подходит. Если у телефона есть свой ИИ, он может ещё выбрать, какая из моих строк отвечает на вопрос, и набросать ответ на сообщение. В другие сервисы ничего не уходит.',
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
  if (HID.test(q)) return answer('Everything I hid is on one page, with the way back.', 'Всё скрытое есть на одной странице, и там же его можно вернуть.', { open: 'comesup' });
  if (STOP_UP.test(q)) {
    return answer(
      'I choose that in Settings, under What comes up by itself: memories, dates, people to write to, one thing for today and questions, each on or off.',
      'Это выбирается в настройках, на странице «What comes up by itself»: воспоминания, даты, кому написать, одно дело на сегодня и вопросы. Каждое можно включить или выключить.',
      { open: 'comesup' },
    );
  }
  if (MY_WRITING.test(q)) {
    return answer(
      'Everything I typed here is on one page, with a search. A tap on a line lets me change it or remove it. A diary or notes from another app are in My story, under their days.',
      'Всё, что записано здесь, есть на одной странице, с поиском. Нажатие на строку даёт её изменить или убрать. Дневник и заметки из других приложений лежат в «My story», под своими днями.',
      { open: 'wrote' },
    );
  }
  if (DARK_MODE.test(q)) {
    return answer('In Settings, near the top: Dark mode. It can be on, off, or the same as my phone.', 'В настройках, сверху: Dark mode. Включить, выключить или как на телефоне.', { open: 'settings' });
  }
  if (TAKE_OUT.test(q)) {
    return answer(
      'One chat or one service can go, and the rest stays. It is gone from every page and from Ask, and I can bring it back.',
      'Можно убрать одну переписку или один сервис, а остальное останется. Убранного не будет ни на страницах, ни в ответах, и его можно вернуть.',
      { open: 'out' },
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
  if (ADD_PERSON.test(q)) {
    return answer(
      'With "Add someone by hand" at the end of People. It takes a name, and who they are to me; a birthday and a phone number go on their page. Whoever I have a chat with here is in People already.',
      'Кнопкой «Add someone by hand» в конце страницы People. Нужно имя и, если хочется, кем этот человек мне приходится; день рождения и телефон записываются на его странице. Те, с кем есть переписка, уже там.',
      { open: 'someone' },
    );
  }
  if (ADD_DATE.test(q)) {
    return answer(
      `With "Add a birthday" at the end of ${year}, or on that person's page. ${android ? 'The ones in a calendar file I add come in too.' : 'The ones in my Contacts and my calendar come in by themselves once those are turned on.'}`,
      `Кнопкой «Add a birthday» в конце ${today ? year : 'страницы моего года'} или на странице этого человека. ${android ? 'Те, что есть в добавленном файле календаря, тоже появятся.' : 'Те, что есть в контактах и в календаре, приходят сами, когда они включены.'}`,
      { open: 'ahead' },
    );
  }
  if (REMINDS.test(q)) {
    if (android) {
      return answer(
        `Not on Android yet. Today shows a birthday when it's near, and ${year} has every date I know.`,
        `На Android пока нет. Близкий день рождения видно в Today, а все даты, которые здесь известны, в ${today ? year : 'странице моего года'}.`,
        { open: 'ahead' },
      );
    }
    return answer(
      `Yes, on the days I choose, at 10 in the morning. In ${year} a tap on a date opens "Remind me": a month before, a week before, the day before or on the day. A plan with a day has it too.`,
      `Да, в те дни, которые я выберу, в 10 утра. В ${today ? year : 'странице моего года'} нажатие на дату открывает «Remind me»: за месяц, за неделю, за день или в сам день. У плана с датой это тоже есть.`,
      { open: 'ahead' },
    );
  }
  const reads = READS.test(q);
  if (reads || ADD.test(q)) {
    if (EMAIL.test(q)) return answer("The phone app doesn't read email. Selfkeeper on a computer reads the mail I sent from Gmail.", 'Почту приложение на телефоне не читает. Selfkeeper на компьютере читает письма, отправленные из Gmail.', { open: 'more' });
    const unread = unreadIn(q);
    if (unread) return answer(`Selfkeeper has no steps for ${unread}, but I can try its file. When I have a copy of my data from there, I add it on the page Add to my digital self: the app shows a few lines from it and asks before it keeps any.`, `Шагов для ${unread} здесь нет, но файл оттуда можно попробовать. Копию своих данных добавляют на странице «Добавить мои данные»: приложение покажет несколько строк и спросит, прежде чем что-то сохранить.`, { open: 'more' });
    if (reads) return answer('Yes, from a copy that I add. The steps are on the page Add to my digital self.', 'Да, из копии, которую я добавлю. Шаги есть на странице «Добавить мои данные».', { open: 'more' });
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
