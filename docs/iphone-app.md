# The iPhone app

Selfkeeper for iPhone keeps your photos, chats, posts and music in one place, month by month, with where you lived, your trips, the people you talked to, and notes in your own words. You can ask it about your life and about what comes next. It sends nothing anywhere; the phone's own backup, if it's on, copies what the app keeps to iCloud.

[Get it on the App Store](https://apps.apple.com/app/selfkeeper/id6850451198). It's free, with no ads and no in-app purchases. For Android, see [The Android app](android-app.md).

<p align="center"><img src="images/iphone-app.png" alt="Six screens of the phone app with a made-up life: Me, Today, My story, a trip, Grandpa and My 2027" width="800"><br>Version 0.2.1, with the life of a made-up person</p>

This page describes version 0.2.1. After that it says [how to run the app from the code](#run-it-from-the-code-free) and [how a version gets to the App Store](#how-a-version-gets-to-the-app-store). The code is in [`mobile/`](../mobile/).

## What it does

In the app, the pages and questions are written in your voice, so their names say "I" and "my": "My story", "How I think", "What made me well". They are about you, the person whose phone it is.

### The first pages

- Before anything is read, four short pages say what the app is for, with the made-up Irene as the example: Reclaim your digital self, Ask it about your life, What it predicts, You decide what it says. Then "Where to start" offers four ways in: photos, more from this phone, chats, posts and music, or something you write. The full pages (what it knows, gives and predicts, how it works, how long it takes) are under Me, in My data, What's kept, and privacy.
- You can look around Irene's made-up life (from the [demo](../demo/)), with her photos, chats, posts and music, before sharing anything of yours. "Start with my own data" is there too.
- The app has three tabs: Me, My story and People. They stay at the bottom on the pages that open from them. Only Ask, a photo and a note you're writing take the whole screen.

### Me

- At the top is who you are in a few short lines, and one button to ask about your life with a question ready under it. A tap on "I'm Irene" changes the name.
- Under that is an open notebook. On the left is this day or week in another year: a note, a diary line, a talk with both sides, a post, or where you were with that day's photos. When the day has nothing, the memory comes from the days near it or from this month, and says so. "Show another" goes on to another year, and "Hide this" keeps that day from coming up again. On the right you write a line about today. It stays on that day in My story and comes back next year.
- "Today" has what's next, someone to write to, one question about your life, a birthday or a plan in the next two weeks, and this day in every other year.
- "How I think" shows your big choices (steps in your notes, jobs LinkedIn says you left, sentences where you say you decided), each with what you wrote around it about why, and what you say matters to you. It only quotes your notes, diary, posts and comments, each with its date. Nothing is summed up or guessed, and you can take out a line that says nothing about you.
- "What made me well" sets your good and hard months beside the rest of your life: trips, sleep, steps, who you wrote with most, where you worked and where you lived. It needs 6 months of a mood diary (Daylio, DailyBean). A month counts with 5 days of moods or more; a good month is in the top third of your own months and a hard one in the bottom third. Every line only counts ("2 of 2 were good, 0 hard"). It doesn't say what caused what, and it doesn't diagnose anything.
- "A letter to myself" is written now and closed until its day: in half a year, a year or five years. While it's closed, the app says only until when. The date is on My 2027, where your phone can remind you of it.
- My data shows how much is in, adds more, and says what's kept. Settings is beside it.

### My story

- Your past in order: chapters by where you lived, the years inside each with one picture a year, then months and photos. A year or month shows your notes first, then trips, work, where you were, who you talked to, what you listened to, watched and read, and your posts, diary, calendar and searches, folded until you open them. Sleep and steps are there when you add Apple Health's export or Google Fit's Takeout.
- Trips and Places are views of the same story. In Places, a country opens with its towns and the years you were there. You can rename a country or a town, move a town to another country, take it off and put it back, say when you were first there, and add places you've been to. That changes the list and the number of countries, not your photos or trips.
- What the app guessed wrong, you can say on the spot: "Not a trip" on a trip, "Not my home" on Where I lived (or "It was my home", with its dates), and "This isn't right" on a change. Each has a way back. What you say about where you lived wins over the guess.
- Above the years are slow changes you may not have noticed (the language you search in, AI chats beside searches, new music), one big theme that has gone quiet, with the last thing you wrote about it, and stories you tell often: you give one a name, and the phone finds every day it was told. A change shows only with three full years of data and when chance wouldn't do the same.
- "Date unknown", under the years, lists books and shows when nothing says which day or year you read or watched them. When you remember, you can say when ("2009", "summer 2009"), and the book moves to that year.
- "My life so far" lists the years, photos, people, messages, trips, countries and homes, your first photo, your longest trip, and who you wrote to most. Each number opens what it counts.

### People

- Your people come first (the ones you choose, or the app's guess until you do), then who you're in touch with lately, who you've drifted from, and everyone you wrote to, with a field to find someone.
- Each person has a page: since when you talk and how much, your busiest years and months, your notes and posts that name them, your latest replies to them, and a button to draft a reply. You can change their name, write who they are, the other names you call them and their phone number, and take them off People and put them back.
- When two names may be one person, a "Same person?" card asks, and opens the messages with each so you can tell. If you're not sure, you skip them. "Combine with another name" on a person's page joins two names without being asked.
- Someone who never wrote to you here, like a grandmother or a neighbor, you add by hand. A name is enough.
- When you write that someone died, or that it's over between you, their page asks once whether that is so. Until you answer, it offers nothing to write and wishes nobody a happy birthday.
- "I could write first" has people you haven't written to in a long time, with the last thing you wrote each other and how it went the other times you wrote first, and plans you both said yes to that never got a day, with evenings that are free in your calendar. You pick the words, choose where they go, and press send there. Someone who died, or whom you keep out of Today, is never offered.

### What comes next

- "My 2027" lists the dates your data already knows: birthdays, with the age when a note or a contact has it, how many years since you met someone, moved, adopted a cat, took a trip or began a job, the day a thousand days have passed since the big ones, what you planned, and what is in your phone's calendar. Under each date is what you wrote back then. A tap shows up to three of those earlier times with your words and photos, opens that person, trip or day, and starts a plan for it. From November the page opens on the next year.
- "Remind me", on a date or a plan, lets the iPhone say it at 10 in the morning: a month before, a week before, the day before or on the day. "My reminders" lists them all. Nothing is set until you choose it.
- What another line of yours ended stays away: no birthday after a funeral, no anniversary after a divorce, and nothing about an illness or from a time you handle with care.
- When few birthdays are known, Me asks for three. "Not now" ends the question for good.
- "Ahead of me" is for what you write down yourself, so it works on the first evening too:
  - "What am I worried about?" stays closed until the day after, then asks once how it really was.
  - Big things you want have one small first step each, until they happened or you let them go.
  - "Do I expect to move?" takes your answer first, then shows how it went for people of your age who said the same in a US study (NLSY97), and asks you again a year later.
  - "Places that keep coming up" are towns from your searches and posts of the last three months, to plan or to call a daydream.
  - "On my list" has your chores, typed or from the reminders without a date, with a clock that goes on while the phone is locked.
- A count shows only from eight cases on, and says from what it was counted. Something hard you write down is kept, not counted and never brought up, and for three months after a death nothing asks how it was.

### Ask

You type a question in the big field on Me, or say it. The answer is a line of yours with its day, said once. Under it, "More from May 14, 2026" opens what else you have from that day, and "See everything" the other lines that match.

- It understands everyday words ("vacation" finds your trips, "who" finds your people), everyday dates ("last summer", "3 years ago"), one-word questions ("job", "wedding") and slips of the finger. When it isn't sure, it says so and shows the lines that come closest, and under a "why" how that talk went on. When there are none, it says "I couldn't find it here". You can write the answer down, or put your question back in the field with "Change my question" and change a word of it.
- An answer is a line of yours, told as it is with its day, or something counted from your lines. Before it's shown, it's checked against your question, and when nothing says so, you see the lines that come closest. The words they share with your question are marked, also when a line is in the other language. A line with a password or a code is never marked.
- When the phone's own AI says no to an answer, Ask shows you the line and asks "Is this it?" After "Yes", the AI isn't asked about that line under that question again; when your life has something newer, that is found first, as before. After "No", that line is never the answer to that question again. You take either back in "Everything I wrote". Ask doesn't ask this where your question or the line tells of a death, an illness, violence or a breakup, as far as the words say so.
- "More from" a day never shows someone who passed away and isn't in your question, someone you keep out of Today, a time you handle with care, or something hard under an answer that isn't about it.
- On an iPhone with Apple Intelligence (iOS 26 or later), Apple's model checks the answer on the phone, and can look through those closest lines and choose the one that answers. It writes nothing itself. Apple Intelligence doesn't read Russian.
- On other iPhones, and for questions in Russian, a small model that comes with the app (38 MB, `mobile/modules/small-model`) checks an answer that was found by its words, and takes it back when it doesn't fit the question. It chooses and writes nothing, and it runs on the phone too. In Expo Go no model checks the answers.
- It reads your chats too: each reply of yours with the message before it, what nobody answered, what you wrote first and what was said in groups, each with who wrote it. Chat lines take up to a third of what's found.
- A question that asks why, like "Why did I leave Studio Kran?", also finds what you wrote in the month before and after.
- A question about one day ("What did I do yesterday?", "What did Mom write on May 9, 2021?") is answered by that day only: your own words first, then where your photos were taken and whom you wrote with. When nothing is from that day, it names the nearest day that has something.
- Your notes answer in more words than you wrote them in: "How old is Oskar?" counts from "Oskar was born", and "Where did I put my passport?" finds the note that says where it is. "My boss" is the person whose page says so.
- Questions about people are counted from your chats or told in their words: "Who is Leo?", "Who writes more, Anna or me?", "Who misses me?", "What do people like about me?", "Who have I known the longest?" When Ask picks the person itself, as for "What was 2024 like?" or "Who is my best friend?", it never names someone who passed away or someone you keep out of Today. When you ask who you wrote with most, everyone counts.
- Questions about you are counted too: "What are my habits?", "What do I do on Sundays?", "What do I like?", "What was my most unusual month?" It names a month with many more photos, messages or steps than any of the twelve before, never one with fewer, and never one with a death or a hospital in your notes.
- Questions about what comes next get the dates it already knows, what you wrote down, and how it went before: "What's coming in 2027?", "How will a new job go?", "Will I go to Porto?", "Will an old friend write back?", "Where will I go next?" "Predict my 2027" gets one card: the place you'll probably go to and why, whether what worries you will go better, whether an old friend will write back, how many of your wishes come true, and the dates that are sure. Each line has its count and opens its page, and one with too few cases stays away. It predicts nothing about health, steps, moods, love or money. An illness or a death gets no count.
- Questions that plan something get what is here already, not advice: "What should I do this weekend?", "Where should I go next?", "When should I take a vacation?", "What should I give Anna for her birthday?", "What helps me sleep?" Under most answers is a button to write the plan down.
- Questions asked in a dark moment ("Why am I so lonely?", "Is it my fault?") get a kind line somebody wrote you, the people you could write to, and a quiet way to a helpline.
- Questions about Selfkeeper itself ("Is this private?", "How do I add WhatsApp?") get a sentence or two and a button to the page that says more. "What does Google know about me?" lists what was in the copy Google gave you, and the same for other services.
- The microphone uses the phone's own speech recognition, set never to send your voice anywhere. It shows where the phone can turn speech into text without the internet.
- "Draft my reply to a message" writes the way you would. You paste a message someone sent you, and it finds your replies to messages like it in your chats with one person at a time (Telegram, WhatsApp, Messenger, Instagram, Signal, text messages). With Apple Intelligence it writes a new reply from those, a few counted notes on how you write (the usual length, capitals, periods, emoji) and the lines of your life that match; a sentence with a date or number it wasn't given is left out. Without it, you see what you really answered. Nothing is trained, and you send the reply yourself.

### A hard day

- "I'm having a hard day" opens a short, calm page: who you are, your people with a button to call the one you choose, "Write to someone close", which opens your messages with "I'm having a hard day. Can you call me today, or write back?" and sends nothing by itself, something good from your life, and notes you left yourself for such a day. Its last row is urgent help: your own people, emergency numbers and crisis lines.
- Ask shows the same when a question or a message you paste may mean someone is in danger. Then it searches nothing and asks no AI. When a line you write anywhere else is that heavy, the way to a person stands right under it.

### Adding your data

- Photos: the app reads the day and place of every photo in the library, except screenshots. Photos aren't copied or sent anywhere.
- "From this phone": Health (sleep, steps, workouts, moods and period dates), Calendar, Reminders and Contacts (birthdays and numbers of people you have messages with) come in by themselves, each once you turn it on. The app only reads them (`modules/phone-records`). When you turn one off, you choose whether what came in stays. What comes from Health is left out of the iCloud backup.
- Messages and notes: an iPhone gives these to no app by itself, so they come through Apple's Shortcuts app. One shortcut, "Bring to Selfkeeper", finds your messages (iOS 26 or later) and your notes and hands them to the app, all on the phone, 500 messages at a time. You can stop it and go on later. On iOS 27 it can also run whenever you open the app. The app opens the shortcut's iCloud link (`SHORTCUT` in `mobile/src/core/bring.ts`), and the same signed shortcut is in the app as a file (`mobile/assets/shortcut`) for days when Apple's server doesn't answer. `mobile/plugins/shortcuts/build.py` writes the same steps, so what it does can be read there.
- WhatsApp: Export chat, Without media, then Selfkeeper in the list. The app shows whose chat it is and asks before it reads it. Any zip, text, JSON, CSV or calendar file can be sent the same way. A note sent from Notes as Markdown opens as a note of yours, and you choose its day.
- Copies from services: "Add to my digital self" has plain steps for each service, a button that opens its page, and "Add files" for the download. The app reads WhatsApp, Telegram, Messenger, Instagram and Signal chats, Google location history and Timeline, Facebook, Instagram and X posts, stories and comments, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, Google searches, ChatGPT, Claude and Gemini chats, time trackers, mood diaries, Flo, Android texts, diaries (Apple's Journal, Day One, Journey), Snapchat, TikTok, Letterboxd, StoryGraph, and `my_events.csv`, `my_homes.csv` and `my_trips.csv`. Zips can be any size: only the text files inside are taken out, never the photos or videos.
- A file from an app Selfkeeper doesn't know, such as Reddit, Strava, a bank or an old diary, can be added too. The app looks for lines with a date in tables, data files, text, Word, web pages, saved emails, routes (GPX) and PDFs with real text, shows you three of them and asks "Is this mine? What is it?" It takes the lines as they are: a run from Strava is a line on its day, not a chart. Without dates it can't tell where in your life a file goes, and a scanned page is a picture, so then it says that nothing came in.
- From your computer: Send to my phone shows a QR code, and Open in Selfkeeper brings in what the computer read over the home Wi-Fi, Gmail and very big exports included. The file (`selfkeeper exports --snapshot my-life.selfkeeper.json`) can also be added under Add files. Photos in it are counts by month and place, and nothing is counted twice. It has the time of each message, which Ask says only when you ask for it ("What time did Leo text me on March 3?"). Somebody you wrote about on the phone keeps your words when a newer file calls them by another name. What the file holds is described in `toolkit/selfkeeper/README.md`. Gmail's `.mbox` and a Health export over 150 MB are read on a computer.
- When what you added is six months old, My data says so and shows which services are worth a new copy. What is in two copies counts once.

### What you can correct, hide and delete

- "This isn't right", under an answer in Ask and on a day in My story, shows the lines it came from. You can move a line to another day, change its words or take it out, and a newer copy of the file doesn't undo that. The file itself never changes, and one tap brings back what it says. If you said "Yes" to "Is this it?", you take it back here too.
- "Take out a chat or a service" takes one chat, or everything from one service, off every page and out of Ask. A newer copy doesn't bring it in again, and "Bring it back" does.
- "What comes up by itself", in Settings, has a switch for each thing the app shows without being asked: memories, dates, people to write to, one thing for today, and questions. Under the switches is everything you hid, each with a way to bring it back. What you turn off stays in My story and in Ask.
- "Everything I wrote", under My data, has all you typed in the app on one page, with a search, and the questions in Ask you said yes or no to. A tap on a line lets you change it or remove it.
- What you typed can be saved as a file, under What's kept, and privacy. It's one web page that opens in any browser, and Add files on another phone reads it back.
- A lock, off until you turn it on in Settings, opens Selfkeeper with Face ID, a fingerprint or the phone's passcode.
- Settings ends with a red box, "Danger zone", where everything can be deleted. It says first what goes.

The phone reads files exactly as the computer does. The app's tests replay every case the toolkit's own tests check, and the made-up person's whole folder of exports, and compare the results with the Python code's: places, homes, trips, chats, posts, music and the rest.

## Run it from the code (free)

You need a computer (Mac or Windows) and your iPhone on the same Wi-Fi.

1. On the iPhone, install Expo Go from the App Store.
2. On the computer, install Node.js (the LTS version) from nodejs.org.
3. Open a terminal and run:
   ```
   git clone https://github.com/claudiakitova/selfkeeper.git
   cd selfkeeper/mobile
   npm install
   npx expo start
   ```
4. A QR code appears. Point the iPhone's camera at it and tap the link. The app opens in Expo Go.

In Expo Go, the photo permission question says "Expo Go" instead of "Selfkeeper". If the QR code doesn't connect (some networks block it), run `npx expo start --tunnel` instead.

These need a real build of the app and don't work in Expo Go: Ask's answers checked by Apple Intelligence or by the small model, replies written by Apple Intelligence, the microphone in Ask, Face ID, "From this phone", the shortcut for messages and notes, and sending a chat straight from WhatsApp.

## How a version gets to the App Store

These are the steps I use. If you build your own version from this code, you need your own accounts, and your own name and app ID in `mobile/app.json`. The ID can't be changed after the first upload.

### 1. An Expo account (free)

Expo builds the app in its cloud, so you don't need a Mac or Xcode. Sign up at expo.dev. In `selfkeeper/mobile`, run `npx eas-cli@latest login`, then `npx eas-cli@latest init`, which links the app to your account and adds its project ID to `app.json`.

### 2. An Apple Developer account ($99 a year)

Enroll at developer.apple.com/programs/enroll, or in the Apple Developer app on an iPhone, which is usually quicker. Apple usually approves within a day or two.

- With Individual, the App Store shows your legal name as the seller.
- With Organization, it shows the organization's name. You need a registered company and a free D-U-N-S number, which takes longer.

### 3. A build, to TestFlight

In `selfkeeper/mobile`:

```
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --latest
```

The first time, it asks you to sign in with your Apple ID and offers to create the signing certificate and profile. Say yes to each. The build takes about 15–30 minutes, and within an hour of the upload it appears in TestFlight:

- Up to 100 people added in App Store Connect can install it right away, with no review.
- For anyone else (up to 10,000), add them as external testers or make a public link. The first build goes through a short Beta App Review.

The small model that checks answers and the engine that runs it are too big for git. `npx expo prebuild`, which Expo's cloud runs too, brings them in ([`mobile/plugins/small-model/files.js`](../mobile/plugins/small-model/files.js)): the model from this repository's release `small-check-1`, ONNX Runtime from nuget.org. Each file is checked, and the build stops when one is missing or isn't the right one.

With an `EXPO_TOKEN` secret in the repository (expo.dev → Account settings → Access tokens), the iphone-build workflow in the Actions tab does the same.

### 4. The App Store

| What | Where it is |
|---|---|
| Name, subtitle, description, keywords, what's new | [`mobile/store/listing.md`](../mobile/store/listing.md) |
| Screenshots | Ten pictures, 1320 x 2868, in the order in [`listing.md`](../mobile/store/listing.md), all with the made-up life |
| Support and marketing URL | `https://selfkeeper.app/` |
| Privacy policy URL | `https://selfkeeper.app/privacy/`, made from [`mobile/store/privacy-policy.md`](../mobile/store/privacy-policy.md) |
| App Privacy questions | "Data Not Collected" (details in [`review-notes.md`](../mobile/store/review-notes.md)) |
| Notes for App Review | [`mobile/store/review-notes.md`](../mobile/store/review-notes.md) |
| Age rating | "None" or "No" to every question, and "Yes" to "Health or wellness topics": 9+ |
| Price | Free |

## What I want to add next

1. Answers from Claude with your own key, for phones without their own AI: Selfkeeper would send only the question and the few lines that match, after showing them to you.
2. Finding the people in your photos on the phone. iPhone's own names for people in Photos aren't available to other apps, so naming would happen in Selfkeeper.
3. Saving your notes as `my_events.csv` and `my_homes.csv`, and an encrypted copy in Files, so they can move to a computer.
