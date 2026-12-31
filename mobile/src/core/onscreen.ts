// What a page may show by itself of the things I searched for, asked an AI or wrote: only what I wouldn't mind on a screen
// someone else can see. The rules for what comes up by itself (coming.ts: fine) keep out what is hard. A search can be
// private without being hard: a symptom, a salary, a loan, a dating app, a lawyer, someone's name. So this list is wider,
// in the languages tongues.ts can tell apart. One line too many kept out costs nothing: another one is shown, or none.
//
// Phone-only. Slow words (gentle.ts: isDark) come last: ask only about a line that is about to be shown.

import { fine } from './coming.ts';
import { isDark } from './gentle.ts';
import type { Mine } from './mine.ts';

/** Word beginnings. A short one that also starts everyday words is written out whole, with a $ at its end; one with a * may
 * stand anywhere in a word, as German puts words together ("Hausarzt"). */
const PRIVATE = [
  // body and mind
  `symptom diagnos disease illness sick$ sickness pain$ pains$ painful hurts$ ache aching headache migraine fever$ cough bleed blood$ rash$ itch swollen lump$ infect virus flu$ cold$ sore$ nausea vomit diarrh constipat
bladder kidney liver$ thyroid hormon testoster estrogen period$ periods$ menstru menopaus pregnan fertil ivf$ contracept birth$ abort miscarr std$ sti$ hiv$ aids$ herpes doctor hospital clinic surg medic pill$ pills$ dose$ dosage
vitamin supplement antidepress ssri$ prozac zoloft xanax ozempic therap psych depress anxi panic adhd autis bipolar insomnia sleepless burnout stress lonel cry$ crying suicid overdos addict rehab sober drunk alcohol hangover weed$ cannabis drug
drugs cocaine vape vaping smok nicotin weight$ lose$ diet$ diets$ calorie obes fat$ bmi$ anorex bulimi hair$ acne wrinkl botox filler$ skin$ tooth teeth dentist cancer tumor tumour dementia alzheimer stroke$ seizure disab insur
dying dead$ death died$ funeral obituar grief griev will$ inherit`,
  `симптом диагноз болезн боле боль$ боли$ болит болят температур кашель кашл сыпь зуд$ инфекц вирус грипп простуд тошнот рвот понос запор$ почк печен щитовид гормон месячн менстру климакс беремен овуляц зачат контрацепт презерватив
аборт выкидыш эко$ узи$ вич$ врач доктор больниц поликлин клиник операци лекарств таблет доз$ доза$ витамин антидепресс терапи терапевт псих депресс тревож тревог паник$ панич сдвг аутиз бессонниц выгоран стресс одиночеств плак суицид
зависимост алкогол пьян похмел наркот сигарет курить$ курени вес$ веса$ похуд диет калори ожирен прыщ акне морщин ботокс зуб стоматолог рак$ рака$ опухол деменц инсульт инвалид страховк смерт умер умир похорон поминк наследств завещан гороскоп`,
  // money and work
  `money$ salary salaries wage$ wages$ income tax$ taxes$ debt loan$ loans$ mortgage credit$ bank$ banks$ banking overdraft bankrupt benefit welfare unemploy pension invest$ investing stock$ stocks$ crypto bitcoin gambl casino$ betting$ lotter$ lottery afford
broke$ rent$ evict fired$ layoff laid$ resign quit$ boss$ coworker colleague hr$ severance interview$ resume$ cv$ negotiat promotion$ job$ jobs$ career`,
  `деньг денег зарплат оклад доход налог долг$ долги$ долгов кредит ипотек займ банкрот пособи безработ пенси инвестиц акци крипт биткоин ставк$ ставки$ казино лотере аренд уволь уволен увольн начальник начальниц коллег резюме собеседован ваканс работ`,
  // love, family, the law
  `love$ loves$ lover$ dating$ date$ dates$ tinder bumble$ hinge$ grindr boyfriend girlfriend husband wife$ ex$ crush$ cheat affair$ divorc separat$ separation breakup break$ jealous toxic narciss gasligh$ gaslight relationship marriage$ marry$ sex$ sexy sexual porn nude naked erotic escort fetish
kink$ condom lube$ orgasm gay$ lesbian bisexual transgender lgbt$ queer$ coming$ stalk custody adopt$ adoption lawyer attorney legal$ illegal court$ sue$ suing lawsuit police arrest prison jail$ crime$ fraud scam$ stolen immigra asylum deport visa$ visas$ citizenship
passport abuse abusive violen gun$ guns$ weapon password hack$ hacked secret`,
  `любов любим$ любит$ любить$ люблю$ влюб свидани$ свидания$ знакомств тиндер парень$ девушк муж$ мужа$ мужем$ мужу$ жена$ жены$ женой$ бывш измен$ измена$ измены$ изменил изменя развод развес расста ревн отношени секс порно эротик голая голый презер оргазм гей$ геи$ лесби
усыновл опек$ опека$ алимент адвокат юрист суд$ суда$ судеб полици арест тюрьм мошен украл иммигра эмигра убежищ депорт виза$ визу$ визы$ гражданств паспорт насили оружи пароль взлом секрет`,
  // beliefs and politics
  `religio god$ church$ pray$ prayer bible$ quran koran muslim islam jewish jew$ jews$ christian atheis politic elect$ election vote$ voting president protest war$ wars$ refugee army$ military draft$ mobiliz sanction horoscop tarot`,
  `религи бог$ бога$ церк молитв библи коран ислам мусульм еврей евре христиан атеи политик выбор$ выборы$ выборов$ президент протест митинг войн беженц арми мобилиз военком санкци таро$`,
  // German, French, Spanish, Italian, Portuguese, Dutch, Polish, Turkish, Swedish, Czech, Finnish, Romanian, Hungarian, Ukrainian
  `*arzt$ *ärzt *klinik *krank *schmerz *anwalt *kredit *schwanger *scheidung *gehalt$ *gehälter *steuern$ *schulden *medikament *therapi *polizei *versicherung *angst$ *sucht$ *krebs$ *lohn$ *miete$ *kündigung *hypothe *ziekte *dokter *belasting *lening$
krank schmerz fieber husten arzt ärzt klinik medikament tablett schwanger verhüt abtreib zyklus periode$ blut$ krebs tumor depress angst$ ängste einsam selbstmord suizid sucht$ süchtig alkohol abnehm gewicht zahn zähne haut$ haar tod$ tot$ gestorben beerdig erbe$ erbschaft testament
geld$ gehalt$ gehält lohn$ löhne steuer$ steuern$ steuererkl schuld kredit bank$ konto miete$ kündig arbeitslos jobcenter bürgergeld hartz rente$ aktie bewerb lebenslauf chef$ chefin kollege liebe$ freundin ehemann ehefrau scheidung trennung$ beziehung affäre nackt anwalt gericht$ polizei strafe$ anzeige$ asyl aufenthalt visum einbürger kirche$ krieg wahl$ wahlen$`,
  `malad douleur fièvre toux$ médec docteur hôpital hopital clinique médicament pilule enceinte grossesse avort règles$ cancer tumeur déprim dépress angoiss anxié solitud suicid alcool maigrir poids$ régime$ dent$ dents$ peau$ cheveu mort$ morte$ décès enterre obsèques héritage testament argent salaire impôt dette crédit prêt$ banque loyer$ chômage retraite$
licenci démission patron$ collègue entretien$ amour$ copain copine mari$ femme$ divorce rupture$ couple$ infidél sexe sexuel nu$ nue$ avocat tribunal police$ plainte$ asile$ église guerre élection préfecture titre$`,
  `enferm dolor$ dolores$ fiebre tos$ médic medic hospital clínica pastilla embaraz aborto regla$ cáncer cancer tumor depres ansied soledad suicid alcohol adelgaz peso$ dieta diente piel$ pelo$ muert murió funeral herencia testamento dinero sueldo salario impuest deuda crédito préstamo hipoteca banco$ alquiler desempleo paro$ pensión despid
renuncia jefe$ jefa$ entrevista amor$ novio novia marido esposa$ esposo$ divorcio ruptura infidel sexo sexual desnud abogado juicio$ policía denuncia$ asilo iglesia guerra eleccion`,
  `malatt dolore dolori febbre tosse medic dottor ospedale clinica pillola incinta gravidanza aborto ciclo$ cancro tumore ansia$ solitudine suicid alcol dimagr peso$ dieta dente$ denti$ pelle$ capelli morte$ morto$ funeral eredità testamento soldi$ stipendio tasse$ debit credito prestito mutuo banca$ affitto disoccup pensione licenzia dimission capo$ colloquio
amore$ fidanzat marito$ moglie$ divorzio separazione tradiment sesso sessual nuda$ nudo$ avvocato tribunale polizia denuncia$ chiesa guerra elezion doença$ dor$ dores$ febre tosse$ hospital grávida gravidez câncer ansiedade solidão álcool emagrecer morte$ dinheiro salário imposto dívida empréstimo aluguel desemprego demiss chefe$ namorad marido$ divórcio
traição advogado polícia igreja$ eleiç`,
  `ziek pijn$ koorts hoest$ dokter huisarts kliniek medicijn pil$ zwanger abortus menstruatie kanker depressie eenzaam zelfmoord afvallen gewicht dieet tand$ tanden$ huid$ dood$ begrafenis erfenis geld$ salaris belasting schulden lening hypotheek huur$ werkloos uitkering ontslag baas$ sollicit liefde$ vriendje vriendin$ scheiding relatie$ vreemdgaan seks naakt
advocaat rechtbank politie asiel kerk$ oorlog verkiezing chorob ból$ bóle$ bólu$ gorączk kaszel lekarz szpital klinik lek$ leki$ tabletk ciąż ciaz aborcj miesiączk rak$ raka$ depresj lęk samotno samobój alkohol odchudz waga$ dieta$ ząb zęb skóra$ śmier zmarł pogrzeb spadek$ pieniądz pensja$ zarobk podatek podatki dług$ długi$ kredyt pożycz bank$ czynsz bezroboci emerytur zwolnien szef$ rozmowa$
miłoś chłopak dziewczyn mąż$ żona$ rozwód rozstani zdrada seks$ nago$ adwokat prawnik sąd$ policj azyl kościół wojn wybory`,
  `hasta$ hastalık ağrı ateş$ öksürük doktor hastane klinik ilaç ilac hap$ hamile kürtaj adet$ kanser depresyon kaygı yalnız intihar alkol kilo$ zayıfla diyet diş$ cilt$ ölüm öldü cenaze miras$ para$ maaş vergi borç kredi$ banka$ kira$ işsiz emekli istifa patron$ mülakat aşk$ sevgili koca$ karı$ boşan ayrılık aldat seks$ çıplak avukat mahkeme polis$ cami$ savaş seçim
sjuk$ smärt feber$ hosta$ läkare sjukhus gravid$ abort cancer$ ångest ensam$ självmord vikt$ banta tand$ död$ begravning arv$ pengar$ lön$ skatt$ skuld lån$ hyra$ arbetslös kärlek pojkvän flickvän skilsmäss naken advokat$ polis krig$ val$ nemoc bolest horečk kašel lékař doktor$ nemocnic těhot potrat rakovin úzkost osamě sebevra hubnut smrt$ pohřeb peníze plat$ daně dluh půjčk nájem$ výpověď
láska$ rozvod nevěr sex$ nahá právník soud$ policie válk volb sairau kipu$ kuume$ lääkär sairaala raska ahdist yksinäi itsemurh laihdut kuolem hautaja raha$ palkka$ vero$ velka$ laina$ vuokra$ työttöm rakkau avioero seksi alasti asianajaja poliisi sota$ boal durer$ febr spital sarcin avort anxietat singurăt sinucid slăbi moarte înmormânt bani$ salari impozit datori împrumut chirie șomaj iubi divorț sex$ avocat poliți război
beteg fájdalom láz$ köhög orvos kórház terhes abortusz rák$ szorong magány öngyilk fogyás halál temetés pénz fizetés adó$ adós hitel lakbér munkanélk szerel válás$ szex meztelen ügyvéd rendőr háború választás хвороб біль$ болить гарячк лікар лікарн ліки$ вагітн аборт рак$ депресі тривог самотн самогуб схуднен смерт помер похорон гроші$ грошей$ зарплат подат борг$ кредит$ оренд безробіт
звільнен кохан хлопець$ дівчин чоловік$ дружин розлучен зрад секс$ адвокат поліц притул церкв війн вибори$ мобіліз`,
].join(' ').split(/\s+/);
/** What two words say together, or a word whose beginning is an everyday one's as well ("рецепт на" is a doctor's, "рецепт пирога" isn't). */
const TOGETHER = [
  'prescri', 'antib[iy]ot', 'antibiót', 'mris?$', 'x-?rays?$', 'ultrasound', 'colonosc', 'va[ck]c?in', 'vacuna', 'szczepi', 'impf', 'all?erg', 'diabet', 'asthma', 'cholest', 'gastrit', 'uti$', 'h(?:a?e)morrh', 'yeast infect', 'paternity', 'bald(?:ing|ness)?$', 'bad breath', 'night sweat', 'sweating', 'snor', 'moles?$',
  'hearing (?:loss|aid|test)', 'heart (?:rac|rate|attack|palp|beat)', 'chest$', 'sugar level', 'blood', 'tired$', 'sleep(?:ing)?$', 'nursing home', 'borrow', 'say no$', '(?:hate|kill|hurt|harm) (?:myself|me)$', 'i am (?:fat|ugly|old|alone)$', 'blut(?:druck|test|wert)', 'ordonnance',
  'why (?:is|does|did|do|doesn.?t|won.?t|am|are) (?:i|he|she|they|my)$', '(?:he|she) (?:does|do|did|is|was|has|never|ignor|like|love|text)', '(?:like|love|want|miss|text)s? me$', 'my (?:mother|mom|mum|father|dad|son|daughter|kid|child|baby)',
  'рецепт\\p{L}* на$', 'рецептурн', 'электронн\\p{L}* рецепт', 'антибиот', 'анализы$', 'анализ\\p{L}* (?:кров|моч)', 'сда\\p{L}+ анализ', 'мрт$', 'кт$', 'рентген', 'флюорограф', 'прививк', 'вакцин', 'кров(?:ь|и|ью)$', 'давлени', 'аллерг', 'диабет', 'астм[аыу]$', 'холестерин', 'гастрит', 'цистит', 'геморр', 'молочниц', 'отцовств', 'облыс', 'лысе',
  'изо рта', 'поте(?:ю|ет|ть)$', 'храп', 'родинк', 'микроза', 'занять (?:денег|у)$', 'одолж', 'престарел', 'сокращени', 'увол', 'я (?:толст|некрасив|стар|урод)', 'нравлюсь$', 'как отказать', 'молчит$', '(?:мне|меня) не (?:пишет|звонит|любит|хочет)', 'почему (?:я|он|она|муж|жена|мама|папа|сын|дочь|мой|моя)$',
].map((one) => one.replace(/ /gu, '\\s+'));

const ending = (word: string) => (word.endsWith('$') ? `${word.slice(0, -1)}(?!\\p{L})` : word);
const words = [...new Set(PRIVATE)].map((word) => (word.startsWith('*') ? `\\p{L}*${ending(word.slice(1))}` : ending(word)));
/** Read on small letters: a line's own are made small once, which is much quicker than a pattern that takes both. */
const PRIVATE_RE = new RegExp(`(?<!\\p{L})(?:${[...words, ...TOGETHER.map(ending)].join('|')})`, 'u');
/** An address, a phone number, a login: nothing with a link, an @ or a long number. */
const EXACT = /@|https?:|www\.|\d{3,}(?<!(?:19|20)\d\d)|\d(?:[ -]?\d){6,}/u;

/** Whether a text is of the body, money, love, the law or beliefs. */
export const ofPrivate = (text: string): boolean => PRIVATE_RE.test(text.toLowerCase());
/** Whether a line speaks of something I'd rather not have on a screen someone else can see. */
export const isPrivate = (text: string): boolean => EXACT.test(text) || ofPrivate(text);

/** Whether one of my lines may be shown on a page I didn't ask it from. */
export const forAnyone = (mine: Mine, text: string): boolean => !!text.trim() && !isPrivate(text) && fine(mine, text) && !isDark(text);
