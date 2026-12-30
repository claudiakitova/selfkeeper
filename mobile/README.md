# Selfkeeper for iPhone and Android

The phone version of Selfkeeper: your photos, chats, posts and music in one place, month by month, with trips, homes, people, a memory for each day, notes and plans of your own, and answers to questions about your life. It reads the same exports as the computer version, and sends nothing anywhere (the phone's own backup, if it's on, copies what the app keeps to iCloud or the Google account). For what it does and how to get it onto an iPhone, see [docs/iphone-app.md](../docs/iphone-app.md); for Android, [docs/android-app.md](../docs/android-app.md).

It's an [Expo](https://expo.dev) app (React Native, TypeScript), SDK 58. Everything but the phone's own AI and Ask's microphone is in Expo Go, so it runs on an iPhone or an Android phone without a build. Answers checked and chosen by Apple Intelligence or Gemini Nano need a build of the app (`modules/on-device-model`); in Expo Go, Ask shows the lines that match.

## Run it

```
npm install
npx expo start          # scan the QR code with the iPhone's camera (on Android, in the Expo Go app); it opens in Expo Go
npx expo start --web    # the screens in a browser, with the made-up life (photos can't be read there)
```

## Check it

```
npm test                # places, dates and the timeline against the Python toolkit
npm run typecheck
npx expo lint
```

The tests need nothing but Node 22.

## How it's put together

| Folder | What's in it |
|---|---|
| `src/core/` | Plain TypeScript with no phone code, tested with Node: the export readers (`readers.ts`), what makes two copies of an export count once (`copies.ts`), how far each service goes and what a newer copy brought (`newer.ts`), zips of any size (`zip.ts`), Python-like text and CSV (`text.ts`), places, homes and trips (`places.ts`), the timeline (`life.ts`), On this day, life so far, lately and coming up (`moments.ts`), Ask's records, search and answer check (`ask.ts`), How I think (`think.ts`), What made me well (`well.ts`), the twin's past replies, voice notes and reply check (`twin.ts`), the made-up life and the list of services. |
| `src/data/` | The phone: reading the photo library, taking in downloads from Files (`imports.ts`), keeping JSON files in the app's folder, loading the town list, and Irene's made-up life (`sample-life.json`, made by `npm run sample`). |
| `src/ui/` | Shared pieces: the colors, text, cards, buttons, and the state every screen shares (`LifeContext`). |
| `src/app/` | The screens, one file each ([Expo Router](https://docs.expo.dev/router/introduction/)): the three tabs in `(tabs)/` (Me, My story, People), each in its own folder, and beside them `(me,people,story)/` with the screens that open inside every tab with the tab bar still showing (Today, a year, a month, a person, Ask, Add to my digital self and the rest). A photo, a note and How Selfkeeper works are outside `(tabs)/` and cover the whole screen. The first screen, before anything is read, is in `src/ui/start.tsx` and `src/ui/intro.tsx`. |
| `modules/` | `on-device-model`, a small local Expo module that checks Ask's answers and writes the twin's replies: Apple's Foundation Models with Apple Intelligence on iPhone (Swift), and Gemini Nano through Google's ML Kit on Android (Kotlin). Both run on the phone. |
| `plugins/` | Config plugins for the native builds: the Android signing key, Send to my phone on the home network, and the model on the phone (Android 8.0 or later, and ML Kit's usage reports cut off). |
| `tests/` | Node tests, and `fixtures/`: what the Python toolkit answers, made by `scripts/make_fixtures.py`. `walk.ts` walks a folder of exports the way the toolkit does. |
| `store/` | App Store texts, the privacy policy, notes for App Review. |

## The same answers as the toolkit

The readers, places and timeline rules are ports of [`toolkit/selfkeeper/selfkeeper.py`](../toolkit/selfkeeper/selfkeeper.py) and [`places.py`](../toolkit/selfkeeper/places.py). `scripts/make_fixtures.py` runs the Python code and saves its answers:

- every case in the toolkit's own format tests (`tests/test_page.py`), with the files each test writes, picked up automatically;
- the demo person's whole folder of exports, and her trips;
- pairs of overlapping copies of the same exports (`tests/newer_life.py`): a whole newer one, only the last six months, one with things deleted, a second account, renamed people, another time zone;
- Ask (`ask.py`) on the demo person's life: every record it makes, the ones it finds for 25 questions, what a model is sent, and how a model's answer is checked;
- the twin (`twin.py`) on her chats: her replies to the messages most like 15 new ones, how she writes, what a model is sent, and how its reply is checked;
- thousands of locations and made-up years of travel.

`npm test` replays them through the app and fails if it gives a different answer. GitHub makes the fixtures again from the current Python code on every push, so a change on either side that breaks the match shows up. Photos inside downloads and Gmail's `.mbox` are the two things the phone reads differently (it has its own photo library; mail stays on the computer for now). A snapshot (`selfkeeper.py --snapshot`, read by `mergeSnapshot` in `readers.ts`) carries both to the phone: `tests/snapshot.test.ts` checks that the demo's snapshot gives the same months and trips as the demo's folder, and that photos on the phone and in the snapshot are counted once.

When you change a reader, `places.py` or how the page shows things, change both sides, run `npm run fixtures` and `npm test`, and commit both. After changing the demo, run `npm run sample`. `assets/towns.tsv.gz` must stay the same file as `toolkit/selfkeeper/cities.tsv.gz` (a test checks).

## Rules

The [toolkit's rules](../CONTRIBUTING.md) hold here too:

- Selfkeeper sends nothing over the internet. The phone's own backup, if it's on, includes what the app keeps, and the app says so wherever it speaks of privacy (`staysWords` in `me.ts`). The phone's own AI checks the answers and drafts replies on the phone, and a spoken question is turned into text by the phone's own speech recognition, set never to send the voice (`src/data/speech.ts`). Gemini Nano comes through Google's ML Kit, which is built to send Google usage reports: `plugins/with-on-device-model.js` removes the part they would leave through, and the android-app workflow checks every build. The app opens a service's app or download page only when someone presses the button. The one thing it downloads is the person's own file from Send to my phone on their computer: only from an address on the home network (`src/core/link.ts` checks it), and only after they tap Add it. On Android, Get Gemini Nano asks Android for Gemini Nano, and Android's AICore downloads it from Google.
- Photos are only read: never copied, changed or deleted. The app keeps each photo's day and place.
- Health and the calendar are only read, after the person turned each on (`modules/phone-records`, iPhone only): the module has no code that writes. What comes from Health is kept in a file left out of the iCloud backup (`src/data/store.ts`), as Apple's rules ask.
- From downloads, only the text parts the readers use are kept (`wanted()` in `readers.ts`); photos and videos inside them never are.
- What someone says wins: notes and homes are kept apart from what's worked out, and are applied again after every read.
- Plain words and readable dates ([Readable on a hard day](../docs/readable-on-a-hard-day.md)). Text follows the iPhone's text size setting.
- No real personal data in the repository, screenshots or tests. Use the made-up life.

## Build and release

With [EAS](https://docs.expo.dev/eas/): `npx eas-cli@latest build --platform ios --profile production`, then `npx eas-cli@latest submit --platform ios --latest`. The first time needs an Expo account and an Apple Developer account; [docs/iphone-app.md](../docs/iphone-app.md) has the steps. After that, the **iphone-build** workflow in GitHub Actions builds and sends new versions to TestFlight.
