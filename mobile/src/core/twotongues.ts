// One thing, whichever language says it: "sew" and «шью», "towel" and «полотенце», "UK" and «Англия». Many people live in two languages:
// they write to their mother in one and to a friend in the other, and ask in either. The nearest lines (nearest.ts) are looked for by every
// word of a question in both at once, and a line in the other language counts nearly as much as one in the same.
//
// Everyday words only, by field, as a phrase book has them. A word is matched in its own forms and in no others: by how a word begins,
// «простить» would be «просто», «карта» «картошка» and «друг» «другой». The forms are made from the word as a dictionary has it, and only for
// the few rows a question needs. A form that mostly means something else is left out («дорогой» of a road, «горе» of a mountain). What isn't
// in the table and sounds the same in both ("hackathon", «хакатон», a town, a firm) is found by its consonants.
//
// How a row is written: English words | Russian words. A noun in its first form, a verb in its infinitive, with "I" and "he" where they
// aren't regular («писать:пишу:пишет»). "!": this very form alone. "#": a noun that ends as adjectives do. "*": a noun of more than one. "-": this form
// is something else («большой-большое»: «большое спасибо»). "?": heard in a question, and not looked for in a line, where it mostly means something else.
//
// Phone-only.

import { words as stemsOf } from './ask.ts';
import * as ru from './words.ts';

const TABLE = `
spoon|ложка; fork|вилка; knife,knives!|нож; plate|тарелка; bowl|миска; cup,mug|чашка,кружка; bottle|бутылка; kettle|чайник; fridge,refrigerator|холодильник; freezer|морозилка; oven|духовка; stove|плита; sink|раковина
dishwasher|посудомойка; dishes!|посуда; microwave|микроволновка; skillet|сковорода,сковородка; saucepan|кастрюля; napkin|салфетка; jar|баночка; lid|крышка; tray|поднос; tablecloth|скатерть; corkscrew|штопор
towel|полотенце; soap|мыло!,мыле!,мылом!; shampoo|шампунь; shower|душ!,душем!; bathtub|ванна; bathroom|ванная!,ванной!,ванную!; toilet|туалет,унитаз; mirror|зеркало; razor|бритва; comb|расческа; sponge|губка; faucet|кран; diaper|подгузник,памперс
broom|веник; vacuum|пылесос; bucket|ведро; laundry|стирка,постирать; iron|утюг; washer|стиралка; trash,garbage,rubbish|мусор; rag?|тряпка; dust,dusty|пыль; dirt|грязь; mold|плесень; stain|пятно
house,home|дом,домик,домой!; apartment,flat|квартира; room|комната; bedroom|спальня; kitchen|кухня; balcony|балкон; staircase,stairs!|лестница; elevator|лифт; basement|подвал; attic|чердак; roof|крыша; wall|стена; ceiling|потолок
floor|этаж,пол?; door|дверь; window|окно; yard|двор; garden|огород,сад!,сада!,саду!,садом!,сады!; garage|гараж; fence|забор; gate|ворота*,калитка; porch|крыльцо; hallway|коридор; dorm,dormitory|общежитие,общага
furniture|мебель; bed|кровать,постель; couch,sofa|диван; armchair|кресло; chair|стул; table?|стол; shelf,shelves!|полка; closet,wardrobe,cupboard|шкаф; drawer|ящик?; dresser|комод; stool|табуретка; crib|кроватка
lamp|лампа,светильник; remote?|пульт; lightbulb|лампочка; candle|свеча,свечка; curtain|штора,занавеска; carpet,rug|ковер!,ковра!,ковры!,ковре!,коврик; pillow|подушка; blanket|одеяло,плед; mattress|матрас; vase|ваза; clock|будильник
key|ключ; lock|замок!,замка!,замки!; castle|замок?; box|коробка,ящик; basket|корзина; bag|сумка,пакет; backpack|рюкзак; suitcase|чемодан; luggage,baggage|багаж; wallet|кошелек; umbrella|зонт,зонтик; scissors|ножницы*
needle|иголка,игла; thread?|нитка; hammer|молоток; screwdriver|отвертка; ladder|стремянка; glue|клей#; rope|веревка; battery|батарейка,батарея; charger|зарядка; cable|кабель; socket|розетка; drill|дрель
renovation,renovate|ремонт,отремонтировать; repair,fix|починить:починю,чинить:чиню; landlord,landlady|хозяин?,хозяйка?,арендодатель; rent|аренда,арендовать; mortgage|ипотека; neighbor,neighbour|сосед,соседка; roommate,flatmate|сосед?,соседка?; tenant|жилец,квартирант
clothes,clothing|одежда; dress|платье; skirt|юбка; shirt|рубашка; tshirt,tee|футболка,майка; pants!,trousers!|штаны*,брюки*; jeans|джинсы*; shorts!|шорты*; coat|пальто!,шуба; jacket|куртка; sweater,jumper|свитер,кофта
hoodie|худи!,толстовка; hat|шляпа,шапка; cap?|кепка; scarf,scarves!|шарф,шарфик; glove|перчатка; mitten|варежка; sock|носки!,носков!,носок!,носками!; tights!|колготки*; underwear|трусы*,белье; bra|лифчик,бюстгальтер; robe|халат; tie|галстук
shoe|обувь,туфля,туфель!; boot|сапог,ботинок; sneaker|кроссовки*,кеды*; sandal|сандалии*,босоножки*; slipper|тапочки*,тапки*; pajamas!|пижама; swimsuit|купальник; belt|ремень; pocket|карман; button|пуговица,кнопка; zipper|молния; sleeve|рукав
size|размер; ring|кольцо!,кольца!,кольцом!,кольце!,колец!,кольцами!; earring|серьга,сережка,серьги!; necklace|ожерелье,колье!; bracelet|браслет; pendant|подвеска,кулон; jewelry,jewellery|украшение,драгоценность; perfume|духи!,духов!,духами!,парфюм
makeup|косметика,макияж; lipstick|помада; haircut|стрижка,подстричься:подстригусь:подстрижется; hair|волосы*; tattoo|тату!,татуировка; manicure|маникюр; glasses!|очки*
wear,wore!,worn!|носить:ношу,надеть:надену:наденет,надевать; sew,sewn!|шить:шью:шьет,сшить:сошью:сошьет; knit|вязать:вяжу:вяжет,вязание; embroider,embroidery|вышивать,вышивка; fabric,cloth|ткань; yarn,wool|пряжа,шерсть
bread|хлеб; butter|масло?; cheese|сыр; milk|молоко; egg|яйцо,яйца!,яиц!; meat|мясо; chicken|курица,куры!; beef|говядина; pork|свинина; fish|рыба; sausage|колбаса,сосиска; ham|ветчина; bacon|бекон; shrimp|креветка; yogurt|йогурт
rice|рис; pasta|макароны*,паста?; noodles!|лапша; porridge,oatmeal|каша,овсянка; potato|картошка,картофель; tomato|помидор,томат; onion|лук; garlic|чеснок; carrot|морковь,морковка; cucumber|огурец; cabbage|капуста; pepper|перец
mushroom|гриб; beans!|фасоль; beet|свекла; pumpkin|тыква; corn|кукуруза; salad|салат; soup|суп; borscht|борщ; dumplings!|пельмени!,пельменей!,вареники!,вареников!; pizza|пицца; sandwich|бутерброд,сэндвич; sauce|соус; mustard|горчица; vinegar|уксус
apple?|яблоко,яблоки!,яблок!; pear|груша; banana|банан; lemon|лимон; grape|виноград; strawberry|клубника; raspberry|малина; cherry|вишня,черешня; watermelon|арбуз; peach|персик; plum|слива; berry|ягода; fruit|фрукт; vegetable,veggie|овощ,овощи!; tangerine|мандарин
nut|орех; honey?|мед; jam|варенье; sugar|сахар; salt|соль; flour|мука!,муки!,муку!; dough|тесто!; cake|торт; pie|пирог,пирожок; pancake|блины!,блинов!,блинчик,оладушек,оладьи!; cookie,biscuit|печенье!,печенья!,печеньем!,печеньки!,печеньку!; candy|конфета; chocolate|шоколад,шоколадка; dessert|десерт
tea|чай#; coffee|кофе!; juice|сок; water|вода; wine|вино!,вином!; beer|пиво; vodka|водка; champagne|шампанское!,шампанского!; alcohol,booze|алкоголь; breakfast|завтрак,завтракать; lunch|обед,обедать; dinner,supper|ужин,ужинать
food|еда!,еды!,еде!,едой!; eat,ate!,eaten!|ел!,ела!,ели!,ем!,ест!,ешь!,едят!,поесть!,поел!,поела!,поели!,съесть!,съел!,съела!,съели!,кушать,покушать; drink,drank!,drunk!|пить!,пью!,пьет!,пьем!,пьют!,пил!,пила!,пили!,выпить:выпью:выпьет; hungry|голодный
tasty,delicious,yummy!|вкусный; cook|готовить:готовлю,приготовить:приготовлю,варить:варю,сварить:сварю; bake|печь!,пеку!,испечь!,испек!,испекла!,испекли!,выпечка; fry|жарить:жарю,пожарить:пожарю; recipe|рецепт; diet|диета
vegetarian|вегетарианец,вегетарианка; restaurant|ресторан; cafe|кафе!; bakery|пекарня,булочная!,булочной!; dish,meal|блюдо; snack|перекус; appetite|аппетит
head!,heads!|голова; face!,faces!|лицо; eye!,eyes!|глаз,глаза!; ear|ухо!,уху!,ухом!,уши!,ушей!,ушами!,ушах!; nose|нос!,носа!,носом!,носу!; mouth|рот!,рта!,рту!,ртом!; lip|губа; tooth,teeth!|зуб; cheek|щека; chin|подбородок; beard|борода; mustache|усы*
neck|шея; throat|горло; shoulder|плечо,плечи!,плеч!; elbow|локоть!,локти!,локтя!; hand!,hands!,arm!,arms!|рука; wrist|запястье; finger|палец; nail|ноготь!,ногти!,ногтей!,ногтями!; chest|грудь; stomach,belly,tummy|живот,желудок; leg!,legs!,foot!,feet!|нога
knee|колено,колени!,коленей!; ankle|щиколотка,лодыжка; heel|пятка,каблук; skin|кожа; bone|кость; brain|мозг; lung|легких!; liver|печень; kidney|почка; heart|сердце; blood|кровь; muscle|мышца; body|тело; voice|голос; breathe,breath|дышать:дышу:дышит,дыхание
sick|больная!,больной!,больна!,болен!,больны!,больные!,заболеть:заболею:заболеет,болеть:болею:болеет; disease,illness|болезнь,заболевание; healthy|здоровый!,здоровая!,здоровое!,здоровые!,здоров!,здорова!,здоровы!; health|здоровье; pain|боль; back?|спина
hurt,hurts!|болит!,болела!,болело!,болел!,болят!,больно!; migraine|мигрень; fever,temperature|температура; cough|кашель!,кашля!,кашлем!,кашлять; flu,influenza|грипп; allergy,allergic|аллергия,аллергик; infection|инфекция; virus|вирус; covid,coronavirus|ковид,коронавирус
quarantine,lockdown|карантин,самоизоляция; cancer|рак!,рака!,раком!,онколог,онкология; diabetes|диабет; stroke|инсульт; injury,injured!|травма; wound|рана; scar|шрам; bruise|синяк; fracture|перелом; plaster,cast?|гипс; bandage|бинт,повязка; dizzy|головокружение
surgery|операция; doctor|врач,доктор; nurse|медсестра; dentist|стоматолог,зубной!; surgeon|хирург; hospital|больница,госпиталь; clinic|поликлиника,клиника; test?|анализы!,анализов!,анализах!; pharmacy,drugstore|аптека; ambulance|скорая!,скорую!; pill,tablet|таблетка; medicine,medication,meds!|лекарство
vaccine,vaccination,vaccinated!|прививка,вакцина,привиться; injection|укол; diagnosis,diagnosed!|диагноз; pressure|давление; massage|массаж; pregnant|беременный; pregnancy|беременность; wheelchair,stroller|коляска; vitamin|витамин; pharmacist|фармацевт
psychologist,therapist|психолог,психотерапевт; therapy|терапия; psychiatrist|психиатр; depression,depressed!|депрессия; antidepressant|антидепрессант; insomnia|бессонница; weight|вес,похудеть; weigh|весить:вешу-весь-веси; height?|рост
smoke|курить:курю,покурить:покурю; cigarette|сигарета; sleep,slept!,asleep!|спать:сплю:спит,поспать:посплю:поспит,уснуть,заснуть; wake,woke!,awake!,woken!|проснуться,просыпаться,разбудить:разбужу; rest,resting!|отдых,отдыхать,отдохнуть; tired|усталый,усталость,уставший,устать:устану:устанет,уставать
year|год; month|месяц; week|неделя; weekend|выходные!,выходных!,выходным!; yesterday|вчера!; today|сегодня!; tomorrow|завтра!; morning|утро; evening|вечер; night|ночь; midnight|полночь; noon|полдень!; hour|час; minute|минута; seconds!|секунда
monday|понедельник; tuesday|вторник; wednesday|среда; thursday|четверг; friday|пятница; saturday|суббота; sunday|воскресенье; january|январь; february|февраль; march!|март; april|апрель; june|июнь; july|июль; august|август; september|сентябрь; october|октябрь; november|ноябрь; december|декабрь
spring|весна; summer|лето!,летом!,лета!,лету!; autumn|осень; winter|зима; century|век!,века!,веке!,веков!,веках!; calendar|календарь; early|рано!,ранний; late|поздно!,поздний,опоздать,опаздывать; once|однажды!; twice|дважды!; soon|скоро!; childhood|детство; future|будущее!,будущем!,будущего!
weather|погода; rain,rainy|дождь,дождик; snow|снег; wind,windy|ветер,ветра!,ветру!,ветром!,ветре!; sun,sunny|солнце,солнечный; cloud,cloudy|облако,туча; storm,thunderstorm|шторм,гроза,буря; thunder|гром; lightning|молния; fog,foggy|туман; ice!,icy!|лед!,льда!,льду!,льдом!
frost|мороз; heat!|жара; hot|жарко!,горячий; cold|холодно!,холодный,холод; warm|теплый; rainbow|радуга; sunset|закат; sunrise|рассвет; sky,skies!|небо; star|звезда; moon|луна; earthquake|землетрясение; flood|потоп,наводнение,затопить:затоплю; fire|пожар,огня!,огнем!
sea|море; ocean|океан; beach|пляж; lake|озеро; river|река; island|остров; mountain|гора!,горы!,гору!,горой!,горам!,горах!,горами!; hill|холм; valley|долина; cave|пещера; desert|пустыня; forest,woods!|лес; park|парк; bench|скамейка,лавочка; field|поле; farm|ферма,фермер; waterfall|водопад; volcano|вулкан; sand|песок; stone,rock|камень
tree|дерево,деревья!,деревьев!,деревьях!; flower|цветок,цветы!,цветов!,цветами!,цветочек; rose!,roses!|роза; tulip|тюльпан; grass|трава; leaf!,leaves?|листья!,листьев!,листик; plant|растение; seed|семена!; bush|куст; dacha|дача; village|деревня; swamp|болото; shore|берег!,берега!,берегом!,берегов!,берегах!
animal|животное!,животные!,животных!; dog|собака,пес!,пса!,псу!,собачка; puppy|щенок; cat|кошка,кот-кот,кот?; kitten|котенок,котята!,котят!; bird|птица,птичка; parrot|попугай#; pigeon|голубь; duck|утка,утенок; horse|лошадь,конь!,коня!,конем!; cow|корова; pig|свинья; goat|коза; sheep|овца; rabbit|кролик
bear|медведь; wolf,wolves!|волк; fox|лиса; deer|олень; tiger|тигр; elephant|слон; monkey|обезьяна; hedgehog|ежик; squirrel|белка!,белки!,белку!,белкой!; hamster|хомяк; mouse,mice!|мышь,мышка; rat|крыса; snake|змея; turtle|черепаха; frog|лягушка; whale|кит; dolphin|дельфин; seagull|чайка-чайку; butterfly|бабочка
insect|насекомое!,насекомые!,насекомых!; beetle|жук; spider|паук; cockroach|таракан; mosquito|комар; bee|пчела; ant|муравей#,муравьи!; tail|хвост; paw|лапа; vet,veterinarian|ветеринар; aquarium|аквариум; zoo|зоопарк; leash|поводок
car|машина,автомобиль; driver|водитель; passenger|пассажир; pilot!|пилот,летчик; truck|грузовик; gas,gasoline|газ,бензин; traffic|пробка?; parking|парковка; taxi,cab|такси!; bus|автобус; tram|трамвай#; subway,metro|метро!; station|станция,вокзал; train!,trains!|поезд,электричка; plane,airplane,aircraft|самолет; airport|аэропорт; flight|рейс,перелет,полет
fly,flew!,flown!|лететь:лечу:летит,летать,прилететь:прилечу:прилетит,улететь:улечу:улетит; boat|лодка,катер; ship|корабль; ferry|паром; sail,sailing!|парус; yacht|яхта; bike,bicycle|велосипед,велик; motorcycle|мотоцикл; scooter|самокат; wheel|колесо; engine|двигатель,мотор
road|дорога!,дороги!,дорогу!,дороге!,дорог!; bridge|мост; street|улица!,улицы!,улиц!; tunnel|тоннель; crash,accident?|авария; ticket|билет; trip,travel,journey|поездка,путешествие,путешествовать; hotel|отель,гостиница; hostel|хостел; map|карта?; tourist|турист; helmet|шлем
passport|паспорт; visa|виза; border|граница; customs!|таможня; embassy,consulate|посольство,консульство; country|страна; city,town|город; building|здание; lighthouse|маяк; club|клуб; capital?|столица; abroad|заграница; north|север; south|юг; east|восток; west|запад; vacation|отпуск,каникулы*; excursion|экскурсия; camping|кемпинг; tent|палатка
arrive,came!|приехать:приеду:приедет,приезжать,прийти:приду:придет,пришел!,пришла!,прибыть; leave,left?|уехать:уеду:уедет,уезжать,уйти:уйду:уйдет,ушел!,ушла!,ушли!,уходить:ухожу; return|вернуться:вернусь:вернется,возвращаться; visit|навестить:навещу,навещать,посетить:посещу
walk|гулять,погулять,прогулка,пешком!; run?,ran?|бегать,бежать:бегу:бежит,бегут!,побежать:побегу:побежит,пробежка; jog|пробежка,бегать; move!,moved!,moving!,moves!|переехать:перееду:переедет,переезжать,переезд; stay|остаться:останусь:останется-осталось-осталась-остались-остался,остановиться:остановлюсь
live!,lived!,living!,lives!|жить!,живу!,живет!,живем!,живут!,живете!,живешь!,жил!,жила!,жили!; castle,palace|дворец; tower|башня; monument|памятник; fountain|фонтан; market|рынок; port,harbor|порт
school|школа; kindergarten,daycare|садик,детсад; university,college|университет,универ,институт,вуз; student|студент,студентка,ученик,ученица; teacher|учитель,учительница,преподаватель,преподавательница,училка; lesson,class?|урок,занятие; course|курс!,курса!,курсы!,курсов!,курсах!,курсам!
exam|экзамен; grade!,grades!|оценка; homework|домашка; textbook|учебник; notebook|тетрадь,тетрадка; pencil|карандаш; pen|ручка?; paper?|бумага; blackboard|доска; classmate|одноклассник,одноклассница,однокурсник,однокурсница; graduate,graduation|выпускной!,выпуститься:выпущусь
diploma,degree?|диплом; thesis,dissertation|диссертация,диссер; lecture|лекция; library|библиотека; learn,learnt!|учиться:учусь,научиться:научусь,выучить:выучу,изучать,изучить:изучу; teach,taught!|преподавать,преподаю!,преподает!,научить:научу; study,studied!|учиться:учусь,изучать,учеба
explain,explanation|объяснить:объясню,объяснять,объяснение; read!,reading!,reads!|читать,прочитать,почитать; write,wrote!,written!|писать:пишу:пишет,написать:напишу:напишет; book|книга,книжка; poem,poetry|стихи!,стихов!,стихотворение,поэзия; story|рассказ,история; article|статья
diary|дневник; letter|письмо; newspaper|газета; magazine|журнал; dictionary|словарь; translator|переводчик,переводчица; translate,translation|перевод?,перевести?,переводить?; language|язык; math,maths!|математика; physics|физика; chemistry|химия; biology|биология; science|наука; geography|география; philosophy|философия; page|страница
question|вопрос; answer|ответ,ответить:отвечу,отвечать; mistake|ошибка,ошибиться; idea|идея; number|номер; note?,notes!|заметка; fairytale|сказка; crayon|мелок
work|работа,работать; job|работа; boss|начальник,начальница,босс; colleague,coworker|коллега; office|офис; company|компания,фирма; factory|завод,фабрика; salary,paycheck|зарплата,зп!,оклад; resume|резюме!; interview|собеседование,собес,интервью!; career|карьера; meeting|встреча,совещание,собрание
contract|договор,контракт; client,customer|клиент,заказчик; hire,hired!|нанять!,наняли!; fired!,layoff|уволить:уволю,увольнение,сокращение; quit!,quitting!,resign|уволиться:уволюсь,увольняться,бросить:брошу; retire,retirement|пенсия; retiree,pensioner|пенсионер,пенсионерка
project|проект; report|отчет; deadline|дедлайн; unemployed|безработный; profession|профессия; engineer|инженер; lawyer,attorney|юрист,адвокат; accountant|бухгалтер; hairdresser|парикмахер; electrician|электрик; plumber|сантехник; soldier|солдат; journalist|журналист; writer|писатель,писательница
artist|художник,художница; art|искусство; space?|космос; actor,actress|актер,актриса; musician|музыкант; programmer,developer|программист,разработчик; designer|дизайнер; tailor|портной#; judge|судья; king?|король; queen|королева; princess|принцесса; waiter,waitress|официант,официантка
money|деньги*,денег!; cash|наличные!,наличными!,наличка; bank|банк!,банком!,банков!,банковский; card|карта,карточка; loan|кредит; debt|долг; owe|долг; borrow,lend,lent!|одолжить:одолжу; tax|налог; savings!|сбережения!,накопления!; postcard|открытка; insurance|страховка; lottery|лотерея
pay,paid!|платить!,платит!,платим!,платил!,платила!,платили!,платят!,платишь!,заплатить:заплачу,оплатить:оплачу,оплата,оплачивать; price|цена; cost|стоил!,стоила!,стоили!,стоимость,стоит?; expensive|дорого!,дороже!,дороговато!,дорогие!; cheap|дешевый,дешевле!; discount|скидка
buy,bought!,purchase|купить:куплю,покупать,покупка; sell,sold!|продать!,продала!,продал!,продали!,продам!,продан!,продана!,продавать,продаю!,продает!,продают!; spend,spent!|потратить:потрачу,тратить:трачу; earn|заработать,зарабатывать; order|заказ,заказать:закажу:закажет,заказывать
shop,store|магазин; supermarket|супермаркет; receipt|чек; delivery|доставка; parcel,package|посылка; gift|подарок; present!,presents!|подарок; gave?,given?,give?|подарить:подарю,дарить:дарю; bring,brought!|привезти:привезу:привезет,привез!,привезла!,привезли!,принести:принесу:принесет,принес!,принесла!,принесли!
dollar,bucks!|доллар,бакс; euro|евро!; ruble|рубль; coin|монета; rich|богатый; poor|бедный; steal,stole!,stolen!|украсть!,украл!,украла!,украли!,украден!,украдена!,кража; thief,thieves!|вор!,воры!,воров!,вором!; scammer,scam|мошенник,мошенничество; police|полиция; crime|преступление; court|суд; prison,jail|тюрьма
happy,happiness|счастливый-счастливого-счастливо-счастливой,счастье; joy|радость; glad|рада!,рад!,рады!; sad,sadness|грустный,грусть,печаль; cry,cried!|плакать:плачу:плачет,заплакала!,заплакал!,рыдать; tears!|слеза,слезы!; laugh,laughter|смеяться:смеюсь:смеется,смех; smile|улыбка,улыбаться,улыбнуться
love?,loved!,loves!|любить:люблю,любовь!,любви!; liked!|нравиться:нравлюсь,понравиться:понравлюсь; hate|ненавидеть:ненавижу:ненавидит,ненависть; favorite,favourite|любимый; angry,anger|злой,злиться:злюсь,разозлиться:разозлюсь,сердиться:сержусь,злость; afraid!,scared!,fear|бояться:боюсь:боится,страх,страшно!,испугаться
anxiety,anxious|тревога,тревожный; worry|волноваться,беспокоиться:беспокоюсь,переживать; nervous|нервный,нервничать; scream,yell,shout|кричать:кричу:кричит,крикнуть,орать:ору:орет; hurry|спешить:спешу:спешит,торопиться:тороплюсь; panic|паника; calm|спокойно!,спокоен!,спокойна!,спокойствие; lonely,loneliness|одинокий,одиночество; bored,boring,boredom|скучный,скука; proud|горжусь!,гордиться:горжусь,гордость; ashamed,shame|стыдно!,стыд
jealous,jealousy|ревность,ревновать,ревнивый; envy|зависть,завидовать; surprised!,surprise|сюрприз,удивиться:удивлюсь; hope|надеяться:надеюсь:надеется,надежда; wish?|желание,пожелание; luck,lucky|удача,повезло!,повезет!; respect|уважение,уважать; miss!,misses!|скучать,соскучиться; hug|обнять:обниму:обнимет,обнимать; kiss|поцелуй#,целовать,поцеловать; forgive,forgave!,forgiven!|простить:прощу,прощать
apologize,apology,sorry!|извиниться:извинюсь,извинение,извини!,извините!,прости!,простите!; thank,thanks!,thankful,grateful|благодарный,благодарить:благодарю,спасибо!; promise|обещать,пообещать,обещание; cancel|отменить,отменять,отмена; postpone,reschedule|перенести?,перенесли?,перенесла?; invite,invitation|пригласить:приглашу:пригласит,приглашать,приглашение; agree|согласиться:соглашусь,согласен!,согласна!; refuse|отказаться:откажусь:откажется,отказываться; burn,burnt!|сжечь,сгореть:сгорит,обжечь,обжечься,ожог; regret|жалеть,пожалеть?,сожалеть; mood|настроение; feeling?,feelings!|чувство,ощущение; stress|стресс
trust|доверять,доверие; secret|секрет,тайна; truth|правду!,правды!,правдой!,правда?; lie!,lied!,lying!|врать!,вру!,врет!,врал!,врала!,соврать:совру:соврет,вранье,ложь; joke|шутка,шутить:шучу; funny|смешной; strange,weird|странный; dream,dreamt!|сон!,сна!,сны!,сне!,сном!,снов!,сниться:снюсь:снится,присниться:приснюсь:приснится,мечта,мечтать
family|семья; mother,mom|мама,мать!,матери!,матерью!; father,dad|папа,отец,отца!,отцу!,отцом!; parents!|родители!,родителей!,родителям!,родителями!; son|сын,сынок; daughter|дочь,дочка,доченька; brother|брат,братик; sister|сестра,сестричка; grandmother,grandma|бабушка,бабуля; grandfather,grandpa|дедушка,дед!,деда!
husband|муж; wife|жена; aunt|тетя,тетка; uncle|дядя; cousin|двоюродный,кузен,кузина; nephew|племянник; niece|племянница; grandson|внук; granddaughter|внучка; baby?,babies!|младенец,малыш?; child,children!,kid|ребенок,дети!,детей!,детям!,детьми!; twins!|близнецы!,близнецов!,двойняшки*
boy|мальчик; girl|девочка,девушка; man,men!|мужчина,мужик; guy|парень!,парня!,парнем!,парни!,мужик; woman,women!|женщина; friend|друг!,друга!,другу!,друзья!,друзей!,друзьям!,друзьями!,друзьях!,подруга,подружка; boyfriend|бойфренд,парень?; girlfriend|девушка?; guest|гость
relative|родственник,родственница; widow|вдова; orphan|сирота; stranger|незнакомец,незнакомка; enemy|враг; nanny,babysitter|няня; teenager,teen|подросток
marry,married!|жениться:женюсь,пожениться:поженюсь,замуж!,замужем!,женат!,женаты!; marriage|брак!,брака!,браке!,браком!; wedding|свадьба; bride|невеста; groom|жених; divorce,divorced!|развод,развестись!,развелись!,развелась!,развелся!; breakup|расстаться:расстанусь:расстанется,расставание,разошлись!
engaged!,engagement|помолвка; meet,met!|познакомиться:познакомлюсь,встретиться:встречусь,встречаться,знакомство,встреча; dating!,date?|свидание!,свидании!,встречаться?; fight,fought!,argue,argument,quarrel|ссора,ссориться,поссориться,поругаться,ругаться,драка,подраться; born!|родилась!,родился!,родилось!,родились!; birth|роды!,родов!,родах!,рождение!
birthday,bday|рождения!,рождении!,рождением!,днюха; die,died!,dying!|умереть!,умер!,умерла!,умерли!,умирать; death|смерть; dead?|мертвый; funeral|похороны*; grave|могила; cemetery|кладбище; memory|память,воспоминание; holiday|праздник; celebrate|праздновать,отпраздновать,отмечать
party|вечеринка,тусовка; christmas|рождество; easter|пасха; fireworks!|салют,фейерверк; name!,names!|имя!,имени!,имена!,именем!; surname|фамилия; age!,ages!|возраст; address!,addresses!|адрес; costume|костюм; toast|тост
phone|телефон,смартфон; photo,picture|фото!,фотография,фотка,снимок; video|видео!,видос; computer|компьютер,комп; laptop|ноутбук,ноут; keyboard|клавиатура; screen|экран; headphones!,earphones!,earbuds!|наушник; camera|камера,фотоаппарат; password|пароль; website|сайт; app|приложение; email|почта,имейл,мейл
message|сообщение; account|аккаунт; delete|удалить,удалять; result|результат; certificate|справка,сертификат; send,sent!|отправить:отправлю,отправлять,прислать:пришлю:пришлет-пришли,присылать,послать!,послала!,послал!; internet|интернет; tv,television|телевизор,телик,телек; radio|радио!; news|новость; robot|робот; printer|принтер; subscription,subscribe|подписка,подписаться:подпишусь:подпишется
talk,speak,spoke!,spoken!|говорить:говорю,поговорить:поговорю,разговаривать,разговор; ask|спросить:спрошу,спрашивать,попросить:попрошу; call|звонить:звоню,позвонить:позвоню,звонок,созвониться:созвонюсь,созвон; hear,heard!|слышать:слышу:слышит,услышать:услышу:услышит; listen|слушать!,слушаю!,слушала!,слушал!,слушает!,послушать!,послушала!
see,saw!,seen!|видеть:вижу:видит,увидеть:увижу:увидит; look,watch,watched!|смотреть:смотрю:смотрит,посмотреть:посмотрю:посмотрит; show?,showed!,shown!|показать:покажу:покажет,показывать; find,found!|найти:найду:найдет,нашел!,нашла!,нашли!,находка; lose,lost!|потерять,терять; search|искать:ищу:ищет,поискать:поищу:поищет
forget,forgot!,forgotten!|забыть:забуду:забудет,забывать; remember|помнить:помню,вспомнить:вспомню,вспоминать,запомнить:запомню; understand,understood!|понимать,понять!,поняла!,понял!,поняли!; decide,decision|решить:решу,решать,решение; choose,chose!,chosen!|выбрать:выберу:выберет,выбирать; choice|выбор!,выбора!,выборе!,выбору!,выбором!
try,tried!|попробовать,пробовать,попытаться,пытаться; help|помочь!,помогла!,помог!,помогли!,помогу!,поможет!,помоги!,помогите!,помогать,помощь; start,begin,began!,begun!|начать!,начала!,начал!,начали!,начну!,начинать; finish|закончить:закончу,заканчивать,окончить:окончу; stop,stopped!|перестать:перестану:перестанет,прекратить:прекращу
wait|ждать!,жду!,ждет!,ждем!,ждал!,ждала!,ждали!,подождать!,подожди!; open|открыть:открою:откроет,открывать; close?,closed!|закрыть:закрою:закроет,закрывать; broke!,broken!|сломать,сломаться,разбить!,разбила!,разбил!,разбилась!; build!,built!,builds!|построить:построю,строить:строю; clean|убирать,убраться,уборка
wash|мыть!,мыла!,помыть:помою:помоет,стирать,умыться; fall?,fell!,fallen!|упасть!,упал!,упала!,упали!,упало!,падать; cut?|порезать:порежу:порежет,резать:режу:режет; hide,hid?,hidden?|спрятать:спрячу:спрячет,прятать:прячу:прячет; catch?,caught?|поймать,ловить:ловлю; throw?,threw?,thrown?|выбросить:выброшу,выбрасывать,выкинуть
win,won!|выиграть,победить,победа-победы; lose?,lost?|проиграть; prize,award|приз!,приза!,призы!,призов!,награда,премия; dance|танцевать,танец,танцы!; sing,sang!,sung!|петь!,пою!,поет!,поют!,пела!,пел!,пели!,спеть!,спела!,спел!; song|песня; music|музыка; concert,gig|концерт; choir|хор!,хора!,хоре!,хору!
guitar|гитара; piano|пианино!,фортепиано!,рояль; violin|скрипка; drum|барабан; flute|флейта; cello|виолончель; trumpet|труба?; accordion|аккордеон,баян; harp|арфа; draw,drew!|рисовать,нарисовать,рисунок; paint|красить:крашу,покрасить:покрашу,краска; painting!,paintings!|картина,живопись
theater,theatre|театр; movie,film,cinema|фильм,кино!,киношка; sitcom,series!|сериал; stage?|сцена; opera|опера; ballet|балет; circus|цирк; museum|музей#; exhibition,exhibit|выставка; sculpture,statue|скульптура,статуя; photographer|фотограф; pottery,ceramics!|керамика
game|игра; play|играть,сыграть,поиграть; toy|игрушка; doll|кукла; puzzle|пазл,головоломка; chess|шахматы*; hobby|хобби!,увлечение; ball|мяч,мячик; team|команда; football,soccer|футбол; basketball|баскетбол; volleyball|волейбол; hockey|хоккей#; tennis|теннис
swim,swam!|плавать,поплавать,плавание; pool|бассейн; gym|спортзал,тренажерка; workout|тренировка; sport|спорт; athlete|спортсмен,спортсменка; anthem|гимн; jump|прыгать,прыгнуть,прыжок; climb|лазить,залезть:залезу,забраться:заберусь; yoga|йога; marathon|марафон; ski!,skiing!,skis!|лыжи*; skate|коньки!,каток; hike|поход!,похода!,походы!,походе!,походом!,походов!; fishing!|рыбалка; competition,contest|соревнование,конкурс; champion|чемпион; medal|медаль; race|гонка
red|красный; blue|синий,голубой; green|зеленый; yellow|желтый; white|белый; black|черный; pink|розовый; orange|оранжевый,апельсин; purple,violet|фиолетовый; gray,grey|серый-серый; brown|коричневый; gold,golden|золото,золотой-золотой-золотая; silver|серебро,серебряный; color,colour|цвет!,цвета!,цветом!
big,large,huge|большой-большое,огромный; small,tiny|маленький,крохотный; tall,high?|высокий; long!|длинный; short!|короткий-коротко; old?|старый; young|молодой; beautiful,pretty?|красивый; ugly|некрасивый,уродливый; smart,clever|умный; stupid,dumb|глупый,тупой-тупо; brave|смелый,храбрый; lazy|ленивый,лень!
strong|сильный-сильно-сильнее; weak|слабый; easy|легкий-легких; difficult|сложный,трудный; fast!,quick,quickly|быстрый; slow,slowly|медленный; loud|громкий; quiet|тихий; dark|темный; dirty|грязный; empty|пустой!,пустая!,пустое!,пустые!,пусто!,пустую!; full|полный
wet|мокрый; dry|сухой; soft|мягкий; heavy|тяжелый; important|важный; same|одинаковый; different|разный; half|половина; whole|целый!,целая!,целое!,целые!,целых!; round|круглый; sharp|острый; sweet|сладкий; sour|кислый; bitter|горький; fresh|свежий; real|настоящий; free!|свободный,бесплатный; busy|занят!,занята!
safe|безопасный; dangerous,danger|опасный,опасность; new!|новый; simple|простой!,простая!,простые!,простое!
church|церковь!,церкви!,церковью!,храм; cathedral|собор; pray,prayer|молиться:молюсь,молитва; god|бог,господи!,боже!; angel|ангел; bible|библия; monastery|монастырь; priest|священник; mosque|мечеть; baptism,baptized!,christening|крещение,крестить:крещу,крестины*; cross?|крест; ghost|призрак,привидение; magic|волшебный,магия
war|война; army|армия; weapon|оружие; bomb|бомба; president|президент; government|правительство; election|выборы!,выборов!,выборах!; vote|голосовать,проголосовать; protest|протест,митинг; law|закон; tradition|традиция; culture|культура; citizenship|гражданство; immigration,emigration|иммиграция,эмиграция; refugee|беженец
problem|проблема; reason|причина; plan|план,планировать; goal|цель; habit|привычка; rule|правило; advice|совет,посоветовать; chance|шанс; success|успех; failure|провал,неудача; experience|опыт; example|пример; list|список; document|документ; signature|подпись; schedule|расписание; queue|очередь
light?,lights!|свет!,светом!; noise,noisy|шум,шумный; silence|тишина; smell|запах,пахнуть; sound?|звук; shadow|тень; planet|планета; world|мир!,мира!,мире!; nature|природа; energy|энергия; electricity|электричество; electric|электрический; tile|плитка; guard?|охранник,охрана; metal|металл; wooden|деревянный; glass!|стекло; plastic|пластик
volunteer|волонтер,волонтерить; camp!|лагерь; hairdryer|фен; heater|обогреватель; fan?|вентилятор; stamp|марка; envelope|конверт; flag|флаг; sword|меч; crown|корона; dragon|дракон; lion|лев?,львы!,львица; goose,geese!|гусь; puppet|марионетка; wizard|волшебник; rooster|петух; fly?|муха; poison|яд; arrow|стрела; shield|щит; anchor|якорь; parade|парад; trophy|кубок
`;

/** Names of a place people shorten, and two letters that are a word: a question may have nothing else. */
const SHORT = `
york,ny!,nyc!|йорк!,йорке!,йорка!,нй!; america!,usa!|америка,сша!,штаты!,штатах!,штатов!; england,britain,uk!|англия,британия,великобритания; russia|россия,рф!; petersburg|питер!,питере!,питера!,петербург,спб!; moscow|москва,мск!
emirates!,dubai,uae!|эмираты*,дубай!,дубае!,дубая!,оаэ!; ai!|ии!; hr?|эйчар,кадровик; id?|удостоверение; pc!|комп
`;

type Row = { en: string[]; ru: string[]; made?: Made };
/** Every form of the words of a row, and how the index keeps them. `asked`: the ones that mostly mean something else in a line, and are only heard in a question. */
type Made = { en: Set<string>; ru: Set<string>; asked: Set<string>; stems: Set<string> };

const VOWEL = /[аеиоуыэюя]$/u;
const HUSH = /[гкхжшчщ]$/u;
const all = (stem: string, endings: string): string[] => endings.split(' ').map((one) => stem + (one === '-' ? '' : one));
/** «ложка» is «ложек» of many, «окно» «окон», «письмо» «писем», and «горло» stays «горл». */
function ofMany(stem: string): string[] {
  const its = /^(.*?)([ьй]?)([кнлмрцб])$/u.exec(stem);
  if (!its) return [stem];
  if (its[2]) return [`${its[1]}е${its[3]}`];
  return VOWEL.test(its[1]) || !its[1] ? [stem] : [stem, `${its[1]}о${its[3]}`, `${its[1]}е${its[3]}`];
}
/** The ones that end like «кость» and are "he". */
const HE = new Set(`рубль гвоздь дождь медведь голубь олень конь лагерь словарь календарь январь февраль апрель июнь июль сентябрь октябрь ноябрь декабрь учитель писатель преподаватель водитель пароль шампунь ремень картофель
рояль корабль гость камень якорь автомобиль двигатель`.split(/\s+/));
function noun(word: string): string[] {
  const [stem, last] = [word.slice(0, -1), word.slice(-1)];
  if (last === 'а') return [word, ...all(stem, `${/ц$/u.test(stem) ? 'ы ей ею' : HUSH.test(stem) ? 'и ой ей ою ею' : 'ы ой ою'} е у ам ами ах`), ...ofMany(stem)];
  if (last === 'я') {
    const bare = stem.replace(/ь$/u, '');
    return [word, ...all(stem, 'и е ю ей ям ями ях'), ...(VOWEL.test(stem) ? all(stem, 'й') : bare !== stem ? [`${bare}ей`] : [`${stem}ь`, ...ofMany(stem).slice(1)])];
  }
  if (last === 'о') return [word, ...all(stem, 'а у ом е ам ами ах'), ...ofMany(stem)];
  if (last === 'е') return [word, ...all(stem, /[цщжшч]$/u.test(stem) ? 'а у ем ам ами ах' : 'я ю ем и й ям ями ях ей'), ...(/[цщжшч]$/u.test(stem) ? ofMany(stem) : [])];
  if (last === 'ь') {
    if (!HE.has(word)) return [word, ...all(stem, HUSH.test(stem) ? 'и ью ей ам ами ах' : 'и ью ей ям ями ях')];
    const short = /[^аеиоуыэюя][её]н$/u.test(stem) ? stem.replace(/[её]н$/u, 'н') : stem;
    return [word, ...all(short, 'я ю ем е и ей ям ями ях'), ...all(stem, 'я ю ем е и ей ям ями ях')];
  }
  if (last === 'й') return [word, ...all(stem, 'я ю ем е и ев ям ями ях')];
  // «молоток», «палец», «кошелек»: the last vowel goes away
  const short = /[оеё][кц]$/u.test(word) && word.length > 4 ? ['', ...(/[её].$/u.test(word) ? ['ь', 'й'] : [])].map((soft) => word.replace(/[оеё](.)$/u, `${soft}$1`)) : [];
  return [word, ...[word, ...short].flatMap((one) => all(one, `${/ц$/u.test(one) ? 'ы ев' : HUSH.test(one) ? 'и ей' : 'ы'} а у ом ем е ов ам ами ах`))];
}
const several = (word: string): string[] => [word, ...all(word.slice(0, -1), 'ов ев ей ам ями ами ям ах ях'), ...ofMany(word.slice(0, -1))];
/** «красный», «маленький», «синий», «хороший». */
function adjective(word: string): string[] {
  const stem = word.slice(0, -2);
  if (/[гкх]$/u.test(stem)) return all(stem, 'ий ой ая ое ие ого ому им ом ую их ими о а и');
  if (word.endsWith('ий')) return all(stem, /[жшчщ]$/u.test(stem) ? 'ий ая ее ие его ему им ем ей ую их ими' : 'ий яя ее ие его ему им ем ей юю их ими');
  return [...all(stem, 'ый ой ая ое ые ого ому ым ом ую ых ыми ее о а ы -'), ...(/[^аеиоуыэюяь]н$/u.test(stem) ? [stem.replace(/н$/u, 'ен')] : [])];
}
/** «пишу», «пишешь»: the forms of now, by "I" and "he". */
function ofNow(i: string, he: string): string[] {
  const stem = he.slice(0, -2);
  const many = i.endsWith('у') ? ['ут', 'ат'] : ['ют', 'ят'];
  return he.endsWith('ит') ? [i, ...all(stem, 'ишь ит им ите и ь ьте'), stem + many[1], `${stem}ят`] : [i, ...all(stem, `ешь ет ем ете ${VOWEL.test(stem) ? 'й йте' : 'и ите'}`), stem + many[0]];
}
function verb(said: string): string[] {
  const [whole, i, he] = said.split(':');
  const own = /(?:ть|ти)с[ья]$/u.test(whole);
  const bare = (one: string): string => (own ? one.replace(/с[ья]$/u, '') : one);
  const word = bare(whole);
  const stem = word.slice(0, -2);
  const before = stem.slice(0, -1);
  let now: string[];
  if (i && he) now = ofNow(bare(i), bare(he));
  else if (word.endsWith('ить')) now = ofNow(i ? bare(i) : `${before}${/[жшчщ]$/u.test(before) ? 'у' : 'ю'}`, `${before}ит`);
  else if (/[ое]вать$/u.test(word)) { const at = stem.slice(0, -3) + (word.endsWith('овать') || /[цжшчщ]евать$/u.test(word) ? 'у' : 'ю'); now = ofNow(`${at}ю`, `${at}ет`); }
  else if (word.endsWith('нуть')) now = ofNow(`${before}у`, `${before}ет`);
  else now = ofNow(`${stem}ю`, `${stem}ет`);
  // «потеряно», «куплены»
  const done = own ? [] : /[ая]ть$/u.test(word) ? all(stem, 'н на но ны нный нная нное нные нную нного') : word.endsWith('ить') ? all(i ? i.slice(0, -1) : before, 'ен ена ено ены енный енная енное енные енную') : [];
  const forms = [word, ...(word.endsWith('ть') ? all(stem, 'л ла ло ли') : []), ...now, ...done];
  return own ? forms.map((form) => form + (VOWEL.test(form) ? 'сь' : 'ся')) : forms;
}
const NOT_VERBS = new Set('кровать память смерть тетрадь кость гость нить ткань шерсть радость грусть ревность зависть гордость беременность новость злость ненависть стоимость драгоценность мечеть скатерть опасность помощь ночь полночь дочь'.split(' '));
const isDone = (said: string): boolean => (said.includes(':') || /(?:ть|ться|тись)[!?]?$/u.test(said)) && !NOT_VERBS.has(said.replace(/[!?]$/u, '')) && said !== 'мать!';
function russianForms(said: string): string[] {
  if (said.endsWith('!')) return [said.slice(0, -1)];
  if (said.endsWith('*')) return several(said.slice(0, -1));
  if (said.endsWith('#')) return noun(said.slice(0, -1));
  if (isDone(said)) return verb(said);
  return /(?:ый|ий|ой)$/u.test(said) ? adjective(said) : noun(said);
}
/** "try", "tries", "trying"; a thing has no "-ing": "head" is no "heading out". */
function englishForms(said: string, does: boolean): string[] {
  if (said.endsWith('!')) return [said.slice(0, -1)];
  const y = /[^aeiou]y$/u.test(said);
  const many = y ? `${said.slice(0, -1)}ies` : /(?:s|sh|ch|x|z)$/u.test(said) ? `${said}es` : `${said}s`;
  if (!does) return [said, many];
  const twice = /(?:^|[^aeiou])[aeiou][bdgklmnprt]$/u.test(said) && !/(?:er|en|on|or|it)$/u.test(said) ? said + said.slice(-1) : said;
  return [said, many, y ? `${said.slice(0, -1)}ied` : /e$/u.test(said) ? `${said}d` : `${twice}ed`, `${/[^eoy]e$/u.test(said) ? said.slice(0, -1) : twice}ing`];
}
const small = (word: string): string => word.toLowerCase().replace(/ё/gu, 'е').replace(/’/gu, "'");
function madeOf(row: Row): Made {
  if (!row.made) {
    const does = row.ru.some(isDone);
    const made: Made = { en: new Set(), ru: new Set(), asked: new Set(), stems: new Set() };
    for (const side of ['en', 'ru'] as const) for (const one of row[side]) {
      const [said, ...never] = one.split('-');
      const word = said.replace(/\?$/u, '');
      for (const form of side === 'en' ? englishForms(word, does) : russianForms(word)) if (form.length > 1 && !never.includes(form)) (said.endsWith('?') ? made.asked : made[side]).add(form);
    }
    for (const form of [...made.en, ...made.ru]) for (const stem of stemsOf(form)) made.stems.add(stem);
    for (const form of made.ru) if (form.length < 3) made.stems.add(form);
    row.made = made;
  }
  return row.made;
}

/** The rows by how their words begin: only those a question may need are ever made. */
let byStart: Map<string, Row[]> | undefined;
function rowsAt(start: string): Row[] {
  if (!byStart) {
    byStart = new Map();
    for (const line of `${TABLE};${SHORT}`.split(/[;\n]/u)) {
      if (!line.trim()) continue;
      const [en, rus] = line.split('|').map((side) => side.split(',').map((one) => one.trim()));
      const row: Row = { en, ru: rus };
      for (const at of new Set([...en, ...rus].flatMap((one) => one.split('-')[0].split(':')).map((one) => one.slice(0, 2)))) { const had = byStart.get(at); if (had) had.push(row); else byStart.set(at, [row]); }
    }
  }
  return byStart.get(start) ?? [];
}
/** Every form of a row as it is written in the table, for the test that reads them all. */
export const formsOf = (line: string): Made => { const [en, rus] = line.split('|').map((side) => side.split(',').map((one) => one.trim())); return madeOf({ en, ru: rus }); };
const ROWS_OF = new Map<string, Row[]>();
/** The rows a word stands in, as it is typed. */
export function rowsOf(typed: string): Row[] {
  const word = small(typed).replace(/'s$/u, '');
  let its = ROWS_OF.get(word);
  if (!its) {
    if (ROWS_OF.size > 5000) ROWS_OF.clear();
    const side = ru.isCyrillic(word) ? 'ru' : 'en';
    ROWS_OF.set(word, (its = rowsAt(word.slice(0, 2)).filter((row) => madeOf(row)[side].has(word) || madeOf(row).asked.has(word))));
  }
  return its;
}
/** Whether a word of the table is a thing, what is done or how something is: by how the Russian of its row ends. */
export function rowIs(rows: Row[], word: string): 'thing' | 'does' | 'how' | null {
  const said = rows.flatMap((row) => row.ru.map((one) => one.split('-')[0]));
  const how = (one: string): boolean => /(?:ый|ий|ой)\??$/u.test(one);
  if (ru.isCyrillic(word)) {
    const its = said.filter((one) => russianForms(one.replace(/\?$/u, '')).includes(small(word)));
    if (its.length && its.every((one) => one.endsWith('!'))) return null; // one form alone doesn't say what it is
    return its.some(how) ? 'how' : its.length && its.every(isDone) ? 'does' : 'thing';
  }
  return said.some(how) ? 'how' : said.every((one) => isDone(one)) || (isDone(said[0]) && said.filter(isDone).length * 2 >= said.length) ? 'does' : 'thing';
}
/** The words of the table that begin as this one does, in its language: one of them may be what was meant. `things`: no verbs. */
export function formsNear(word: string, things: boolean): string[] {
  const russian = ru.isCyrillic(word);
  return rowsAt(word.slice(0, 2)).filter((row) => !things || !row.ru.some(isDone)).flatMap((row) => { const made = madeOf(row); return [...made[russian ? 'ru' : 'en'], ...[...made.asked].filter((form) => ru.isCyrillic(form) === russian)]; });
}
/** The table read ahead of a question (readahead.ts). */
export const readTable = (): void => { rowsAt(''); };
/** How the index keeps the words that say the same. */
export const stemsIn = (rows: Row[]): string[] => rows.flatMap((row) => [...madeOf(row).stems]);
/** Whether a word of the index may be the word asked for in the other language: `saysIt` tells whether it is. */
export const otherTongue = (rows: Row[], stem: string, russian: boolean): boolean => ru.isCyrillic(stem) !== russian && rows.some((row) => madeOf(row).stems.has(stem));
/** Where a word means nothing of its own: "of course" is no course, «друг друга» no friend, "fell asleep" no fall, "happy birthday" nobody's happiness, «по дороге» no road. */
const SAYINGS = /(?<!\p{L})(?:друг (?:\p{L}{1,3} )?друг\p{L}*|of course|data scien(?:ce|tists?)|(?:fell|fall|falls|falling|fallen) (?:asleep|in love|apart|through|for|into|ill|sick)|(?:the |some )?rest(?= of| is| was| are| will|[,.!?;]|$)|no worries|don['’]?t worry|mother-in-law|(?:in|by) law|look(?:ing|s|ed)? forward|catch(?:ing)? up|my last name|in the end|time series|book series|(?:as|so|how) long(?: as)?|came across|heads?(?= (?:up|out|to|home|back|over|off|in|for|towards?)(?!\p{L}))|happy(?= (?:belated )?(?:birth ?day|b-?day|new year|holidays|anniversary|valentine|easter|thanksgiving|halloween|christmas|hour|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:mother|father|women)|\d))|warm(?=(?:est)? (?:regards|wishes))|по дороге|дед\p{L}* мороз\p{L}*|\p{L}+-in-law)(?!\p{L})/giu;
/** What somebody is called to their face, and is not the thing itself: «Спасибо, солнце», «радость моя». */
const CALLED = 'солнце|солнышко|радость моя|радость|dear';
const TO_THEIR_FACE = new RegExp(`(?:^|[“.!?…] ?)(?:hey |hi |ok |okay |good morning |привет |спасибо )?(?:my |мо[йяе] )?(?:${CALLED})(?=\\s*(?:[^\\p{L}\\s]|\\p{Lu}|$))|(?<=, ?|(?:my|мо[йяе]|you|good morning|good night|hi|hey|ok) )(?:${CALLED})(?=\\s*(?:[^\\p{L}\\s]|\\p{Lu}|$))`, 'gu');
const EITHER_CASE = new RegExp(`(?<!\\p{L})(?:${CALLED})(?!\\p{L})`, 'iu');
/** The words of a text that say what they mean. */
export const wordsMeant = (text: string): string[] => {
  let said = text.replace(SAYINGS, ' ');
  if (EITHER_CASE.test(said)) said = said.replace(/(?<=^|[“.!?…] ?)\p{Lu}(?=\p{Ll})/gu, (one) => one.toLowerCase()).replace(TO_THEIR_FACE, ' ');
  return (said.match(/\p{L}+(?:['’]\p{L}+)*/gu) ?? []).map(small);
};
/** What stands in one of those sayings, or is somebody's name for me. */
const IN_A_SAYING = /^(?:друг|course|data|scien|f[ae]ll|asleep|love|ill|sick|rest|worr|mother|law|look|forward|catch|last|name|end|time|series|book|long|came|head|happ|warm|дорог|мороз|солн|радост|dear|apart|through)/u;
/** The very words of some rows, as one pattern, and whether a saying may have one: a line is held against it hundreds of times a question. */
const VERY = new WeakMap<Row[], Record<'en' | 'ru', { is: RegExp; unsure: boolean }>>();
function veryWords(rows: Row[], side: 'en' | 'ru'): { is: RegExp; unsure: boolean } {
  let its = VERY.get(rows);
  if (!its) {
    const of = (one: 'en' | 'ru') => {
      const forms = [...new Set(rows.flatMap((row) => [...madeOf(row)[one]]))];
      return { is: new RegExp(`(?<!\\p{L})(?:${forms.map((form) => form.replace(/е/gu, '[её]').replace(/'/gu, "['’]")).join('|') || '(?!)'})(?!\\p{L}|['’](?!s(?!\\p{L}))\\p{L})`, 'iu'), unsure: forms.some((form) => IN_A_SAYING.test(form)) };
    };
    VERY.set(rows, (its = { en: of('en'), ru: of('ru') }));
  }
  return its[side];
}
/** Whether a text has one of the very words, in the other language: the index keeps «прости» and «просто» as one, and "take care" as a car. */
export function saysIt(rows: Row[], text: string, russian: boolean): boolean {
  const { is, unsure } = veryWords(rows, russian ? 'en' : 'ru');
  return is.test(text) && (!unsure || is.test(wordsMeant(text).join(' ')));
}

/** A word of two or three letters that is a word all the same: "ny", «рф». */
export const isShortWord = (word: string): boolean => word.length < 4 && rowsOf(word).length > 0;

// ---------- the same by its sound ----------

/** The consonants of a word, as both alphabets write them: "Portugal" and «Португалия» are p-r-t-g-l, "festival" and «фестиваль» f-s-t-v-l. */
export function soundOf(word: string): string {
  const low = ru.isCyrillic(word) ? ru.latin(word) : ru.plain(word);
  return low.replace(/x/gu, 'ks').replace(/w/gu, 'v').replace(/ph/gu, 'f').replace(/th/gu, 't').replace(/kh/gu, 'h').replace(/ck|q/gu, 'k')
    .replace(/ti(?=on)|ts(?:iya|iy|i)?|c(?=[eiy])/gu, 'C').replace(/(?<=C)on(?=al|$)/gu, '').replace(/shch|sch|sh|ch|zh/gu, 'X').replace(/c/gu, 'k')
    .replace(/z/gu, 's').replace(/[aeiouyjh']/gu, '').replace(/(.)\1+/gu, '$1');
}
