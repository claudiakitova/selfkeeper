# The iPhone app

Selfkeeper for iPhone puts your life together in one place: your photos, chats, posts and music, month by month, with where you lived, your trips, the people you talked to, and notes in your own words. It gives you one memory a day, shows who you're in touch with now and what's coming up, and answers questions about your life. Selfkeeper sends nothing anywhere; the phone's own backup, if it's on, copies what the app keeps to iCloud. The code is in [`mobile/`](../mobile/).

<p align="center"><img src="images/iphone-app.png" alt="Six screens of the phone app with a made-up life: Me, Today, My story, a trip, Grandpa and My 2027" width="800"></p>

This page is the way from here to the App Store, step by step. Steps 1 and 2 are free. You can stop after any step.

## What it does

- Before anything is read, two short pages say what my digital self is (it remembers, it answers, it can write like me) and how it stays true and in my hands. Then Where to start. The full pages (what it knows, what it gives me, what's under the hood, how long it takes) are under Me, in My data, What's kept, and privacy.
- Three tabs at the bottom, named for what I come to do. They stay there on the screens that open from them (a year, a month, a person); only Ask, a photo and a note being written take the whole screen:
  - Me: who I am in a few short lines, one button to ask about my life with a question ready under it, the page for a hard day, and an open notebook: on the left this week in another year, on the right a line of my own about today, which comes back next year. Under it are Today (what's next, someone to write to, one question about my life, a birthday or a plan in the next two weeks, and this day in every other year), how I think and what made me well. At the top are My data (how much is in, adding more, what's kept and privacy) and Settings. Birthdays come from my calendar, contacts, notes and posts, and from chats where I wished the person a happy birthday by name or in two years on the same day.
  - My story: the past in order. Chapters by where I lived, the years inside each with one picture a year, then months and photos. Trips and Places are views of the same story.
  - People: my people first (the ones I choose, or the app's guess until I do), then who I'm in touch with lately, who I've drifted from, and everyone I wrote to, with a field to find someone. Every person opens their own page: since when we talk and how much, the years and months we talked most, my notes and posts that name them, my latest replies to them, and a button to draft my reply. I can change their name, and write who they are, the other names I call them, and their phone number, if it doesn't come from my contacts (then a Call button is there). When two names may be one person, a "Same person?" card asks, and opens the messages with each of them so I can tell.
- It reads the day and place of every photo in the library, except screenshots. Photos aren't copied or sent anywhere.
- "Add to my digital self" (under Me, in My data) shows what is in and the one next step, and has plain steps for each service, a button that opens the service's page in your browser (WhatsApp and Google Maps open their apps), and "Add files" to bring the download in from Files or iCloud Drive. It reads the same exports as the computer version: WhatsApp (zipped or not), Telegram (`result.json`), Messenger and Instagram chats, Google location history and Timeline, Facebook, Instagram and X posts, stories and comments, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, Google searches, ChatGPT, time trackers, mood diaries, Flo, Android texts, and `my_events.csv`, `my_homes.csv` and `my_trips.csv`. Zips can be any size: only the text files inside are taken out, never the photos or videos. Gmail's `.mbox` is read on a computer for now.
- "From this phone" on that page has everything that needs no file. Health, Calendar, Reminders and Contacts come in by themselves, like photos, each once I turn it on under "Add to my digital self". Health brings my sleep, steps, workouts, moods and period dates; Calendar the events of the calendars on my phone, all the years they have; Reminders the ones I ticked off and what is due; Contacts the birthdays and numbers of people I have messages with. New days come when I open the app. The app only reads them (`modules/phone-records`). What is in my downloads too counts once. Today then starts with what is next in my calendar and reminders and how long I slept, which I can leave out. When I turn one off, I choose whether what came in stays. What comes from Health is left out of the phone's iCloud backup. Needs a build of the app.
- A chat I export from WhatsApp can go straight to Selfkeeper: Export chat, Without media, then Selfkeeper in the list. The app shows whose chat it is and asks before it reads it. Any zip, text, JSON, CSV or calendar file can be sent the same way, from Files too. A note sent from Notes as Markdown opens as a note of mine, and I choose its day. Needs a build of the app.
- Messages and notes, which an iPhone gives to no app by itself, can come through Apple's Shortcuts app: one shortcut, "Bring to Selfkeeper", finds my messages (iOS 26 or later) and my notes and hands them to the app's action "Add to Selfkeeper", all on the phone. The app starts it, tells it how many days back to look, notices how it ended, and says what helps when it brought nothing. An iPhone finds 500 messages at a time, so the app starts the shortcut again for the next 500 until none are missing. Meanwhile it shows how far it is, and I can stop it and go on later. On iOS 27 it can also run whenever I open the app. What comes again counts once, and messages that a copy from a computer already has are left out. Apple signs a shortcut only for someone signed in to iCloud, so I put it together on my iPhone, and the app opens its iCloud link (`SHORTCUT` in `mobile/src/core/bring.ts`). For the days when Apple's server doesn't answer, the same signed shortcut is in the app as a file (`mobile/assets/shortcut`). `mobile/plugins/shortcuts/build.py` writes the same steps, so what it does can be read there.
- When what I added is months old, the same page shows how far each service goes and which ones are worth a new copy, with shorter steps, and keeps track of the copies I asked for. When I say I don't use a service anymore, what is in stays and no newer copy is asked for. My data says it after six months, and "Not now" puts that away for three. When a copy I asked for may be ready, a line there says so. A dot on the My data button on Me shows that something there waits for me.
- Each year and month shows things in the page's order: your notes first, then trips, work, where you were, who you talked to, what you listened to, watched and read, and your posts, diary, calendar and searches, folded until opened.
- "Date unknown", under the years in My story, lists the books I read and shows I watched when nothing says which day or year. They stay out of the months. Ask finds them by title: "Did I read Momo?" The books come from a Goodreads export, the shows from a snapshot made on a computer. When I remember, I can say when ("2009", "summer 2009", "June 2009"), and it moves to that year.
- "Your life so far" lists the years, photos, people, messages, trips, countries and homes, your first photo, your longest trip, who you wrote to most.
- The memory on Me comes from this day in another year: a note, a diary line, a talk with both sides, a post, or where I was with that day's photos. When the day has nothing, it comes from the days near it or from this month, and says so. "Show another" goes on to another year, and Today lists them all. A day of someone I keep under People I remember (Settings) is quiet.
- "How I think", under Me, shows my big choices (steps in my notes, jobs LinkedIn says I left, sentences where I say I decided), each with what I wrote around it about why, and what I say matters to me. Only quotes from my notes, diary, posts and comments, each with its date and opening its month; nothing is summed up or guessed. A line that says nothing about me I can take out. The computer's page has the same section (think.py, and the tests check that both find the same).
- A month shows my sleep and steps when I add Apple Health's export or Google Fit's Takeout: "Slept 7 h 12 min a night on average (28 nights)" and the steps a day. An export over 150 MB is read on a computer and comes with Send to my phone.
- The page for a hard day, under Me, is short and calm: who I am, my people with a button to call the one I choose, something good from my life, and my notes to myself for such a day. Its last row is urgent help: my own people, emergency numbers and crisis lines. Ask shows the same when a question or a message I paste may mean someone is in danger, and then it searches nothing and asks no AI.
- A lock, off until I turn it on in Settings: Selfkeeper then opens with Face ID, a fingerprint or the phone's passcode. It needs a build of the app; Face ID doesn't work in Expo Go.
- "What made me well", under Me, sets my good and hard months beside the rest of my life. A month counts with 5 days of moods or more; a good month is in the top third of my own months and a hard one in the bottom third. Beside them: months with a trip and without, months I slept or walked more and less, who I wrote with most, where I worked and where I lived. Every line only counts ("2 of 2 were good, 0 hard"); it doesn't say what caused what, and it doesn't diagnose anything. It needs 6 months of a mood diary (Daylio, DailyBean). The computer's page has the same section (well.py, and the tests check that both find the same).
- "My 2027", on Me, lists the dates of the year that my data already knows: birthdays, with the age when a note of mine or a contact has it, how many years it has been since I met someone, moved, adopted a cat or began something, since a trip or a job, the day a thousand days have passed since the big ones, what I planned, and what is in my phone's calendar. On top it counts the days until the nearest one. Under each date is a line from the time it goes back to: what I wrote the day I met Leo, on the trip, or on that birthday three years ago. A tap on a date says where it comes from, shows up to three of those earlier times with my words and photos, opens that person, trip or day, and starts a plan for it. A month with no date shows something I wrote in that month before. A month with many dates shows the ones that matter most first. From November the page opens on the next year. What another line of mine ended stays away: no birthday after a funeral, no anniversary after a divorce, and nothing about an illness or from a time I handle with care.
- Ask names the months that stood out: "What surprised you about my 2026?", "What was my most unusual month?" It takes a month with many more photos, messages or steps than any of the twelve before: "May 2026 stands out the most. I took 21 photos, and it's usually 2. I was in Kraków." A month with fewer than usual is never named, and neither is one I handle with care or one with a death or a hospital in my notes.
- My twin drafts my reply to a message the way I would write it. It lives in Ask, as "Draft my reply to a message" above the field. From chats with one person at a time (Telegram, WhatsApp, Messenger, Instagram, text messages), the app keeps each reply I wrote with the message before it. I paste or type a message someone sent me and can say who wrote it, and it gives a reply to share or copy. On an iPhone with Apple Intelligence, Apple's model writes the reply on the phone from my replies to messages like this one, a few counted notes on how I write (the usual length, capitals, periods, emoji) and the lines of my life that match. A sentence with a date or a number it wasn't given is left out. Nothing is trained. In Expo Go and on iPhones without Apple Intelligence, it shows what I really answered to messages like this one, with the date and the person. The computer has the same (twin.py, and the tests check that both find the same replies). Downloads the app already kept are read again once, so chats added before this version give their replies too.
- Ask starts in the big field on Me: I type a question there, and it opens with the answer. Under it are three questions made from my own life, other ones each day, for when I don't know what to ask. When nothing here answers, it says "I don't know yet" and I can write the answer down. It is one conversation with one field. It understands everyday words ("vacation" finds my trips, "who" finds my people) and everyday dates ("last summer", "3 years ago"). It finds the lines of your life that answer a question, the same way as the computer app (the tests check that both find the same ones), and shows the closest first, with its date and kind. Every line opens its month. It reads my chats too: each reply of mine with the message before it, and what nobody answered, what I wrote first and what was said in groups, each with who wrote it. They are searched apart from the rest, so chat lines take up to a third of what's found. A question that asks why, like "Why did I leave Studio Kran?", also finds what you wrote in the month before and after: notes, diary, posts and searches, even without the question's words. When LinkedIn says you left a job, it's one of the questions to try. On an iPhone with Apple Intelligence (iOS 26 or later), Apple's model writes a short answer on the phone from those lines only: a sentence stays only if it points to the lines it comes from and its dates and numbers are in them. In Expo Go (the model needs a build of the app) and on iPhones without Apple Intelligence, Ask shows the lines that match.
- A question about one day ("What did I do yesterday?", "Where was I last New Year's Eve?", "What did Mom write on May 9, 2021?") is answered by that day only: my own words first, then where my photos were taken and whom I wrote with, with a button that opens the day. When nothing is from that day, it says so, names the nearest day that has something, and gives a button to write down what I remember. A holiday or a birthday without a year is told for the latest one, with the other years under it, and "What do I usually do on Christmas?" is counted over the last five years there are. "What will I do on Christmas?" gets what I wrote down for it and what it was like in the years before.
- Ask answers questions about what comes next, too. "What's coming in 2027?", "What will my spring be like?", "When is our anniversary?" and "How old will Grandpa be?" get the dates I already know, and "What's on tomorrow?" what I wrote down for that day, or a button to write it down. A month with nothing written down is told by the same months of other years: "I took no trip in the 8 Januarys here; home was Berlin." What may come is told by how it went before: "How will a new job go?" gets the first months of my last one, "How did it go last time I moved?" my own words from those days, and "Will Anna write to me?" how many of the last twelve months we wrote in. Only a question that asks for a guess gets one, like "Predict my 2027" or "Will Leo and I still be writing next year?" It is counted from my own past, comes with how often such a guess was right, and says nothing about health, steps, moods, love or money. When nothing here can tell ("Who will I meet in 2027?"), it says so. "What was my 2025 like?" gets the year in two sentences: where I lived, where I went and who I wrote with most.
- A question that plans something gets what is here already, not advice. "What should I do this weekend?" gets what I wrote down for it, or a good weekend day of mine from before, another one each time. "Where should I go next?" names the places I went back to and the ones I saw only once, and "When should I take a vacation?" the months my trips began in. "What are my goals for 2027?" gets my own words about what I want. "What should I give Anna for her birthday?" finds where Anna wrote about wanting or needing something, my notes about earlier presents, and the date. "How can I have a better year?" and "What helps me sleep?" set my days side by side (after I walked more or less, after a long or a short night, on weekends, on trips) and say only what is clearly apart, with both numbers. Under most of them is a button to write the plan down. Nothing is taken from a time I handle with care, and nobody who has died is named.
- A question about myself is counted from my chats or told in the words people wrote to me. "Who writes more, Anna or me?" gets both numbers. "Who misses me?", "Who do I love?" and "Does Leo love me?" count how often it was written in so many words, and say so when nobody wrote it that way. "What do people like about me?", "What am I good at?" and "Am I boring?" show what people wrote to me about me. "What do I like?" and "What matters to me?" name what I come back to: the music, the places, the people. "What emoji do I use most?", "How do I write to Anna?", "Who is new in my life?" and "Who do I talk to when I'm sad?" are counted too, and "Am I happy?" gets the moods I marked this year. A favorite place or person is mine to name: Ask says it isn't written here and gives what comes nearest. Someone who has died is named only when I ask about them, and nothing is quoted from a time I handle with care.
- "Who is Leo?" sums up our chat: since when we write, the last message, the year with the most, and the birthday, with what I wrote about Leo under it. "What are my habits?" counts my last year: steps, sleep, photos, and who I write with most. "What do I do on Sundays?" sets those days beside the others, "What do I usually do in December?" goes through every December here, "Which day of the week am I happiest?" names one only when it stands out, and "Who have I known the longest?" goes by the first message. What the app doesn't keep, like the hour I go to bed, it says plainly. "What am I afraid of?" shows my own lines about it, and when there are none it starts a note for me to finish.
- Questions asked in a dark moment ("Why am I so lonely?", "Is it my fault?", "Why did he leave me?") get what a hard day gets: a kind line somebody wrote me, the people I could write to, and a quiet way to a helpline. The lines take turns: another question, or the same one asked again, brings one from somebody else, until each was shown. A line that takes its kind word back ("I love you, but it's over") is never taken for a kind one. "Will it get better?" also hears from my mood diary that my lowest months passed too, or that they had good days, without naming them. "Do I have friends?" names the people I write with most, with a kind line of theirs, each in other words. "Why am I so tired?" is set beside how I slept in the last two weeks. "Why did Anna stop writing?" is told when, not why.
- "My husband", "my boss" or "my best friend" is the person whose page says so in my words. When nobody's does, or a question is about "he" with no name, the answer says that.
- A question about Selfkeeper itself ("What can I ask?", "Is this private?", "How do I add WhatsApp?") gets a sentence or two and a button to the page that says more. "I need help" puts the way to a person first. "What does Google know about me?" lists what was in the copy of my data that Google gave me, and the same for the other services I added.
- You can also say the question: the microphone in Ask's field uses the phone's own speech recognition, set never to send your voice anywhere, and the words fill the field. It shows where the phone can turn speech into text without the internet, in the phone's language, and needs a build of the app. The keyboard's own microphone is Apple's dictation.
- Who I'm in touch with lately and who I've drifted from are on People.
- "People" lists who you wrote to most, the first and the last time, and your busiest year together.
- Under Places, what you say about where you lived wins over the guess, as `my_homes.csv` does on a computer.
- What Selfkeeper read on a computer, Gmail and very big exports included, comes to the phone with Send to my phone: the computer shows a QR code, the iPhone's camera opens it, and Open in Selfkeeper brings it in over the home Wi-Fi. The file (`selfkeeper exports --snapshot my-life.selfkeeper.json`) can also be added under Add files. Photos in it are counts by month and place, and my latest replies come with it, each with the message before it, for my twin. In months that have photos on the phone, the phone's photos count and the file's don't, so nothing is counted twice.
- What I typed in the app (notes, homes, a line about a day, who people are to me, my marks) can be saved as a file, under What's kept, and privacy. It is one web page that opens in any browser. Add files on another phone reads it back: what I typed on that phone stays as it is, and the rest comes in beside it.
- A made-up life (Irene, from the [demo](../demo/)) with her photos, chats, posts and music, to look around before sharing anything.

The phone reads files exactly as the computer does. The app's tests replay every case the toolkit's own tests check, and the demo person's whole folder of exports, and compare the results with the Python code's: places, homes, trips, chats, posts, music and the rest.

## 1. Try it on your iPhone today (free)

You need a computer (Mac or Windows) and your iPhone on the same Wi-Fi.

1. On the iPhone, install **Expo Go** from the App Store.
2. On the computer, install **Node.js** (the LTS version) from nodejs.org.
3. Open a terminal and run:
   ```
   git clone https://github.com/claudiakitova/selfkeeper.git
   cd selfkeeper/mobile
   npm install
   npx expo start
   ```
4. A QR code appears. Point the iPhone's camera at it and tap the link. The app opens in Expo Go.

In Expo Go, the photo permission question says "Expo Go" instead of "Selfkeeper". That's normal; the real app says Selfkeeper. If the QR code doesn't connect (some networks block it), run `npx expo start --tunnel` instead.

## 2. An Expo account (free)

Expo builds the real app in its cloud, so you don't need a Mac or Xcode.

1. Sign up at expo.dev.
2. In `selfkeeper/mobile`, run `npx eas-cli@latest login`, then `npx eas-cli@latest init`. This links the app to your account and adds its project ID to `app.json`. Commit that change, or send me the ID and I'll add it.

## 3. An Apple Developer account ($99 a year)

You need it for TestFlight (testing on other people's iPhones) and for the App Store.

1. Enroll at developer.apple.com/programs/enroll, or in the **Apple Developer** app on your iPhone, which is usually quicker.
2. Choose **Individual** or **Organization**:
   - With Individual, the App Store shows your legal name as the seller.
   - With Organization, the App Store shows the organization's name. You need a registered company and a free D-U-N-S number, which takes longer.
3. Apple usually approves within a day or two.

The app's ID is `io.github.claudiakitova.selfkeeper`. It can be changed in `mobile/app.json` until the first upload. After that it's permanent.

## 4. The first real build, to TestFlight

On your computer, in `selfkeeper/mobile`:

```
npx eas-cli@latest build --platform ios --profile production
```

The first time, it asks you to sign in with your Apple ID and offers to create the signing certificate and profile. Say yes to each. The build runs in Expo's cloud and takes about 15–30 minutes. Then:

```
npx eas-cli@latest submit --platform ios --latest
```

This creates the app in App Store Connect (if it isn't there yet) and uploads the build. Within an hour it appears in TestFlight:

- You and your team (up to 100 people added in App Store Connect) install the **TestFlight** app and the build appears. No review needed.
- For anyone else (up to 10,000), add them as external testers, or make a public link. The first build goes through a short Beta App Review.

After this first build, the next ones can run from GitHub: add an `EXPO_TOKEN` secret to the repository (expo.dev → Account settings → Access tokens) and run **iphone-build** from the Actions tab. It builds and sends the new version to TestFlight.

## 5. The App Store

In App Store Connect, open the app and fill in:

| What | Where it is |
|---|---|
| Name, subtitle, description, keywords | [`mobile/store/listing.md`](../mobile/store/listing.md) |
| Support and marketing URL | `https://selfkeeper.app/` |
| Privacy policy URL | `https://selfkeeper.app/privacy/`, made from [`mobile/store/privacy-policy.md`](../mobile/store/privacy-policy.md) |
| App Privacy questions | "Data Not Collected" (details in [`review-notes.md`](../mobile/store/review-notes.md)) |
| Notes for App Review | [`mobile/store/review-notes.md`](../mobile/store/review-notes.md) |
| Age rating | Answer "None" or "No" to every question, and "Yes" to "Health or wellness topics": 9+ (`mobile/store/review-notes.md`) |
| Price | Free |
| Screenshots | See below |

App Store Connect asks for screenshots at the largest iPhone size it lists. The easiest way: on the biggest iPhone you can borrow (a Pro Max or Plus), open Selfkeeper, choose the made-up life, and take screenshots of My life, a year, a month, Places and People (side button + volume up). Made-up data keeps your own life out of the store.

## What comes next

1. Answers from Claude with your own key, for phones without their own AI: Selfkeeper would send only the question and the few lines that match, after showing them. Ask already finds those lines on the phone, and the phone's own AI writes answers where there is one.
2. Telegram without a computer. You sign in to Telegram inside Selfkeeper once, and it fetches your history straight from Telegram through its official export (the Takeout API that Telegram Desktop uses), then signs out. Needs a development build.
3. Finding the people in your photos on the phone. iPhone's own names for people in Photos aren't available to other apps, so naming happens in Selfkeeper.
4. Saving your notes as `my_events.csv` and `my_homes.csv`, and an encrypted copy in Files, so they can move to a computer.
