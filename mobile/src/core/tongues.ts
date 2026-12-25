// Which language a search is in, from its few words. A name, a brand or a word many languages share says nothing, and then
// the answer is null: "zug berlin krakau" is German by its first word, "berlin krakau" is nobody's. Letters decide what
// they can (ы is Russian, ї is Ukrainian, ł is Polish), and what only the alphabet tells stays open (`script`).
//
// Each language has the little words of a question and everyday things to look up. The second list also says which
// searches are about nothing private: a train, the weather, a recipe (shifted.ts shows those as examples).
//
// Phone-only.

import { COMMON, ORDINARY } from './words.ts';

export type Tongue = string;

/** The names the pages say. A language without one here still counts among the searches, and never makes a line of its own. */
export const NAMES: Record<Tongue, string> = {
  en: 'English', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', pt: 'Portuguese', nl: 'Dutch', pl: 'Polish', tr: 'Turkish', sv: 'Swedish', cs: 'Czech', fi: 'Finnish',
  ro: 'Romanian', hu: 'Hungarian', ru: 'Russian', uk: 'Ukrainian', ja: 'Japanese', ko: 'Korean', zh: 'Chinese', he: 'Hebrew', el: 'Greek', ka: 'Georgian', hy: 'Armenian', th: 'Thai',
};

/** The little words, and after the bar the everyday things. A word two of them share is in both, or in neither. */
const WORDS: Record<Tongue, string> = {
  en: `how what the best near for to of is are where when why who can do does i my you your with without vs and or on from about make making made get find buy cheap used open opening new free between after before under over this which many much often should keep keeps small easy long quiet clean wash dry fix fold remove tonight tomorrow sunday saturday weekend
| recipe recipes weather forecast train trains ferry timetable schedule map maps museums parks garden gardens gardening flower flowers plant plants tree trees bird birds bike bikes cycling movie movies films book books library
music song songs chords guitar concerts theatre exhibition soup cake bread salad coffee tea cheese bakery restaurants cafes market shops store stores beach lake river mountain mountains hike hikes hiking walk walks trail trails
island islands castle bridge airport flights flight hotels furniture sofa shelf shelves paint curtains knitting sewing pottery drawing chess puzzle puzzles game games football swimming pool lens translate translation dictionary meaning grammar cat cats kettle bookshelf mirror posters balcony scarf jigsaw`,
  de: `wie was wo wann warum wer welche welcher welches der das und oder für mit ohne nach vom zum zur im beim ein eine einen ist sind kann man ich mein meine nicht auf bei kaufen günstig gebraucht machen selber beste besten nähe heute morgen öffnungszeiten geöffnet unterschied zwischen anleitung wieviel zu aus selbst diese dieses lange oft viel hilft einfach leicht leise haltbar entfernen reinigen waschen trocknen kochen backen falten streichen gießen bringen stimmen sonntag samstag montag woche wochenende
| rezept rezepte wetter zug züge bahn fahrplan verbindung straßenbahn fähre karte strecke stadtplan museen garten blumen pflanze pflanzen baum bäume vögel fahrrad radweg kino filme buch bücher bücherei bibliothek musik lied lieder liedtext noten gitarre klavier konzert konzerte ausstellung suppe kuchen brot nudeln salat kaffee käse bäckerei markt
geschäft laden strand see fluss berge wandern wanderung wanderweg wanderwege insel inseln schloss brücke bahnhof flughafen flüge möbel lampe vorhänge stricken nähen töpfern zeichnen schach spiel spiele fußball schwimmbad schwimmen übersetzung wörterbuch bedeutung flohmarkt weihnachtsmarkt spielplatz ausflug ausflugsziele regale katze katzen wasserkocher tür fenster wohnung balkon spiegel plakat plakate tomaten sofa`,
  fr: `comment quoi où quand pourquoi qui quel quelle quels quelles le les des du et ou pour avec sans dans sur sont une mon ma mes je près meilleur meilleure pas faire acheter ouvert horaires aujourd'hui demain entre différence combien il
| recette recettes météo trains tramway itinéraire carte musée musées parc jardin jardins fleurs plantes arbre arbres oiseau oiseaux vélo cinéma livre livres bibliothèque musique chanson chansons paroles accords guitare exposition théâtre soupe gâteau pain pâtes salade café thé fromage boulangerie marché magasin plage lac rivière montagne randonnée
randonnées île îles château pont gare aéroport vols meuble meubles étagère lampe peinture rideaux tricot couture poterie dessin échecs jeu jeux piscine appareil traduction dictionnaire signification grammaire brocante`,
  es: `cómo como qué que dónde donde cuándo cuando por para con sin los las del el y una mi mis cerca mejor mejores barato comprar hacer abierto horario horarios hoy mañana entre diferencia cuánto cuanto porque cuál con
| receta recetas tiempo tren trenes autobús autobuses tranvía mapa ruta rutas museo museos parque jardín jardines flores plantas árbol árboles pájaros bicicleta bicicletas cine película películas libro libros biblioteca música canción canciones letra acordes guitarra concierto conciertos exposición teatro sopa ensalada queso panadería mercado tienda tiendas playa
playas lago río montaña montañas senderismo isla islas castillo puente estación aeropuerto vuelos muebles estantería lámpara pintura cortinas coser cerámica dibujo ajedrez juego juegos fútbol piscina cámara traducción traductor diccionario significado gramática`,
  it: `come cosa dove quando perché quale quali il gli della dello delle degli dei di e per con senza nel nella una mio mia vicino migliore migliori economico comprare fare aperto orari oggi domani tra differenza quanto che sono del
| ricetta ricette meteo treno treni autobus orario mappa percorso museo musei parco giardino giardini fiori piante albero alberi uccelli bicicletta bici libro libri biblioteca musica canzone canzoni testo accordi chitarra concerto concerti mostra mostre teatro zuppa torta pane insalata caffè formaggio panetteria mercato negozio negozi spiaggia spiagge lago fiume
montagna montagne escursione escursioni sentiero sentieri isola isole castello ponte stazione aeroporto voli mobili scaffale lampada tende maglia cucito ceramica disegno scacchi gioco giochi calcio piscina traduzione dizionario significato grammatica pianoforte`,
  pt: `como onde quando porque quem qual quais das para sem um uma meu minha perto melhor melhores barato comprar fazer aberto horário horários hoje amanhã entre diferença quanto não é são por e
| receita receitas previsão trem comboio ônibus autocarro mapa rota museu museus parque jardim jardins flores plantas árvore árvores pássaros bicicleta filme filmes livro livros biblioteca música canção canções letra cifra violão guitarra exposição teatro sopa bolo pão salada café queijo padaria mercado loja lojas praia praias lago rio montanha montanhas
trilha trilhas ilha ilhas castelo ponte estação aeroporto voos móveis estante luminária cortinas tricô costura cerâmica desenho xadrez jogo jogos futebol piscina câmera tradução dicionário significado gramática`,
  nl: `hoe wat waar wanneer waarom wie welke het een of voor met zonder naar bij mijn ik je niet op uit kopen goedkoop tweedehands maken beste vandaag morgen openingstijden verschil tussen hoeveel zijn
| recepten weer trein treinen dienstregeling kaart tuin bloemen planten bomen vogels fiets fietsen fietsroute bioscoop boek boeken bibliotheek muziek liedje liedjes songtekst akkoorden gitaar tentoonstelling soep taart brood koffie thee kaas bakker bakkerij winkel winkels strand rivier bergen wandelen wandeling wandelroute eiland eilanden kasteel
brug vliegveld vluchten meubels kast gordijnen breien naaien keramiek tekenen schaken spel spelletjes voetbal zwembad vertalen vertaling woordenboek betekenis rommelmarkt musea markt recept`,
  pl: `jak co gdzie kiedy dlaczego kto który która które ile czy i w na z do od dla bez nie jest są mój moja blisko najlepszy najlepsze tani tanie kupić zrobić otwarte godziny dziś jutro między różnica się po
| przepis przepisy pogoda pociąg pociągi autobus tramwaj rozkład mapa trasa trasy muzeum muzea ogród kwiaty rośliny drzewo drzewa ptaki rower rowery kino filmy książka książki biblioteka muzyka piosenka piosenki tekst akordy gitara pianino koncert koncerty wystawa teatr zupa ciasto chleb makaron sałatka kawa herbata piekarnia targ sklep sklepy plaża jezioro rzeka góry
szlak szlaki wyspa wyspy zamek most dworzec lotnisko loty meble półka zasłony szydełko szycie ceramika rysowanie szachy gra gry basen tłumaczenie tłumacz słownik znaczenie gramatyka`,
  tr: `nasıl ne nerede nereye zaman neden hangi kaç bir ve için ile iyi yakın ucuz yapılır yapımı açık bugün yarın arasında fark mi mı
| tarifi tarif tarifleri hava durumu tren otobüs vapur saatleri harita müze müzeler bahçe çiçek çiçekler bitki ağaç kuş bisiklet sinema kitap kitaplar kütüphane müzik şarkı şarkılar sözleri akor gitar piyano konser sergi tiyatro çorba kek ekmek salata kahve çay peynir fırın pazar mağaza plaj göl nehir dağ yürüyüş adalar köprü istasyon havalimanı uçak mobilya perde örgü dikiş
seramik çizim satranç oyun oyunlar futbol havuz çeviri sözlük anlamı`,
  sv: `hur vad när varför vem vilken vilket och eller för utan till från av på att är jag mitt nära bästa billig köpa göra öppet öppettider idag imorgon mellan skillnad inte
| recept väder tåg buss tidtabell karta muséer trädgård blommor växter träd fåglar cykel böcker bok bibliotek musik låt låtar låttext ackord gitarr utställning soppa kaka tårta bröd sallad kaffe bageri affär butik sjö fjäll vandring vandra vandringsled ö öar slott flygplats flyg möbler hylla gardiner sticka sy keramik schack spel fotboll simhall översätta ordbok betydelse loppis strand`,
  cs: `jak co kde kdy proč kdo který která které kolik v na z do od pro bez není je jsou můj moje blízko nejlepší levně koupit udělat otevřeno dnes zítra mezi rozdíl
| recept recepty počasí vlak vlaky autobus tramvaj řád mapa trasa muzeum zahrada květiny rostliny strom stromy ptáci kolo kino filmy kniha knihy knihovna hudba píseň akordy kytara koncert koncerty výstava divadlo polévka dort chléb salát káva čaj sýr pekárna trh obchod obchody pláž jezero řeka hory ostrov hrad zámek most nádraží letiště letenky nábytek záclony pletení šití keramika kreslení šachy
hra hry bazén překlad překladač slovník význam`,
  fi: `miten mitä missä milloin miksi kuka mikä kuinka on ei minun lähellä paras parhaat halpa ostaa tehdä auki aukioloajat tänään huomenna välillä ero
| resepti reseptit sää juna junat bussi aikataulu kartta reitti museo puutarha kukat kasvit puu puut linnut pyörä elokuva elokuvat kirja kirjat kirjasto musiikki laulu sanat soinnut kitara konsertti näyttely teatteri keitto kakku leipä salaatti kahvi tee juusto leipomo kauppa kaupat järvi joki vuori patikointi saari saaret linna silta asema lentokenttä lennot huonekalut hylly verhot neulonta ompelu keramiikka
piirtäminen shakki peli pelit jalkapallo uimahalli käännös sanakirja merkitys`,
  ro: `ce unde când cine care cât și sau pentru cu fără din în este sunt meu mea aproape cel ieftin cumpăr fac deschis azi mâine între diferența
| rețetă rețete reteta vremea tren trenuri autobuz hartă traseu trasee muzeu muzee grădină flori plante copac păsări bicicletă carte cărți bibliotecă muzică cântec versuri acorduri chitară expoziție teatru supă pâine salată cafea ceai brânză brutărie piață magazin plajă lac râu munte munți insulă castel gară aeroport zboruri mobilă raft perdele tricotat cusut ceramică desen șah joc jocuri piscină traducere dicționar`,
  hu: `hogyan mi mit hol mikor miért melyik hány és vagy az nem legjobb olcsó vásárlás készítése nyitva nyitvatartás ma holnap között különbség közel
| recept receptek időjárás vonat busz villamos menetrend térkép útvonal múzeum múzeumok kert virág virágok növény fák madár madarak bicikli kerékpár mozi filmek könyv könyvek könyvtár zene dalszöveg akkordok gitár zongora kiállítás színház leves torta kenyér saláta kávé sajt pékség piac üzlet tó folyó hegy hegyek túra túrák sziget vár híd állomás repülőtér repülőjegy bútor polc függöny kötés varrás kerámia rajz sakk játék játékok foci uszoda fordító szótár jelentése strand`,
  ru: `что как где когда почему кто какой какая какие сколько и или для без из на от это есть купить сделать своими руками сегодня лучшие лучший рядом отличие разница между завтра
| рецепт рецепты погода поезд поезда электричка автобус трамвай расписание карта маршрут маршруты музей музеи парк сад цветы растения дерево деревья птицы велосипед кино кинотеатр фильм фильмы книга книги библиотека музыка песня песни текст аккорды гитара пианино концерт концерты выставка выставки театр суп торт пирог хлеб салат кофе чай сыр пекарня рынок магазин магазины пляж озеро река горы
поход остров острова замок мост вокзал аэропорт билеты самолет самолёт мебель полка лампа шторы вязание шитье шитьё керамика рисование шахматы игра игры футбол бассейн перевод переводчик словарь значение грамматика ресторан рестораны кафе борщ блины`,
  uk: `як що де коли чому хто який яка яке скільки та або для без із від біля найкращий купити зробити сьогодні завтра між різниця це є завтра
| рецепти потяг потяги розклад мапа музеї квіти рослини дерева птахи велосипед кінотеатр фільм фільми книги бібліотека музика пісня пісні акорди гітара піаніно виставка суп хліб кава сир пекарня ринок крамниця озеро річка гори похід острів замок міст вокзал квитки літак меблі полиця штори кераміка малювання шахи гра ігри басейн переклад перекладач словник значення борщ рецепт погода автобус трамвай карта маршрут маршрути музей парк сад дерево кіно книга концерт концерти театр торт салат чай магазин магазини пляж лампа шахи футбол граматика ресторан кафе`,
};

/** Everyday things named alike in most of them: harmless, and no sign of any language. */
const SHARED = 'museum park film restaurant hotel hostel camping pizza pasta tennis concert festival piano bus tram station route camera lamp cafe cinema theater shop lyrics';
/** Written without its marks, a word that is another thing altogether ("väder" and Darth Vader). */
const NOT_BARE = new Set(['vader']);

const kept = { of: null as Map<string, Known> | null };
const bare = (word: string) => word.normalize('NFD').replace(/\p{Script=Latin}\p{M}+/gu, (letter) => letter[0]);
type Known = { tongues: Set<Tongue>; harmless: boolean };
/** Each word → the languages it is a word of, and whether it is an everyday thing. Made once. */
function lexicon() {
  if (kept.of) return kept.of;
  const all = new Map<string, Known>();
  const card = (word: string) => {
    let one = all.get(word);
    if (!one) all.set(word, (one = { tongues: new Set(), harmless: false }));
    return one;
  };
  const english = (word: string) => COMMON.has(word) || ORDINARY.has(word);
  for (const [tongue, text] of Object.entries(WORDS)) {
    text.split('|').forEach((words, things) => {
      for (const word of words.split(/\s+/)) {
        if (word.length < 2) continue;
        // most people leave the marks out when they search: "jardin" is Spanish too
        const plain = bare(word);
        for (const one of plain !== word && plain.length > 3 && !NOT_BARE.has(plain) && !english(plain) ? [word, plain] : [word]) {
          card(one).tongues.add(tongue);
          if (things) card(one).harmless = true;
        }
      }
    });
  }
  // "was", "die", "come": a word of another language that is an everyday English one too says neither
  for (const [word, { tongues }] of all) if (/^[a-z']+$/.test(word) && english(word)) tongues.add('en');
  for (const word of SHARED.split(' ')) card(word).harmless = true;
  return (kept.of = all);
}

const TOKEN = /[\p{L}\p{M}]+(?:['’][\p{L}]+)?/gu;
export const wordsOf = (text: string): string[] => text.toLowerCase().normalize('NFC').match(TOKEN) ?? [];

/** Letters only one language of the list has. */
const LETTERS: [RegExp, Tongue][] = [
  [/ß/u, 'de'], [/[łźżśćń]/u, 'pl'], [/ñ|¿|¡/u, 'es'], [/[ãõ]/u, 'pt'], [/[ğış]/u, 'tr'], [/[řěů]/u, 'cs'], [/[őű]/u, 'hu'], [/[șțăţ]/u, 'ro'],
];
const CYRILLIC = /\p{Script=Cyrillic}/u;
const OTHER: [RegExp, Tongue][] = [
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, 'ja'], [/\p{Script=Hangul}/u, 'ko'], [/\p{Script=Hebrew}/u, 'he'], [/\p{Script=Greek}/u, 'el'], [/\p{Script=Georgian}/u, 'ka'], [/\p{Script=Armenian}/u, 'hy'], [/\p{Script=Thai}/u, 'th'],
];

/** What a line of a few words is in: a language, or only its alphabet ("cyrillic", "han") when that is all it tells. Null
 * when it tells nothing. */
export function tongueOf(text: string): { tongue: Tongue } | { script: 'cyrillic' | 'han' } | null {
  const low = text.toLowerCase().normalize('NFC');
  // most lines are in plain letters: the rest are looked at one alphabet at a time
  if (/[^\p{ASCII}]/u.test(low)) {
    for (const [letters, tongue] of OTHER) if (letters.test(low)) return { tongue };
    if (/\p{Script=Han}/u.test(low)) return { script: 'han' };
    if (CYRILLIC.test(low)) {
      if (/[іїєґ]/u.test(low)) return /[ыэъё]/u.test(low) ? { tongue: 'other' } : { tongue: 'uk' };
      if (/[ўђљњћџјѓќ]/u.test(low)) return { tongue: 'other' };
      if (/[ыэё]/u.test(low)) return { tongue: 'ru' };
      return mostOf(low, ['ru', 'uk']) ?? { script: 'cyrillic' };
    }
    if (/[^\p{Script=Latin}\p{ASCII}\p{M}\p{N}\p{P}\p{S}\p{Z}]/u.test(low)) return { tongue: 'other' };
    for (const [letters, tongue] of LETTERS) if (letters.test(low)) return { tongue };
  }
  return mostOf(low);
}

/** The language with the most of a line's words, of these or of all, or null when two have as many. */
function mostOf(low: string, among?: Tongue[]): { tongue: Tongue } | null {
  const score = new Map<Tongue, number>();
  const words = lexicon();
  for (const word of wordsOf(low)) for (const tongue of words.get(word)?.tongues ?? []) if (!among || among.includes(tongue)) score.set(tongue, (score.get(tongue) ?? 0) + 1);
  const [first, second] = [...score].sort((a, b) => b[1] - a[1]);
  return first && first[1] > (second?.[1] ?? 0) ? { tongue: first[0] } : null;
}

/** The language of an alphabet several share, from the lines whose own letters told it: "погода завтра" is Russian beside a
 * hundred searches with ы, and Ukrainian beside a hundred with ї. Null when neither is clear. */
export function ofScript(script: 'cyrillic' | 'han', sure: ReadonlyMap<Tongue, number>): Tongue | null {
  const sharing = script === 'cyrillic' ? ['ru', 'uk', 'other'] : ['ja', 'zh'];
  const all = sharing.reduce((sum, tongue) => sum + (sure.get(tongue) ?? 0), 0);
  if (script === 'han' && !all) return 'zh'; // nobody writes Japanese for years without one kana
  const most = sharing.find((tongue) => all >= 3 && (sure.get(tongue) ?? 0) >= 0.8 * all);
  return most && most !== 'other' ? most : null;
}

/** Whether a line is about an everyday thing (a train, the weather, a recipe), and how many of its words these lists don't know. */
export function everyday(text: string): { about: boolean; unknown: number } {
  const words = lexicon();
  let about = false;
  let unknown = 0;
  for (const word of wordsOf(text)) {
    const card = words.get(word);
    if (!card) unknown += 1;
    else if (card.harmless) about = true;
  }
  return { about, unknown };
}
