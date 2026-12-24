// The services people get their data from, with plain steps for a phone, in my own words ("my account", never "your
// account"): the whole app speaks as me. The same steps as
// docs/download-your-data, written for someone holding an iPhone; `android` has the steps where Android differs.
// Menus move: if a step isn't there, the service's
// help page for "download your information" has the current way.

import { addDays, dayNumber } from './dates.ts';

/** A button that takes me where the steps start. Its words say where: an app's name ("Open Facebook") when it
 * opens that app, the web address ("Open instagram.com") when it opens a page in the browser. */
export type Opener = {
  /** the button's words */
  title: string;
  /** the page where I ask for my copy; for an app, the service's help, opened when the app isn't on the phone */
  url: string;
  /** a link into the service's app, tried first */
  app?: string;
  /** `url` is the very page where the copy is made, so a second button goes straight to it, past the app's menus: the
   * step I go on from there, in the steps and in the shorter ones for a newer copy */
  straight?: { step: number; again: number };
  /** an Android settings screen, tried first */
  settings?: string;
  /** the address opens outside Selfkeeper: Netflix's page gives the file on the spot and the browser keeps it in
   * Downloads, and the ChatGPT app opens for its own web address */
  outside?: boolean;
};

/**
 * The steps for a newer copy, only as many as I need the second time. `where` is where they happen ("On the page").
 * `{from}` in a step is the day the dates should start: a few days before my last copy ends.
 */
export type Again = { where: string; steps: string[]; android?: { where?: string; steps: string[] } };

export type Source = {
  id: string;
  name: string;
  /** what it adds to the timeline */
  gives: string;
  /** how long the copy takes, as the card says it: "Ready right away", "Can take up to a month" */
  wait: string;
  steps: string[];
  /** the steps on an Android phone, where they differ */
  android?: string[];
  /** under the steps, in small letters: what else to know while I am there */
  notes?: string[];
  /** the service's own page about what the notes say, as a button under them */
  help?: Opener;
  /** the same for someone who has done it before (core/renew.ts) */
  again: Again;
  /** where the steps start */
  open?: Opener;
  /** the same on an Android phone, where it differs */
  androidOpen?: Opener;
  /** takes days: listed after the quick ones */
  slow?: boolean;
  /** I make the file myself on the spot: there's nothing to ask for */
  now?: boolean;
  /** only a computer can make this export */
  computer?: boolean;
  /** what Selfkeeper counts when it has read this service's download */
  reads: string[];
  /** once I've asked: how long it takes ("Spotify says" only where the service says so itself), after how many days it is
   * worth looking, and after how many it is late */
  asked?: { says: string; look: number; late: number };
  /** who the email with the link comes from, as the steps say it, when the copy comes by email */
  email?: string;
};

// two settings that decide what Google Maps Timeline still has next time (the same page of Google's help)
const AUTO_DELETE =
  'With auto-delete on, Google Maps deletes the places older than 3, 18 or 36 months, and they can\'t be brought back. To turn it off, if I want to: my picture, "Your Timeline", ⋮ or More at the top right, "Location & privacy settings", "Auto-delete Timeline".';
const BACKUP = 'With auto-delete off, the cloud at the top right of my Timeline turns on its backup: an encrypted copy on Google\'s servers, for a lost or new phone.';

export const SOURCES: Source[] = [
  {
    id: 'google',
    asked: { says: 'Google says a few minutes to a few days.', look: 1, late: 7 },
    email: 'Google',
    reads: ['calendar events', 'YouTube videos watched', 'searches', 'Keep notes'],
    name: 'Google',
    gives: 'Calendar, YouTube, searches and more',
    wait: 'Ready in hours to a few days',
    slow: true,
    open: { title: 'Open takeout.google.com', url: 'https://takeout.google.com' },
    steps: [
      'Sign in, then press "Deselect all".',
      'Tick Calendar, My Activity and YouTube, and anything else I want to keep.',
      'Leave Google Photos out: Selfkeeper already reads my photos on this phone.',
      'For My Activity and for YouTube history, choose JSON instead of HTML: Selfkeeper reads only JSON.',
      'Press "Next step", choose "Export once" and ".zip", then "Create export".',
      'Google emails me a link when it is ready. It works for about a week.',
    ],
    android: [
      'Sign in, then press "Deselect all".',
      'Tick Calendar, My Activity and YouTube, and anything else I want to keep.',
      'Leave Google Photos out: Selfkeeper already reads my photos on this phone.',
      'For My Activity and for YouTube history, choose JSON instead of HTML: Selfkeeper reads only JSON.',
      'Press "Next step", choose "Export once" and ".zip", then "Create export".',
      'Google emails me a link when it is ready. It works for about a week.',
    ],
    again: {
      where: 'On the page',
      steps: [
        'Press "Deselect all", then tick Calendar, My Activity and YouTube.',
        'Choose JSON for My Activity and for YouTube history.',
        'Press "Next step", then "Create export".',
      ],
    },
  },
  {
    id: 'instagram',
    asked: { says: 'Instagram says up to 30 days.', look: 1, late: 30 },
    email: 'Instagram',
    reads: ['Instagram posts', 'Instagram chats', 'Instagram stories'],
    name: 'Instagram',
    gives: 'My posts, stories and comments, with dates',
    wait: 'Can take up to a month',
    slow: true,
    open: { title: 'Open Instagram', app: 'instagram://', url: 'https://accountscenter.instagram.com/info_and_permissions/dyi/', straight: { step: 3, again: 2 } },
    steps: [
      'In the app: my picture at the bottom right, then ☰ at the top, then "Accounts Center" (or "Meta Account").',
      'Press "Your information and permissions", then "Export your information".',
      'Press "Create export" and choose my profile, then "Export to device".',
      'Choose all my information. Under format choose JSON, under date range All time. Then "Start export".',
      'Instagram emails me when it is ready. Then I have 4 days to download it.',
    ],
    again: {
      where: 'In the app',
      steps: [
        'My picture at the bottom right, then ☰ at the top, "Accounts Center" (or "Meta Account"), "Your information and permissions", "Export your information".',
        'Press "Create export", choose my profile, then "Export to device". Under date range choose Custom, from {from} to today. That is a few days before my last copy ends.',
        'Under format choose JSON, then "Start export".',
      ],
    },
  },
  {
    id: 'facebook',
    asked: { says: 'It can take hours to a few days.', look: 1, late: 7 },
    email: 'Facebook',
    reads: ['Facebook posts', 'Messenger chats'],
    name: 'Facebook',
    gives: 'My posts, check-ins and messages',
    wait: 'Ready in hours to a few days',
    slow: true,
    open: { title: 'Open Facebook', app: 'fb://', url: 'https://accountscenter.facebook.com/info_and_permissions/dyi/', straight: { step: 3, again: 2 } },
    steps: [
      'In the app: the menu, then "Settings & privacy" and "Settings", then "Accounts Center" (or "Meta Account").',
      'Press "Your information and permissions", then "Export your information".',
      'Press "Create export" and choose my profile, then "Export to device".',
      'Choose all my information. Under format choose JSON, under date range All time. Then "Start export".',
      'Facebook emails me when it is ready. Then I have 4 days to download it.',
    ],
    // Messenger's own help page, the same on every phone; the names of its buttons changed twice in 2026
    notes: ['Since 2024 most Messenger chats with one person are encrypted, and Facebook leaves them out of this copy. They come in a second file, which I make on a computer at facebook.com/messages and add here too.'],
    help: { title: "Facebook's steps for the second file", url: 'https://www.facebook.com/help/messenger-app/677912386869109' },
    again: {
      where: 'In the app',
      steps: [
        'The menu, then "Settings & privacy" and "Settings", "Accounts Center" (or "Meta Account"), "Your information and permissions", "Export your information".',
        'Press "Create export", choose my profile, then "Export to device". Under date range choose Custom, from {from} to today. That is a few days before my last copy ends.',
        'Under format choose JSON, then "Start export".',
      ],
    },
  },
  {
    id: 'spotify',
    asked: { says: 'It can take up to 30 days.', look: 7, late: 30 },
    email: 'Spotify',
    reads: ['songs played (Spotify)'],
    name: 'Spotify',
    gives: 'What I listened to, month by month',
    wait: 'Can take up to a month',
    slow: true,
    open: { title: 'Open spotify.com', url: 'https://www.spotify.com/account/privacy/' },
    steps: [
      'Sign in and find "Download your data" on the page.',
      'Tick only "Extended streaming history": it has everything I ever played. Then press "Request data".',
      'Confirm in the email Spotify sends me. The download comes later.',
    ],
    again: { where: 'On the page', steps: ['Tick "Extended streaming history".', 'Press "Request data".', 'Confirm in the email Spotify sends me.'] },
  },
  {
    id: 'x',
    asked: { says: 'It takes a day or more.', look: 1, late: 7 },
    reads: ['X posts', 'retweets left out'],
    name: 'X (Twitter)',
    gives: 'My posts, with dates',
    wait: 'Ready in a day or more',
    slow: true,
    open: { title: 'Open X', app: 'twitter://', url: 'https://x.com/settings/download_your_data', straight: { step: 2, again: 2 } },
    steps: [
      'In the app: my picture, "Settings and privacy", "Your account", then "Download an archive of your data".',
      'Confirm my password and press "Request archive".',
      'X tells me when it is ready.',
    ],
    again: {
      where: 'In the app',
      steps: ['My picture, "Settings and privacy", "Your account", then "Download an archive of your data".', 'Confirm my password.', 'Press "Request archive".'],
    },
  },
  {
    id: 'whatsapp',
    reads: ['WhatsApp chats'],
    name: 'WhatsApp',
    gives: 'Who I talked to, and when',
    wait: 'Ready right away',
    now: true,
    // an iPhone opens WhatsApp for any whatsapp:// link; Android answers only whatsapp://send, which starts by picking a chat
    open: { title: 'Open WhatsApp', app: 'whatsapp://', url: 'https://faq.whatsapp.com/1180414079177245/?cms_platform=iphone' },
    androidOpen: { title: 'Open WhatsApp', app: 'whatsapp://send', url: 'https://faq.whatsapp.com/1180414079177245/?cms_platform=android' },
    steps: [
      'Open a chat and tap the name at the top.',
      'Tap "Export chat", then "Without media".',
      'Choose Selfkeeper in the list, then tap "Add it". If it isn\'t there, "Save to Files" and add the file here. Do this for each chat that matters to me.',
    ],
    android: [
      'Open a chat, tap ⋮ at the top right, then "More" and "Export chat".',
      'Choose "Without media".',
      'In the list that opens, choose Drive or Files to save it, then add it here. Do this for each chat that matters to me.',
    ],
    again: {
      where: 'In WhatsApp',
      steps: ['Open the chat and tap the name at the top.', 'Tap "Export chat", then "Without media".', 'Choose Selfkeeper in the list, then tap "Add it". If it isn\'t there, "Save to Files".'],
      android: { steps: ['Open the chat and tap ⋮, then "More" and "Export chat".', 'Choose "Without media".', 'Choose Drive or Files to save it.'] },
    },
  },
  {
    id: 'timeline',
    reads: ['location history files'],
    name: 'Google Maps Timeline',
    gives: 'The places I visited, day by day',
    wait: 'Ready right away',
    now: true,
    // Google's own steps: support.google.com/maps/answer/6258979
    open: {
      title: 'Open Google Maps',
      app: 'comgooglemaps://',
      url: 'https://support.google.com/maps/answer/6258979?co=GENIE.Platform%3DiOS&hl=en',
    },
    androidOpen: {
      title: 'Open Location settings',
      settings: 'android.settings.LOCATION_SOURCE_SETTINGS',
      url: 'https://support.google.com/maps/answer/6258979?co=GENIE.Platform%3DAndroid&hl=en',
    },
    steps: [
      'In Google Maps, tap my picture, then "Settings" and "Location & Privacy".',
      'Tap "Export Timeline data", then "Save to Files".',
      // a non-breaking hyphen, so the file's name never splits across two lines
      'Add the file here. It is called location‑history.json.',
    ],
    android: [
      'In Location settings, tap "Location services", then "Timeline".',
      'Tap "Export Timeline data" and "Continue", choose where to save it, then "Save".',
      'Then add it here.',
    ],
    notes: [AUTO_DELETE, BACKUP],
    again: {
      where: 'In Google Maps',
      steps: ['Tap my picture, then "Settings" and "Location & Privacy".', 'Tap "Export Timeline data", then "Save to Files".'],
      android: { where: 'In Location settings', steps: ['Tap "Location services", then "Timeline".', 'Tap "Export Timeline data" and "Continue", then "Save".'] },
    },
  },
  {
    id: 'netflix',
    reads: ['Netflix titles watched'],
    name: 'Netflix',
    gives: 'The series and films I watched',
    wait: 'Ready right away',
    now: true,
    open: { title: 'Open netflix.com', url: 'https://www.netflix.com/viewingactivity', outside: true },
    steps: [
      'Sign in and choose my profile.',
      'Press "Download all" at the bottom of the page.',
      "If I don't see that button on this phone, I open the same page on a computer and send the file here.",
    ],
    again: { where: 'On the page', steps: ['Choose my profile.', 'Press "Download all" at the bottom of the page.'] },
  },
  {
    id: 'chatgpt',
    email: 'ChatGPT',
    asked: { says: 'ChatGPT says up to 7 days.', look: 0, late: 7 },
    reads: ['AI chats'],
    name: 'ChatGPT',
    gives: 'What I asked about, with dates',
    wait: 'Can take up to a week',
    open: { title: 'Open ChatGPT', app: 'chatgpt://', url: 'https://chatgpt.com/#settings/DataControls', outside: true, straight: { step: 2, again: 2 } },
    steps: [
      'In the app: the menu, my name, then "Data controls".',
      'Press "Export data", then "Export" and "Confirm export".',
      'ChatGPT emails or texts me a link, which works for a day, so I download the file as soon as it comes.',
    ],
    again: {
      where: 'In the app',
      steps: ['The menu, my name, then "Data controls".', 'Press "Export data", then "Export" and "Confirm export".', 'Download the file as soon as the link comes: it works for a day.'],
    },
  },
  {
    id: 'telegram',
    reads: ['Telegram chats'],
    name: 'Telegram',
    gives: 'Who I talked to, and when',
    wait: 'Ready in an hour or so',
    computer: true,
    open: { title: 'Open desktop.telegram.org', url: 'https://desktop.telegram.org' },
    steps: [
      'Telegram exports only from its computer app, Telegram Desktop.',
      'There: Settings → Advanced → Export Telegram data, format "Machine-readable JSON".',
      'Send result.json to this phone (AirDrop or iCloud Drive) and add it here.',
    ],
    android: [
      'Telegram exports only from its computer app, Telegram Desktop.',
      'There: Settings → Advanced → Export Telegram data, format "Machine-readable JSON".',
      'Send result.json to this phone (Google Drive, or a cable) and add it here.',
    ],
    again: {
      where: 'In Telegram Desktop, on a computer',
      steps: ['Settings → Advanced → Export Telegram data, format "Machine-readable JSON".', 'Send result.json to this phone.'],
    },
  },
  {
    id: 'linkedin',
    asked: { says: 'It takes minutes.', look: 0, late: 1 },
    email: 'LinkedIn',
    reads: ['LinkedIn positions'],
    name: 'LinkedIn',
    gives: 'My jobs and their dates',
    wait: 'Ready in minutes',
    computer: true,
    open: { title: 'Open linkedin.com', url: 'https://www.linkedin.com/mypreferences/d/download-my-data' },
    steps: [
      'LinkedIn makes this copy only on a computer.',
      'There: open this page, tick only "Positions" and press "Request archive".',
      'LinkedIn emails me a link within minutes. It works for 72 hours.',
      'Send the file to this phone (AirDrop or iCloud Drive) and add it here.',
      'LinkedIn is the sales version of a career, so my own notes come first.',
    ],
    android: [
      'LinkedIn makes this copy only on a computer.',
      'There: open this page, tick only "Positions" and press "Request archive".',
      'LinkedIn emails me a link within minutes. It works for 72 hours.',
      'Send the file to this phone (Google Drive, or a cable) and add it here.',
      'LinkedIn is the sales version of a career, so my own notes come first.',
    ],
    again: {
      where: 'On linkedin.com, on a computer',
      steps: ['Tick only "Positions" and press "Request archive".', 'Open the link LinkedIn emails me, and send the file to this phone.'],
    },
  },
  {
    id: 'goodreads',
    reads: ['books read', 'books read without a date'],
    name: 'Goodreads',
    gives: 'The books I read',
    wait: 'Ready in minutes',
    computer: true,
    open: { title: 'Open goodreads.com', url: 'https://www.goodreads.com/review/import' },
    steps: [
      'Goodreads makes this file only on a computer.',
      'There: open this page and press "Export Library".',
      'Download the file when the link appears, a few minutes later.',
      'Send it to this phone (AirDrop or iCloud Drive) and add it here.',
    ],
    android: [
      'Goodreads makes this file only on a computer.',
      'There: open this page and press "Export Library".',
      'Download the file when the link appears, a few minutes later.',
      'Send it to this phone (Google Drive, or a cable) and add it here.',
    ],
    again: {
      where: 'On goodreads.com, on a computer',
      steps: ['In My Books, open "Import and export" and press "Export Library".', 'Download the file and send it to this phone.'],
    },
  },
];

/** How long the services take to get a copy ready, quickest first: each card's wait under one of five plain times. */
export const WAITS: { when: string; waits: string[] }[] = [
  { when: 'Right away', waits: ['Ready right away'] },
  { when: 'Minutes to an hour', waits: ['Ready in minutes', 'Ready in an hour or so'] },
  { when: 'Hours to a few days', waits: ['Ready in hours to a few days', 'Ready in a day or more'] },
  { when: 'Up to a week', waits: ['Can take up to a week'] },
  { when: 'Up to a month', waits: ['Can take up to a month'] },
];

/** The services under each of these times, for the first screen's "How long it takes". */
export function byWait(sources: Source[] = SOURCES): { when: string; names: string[] }[] {
  return WAITS.map(({ when, waits }) => ({
    when,
    names: sources.filter((source) => waits.includes(source.wait)).map((source) => source.name),
  }));
}

/** Services whose copy I make in the app itself have nothing to ask for; the others say so with `asked`. */
export const asksForIt = (source: Pick<Source, 'asked' | 'now'>) => !!source.asked && !source.now;

export type SourceState = { status: 'asked' | 'have' | 'skip'; on: string };

/** "Dec 13" this year, "Dec 13, 2025" another year: the day I asked for a copy. */
export function askedOn(day: string, today: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const short = `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}`;
  return day.slice(0, 4) === today.slice(0, 4) ? short : `${short}, ${y}`;
}

/** Where a copy I asked for stands: too soon to look, worth a look, or late. */
export function copyStands(source: Pick<Source, 'asked'>, asked: string, today: string): 'soon' | 'look' | 'late' {
  const { look, late } = source.asked ?? { look: 0, late: 30 };
  const days = dayNumber(today) - dayNumber(asked);
  return days < look ? 'soon' : days <= late ? 'look' : 'late';
}

/**
 * While I wait for a copy I asked for: the day I asked and what to expect, then when it is worth looking, and whose email
 * to look for. "Asked on Dec 22. Spotify says up to 30 days. Worth a look from Dec 29."
 */
export function waitingLine(source: Pick<Source, 'asked' | 'email' | 'name'>, asked: string, today: string): string {
  const on = `Asked on ${askedOn(asked, today)}.`;
  const stands = copyStands(source, asked, today);
  if (stands === 'soon') return `${on} ${source.asked?.says} Worth a look from ${askedOn(addDays(asked, source.asked?.look ?? 0), today)}.`;
  if (stands === 'late') return `${on} It should be here by now. If ${source.email ? `there's no email from ${source.email}` : `${source.name} has nothing`}, I ask again.`;
  return `${on} Worth a look now: ${source.email ? `an email from ${source.email} may be here` : `${source.name} may have it ready`}.`;
}
