// The names of what comes in by itself from this phone (phone.ts), beside the kinds a download can have too. A file of
// its own, since the lists that use them are made when the app starts.

export const PHONE_EVENTS = 'events from the calendar on this phone';
export const PHONE_MOODS = 'moods from Health';
export const PHONE_PERIODS = 'periods from Health';
export const SLEEP = 'nights of sleep';
export const STEPS = 'days of steps';
export const WORKOUTS = 'workouts';
export const REMINDERS = 'reminders done';
export const CALLS = 'calls'; // from a computer, which reads them in a backup of the iPhone
export const BIRTHDAYS = 'birthdays from my contacts';

/** What came in by itself, for the pages that say how far my copies go: which kinds, and from when to when. */
export type Itself = Map<string, [first: string, last: string]>;

/** The kinds of my downloads that are no longer asked for once the phone brings them. */
const INSTEAD: [phone: string, download: string][] = [
  [PHONE_EVENTS, 'calendar events'],
  [PHONE_PERIODS, 'periods (Flo)'],
];

/** Whether a kind comes in by itself, so no newer copy of it is worth asking for. */
export const comesByItself = (itself: Itself, what: string): boolean =>
  itself.has(what) || INSTEAD.some(([phone, download]) => download === what && itself.has(phone));
