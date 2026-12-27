<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/lockup-dark.svg">
    <img src="docs/images/lockup.svg" alt="Selfkeeper" width="380">
  </picture>
</p>

<h3 align="center">Reclaim your data and start your digital self: everything about you in one place, on your own device</h3>

<p align="center"><a href="https://selfkeeper.app">selfkeeper.app</a></p>

<p align="center">
  <a href="https://github.com/claudiakitova/selfkeeper/actions/workflows/tests.yml"><img src="https://github.com/claudiakitova/selfkeeper/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
  <a href="https://github.com/claudiakitova/selfkeeper/releases/latest"><img src="https://img.shields.io/github/v/release/claudiakitova/selfkeeper?label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/claudiakitova/selfkeeper" alt="MIT license"></a>
</p>

Your photos, chats and posts are held by a dozen companies, and you only see them through their apps. Selfkeeper is how you take them back and put them together into one archive that you own and can read, search and correct.

<p align="center"><img src="docs/images/demo.gif" alt="The computer app: getting the data, making the page, which opens in the browser, and asking a question" width="520"><br>The computer app, with made-up data</p>

<p align="center"><img src="docs/images/iphone-app.png" alt="Six screens of the phone app: Me, Today, My story, a trip, Grandpa and My 2027" width="800"><br>The phone app, version 0.2, with made-up data</p>

## Make your page

Selfkeeper reads a folder of exports and writes one HTML page: your life by year and month, with where you were, who you talked to, and what you posted, listened to, read and watched. This part works offline and sends nothing anywhere.

It reads photos, Telegram, WhatsApp, Messenger, Instagram and Signal chats, Android texts, iPhone messages and calls, sent Gmail, Google location history, Facebook, Instagram and X posts, Instagram stories, your comments, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, Google searches, ChatGPT, Claude and Gemini chats, Snapchat, TikTok, diaries (Apple Journal, Day One, Journey), Letterboxd, StoryGraph, time trackers, mood diaries, Apple Health, Google Fit, Flo, and notes you write yourself. Zips can stay zipped. [Details](toolkit/selfkeeper/).

### The app (Windows, Mac)

1. Download it for [Windows](https://github.com/claudiakitova/selfkeeper/releases/latest/download/Selfkeeper-Setup.exe) or [Mac](https://github.com/claudiakitova/selfkeeper/releases/latest/download/Selfkeeper.dmg). On Windows, open the file and it installs. On a Mac, open it and drag Selfkeeper to Applications.
2. Open Selfkeeper. Under **Get your data**, ask each service for a copy of your data. The app moves each export into your folder when it arrives, and copies your messages and photos from an iPhone backup.
3. Choose the folder with your exports, and press "Make my page". The page opens in your browser.
4. To find the people in your photos, press **Find faces**.
5. To ask a question about your life, type it in the same window.

The Mac app is for Macs with an Apple chip (M1 or later). The app isn't signed, so your computer asks before it opens it the first time:
- Windows: "Windows protected your PC" → **More info** → **Run anyway**.
- Mac: open it once and close the warning, then System Settings → **Privacy & Security** → **Open Anyway**. On older versions of macOS: right-click the app → **Open** → **Open**.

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

Or run it from a copy of this repository. It needs Python 3.10 or newer and nothing else. With Pillow and pillow-heif (`pip install pillow pillow-heif`), it also reads the dates and places stored inside photos, iPhone photos included.

Try it on the made-up [demo](demo/) data:

```
python toolkit/selfkeeper/selfkeeper.py demo/exports --out demo/life.html
```

Then on your own exports:

```
python toolkit/selfkeeper/selfkeeper.py path/to/your/exports --out my-life.html
```

## On your phone

The phone app keeps your photos, chats, posts and music in one place, month by month, with your trips, where you lived, the people you talked to, a memory for each day, notes and plans in your own words, and answers to questions about your life. It reads the same exports as the computer version and sends nothing anywhere. For iPhone, it's [on the App Store](https://apps.apple.com/app/selfkeeper/id6850451198). For Android, it's [available for testers](docs/android-app.md#1-try-it-on-your-android-phone-free) on Google Play. [What the phone app does](docs/iphone-app.md)

## People in your photos

Selfkeeper can find the faces in your photos, group the same person across photos, and let you name each group once. After that, your page shows who is in your photos each month, and you can ask about them. It runs on your computer with OpenCV's face models; no photo leaves it. In the app, press **Find faces** after making your page. [Details](toolkit/selfkeeper/#people-in-your-photos).

## Places and trips

Photos with a location, and Google location history, are named by town, using [GeoNames](https://www.geonames.org/). Selfkeeper works out where home was each month and lists the trips away from it, with the places, days and photos. If it gets home wrong, write where you lived in `my_homes.csv`. [Details](toolkit/selfkeeper/#places-and-trips).

## Ask a question

Ask a question about your life and get an answer from your own records, with the records it used. In the app, type it under "Ask about your life". With the script:

```
python toolkit/selfkeeper/ask.py path/to/your/exports "When did I meet Leo?"
```

With no AI, it shows the records that match, and nothing leaves your computer. For a written answer, add a model you choose: one on your own computer (`--ollama gemma3`) or Google Gemini with your own key (`--gemini`). Every sentence of an answer has to cite a record, and a sentence with a date or number that isn't in its records is left out. A question that asks why also finds what you wrote around the time it happened. Ask reads what you wrote in your chats too, and those lines never go to Gemini. [Details](toolkit/selfkeeper/#ask-a-question).

## How I think

The page also shows my big choices, each with what I wrote around it about why, and what I say matters to me. It uses only my own words, quoted with their dates. [Details](toolkit/selfkeeper/#how-i-think).

## What made me well

With a mood diary of six months or more, the page sets my good and hard months beside my trips, sleep, steps, people, work and homes. It only counts, and it doesn't diagnose anything. [Details](toolkit/selfkeeper/#what-made-me-well).

## My twin

A reply to a message, written the way I write. From my chats with one person at a time, Selfkeeper keeps each reply I wrote with the message before it. For a new message it finds the ones most like it and shows what I answered:

```
python toolkit/selfkeeper/twin.py path/to/your/exports "See you at 7?"
```

With a model on your own computer (`--ollama gemma3`), it drafts a new reply from those. Nothing is trained, and nothing leaves the computer. The phone app does the same with the phone's own AI. [Details](toolkit/selfkeeper/#my-twin).

## Getting your data

- In the app, Get your data opens each service's download page, moves each export from your Downloads folder into your folder when it arrives, and copies iMessage, texts and every WhatsApp chat from an iPhone backup on your computer. From version 0.2.2 it copies your calls too, which are only in an encrypted backup. [Details](toolkit/selfkeeper/#getting-your-data).
- [How to download it](docs/download-your-data/), step by step.
- [Every source I know of](docs/sources.md), and which ones Selfkeeper reads.
- [How much to collect](docs/collecting.md). An afternoon is enough to start.

## The method

- [The approach](docs/approach.md): ten steps, and what went wrong while I built a 20-year archive.
- [Start small](docs/start-small.md): a first week.
- [Privacy](docs/privacy.md) and [encrypted backup](docs/backup.md).
- [Readable on a hard day](docs/readable-on-a-hard-day.md): how I write pages so they're easy to read when I'm tired or unwell.
- [What it's useful for](docs/uses.md), including [memory loss](docs/memory-loss.md) (with sources).
- [Why not just give an AI access to my accounts?](docs/why-not-just-connect-ai.md)
- [Similar projects](docs/alternatives.md).
- [Claude Code skills](skills/) that build and review an archive with you.

## Rules I follow

1. Original files are never changed. Everything else is made from them and can be rebuilt.
2. What I say about my own life beats what a program worked out. My corrections survive every re-import.
3. Every fact links to the record it came from.
4. Pages use plain words and real dates. Nothing technical.
5. Data stays on my computer unless I decide to send it somewhere.
6. Open formats, encrypted backups in more than one place, and a restore I've tested.

## Status

Selfkeeper is the public part of the archive I use for my own life.

## About

Made by [Claudia Kitova](https://github.com/claudiakitova). [MIT License](LICENSE). To contribute, see [CONTRIBUTING](CONTRIBUTING.md).
