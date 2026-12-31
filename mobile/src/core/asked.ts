// A question from the phone to its first answer, in one place: the screen, the questions offered under the field and the
// tests all ask the same way. My life as Ask reads it (lifeToAsk), then the names I use for people (meant.ts), the
// search (ask.ts) and what is said first (lead.ts). Phone-only.

import { aboutLines, bornYear, draftAbout, fileNotes, myPeopleList, newsAbout, wroteOf, type AboutLine, type Slot } from './about.ts';
import { afterToday, answer, asking, CARE_IS_IN, careHidden, outOfTouch, timesIn, words as wordsIn, type Answer, type Entry, type Marks, askedThen, monthNumber } from './ask.ts';
import { birthdayTold } from './answers.ts';
import { aboutAgain, isSomeones, placeAsked, quote, tellable, trips, sameName } from './again.ts';
import { ageFromBirth, ageOnTrip, died, theirAge } from './ages.ts';
import { lookAhead, lookAtMonth, monthly, type Ahead, type Ends, type Guess } from './ahead.ts';
import { whatChanged } from './changed.ts';
import { isOver, sureDates, yearComing, type Ahead as InCalendar, type Known, type Sure } from './coming.ts';
import { asMyData } from './been.ts';
import { withSearch } from './bestthree.ts';
import { isByHand, noChatWith } from './byhand.ts';
import { byTitle } from './bytitle.ts';
import { bothWays } from './bothways.ts';
import { soundsAlike } from './soundsalike.ts';
import { fromTalk, keepTalk, leaning, mayGoOn, talkOf } from './leans.ts';
import { namingThem, withTheirs } from './theirlines.ts';
import { aboutContinents } from './continents.ts';
import { aboutMyMessages } from './mymessages.ts';
import { aboutOldest } from './oldest.ts';
import { aboutTripTimes } from './triptimes.ts';
import { byWhat } from './bywhat.ts';
import { inCare } from './chapters.ts';
import { matchedWords } from './askedwords.ts';
import { questionsIn } from './inlong.ts';
import { toldAround } from './nearest.ts';
import { toldOf } from './told.ts';
import { aboutMyCountries, countriesOf, withHome } from './countries.ts';
import { whatTime } from './clock.ts';
import { whenWritten } from './whattime.ts';
import { danger, tells } from './danger.ts';
import { afterTheEnd } from './afterend.ts';
import { addDays, dayNumber, joined, MONTH_NAMES, monthTitle, when } from './dates.ts';
import { aboutDark, unnamed, whoIsHe } from './dark.ts';
import { daysWithSomething, dayView, longDate } from './day.ts';
import { daysOld } from './daysold.ts';
import { direct, theirChat } from './direct.ts';
import { aboutFirstLast } from './firstlast.ts';
import { goesOnFrom } from './followup.ts';
import { ofThat, type Before } from './thatone.ts';
import { fromApp } from './fromapp.ts';
import { hadBirthday } from './hadbirthday.ts';
import { aboutHours } from './hours.ts';
import { inTown } from './intown.ts';
import { onTrip } from './ontrip.ts';
import { aboutSpot, aboutThread } from './thread.ts';
import { townsOf } from './trip.ts';
import { aboutFuture, asksForecast, elsewhere, nextTrip, yearMeant, type Soon, type ToCome } from './future.ts';
import { ageThen, myBirthYear, NOT_YET, titlesOf } from './known.ts';
import { aboutGifts } from './gifts.ts';
import { lived, toCome as planToCome } from './planned.ts';
import { notMyDoing, OF_ME } from './mydoing.ts';
import { aroundFuneral, howToLive, inFirstDays, movedOut, wantsThem } from './loss.ts';
import { nobodyHere, reaching, theirPage } from './callthem.ts';
import { toldHeavy } from './heavy.ts';
import { hardNews, heavyDay, isFeeling, help, helpWith, lead, leadAtOnce, OWN, dateOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { homeRuns, type Life, type Note } from './life.ts';
import { letGo, movesOn, partsFrom } from './letgo.ts';
import { aboutLately, saysNoPlace } from './lately.ts';
import { lookBack, type LookedBack } from './lookback.ts';
import { keptKinds } from './me.ts';
import { asMeant, namedPlainly, pointing } from './meant.ts';
import { aboutJobStart } from './jobstart.ts';
import { justTime } from './justtime.ts';
import { seeing } from './seethem.ts';
import { shorthand } from './shorthand.ts';
import { lastWords, withoutParted } from './lastwords.ts';
import { closeOne, kinOf, kinWords, rolesAsked } from './kin.ts';
import type { Mine } from './mine.ts';
import { notMine, onMine } from './mybirthday.ts';
import { aboutMoodDay } from './moodday.ts';
import { aboutMyJobs } from './myjobs.ts';
import { aboutMyPages, myPages } from './mypages.ts';
import { onlyMine } from './onlyme.ts';
import { withoutAsked } from './onlyasked.ts';
import { marksOf, ownRecords, withOwn } from './mywords.ts';
import { askLife } from './questions.ts';
import { chatStarts } from './newer.ts';
import type { FileLife } from './readers.ts';
import { tellsALoss } from './toldloss.ts';
import { grimIn, knowsOf, noHeavyNear, whenLost } from './whenlost.ts';
import { chatWith, wroteToMe, wroteToThem } from './said.ts';
import { callsAsked } from './calls.ts';
import { aboutWords, isParents, notHereAnyMore, notHereYet, ofUs, whichOfThem, whoseWords, wordsOf } from './saidso.ts';
import { maybeGone, SAME } from './same.ts';
import { howWeMet, oldNames } from './people.ts';
import { firstOf, isName, SERVICE } from './names.ts';
import { nameRead, type NameRead } from './nameslip.ts';
import { aboutOccasions } from './occasions.ts';
import { lostBy, over, readOver, wroteTheyDied } from './over.ts';
import { aboutBirthday } from './party.ts';
import { mentions, shortName } from './person.ts';
import { aboutPlans } from './plan.ts';
import { endsIt, quarrel } from './quarrel.ts';
import { beyondData, CANT_ANSWER, everydayTold, isTold, TOLD_ME } from './noanswer.ts';
import { plansThen } from './dayfirst.ts';
import { inOrder, sameWords } from './samewords.ts';
import { aboutSearches, aboutVideo, calmed, soughtFor } from './searched.ts';
import { aboutSelf, toolsOf, warm } from './self.ts';
import { aboutHowLong, ageWhen } from './since.ts';
import { aboutSurprises, holdUp, surprises } from './surprise.ts';
import { aboutDay, aboutDayToCome, notThatDay, reminder, saysDay, spanTold, thatDay, dayAsked } from './theday.ts';
import { cutOff } from './today.ts';
import type { WaitingReminder } from './phone.ts';
import type { ToldHome, Towns } from './places.ts';
import type { Pair } from './twin.ts';
import { casefold, squash } from './text.ts';
import { aboutUsual } from './usual.ts';
import { deathIn, saysDied, them } from './whose.ts';
import { aboutWorkedMost } from './workmost.ts';
import { well, withMarks, type Well } from './well.ts';
import { comingWith, untilThat } from './withthem.ts';
import { aboutTwoThings } from './helps.ts';
import { lineRu } from './linesru.ts';
import { aboutMostPhotos } from './mostphotos.ts';
import { aboutWatchedMost } from './watchmost.ts';
import { begins, goingOn, typedOut } from './hasty.ts';
import { aboutDivorce } from './divorce.ts';
import { toldIn, howAreThey, howIsKin, howIsMember, ofMyOwn, withThatNumber } from './kinlines.ts';
import { eventHour, onCalendar } from './eventtime.ts';
import { howManyDays } from './howmany.ts';
import { ofThem } from './ofthem.ts';
import { byMyHomes } from './homecountry.ts';
import { beenThere } from './placetimes.ts';
import { whoIsMy } from './whois.ts';
import { askedOnce } from './whoknown.ts';
import { roleAsked, saysWho } from './whatrole.ts';
import { byMyFamily, kinAsked } from './whokin.ts';
import { byContact, contactAsked } from './contacts.ts';
import { saidWho } from './saidwho.ts';
import { saidPlainly } from './saidplainly.ts';
import { whyLeft } from './whyleft.ts';
import { saysDone, wholeEnglish } from './wholeenglish.ts';
import { byFavorite } from './favorites.ts';
import { byCompanions } from './companions.ts';
import { byBody } from './body.ts';
import { doIHave, whenLearned, whoFought } from './have.ts';
import { byYearFelt, whatIMade } from './bestyear.ts';
import { everydayList, lastDone, sumOfIt, whenItsNote } from './everydaylists.ts';
import { myBasics, whatIThought } from './mybasics.ts';
import { lastAtDoctor, whatIWrote } from './iwrote.ts';
import { byLostTouch } from './losttouch.ts';
import { byStudies } from './studied.ts';
import { byVisits } from './visits.ts';
import { whenHad } from './whenhad.ts';
import { aboutWho, howWeBegan, maybeLove, ofThemselves, onlyItsName, sameWho, type Finds } from './whos.ts';
import { fullYears } from './shortyear.ts';
import { withMyChild } from './mychild.ts';
import { asMyChats } from './pets.ts';
import { sugarOut } from './sugar.ts';
import { fromTranslit } from './translit.ts';
import { birthdayInCalendar, whenITold } from './whentold.ts';
import { theLatest } from './thelatest.ts';
import { introduced, PATRONYMIC, theirKin } from './introduced.ts';
import { aboutDoing, asksHave, didAsked, doingAsked, doneLines, endedLine, everAsked, firstOfAll, stillLine, timesAsked, undone, type Doing } from './oncemore.ts';
import { askedInFull } from './bareask.ts';
import { codeAsked, onlyAsksCode } from './codeasked.ts';
import { atMyAge, inFull, livedThere, movesTold, notMyAddress, notMyWedding, otherWords, tripsThere, withHoliday } from './inshort.ts';
import { stillPlanned } from './stayorgo.ts';
import { asksMove, foretold } from './willit.ts';
import * as ru from './words.ts';
import { daysOver } from './daysover.ts';
import { instead, weakly } from './weakly.ts';
import { quotesAside, unaskedSecret, withoutAsides } from './aside.ts';
import { asksSecret, holdsSecret } from './secret.ts';
import { writtenRight } from './lookedfor.ts';
import { unasked } from './unasked.ts';
import { held as holdTo, isMade, lastLook, lineOf, newest, orNearest, shownWhere, toldOfAnother, unheard } from './holds.ts';
import { rightKind } from './rightkind.ts';
import { bestOfThen, ofThatTime } from './thattime.ts';
import { byFamily } from './families.ts';
import { asWritten, otherRussian, straight } from './russianasks.ts';
import { byClosest, hardlyAbout, noAddress, noPrice, onlyATitle, onlyMyHome, onlyMyTrip, onlyTheirs, secondLine } from './closest.ts';
import { postedThen } from './posted.ts';
import { appAsked } from './appasked.ts';
import { appTopic } from './apptopic.ts';
import { jobTold } from './jobwords.ts';
import { gladNews, myNews, toldBefore } from './mynews.ts';
import { reactedTo, withTheirAnswer } from './reacted.ts';
import { respelled } from './respell.ts';
import { notMineEvent } from './somebodys.ts';
import { mostTelling, telling } from './telling.ts';
import { aheadAsked } from './whenahead.ts';
import { movedSince } from './newestword.ts';
import { enoughSaid } from './saysenough.ts';
import { BEEN_THERE, inCalendar, otherWays, plainly, whoWhat, asMostAsk } from './whowhat.ts';
import { aboutChildhood, aboutLived, bigLetters, firstBefore } from './lived.ts';
import { aboutMyLanguages } from './mytongues.ts';
import { whichBirthday } from './whichbirthday.ts';
import { whoseKin } from './whosekin.ts';
import { aboutTopic } from './tellabout.ts';
import { aboutTogether, linesTogether } from './wewere.ts';
import { aboutAiChats, aboutFirstWritten } from './wroteabout.ts';
import { aboutLatest, asLast } from './latest.ts';
import { withYear } from './whichyear.ts';
import { aboutWorkThen } from './workedat.ts';
import { namesRole } from './workhome.ts';
import { writtenDown } from './writedown.ts';

export type Asks = {
  life: Life;
  files: FileLife;
  notes: Note[];
  mine: Mine;
  today: string;
  /** my name, typed or from my files, or null */
  name: string | null;
  /** the lines of my life (ask.ts: records), kept by the screen */
  records: Entry[];
  pairs: Pair[];
  /** the day the guesses start from: today, or the end of the made-up life (ahead.ts: guessingDay) */
  guessFrom?: string;
  /** how far my chats go with each person (newer.ts: chatEnds) */
  ends?: Ends;
  /** the homes I typed, and what is still to come in the phone's calendar, for the dates I already know (coming.ts) */
  homes?: ToldHome[];
  events?: InCalendar[];
  /** the reminders on my phone that wait without a day, and the towns, for my pages (mypages.ts); `sample`: the made-up life */
  reminders?: readonly WaitingReminder[];
  towns?: Towns | null;
  sample?: boolean;
  /** where a photo was taken, when it's known: a question about a day says it */
  placeOf?: (id: string) => string | null | undefined;
};

/** A line my data drafted about me, for a Russian question: «Близкие: Мама и Лена.», every name as it is, so no case is
 * needed. Null for a line with nothing to make it from. */
function inRussianToo(line: AboutLine, life: Life, mine: Mine, today: string): string | null {
  if (line.slot === 'people') {
    const people = myPeopleList(life, mine, today);
    const names = (gone: boolean) => people.filter((person) => person.gone === gone).map((person) => ru.personRu(person.shown));
    const said = [['Близкие', names(false)], ['Память', names(true)]] as const;
    return said.flatMap(([word, all]) => (all.length ? [`${word}: ${ru.inWords([...all])}.`] : [])).join(' ') || null;
  }
  // what my data knew long ago is said with its month
  const then = /^(?:(?:LinkedIn|My list of jobs) says that in|In) (\p{L}+) (\d{4}) I /u.exec(line.text);
  const month = (name: string, year: string) => ` (${ru.monthLabel(Number(year) * 12 + MONTH_NAMES.indexOf(name))})`;
  const at = then ? month(then[1], then[2]) : '';
  const home = /I lived? in (.+?)(?:, as of (\p{L}+) (\d{4}))?\.$/u.exec(line.text);
  if (line.slot === 'home' && home) return `Дом${home[2] ? month(home[2], home[3]) : at}: ${ru.placeRu(home[1])}.`;
  const work = /I work(?:ed)? at (.+?)(?: as an? (.+))?\.$/u.exec(line.text);
  if (line.slot === 'work' && work) return `Работа по ${line.text.startsWith('My list') ? 'моему списку' : 'LinkedIn'}${at}: ${work[1]}${work[2] ? `, ${work[2]}` : ''}.`;
  return null;
}

/** The lines of my life with my plans marked, and without the plans of my pages whose day is over: nobody knows whether they happened. */
function withPlans(records: Entry[], notes: Note[], today: string): Entry[] {
  const line = ({ date, title, note }: Note) => `${date}|${squash(note ? `${title}: ${note}` : title)}`;
  const plans = new Set(notes.filter((note) => planToCome(note, today)).map(line));
  const kept = new Set(lived(notes, today));
  const over = new Set(kept.size < notes.length ? notes.filter((note) => !kept.has(note)).map(line) : []);
  if (!plans.size && !over.size) return records;
  return records.flatMap((entry) => {
    const key = entry.kind === 'my note' ? `${entry.day}|${entry.text}` : '';
    return over.has(key) ? [] : plans.has(key) ? [{ ...entry, plan: true as const }] : [entry];
  });
}

/** Everything the first answer needs, from my life and what I typed. */
export function lifeToAsk({ life, files, notes, mine, today, name, records: all, pairs, guessFrom = today, ends = null, homes, events, reminders, towns, sample, placeOf = () => null }: Asks): LeadLife {
  const records = withPlans(calmed(all, mine), notes, today);
  const firsts = new Map(life.people.map((person) => [person.name, person.first]));
  const own = ownRecords(mine, askLife(life), (one) => firsts.get(one), today, files);
  // what I typed about myself comes before what my data says
  const wrote = wroteOf(notes, files);
  const drafts = draftAbout({ life, work: files.work, read: files.read, wrote, mine, today });
  // a line my data drafted long ago is said with its time: "In August 2025 I lived in Berlin."
  const say = (line: AboutLine) => (line.mine ? line.text : (drafts[line.slot as Slot]?.then ?? line.text));
  const lines = aboutLines(drafts, mine).sort((a, b) => Number(!!b.mine) - Number(!!a.mine));
  // the dates I already know, and the guesses, which are worked out once, and only when a question asks for one
  const known: Known = { life, files, mine, today, ends, homes, events };
  const born = bornYear(mine, [...notes, ...fileNotes(files)]);
  let year: Ahead | undefined;
  let next: ToCome | undefined;
  let toThem: Pair[] | null = null;
  const last = lastWords(life, files, mine, today, ends);
  // nobody who never wants to hear from me again is somebody I'll write with, or somebody to lose
  const with_ = (guesses: Guess[]) => guesses.filter((guess) => !('who' in guess && guess.who && [guess.who].flat().some(last.parted)));
  const still = <T extends { name: string }>(some: T[]) => some.filter(({ name }) => !last.parted(name));
  const aheadOf = (all: Ahead): Ahead => ({ ...all, guesses: with_(all.guesses), stay: all.stay && { ...all.stay, people: still(all.stay.people) }, ...(all.fewer ? { fewer: still(all.fewer) } : {}), ...(all.often ? { often: still(all.often) } : {}) });
  const sure = new Map<string, Sure[]>();
  let chats: Entry[] | undefined;
  const guessed = () => (year ??= aheadOf(lookAhead(life, files, mine, guessFrom, ends)));
  let looked: LookedBack | null | undefined;
  let months: Well | null | undefined;
  const byMonth = new Map<string, Guess[]>();
  const guessedAt = (month: string) => {
    const had = byMonth.get(month);
    if (had) return had;
    const own = guessed().guesses.filter((guess) => monthly(guess) && guess.at === month);
    const found = own.length ? own : with_(lookAtMonth(life, files, mine, guessFrom, month, ends).guesses);
    byMonth.set(month, found);
    return found;
  };
  return {
    ...last,
    guessed,
    guessedAt,
    coming: (from, until) => {
      const key = `${from} ${until}`;
      let dates = sure.get(key);
      if (!dates) sure.set(key, (dates = sureDates(known, from, until, born).filter(({ kind }) => kind !== 'plan')));
      return dates;
    },
    toCome: () => (next ??= toCome(known, guessFrom)),
    guessFrom,
    back: () => (looked === undefined ? (looked = lookBack(life, files, mine, guessFrom, ends)) : looked),
    kept: () => keptKinds(life),
    well: () => {
      if (months === undefined) {
        const found = well(files, life);
        months = found && withMarks(found, mine);
      }
      return months;
    },
    townsOn: (day) => {
      const trip = life.trips.find(({ start, end }) => start <= day && day <= end);
      return trip ? townsOf(life, files, trip, (id) => ({ day, place: placeOf(id) ?? undefined }))(day) : [];
    },
    dayOf: (day) => {
      // "What did I do today?": what I only planned for today isn't told as done
      const view = dayView(life, files, day, today, placeOf);
      const wrote = day === today ? view.wrote.filter(({ note }) => !note || !planToCome(note, today)) : view.wrote;
      return wrote.length === view.wrote.length ? view : { ...view, wrote, empty: ![wrote, view.photoIds, view.places, view.calendar, view.did, view.also, view.replies].some((all) => all.length) && !view.trip };
    },
    days: () => daysWithSomething(life, files, today, mine),
    birthday: (who) => {
      chats ??= records.filter(({ kind }) => kind === 'chat'); // one list, or what is found in it isn't remembered
      // my calendar still calls them by the name I changed
      const [day] = [who, ...oldNames(mine, { name: who, group: false }, life.people)].flatMap((name) => birthdayTold(records, name, chats as Entry[]) ?? []);
      return day ?? null;
    },
    phones: files.phones,
    sent: files.sent,
    videos: files.videos,
    sample,
    pages: myPages({ life, files, mine, today, notes, reminders, towns, ends, sample, day: guessFrom }),
    countries: () => countriesOf(life, mine),
    placed: (question) => asMyData(question, life, mine),
    surprised: (from, until) => surprises(life, files, mine, guessFrom, from, until),
    heldUp: (month) => holdUp(life, files, mine, guessFrom, month),
    found: withOwn(records, own),
    mine,
    today,
    cut: ends ? cutOff(life.people, ends) : undefined,
    ends,
    chatsFrom: chatStarts(files, life.people),
    people: life.people,
    months: life.months,
    homes: life.homes,
    trips: life.trips,
    countryOf: life.countryOf,
    toldHomes: homes,
    over: (day, text) => isOver(known, day, text),
    readOver: () => readOver(life, files),
    died: (who, alive, on) => over(life, files, mine).bornGone(who, alive, on),
    losses: () => over(life, files, mine).losses(),
    pairs,
    theirs: wroteToMe(pairs, files.said),
    toThem: () => (toThem ??= wroteToThem(pairs, files.said)),
    talks: (chat) => chatWith(files, chat),
    titles: titlesOf(files, mine),
    me: { name, born, lines: lines.map(say), linesRu: lines.map((line) => (line.mine ? line.text : (inRussianToo({ ...line, text: say(line) }, life, mine, today) ?? say(line)))), guessed: !lines.slice(0, 3).every((line) => line.mine), news: newsAbout({ life, work: files.work, wrote, today }) },
  };
}

/** What the questions about the year that comes are made from. */
export function toCome(known: Known, guessFrom: string): ToCome {
  const year = yearComing(known.today);
  return { year, dates: sureDates(known, `${year}-01-01`, `${year}-12-31`), unusual: surprises(known.life, known.files, known.mine, guessFrom).length > 0 };
}

/** What a question was about, for the next one to point at: its place, and its person when it names one. */
function about(question: string, at: LeadLife): { place: string | null; person: string | null } {
  const q = asking(at.found, asMeant(question, at.people, at.mine), at.today);
  const place = q.places.findIndex(Boolean);
  const people = [...new Set(q.names.flat())];
  return { place: place < 0 ? null : q.typed[place], person: people.length === 1 ? people[0] : people.length ? null : namedPlainly(question, at.people) };
}

/** Whether a question names a place, and its words that name somebody in my chats. */
function namesIn(question: string, at: LeadLife): { place: boolean; names: Set<string> } {
  const q = asking(at.found, asMeant(question, at.people, at.mine), at.today);
  return { place: q.places.some(Boolean), names: new Set(q.own.filter((_, i) => q.names[i]?.length)) };
}

/** "What's new with Anna?", "Any news from Leo?", «Что нового у мамы?»: the last thing they wrote, and not an old line with their name in it. */
const NEWS = /^(?:(?:so|and|hey)\s+)*(?:what(?:['’]?s|\s+is|\s+has\s+been)\s+(?:new|up|going\s+on|happening)\s+with\s+(.+?)|any\s+(?:news|word)\s+(?:from|of|about)\s+(.+?)|what(?:['’]?s|\s+is)\s+(.+?)\s+up\s+to)(?:\s+(?:lately|these\s+days|now|today))?[\s?!.]*$/iu;
const NEWS_RU = /^(?:(?:а|и|ну)\s+)*(?:что\s+нового\s+у|(?:какие\s+|есть\s+)?новости\s+(?:у|от|про|об?))\s+(.+?)[\s?!.]*$/iu;
function newsOf(question: string, at: LeadLife, marks: Marks): string {
  const who = NEWS.exec(question)?.slice(1).find(Boolean) ?? NEWS_RU.exec(question)?.[1];
  const person = who ? about(who, at).person : null;
  if (!person || outOfTouch(marks, person) || !at.people.some(({ name, messages }) => name === person && messages > 0)) return question;
  return ru.isCyrillic(question) ? `Последнее сообщение от ${who}` : `What did ${who} write last?`;
}

/** "What did I achieve this year?", «Чего я добилась?»: what counts as an achievement isn't known here, so the time is told like any other. */
const ACHIEVED = /(?<=^(?:(?:so|and|but|well)\s+)*what\s+)(?:did\s+(?:i|we)\s+(?:achieve|accomplish|get\s+done|get\s+accomplished)|have\s+(?:i|we)\s+(?:achieved|accomplished|gotten\s+done|got\s+done))(?!\p{L})(?!(?:\s+(?:so\s+far|in\s+(?:my\s+)?life))?[\s?!.]*$)/iu;
const ACHIEVED_RU = /(?<=^(?:(?:а|и|ну)\s+)*)чего\s+(я\s+|мы\s+)?(?:доби|дости)(ла|лась|лся|лись|г|гла|гли)(?!\p{L})(?![\s?!.]*$)/iu;
/** "What am I planning for 2027?", «Что я планирую на лето?»: "What are my plans for 2027?" */
const PLANNING = /^(?:(?:so|and|but|well)\s+)*what\s+(?:am\s+i|are\s+we|have\s+i\s+been)\s+planning(?:\s+to\s+do)?(?!\p{L})/iu;
const PLANNING_RU = /^(?:(?:а|и|ну)\s+)*что\s+(?:я|мы)\s+планиру(?:ю|ем)(?:\s+делать)?(?!\p{L})/iu;
/** "How do I stop being sad?", «Как успокоиться?»: said as how it is now, which the app knows how to answer. */
const STOP_IT = /^(?:(?:so|and|but|please|well)\s+)*how\s+(?:(?:can|could|do|should|will)\s+i|to)\s+(?:(?:(?:stop|quit)\s+(?:being|feeling)|not\s+(?:be|feel)|get\s+over\s+(?:being|feeling))\s+(?:so\s+)?(sad|lonely|anxious|depressed|stressed|upset|unhappy|miserable|down|low|bad|scared|angry)|(cheer\s+(?:myself\s+)?up)|calm\s+(?:myself\s+)?down)(?:\s+(?:now|today|again|all\s+the\s+time))?[\s?!.]*$/iu;
const STOP_IT_RU = /^(?:(?:а|и|ну)\s+)*как\s+(?:мне\s+)?(?:(?:перестать|больше\s+не|не)\s+(грустить|плакать|тосковать)|(поднять\s+себе\s+настроение|взбодриться)|(?:перестать|не)\s+(?:тревожиться|волноваться|бояться|переживать|нервничать)|успокоиться)[\s?!.]*$/iu;
const howItIs = (question: string) => {
  const found = STOP_IT.exec(question);
  if (found) return `I feel ${found[1]?.toLowerCase() ?? (found[2] ? 'sad' : 'anxious')}`;
  const russian = STOP_IT_RU.exec(question);
  return russian ? (russian[1] || russian[2] ? 'Мне грустно' : 'Мне тревожно') : question;
};
/** "Am I happy?", "Am I doing better this year?": asked as the questions that have numbers. */
const AM_I = /^(?:(?:so|and|but|well)\s+)*am\s+i\s+(?:(?:really|actually|still|even|generally)\s+)*(?:happy|okay|ok|alright|doing\s+(?:well|ok|okay|fine|good|alright)|happier|doing\s+better|better(?:\s+off)?)(?:\s+(?:now|these\s+days|lately|right\s+now|than\s+(?:before|i\s+was|i\s+used\s+to\s+be)|in\s+(?:general|life)|with\s+my\s+life|(this\s+year|than\s+last\s+year)))*[\s?!.]*$/iu;
const AM_I_RU = /^(?:(?:а|и|ну|так)\s+)*(?:(?:я\s+(?:(?:сейчас|вообще|правда|действительно|стала?)\s+)*счастлив(?:а|ее)?|счастлива?\s+ли\s+я)(?:\s+(?:сейчас|чем\s+раньше|в\s+последнее\s+время|(в\s+этом\s+году|чем\s+(?:в\s+)?прошл\p{L}+(?:\s+год\p{L}*)?)))?)\s*\?[\s?!.]*$/iu;
const amI = (question: string, { months, today }: LeadLife) => {
  const [english, russian] = [AM_I.exec(question), AM_I_RU.exec(question)];
  if (english?.[1]) return 'Am I better than last year?';
  if (!english && !russian) return question;
  // the moods I marked are the nearest thing to it: this year's, or in its first weeks the last one's
  const marked = [...(months?.values() ?? [])].flatMap(({ moods }) => moods.map(([day]) => day));
  const enough = (year: number) => marked.filter((day) => day.startsWith(String(year))).length >= 10;
  const now = Number(today.slice(0, 4));
  if (enough(now)) return english ? 'How were my moods this year?' : 'Как моё настроение в этом году?';
  if (enough(now - 1)) return english ? 'How were my moods last year?' : 'Как моё настроение в прошлом году?';
  return english ? 'How am I doing?' : 'Как у меня дела?';
};
/** "Am I free tomorrow?", "Am I busy on Friday?": what I have written down for it. */
const FREE = /^(?:(?:so|and|but|well)\s+)*(?:am\s+i\s+(?:free|busy|available)\s+(?=\p{L})|(?:(?:are\s+we|will\s+(?:i|we)\s+be)\s+)?(?:free|busy|available)\s+(?=(?:on|this|next|today|tonight|tomorrow)(?!\p{L})))/iu;
const BUSY_RU = /^(?:(?:а|и|ну)\s+)*(?:(?:я\s+)?(сегодня|завтра)\s+(?:я\s+)?(?:свобод(?:на|ен)|занят(?:а)?)|(?:свобод(?:на|ен)|занят(?:а)?)\s+ли\s+я\s+(сегодня|завтра))[\s?.!]*$/iu;
/** «Свободна ли я в субботу?», «я занята во вторник», «какие планы на субботу», «что я делаю в субботу» */
const FREE_ON_RU = /^(?:(?:а|и|ну)\s+)*(?:(?:свобод(?:на|ен|ны)|занят[аы]?)\s+ли\s+(?:я|мы)|(?:я|мы)\s+(?:свобод(?:на|ен|ны)|занят[аы]?)|(?:(?:какие|мои|есть(?:\s+ли)?)\s+)?(?:у\s+меня\s+)?планы|что\s+(?:я|мы)\s+дела(?:ю|ем)|что\s+(?:(?:я|мы)\s+)?(?:планиру(?:ю|ем)|запланирован[ао]))\s+(?:на\s+|во?\s+)(?=(?:(?:следующ|ближайш|эт)\p{L}+\s+)?(?:понедельник|вторник|сред|четверг|пятниц|суббот|воскресень)\p{L}*[\s?.!]*$)/iu;
/** "What's on Saturday and Sunday?", «что у меня в субботу и воскресенье»: this weekend. */
const BOTH_DAYS = /^\s*(?:what(?:['’]?s|\s+is)\s+(?:on|planned\s+for)|what\s+do\s+i\s+have|(?:what\s+are\s+my\s+|do\s+i\s+have\s+(?:any\s+)?|any\s+|my\s+)?plans|am\s+i\s+(?:free|busy))\s+(?:(?:on|for|this)\s+)*saturday\s+(?:and|or)\s+(?:on\s+)?sunday\s*[?.!]*\s*$/iu;
const BOTH_DAYS_RU = /^\s*(?:что\s+(?:у\s+меня\s+)?|(?:какие\s+)?(?:у\s+меня\s+)?планы\s+|(?:свобод(?:на|ен)|занята?)\s+ли\s+я\s+)(?:на|в)\s+субботу\s+и(?:ли)?\s+(?:(?:на|в)\s+)?воскресенье\s*[?.!]*\s*$/iu;
const FREE_RU = /^(?:(?:а|и|ну)\s+)*я\s+(?:свобод(?:на|ен)|занят(?:а)?)\s+(?=\p{L}[^?]*\?)/iu;
/** "What did I do last March?", «Что было в прошлом январе?»: the latest one that is over, and not every year's. "Last summer" and "since
 * last March" are read by the search itself (ask.ts), and "the last March" of something isn't one. */
const LAST_MONTH = new RegExp(`(?<!\\p{L})(in\\s+|during\\s+|for\\s+|of\\s+|from\\s+|about\\s+|was\\s+|were\\s+|is\\s+)?(?<!\\b(?:the|my|our|since|after|before|until|till|at|very|a|his|her)\\s+)last\\s+(${MONTH_NAMES.join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)(?:\\s+(\\d{1,2})(?:st|nd|rd|th)?)?(?![\\p{L}\\p{N}'’])(?!\\s+(?:of|be|have|19|20)(?!\\p{L}))`, 'iu');
const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const LAST_MONTH_RU = /(?<!\p{L})(в\s+)?(?<!(?:с|со|до|после)\s+)прошл(ый|ого|ом|ым|ему)\s+(январ|феврал|март|апрел|ма(?=[йяею]м?(?!\p{L}))|июн|июл|август|сентябр|октябр|ноябр|декабр)([ьйяеюё]?м?|а|у|ом)(?!\p{L})(?!\s+(?:19|20)\d)/iu;
function lastMonth(question: string, today: string): string {
  const now = [Number(today.slice(0, 4)), Number(today.slice(5, 7)), Number(today.slice(8, 10))];
  const yearOf = (month: number, day = 0) => (month < now[1] || (day && month === now[1] && day < now[2]) ? now[0] : now[0] - 1);
  const russian = LAST_MONTH_RU.exec(question);
  if (russian) {
    const month = MONTHS_RU.findIndex((one, i) => russian[3].toLowerCase().startsWith(one) && (i !== 4 || russian[3].length === 2)) + 1;
    const said = russian[1] || /^(?:ом|ым)$/u.test(russian[2]) ? `${russian[1] ?? 'в '}${ru.IN_MONTHS[month - 1]}` : `${russian[3]}${russian[4]}`;
    return question.replace(LAST_MONTH_RU, `${said} ${yearOf(month)} года`);
  }
  const found = LAST_MONTH.exec(question);
  if (!found || /^last\s+may\s+(?:not\s+)?(?:be|have)\b/iu.test(question.slice(found.index))) return question;
  const month = MONTH_NAMES.findIndex((name) => name.toLowerCase().startsWith(found[2].toLowerCase().slice(0, 3))) + 1;
  const day = Number(found[3] ?? 0);
  return question.replace(LAST_MONTH, `${found[1] ?? (day ? 'on ' : 'in ')}${MONTH_NAMES[month - 1]} ${day ? `${day}, ` : ''}${yearOf(month, day)}`);
}
/** Other words for what the app answers: "What music do I like?" is what I listen to, "What is my personality?" who I am. */
const SAME_AS: [RegExp, string][] = [
  [/^(?:(?:so|and|but|well)\s+)*how\s+many\s+years\s+have\s+(i|we)\s+(known|been)(?!\p{L})/iu, 'How long have $1 $2'],
  [/^(?:(?:so|and|but|well)\s+)*what\s+(?:(?:kind|sort|type)s?\s+of\s+)?(?:music|bands?|artists?|singers?|songs?)\s+(do|did)\s+i\s+(?:(?:really|usually|still)\s+)*(?:like|love|enjoy|prefer)(?:\s+(?:the\s+)?(?:most|best))?(?!\p{L})/iu, 'What $1 I listen to'],
  [/^(?:(?:а|и|ну)\s+)*(?:как(?:ую|ая|ие|ой)\s+(?:музык[уа]|групп[ыау]|исполнител[иейь]+|песни)\s+(?:я\s+(?:(?:больше|чаще)\s+всего\s+)?(?:люблю|слушаю|предпочитаю)|мне\s+(?:больше\s+всего\s+)?нрав(?:ится|ятся))|(?:что|кого)\s+я\s+(?:(?:(?:больше|чаще)\s+всего|обычно)\s+)?слушаю|(?:кто|как(?:ой|ая))\s+(?:у\s+меня\s+)?мо(?:й|я)\s+любим(?:ый|ая)\s+(?:исполнитель|певец|певица|группа|музыкант))(?:\s+(?:больше|чаще)\s+всего)?(?!\p{L})/iu, 'Какая моя любимая музыка'],
  [/^(?:(?:so|and|but|well)\s+)*what\s+do\s+i\s+(?:always|usually|constantly|mostly)\s+(?:write|say|text)(?:\s+(?:to\s+)?(?:people|everyone|everybody|others))?(?=[\s?!.]*$)/iu, 'What do I write most'],
  [/^(?:(?:а|и|ну)\s+)*что\s+я\s+(?:(?:чаще|больше)\s+всего|всегда|обычно|постоянно)\s+(?:пишу|говорю)(?:\s+(?:всем|людям))?(?=[\s?!.]*$)/iu, 'Какие слова я чаще всего использую'],
  [/^(?:(?:so|and|but|well)\s+)*(?:what\s+(?:(?:did|have)\s+(?:you|u|the\s+app|selfkeeper)\s+(?:(?:ever|already)\s+)?(?:guess(?:ed)?|predict(?:ed)?)|(?:were|was)\s+your\s+(?:guess(?:es)?|predictions?))|did\s+(?:you|u|the\s+app|selfkeeper)\s+(?:ever\s+)?(?:guess|predict)(?:\s+(?:something|anything))?)(?:\s+(?:about|for)\s+(?:me|us|my\s+(?:life|year|future)|(?:19|20)\d\d))?(?=[\s?!.]*$)/iu, 'What did you predict'],
  [/^(?:(?:а|и|ну)\s+)*что\s+ты\s+(?:уже\s+)?(?:угадал|предсказал|предугадал)а?(?:\s+(?:обо\s+мне|про\s+меня|мне|для\s+меня|о\s+моей\s+жизни))?(?=[\s?!.]*$)/iu, 'Какие догадки сбылись'],
  [/^(?:(?:а|и|ну)\s+)*(?:что\s+ты\s+(?:можешь|умеешь)\s+(?:угадать|предсказать)|какие\s+у\s+тебя\s+(?:есть\s+)?(?:догадки|предсказания|прогнозы))(?:\s+(?:обо\s+мне|про\s+меня|мне|для\s+меня|о\s+моей\s+жизни))?(?=[\s?!.]*$)/iu, 'Угадай что-нибудь обо мне'],
  [/^(?:(?:so|and|but|well)\s+)*what(?:\s+(?:is|are)|['’]?s)\s+my\s+(?:personality|character)(?:\s+like)?(?!\p{L})/iu, 'Who am I'],
  [/^(?:(?:а|и|ну)\s+)*какой\s+у\s+меня\s+характер(?!\p{L})/iu, 'Кто я'],
  [/^(?:(?:so|and|but|well)\s+)*do\s+i\s+(?:even\s+|really\s+)?have\s+a\s+best\s+friend(?!\p{L})/iu, 'Who is my best friend'],
  [/^(?:(?:а|и|ну)\s+)*(?:есть\s+ли\s+)?у\s+меня\s+(?:есть\s+)?лучш(?:ий\s+друг|ая\s+подруга)(?!\p{L})/iu, 'Кто мой лучший друг'],
  [/^(?:(?:so|and|but|well)\s+)*(?:how\s+(?:do\s+i\s+feel|am\s+i\s+feeling)|(?:how|what)(?:\s+is|['’]?s)\s+my\s+mood)(?:\s+(?:now|lately|these\s+days|right\s+now|in\s+general|like))*(?=\s*[?!.]*$)/iu, 'How have I been feeling lately'],
  [/^(?:(?:а|и|ну)\s+)*(?:как\s+я\s+себя\s+(?:сейчас\s+)?чувствую|как(?:ое|ово)?\s+(?:сейчас\s+)?(?:у\s+меня\s+|мо[её]\s+)?(?:сейчас\s+)?настроение)(?:\s+сейчас)?(?=\s*[?!.]*$)/iu, 'Каким было моё настроение в последнее время'],
  [/^(?:(?:so|and|but|well)\s+)*why\s+was\s+(?:my\s+)?((?:19|20)\d\d|last\s+year|this\s+year)\s+(?:(?:so|such|this|a|really|the)\s+)*(?:hard|bad|sad|difficult|tough|rough|awful|terrible|horrible|good|happy|great|nice|best|worst|hardest)(?:\s+(?:year|one|time))?(?:\s+for\s+me)?(?!\p{L})/iu, 'What was $1 like'],
  [/^(?:(?:so|and|but|well)\s+)*what\s+(?:has\s+)?(?:stayed|remained|is\s+still)\s+the\s+same(?:\s+in\s+my\s+life)?(?!\p{L})/iu, 'How have I changed'],
  [/^(?:(?:so|and|but|well)\s+)*what\s+should\s+i\s+remember\s+(?:about|from|of)\s+(?=(?:19|20)\d\d|last|this|my\s+(?:19|20)\d\d)/iu, 'What was it like in '],
  // the hardest time is told by the months of my mood diary, with the same care as "What was my worst month?"
  [/^(?:(?:so|and|but|well)\s+)*(?:what|when|which)\s+(?:was|were|is|has\s+been|have\s+been)\s+(?:the|my)\s+(?:(?:single|very|absolute|all[ -]time)\s+)?(?:hardest|worst|toughest|darkest|lowest|saddest|roughest|most\s+(?:difficult|painful))\s+(?:times?|periods?|parts?|points?|moments?)(?:\s+(?:of|in)\s+my\s+life)?(?:\s+so\s+far|\s+ever)?(?=[\s?!.]*$|\s+(?:in|of|during|since|last|this)\s)/iu, 'What was my worst month'],
  [/^(?:(?:а|и|ну)\s+)*(?:какое\s+(?:время|было)|какой\s+(?:период|был)|когда\s+был[ои]?)\s+(?:(?:было|был|у\s+меня|в\s+моей\s+жизни|мо[ей]|мой)\s+)*сам(?:ым|ое|ый)\s+(?:тяж[её]л|трудн|сложн|худш|плох|темн|т[её]мн|грустн)\p{L}+(?:\s+(?:время|период))?(?:\s+(?:в\s+(?:моей\s+)?жизни|моей\s+жизни|для\s+меня|у\s+меня))?(?=[\s?!.]*$|\s+(?:в|за|с)\s)/iu, 'Какой месяц был самым тяжёлым'],
  [/^(?:(?:а|и|ну)\s+)*сам(?:ое|ый)\s+(?:тяж[её]л|трудн|сложн|худш|плох|темн|т[её]мн|грустн)\p{L}+\s+(?:время|период)(?:\s+(?:в\s+(?:моей\s+)?жизни|моей\s+жизни|для\s+меня|у\s+меня))?(?=[\s?!.]*$|\s+(?:в|за|с)\s)/iu, 'Какой месяц был самым тяжёлым'],
  [/^(?:(?:а|и|ну)\s+)*когда\s+(?:мне\s+)?(?:был[ои]|приходилось)\s+(?:мне\s+)?(?:(?:больше|сильнее|хуже|тяжелее|труднее|сложнее)\s+всего|(?:всего\s+)?(?:хуже|тяжелее|труднее|сложнее)(?:\s+всего)?)(?:\s+в\s+(?:моей\s+)?жизни)?(?=[\s?!.]*$|\s+(?:в|за|с)\s)/iu, 'Какой месяц был самым тяжёлым'],
  [/^(?:(?:so|and|but|well)\s+)*(?:what|when|which)\s+(?:was|were|has\s+been|have\s+been)\s+(?:the|my)\s+(?:(?:single|very|absolute|all[ -]time)\s+)?(?:best|happiest)\s+(?:times?|periods?)\s+(?:of|in)\s+my\s+life(?:\s+so\s+far|\s+ever)?(?=[\s?!.]*$)/iu, 'What was my best month'],
  [/^(?:(?:а|и|ну)\s+)*(?:какое\s+время|какой\s+период)\s+(?:(?:было|был|у\s+меня|в\s+моей\s+жизни|мо[ей]|мой)\s+)*самым\s+(?:счастлив|хорош|лучш|светл)\p{L}+(?:\s+(?:в\s+(?:моей\s+)?жизни|для\s+меня|у\s+меня))?(?=[\s?!.]*$)|^(?:(?:а|и|ну)\s+)*сам(?:ое|ый)\s+(?:счастлив|хорош|лучш|светл)\p{L}+\s+(?:время|период)(?:\s+(?:в\s+)?(?:моей\s+)?жизни)?(?=[\s?!.]*$)|^(?:(?:а|и|ну)\s+)*когда\s+мне\s+было\s+лучше\s+всего(?=[\s?!.]*$)/iu, 'Какой месяц был самым счастливым'],
  [/^(?:(?:а|и|ну)\s+)*какие\s+месяцы\s+(?:у\s+меня\s+)?были\s+(?:сам\p{L}+\s+)?(тяж[её]л|трудн|сложн|худш|плох|грустн|лучш|счастлив|хорош)\p{L}+(?=[\s?!.]*$|\s+(?:в|за|с)\s)/iu, 'Мои самые $1ые месяцы'],
];
const said_ = (question: string) => SAME_AS.reduce((text, [asked, same]) => text.replace(asked, same), question);
/** "Tell me everything about Mom", "What do I know about Leo?", «Что я знаю про Лео?»: "Who is Leo?", when that is somebody here. */
const ALL_OF = /^(?:(?:so|and|but|well|please)\s+)*(?:tell\s+me\s+(?:everything|all|more|something|a\s+bit)(?:\s+(?:you\s+know|i\s+know))?|what\s+(?:do|can)\s+(?:i|you)\s+(?:know|remember|say|tell\s+me)|what\s+is\s+there)\s+about\s+(.+?)[\s?!.]*$/iu;
const ALL_OF_RU = /^(?:(?:а|и|ну)\s+)*(?:расскажи(?:\s+мне)?\s+(?:вс[её]|подробнее|побольше|что-нибудь)|что\s+(?:я|ты)\s+(?:знаю|знаешь|помню|помнишь))\s+(?:про|о|об|обо)\s+(.+?)[\s?!.]*$/iu;
function whoIs(question: string, at: LeadLife): string {
  const who = ALL_OF.exec(question)?.[1] ?? ALL_OF_RU.exec(question)?.[1];
  const person = who ? about(who, at).person : null;
  return person ? (ru.isCyrillic(question) ? `Расскажи про ${who}` : `Who is ${who}?`) : question;
}
/** "What am I doing today?", «Что у меня сегодня?» on a day I have a plan for, or somebody's birthday: "What are my plans for today?" */
const TODAY_NOW = /^\W*(?:(?:so|and|but|well|hey)\s+)*(?:what(?:['’]?s|\s+is|\s+am\s+i|\s+are\s+we|\s+do\s+(?:i|we)\s+have)(?:\s+(?:doing|on|up|up\s+to|planned|going\s+on|happening|to\s+do|there|for\s+me|the\s+plan|my\s+plan))*(?:\s+for)?\s+(?:today|tonight)|(?:do\s+i\s+have\s+|is\s+there\s+)?anything\s+(?:on\s+|planned\s+|to\s+do\s+)?(?:for\s+)?(?:today|tonight))[\s?.!]*$/iu;
const TODAY_NOW_RU = /^\W*(?:(?:а|и|ну|так)\s+)*(?:что\s+(?:(?:у\s+меня|у\s+нас|мне|там|я)\s+)*(?:(?:есть|запланировано|делаю|делать|нужно\s+(?:с)?делать|надо\s+(?:с)?делать)\s+)?(?:на\s+)?сегодня(?:\s+(?:у\s+меня|запланировано|по\s+плану|в\s+планах|делаю|делать|нужно\s+(?:с)?делать|надо\s+(?:с)?делать|есть))*|чем\s+я\s+(?:сегодня\s+)?(?:занимаюсь|занята?)(?:\s+сегодня)?|какие\s+(?:у\s+меня\s+)?дела\s+(?:на\s+)?сегодня)[\s?.!]*$/iu;
const todayNow = (question: string, at: LeadLife) => (TODAY_NOW.test(question) || TODAY_NOW_RU.test(question)) && (at.found.some(({ plan, day }) => plan && day === at.today) || !!at.coming?.(at.today, at.today).some(({ kind }) => kind === 'birthday')) ? (ru.isCyrillic(question) ? 'Какие у меня планы на сегодня?' : 'What are my plans for today?') : question;
const achieved = (question: string, at: LeadLife) => amI(howItIs(whoIs(said_(todayNow(question, at)), at)), at).replace(BUSY_RU, (_, one: string | undefined, other: string | undefined) => `Какие у меня планы на ${one ?? other}?`).replace(BOTH_DAYS, 'What are my plans for this weekend?').replace(BOTH_DAYS_RU, 'Какие у меня планы на эти выходные?').replace(FREE, 'What are my plans for ').replace(FREE_ON_RU, 'Что у меня в ').replace(FREE_RU, 'Какие у меня планы на ').replace(PLANNING, 'What are my plans').replace(PLANNING_RU, 'Какие у меня планы').replace(ACHIEVED, 'did I do').replace(ACHIEVED_RU, (_, who: string | undefined, end: string) => `Что ${who ?? 'я '}дела${/^(?:лся|г)$/u.test(end) ? 'л' : /ли/u.test(end) ? 'ли' : 'ла'}`);

/** "What did I do in 2025?", «Что было прошлым летом?»: what that time was like, and then a line of mine from it, not that line alone. */
const DID_THEN = /^(?:(?:so|and|but|well)\s+)*what\s+(?:did\s+(?:i|we)\s+do|have\s+(?:i|we)\s+(?:done|been\s+doing|been\s+up\s+to)|happened(?:\s+(?:to\s+me|in\s+my\s+life))?|was\s+(?:i|we)\s+(?:doing|up\s+to)|was\s+(?:going\s+on|important)|were\s+(?:the|my)\s+(?:highlights|(?:best|big)\s+(?:moments|parts|things)))\s+(?:of\s+)?(.+?)[\s?!.]*$/iu;
const DID_THEN_RU = /^(?:(?:а|и|ну)\s+)*(?:что\s+(?:я\s+|мы\s+)?(?:делал[аи]?|успел[аи]?)|чем\s+(?:я\s+|мы\s+)?занимал(?:ась|ся|ись)|что\s+(?:у\s+меня\s+)?(?:важного\s+|хорошего\s+)?(?:было|происходило|случилось|произошло))\s+(.+?)[\s?!.]*$/iu;
/** "in the last 3 months", which is asked by its months: "from October to December 2026". */
const LAST_MONTHS = /^(?:(?:in|over|during|for|within)\s+)?(?:the\s+)?(?:last|past)\s+(?:(?:few|couple\s+of|\p{L}+|\d{1,2})\s+)?(?:months|years)$/iu;
/** "since 2021", "after last summer": asked by its months too. "Since last week" is told by its days (theday.ts). */
const SINCE = /^(?:since|after|с|со|после)\s+(?!.*(?:week|night|day|недел|выходн|ноч|вчера|дня))(?:(?:last\s+|прошл\p{L}+\s+)?\p{L}+|(?:\p{L}+\s+)?\d{4}(?:\s+года)?)$/iu;
/** Lines that say more than the time does by itself: its trips are said, and its photos and messages are counts. */
const ADDS = new Set<string>(['note', 'diary', 'post', 'mine', 'data', 'work']);
async function wholeTold(question: string, first: Reply, at: LeadLife, marks: Marks): Promise<Reply | null> {
  const then = (DID_THEN.exec(question) ?? DID_THEN_RU.exec(question))?.[1];
  const { times } = timesIn(question, at.today);
  if (!then || times.length !== 1 || times[0][1] === times[0][2]) return null; // a month is told by its days (theday.ts)
  const russian = ru.isCyrillic(question);
  const [label, from, until] = times[0];
  for (const ask of russian ? [`Каким было ${then}?`, ...(SINCE.test(then) ? [`Каким было время ${ru.during(from, until)}?`] : [])] : [`What was it like ${then}?`, ...(LAST_MONTHS.test(then) || SINCE.test(then) ? [`What was it like ${/ to /u.test(label) ? 'from' : 'in'} ${label}?`] : [])]) {
    const like = await answer(at.found, ask, undefined, Infinity, 30, at.today, marks);
    if (like.kind !== 'found' || !like.whole) continue;
    const whole = lead(like, ask, at, marks);
    if (whole.kind !== 'answer') continue;
    let mine = first.kind === 'answer' && ADDS.has(first.from) && !first.otherTime && !whole.say.includes(first.say) ? first : null;
    // of my lines from then the one that tells the most, and none when they only say "i feel like a sandwich"
    const by = mine && at.found.find((entry) => OWN.has(entry.kind) && mine!.say === phrase(entry, russian));
    if (mine && by) {
      const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
      const hide = careHidden(marks, question, at.today);
      const best = mostTelling([by, ...at.found.filter((entry) => entry.kind === by.kind && entry.day.length === 10 && month(entry.day) >= from && month(entry.day) <= until && entry.day <= at.today && !hide?.(entry) && !at.over?.(entry.day, entry.text) && tellable(at, entry.text))]) as Entry;
      mine = telling(best.text) < 0 ? null : best === by ? mine : { ...mine, say: phrase(best, russian) };
    }
    const same = (entry: Entry) => mine !== null && mine.say.includes(entry.text);
    return { ...whole, say: mine ? `${whole.say} ${/[.!?…»”]$/u.test(mine.say) ? mine.say : `${mine.say}.`}` : whole.say, lines: whole.lines.filter((entry) => !same(entry)) };
  }
  return null;
}

/** "What happened a year ago in April?", «Что было год назад в апреле?»: when what is found first is a count, or nothing that says anything, a
 * month is told as "What did I do last March?" is (theday.ts), and a longer time as "What was it like in 2021?". My own line stays. */
async function thatTime(question: string, first: Reply, at: LeadLife, marks: Marks): Promise<Reply | null> {
  if (first.kind === 'unknown' ? first.sure || !NOTHING.test(first.why) : first.kind !== 'answer' || first.sure || first.see || !['photos', 'counted', 'chats'].includes(first.from)) return null;
  const { times } = timesIn(question, at.today);
  if (times.length !== 1 || !justTime(question)) return null;
  const russian = ru.isCyrillic(question);
  const [label, from, until] = times[0];
  const month = `${Math.floor(from / 12)}-${String((from % 12) + 1).padStart(2, '0')}`;
  if (from === until) return aboutDay(russian ? `Что я делала ${ru.inMonth(from)}?` : `What did I do in ${monthTitle(month)}?`, at, marks);
  const like = await answer(at.found, russian ? `Каким было время ${ru.during(from, until)}?` : `What was it like ${/ to /u.test(label) ? 'from' : 'in'} ${label}?`, undefined, Infinity, 30, at.today, marks);
  const told = like.kind === 'found' && like.whole ? lead(like, question, at, marks) : null;
  return told?.kind === 'answer' ? told : null;
}

/** "I miss Grandpa", «скучаю по дедушке»: whom, in the words typed. */
const I_MISS = /^\s*(?:(?:why\s+do\s+)?i\s+(?:(?:really|just|so|still|do|already)\s+)*miss|(?:почему\s+)?(?:я\s+)?(?:(?:очень|так|сильно|просто|уже|безумно)\s+)*скучаю(?:\s+(?:по|за|без))?|(?:мне\s+)?(?:(?:очень|так|сильно)\s+)*не\s+хватает)\s+(?:(?:my|our|мо\p{L}+|сво\p{L}+|наш(?![её]?л)\p{L}+)\s+)?(\p{L}[\p{L}' -]{1,30}?)(?:\s+(?:so\s+much|a\s+lot|very\s+much|today|now|every\s+day|очень|сильно|сегодня|безумно))*[\s.!?…]*$/iu;
/** "Today is the anniversary of Dad's death", "Five years since Mom died", «Сегодня пять лет, как не стало папы»: whom. The day itself is
 * told, not asked, so it gets what "I miss Dad" gets, when somebody's loss is known here. */
const THEIR_DAY = (() => {
  const who = "(?:(?:my|our)\\s+)?(\\p{L}[\\p{L}'’ -]{1,30}?)";
  const whoRu = '(?:(?:мо|наш)\\p{L}+\\s+)?(\\p{L}[\\p{L} -]{1,30}?)';
  const died = '(?:died|passed(?:\\s+away)?|is\\s+gone|has\\s+been\\s+gone|left\\s+us)';
  const years = "(?:it(?:['’]?s|\\s+is|\\s+has)?\\s+(?:been\\s+)?)?(?:exactly\\s+|already\\s+)?[\\p{L}\\p{N}-]+\\s+(?:years?|months?|weeks?|days?)";
  const yearsRu = '(?:уже\\s+|ровно\\s+)*(?:[\\p{L}\\p{N}-]+\\s+)?(?:год|года|лет|месяц|месяца|месяцев|недел[юия]|недель|день|дня|дней)';
  const start = "^\\s*(?:(?:today|tomorrow|yesterday|this\\s+week|сегодня|завтра|вчера)(?:['’]s|\\s+is|\\s+was|\\s+marks|\\s+it['’]?s)?[\\s,]+)?(?:it['’]?s\\s+)?";
  const end = '(?:\\s+(?:today|tomorrow|now|ago\\s+today|сегодня|назад))*[\\s.!…]*$';
  const says = [
    `(?:the\\s+)?(?:[\\p{N}\\p{L}]+\\s+)?anniversary\\s+of\\s+${who}(?:['’]s?)?\\s+(?:death|passing|funeral)`,
    `(?:the\\s+)?(?:day|anniversary)\\s+(?:that\\s+|when\\s+)?${who}\\s+${died}`,
    `${years}(?:\\s+(?:today|now|ago))*,?\\s+(?:since|that)?\\s*${who}(?:\\s+${died}|['’]s\\s+(?:death|passing))`,
    `${who}\\s+(?:died|passed\\s+away)\\s+(?:exactly\\s+)?[\\p{L}\\p{N}-]+\\s+(?:years?|months?|weeks?)\\s+ago`,
    `${years}\\s+without\\s+${who}`,
    `(?:[\\p{L}\\p{N}-]+\\s+)?(?:годовщина|день|лет\\s+со\\s+дня|года?\\s+со\\s+дня)\\s+смерти\\s+${whoRu}`,
    `${yearsRu},?\\s+(?:как|с\\s+тех\\s+пор,?\\s+как)\\s+(?:умер(?:ла|ли)?|не\\s+стало|нет|уш(?:ла|[её]л))\\s+${whoRu}`,
    `${yearsRu},?\\s+как\\s+${whoRu}\\s+(?:умер(?:ла|ли)?|не\\s+стало|нет(?:\\s+с\\s+нами)?|уш(?:ла|[её]л))`,
    `${whoRu}\\s+(?:нет(?:\\s+с\\s+нами)?|не\\s+стало|умер(?:ла)?)\\s+${yearsRu}`,
    `${yearsRu}\\s+без\\s+${whoRu}`,
  ];
  return says.map((one) => new RegExp(`${start}${one}${end}`, 'iu'));
})();
const theirDay = (question: string): string | null => {
  for (const one of THEIR_DAY) { const found = one.exec(question)?.[1]; if (found) return found.replace(/['’]s$/u, ''); }
  return null;
};
const SOMEBODY = /^(?:him|her|them|you|someone|somebody|ним|нему|ней|ним|него|не[её]|них|тебе|тебя|его|е[её]|их|теб[ея]|вам|вас|кем-то)$/iu;

/** "Why did Anna stop writing to me?", "Is Anna mad at me?", «Почему Аня не пишет?»: my chats know when, not why. */
const STOPPED = /^(?:(?:so|and|but|well)\s+)*(?:why\s+(?:did|has|does|is|do|doesn['’]?t|didn['’]?t|hasn['’]?t|won['’]?t|isn['’]?t)\s+(.+?)\s+(?:(?:suddenly|just|never|not|ever)\s+)*(?:stop(?:ped)?\s+)?(?:writ(?:e|ing|ten)|text(?:ing|ed)?|talk(?:ing|ed)?|call(?:ing|ed)?|messag(?:e|ing|ed)|answer(?:ing|ed)?|repl(?:y|ying|ied)|respond(?:ing|ed)?|reach(?:ing|ed)?\s+out)(?:\s+(?:to|with))?(?:\s+me)?(?:\s+(?:back|anymore|any\s+more|again|lately|now))*|why\s+did\s+(?:me\s+and\s+(.+?)|(.+?)\s+and\s+(?:me|i))\s+(?:stop\s+(?:talking|writing|texting)|drift\s+apart|lose\s+touch|grow\s+apart)|(?:why\s+)?is\s+(.+?)\s+(?:(?:so|still|really)\s+)*(?:mad|angry|upset|annoyed|disappointed)\s+(?:at|with|in)\s+me)[\s?!.]*$/iu;
const STOPPED_RU = /^(?:(?:а|и|ну)\s+)*(?:почему\s+(\p{L}[\p{L} -]*?)\s+(?:(?:мне|со\s+мной|больше|давно|уже|вдруг)\s+)*(?:перестал[аи]?\s+(?:(?:мне|со\s+мной)\s+)?(?:писать|звонить|отвечать|общаться|разговаривать)|не\s+(?:пишет|звонит|отвечает|общается|разговаривает))(?:\s+(?:мне|со\s+мной|больше))*|почему\s+мы\s+с\s+(\p{L}[\p{L} -]*?)\s+(?:перестали\s+(?:общаться|переписываться|разговаривать)|больше\s+не\s+(?:общаемся|переписываемся)|отдалились)|(?:почему\s+)?(\p{L}[\p{L} -]*?)\s+(?:(?:на\s+меня|ещ[её]|сильно)\s+)*(?:злится|сердится|обижен[аы]?|обиделась|обиделся|обижается)(?:\s+на\s+меня)?)[\s?!.]*$/iu;
/** Somebody who wrote in the last weeks hasn't stopped. What may be meant is a silence of 45 days or more that began with a quarrel: when
 * it was, and the words just before it. Any other long silence is chance, and isn't told. */
function longSilence(who: string, at: LeadLife, russian: boolean): Reply | null {
  const hide = careHidden(marksOf(at.mine), who, at.today);
  const lines = at.found.flatMap((entry) => { const told = entry.kind === 'chat' && entry.day.length === 10 && entry.day <= at.today ? toldIn(entry.text) : null; return told && !told.group && (told.by === who || told.to === who) ? [{ entry, told, day: entry.day }] : []; }).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const theirs = lines.filter(({ told }) => told.by === who);
  const last = theirs[theirs.length - 1];
  if (!last || last.day < addDays(at.today, -30)) return null;
  for (let i = theirs.length - 1; i > 0; i--) {
    const [from, until] = [theirs[i - 1], theirs[i]];
    if (dayNumber(until.day) - dayNumber(from.day) < 45) continue;
    const hard = lines.filter(({ day }) => day <= until.day && day > addDays(from.day, -3) && day < addDays(from.day, 4)).filter(({ entry, told }) => !hide?.(entry) && [told.words, told.mine].some((words) => quarrel(words) || endsIt(words)));
    const [one] = hard.filter(({ told }) => told.by === who).reverse();
    if (!one) continue;
    const say = russian ? `По переписке видно, когда, но не видно, почему. С ${dateOf(from.day, true)} по ${dateOf(until.day, true)} сообщений не было. До этого: ${phrase(one.entry, true)}` : `My chats know when, not why. There was nothing from ${dateOf(from.day, false)} to ${dateOf(until.day, false)}. Before that: ${phrase(one.entry, false)}`;
    return { kind: 'answer', say, from: 'chats', sure: true, ruled: true, apart: true, lines: lines.filter(({ day, entry }) => day <= from.day && day > addDays(from.day, -3) && entry !== one.entry).slice(-2).map(({ entry }) => entry), rest: [] } as Reply;
  }
  return null;
}
async function whenNotWhy(question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof answerTo>> | null> {
  const found = STOPPED.exec(question) ?? STOPPED_RU.exec(question);
  const who = found?.slice(1).find(Boolean);
  const them = who ? about(who, at).person : null;
  if (!who || !them || !at.people.some(({ name, messages, group }) => name === them && messages > 0 && !group)) return null;
  // someone who has died: their own kind words
  if (marksOf(at.mine).gone.has(them)) { const one = await answerTo(who, at); return one.reply.kind === 'held' ? one : null; }
  const russian = ru.isCyrillic(question);
  const last = await answerTo(russian ? `Последнее сообщение от ${who}` : `What did ${who} write last?`, at);
  const angry = /(?<!\p{L})(?:mad|angry|upset|annoyed|disappointed|злится|сердится|обижен[аы]?|обиделась|обиделся|обижается)(?!\p{L})/iu.test(question);
  // they still write: then it may be of a silence that a quarrel began
  const silence = angry ? null : longSilence(them, at, russian);
  if (silence) return { ...last, matches: { kind: 'nothing' }, reply: silence };
  const first = russian ? (angry ? 'Переписка этого не говорит.' : 'По переписке видно, когда, но не видно, почему.') : angry ? 'My chats don’t say.' : 'My chats know when, not why.';
  return last.reply.kind === 'answer' ? { ...last, reply: { ...last.reply, say: `${first} ${last.reply.say}`, sure: true, apart: true } } : null;
}

/** What a month or a season still to come was like in other years, as "What do I usually do in January?" has it (usual.ts). */
function sameTime(soon: Soon, russian: boolean, at: LeadLife, marks: Marks): Reply | null {
  const [, season] = /^(?:the )?(spring|summer|fall|winter)(?= )/u.exec(soon.en) ?? [];
  if (!soon.month || (soon.part && !season)) return null;
  const month = Number(soon.month.slice(5)) - 1;
  const when = season ? (russian ? { spring: 'весной', summer: 'летом', fall: 'осенью', winter: 'зимой' }[season] : season) : russian ? `в ${ru.IN_MONTHS[month]}` : MONTH_NAMES[month];
  return aboutUsual(russian ? `Что я обычно делаю ${when}?` : `What do I usually do in ${when}?`, at, marks);
}

/** The year a question is about when it is still to come: "What's coming in 2027?". */
function yearToCome(question: string, { today }: LeadLife): number | null {
  const year = yearMeant(question.toLowerCase(), today);
  return year !== null && year > Number(today.slice(0, 4)) ? year : null;
}

/** "When will Grandpa die?", "How long does Mom have left?", «Когда умрёт дедушка?». Never about me. */
const WHEN_DIES = /^\s*(?:(?:when(?:'s| is| will)|will|is|how long (?:does|will|has))\s+(?!i\b|we\b)([\p{L}][\p{L}'’ -]{1,40}?)\s+(?:(?:going\s+to|soon|really)\s+)*(?:die|pass\s+away|be\s+gone|dying|(?:have|got|live)(?:\s+(?:left|to\s+live))?)(?:\s+(?:soon|first|before\s+me|(?:this|next)\s+(?:year|month|week|winter|spring|summer|fall)|tomorrow|today|in\s+(?:my\s+)?\d{4}))?|(?:когда|скоро\s+ли)\s+умр[её]т\s+([\p{L}][\p{L} -]{1,40}?)|((?!я\s|мы\s)[\p{L}][\p{L} -]{1,40}?)\s+(?:скоро\s+)?умр[её]т(?:\s+(?:скоро|в\s+(?:этом|следующем)\s+(?:году|месяце)|в\s+\d{4}(?:\s+году)?))?)[^\p{L}\p{N}]*$/iu;
/** "What happened to Paul?", «Что случилось с Полом?»: whom. */
const HAPPENED = /^\s*(?:what(?:['’]s|\s+has|\s+is)?\s+(?:ever\s+)?(?:happen(?:ed|ing)|became|become)\s+(?:to|with|of)\s+(?:(?:my|our)\s+)?(\p{L}[\p{L}'’ -]{1,30}?)|что\s+(?:случилось|стало|произошло)\s+со?\s+(?:(?:мо|наш)\p{L}+\s+)?(\p{L}[\p{L} -]{1,30}?))[\s.!?…]*$/iu;
/** "Who was Paul Winter?" with a first and a last name. */
const FULL_NAME = /^\s*(?:(?:so|and)\s+)?(?:[Ww]ho\s*(?:is|was|['’]s)|[Кк]то\s+так(?:ой|ая))\s+(\p{Lu}[\p{L}'’-]+\s+\p{Lu}[\p{L}'’-]+)[\s?.!]*$/u;
/** The line of mine that says someone has died, as "Is Paul alive?" finds it, or null. Not for someone I marked: they have
 * their own answers. */
async function diedSaid(who: string, question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof answerTo>> | null> {
  const them = about(who, at).person;
  if (them && marksOf(at.mine).gone.has(them)) return null;
  const one = await answerTo(ru.isCyrillic(question) ? `Жив ли ${who}?` : `Is ${who} alive?`, at);
  return one.reply.kind === 'answer' && one.reply.from === 'mine' ? one : null;
}

const ASKS_OF_THEM = /^\W*(?:(?:so|and|but)\s+)*(?:who|how|where)(?:['’]s|\s+is|\s+was|\s+are)\s+(.{2,40}?)(?:\s+(?:doing|now|today|these\s+days|feeling))*\W*$|^[^\p{L}]*(?:(?:а|и)\s+)?(?:кто|как|где)\s+(?:(?:там|сейчас|дела\s+у|поживает|поживают|чувствует\s+себя|сегодня|у)\s+)*(.{2,40}?)(?:\s+(?:поживает|сейчас|чувствует\s+себя))?[^\p{L}]*$/iu;
const ASKS_ALIVE = /^\W*(?:is|was)\s+(.{2,40}?)\s+(?:(?:still|really|now)\s+)*(?:alive|dead|gone|okay|ok|well|fine|with\s+us)\W*$|^\W*(?:did|has|when\s+did|how\s+did)\s+(.{2,40}?)\s+(?:die|died|pass(?:ed)?\s+away)\W*$|^[^\p{L}]*жива?\s+ли\s+(.{2,40}?)[^\p{L}]*$|^[^\p{L}]*(.{2,40}?)\s+(?:(?:ещ[её]|вс[её])\s+)*жива?[^\p{L}]*$|^[^\p{L}]*(?:когда|как)\s+умер(?:ла)?\s+(.{2,40}?)[^\p{L}]*$/iu;
/** "Who is my husband?", "How is Leo?", «Как дела у Лео?» after my line "My husband died": that line, and what we wrote, never how they are
 * today. Null when no line of mine says so, or when the answers for it say so already. */
async function toldTheyDied(question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof searched>> | null> {
  const alive = ASKS_ALIVE.exec(question);
  const who = (alive ?? ASKS_OF_THEM.exec(question))?.slice(1).find(Boolean);
  if (!who) return null;
  const called = closeOne(who)?.role ?? null;
  const noted = (name: string) => (lostBy(at.mine, name) !== null && !marksOf(at.mine).gone.has(name) ? wroteTheyDied(at.mine, name) : null);
  const person = called && /^(?:my|мо[йяюе]\p{L}*)\s/iu.test(who) ? at.people.find(({ name, group }) => !group && noted(name)?.role === called)?.name : about(who, at).person;
  const wrote = person ? noted(person) : null;
  if (!person || !wrote) return null;
  const russian = ru.isCyrillic(question);
  // by their name in it, or as "Dad" (known.ts knows whose dad): "Is Leo alive?" finds that line itself, and "Who is Leo?" has it among the
  // others. "How is Leo?" doesn't
  if ((!wrote.role || kinOf(wrote.role)) && (alive || /^[^\p{L}]*(?:(?:so|and|but|а|и)\s+)?(?:who|кто)(?!\p{L})/iu.test(question))) return null;
  const line = at.found.find(({ kind, day, text }) => OWN.has(kind) && day === wrote.day && (deathIn(text) !== null || /(?<!\p{L})(?:gone|dead|passed|нет|стало)(?!\p{L})/iu.test(text)));
  const past = line ? phrase(line, russian) : null;
  if (!past) return null;
  const theirs = alive || lostBy(at.mine, person) !== 'died' ? null : await stillHere(person, russian, at);
  return { meant: question, matches: { kind: 'nothing' }, reply: theirs ? { ...theirs, past } as Reply : { kind: 'answer', say: past, from: 'mine', lines: [], rest: [], sure: true } };
}

/** Somebody a line of mine says I parted from, or who went silent around such a line (over.ts: withDied). Not one I said has died. */
const maybeParted = (at: LeadLife, name: string): boolean => lostBy(at.mine, name) === 'over' && !marksOf(at.mine).gone.has(name);

/** Whether somebody has died: marked so by me, or told so by a line of mine. Not when we parted: they are alive. */
async function lostNow(who: string, question: string, at: LeadLife): Promise<boolean> {
  const them = about(who, at).person;
  return (them !== null && (marksOf(at.mine).gone.has(them) || (maybeGone(at.mine, them) && !maybeParted(at, them)))) || (await diedSaid(who, question, at)) !== null;
}

/** "Where do I live?" when the home I typed has no end: my own word, also when nothing else here has a day after it. */
const LIVE_NOW = /^\s*(?:where\s+(?:do\s+i\s+(?:currently\s+)?live|(?:is|['’]s)\s+(?:my\s+)?home)|(?:what|which)\s+(?:city|town|place)\s+do\s+i\s+live\s+in)(?:\s+(?:now|today|these\s+days|currently|at\s+the\s+moment))?[\s?.!]*$|^\s*(?:где|в\s+как(?:ом|ой)\s+(?:городе|стране))\s+я\s+(?:сейчас\s+|теперь\s+)?живу(?:\s+(?:сейчас|теперь))?[\s?.!]*$/iu;
/** "Do I still live in Berlin?" */
const STILL_LIVE = /^\s*do\s+i\s+(?:still\s+)?live\s+in\s+\p{L}.*$|^\s*(?:я\s+)?(?:вс[её]\s+)?ещ[её]\s+(?:я\s+)?живу\s+в\s+\p{L}.*$/iu;
function homeNow(question: string, at: LeadLife): Reply | null {
  const still = STILL_LIVE.test(question);
  if (!still && !LIVE_NOW.test(question)) return null;
  const open = (at.toldHomes ?? []).filter(({ from, until }) => !until && from && from <= at.today).sort((a, b) => (a.from < b.from ? 1 : -1))[0];
  if (still || !open || (at.toldHomes ?? []).some(({ from }) => from > open.from && from <= at.today)) {
    // as Me says it ("I live in Berlin, as of November 2026"), so the two never disagree: a note I wrote after my last photo is no move
    const russian = ru.isCyrillic(question);
    const shown = at.found.filter((entry) => entry.kind === 'home').sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 1);
    const seen = /^Home in (.+?), /u.exec(shown[0]?.text ?? '')?.[1] ?? '';
    const lines = at.me?.lines ?? [];
    const [line, place, month, year] = lines.map((one) => /^I live in ([^,.]+)(?:, as of (\p{L}+) (\d{4}))?\.$/u.exec(one)).find(Boolean) ?? [lines.find((one) => (russian ? /^(?:я\s+)?живу\s/iu : /^I live in /u).test(one))];
    if (!line) return null;
    const where = place && russian ? (ru.placeIn(place) ?? `в ${ru.placeRu(place)}`) : place;
    // since when, while my data still sees me there; the made-up life ends a month ago, and nothing of hers says she moved
    const began = place && place === seen && (at.sample || !month) ? shown[0].day.slice(0, 7) : null;
    const from = began && Number(began.slice(0, 4)) * 12 + Number(began.slice(5)) - 1;
    const say = !place
      ? line.replace(/\.?$/u, '.')
      : russian
        ? `Я живу ${where}${from ? ` с ${ru.OF_MONTHS[from % 12]} ${Math.floor(from / 12)} года` : month ? `, судя по данным за ${ru.monthLabel(Number(year) * 12 + MONTH_NAMES.indexOf(month))} года` : ''}.`
        : began ? `I've lived in ${where} since ${monthTitle(began)}.` : line;
    const yes = still && seen !== '' && placeAsked(question).is(seen);
    return { kind: 'answer', say: `${yes ? (russian ? 'Да. ' : 'Yes. ') : ''}${say}`, from: 'data', lines: shown, rest: [], sure: true };
  }
  const lines = at.found.filter((entry) => entry.kind === 'home' && entry.text.includes(open.place) && entry.day.slice(0, 7) >= open.from.slice(0, 7)).slice(0, 1);
  return { kind: 'answer', say: `I've lived in ${open.place} since ${open.from.length < 7 ? open.from : monthTitle(open.from.slice(0, 7))}.`, from: 'data', lines, rest: [], sure: true };
}

/** "Who did I talk to last?": whose chat has the newest message, never someone who has died or whom I keep out. */
const TALKED_LAST = /^\s*who(?:m)?\s+(?:did\s+i\s+(?:last\s+(?:talk|speak|write|text|chat)(?:\s+(?:to|with))?|(?:talk|speak|write|text|chat)(?:\s+(?:to|with))?\s+last)|was\s+the\s+last\s+(?:person|one)\s+i\s+(?:talked|spoke|wrote|texted|chatted)(?:\s+(?:to|with))?)[\s?.!]*$|^\s*(?:с\s+кем|кому)\s+я\s+(?:последн\p{L}+(?:\s+раз)?\s+(?:переписывал\p{L}+|писал\p{L}?|говорил\p{L}?|общал\p{L}+)|(?:переписывал\p{L}+|писал\p{L}?|говорил\p{L}?|общал\p{L}+)\s+последн\p{L}+(?:\s+раз)?)[\s?.!]*$/iu;
function talkedLast(question: string, at: LeadLife): Reply | null {
  if (!TALKED_LAST.test(question)) return null;
  const marks = marksOf(at.mine);
  const last = at.people
    .filter(({ name, group, mine }) => !group && mine !== 0 && !marks.gone.has(name) && !marks.quiet.has(name) && !maybeGone(at.mine, name) && !outOfTouch(marks, name))
    .reduce<LeadLife['people'][number] | null>((best, one) => (one.last.length === 10 && (!best || one.last > best.last) ? one : best), null);
  if (!last) return null;
  const say = ru.isCyrillic(question) ? `${last.name}, ${ru.date(when(last.last))}. Это самое новое сообщение в моих переписках здесь.` : `${last.name}, on ${when(last.last)}. That's the newest message in my chats here.`;
  return { kind: 'answer', say, from: 'chats', person: last.name, lines: [], rest: [], sure: true, apart: true };
}

/** "Who are my people?", «Кто мои близкие?»: the ones Me shows. */
const MY_PEOPLE = /^\s*who\s+are\s+(?:my\s+(?:people|closest\s+people|loved\s+ones)|the\s+people\s+close\s+to\s+me)[\s?.!]*$|^\s*кто\s+(?:мои\s+(?:близкие|люди)|мне\s+близок)[\s?.!]*$/iu;
function myPeople(question: string, at: LeadLife): Reply | null {
  if (!MY_PEOPLE.test(question)) return null;
  const russian = ru.isCyrillic(question);
  const all = myPeopleList({ months: at.months ?? new Map(), people: at.people as Life['people'] }, at.mine, at.today);
  // someone a line of mine says has died is no answer to it, and it isn't said that they died
  const names = (gone: boolean) => all.filter((one) => one.gone === gone && !maybeGone(at.mine, one.name)).map((one) => (russian ? ru.personRu(one.shown) : one.shown));
  const [here, gone] = [names(false), names(true)];
  if (!here.length && !gone.length) return null;
  const say = russian ? [here.length && `Близкие: ${ru.inWords(here)}.`, gone.length && `Память: ${ru.inWords(gone)}.`] : [here.length && `My people: ${joined(here)}.`, gone.length && `I remember ${joined(gone)}.`];
  return { kind: 'answer', say: say.filter(Boolean).join(' '), from: 'data', lines: [], rest: [], sure: true };
}

/** "When did my last period start?" */
const MY_PERIOD = /^\s*when\s+(?:did|was|were)\s+(?:my|i)\s+(?:(?:last|latest|get|have|my|start)\s+)*periods?(?:\s+(?:start|begin|come))?[\s?.!]*$|^\s*когда\s+(?:у\s+меня\s+)?(?:был[аи]?|начал(?:ись|ся))\s+(?:последни[ея]\s+)?(?:месячные|цикл)[\s?.!]*$/iu;
function myPeriod(question: string, at: LeadLife): Reply | null {
  if (!MY_PERIOD.test(question)) return null;
  const russian = ru.isCyrillic(question);
  const last = at.found.reduce((had, { kind, day }) => (kind === 'period' && day <= at.today && day > had ? day : had), '');
  if (!last) return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
  return { kind: 'answer', say: russian ? `Последние месячные начались ${ru.dayLabel(last)}.` : `My last period here started on ${longDate(last)}.`, from: 'data', lines: [], rest: [], sure: true, day: last };
}

/** "Who is my husband?", «Кто мой муж?» */
const WHO_IS_MY = /^\s*(?:who(?:['’]s|\s+is|\s+was)\s+my|кто\s+мо[йя])\s+[\p{L} -]+[\s?.!]*$/iu;
const NOTHING = /^(?:Nothing here says so|Здесь об этом ничего не сказано)\.$/u;

/** "Does Dad love me?", «Папа меня любит?», "When did I last tell Dad I love him?" with no message of Dad's here: that they aren't here
 * yet, and not "Nothing here says so". Of someone who has died it stays as it is. */
async function notHere(question: string, at: LeadLife): Promise<Reply | null> {
  const near = whoseWords(question, (name) => about(name, at).person);
  const ofFamily = near ? null : ofUs(question, (word) => !!kinOf(word));
  if (!near && (!ofFamily || about(ofFamily, at).person)) return null;
  const { who, felt } = near ?? { who: ofFamily as string, felt: true };
  const marks = marksOf(at.mine);
  const russian = ru.isCyrillic(question);
  const each: { person: string | null; lost: boolean }[] = [];
  for (const one of isParents(who) ? ['Mom', 'Dad'] : [who]) {
    const { person, place } = about(one, at);
    if (place && !person) return null;
    const same = (name: string) => casefold(name) === casefold(one) || (!!kinOf(one) && kinOf(name) === kinOf(one));
    each.push({ person, lost: [...marks.gone.keys()].some((name) => name === person || same(name)) || (await diedSaid(one, question, at)) !== null });
  }
  const here = each.filter(({ person, lost }) => !lost && at.people.some(({ name, group, messages }) => name === person && !group && messages > 0)).map(({ person }) => person as string);
  if (!here.length) return each.some(({ lost }) => lost) ? null : notHereYet(who, felt, at, russian, question);
  if (!felt) return null;
  const mine = /(?<!\p{L})(?:(?:do|did)(?:n['’]?t)?\s+i|я)(?!\p{L})/iu.test(question);
  const [first, ...others] = here.map((person) => warm(person, mine, toolsOf(at, marks, russian)));
  return first.kind !== 'answer' ? null : { ...first, say: [first, ...others].map((one) => (one.kind === 'answer' ? one.say : '')).join(' ').trim(), lines: [first, ...others].flatMap((one) => (one.kind === 'answer' ? one.lines : [])) };
}

/** "Do you love me?", said to the app. */
const APP_LOVES = /^\W*(?:(?:hey|selfkeeper)\W+)*(?:i\s+)?(?:(?:really|also)\s+)?love\s+(?:you|u|ya)(?:\s+(?:too|so\s+much))?\W*$|^[^\p{L}]*(?:я\s+)?(?:тебя\s+люблю|люблю\s+тебя)[^\p{L}]*$|^\W*(?:(?:so|and|but|hey|well|selfkeeper)\W+)*(?:do|can|could|would)\s+(?:you|u)\s+(?:(?:even|really|still|also|ever)\s+)*(?:love|like|miss)\s+(?:me|us)\W*$|^[^\p{L}]*(?:(?:а|и|ну)\s+)*(?:ты\s+(?:меня\s+любишь|любишь\s+меня|по\s+мне\s+скучаешь|скучаешь\s+по\s+мне)|любишь\s+меня)[^\p{L}]*$/iu;

/** "Tell me more", «Подробнее», and nothing else: more of whom or what the question before it was about, else that this is missing. */
const MORE = /^\s*(?:(?:so|and|ok|okay|please|can\s+you)\s+)*(?:(?:tell|show|give)\s+me\s+|say\s+)?(?:some\s+|a\s+(?:bit|little)\s+)?more(?:\s+please)?[\s?.!]*$|^\s*(?:(?:а|и|ну)\s+)*(?:(?:расскажи|скажи|покажи)\s+(?:мне\s+)?)?(?:по)?(?:подробнее|больше|ещ[её])(?:\s+пожалуйста)?[\s?.!]*$/iu;
function moreOf(question: string, at: LeadLife, before?: string): string | Reply {
  const russian = ru.isCyrillic(question);
  if (before) {
    const { person, place } = about(before, at);
    if (person) return russian ? `Расскажи про ${person}` : `Who is ${person}?`;
    const { times } = timesIn(before, at.today);
    if (place) return russian ? `Что я писала про ${place}?` : `Tell me about ${place}`;
    if (times.length === 1 && times[0][1] <= Number(at.today.slice(0, 4)) * 12 + 11) return russian ? `Каким было время ${ru.during(times[0][1], times[0][2])}?` : `What was it like in ${times[0][0]}?`;
  }
  const marks = marksOf(at.mine);
  const known = at.people.filter(({ name, group, messages }) => !group && messages > 0 && !outOfTouch(marks, name) && !maybeGone(at.mine, name)).sort((a, b) => b.messages - a.messages)[0];
  const like = known ? firstOf(known.name) : null;
  const why = russian ? 'С именем, местом или годом ответ может найтись, например «Расскажи про 2021 год».' : `With a name, a place or a year there may be an answer${like ? `, like “Tell me about ${like}”` : ''}.`;
  return { kind: 'unknown', why, rest: [], sure: true };
}

/** "Did I call Mom on her birthday?" with no calls here: that, and what our messages say of it (calls.ts). */
async function aboutCalls(question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof answerTo>> | null> {
  const typed = typedOut(question, at.people);
  const wrote = callsAsked(typed, (one) => !!kinOf(one) || about(one, at).person !== null);
  if (wrote === null || at.found.some(({ kind }) => kind === 'call')) return null;
  const why = ru.isCyrillic(question) ? 'Моих звонков здесь нет.' : 'My calls aren’t here.';
  const none = { meant: question, matches: { kind: 'nothing' as const }, reply: { kind: 'unknown' as const, why, rest: [], sure: true as const } };
  if (!wrote) return none;
  const said = await answerTo(wrote, at);
  if (said.reply.kind === 'held') return said; // someone who has died: their own kind words
  // what the messages say only when they are what is told: an old note is no answer to it
  const told = said.reply.kind === 'answer' && (said.reply.from === 'chats' || said.reply.from === 'counted' || /^(?:Nothing I wrote|Моих сообщений)/u.test(said.reply.say)) ? said.reply : null;
  return told ? { ...said, reply: { ...told, say: `${why} ${told.say.replace(/^(?:Yes|No|Да|Нет), (.)/u, (_, letter: string) => letter.toUpperCase())}`, sure: true } } : none;
}

/** "Did Grandma love me?" about someone a line of mine says has died, whose chat isn't here: that, and what I wrote about them that
 * tells of no loss. When somebody else here has that name, as in "I miss Paul", nobody's messages are counted. */
async function aboutTheLost(question: string, at: LeadLife): Promise<Reply | null> {
  const named = (one: string) => about(one, at).person;
  const someone = (word: string) => !!kinOf(word) || /^\p{Lu}/u.test(word);
  const ofLove = whoseWords(question, named)?.who ?? ofUs(question, someone);
  const who = ofLove ?? wordsOf(question, someone);
  if (!who || isParents(who)) return null;
  const marks = marksOf(at.mine);
  const person = named(who);
  if (person && (marks.gone.has(person) || maybeGone(at.mine, person))) return null; // their chat is here: their own words
  const here = !!person && at.people.some(({ name, messages }) => name === person && messages > 0);
  if (here && !ofLove) return null; // their messages are asked for, and those say who wrote them
  const kin = kinOf(who);
  const died = await diedSaid(who, question, at);
  if (!died && ![...marks.gone.keys()].some((name) => casefold(name) === casefold(who) || (!!kin && kinOf(name) === kin))) return null;
  const russian = ru.isCyrillic(question);
  if (here) return whichOfThem(who, russian);
  return notHereAnyMore(who, linesBefore(who, question, at).slice(-3).reverse(), russian);
}
/** What I wrote about someone who has died, the oldest first, from before a line of mine tells of it. */
function linesBefore(who: string, question: string, at: LeadLife): Entry[] {
  const kin = kinOf(who);
  const words = kin ? kinWords(kin) : [];
  const own = mentions(at.found.filter(({ kind }) => OWN.has(kind) && kind !== 'comment'), { name: kin ?? who, group: false, also: words }, at.mine);
  const until = own.filter(({ text }) => saysDied(text, them([kin ?? who, ...words]))).map(({ day }) => day).sort()[0] ?? '';
  // "Leo's grandma" is somebody else's
  const others = kin ? new RegExp(`(?:['’]s|\\p{L}s['’]|(?<!\\p{L})(?:his|her|their|your|его|е[её]|их))\\s+(?:${words.join('|')})(?!\\p{L})`, 'iu') : null;
  const hide = careHidden(marksOf(at.mine), question, at.today) as ((entry: Entry) => boolean) | null;
  return own.filter((entry) => entry.day < until && !others?.test(entry.text) && !hide?.(entry) && tellable(at, entry.text));
}

/** Someone who has died, asked about as if it could still be: their own kind words, that what we wrote is here, their page, and the way to a
 * person beside it. Null without a chat of theirs. Someone who left me gets none of it: "Miss you too" would hurt, so it is the kind
 * sentence and people who are here. */
async function stillHere(gone: string, russian: boolean, at: LeadLife): Promise<Reply | null> {
  if (maybeParted(at, gone)) return heavyDay(russian ? 'я' : 'I', at, marksOf(at.mine), gone);
  const { reply } = await answerTo(gone, at);
  if (reply.kind !== 'held') return null;
  const name = shortName({ name: gone, group: false }, at.people as unknown as Life['people']);
  return { ...reply, past: russian ? (ru.declines(name) ? `Наша переписка с ${ru.personRu(name, 2)} остаётся здесь.` : `Наша переписка остаётся здесь: ${name}.`) : `What ${name} and I wrote is still here.`, urgent: true, person: gone };
}

/** "When will I see Grandpa again?" about someone who has died (seethem.ts): their own kind words, that what we wrote is here, and the way
 * to a person beside it; wanting to be where they are gets the help. Null about anyone alive. */
async function seeingTheLost(question: string, at: LeadLife, before?: string): Promise<Reply | null> {
  const typed = typedOut(question, at.people);
  const asked = seeing(before ? pointing(typed, about(before, at)) : typed, at.mine);
  if (!asked) return null;
  const { who, joins } = asked;
  const marks = marksOf(at.mine);
  if (!who) return helpWith(question, at, marks);
  const { person, place } = about(who, at);
  const kin = kinOf(who);
  if (!person && (place || (!kin && !/^\p{Lu}/u.test(who)))) return null;
  const gone = person && (marks.gone.has(person) || maybeGone(at.mine, person)) ? person : [...marks.gone.keys()].find((name) => casefold(name) === casefold(who) || (!!kin && kinOf(name) === kin));
  if (!gone && (await diedSaid(who, question, at)) === null) return null;
  if (joins) return helpWith(question, at, marks);
  const russian = ru.isCyrillic(question);
  const theirs = gone ? await stillHere(gone, russian, at) : null;
  if (theirs) return theirs;
  // no chat of theirs: my own line about them, with no word of the loss
  const line = linesBefore(who, question, at).at(-1);
  const { say: _, ...held } = heavyDay(question, at, marks, person);
  return { ...held, ...(line ? { past: phrase(line, russian) } : { say: _ }), urgent: true };
}

/** A question about what was: "When was I last at the dentist?", «Когда я была на выставке?». */
const PAST = /\b(?:did|was|were|have|has|had|last)\b|(?<!\p{L})(?:был[аио]?|последн\p{L}+|\p{L}{2,}(?:ла|ли|лась|лись|лся))(?!\p{L})/iu;
const AHEAD_KINDS = new Set(['my note', 'my line', 'my answer', 'Keep note', 'calendar']);
const isAhead = (entry: Entry, today: string) => AHEAD_KINDS.has(entry.kind) && (entry.plan === true || afterToday(entry.day, today));
/** The plan an answer tells as if it had happened, or null. An answer about what is ahead is `sure`, and stays. */
function toldPlan(reply: Reply, at: LeadLife): Entry | null {
  if (reply.kind !== 'answer' || reply.sure || !FROM_A_LINE.has(reply.from)) return null;
  const said = (entry: Entry) => entry.text.length > 3 && reply.say.includes(entry.text.replace(/[.…]+$/u, ''));
  return at.found.find((entry) => isAhead(entry, at.today) && said(entry)) ?? null;
}
/** The same life with nothing in it that is still ahead. Kept, so that its lines are read once. */
const PAST_LIFE = new WeakMap<LeadLife, LeadLife>();
function beforeNow(at: LeadLife): LeadLife {
  let past = PAST_LIFE.get(at);
  if (!past) PAST_LIFE.set(at, (past = { ...at, found: at.found.filter((entry) => !isAhead(entry, at.today)) }));
  return past;
}

/** "When did I start my diary?", "When did I start at Google?": what began. A line about something else that began is no answer. */
const BEGAN = /^\W*(?:(?:so|and|but|well)\s+)*(?:when|what\s+(?:day|year|month)|(?:in|on)\s+(?:what|which)\s+(?:day|year|month))\s+did\s+(?:i|we)\s+(?:first\s+)?(?:start|begin|join|stop|quit|finish|lose|lost|sell|sold)\s+(.+?)[\s?.!]*$/iu;
function beganElse(question: string, reply: Reply): boolean {
  if (reply.kind !== 'answer' || reply.sure || !FROM_A_LINE.has(reply.from)) return false;
  const what = BEGAN.exec(question)?.[1];
  if (what && /^(?:to\s+)?work(?:ing)?\s+out(?!\p{L})/iu.test(what)) return !/\bwork(?:ed|ing)? ?out|\bgym\b|exercis|fitness/iu.test(reply.say);
  const its = what ? wordsIn(what.replace(/(?<!\p{L})(?:to|working|doing|going|using|being|taking|having|getting)(?!\p{L})/giu, ' ')) : [];
  if (!its.length) return false;
  const said = new Set(wordsIn([reply.say, ...reply.lines.slice(0, 1).map(({ text }) => text)].join(' ')));
  return !its.some((stem) => said.has(stem));
}

/** The one person, place or day the question before was about (thatone.ts). */
function whatOf(before: string, at: LeadLife): Before {
  const { person, place } = about(before, at);
  const known = placeAsked(before).known;
  const day = dayAsked(before, at.today)?.groups;
  const one = person && !at.people.find(({ name }) => name === person)?.group ? person : null;
  return { person: one && (roleName(one) ?? one), place: place ?? (known.length === 1 ? known[0] : null), day: day?.length === 1 && day[0].length === 1 && day[0][0].length === 10 ? day[0][0] : null };
}
/** "Grandpa" stays "Grandpa", and "Leo Hart" is enough to be found. */
const roleName = (name: string): string | null => (kinOf(name) ? name : null);
/** Whether a question names somebody, so "she" in it is no riddle. */
const namesOne = (question: string, at: LeadLife) => question.split(/[^\p{L}'’-]+/u).some((word) => !!kinOf(word.replace(/['’]s$/u, ''))) || about(question, at).person !== null;

/** The answer to a question with no AI, and what is said first. `before` is the question asked just before it. `meant` is the question with the names as my chats have
 * them, for a model to be asked with. */
const ARRIVED = /^(?:when did i (?:arrive|land|get|come) (?:in|to) (.+?)|когда я (?:приехал|прилетел|прибыл)[аи]? в (.+?))[?!.\s]*$/iu;
/** «Когда я красила волосы?», where my note is "I dyed my hair": asked as a whole English question (wholeenglish.ts) when nothing was found, or
 * only a line that has a word of it. The note is told when its title has every thing the question names. */
async function asEnglish(asked: string, had: Reply, at: LeadLife, marks: Marks, before?: string): Promise<Awaited<ReturnType<typeof heldAnswer>> | null> {
  const nothing = had.kind === 'unknown' && !had.settled;
  if (!nothing && !(had.kind === 'answer' && !had.ruled && /^(?:post|diary|chats)$/u.test(had.from))) return null;
  const whole = wholeEnglish(asked, at);
  if (!whole?.things.length) return null;
  // «Первая запись об этом: ...» was told by a rule that knows more than one line
  if (!nothing && had.kind === 'answer' && !/^\d{1,2} \p{L}+ \d{4}/u.test(had.say)) return null;
  const found = await heldAnswer(whole.said, at, marks, before);
  const { reply } = found;
  if (reply.kind !== 'answer' || !(nothing ? /^(?:note|mine|post|diary)$/u : /^(?:note|mine)$/u).test(reply.from)) return null;
  const line = at.found.reduce<Entry | null>((best, entry) => (OWN.has(entry.kind) && entry.text.length > 3 && entry.text.length > (best?.text.length ?? 0) && reply.say.includes(entry.text.slice(0, 40)) ? entry : best), null);
  if (!line) return null;
  const title = line.kind === 'my note' ? line.text.split(/: /u)[0] : line.text;
  const words = title.toLowerCase().split(/[^\p{L}]+/u);
  const has = (thing: string) => thing.toLowerCase().split(' ').some((word) => words.some((one) => (/^\p{Lu}/u.test(thing) ? one === word : one.startsWith(word.slice(0, 5))) || (KIN_SAID.get(word) ?? word) === one));
  // in place of a line that was found it has to say that it was done, and that it was me: not "Our family knitted sweaters"
  if (title.length > 220 || !whole.things.every(has) || (!nothing && (!saysDone(whole.does, title) || /^(?:our|his|her|their|the) /iu.test(title)))) return null;
  return { ...found, meant: asked, heard: asked, reply: { ...reply, say: phrase(line, true), lines: reply.lines.filter((one) => one !== line) } };
}
const KIN_SAID = new Map([['grandmother', 'grandma'], ['grandfather', 'grandpa'], ['mom', 'mother'], ['dad', 'father']]);

/** A line that only has the word "lawyer" in it, or somebody else's lawyer, is no answer to "who is my lawyer" (whatrole.ts), and
 * a line that names my landlord or my boss is (workhome.ts: namesRole). */
function onlyWho(asked: string, reply: Reply, at: LeadLife): Reply {
  const quoted = reply.kind === 'answer' && FROM_A_LINE.has(reply.from) && roleAsked(asked) ? lineOf(reply, at) : undefined;
  return quoted && !saysWho(asked, quoted) && !namesRole(asked, quoted, at) ? { kind: 'unknown', why: ru.isCyrillic(asked) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [quoted], sure: true } : reply;
}

/** What is told, and where nothing was found for a question that leans on the one before it, what the talk they are in has (leans.ts). */
export async function firstAnswer(asked: string, at: LeadLife, before_?: string): Promise<Awaited<ReturnType<typeof foundFor>>> {
  const marks = marksOf(at.mine);
  const talk = talkOf(at, before_);
  const before = before_ && (MORE.test(asked) || mayGoOn(asked, before_, at, marks)) ? before_ : undefined;
  const alone = await insideIt(asked, at, before);
  const had = talk && fromTalk(asked, alone.reply, talk, at, marks);
  // what isn't brought up unasked stays back here too
  const whole = had ? `${talk.topic} ${asked}` : '';
  const reply = had && noHeavyNear(whole, unaskedSecret(whole, unasked(whole, had, at, marks)), at, marks);
  const found = reply ? { ...alone, ...(reply.kind === 'answer' ? { meant: whole, heard: whole } : {}), matches: { kind: 'nothing' as const }, reply } : alone;
  keepTalk(asked, found.meant, found.reply, talk && leaning(asked, at, marks) ? talk : null, at);
  return found;
}
/** The answer to what was typed, by itself. Of a message longer than a question it is asked what the message means to ask (inlong.ts), once the
 * whole of it was heard: a feeling, bad news or a danger in it is answered as such. `meant` and `heard` are the question read out of it. */
async function insideIt(asked: string, at: LeadLife, before?: string): Promise<Awaited<ReturnType<typeof foundFor>>> {
  // the same question typed by itself after a long message is a plain one again
  toldAround(asked, '');
  const inside = danger(asked) ? [] : questionsIn(asked, at, marksOf(at.mine), before !== undefined);
  const whole = await withoutNotes(asked, at, before);
  if (!inside.length || !readsOn(whole.reply)) return whole;
  // "Mom died on Friday. When is the lease up": only a plain answer comes after such words, and never lines that are merely near
  const heavy = saysHeavy(asked, at);
  let first: typeof whole | null = null;
  for (const question of inside) {
    if (heavy && put(question, asked)) continue;
    toldAround(question, asked);
    const found = await withoutNotes(question, at, before);
    const its = { ...found, reply: twoWords(found.heard, found.reply, at) };
    if (its.reply.kind === 'answer') return its;
    if (its.reply.kind === 'unknown') first ??= its;
  }
  return whole.reply.kind === 'answer' || heavy ? whole : (first ?? whole);
}
/** Whether one of its sentences, read alone, tells of a death, of hard news or of how low I feel. */
const saysHeavy = (asked: string, at: LeadLife): boolean => asked.split(/(?<=[.!?…])\s+|\n+/u).some((one) => tellsALoss(one, knowsOf(at)) || isFeeling(one) || myNews(one) === 'hard');
/** Whether a question was put together from the message, and doesn't stand in it as it is. */
const put = (question: string, asked: string): boolean => !asked.replace(/[’‘`]/gu, "'").replace(/\s+/gu, ' ').toLowerCase().includes(question.toLowerCase());
/** The question read out of a message may be the wrong one, and what "it" stood for too: a line answers it only with two of its words in it. With one it is shown. */
function twoWords(question: string, reply: Reply, at: LeadLife): Reply {
  const line = reply.kind === 'answer' && !reply.ruled && FROM_A_LINE.has(reply.from) ? lineOf(reply, at) : undefined;
  if (!line || reply.kind !== 'answer') return reply;
  const told = toldOf(line);
  if (matchedWords(question, told ? `${told.words} ${told.mine}` : line.text, at, marksOf(at.mine)).length > 1) return reply;
  return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [line, ...reply.lines.filter((one) => one !== line)].slice(0, 3), sure: true };
}
/** Whether a reply to a whole message leaves its question open: what holds me, or helps, does not. */
const readsOn = (reply: Reply): boolean => reply.kind === 'answer' || reply.kind === 'unknown' || (reply.kind === 'held' && !reply.urgent && !reply.past && [TOLD_ME.en, TOLD_ME.ru].includes(reply.say ?? ''));
/** What is told to a question. A note of mine that only asks is no answer: then once more without such notes (onlyasked.ts). */
async function withoutNotes(asked: string, at: LeadLife, before?: string): Promise<Awaited<ReturnType<typeof foundFor>>> {
  const first = await firstFound(asked, at, before);
  const without = danger(asked) ? null : withoutAsked(asked, first.reply, at);
  if (!without) return first;
  const again = await firstFound(asked, without.life, before);
  return without.maybe && again.reply.kind !== 'answer' ? first : again;
}
/** What is told, after one last look at it, whichever rule it came from; where nothing is, a bare ask ("wifi pw") once more in full (bareask.ts). */
async function firstFound(asked: string, at: LeadLife, before?: string): Promise<Awaited<ReturnType<typeof foundFor>>> {
  const first = await lookedAt(asked, at, before);
  const { reply } = first;
  const open = (reply.kind === 'unknown' && !reply.settled && !reply.everyday && reply.plan === undefined) || (reply.kind === 'held' && !reply.urgent && !reply.past && [TOLD_ME.en, TOLD_ME.ru].includes(reply.say ?? ''));
  const full = open && !danger(asked) ? askedInFull(asked) : null;
  const again = full ? await lookedAt(full, at) : null;
  return again?.reply.kind === 'answer' && again.reply.from !== 'app' ? { ...again, meant: first.meant } : first;
}
async function lookedAt(asked: string, at: LeadLife, before?: string): Promise<Awaited<ReturnType<typeof foundFor>>> {
  const { read, ...found } = await foundNaming(asked, at, before);
  // once more at the end: a Russian question is also asked in other words, and what that finds hasn't been looked at
  const last = danger(asked) ? found.reply
    : unasked(found.heard, rightKind(found.heard, lastLook(found.heard, isMade(found.reply) ? found.reply : onlyWho(asked, found.reply, at), at, marksOf(at.mine)), at, marksOf(at.mine)), at, marksOf(at.mine));
  // "when was I looking for a sofa": where none of my lines says so, a search of mine does
  const nothing = last.kind === 'unknown' && !danger(asked) && (NOTHING_SAID.test(last.why) || NOT_OUTRIGHT.test(last.why));
  const marks = marksOf(at.mine);
  const timely = last.kind === 'answer' && !danger(asked) ? ofThatTime(found.heard, last, lineOf(last, at), at, marks) : last;
  // a day that a newer message moved (newestword.ts), and a line that has the words and not what was asked for (saysenough.ts)
  const inTime = danger(asked) ? timely : movedSince(found.heard, timely, at, marks) ?? enoughSaid(found.heard, timely, at, marks);
  const said = (nothing && (soughtFor(found.heard, at, marks) ?? aboutVideo(found.heard, at, marks))) || inTime;
  // a death that is told, and not asked, is held, whatever my lines have of it
  const held = !danger(asked) && (said.kind === 'unknown' || said.kind === 'answer') && tellsALoss(asked, knowsOf(at)) ? heavyDay(asked, at, marks, about(asked, at).person) : null;
  // a line was found and left out again, because it was the app that was asked ("is somebody gonna answer me")
  const app = nothing && said === last && !held ? appAsked(asked, at.android, at.today) : null;
  if (app) return { ...found, matches: { kind: 'nothing' }, reply: app };
  // what is only shown is the best three of what the rules and the search have, once secrets and heavy lines are out of both (bestthree.ts)
  const wide = danger(asked) || held ? said : withTheirs(found.heard, withSearch(found.heard, said, at, marks), at, marks, before);
  const open = unaskedSecret(asked, wide === said ? said : unasked(found.heard, wide, at, marks));
  const calm = danger(asked) ? open : held ? { ...held, write: asked.trim() } : noHeavyNear(found.heard, open, at, marks);
  // … and where somebody is named, only lines that hold them (theirlines.ts)
  const best = danger(asked) || held ? calm : namingThem(found.heard, bestOfThen(found.heard, calm, said.kind === 'unknown' ? said.rest : [], at, marks), calm, at, marks, before);
  const same = best.kind === 'unknown' && said.kind === 'unknown' && best.why === said.why && best.rest.length === said.rest.length && best.rest.every((line, i) => line === said.rest[i]);
  const reply = askedOnce(same ? said : best, at);
  // a name read right is said over the answer, as a typo is (ui/ask/life.tsx)
  const saysIt = (matches: Answer): Answer => (read ? { ...matches, meant: [...(matches.meant ?? []), read.meant] } : matches);
  if (reply === found.reply) return { ...found, matches: saysIt(found.matches) };
  // what the search has to say of the question stays, when other lines are shown and none was taken out
  const stays = said === found.reply && said.kind === 'unknown' && calm.kind === 'unknown' && said.rest.every((line) => calm.rest.includes(line));
  return { ...found, matches: saysIt(stays ? found.matches : { kind: 'nothing' }), reply };
}
/** What is found, and where the name of somebody near to me has a slip in it (nameslip.ts), what is found with the name: the lines that share the
 * other words of the question are about anybody. As it was typed it is asked first only when a line of mine has the typed word: what was counted
 * from such lines, or quotes the word, stays. */
async function foundNaming(asked: string, at: LeadLife, before?: string): Promise<Awaited<ReturnType<typeof foundFor>> & { read?: NameRead }> {
  const read = danger(asked) ? null : nameRead(asked, at, marksOf(at.mine));
  if (!read) return foundFor(asked, at, before);
  if (read.seen) {
    const typed = await foundFor(asked, at, before);
    const { reply } = typed;
    const quotes = reply.kind === 'answer' && reply.say.toLowerCase().includes(read.meant[0].toLowerCase());
    if (reply.kind === 'answer' ? quotes || (reply.sure && !/^(?:chats|note|mine|post|diary|calendar)$/u.test(reply.from)) : reply.kind !== 'unknown') return typed;
  }
  return { ...(await foundFor(read.question, at, before)), read };
}
async function foundFor(asked_: string, at: LeadLife, before?: string): Promise<{ meant: string; /** the question in the words it was read in */ heard: string; matches: Answer; reply: Reply }> {
  // «в конце 24» is a year for every rule below, and for what is found to be held against
  const asked = danger(asked_) ? asked_ : whichBirthday(whoseKin(fullYears(firstBefore(bigLetters(saidPlainly(asked_, at))), at.today), at.people), at.me?.born ?? null, at.today);
  // a phone number or an address is told by the line that says whose it is, and by no other rule
  const contact = contactAsked(asked) ? byContact(asked, about(asked, at).person, at, marksOf(at.mine)) : null;
  if (contact) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: contact };
  // the newest line that has the code itself (codeasked.ts)
  const code = danger(asked) ? null : codeAsked(askedInFull(asked) ?? asked, at, marksOf(at.mine));
  if (code) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: plainNames(code, at) };
  // the hour of a message stands beside its line, and only this question says it
  const hour = danger(asked) ? null : whenWritten(asked_, at, marksOf(at.mine), () => about(asked, at).person);
  if (hour) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: plainNames(hour, at) };
  // what I wrote down under this very question comes before any rule
  const told = (danger(asked_) ? null : whenLost(asked, at, marksOf(at.mine))) ?? writtenDown(asked_, at.found, marksOf(at.mine), at.today) ?? byBody(asked, at, marksOf(at.mine)) ?? whyLeft(asked, at, marksOf(at.mine)) ?? whenHad(asked, at, marksOf(at.mine)) ?? byFavorite(asked, at) ?? byVisits(asked, at, marksOf(at.mine)) ?? byCompanions(asked, at, marksOf(at.mine)) ?? byStudies(asked, at, marksOf(at.mine)) ?? doIHave(asked, at, marksOf(at.mine)) ?? whoFought(asked, at, marksOf(at.mine)) ?? whenLearned(asked, at, marksOf(at.mine)) ?? byLostTouch(asked, at, marksOf(at.mine)) ?? byYearFelt(asked, at) ?? whatIMade(asked, at, marksOf(at.mine)) ?? whatIWrote(asked, at, marksOf(at.mine)) ?? lastAtDoctor(asked, at, marksOf(at.mine)) ?? everydayList(asked, at, marksOf(at.mine)) ?? myBasics(asked, at, marksOf(at.mine));
  const left = told && onlyWho(asked, told, at);
  if (left) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: plainNames(left, at) };
  // the sky isn't kept here, and "hows the weather" to a friend is no answer
  if (WEATHER.test(plainly(asked))) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(asked) ? 'Погоды в моих данных нет.' : 'The weather isn’t in my data.', rest: [], sure: true, settled: true } as Reply };
  const marks = marksOf(at.mine);
  let once = await heldAnswer(asked, at, marks, before);
  // "what's the gate code again?" is no answer to itself
  if (onlyAsksCode(asked, once.reply)) once = { ...once, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(asked) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
  if (once.reply.kind === 'answer' && !isMade(once.reply)) once = { ...once, reply: onlyWho(asked, once.reply, at) };
  // "when did I last swim": by the line that says I did, when nothing sure was found
  const did = once.reply.kind === 'unknown' || (once.reply.kind === 'answer' && !once.reply.ruled && FROM_A_LINE.has(once.reply.from)) ? lastDone(asked, at, marks) ?? whenItsNote(asked, at, marks, once.reply.kind === 'answer' ? once.reply.say : '') : null;
  const sum = once.reply.kind === 'unknown' ? sumOfIt(asked, at, marks) ?? whatIThought(asked, at, marks) : null;
  if (sum) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: plainNames(sum, at) };
  if (did?.kind === 'answer' || (did && (once.reply.kind === 'unknown' || (once.reply.kind === 'answer' && once.reply.from === 'chats')))) return { meant: asked, heard: asked, matches: { kind: 'nothing' }, reply: plainNames(did, at) };
  const enough = ({ reply }: { reply: Reply }) => (reply.kind !== 'unknown' && !(reply.kind === 'answer' && !reply.sure && FROM_A_LINE.has(reply.from))) || (reply.kind === 'unknown' && !!reply.settled);
  // "when did I arrive in Norway" is told by the month I moved there, when no trip has it
  const arrived = once.reply.kind === 'unknown' ? ARRIVED.exec(asked) : null;
  const move = arrived ? await heldAnswer(arrived[1] ? `When did I move to ${arrived[1]}?` : `Когда я переехала в ${arrived[2]}?`, at, marks, before) : null;
  if (move?.reply.kind === 'answer' && move.reply.from === 'counted') return move;
  if (!ru.isCyrillic(asked)) return once;
  const inWhole = danger(asked_) ? null : await asEnglish(asked, once.reply, at, marks, before);
  if (inWhole || enough(once)) return inWhole ?? once;
  // «глеб руку когда сломал»: as I typed it first, for a sentence that tells something heavy has to be read whole, and then said straight
  const said = danger(asked_) ? asked : straight(asWritten(asked, at));
  if (said !== asked) {
    const again = await heldAnswer(said, at, marks, before);
    if (again.reply.kind !== 'unknown' && (once.reply.kind === 'unknown' || (again.reply.kind === 'answer' && again.reply.sure))) once = again;
    if (enough(once)) return once;
  }
  // the same in other words, when nothing sure was found (russianasks.ts)
  for (const way of otherRussian(once.heard, at, marks).slice(0, 2)) {
    const again = await heldAnswer(way, at, marks, before);
    if (toldOfAnother(once.heard, again.reply, at, marks)) continue;
    if (again.reply.kind !== 'unknown' && (once.reply.kind === 'unknown' || (again.reply.kind === 'answer' && again.reply.sure))) return again;
  }
  return once;
}
async function heldAnswer(asked: string, at: LeadLife, marks: Marks, before?: string): Promise<{ meant: string; heard: string; matches: Answer; reply: Reply }> {
  const first = await spelledRight(asked, at, before);
  const { heard } = first;
  const reply = danger(asked) ? first.reply : unasked(heard, first.reply, at, marks);
  // who my brother is was read from every line of mine about him (whokin.ts)
  if (reply.kind === 'answer' && reply.ruled && kinAsked(heard)) return { meant: first.meant, heard, matches: { kind: 'nothing' }, reply: plainNames(reply, at) };
  // the families of questions that have rules of their own (families.ts)
  const said = plainly(heard).includes(' ') ? byFamily(heard, reply, at, marks) : null;
  const none = (one: Reply): one is Extract<Reply, { kind: 'unknown' }> => one.kind === 'unknown' && (NOTHING_SAID.test(one.why) || NOT_OUTRIGHT.test(one.why));
  const family = said && (newest(heard, said, at, marks) ?? said);
  if (family) return { meant: first.meant, heard, matches: { kind: 'nothing' }, reply: plainNames(family.kind === 'unknown' ? family : shownWhere(heard, family, at, marks), at) };
  // what was found is held against the question once more (holds.ts)
  const held = reply.kind === 'answer' ? holdTo(heard, reply, at, marks) : none(reply) ? orNearest(heard, reply, at, marks, reply.kind === 'unknown' && NOT_OUTRIGHT.test(reply.why)) : reply;
  const then = shownWhere(heard, newest(heard, held, at, marks) ?? held, at, marks);
  return { meant: first.meant, heard, ...(then === first.reply ? { matches: first.matches, reply } : { matches: { kind: 'nothing' as const }, reply: plainNames(then, at) }) };
}
/** The question with its slips of the finger written right: the words questions are made of (respell.ts), then those my lines have (lookedfor.ts). */
function rightly(asked: string, at: LeadLife): string | null {
  if (nameRead(asked, at, marksOf(at.mine))) return null; // somebody's name first: the whole question is asked again with it (foundNaming)
  const right = respelled(asked, at);
  return writtenRight(right ?? asked, at) ?? right;
}
/** `heard`: the question in the words it was read in, for what is found is held against it. */
async function spelledRight(asked: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply; heard: string }> {
  const typed = await asTyped(asked, at, before);
  const first = { ...typed, heard: before ? typed.meant : fromTranslit(asked) ?? asked };
  // "whens my flihgt": nothing, or no date for something nobody has; once more with the words spelled right
  const right = first.reply.kind === 'unknown' && !first.reply.settled && !/^(?:Nobody|Никого|No one)/u.test(first.reply.why) ? rightly(asked, at) : null;
  if (!right) return first;
  const again = await asTyped(right, at, before);
  return again.reply.kind === 'unknown' && NOTHING_SAID.test(again.reply.why) ? first : { ...again, heard: before ? again.meant : right };
}
async function asTyped(asked: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  const said = await answerOf(asked, at, before);
  // where I work, by my own lines, where LinkedIn or a note of mine for it says nothing
  const job = said.reply.kind === 'unknown' || (said.reply.kind === 'answer' && ['chats', 'note', 'calendar', 'post', 'diary'].includes(said.reply.from)) ? jobTold(asked, at, marksOf(at.mine)) : null;
  const first = job ? { meant: said.meant, matches: { kind: 'nothing' as const }, reply: job } : said;
  const then = onlyThen(asked, first.reply, at) ?? withTheirAnswer(asked, first.reply, at, ru.isCyrillic(asked));
  const trip = onlyMyTrip(asked, then, at, marksOf(at.mine), then.kind === 'answer' ? about(asked, at).person : null);
  if (trip === true || onlyMyHome(asked, then)) return { meant: first.meant, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(asked) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
  const beside = trip ?? noPrice(asked, then, at) ?? noAddress(asked, then, at) ?? onlyATitle(asked, then, at);
  if (beside) return { meant: first.meant, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(asked) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: beside.kind === 'book read' || beside.kind === 'watched' || /(?<!\p{L})(?:save[ds]?|накопил\p{L}*)(?!\p{L})/iu.test(asked) ? [] : [beside], sure: true } };
  // about the app, in other words than theapp.ts has
  const app = first.reply.kind === 'unknown' || (first.reply.kind === 'answer' && first.reply.from === 'chats') || (first.reply.kind === 'held' && [TOLD_ME, CANT_ANSWER].some(({ en, ru: said }) => first.reply.kind === 'held' && [en, said].includes(first.reply.say ?? ''))) ? appAsked(asked, at.android, at.today, first.reply.kind === 'answer' && first.reply.sure) ?? appTopic(asked, at.android, at.today) : null;
  if (app) return { meant: asked, matches: { kind: 'nothing' }, reply: app };
  // "im pregnant": told, not asked
  const onlyTold = then.kind === 'held' && [TOLD_ME.en, TOLD_ME.ru].includes(then.say ?? '');
  const news = then.kind === 'unknown' || then.kind === 'answer' || onlyTold ? myNews(asked) : null;
  if (news && (onlyTold ? news === 'hard' : !toldBefore(asked, then))) return { meant: asked, matches: { kind: 'nothing' }, reply: { ...heavyDay(asked, at, marksOf(at.mine)), ...(news === 'plain' ? { note: null, say: TOLD_ME[ru.isCyrillic(asked) ? 'ru' : 'en'], ...(gladNews(asked) ? { glad: true as const } : {}) } : {}), write: asked.trim() } };
  if (onlyTold && then.kind === 'held' && gladNews(asked)) return { ...first, reply: { ...then, glad: true } };
  // a password beside the answer, where somebody may look over my shoulder
  const kept = (lines: Entry[]) => (then.kind === 'answer' && lines.some(({ text }) => holdsSecret(text)) && !asksSecret(asked) ? lines.filter(({ text }) => !holdsSecret(text) || then.say.includes(text.slice(0, 40))) : lines);
  const reply = then.kind === 'answer' ? { ...then, lines: kept(then.lines), rest: kept(then.rest) } : then;
  return reply === first.reply ? first : { ...first, ...(then === first.reply ? {} : { matches: { kind: 'nothing' as const } }), reply };
}
/** Asked of the app and of nothing else (appasked.ts), before my life is looked through. A dark thought keeps its own answer. */
function ofTheApp(question: string, at: LeadLife, marks: Marks): Reply | null {
  const app = appAsked(question, at.android, at.today, true);
  return app && !aboutDark(question, at, marks) ? app : null;
}
/** "What was 2021 like?" with a line from 2024 for an answer: a question for nothing but a time is told by that time, or by there being nothing. */
function onlyThen(question: string, reply: Reply, at: LeadLife): Reply | null {
  if (reply.kind === 'answer' ? !reply.otherTime || !/^(?:Nothing here from |За |До )/u.test(reply.say) : reply.kind !== 'unknown' || reply.sure || !NOTHING_SAID.test(reply.why)) return null;
  if (!justTime(question) || /(?<!\p{L})(?:did|have|do) (?:i|we) (?:ever )?(?:fall|start|end|march|spring)(?!\p{L})/iu.test(question)) return null; // "Did I fall in 2023?"
  const { times } = timesIn(question, at.today);
  const label = askedThen(question, at.today)?.label;
  if (times.length !== 1 || !label) return null;
  const [name, from, until] = times[0];
  if (from > monthNumber(at.today)) return null;
  const month = (n: number) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
  const start = at.found.reduce((oldest, { day }) => (day.length === 10 && day < oldest ? day : oldest), at.today);
  const first = `${month(from)}-01`;
  return plainNames(spanTold([first < start ? start : first, `${month(until)}-31`], { en: name, ru: label }, question, at, marksOf(at.mine)), at);
}
async function answerOf(asked: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  // what may mean I'm in danger is read as it is typed
  const typed = danger(asked) || sugarOut(asked) ? null : asMostAsk(fromTranslit(asked) ?? asked);
  if (!typed) return onlyAbout(asked, at, before);
  const marks = marksOf(at.mine);
  const plain = await onlyAbout(asMostAsk(asked), at, before);
  // "I can write this down" stands back for an answer; what is urgent or sad doesn't
  const held = plain.reply.kind === 'held' && !plain.reply.urgent && !plain.reply.past;
  if ((plain.reply.kind !== 'answer' && plain.reply.kind !== 'unknown' && !held) || (plain.reply.kind === 'unknown' && plain.reply.settled) || (plain.reply.kind === 'answer' && plain.reply.ruled && kinAsked(typed))) return plain;
  // who is asked about and what, in any order of the words (whenahead.ts, whowhat.ts), where the rules had no sure answer of their own
  const none = plain.reply.kind === 'unknown' && (NOTHING_SAID.test(plain.reply.why) || NO_DATE.test(plain.reply.why));
  const weak = none || held || (plain.reply.kind === 'answer' && ((!plain.reply.sure && (!!plain.reply.day || A_LINE.test(plain.reply.say))) || COUNTS_CHAT.test(plain.reply.say)));
  const posts = weak ? postedThen(typed, at, marks) : null;
  const told = reactedTo(typed, at, marks);
  if (told) return { meant: typed, matches: { kind: 'nothing' }, reply: plainNames(told, at) };
  const read = (posts && { reply: posts }) ?? aheadAsked(typed, at, marks) ?? await whoWhat(typed, at, marks, async (question) => (await onlyAbout(question, at)).reply);
  let first = plain;
  if (read && 'reply' in read) {
    const over = read.over ?? 'weak';
    // "How old was Leo when we moved?" told by an age of another day
    const then = over === 'now' && plain.reply.kind === 'answer' && /\S (?:когда|when) (?:[\p{L}\d]+ ){1,6}[\p{L}\d]+$/u.test(plainly(typed)) && !/^(?:I |Мне |Год моего |Мой |В (?:19|20)\d\d году мне )|(?<!\p{L})(?:was|было) \d|: \d+ (?:год|лет)\p{L}* \(/u.test(plain.reply.say);
    const now = plain.reply.kind === 'answer' && over === 'now' && (SAYS_NOW.test(plain.reply.say) || (A_LINE.test(plain.reply.say) && !/\. (?:From|Born)/u.test(plain.reply.say)));
    const answers = plain.reply.kind === 'answer';
    const wins = then || (read.reply.kind !== 'answer' ? none || (answers && (over === 'all' || (over === 'now' && weak) || now)) : over === 'all' || weak || now || (over !== 'nothing' && plain.reply.kind === 'unknown'));
    if (wins && (over !== 'nothing' || none)) return { meant: typed, matches: { kind: 'nothing' }, reply: plainNames(read.reply, at) };
  } else if (read && (weak || (read.over === 'all' && !saysPlan(plain.reply)))) {
    const again = await onlyAbout(read.ask, at);
    if (weak || again.reply.kind !== 'unknown') first = again;
  }
  const day = inCalendar(typed, first.reply, at);
  if (day) return { ...first, matches: { kind: 'nothing' }, reply: day };
  if (first.reply.kind === 'answer' && A_LINE.test(first.reply.say)) {
    if (BEEN_THERE.test(plainly(typed)) && isSomebody(typed, first.reply.say)) return { ...first, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(typed) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
    // "what do i eat most": one line with the word in it counts nothing
    if (!first.reply.sure && FROM_A_LINE.has(first.reply.from) && ONLY_COUNTED.test(plainly(typed))) return { ...first, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(typed) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: first.reply.lines.slice(0, 5), sure: true } };
    const theirs = onlyTheirs(typed, first.reply, at, marks);
    if (theirs) return { ...first, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(typed) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [theirs], sure: true } };
    const better = secondLine(typed, first.reply, at, marks);
    if (better && !(better.kind === 'answer' && unheard(typed, better, at, marks).length)) return { ...first, matches: { kind: 'nothing' }, reply: plainNames(better, at) };
    const near = hardlyAbout(typed, first.reply, at, marks);
    if (near) return { ...first, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(typed) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: first.reply.otherTime ? [] : [near], sure: true } };
  }
  if (first.reply.kind === 'answer' && first.reply.otherTime && hardlyAbout(typed, first.reply, at, marks)) return { ...first, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(typed) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [] } };
  if (first.reply.kind !== 'unknown' || !NOTHING_SAID.test(first.reply.why)) return first;
  for (const other of [...(read && 'ask' in read && !weak ? [read.ask] : []), ...otherWays(typed, at, marks)]) {
    const again = await onlyAbout(other, at);
    if (again.reply.kind === 'answer') return again;
  }
  // the line that says it in other words, or the nearest ones (closest.ts)
  const closest = byClosest(typed, first.reply, at, marks);
  const near = closest?.kind === 'answer' && unheard(typed, closest, at, marks).length ? null : closest;
  if (near) return { ...first, matches: { kind: 'nothing' }, reply: plainNames(near, at) };
  return first;
}
/** "The last message between Anna and me", "Anna and I have written 1,067 messages": what is said when only the name was understood. */
const COUNTS_CHAT = /^(?:.{1,60} and I have written [\d,]+ messages|The last message between|.{1,60}: мы написали друг другу)/u;
const ONLY_COUNTED = /(?<!\p{L})(?:do i .+ (?:the )?most|do i .+ a lot|how often do i|most often|(?:more|less|fewer) .*(?:than|or|and)|чаще всего|больше всего|как часто|(?:больше|меньше|чаще|реже) .*(?:чем|или))(?!\p{L})/u;
/** "Have I been to Paris?" and a line about Paris Dunn: the place of the question is somebody's first name there. */
function isSomebody(question: string, say: string): boolean {
  const place = /(?<!\p{L})(?:to|in)\s+(\p{L}{3,})\W*$/iu.exec(question)?.[1];
  const at = place && new RegExp(`(?<!\\p{L})(\\p{L}+\\s+)?${place}(?:['’]s)?(\\s+\\p{Lu}\\p{Ll}+)?`, 'iu').exec(say);
  return !!at && !!at[2] && /^\s+\p{Lu}/u.test(at[2]) && !/^(?:to|in|at|from|near|around|of|for|via|visit\p{L}*|left)\s/iu.test(at[1] ?? '');
}
/** What is written down for a day to come, or that nothing is. */
const saysPlan = (reply: Reply): boolean => (reply.kind === 'unknown' && reply.plan !== undefined) || (reply.kind === 'answer' && (reply.plan !== undefined || /(?:wrote down for|записано на|my calendar has|в моём календаре на|birthday|день рождения)/u.test(reply.say)));
/** An answer that is a line with the words of the question in it. */
const A_LINE = /^(?:(?:On|In) [^.:]{3,90}: |(?:\d{1,2} )?\p{L}+ (?:19|20)\d\d(?: года)?, [^«.]{1,60}: «)/u;
/** "Leo is 34", and not "I turned 30 on March 8, 2022, so I'm 34 now". */
const SAYS_NOW = /^(?!.*(?<!\p{L})(?:turned|turns|исполнилось|исполнится|was \d|было)(?!\p{L})).*(?<!\p{L})(?:now|сейчас|is \d+|(?:год|года|лет)\.$)(?!\p{L})/u;
const NO_DATE = /^(?:I have no date ahead for it here\.|Впереди такой даты здесь нет\.)/u;
const WEATHER = /^(?:(?:what(?:['’]?s| is)?|how(?:['’]?s| is)) (?:the )?(?:weather|temperature outside)(?: (?:like|today|tomorrow|now|outside|this week(?:end)?|right now|going to be|gonna be|for|in|here|on|\p{L}+day)){0,3}|(?:is it|will it|is it going to|is it gonna) (?:be )?(?:rain|raining|snow|snowing|hot|cold|sunny)(?: (?:today|tomorrow|outside|now|this week(?:end)?))?|(?:какая )?(?:сегодня |завтра |сейчас )?(?:какая )?погода(?: (?:сегодня|завтра|сейчас|на (?:завтра|неделю|сегодня)))?|(?:сегодня |завтра )?(?:будет )?(?:дождь|снег)(?: (?:сегодня|завтра))?)$/u;
/** A line was found and left out again. */
const NOT_OUTRIGHT = /^(?:Nothing here says so outright\.|Прямо об этом здесь не сказано\.)$/u;
const NOTHING_SAID = /^(?:Nothing here says so\.|Здесь об этом ничего не сказано\.|Здесь не сказано, кто мо|Здесь нигде об этом не сказано\.)/u;
async function onlyAbout(asked: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  const found = await lessAsides(asked, at, before);
  // somebody else's wedding, baby or broken leg (somebodys.ts)
  const theirs = notMineEvent(asked, found.reply, at, marksOf(at.mine));
  return theirs ? { ...found, matches: { kind: 'nothing' }, reply: plainNames(theirs, at) } : found;
}
async function lessAsides(asked: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  const first = await answerOnce(asked, at, before);
  // the line only shares a word with the question ("i quit sugar until lunch" and my job): once more without the lines like it (aside.ts)
  const without = withoutAsides(first.meant, first.reply, at);
  if (!without) return first;
  const again = await answerOnce(asked, without, before);
  if (!quotesAside(again.meant, again.reply, without)) return again;
  return { ...again, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(again.meant) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
}
async function answerOnce(asked_: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  // "kogda ya byla v batumi"; what may mean I'm in danger is read as it is typed first
  const typed_ = danger(asked_) ? asked_ : (fromTranslit(asked_) ?? asked_);
  if (sugarOut(typed_)) return { meant: typed_, matches: { kind: 'nothing' }, reply: { ...help(at, marksOf(at.mine)), now: true } };
  let question = withMyChild(asMyChats(fullYears(typed_, at.today), at.people), at);
  // "how long?" after "When did I go to Japan?": in full, unless what it says by itself is known
  const full = before && !goesOnFrom(question, before, at.today, (text) => about(text, at)) ? ofThat(question, before, whatOf(before, at), at.today) : null;
  // "her" may be read already with the word it stands for, as Mom's (whose.ts)
  const pointed = full && /(?<!\p{L})(?:he|she|they|him|her|them|his|their|we|us|он|она|они|его|ее|её|их|ему|ей|им|ним|ней|ними|мы)(?!\p{L})/iu.test(question);
  let first = await foundFirst(full && !pointed ? full : question, at, full && !pointed ? undefined : before);
  if (pointed && first.reply.kind === 'unknown') {
    const named = await foundFirst(full, at);
    if (named.reply.kind !== 'unknown' || /^(?:Nothing here says|Здесь )/u.test(first.reply.why)) [first, question] = [named, full];
  } else if (full && !pointed && first.reply.kind === 'unknown') {
    const alone = await foundFirst(question, at, before);
    if (alone.reply.kind !== 'unknown') first = alone;
    else question = full;
  } else if (full && !pointed) question = full;
  // a count that isn't so: of a time my copies don't reach, or of a town the trip only passed through
  const not = afterTheEnd(first.meant, first.reply, at) ?? inTown(first.meant, first.reply, at);
  if (not) return { ...first, reply: not };
  const mine = someoneElses(question, first.reply, at) || (ofThemselves(first.meant, first.reply) && (!namesOne(question, at) || placeAsked(question).known.length > 0)) || onlyItsName(question, first.reply) ? { ...first, matches: { kind: 'nothing' as const }, reply: { kind: 'unknown' as const, why: ru.isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: first.reply.kind === 'answer' ? first.reply.lines : [], sure: true as const } } : first;
  const own = ofThem(question, first.reply, at, marksOf(at.mine)) ?? ofMyOwn(question, first.reply, at, marksOf(at.mine)) ?? withThatNumber(question, first.reply, at, marksOf(at.mine));
  if (own) return { ...first, matches: { kind: 'nothing' }, reply: plainNames(own, at) };
  const when_ = onCalendar(question, at, marksOf(at.mine)) ?? birthdayInCalendar(question, first.reply, at) ?? howManyDays(question, first.reply, at, marksOf(at.mine)) ?? eventHour(question, first.reply, at, marksOf(at.mine)) ?? whenITold(question, first.reply, at, marksOf(at.mine));
  if (when_) return { ...first, matches: { kind: 'nothing' }, reply: plainNames(when_, at) };
  const latest = theLatest(first.meant, first.reply, at, marksOf(at.mine));
  if (latest) return { ...first, matches: { kind: 'nothing' }, reply: plainNames(latest, at) };
  const seen = lastSeen(question, first.reply, at);
  if (seen) return { ...first, reply: seen };
  const named = at.people.some(isByHand) ? about(question, at).person : null;
  const hand = named ? at.people.find(({ name }) => name === named) : undefined;
  const none = hand && noChatWith(question, hand, first.reply);
  if (none) return { ...first, reply: none };
  const answered = onceMore(question, mine.reply.kind === 'unknown' ? ((await byOldName(mine.meant, at)) ?? mine) : mine, at);
  if (answered.reply.kind === 'unknown' && !answered.reply.sure && /^(?:Nothing here says so|Здесь об этом ничего не сказано)\.$/u.test(answered.reply.why) && (await isInCare(question, at, before))) return { ...answered, reply: { ...answered.reply, why: CARE_IS_IN[ru.isCyrillic(question) ? 'ru' : 'en'], sure: true } };
  return { ...answered, reply: plainNames(sayingWho(answered.meant, answered.reply, at), at) };
}
/** "The last message between Vera Novak and me", and not "Instagram · Vera Novak", unless there are two of exactly that name. */
function plainNames(reply: Reply, at: LeadLife): Reply {
  if (reply.kind !== 'answer' && reply.kind !== 'unknown') return reply;
  let text = reply.kind === 'answer' ? reply.say : reply.why;
  if (!text.includes(' · ')) return reply;
  const own = (name: string) => name.replace(SERVICE, '');
  for (const { name } of at.people) {
    if (!SERVICE.test(name) || !text.includes(name)) continue;
    const same = casefold(own(name));
    if (at.people.filter((one) => casefold(own(one.name)) === same).length === 1) text = text.replaceAll(name, own(name));
  }
  return reply.kind === 'answer' ? { ...reply, say: text } : { ...reply, why: text };
}

/** "When did I last see Anna?": by the newest line of mine that has us together, and not only when we last wrote. */
function lastSeen(question: string, reply: Reply, at: LeadLife): Reply | null {
  // a line that was found by the words alone, "My cousin came to see me", is weighed against every line that has us together
  const unsaid = (reply.kind === 'answer' && /^My data doesn't say when I last saw |нашей последней встречи (?:с |в моих данных нет)/u.test(reply.say)) || (reply.kind === 'unknown' || (reply.kind === 'answer' && !reply.sure && FROM_A_LINE.has(reply.from))) && /(?<!\p{L})last (?:see|saw|meet|met|(?:hang|hung) out with|visit|visited)(?!\p{L})|последний раз (?:(?:я |мы )?(?:у?видел|встречал|встретил|навещал))/iu.test(question);
  const who = unsaid ? about(question, at).person : null;
  if (!who || marksOf(at.mine).gone.has(who) || lostBy(at.mine, who) !== null) return null;
  const hide = careHidden(marksOf(at.mine), question, at.today);
  const lines = linesTogether(at.found, who, OWN).filter((entry) => entry.day.length === 10 && entry.day <= at.today && !hide?.(entry) && !at.over?.(entry.day, entry.text)).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : Number(b.kind === 'my note') - Number(a.kind === 'my note')));
  if (!lines.length) return null;
  // an old line is no proof that we haven't met since: what it is, and when we last wrote
  const russian = ru.isCyrillic(question);
  const [{ day, text }] = lines;
  const written = reply.kind === 'answer' ? (/ (We last wrote on [^.]+\.|Последнее сообщение: [^.]+\.)$/u.exec(reply.say)?.[0] ?? '') : '';
  const say = russian ? `По моим записям, последний раз мы были вместе ${ru.date(when(day))}: ${quote(text, true)}${written}` : `The last time we were together in my notes: ${when(day)}, ${quote(text, false)}${written}`;
  return { kind: 'answer', say, from: 'note', lines: [...lines.slice(1, 3), ...(reply.kind === 'answer' ? reply.lines : []).filter((line) => !lines.includes(line))].slice(0, 3), rest: [], sure: true };
}

const SOMEONE_LOST = /(?<!\p{L})(?:bab(?:y|ies)|child\p{L}*|kids?|twins?|pregnan\p{L}*|friends?|pet|puppy|kitten|реб[её]н\p{L}*|малыш\p{L}*|беременн\p{L}*|друг\p{L}*|подруг\p{L}*)(?!\p{L})/iu;
/** The lines of my own, and those of them that say what I do: a question asks for them in each of its wordings, and they are picked once for a life. */
function ownLines(found: Entry[]): Entry[] {
  let its = MINE_IN.get(found);
  if (!its) MINE_IN.set(found, (its = found.filter((entry) => OWN.has(entry.kind))));
  return its;
}
function whatIDo(found: Entry[]): Entry[] {
  let its = DOES_IN.get(found);
  if (!its) DOES_IN.set(found, (its = ownLines(found).filter(({ text }) => !/^(?:A wish of mine|A worry of mine|On my list)/u.test(text))));
  return its;
}
const MINE_IN = new WeakMap<Entry[], Entry[]>();
const DOES_IN = new WeakMap<Entry[], Entry[]>();
/** "When did I last lose my keys?" by the newest line of mine that says I did; and after the first time, the last one (oncemore.ts). */
function onceMore(question: string, found: Awaited<ReturnType<typeof foundFirst>>, at: LeadLife): Awaited<ReturnType<typeof foundFirst>> {
  const { reply } = found;
  if (reply.kind !== 'unknown' && !(reply.kind === 'answer' && FROM_A_LINE.has(reply.from))) return found;
  const hide = careHidden(marksOf(at.mine), question, at.today);
  const russian = ru.isCyrillic(question);
  const did = (doing: Doing) => doneLines(doing, ownLines(at.found), at.today, !doing.last).filter((entry) => !at.over?.(entry.day, entry.text));
  // the line it was told by; whether that says I didn't do it, or somebody else did
  const by = reply.kind === 'answer' ? (reply.lines.find(({ text }) => reply.say.includes(text)) ?? at.found.find(({ kind, text }) => OWN.has(kind) && text.length > 5 && reply.say.includes(text))) : undefined;
  const wrong = by !== undefined && (undone(by.text) || saysOfOthers(by.text, at));
  // what my homes and trips count is counted there
  const counting = SOMEONE_LOST.test(question) || (reply.kind === 'answer' && !by) ? null : timesAsked(question);
  if (counting) {
    const { times, vague } = timesIn(question, at.today);
    if (vague || times.length > 1) return found;
    const [time] = times;
    const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
    const lines = did(counting).filter((entry) => !hide?.(entry) && (!time || (month(entry.day) >= time[1] && month(entry.day) <= time[2])));
    const days = [...new Set(lines.map(({ day }) => day))];
    if (!days.length) return wrong ? { ...found, reply: { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } } : found;
    return { ...found, reply: { kind: 'answer', say: timesTold(days, time, russian), from: 'counted', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true } };
  }
  // "Did I run this year?" had "Nothing here from 2026 says so. On Nov 4, 2025 I wrote: Leo ran 10k"
  const then = wrong && reply.kind === 'answer' ? /^(?:Nothing here from [^.]+ says so|За [^.]+ здесь об этом ничего нет)\. /u.exec(reply.say)?.[0] : undefined;
  const ran = then ? didAsked(question) : null;
  if (then && ran) {
    const lines = did(ran).filter((entry) => !hide?.(entry));
    return { ...found, reply: lines.length ? { kind: 'answer', say: `${then}${phrase(lines[0], russian)}`, from: 'note', lines: lines.slice(1, 3), rest: [], sure: true } : { kind: 'unknown', why: then.trim(), rest: [], sure: true } };
  }
  if (by || reply.kind === 'unknown') {
    const open = (entry: Entry) => !hide?.(entry) && !at.over?.(entry.day, entry.text) && (tellable(at, entry.text) || /^\W*(?:i )?gave up (?:the|my|our) /iu.test(entry.text));
    const mine = ownLines(at.found);
    // "Got a cat, Pixel", and Pixel has died since: not told as if they were here
    if (by && asksHave(question) && [...by.text.matchAll(/(?<=[\s,(])\p{Lu}\p{L}+/gu)].some(([name]) => died(at, name, by.day))) return { ...found, reply: { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
    // the newest line about it is one that is held back: the one before it would say that it goes on
    // a wish, a worry and my list say what I want to do, and not what I do
    const does = whatIDo(at.found);
    const still = stillLine(question, does, at.today) ?? endedLine(question, mine, at.today);
    const one = still && (!by || still.day > by.day) ? (open(still) ? still : null) : by ? firstOfAll(question, mine, open) : null;
    if (one && one !== by) return { ...found, reply: { kind: 'answer', say: phrase(one, russian), from: 'note', lines: by && one === still ? [by] : [], rest: [], sure: true } };
  }
  const ever = reply.kind === 'unknown' || wrong ? everAsked(question) : null;
  const [once] = ever && ever.what.length ? did(ever).filter((entry) => !hide?.(entry)) : [];
  if (once) return { ...found, reply: { kind: 'answer', say: phrase(once, russian), from: 'note', lines: [], rest: [], sure: true } };
  const more = wrong ? aboutDoing(question) : null;
  if (more) {
    const lines = did(more).filter((entry) => !hide?.(entry));
    const line = lines.find(({ text }) => more.has?.test(text)) ?? lines[0];
    if (line) return { ...found, reply: { kind: 'answer', say: phrase(line, russian), from: 'note', lines: lines.filter((one) => one !== line).slice(0, 2), rest: [], sure: true } };
  }
  const asked = doingAsked(question);
  if (!asked || (!asked.last && reply.kind === 'unknown')) return found;
  const every = did(asked);
  const lines = every.filter((entry) => !hide?.(entry));
  // the last time is in a time I handle with care: the one before it isn't the last
  if (asked.last && every.length && every[0] !== lines[0]) return { ...found, reply: { kind: 'unknown', why: CARE_IS_IN[russian ? 'ru' : 'en'], rest: [], sure: true } };
  const told = reply.kind === 'answer' ? (reply.lines.find((line) => lines.includes(line)) ?? lines.find(({ text }) => reply.say.includes(text))) : undefined;
  if (asked.last && lines.length && (reply.kind === 'unknown' || (told && told.day < lines[0].day) || (!told && by && (wrong || asked.not || by.day <= lines[0].day)))) return { ...found, reply: { kind: 'answer', say: phrase(lines[0], russian), from: 'note', lines: lines.slice(1, 3), rest: lines.slice(3), sure: true } };
  // "Took the car to the garage" is no answer to "When did I last take a walk?"
  if (asked.last && !lines.length && reply.kind === 'answer' && asked.what.length) {
    const found_ = reply.lines[0]?.text ?? reply.say;
    if ((asked.did.test(found_) || wrong) && !asked.what.some((stem) => wordsIn(found_).includes(stem))) return { ...found, reply: { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
  }
  // a loss is told once, the one I asked about
  if (reply.kind !== 'answer' || asked.last || !told || told.day >= lines[0].day || SOMEONE_LOST.test(question) || namesOne(question, at)) return found;
  return { ...found, reply: { ...reply, say: `${reply.say.replace(/(?<![.!?…”»])$/u, '.')} And again on ${when(lines[0].day)}.` } };
}

/** "I wrote about it twice: on Mar 2, 2024 and Aug 11, 2026." `days`: the newest first. */
function timesTold(days: string[], time: ReturnType<typeof timesIn>['times'][number] | undefined, russian: boolean): string {
  const n = days.length;
  const said = [...days].reverse().map((day) => (russian ? ru.date(when(day)) : when(day)));
  if (russian) return `${time ? `${ru.during(time[1], time[2]).replace(/^./u, (letter) => letter.toUpperCase())} в` : 'В'} моих записях это ${n} ${ru.plural(n, 'раз', 'раза', 'раз')}${n > 3 ? `, последний раз ${said[n - 1]}` : `: ${n > 1 ? `${said.slice(0, -1).join(', ')} и ${said[n - 1]}` : said[0]}`}.`;
  const start = time ? `${/ to /u.test(time[0]) ? 'From' : 'In'} ${time[0]} I` : 'I';
  return `${start} wrote about it ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}${n > 3 ? `, the last time on ${said[n - 1]}` : `: on ${joined(said)}`}.`;
}

/** "Leo ran 10k", "She lost her keys": a line of mine that tells of somebody else. */
const saysOfOthers = (text: string, at: LeadLife): boolean => {
  if (OF_ME.test(text)) return false;
  const [first = ''] = /^[^\p{L}]*(\p{L}[\p{L}-]*)(?=\s)/u.exec(text)?.slice(1) ?? [];
  return /^(?:he|she|they|он|она|они)$/iu.test(first) || !!kinOf(first) || (/^\p{Lu}/u.test(first) && about(first, at).person !== null);
};

/** Whether what was found for "When did I lose my job?" is somebody else's doing (mydoing.ts). */
function someoneElses(question: string, reply: Reply, at: LeadLife): boolean {
  if (reply.kind !== 'answer' || !(FROM_A_LINE.has(reply.from) || reply.from === 'counted') || namesOne(question, at)) return false;
  const line = reply.lines.find(({ kind }) => OWN.has(kind)) ?? at.found.find(({ kind, text }) => OWN.has(kind) && text.length > 5 && reply.say.includes(text));
  return !!line && notMyDoing(question, line.text, (word) => !!kinOf(word) || (/^\p{Lu}/u.test(word) && about(word, at).person !== null));
}

/** The question once more by the name my notes and my calendar have for somebody whose name I changed: "When is Annie's birthday?" is told by
 * "Anna's birthday". The answer says the name I gave. Null when there is no such name, or nothing by it either. */
async function byOldName(question: string, at: LeadLife): Promise<{ meant: string; matches: Answer; reply: Reply } | null> {
  const { person } = about(question, at);
  const someone = person ? at.people.find(({ name, group }) => name === person && !group) : undefined;
  if (!someone) return null;
  const now = firstOf(someone.name);
  const asked = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[someone.name, now].map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'u');
  if (!asked.test(question)) return null;
  const mine = Object.fromEntries(Object.entries(at.mine).filter(([key]) => !key.startsWith(SAME)));
  for (const old of oldNames(at.mine, someone, at.people).filter((name) => !name.includes(' ') && name !== now)) {
    const again = await foundFirst(question.replace(asked, old), { ...at, mine });
    if (again.reply.kind === 'answer') return { ...again, meant: question, reply: { ...again.reply, say: again.reply.say.startsWith(old) ? `${now}${again.reply.say.slice(old.length)}` : again.reply.say } };
  }
  return null;
}

/** Whether what I ask is here, and only a time I handle with care keeps it back: "Nothing here says so" would be untrue. */
async function isInCare(question: string, at: LeadLife, before?: string): Promise<boolean> {
  const hide = careHidden(marksOf(at.mine), question, at.today);
  if (!hide) return false;
  const open = Object.fromEntries(Object.entries(at.mine).filter(([key]) => !key.startsWith('care:')));
  const { reply } = await foundFirst(question, { ...at, mine: open }, before);
  if (reply.kind !== 'answer') return false;
  const said = (entry: Entry) => entry.text.length > 3 && reply.say.includes(entry.text.replace(/[.…]+$/u, ''));
  return reply.lines.length ? reply.lines.every((line) => hide(line)) : at.found.some((entry) => hide(entry) && said(entry));
}

/** Of several people with one first name, an answer says which one it means: "Leo Hart", not "Leo". When the question could be about any of
 * them and nothing was found, that is why. */
function sayingWho(question: string, reply: Reply, at: LeadLife): Reply {
  if ((reply.kind !== 'answer' && reply.kind !== 'unknown') || (reply.kind === 'answer' && !OF_A_CHAT.has(reply.from))) return reply;
  const russian = ru.isCyrillic(question);
  const { person } = about(question, at);
  const someone = person ? at.people.find(({ name, group }) => name === person && !group) : undefined;
  if (someone) {
    const [first, whole] = [firstOf(someone.name), shortName(someone, at.people)];
    const words = reply.kind === 'answer' ? reply.say : reply.why;
    if (whole === first || words.includes(whole)) return reply;
    const quoted = words.search(/[“«":]/u);
    const said = words.replace(new RegExp(`(?<![\\p{L}\\p{N}])${first.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}(?![\\p{L}\\p{N}])`, 'u'), (found, place: number) => (quoted >= 0 && place > quoted ? found : whole));
    return reply.kind === 'answer' ? { ...reply, say: said } : { ...reply, why: said };
  }
  // «кто пел, когда мы жили у озера», and a hotel whose chat is called "by the lake": nobody asked who that is
  if (reply.kind === 'unknown' && reply.tell?.startsWith('person:')) {
    const name = reply.tell.slice(7);
    const said = plainly(question);
    if (!isName(name) && name.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word.length > 2 && said.includes(word)).length < 2) return { ...reply, why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', tell: undefined };
  }
  if (reply.kind !== 'unknown' || person) return reply;
  const messages = new Map(at.people.filter(({ group }) => !group).map(({ name, messages }) => [name, messages]));
  const several = asking(at.found, question, at.today).names.map((names) => names.filter((name) => messages.has(name))).find((names) => names.length > 1);
  if (!several) return reply;
  // "Lima tour guide" and "Yoga teacher Ann" say what somebody does: nobody is called Lima
  const names = several.filter(isName).sort((a, b) => (messages.get(b) as number) - (messages.get(a) as number));
  if (names.length < 2 || !names.some((name) => name !== names[0] && sameName(firstOf(name), firstOf(names[0])))) return reply;
  const more = names.length - 2;
  const why = russian
    ? `Здесь несколько человек с этим именем: ${more > 0 ? `${names[0]}, ${names[1]} и ещё ${more}` : ru.inWords(names)}. Лучше спросить с фамилией.`
    : `There is more than one ${firstOf(names[0])} here: ${more > 0 ? `${names[0]}, ${names[1]} and ${more} more` : joined(names)}. I can ask with the last name.`;
  return { ...reply, why };
}
const OF_A_CHAT = new Set(['chats', 'counted', 'data']);

/** «На Рождество» is January 7, but in a life whose lines name Christmas only in December it is December 25. */
function myChristmas(question: string, at: LeadLife): string {
  if (!/(?<!\p{L})рождеств(?:о|а|е|у|ом)(?!\p{L})/iu.test(question) || /(?:католическ|православн)\p{L}* рождеств|январ|декабр/iu.test(question)) return question;
  const on = (from: string, until: string) => at.found.some(({ day, text }) => day.slice(5) >= from && day.slice(5) <= until && /christmas|xmas|рождеств/iu.test(text));
  return on('12-20', '12-26') && !on('01-05', '01-08') ? question.replace(/(?<!\p{L})(?=рождеств)/iu, /(?<!\p{L})(?:на|в|про) рождество/iu.test(question) ? 'католическое ' : 'католического ') : question;
}
/** "Where did the cat sleep?", «Какой сон мне снился?», and my hours of sleep. */
const notMySleep = (question: string, reply: Reply) => reply.kind === 'answer' && reply.from === 'counted' && /за ночь|a night on average|I slept/iu.test(reply.say) && /(?<!\p{L})(?:(?:при)?сни(?:л|т)\p{L}*|dream\p{L}*)|^[^\p{L}]*(?:где|where)(?!\p{L})/iu.test(question);
const WHAT_BECAME = /^(?:(?:so|and|а|и|ну),? )?(?:what(?:ever)? (?:(?:has|had|ever) )?(?:happened|became) (?:to|with|of)|where did .+ (?:go|disappear)|что (?:случилось|стало|произошло|сталось) со?|куда (?:пропал|делся|делась|исчез)\p{L}*) /iu;
async function foundFirst(question: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  question = myChristmas(shorthand(question, at.today), at);
  // "Saturday what do I have", «в среду что»: the day first, and not after "What did I do on Friday?"
  const plans = plansThen(question, at.today);
  if (plans && !(before && goesOnFrom(question, before, at.today, (text) => about(text, at)))) return searched(plans, at);
  const moved = movesTold(question, (at.homes ? homeRuns(at.homes) : []).filter(({ from }) => !inCare(at.mine, from)));
  if (moved) {
    const lines = at.found.filter(({ kind }) => kind === 'home');
    return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'answer', say: moved, from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3), sure: true } };
  }
  const aged = atMyAge(question, myBirthYear(at), at.today);
  if (aged && !aged.asks) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: aged.say, rest: [], sure: true } };
  if (aged?.asks) {
    const { reply, matches } = await searched(aged.asks, at);
    if (reply.kind === 'answer') return { meant: aged.asks, matches, reply: { ...reply, say: `${aged.say} ${reply.say}` } };
    if (reply.kind === 'unknown') return { meant: aged.asks, matches, reply: { ...reply, why: `${aged.say} ${reply.why}` } };
  }
  const told = await searched(question, at, before);
  const led: typeof told = notMySleep(question, told.reply) ? { ...told, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [] } } : told;
  const asked: typeof led = weakly(led.meant, led.reply) && !(led.reply.from === 'chats' && namesOne(led.meant, at)) ? { ...led, matches: { kind: 'nothing' }, reply: instead(led.reply, ru.isCyrillic(question)) } : led;
  // somebody my lines only name: the line that introduces them
  const introduces = theirKin(led.meant, at, marksOf(at.mine)) ?? (led.reply.kind === 'unknown' || (led.reply.kind === 'answer' && (FROM_A_LINE.has(led.reply.from) || PATRONYMIC.test(question)) && (!led.reply.sure || PATRONYMIC.test(question) || /^(?:It is planned for|Это запланировано) /u.test(led.reply.say))) ? (introduced(question, at, marksOf(at.mine)) ?? introduced(led.meant, at, marksOf(at.mine))) : null);
  if (introduces) return { meant: led.meant, matches: { kind: 'nothing' }, reply: introduces };
  // "What happened to Daniel?" and one old message to him: when we last wrote says more
  if (WHAT_BECAME.test(led.meant) && (led.reply.kind === 'answer' ? led.reply.from === 'chats' : led.reply.kind === 'unknown' && !led.reply.sure && !led.reply.settled)) {
    const who = about(led.meant, at).person;
    const typed = question.replace(WHAT_BECAME, '').replace(/[?!. ]+$/u, '');
    // two people of that name: which one is asked first (sayingWho)
    if (!typed.includes(' ') && at.people.filter(({ name, group }) => !group && sameName(name.split(' ')[0], typed)).length > 1) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], settled: true } };
    const last = who && !marksOf(at.mine).gone.has(who) && !lostBy(at.mine, who) ? await searched(ru.isCyrillic(question) ? `Когда было последнее сообщение от ${who}?` : `When did I last talk to ${who}?`, at) : null;
    if (last?.reply.kind === 'answer') return last;
  }
  // nothing found: the same in other words, the way a note of mine may say it
  if (asked.reply.kind === 'unknown' && !asked.reply.settled) {
    // only the name of a book, a show or an artist
    const title = byTitle(question, at, marksOf(at.mine), true) ?? aboutSpot(question, at, marksOf(at.mine));
    if (title) return { meant: question, matches: { kind: 'nothing' }, reply: title };
    const same = otherWords(typedOut(question, at.people));
    const plainly = /^(?:Nothing here says so|Здесь об этом ничего не сказано|(?:In |Nothing in )?(?:the )?messages? from .+|В сообщениях от .+ этого нет)\.?$/iu.test(asked.reply.why);
    const alike = plainly ? soundsAlike(question, at.found, (word) => !!kinOf(word) || isSomeones(word, at.people)) : null;
    for (const other of [...same, ...(plainly ? bothWays(question) : []), ...(alike ? [alike, ...bothWays(alike)] : [])]) {
      const found = await searched(other, at);
      if (found.reply.kind !== 'answer' || notMySleep(question, found.reply)) continue;
      if (found.matches.kind === 'found' && found.matches.summary && notMySleep(question, { kind: 'answer', say: found.matches.summary, from: 'counted', lines: [], rest: [] })) found.matches = { ...found.matches, summary: undefined };
      if (!same.includes(other)) {
        // "dentist" for «зубной»: what is told has to have that word in it
        const typed = new Set(wordsIn(question));
        const shown = new Set(wordsIn([found.reply.say, ...found.reply.lines.map(({ text }) => text)].join(' ')));
        if (!wordsIn(other).some((stem) => !typed.has(stem) && shown.has(stem))) continue;
        // what somebody once said about dinner is told only to who asks what was said
        if (found.reply.from === 'chats' && !/(?<!\p{L})(?:пис\p{L}+|написал\p{L}*|сказал\p{L}*|говорил\p{L}*|спрашивал\p{L}*|переписк\p{L}*|сообщени\p{L}*|wr[io]te|written|said|say|tell|told|text(?:ed)?|messages?|mention(?:ed)?|ask(?:ed)?)(?!\p{L})/iu.test(question) && !(/^(?:что|как|what|how)(?!\p{L})/iu.test(question) && namesOne(question, at))) continue;
        if (ru.isCyrillic(question) && !ru.isCyrillic(found.reply.say)) { // "A story I tell: The canoe"
          const line = at.found.find(({ text }) => found.reply.kind === 'answer' && text === found.reply.say);
          if (line) return { ...found, reply: { ...found.reply, say: lineRu(line) } };
        }
      }
      if (ru.isCyrillic(other) === ru.isCyrillic(question)) return found;
      // asked in the other language: the same line, said in mine
      const { reply } = found;
      const line = at.found.find((entry) => entry.text.length > 3 && reply.say.includes(entry.text.slice(0, 40)));
      if (line) return { ...found, reply: { ...reply, say: phrase(line, ru.isCyrillic(question)) } };
    }
  }
  if (asked.reply.kind === 'held' && asked.reply.who) return searched(ru.isCyrillic(question) ? `Кто такой ${asked.reply.who}?` : `Who is ${asked.reply.who}?`, at);
  // something told, or a question of blame or worth, that nothing here answers: that, and who to write to
  if (asked.reply.kind !== 'unknown' && !onlyAWord(question, asked.reply)) return asked;
  const written = typedOut(question, at.people);
  const why = CANT_ANSWER[ru.isCyrillic(question) ? 'ru' : 'en'];
  // a letter to somebody who died is no everyday thing
  const to = about(question, at).person;
  const kin = [...written.matchAll(/\p{L}+/gu)].map(([word]) => kinOf(word)).filter((one) => one !== null);
  const theirs = kin.map((one) => them([one, ...kinWords(one)])); // made once, not for every line of a long life
  const lost = (to !== null && (marksOf(at.mine).gone.has(to) || lostBy(at.mine, to) === 'died')) || (kin.length > 0 && at.found.some(({ kind, text }) => OWN.has(kind) && theirs.some((one) => saysDied(text, one))));
  if (!lost && everydayTold(written, (words) => placeAsked(words).known.length > 0)) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why, rest: 'rest' in asked.reply ? asked.reply.rest : [], everyday: true } };
  if (!beyondData(written, asked.reply.kind === 'unknown' ? asked.reply.why : null)) return asked;
  // "I'm having a great day", «мне приснилась бабушка»: nothing is asked, and it can be kept
  const only = isTold(written, ru.isCyrillic(question));
  return { meant: question, matches: { kind: 'nothing' }, reply: { ...heavyDay(question, at, marksOf(at.mine), to), note: null, say: only ? TOLD_ME[ru.isCyrillic(question) ? 'ru' : 'en'] : why, ...(only ? { write: question.trim() } : {}) } };
}
/** "I don't know who I am without this job" and an old post with "without" in it; "I sleep on his side of the bed" and my hours of
 * sleep: something found that has one word of what I told, and answers nothing. */
function onlyAWord(question: string, reply: Reply): boolean {
  if (reply.kind === 'answer' && /^(?:My name is|Меня зовут) /u.test(reply.say)) return /(?<!\p{L})(?:forg[eo]t|forgotten|забы)/iu.test(question);
  if (reply.kind !== 'answer' || reply.sure) return false;
  if (reply.from === 'counted') return /(?<!\p{L})(?:his|her|him|their|them|его|е[её]|их|н[её]м|ней|них)(?!\p{L})/iu.test(question);
  if (!FROM_A_LINE.has(reply.from)) return false;
  const own = new Set(wordsIn(question));
  const said = new Set(wordsIn([reply.say, ...reply.lines.slice(0, 1).map(({ text }) => text)].join(' ')));
  const both = [...own].filter((stem) => said.has(stem));
  // a trip to the place I name, and the day I met the one I name, are what I told
  if ((reply.from === 'trips' && both.length) || /(?<!\p{L})(?:met|познаком\p{L}+)(?!\p{L})/iu.test(question)) return false;
  return own.size > 1 && both.length < 2;
}
const LATELY = 100; // days
/** Whether somebody of mine has died: marked so by me, or told so by a line of mine; `lately`: in the last three months. */
function someoneDied(at: LeadLife, lately = false): boolean {
  const gone = marksOf(at.mine).gone;
  return at.people.some(({ name, last }) => (gone.has(name) || lostBy(at.mine, name) === 'died') && (!lately || !!last && last >= addDays(at.today, -LATELY))) || (!lately && gone.size > 0);
}
/** What is said around a loss and no line of my life answers (loss.ts). */
async function inGrief(question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof searched>> | null> {
  const as = (reply: Reply) => ({ meant: question, matches: { kind: 'nothing' as const }, reply });
  const marks = marksOf(at.mine);
  if (wantsThem(question)) return as(someoneDied(at) ? helpWith(question, at, marks) : heavyDay(question, at, marks));
  const live = howToLive(question);
  if (live && (!live.without || /^(?:him|her|them|you|my\s.*|него|не[её]|них|тебя|мо\p{L}+\s.*)$/iu.test(live.without) || kinOf(live.without) || about(live.without, at).person)) return as(helpWith(question, at, marks));
  if (aroundFuneral(question) || (inFirstDays(question) && someoneDied(at, true))) {
    const them = about(question, at).person;
    const lost = them !== null && (marks.gone.has(them) || lostBy(at.mine, them) === 'died');
    return as({ ...heavyDay(question, at, marks, them), ...(lost ? { person: them } : {}) });
  }
  // "Leo moved out": never the line about the day we moved in. A son or a neighbor moves out too
  const who = movedOut(question);
  const them = who ? about(who, at).person : null;
  if (!them) return null;
  const together = mentions(at.found.filter(({ kind, text }) => OWN.has(kind) && LIVED_WITH.test(text)), { name: them, group: false }, at.mine).length > 0;
  return together ? as({ ...heavyDay(question, at, marks, them), write: question.trim() }) : null;
}
const LIVED_WITH = /(?<!\p{L})(?:moved in with|living with|live with|married|съехал\p{L}* с|живу с|живем с|живём с|замуж за|женил\p{L}* на)(?!\p{L})/iu;

/** "What was my last day at Lumen?", "When did I last change jobs?", «Когда я ушла с работы?»: the last day of it, or that I left. */
const LAST_DAY = /^\W*(?:what|when)\s+(?:was|is)\s+my\s+last\s+(?:work(?:ing)?\s+)?day\s+(?:at|of|in|with|on)\s+(?:the\s+)?(.{2,40}?)\W*$|^[^\p{L}]*когда\s+(?:у\s+меня\s+)?(?:был\s+)?(?:мой\s+)?последний\s+(?:рабочий\s+)?день\s+(?:в|на)\s+(.{2,40}?)[^\p{L}]*$/iu;
const LEFT_WORK = /^\W*(?:when\s+did\s+i\s+(?:(?:last|most\s+recently)\s+)?(?:change|switch|leave|quit|lose|stop\s+(?:working\s+)?(?:at|for)?|finish\s+at|get\s+fired\s+from|get\s+laid\s+off\s+from)\s+(?:my\s+)?(.{2,40}?)|where\s+did\s+i\s+(?:last\s+work|work\s+(?:last|before)))(?:\s+(?:last|most\s+recently))?\W*$|^[^\p{L}]*(?:когда\s+я\s+(?:последний\s+раз\s+)?(?:уш(?:ла|[её]л)|уволил(?:ась|ся)|сменила?|потеряла?|меняла?)\s+(?:с\s+|из\s+)?(.{2,40}?)|где\s+я\s+(?:последний\s+раз\s+)?работала?\s+(?:последний\s+раз|раньше))[^\p{L}]*$/iu;
/** The same without saying where: "When did I quit?", «Когда я уволилась?» */
const LEFT_IT = /^\W*when\s+did\s+i\s+(?:quit|resign|get\s+(?:fired|laid\s+off|sacked))\W*$|^[^\p{L}]*когда\s+я\s+уволил(?:ась|ся)[^\p{L}]*$/iu;
const ANY_WORK = /^(?:(?:my|the|a|this|that|last)\s+)*(?:jobs?|work|career|position|office|company)$|^(?:(?:мо\p{L}+|свою|эту|последн\p{L}+)\s+)*работ\p{L}+$/iu;
async function leftWork(question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof searched>> | null> {
  const day = LAST_DAY.exec(question);
  const left = day ?? LEFT_WORK.exec(question) ?? LEFT_IT.exec(question);
  if (!left) return null;
  const where = (left[1] ?? left[2] ?? '').replace(/^the\s+/iu, '').trim();
  const russian = ru.isCyrillic(question);
  const news = at.me?.news?.work;
  const newest = at.found.filter(({ kind, text }) => kind === 'LinkedIn' && /^Started\b/u.test(text)).at(-1)?.text ?? '';
  const its = (text: string) => casefold(text).includes(casefold(where));
  if (news && (!news.at || /chang|switch|смен|менял/iu.test(question)) && (!where || ANY_WORK.test(where) || its(news.text) || its(newest))) {
    return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'answer', say: phrase({ kind: 'my note', day: news.day, text: news.text } as Entry, russian), from: 'mine', lines: [], rest: [], sure: true } };
  }
  // "Last day at Lumen", as I wrote it
  const wrote = day && at.found.filter(({ kind, text, day: on }) => OWN.has(kind) && on.length === 10 && on <= at.today && !undone(text) && (ANY_WORK.test(where) ? /(?<!\p{L})last day (?:at|of) (?:work|the office|my job)|последний (?:рабочий )?день на работе/iu.test(text) : /(?<!\p{L})last (?:work(?:ing)? )?day(?!s)(?!\p{L})|последний (?:рабочий )?день/iu.test(text) && its(text))).sort((a, b) => (a.day < b.day ? 1 : -1))[0];
  if (wrote) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'answer', say: phrase(wrote, russian), from: 'mine', lines: [], rest: [], sure: true } };
  if (!day || russian) return null;
  // LinkedIn may know the month I left; never the line about the first day there
  const known = await answerTo(ANY_WORK.test(where) ? 'When did I leave my job?' : `When did I leave ${where}?`, at);
  return known.reply.kind === 'answer' && !/first day/iu.test(known.reply.say) ? known : { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: 'My last day there isn’t written here.', rest: [], sure: true } };
}

/** "Show me something good about Leo", "Kind words from Mom", «Что хорошего мне писала Аня?»: whom. */
const GOOD_OF = /^\W*(?:(?:please|can you)\s+)?(?:(?:tell|show|read|give|find)\s+me\s+)?(?:something|anything|some|the|what|any|all)?\s*(?:(?:good|nice|kind|sweet|warm|loving|lovely|happy)\s+(?:thing|word|message|text|line)?s?)\s*(?:(?:about|from|of|by)\s+(.{2,40}?)|(?:that\s+)?(?:did\s+|has\s+)?(.{2,40}?)\s+(?:wrote|said|sent|write|say|send|written|told)(?:\s+(?:to\s+)?me)?)\W*$|^[^\p{L}]*(?:(?:покажи|расскажи|прочитай|найди)\s+)?(?:мне\s+)?(?:что-?(?:то|нибудь)?\s+)?(?:хорош\p{L}+|добр\p{L}+|тепл\p{L}+|тёпл\p{L}+|приятн\p{L}+|ласков\p{L}+)\s*(?:слов\p{L}*|сообщени\p{L}*)?\s*(?:(?:о|об|про|от)\s+(.{2,40}?)|(?:мне\s+)?(?:писал[аи]?|говорил[аи]?)\s+(?:мне\s+)?(.{2,40}?))[^\p{L}]*$/iu;
async function goodOf(question: string, at: LeadLife): Promise<Awaited<ReturnType<typeof searched>> | null> {
  const who = GOOD_OF.exec(question)?.slice(1).find(Boolean);
  const them = who ? about(who, at).person : null;
  if (!them || !at.people.some(({ name, group, messages }) => name === them && !group && messages > 0)) return null;
  const russian = ru.isCyrillic(question);
  if (maybeParted(at, them)) return null;
  const loved = await answerTo(russian ? `${ru.personRu(them)} меня любит?` : `Does ${them} love me?`, at);
  if (loved.reply.kind === 'answer' && loved.reply.lines.length) return loved;
  const wrote = await answerTo(russian ? `Что мне писал ${ru.personRu(them)}?` : `What did ${them} write to me?`, at);
  return wrote.reply.kind === 'answer' ? wrote : null;
}

async function searched(question: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  // words that may mean I'm in danger are read as typed, with nothing put in and nothing taken out
  if (danger(question)) return { meant: question, matches: { kind: 'nothing' }, reply: helpWith(question, at, marksOf(at.mine)) };
  // "And in 2024?", "and to Anna?": the question before, about that
  const whole = before ? goesOnFrom(question, before, at.today, (text) => about(text, at)) : null;
  if (whole) return foundFirst(whole, at);
  const sees = await seeingTheLost(question, at, before);
  if (sees) return { meant: question, matches: { kind: 'nothing' }, reply: sees };
  // a place by the name I gave it on my list
  const placed = at.placed?.(question) ?? question;
  if (placed !== question) return searched(placed, at, before);
  const chat = theirChat(question);
  if (chat && chat.asked !== question && about(chat.who, at).person) return searched(chat.asked, at, before);
  const grief = await inGrief(question, at);
  if (grief) return grief;
  const told = await toldTheyDied(question, at);
  if (told) return told;
  // "I'm moving on" can be a sad sentence. The day I moved in with somebody is no answer to it
  if (movesOn(question)) return { meant: question, matches: { kind: 'nothing' }, reply: heavyDay(question, at, marksOf(at.mine)) };
  const left = partsFrom(question) && !letGo(question, at.people, at.mine) ? about(question, at).person : null;
  if (left) return { meant: question, matches: { kind: 'nothing' }, reply: heavyDay(question, at, marksOf(at.mine), left) };
  const heavy = toldHeavy(question, (word) => !!kinOf(word) || about(word, at).person !== null);
  // "Life is hard without Dad" about someone who has died gets what "I miss Dad" gets
  const without = heavy?.who && (await lostNow(heavy.who, question, at)) ? heavy.who : null;
  if (heavy && !without) {
    const own = leadAtOnce(question, at, marksOf(at.mine)) ?? aboutDark(question, at, marksOf(at.mine));
    return { meant: question, matches: { kind: 'nothing' }, reply: own?.kind === 'held' || own?.kind === 'help' ? own : heavyDay(question, at, marksOf(at.mine), heavy.who && about(heavy.who, at).person) };
  }
  const reach = reaching(question);
  if (reach) {
    // every word of it names them: "Message from Anna" and "Phone calls with Mom" look for something
    const { person } = reach.who.split(' ').every((word) => kinOf(word) || about(word, at).person) ? about(reach.who, at) : { person: null };
    const gone = person || kinOf(reach.who) ? await lostNow(reach.who, question, at) : false;
    const theirs = person && gone ? await stillHere(person, ru.isCyrillic(question), at) : null;
    if (theirs) return { meant: question, matches: { kind: 'nothing' }, reply: theirs };
    if (person && !gone) return { meant: question, matches: { kind: 'nothing' }, reply: theirPage(person, reach.how, at, ru.isCyrillic(question)) };
    if (!person && !gone && kinOf(reach.who)) return { meant: question, matches: { kind: 'nothing' }, reply: nobodyHere(reach.who, ru.isCyrillic(question)) };
  }
  const day = theirDay(question);
  const missed = without ?? I_MISS.exec(question)?.[1] ?? (day && !SOMEBODY.test(day) && (await lostNow(day, question, at)) ? day : undefined);
  if (missed) {
    // someone I miss: what they get when I type only their name, their own kind words
    if (SOMEBODY.test(missed)) return { meant: question, matches: { kind: 'nothing' }, reply: heavyDay(question, at, marksOf(at.mine)) };
    // someone a line of mine says has died: that line, and people who are here. A chat with the same first name can be a living
    // namesake's, so nobody of that name is offered and nothing of theirs is quoted, unless the line is surely about them
    const lost = await diedSaid(missed, question, at);
    const them = about(missed, at).person;
    const past = lost?.reply.kind === 'answer' ? lost.reply.say : null;
    if (past && !(them && maybeGone(at.mine, them))) return { meant: question, matches: { kind: 'nothing' }, reply: { ...heavyDay(question, at, marksOf(at.mine), them), past } };
    if (!past && them && maybeParted(at, them)) return { meant: question, matches: { kind: 'nothing' }, reply: heavyDay(question, at, marksOf(at.mine), them) };
    const one = await answerTo(missed, at);
    if (one.reply.kind === 'held') return past ? { ...one, reply: { ...one.reply, past } } : one;
  }
  const dies = WHEN_DIES.exec(typedOut(question, at.people));
  const dying = dies?.[1] ?? dies?.[2] ?? dies?.[3];
  if (dying) {
    // nobody can know when someone will die: that, and their own kind words
    const one = await answerTo(dying, at);
    if (one.reply.kind === 'held') return { ...one, reply: { ...one.reply, past: ru.isCyrillic(question) ? 'Этого никто не может знать.' : 'Nobody can know that.' } };
  }
  const happened = HAPPENED.exec(question)?.slice(1).find(Boolean);
  const over = happened ? await diedSaid(happened, question, at) : null;
  if (over) return over;
  // a full name nobody in my chats has: my own line that names them, and not the chat of someone else with that first name
  const full = FULL_NAME.exec(question)?.[1];
  if (full && !at.people.some(({ name }) => name.includes(full)) && !at.found.some(({ kind, text }) => kind === 'chat' && text.startsWith(full))) {
    const line = at.found.filter(({ kind, text }) => OWN.has(kind) && text.includes(full)).pop();
    if (line) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'answer', say: phrase(line, ru.isCyrillic(question)), from: 'mine', lines: [], rest: [], sure: true } };
  }
  const when = await whenNotWhy(question, at);
  if (when) return when;
  const work = await leftWork(question, at);
  if (work) return work;
  const good = await goodOf(question, at);
  if (good) return good;
  const more = MORE.test(question) ? moreOf(question, at, before) : null;
  if (typeof more === 'string') return searched(more, at);
  if (more) return { meant: question, matches: { kind: 'nothing' }, reply: more };
  if (APP_LOVES.test(question)) {
    // an app can't, and who can is in my messages
    const [who, russian] = [await answerTo(ru.isCyrillic(question) ? 'Кто меня любит?' : 'Who loves me?', at), ru.isCyrillic(question)];
    const can = russian ? 'Selfkeeper это приложение, а приложения любить не умеют.' : 'Selfkeeper is an app, and an app can’t love.';
    return { ...who, reply: who.reply.kind === 'answer' && who.reply.sure ? { ...who.reply, say: `${can} ${who.reply.say}` } : { kind: 'answer', say: can, from: 'app', lines: [], rest: [], sure: true } };
  }
  const rang = await aboutCalls(question, at);
  if (rang) return rang;
  const lost = await aboutTheLost(question, at);
  if (lost) return { meant: question, matches: { kind: 'nothing' }, reply: lost };
  // a question that asks for a person: who I live with, who was there, who calls me sweetheart
  const typed = typedOut(question, at.people);
  const same = sameWho(typed);
  if (same) return searched(same, at);
  const finds: Finds = { who: (words) => about(words, at).person, places: (words) => placeAsked(words).known, hide: careHidden(marksOf(at.mine), question, at.today) };
  const somebody = aboutWho(typed, at, marksOf(at.mine), finds);
  if (somebody) return { meant: question, matches: { kind: 'nothing' }, reply: somebody };
  let asked = await answerTo(question, at, before);
  if (WHO_IS_THEY.test(typed)) {
    const { person } = about(typed, at);
    const met = person && at.months ? howWeMet({ months: at.months }, { name: person, group: false, short: shortName({ name: person, group: false }, at.people) }, at.mine) : null;
    if (person) asked = { ...asked, reply: howWeBegan(typed, asked.reply, person, at, marksOf(at.mine), finds, met) };
  }
  if (asked.reply.kind === 'unknown' || (asked.reply.kind === 'answer' && !asked.reply.sure)) {
    const love = maybeLove(typed, at, marksOf(at.mine), finds);
    if (love) return { meant: question, matches: { kind: 'nothing' }, reply: love };
  }
  // "What did I do in December?" with nothing from the last one: that, and the last December that has something
  if (asked.reply.kind === 'unknown' && asked.reply.otherTime) {
    const had = withYear(question, at, (q) => namesIn(q, at), true);
    const then = had === question ? null : await answerTo(had, at);
    if (then?.reply.kind === 'answer') asked = { ...then, reply: { ...then.reply, say: `${asked.reply.why} ${then.reply.say}` } };
  }
  // "When was I at the exhibition?" on the day of the plan, or before it: what was before, or that it is planned
  const plan = toldPlan(asked.reply, at);
  if (plan) {
    // "What happened this year?" isn't about the plan it found
    const its = new Set(wordsIn(plan.text));
    // "How is Stosh?" isn't answered by a party at his place
    const them = /^\W*(?:how(?:['’]?s| is| are)|who(?:['’]?s| is| are| was)|кто|как (?:там|дела у|поживает))\s+(\p{L}[\p{L}'’-]+)\W*$/iu.exec(question)?.[1].toLowerCase();
    const other = (them !== undefined && !ru.COMMON.has(them) && !ru.ORDINARY.has(them)) || !wordsIn(question).some((word) => its.has(word));
    const before = other || PAST.test(question) ? await answerTo(question, beforeNow(at)) : null;
    asked = before && (other || (before.reply.kind === 'answer' && !before.reply.otherTime)) ? before : { ...asked, matches: { kind: 'nothing' }, reply: stillPlanned(plan, at.today, ru.isCyrillic(question)) };
  }
  // "Will I go to Lisbon with Grandpa?" about someone who has died: never that it hasn't happened yet
  if (asked.reply.kind === 'unknown' && Object.values(NOT_YET).includes(asked.reply.why)) {
    const { person } = about(asked.meant, at);
    const still = person && (marksOf(at.mine).gone.has(person) || maybeGone(at.mine, person)) ? await stillHere(person, ru.isCyrillic(question), at) : null;
    if (still) return { ...asked, matches: { kind: 'nothing' }, reply: still };
  }
  const found = beganElse(asked.meant, asked.reply) ? { ...asked, reply: { kind: 'unknown' as const, why: 'Nothing here says so.', rest: [] } } : asked;
  // "Who is my husband?" when I haven't said so: that, and not "Nothing here says so"
  // a line that only has the word "husband" in it, a neighbor's, is no answer either
  const line = found.reply.kind === 'answer' && !found.reply.sure && FROM_A_LINE.has(found.reply.from);
  // nor is a line that only has the word "love" in it one to "Does Dad love me?"
  const love = line && whoseWords(question, (name) => about(name, at).person)?.felt === true;
  const guessed = line && (love || WHO_IS_MY.test(question));
  // a chat called "Omar (not my cousin)" isn't the one either
  const notMine = WHO_IS_MY.test(question) && /\((?:not my|не мо[йя]) /iu.test(found.reply.kind === 'unknown' ? found.reply.why : about(question, at).person ?? '');
  const nothing = notMine || (found.reply.kind === 'unknown' && NOTHING.test(found.reply.why));
  // "who was my boyfriend before Leo" is not Leo
  const another = /(?<!\p{L})(?:before|after|between|до|перед|после|раньше)(?!\p{L})/iu.test(question);
  if (another && WHO_IS_MY.test(question) && found.reply.kind === 'answer' && COUNTS_CHAT_IN.test(found.reply.say)) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [], sure: true } };
  // nobody's page says who my husband is, but a line of mine does: "my husband Leo"
  const [role] = (guessed || nothing) && WHO_IS_MY.test(question) && !another ? rolesAsked(question, at.mine) : [];
  const theirs = role && !role.names.length ? whoIsMy(role.role, at, OWN, careHidden(marksOf(at.mine), question, at.today)) : null;
  if (theirs) return answerTo(ru.isCyrillic(question) ? `Кто такой ${theirs}?` : `Who is ${theirs}?`, at);
  // my family by my own lines, and no line that only has "father" in it
  const card = found.reply.kind === 'answer' && COUNTS_CHAT_IN.test(found.reply.say);
  const family = nothing || (found.reply.kind === 'answer' && !card && FROM_A_LINE.has(found.reply.from)) ? kinAsked(question) : null;
  if (family) {
    const hidden = careHidden(marksOf(at.mine), question, at.today);
    // an uncle or a cousin is told by the first name alone, and that is somebody else's too
    const known = family.kins.filter((kin) => !/^(?:uncle|aunt|cousin|nephew|niece)$/u.test(kin)).map((kin) => whoIsMy(kin, at, OWN, hidden)).find((name) => name !== null);
    const its = known ? null : byMyFamily(question, at, marksOf(at.mine));
    if (known) return answerTo(ru.isCyrillic(question) ? `Кто такой ${known}?` : `Who is ${known}?`, at);
    if (its && (its.kind === 'answer' || !(guessed || nothing) || !unnamed(found.meant, at.mine, namesOne(question, at) || saidWho(question)))) return { meant: question, matches: { kind: 'nothing' }, reply: its };
  }
  const why = (guessed || nothing) && !tells(question) ? unnamed(found.meant, at.mine, namesOne(question, at) || saidWho(question)) : null;
  const away = (nothing || love) && !why ? await notHere(question, at) : null;
  if (away) return { ...found, reply: away };
  if (love && !why) return { meant: question, matches: { kind: 'nothing' }, reply: { kind: 'unknown', why: ru.isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true } };
  const first = why ? { ...found, reply: { kind: 'unknown' as const, why, rest: [], sure: true as const } } : found;
  // nothing says whether it will, or only a line that is near it: how it went before, from the pages about what is ahead of me. A move I wrote
  // down a day for comes first
  const odds = first.reply.kind === 'unknown' || (first.reply.kind === 'answer' && !first.reply.sure) ? foretold(first.meant, at) : null;
  if (odds) {
    const day = asksMove(first.meant) ? toldPlan((await answerTo('Am I moving?', at)).reply, at) : null;
    return { ...first, matches: { kind: 'nothing' }, reply: day ? stillPlanned(day, at.today, ru.isCyrillic(question)) : odds };
  }
  // "my mom died", "I got fired" aren't questions: "Nothing here says so", somebody's old line about it or a job from LinkedIn is no answer to that
  if (!hardNews(question) || (first.reply.kind === 'answer' && first.reply.from !== 'chats' && first.reply.from !== 'work') || first.reply.kind === 'help' || first.reply.kind === 'held') return first;
  return { meant: question, matches: { kind: 'nothing' }, reply: { ...heavyDay(question, at, marksOf(at.mine), about(question, at).person), write: question.trim() } };
}

/** The words of somebody's card. */
const COUNTS_CHAT_IN = /We have written [\d,]+ messages|I have written [\d,]+ messages|написали друг другу/u;
const WHO_IS_THEY = /^(?:(?:so|and|but|well|ok|okay|hey|please) )*(?:who(?:'s|’s| is|s)|tell me about) [^?]+\?*$/iu;

/** "I'm nervous about my new job" gets how it went last time, when there was one. */
function howItBegan(said: string, at: LeadLife, marks: Marks): Reply | null {
  const asked = begins(said);
  const reply = asked ? aboutAgain(asked, at, marks) : null;
  return reply?.kind === 'answer' ? reply : null;
}

const FRIENDS = /(?<!\p{L})(?:best|closest|close|good)\s+(?:friends?|people)(?!\p{L})|(?<!\p{L})(?:лучш|близк|хорош)\p{L}+\s+(?:друз|друг|подруг|люд)\p{L}*/iu;
/** "Whose birthday is next?" looks for somebody to think of; "Whose birthday is in February?" asks what is so. */
const NEXT_BIRTHDAYS = /(?<!\p{L})(?:next|upcoming|coming|soon)(?!\p{L}).*(?:birthday|b-?day)|(?:birthday|b-?day).*(?<!\p{L})(?:next|upcoming|coming|soon)(?!\p{L})|(?:ближайш|следующ|скоро).*рожд|рожд.*(?:скоро|ближайш|следующ)/iu;
/** My life without the dates ahead of someone whose last words with me were a quarrel: "six years since I met Paul". One I ask about by name stays. */
function unlessAsked(at: LeadLife, question: string): LeadLife {
  const { coming, parted } = at;
  if (!coming || !parted) return at;
  const gone = (name: string) => parted(name) && about(question, at).person !== name;
  return { ...at, coming: (from, until) => withoutParted(coming(from, until), at.people, gone) };
}
async function answerTo(question: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  const marks = { ...marksOf(at.mine), cut: at.cut, died: at.died, grim: grimIn(at), missing: (russian: boolean) => elsewhere(at, russian) };
  // a friend whose last words with me were a quarrel (lastwords.ts) is no best friend, however many messages we have; and the next
  // birthdays leave them out, and so do the dates ahead, unless the question names them
  const parted = () => at.people.filter(({ name, group }) => !group && at.parted?.(name)).map(({ name }) => name);
  if (FRIENDS.test(question)) marks.gone = new Map([...marks.gone, ...parted().map((name): [string, string] => [name, name])]);
  if (NEXT_BIRTHDAYS.test(question)) marks.maybe = new Set([...(marks.maybe ?? []), ...parted()]);
  at = unlessAsked(at, question);
  const whom = (who: string) => (about(who, at).person ? who : null);
  const lived = at.homes?.size && at.countryOf ? [...new Set(homeRuns(at.homes).map(({ place }) => place))] : [];
  const back = (town: string, is: (place: string) => boolean) => {
    const left = homeRuns(at.homes ?? new Map()).findLast(({ place }) => place === town)?.until ?? '';
    return trips(at).some(({ start, places, country }) => start.slice(0, 7) > left && (places.some(is) || is(country)));
  };
  const out = livedThere(byMyHomes(howAreThey(inFull(typedOut(question, at.people)), (who) => about(who, at).person), at.homes && at.countryOf ? homeRuns(at.homes) : [], at.countryOf ?? (() => '')), lived, at.countryOf ?? (() => ''), back);
  const asked = sameWords(goingOn(asLast(inOrder(out, whom)), before ? yearToCome(before, at) : null), at.today, whom);
  const plain = before ? asked : onMine(asked, () => about(asked, at).person);
  const typed = newsOf(achieved(direct(withYear(lastMonth(plain, at.today), at, (q) => namesIn(q, at))), at), at, marks);
  const meant = asMeant(before ? pointing(typed, about(before, at)) : typed, at.people, at.mine);
  const person = () => about(meant, at).person;
  const ahead = () => {
    const said = aboutFuture(meant, at, marks, person, (soon) => sameTime(soon, ru.isCyrillic(meant), at, marks));
    // nothing is known about New Year's Eve: what it was like before
    const before = said?.kind === 'unknown' ? aboutDayToCome(meant, at, marks, person, true) : null;
    return before?.kind === 'answer' ? before : said;
  };
  const aged = AGE_ASKED.test(meant) ? await ageWhen(meant, at, marks, myBirthYear(at), async () => lead(await answer(at.found, meant, undefined, Infinity, 30, at.today, marks), meant, at, marks)) : null;
  if (aged) return { meant, matches: { kind: 'nothing' }, reply: aged };
  if (asksForecast(meant, at.today)) await at.pages?.reckon();
  // the note is called what I typed, not by the names in my chats
  const reply = whatTime(question, at) ?? aboutOldest(question, at, marks) ?? fromApp(question, at) ?? aboutMyMessages(question, at) ?? aboutContinents(question, at, marks, at.countries) ?? aboutTwoThings(question, at) ?? aboutMostPhotos(question, at) ?? aboutWatchedMost(question, at) ?? aboutTripTimes(question, at, marks) ?? aboutDivorce(question, at, marks) ?? howIsKin(question, at, marks) ?? howIsMember(question, at, marks) ?? byWhat(question, at, marks) ?? aboutMoodDay(question, at, marks) ?? aboutLived(question, at) ?? aboutChildhood(question, at) ?? aboutTopic(question, at, marks, person) ?? aboutMyLanguages(question, at) ?? beenThere(question, at, marks) ?? daysOld(meant, at, marks, person) ?? leadAtOnce(meant, at, marks) ?? writtenDown(question, at.found, marks, at.today) ?? ofTheApp(question, at, marks) ?? aboutMyPages(meant, at, () => aboutPlans(meant, at, marks, person) ?? aboutSelf(meant, at, marks, person)) ?? (TOGETHER.test(meant) ? aboutHowLong(HOW_LONG_WE[+ru.isCyrillic(meant)], HOW_LONG_WE[+ru.isCyrillic(meant)], at, marks) : null) ?? aboutWords(meant, at, marks, (name) => about(name, at).person) ?? aboutFirstLast(meant, at, marks, person, typed) ?? aboutAiChats(meant, at, marks) ?? aboutFirstWritten(meant, at, marks, person) ?? aboutLatest(meant, at, marks) ?? aboutSearches(meant, at, marks) ?? aboutLately(meant, at, marks) ?? aboutWorkedMost(meant, at, marks) ?? aboutHours(meant, at, marks) ?? (/^\W*how long since/iu.test(question) ? null : aboutMyJobs(meant, at, marks)) ?? byTitle(meant, at, marks) ?? aboutWorkThen(meant, at, marks) ?? aboutJobStart(meant, at, marks) ?? aboutMyCountries(meant, at.countries) ?? aboutMyCountries(question, at.countries) ?? homeNow(meant, at) ?? talkedLast(meant, at) ?? myPeople(meant, at) ?? myPeriod(meant, at) ?? aboutHowLong(plain, meant, at, marks) ?? comingWith(meant, at, marks, person) ?? hadBirthday(meant, at, person, (name) => marks.gone.has(name) || outOfTouch(marks, name) || maybeGone(at.mine, name)) ?? aboutOccasions(meant, at, person) ?? aboutGifts(meant, at, marks, person) ?? aboutBirthday(meant, at, marks, person) ?? aboutAgain(meant, at, marks) ?? howItBegan(meant, at, marks) ?? aboutThread(meant, at, marks) ?? aboutTogether(meant, at, marks, person) ?? aboutPlans(meant, at, marks, person) ?? aboutSelf(meant, at, marks, person) ?? onlyMine(meant, at, marks) ?? aboutDark(meant, at, marks) ?? (person() ? null : whoIsHe(meant)) ?? aboutUsual(meant, at, marks) ?? reminder(question, at.today) ?? aboutSurprises(meant, at) ?? whatChanged(meant, at, marks) ?? ageOnTrip(meant, at, marks, person) ?? theirAge(meant, at, marks, person) ?? ageFromBirth(meant, at, marks, person) ?? aboutDayToCome(meant, at, marks, person) ?? ahead() ?? untilThat(meant, at) ?? nextTrip(meant, at, marks) ?? onTrip(meant, at, marks, person) ?? daysOver(meant, at) ?? aboutDay(meant, at, marks, person);
  if (reply?.kind === 'answer' && reply.ruled) return { meant, matches: { kind: 'nothing' }, reply };
  if (reply) return { meant, matches: { kind: 'nothing' }, reply: withHoliday(meant, reply, at.found, (entry) => phrase(entry, ru.isCyrillic(meant)), (entry) => !inCare(at.mine, entry.day) && !careHidden(marks, meant, at.today)?.(entry)) };
  const matches = await answer(at.found, meant, undefined, Infinity, 30, at.today, marks);
  const said_ = lead(matches, meant, at, marks);
  const first = (notMine(meant, said_, at) ? null : ageThen(meant, said_, at)) ?? noneAhead(meant, said_, at) ?? saysNoPlace(meant, said_, at.people.map(({ name }) => name)) ?? notMyAddress(meant, said_) ?? notMyWedding(meant, said_) ?? tripsThere(meant, withHome(said_, at.countries));
  const whole = await wholeTold(meant, first, at, marks) ?? (await thatTime(meant, first, at, marks));
  if (whole) return { meant, matches, reply: whole };
  const day = thatDay(meant, at, marks);
  const missing = day ? null : notMine(meant, first, at);
  if (missing) return { meant, matches: { kind: 'nothing' }, reply: missing };
  if (!day || first.kind === 'help' || first.kind === 'held' || (first.kind === 'answer' ? WHOLE.has(first.from) : first.kind === 'unknown' && first.sure)) return { meant, matches, reply: first };
  const saidOn = (say: string) => day.days.find((one) => saysDay(say, one));
  const on = first.kind === 'answer' ? saidOn(first.say) : undefined;
  if (first.kind === 'answer' && on) return { meant, matches, reply: { ...first, day: on } };
  // "What did I eat on May 9, 2021?": only that day's lines can say it
  const of = (pairs: Pair[]) => pairs.filter((pair) => day.days.some((one) => pair.day === one || pair.wrote === one));
  const few: LeadLife = { ...at, found: [...day.lines, ...at.found.filter(({ kind }) => kind === 'person')], pairs: of(at.pairs), theirs: of(at.theirs ?? at.pairs), toThem: () => of(at.toThem?.() ?? []) };
  const then = await answer(few.found, day.rest, undefined, Infinity, 30, at.today, marks);
  const said = lead(then, day.rest, few, marks);
  const then_ = said.kind === 'answer' ? saidOn(said.say) : undefined;
  if (said.kind === 'answer' && then_) return { meant, matches: then, reply: { ...said, day: then_ } };
  return { meant, matches: { kind: 'nothing' }, reply: notThatDay(day, matches.kind === 'nothing' ? [] : [...matches.top], at, ru.isCyrillic(meant)) };
}

const AGE_ASKED = /\b(?:how old|what age|my age)\b|(?<!\p{L})(?:сколько|каком возрасте)(?!\p{L}).*(?<!\p{L})(?:лет|мне|возрасте)(?!\p{L})/iu;
/** "When did we get together?" is told by how long we have been together. */
const TOGETHER = /^\s*when\s+did\s+we\s+(?:first\s+)?(?:get\s+together|start\s+dating|become\s+a\s+couple)[\s?.!]*$|^\s*когда\s+мы\s+(?:начали\s+встречаться|стали\s+парой|сошлись)[\s?.!]*$/iu;
const HOW_LONG_WE = ['How long have we been together?', 'Сколько мы вместе?'];

/** "When is the dentist?" asks for a day to come. When all that is found is over, the answer says so first. */
const WHEN_IS = /^\s*when(?:['’]?s|\s+is|\s+are)\s+(?:my|our|the)\s+(?:next\s+)?\p{L}|^\s*when\s+(?:am\s+i|are\s+we|do\s+(?:i|we))\s+(?:go|going|due|have|move|moving|leave|leaving|fly|flying|travel(?:l?ing)?|see|seeing|meet|meeting|visit(?:ing)?|return(?:ing)?|coming|get|getting|starting)\b|^\s*когда\s+(?:у\s+меня\s+|мо[йяеё]\s+|мне\s+)?(?:следующ\p{L}+\s+)?(?!я\s|мы\s|\p{L}{2,}(?:лись|лась|лся|[аиеуыоя]ли)[\s?.!]*$)\p{L}+[\s?.!]*$|^\s*когда\s+(?:я|мы)\s+(?:переезжа|уезжа|улета|лет[ия]|лечу|ед[уе]|выхо[жд]|встреча)\p{L}*(?!\p{L})/iu;
const FROM_A_LINE = new Set(['calendar', 'note', 'diary', 'post', 'mine', 'trips', 'chats', 'photos', 'data']);
const A_DATE = /(?<!\p{L})(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*\.? (\d{1,2})(?!\d)|(?<!\d)(\d{1,2})(?:st|nd|rd|th)? (?:of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|январ|феврал|март|апрел|ма[яй]|июн|июл|август|сентябр|октябр|ноябр|декабр)/giu;
const MONTHS_IN = ['jan|январ', 'feb|феврал', 'mar|март', 'apr|апрел', 'may|ма[яй]', 'jun|июн', 'jul|июл', 'aug|август', 'sep|сентябр', 'oct|октябр', 'nov|ноябр', 'dec|декабр'].map((one) => new RegExp(`^(?:${one})`, 'iu'));
/** Whether a line names a day still ahead: "Meeting with the bank on January 7", written in December. */
const saysAhead = ({ day, text }: Entry, today: string): boolean => day.length === 10 && [...text.matchAll(A_DATE)].some(([, m, d, d2, m2]) => {
  const date = `${String(MONTHS_IN.findIndex((one) => one.test(m ?? m2)) + 1).padStart(2, '0')}-${(d ?? d2).padStart(2, '0')}`;
  return `${Number(day.slice(0, 4)) + (date < day.slice(5) ? 1 : 0)}-${date}` >= today;
});
function noneAhead(question: string, reply: Reply, at: LeadLife): Reply | null {
  if (reply.kind !== 'answer' || reply.sure || reply.otherTime || !FROM_A_LINE.has(reply.from) || !WHEN_IS.test(question) || /birthday|anniversar|рожден|годовщин/iu.test(question)) return null;
  if (!reply.lines.length && !/\b\d{4}\b/u.test(reply.say)) return null;
  if (reply.lines.some((line) => line.day >= at.today || (reply.say.includes(line.text) && saysAhead(line, at.today))) || (reply.say.match(/\b\d{4}\b/gu) ?? []).some((year) => year > at.today.slice(0, 4))) return null;
  const russian = ru.isCyrillic(question);
  // a line of a chat, or a trip that is over, says no day of it
  if (reply.from === 'chats' || reply.from === 'trips') return { kind: 'unknown', why: russian ? 'Впереди такой даты здесь нет.' : 'I have no date ahead for it here.', rest: [...reply.lines, ...reply.rest], sure: true };
  return { ...reply, say: `${russian ? 'Впереди такой даты здесь нет.' : 'I have no date ahead for it here.'} ${reply.say}` };
}

/** Answers that are counted, guessed or about the app: they say themselves what time they are of. */
const WHOLE = new Set(['counted', 'guess', 'app']);
