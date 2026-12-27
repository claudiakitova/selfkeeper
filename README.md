<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/lockup-dark.svg">
    <img src="docs/images/lockup.svg" alt="Selfkeeper" width="380">
  </picture>
</p>

<h3 align="center">Reclaim your data and start your digital self: everything about you in one place, on your own device</h3>

<p align="center"><a href="https://selfkeeper.app">selfkeeper.app</a></p>

<p align="center">
  <a href="https://github.com/claudiakitova/selfkeeper/actions/workflows/tests.yml"><img src="https://github.com/claudiakitova/selfkeeper/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests"></a>
  <a href="https://apps.apple.com/app/selfkeeper/id6850451198"><img src="https://img.shields.io/itunes/v/6850451198?label=App%20Store" alt="Version in the App Store"></a>
  <a href="https://github.com/claudiakitova/selfkeeper/releases/latest"><img src="https://img.shields.io/github/v/release/claudiakitova/selfkeeper?label=Windows%20and%20Mac" alt="Version for Windows and Mac"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/claudiakitova/selfkeeper" alt="MIT license"></a>
</p>

Your photos, chats and posts are held by a dozen companies. You only see them through their apps, and the companies use them to guess what you'll do next. Selfkeeper puts your own copy together in one place, where you can read it, correct it, and ask it about your past, your present and what may come next.

There is an app for iPhone and Android, and one for Windows and Mac. Both are free, with no ads, no in-app purchases and no account.

## On your phone

<p align="center"><img src="docs/images/iphone-app.png" alt="Six screens of the phone app: Me, Today, My story, a trip, Grandpa and My 2027" width="800"><br>Version 0.2.1, with the life of a made-up person</p>

- iPhone: [get it on the App Store](https://apps.apple.com/app/selfkeeper/id6850451198)
- Android: [become a tester on Google Play](docs/android-app.md#1-try-it-on-your-android-phone-free)

Photos are enough to start. The app reads the day and place of each one, and works out your trips and the places you lived. Then you can add your chats, posts, music and health, and write notes of your own.

You can ask it:

- When did I meet Leo?
- How did I sleep last month?
- Who am I losing touch with?
- What's coming in 2027?

From version 0.2.1 it also predicts:

- Where will I go next?
- Will my wishes come true?
- Will it be as bad as I think?
- Will an old friend write back?

For a prediction it counts how such things went in your life before, and shows you the count. When the answer isn't in your data, it says it doesn't know.

The app sends nothing anywhere. If your phone's own backup is on, the backup includes what the app keeps. [Everything the phone app does](docs/iphone-app.md)

## On your computer

<p align="center"><img src="docs/images/demo.gif" alt="The computer app: getting the data, making the page, which opens in the browser, and asking a question" width="520"><br>The app for Windows and Mac, with the same made-up person</p>

Here Selfkeeper reads a folder of exports and writes one HTML page: your life by year and month, with where you were, who you talked to, and what you posted, listened to, read and watched. Making the page works offline and sends nothing anywhere.

### The app

1. Download it for [Windows](https://github.com/claudiakitova/selfkeeper/releases/latest/download/Selfkeeper-Setup.exe) or [Mac](https://github.com/claudiakitova/selfkeeper/releases/latest/download/Selfkeeper.dmg). On Windows, open the file and it installs. On a Mac, open it and drag Selfkeeper to Applications.
2. Open Selfkeeper. Under "Get your data", ask each service for a copy of your data. The app moves each export into your folder when it arrives, and copies your messages, calls and photos from an iPhone backup.
3. Choose the folder with your exports, and press "Make my page". The page opens in your browser.
4. To find the people in your photos, press "Find faces".
5. To ask a question about your life, type it in the same window.

The Mac app is for Macs with an Apple chip (M1 or later). The app isn't signed, so your computer asks before it opens it the first time:

- Windows: "Windows protected your PC" → More info → Run anyway.
- Mac: open it once and close the warning, then System Settings → Privacy & Security → Open Anyway. On older versions of macOS: right-click the app → Open → Open.

### The script

Install it with [pipx](https://pipx.pypa.io) (Python 3.10 or newer):

```
pipx install selfkeeper
selfkeeper path/to/your/exports --out my-life.html
selfkeeper-ask path/to/your/exports "When did I meet Leo?"
selfkeeper-twin path/to/your/exports "See you at 7?"    # how you answered messages like this
selfkeeper-app    # the window
selfkeeper-faces scan path/to/your/exports    # find the people in your photos
selfkeeper-collect    # the exports waiting in your Downloads folder
selfkeeper-iphone path/to/your/exports    # copy your messages from an iPhone backup
```

Selfkeeper was called Lifekeeper until December 2026. If you installed lifekeeper, remove it first with `pipx uninstall lifekeeper`.

You can also run it from a copy of this repository, with Python and nothing else. With Pillow and pillow-heif (`pip install pillow pillow-heif`), it reads the dates and places stored inside photos, iPhone photos included. Try it on the made-up [demo](demo/) data first:

```
python toolkit/selfkeeper/selfkeeper.py demo/exports --out demo/life.html
```

### What it reads

Photos, Telegram, WhatsApp, Messenger and Instagram chats, Android texts, iPhone messages and calls, sent Gmail, Google location history, Facebook, Instagram and X posts, Instagram stories, your comments, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, Google searches, ChatGPT chats, time trackers, mood diaries, Apple Health, Google Fit, Flo, and notes you write yourself. Zips can stay zipped. [Details](toolkit/selfkeeper/#what-it-reads)

Signal, Snapchat, TikTok, Claude and Gemini chats, diaries (Apple Journal, Day One, Journey), Letterboxd and StoryGraph are newer than version 0.2.2, so the download and `pipx install selfkeeper` don't read them yet. The code here does:

```
pipx install --force git+https://github.com/claudiakitova/selfkeeper
```

### What you get

The page names the places in your photos and location history by town, using [GeoNames](https://www.geonames.org/). It works out where home was each month, and lists your trips with their days and photos. If it gets home wrong, write where you lived in `my_homes.csv`. [Details](toolkit/selfkeeper/#places-and-trips)

It can find the faces in your photos and group the same person across photos. You name each group once, and then the page shows who is in your photos each month. This runs on your computer with OpenCV's face models, and no photo leaves it. [Details](toolkit/selfkeeper/#people-in-your-photos)

A section called "How I think" shows your big choices, each with what you wrote around that time about why, and what you say matters to you. It only quotes your own words, with their dates. [Details](toolkit/selfkeeper/#how-i-think)

A section called "What made me well" needs a mood diary of six months or more. It sets your good and hard months beside your trips, sleep, steps, people, work and homes. It only counts, and it doesn't diagnose anything. [Details](toolkit/selfkeeper/#what-made-me-well)

The phone app has both as pages with the same names.

### Ask a question

You get an answer from your own records, with the records it used. In the app, type your question under "Ask about your life". With the script:

```
python toolkit/selfkeeper/ask.py path/to/your/exports "When did I meet Leo?"
```

With no AI, it shows the records that match, and nothing leaves your computer. For a written answer, add a model you choose: one on your own computer (`--ollama gemma3`) or Google Gemini with your own key (`--gemini`). Every sentence of an answer has to cite a record, and a sentence with a date or number that isn't in its records is left out. A question that asks why also finds what you wrote around the time it happened. Ask reads what you wrote in your chats too, and those lines never go to Gemini. [Details](toolkit/selfkeeper/#ask-a-question)

### Draft a reply

Selfkeeper helps you answer a message the way you usually do. It keeps each reply you wrote in your chats with one person, together with the message before it. For a new message it finds the ones most like it and shows what you answered:

```
python toolkit/selfkeeper/twin.py path/to/your/exports "See you at 7?"
```

With a model on your own computer (`--ollama gemma3`), it drafts a new reply from those. Nothing is trained, and nothing leaves the computer. The phone app does the same with the phone's own AI. [Details](toolkit/selfkeeper/#my-twin)

## Getting your data

- [How to download it](docs/download-your-data/) from each service, step by step.
- [Every source I know of](docs/sources.md), and which ones Selfkeeper reads.
- [How much to collect](docs/collecting.md). An afternoon is enough to start.
- [What the computer app can fetch for you](toolkit/selfkeeper/#getting-your-data), such as every WhatsApp chat from an iPhone backup.

## How I built my own archive

Selfkeeper is the public part of the archive I use for my own life.

- [The approach](docs/approach.md): ten steps, and what went wrong while I built a 20-year archive.
- [Start small](docs/start-small.md): a first week.
- [Privacy](docs/privacy.md) and [encrypted backup](docs/backup.md).
- [Readable on a hard day](docs/readable-on-a-hard-day.md): how I write pages so they're easy to read for someone who is tired or unwell.
- [What it's useful for](docs/uses.md), including [memory loss](docs/memory-loss.md) (with sources).
- [Why not just give an AI access to your accounts?](docs/why-not-just-connect-ai.md)
- [Similar projects](docs/alternatives.md).
- [Claude Code skills](skills/) that build and review an archive with you.

## Rules I follow in Selfkeeper

1. Your original files are never changed. Everything else is made from them and can be rebuilt.
2. What you say about your life beats what the program worked out. Your corrections survive every re-import.
3. Every fact links to the record it came from.
4. Pages use plain words and real dates. Nothing technical.
5. Your data stays on your device unless you decide to send it somewhere.

## About

Made by [Claudia Kitova](https://github.com/claudiakitova). [MIT License](LICENSE). To contribute, see [CONTRIBUTING](CONTRIBUTING.md). If something doesn't work, [open an issue](https://github.com/claudiakitova/selfkeeper/issues) without your own data in it, or write to hello@selfkeeper.app.
