# The Android app

Selfkeeper for Android is the iPhone app built for Android phones, from the same code in [`mobile/`](../mobile/). It reads the day and place of your photos and the downloads you add. Selfkeeper sends nothing anywhere; the phone's own backup, if it's on, copies what the app keeps to your Google account. What it does is described in [The iPhone app](iphone-app.md#what-it-does).

Only on the iPhone for now:
- Health, the phone's own calendar, reminders and contacts. On Android, sleep, steps, moods, period dates and calendar events come from files you add, such as those from Google Fit and Google Calendar.
- Messages and notes straight from the phone. On Android, chats come from WhatsApp and the other services, and notes from Google Keep or as you write them in Selfkeeper.
- Reminders on a date or a plan. The package for them brings Google's messaging service to Android, and Selfkeeper stays without it.

On Android:
- Reading where your photos were taken takes longer than on an iPhone, because Android gives each photo's place only with its full details.
- Screenshots are left out by their names ("Screenshot_…"), since Android doesn't mark them.
- Downloads are added from your Downloads folder or Google Drive. Selfkeeper reads them and never deletes them.
- Ask can use Gemini Nano, on phones that have it, to check an answer before you see it and to choose which of your lines answers a question, in English and in Russian. When it says no to an answer, Ask shows you the line and asks "Is this it?" That happens on the phone: for example Pixel 9 and later, Galaxy S25 and S26, and many others on Google's list. If Android hasn't downloaded Gemini Nano yet, Ask offers to get it; AICore, the part of Android that runs it, downloads it from Google. Other phones show the lines that match.
- "Draft my reply to a message" uses Gemini Nano in the same way. Other phones show what you answered to messages like this one.
- Gemini Nano comes through Google's ML Kit, which is built to send Google usage reports (the phone's model, the app's version, an install ID, timings). Selfkeeper is built without the part those reports would leave through ([`plugins/with-on-device-model.js`](../mobile/plugins/with-on-device-model.js)), and every Android build checks for it, so no report is sent.
- Selfkeeper needs Android 8.0 or later, as ML Kit does.
- The microphone in Ask uses Android's speech recognition on the phone, set never to send your voice anywhere. Phones that can't turn speech into text without the internet show no microphone button.
- The service steps under Me → My data → "Add to my digital self" are Android's where they differ, for example WhatsApp's "⋮ → More → Export chat".

## 1. Try it on your Android phone (free)

Selfkeeper is available for testers on Google Play. You need an Android phone and a few minutes.

1. Join [the testers group](https://groups.google.com/g/selfkeeper-testers) with the Google account that's on your phone.
2. On the phone, open [this page](https://play.google.com/apps/testing/io.github.claudiakitova.selfkeeper) and tap "Become a tester".
3. Install Selfkeeper from the Google Play page that opens next.
4. Please keep it installed for two weeks and open it once in a while: Google asks for that before a new app can be on Google Play for everyone.

If something doesn't work, please write to hello@selfkeeper.app or [open an issue](https://github.com/claudiakitova/selfkeeper/issues), without your own data in it.

### The newest changes, before they are on Google Play

GitHub builds a test version from every change to the app.

1. Sign in to [GitHub](https://github.com/login). An account is free, and GitHub gives the file only to people who are signed in.
2. Open [the list of Android builds](https://github.com/claudiakitova/selfkeeper/actions/workflows/android.yml?query=is%3Asuccess) and choose the first one.
3. At the bottom of that page, under Artifacts, press **Selfkeeper-android**. A zip file downloads.
4. Unzip it and open the file inside, `Selfkeeper-` with the version and `.apk`, on your phone. If you downloaded it on a computer, send it to your phone first.
5. The first time, Android asks you to allow installing apps from your browser or Files. Allow it and press Install.

GitHub keeps each test version for 14 days. If Selfkeeper-android isn't there, a newer one comes with the next change to the app.

The test version is signed with Android's shared test key. Before installing a real version over it, remove the test version, because Android updates an app only with the same key.

## 2. Releases on GitHub (free)

A real version is signed with Selfkeeper's own key, so every later version installs over it.

1. Once, make the key: a `.p12` file and its password. For example, with Java's keytool:
   ```
   keytool -genkeypair -keystore lifekeeper.p12 -storetype pkcs12 -alias lifekeeper -keyalg RSA -keysize 2048 -validity 10950
   ```
   Add two repository secrets (Settings → Secrets and variables → Actions): `ANDROID_KEYSTORE_B64`, the file in base64, and `ANDROID_KEYSTORE_PASSWORD`. Keep a copy of the file and its password somewhere safe: without them, the app can't be updated.
2. For each version, raise `version` and `android.versionCode` in [`mobile/app.json`](../mobile/app.json), merge, then run **android-app** by hand from the Actions tab. It saves a draft release, `android-v` and the version, with the `.apk` to install and the `.aab` for Google Play. Only you see a draft: publish it under Releases when it's ready.

## 3. Google Play

1. Make a developer account at play.google.com/console: a personal account, $25 once. Google asks for your ID and a card in your legal name, checks your email and phone with a code, and asks you to confirm an Android phone in the Play Console app. The developer name shown on Google Play is your choice; Google also shows your legal name, your country and the account's email.
2. Make a release with Selfkeeper's own key (section 2), and upload its `.aab` in Play Console. Google then keeps the key that signs the app for phones, and Selfkeeper's own key becomes the key for uploads.
3. Fill in the listing and Play Console's questions: everything to paste, and the graphics, are in [`mobile/store/play-listing.md`](../mobile/store/play-listing.md). That includes the declaration for reading the whole photo library, which Google reviews.
4. A personal account made after November 13, 2023 has to run a closed test first: at least 12 people opted in for 14 days in a row. Then apply for production. The steps, and a message for testers, are in the same file.
