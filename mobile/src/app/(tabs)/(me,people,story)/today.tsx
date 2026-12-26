// Today: what else this date has, behind the row "Today" on Me (the memory and my line about the day are on Me itself).
// The date, what is next in my calendar and last night (when I turned those on), around New Year the year that is
// ending, someone to write to and one question for me, a birthday or a plan in the next two weeks, and this day in every
// other year. Each part only when it has something. On the dates of someone I marked gone the page is quiet: only them,
// under the date.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { fileNotes } from '../../../core/about.ts';
import { lastNight, nextPlans } from '../../../core/phone.ts';
import { comesUp } from '../../../core/comesup.ts';
import type { Mine } from '../../../core/mine.ts';
import { askLife, cardToday } from '../../../core/questions.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { anyoneGone, marksOf, memoryWords, quietDays, weekInOtherYears, yearLines } from '../../../core/thisday.ts';
import { dateLabel, greeting, upcoming, type Coming } from '../../../core/today.ts';
import { myMessages } from '../../../core/said.ts';
import { yearEnd } from '../../../core/yearend.ts';
import { useWaitingThings } from '../../../ui/ahead/waiting';
import { goTo } from '../../../ui/go';
import { Label, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useBegun } from '../../../ui/questions/typing';
import { Loading } from '../../../ui/start';
import { ComingUp } from '../../../ui/today/ComingUp';
import { datesOf, nearDates } from '../../../ui/today/dates';
import { Link } from '../../../ui/today/Memory';
import { Next } from '../../../ui/today/Next';
import { Quiet } from '../../../ui/today/Quiet';
import { Rows } from '../../../ui/today/Rows';
import { ThisDay } from '../../../ui/today/ThisDay';
import { Week } from '../../../ui/today/Week';
import { YearEnd } from '../../../ui/today/YearEnd';
import { useNow } from '../../../ui/useNow';
import { clock } from '../../../ui/usePhone';

export default function Today() {
  const { life, files, ends: chats, notes, mine, today, source, photos, phone, opens } = useLife();
  const sample = source === 'sample';
  const time = useNow();
  const hour = new Date(time).getHours();

  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  // Who is gone or quiet and which years and months I handle with care, as one string, and the same with my lines about
  // other days, so only a change to those sets the slow parts off again.
  const marksKey = marksOf(mine);
  const marks = useMemo(() => JSON.parse(marksKey) as Mine, [marksKey]);
  const wordsKey = memoryWords(mine, today);
  const words = useMemo(() => JSON.parse(wordsKey) as Mine, [wordsKey]);
  // the birthdays read every line: a moment after Today shows, unless Me worked them out already
  const [later, setLater] = useState<{ for: string; dates: Coming[] } | null>(null);
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => setLater({ for: today, dates: datesOf(life, today, files) }), 50);
    return () => clearTimeout(wait);
  }, [life, today, files]);
  const ready = later?.for === today ? later : null;
  const ending = useMemo(() => (life ? yearEnd(life, files, marks, today, (id) => photos.get(id)) : null), [life, files, marks, today, photos]);
  const remembers = comesUp(marks, 'memories');
  const years = useMemo(() => (life && ready && remembers ? yearLines(life, today, placeOf, files.replies, words) : []), [life, ready, remembers, today, placeOf, files, words]);
  const week = useMemo(() => (life && ready && remembers ? weekInOtherYears(life, today, placeOf, files.replies, words) : []), [life, ready, remembers, today, placeOf, files, words]);

  const soon = useMemo(() => (life && ready && comesUp(marks, 'dates') ? upcoming(life, today, 2, myMessages(files), files.me, nearDates(life, today, files), marks) : []), [life, today, files, ready, marks]);
  // the one People names today, by the same careful rule (core/silence.ts)
  const lost = useWaitingThings()?.find(({ key }) => key === 'write') ?? null;
  const quiet = useMemo(() => (life && ready ? quietDays(life, today, marks, files.replies, ready.dates, chats) : []), [life, today, marks, files, ready, chats]);
  const asks = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  const begun = useBegun();
  const card = useMemo(() => (comesUp(mine, 'questions') ? cardToday(asks, mine, today, opens, begun) : null), [asks, mine, today, opens, begun]);
  // with someone marked gone, the page waits for the birthdays, so a quiet day never shows the ordinary page first
  const waiting = !ready && anyoneGone(marks);
  const next = useMemo(() => (sample ? { plans: [], more: 0 } : nextPlans(phone.next, time, marks, clock)), [sample, phone, time, marks]);
  const night = useMemo(() => (sample || !phone.on.health || !phone.night ? null : lastNight(phone.health.sleep, today)), [sample, phone, today]);
  if (!life) return <Loading />;

  const top = (
    <View style={{ gap: 2 }}>
      <Label>{greeting(hour, sample ? SAMPLE_PERSON.split(' ')[0] : undefined)}</Label>
      <View accessible accessibilityRole="header">
        <T kind="title">{dateLabel(today)}</T>
      </View>
    </View>
  );
  // everything of this very day so far: photos, messages, notes
  const thisDay = <Link title="Open the page of this day" hint="My photos, messages and notes of today" onPress={() => goTo({ pathname: '/day/[day]', params: { day: today } })} />;
  if (quiet.length) {
    // a quiet day: the date and them; nothing to ask, nothing coming up, nobody to get in touch with
    return (
      <Screen padTop={false}>
        {top}
        {quiet.map((day) => (
          <Quiet key={day.name} day={day} />
        ))}
        {thisDay}
      </Screen>
    );
  }
  // someone with a birthday or a plan coming is not also "someone to write to"
  const person = lost && !soon.some((item) => item.person === lost.params?.name) ? lost : null;
  return (
    <Screen padTop={false}>
      {top}
      {waiting ? null : (
        <>
          <Next plans={next.plans} more={next.more} night={night} />
          {ending ? <YearEnd end={ending} sample={sample} placeOf={placeOf} /> : null}
          <Rows person={person} question={card && 'ask' in card ? card.ask.words : null} />
          <ComingUp items={soon} />
          <ThisDay lines={years} sample={sample} placeOf={placeOf} />
          <Week years={week} />
          {thisDay}
        </>
      )}
    </Screen>
  );
}
