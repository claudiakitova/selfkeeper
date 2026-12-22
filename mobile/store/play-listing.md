# Google Play listing

Copy these into Play Console. The limits are Google's. The steps from a new account to a published app are in [docs/android-app.md](../../docs/android-app.md#3-google-play).

## App name (30 characters)

Selfkeeper

If Google says the name is too close to another app's: **Selfkeeper: My Digital Self** (27).

## Short description (80)

Your photos, chats and posts as one life on your phone. It sends nothing.

## Full description (4,000)

Selfkeeper puts your life together on your phone from what you already have: your photos, chats, posts, notes, music, sleep and mood. Your data is held by a dozen companies, and you only see it through their apps. Selfkeeper brings it into one place, for you to read, ask and correct.

It starts with your photos. Selfkeeper reads the day and place of each one and works out your months, where you lived and your trips, in a minute or two. Then you ask each company for a copy of your data, and your chats, posts, music and more join as the copies arrive.

Selfkeeper sends nothing anywhere. There's no account, no Selfkeeper server, no ads and no tracking. Your photos are never changed, and the app doesn't keep copies of them. Your phone's own backup includes what Selfkeeper keeps, if you have it on. You can lock the app with your face, your fingerprint or your phone's passcode.

WHAT YOU SEE
• Me: a few lines about who you are, drafted from your life and corrected by you, and one field to ask anything about your life.
• Today: one memory from around this date in another year, one line about today that comes back next year, one question a day about what no service knows, birthdays coming up, and someone you haven't written to in a while.
• My story: your life in chapters you can name, each year in one line, your trips with their own pages, and where you lived.
• People: the few people who matter most at the top, a page for each person with their kind words to you, and the same person under two names joined into one.

WHEN YOU ASK
Type or say "When did I meet Leo?" or "Where did I go in 2023?" and get one short answer from your own notes, chats and posts, with the lines it came from. When your data doesn't know, it says so and lets you write the answer down. Three questions a day, made from your own life, are there to tap when you don't know what to ask. Russian questions are understood too. On phones with Gemini Nano, answers and draft replies are written on the phone.

FOR A HARD DAY
"I'm having a hard day" shows who you are, today's date, a note you wrote to yourself on a better day, and your people in large, calm type. A tap can call one of them, with a number you typed. "Something good" shows one kind message or photo at a time, with nothing to type. Urgent help has emergency numbers and crisis lines, and Ask shows them too when your words may mean you're in danger. You can mark someone who has died, keep someone out of what the app brings up by itself, or ask it to handle a year with care: then it stays closed until you open it.

HOW LONG IT TAKES
Your photos give it your months, homes and trips today. For the rest, Selfkeeper shows you, step by step, how to ask Google, Instagram, Facebook, WhatsApp, Telegram, Spotify, LinkedIn, X, ChatGPT and more for a copy of your data. Some copies are ready right away and most within a few days. When a copy arrives, add it, and Selfkeeper reads it on your phone. Big zips are fine: it keeps only the text parts, never the photos or videos inside.

LOOK AROUND FIRST
Not ready to share anything? Look around a made-up life first: her photos, chats, posts and music.

FREE AND OPEN
Selfkeeper is free and open source. Delete everything at any time from Settings. There's also a Selfkeeper computer app: github.com/claudiakitova/selfkeeper

Selfkeeper is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It only shows the sleep, steps, mood and period dates from files you add. For medical advice, diagnosis or treatment, talk to a doctor.

## Graphics

- App icon (512 × 512): [play/icon-512.png](play/icon-512.png)
- Feature graphic (1024 × 500): [play/feature-graphic.png](play/feature-graphic.png)
- Phone screenshots (2 to 8): of the made-up life only, so your own stays out of the store. On an Android phone, tap "Skip", then "Look around a made-up life first", and take Me, Today, My story, a trip, People, an answer and the page for a hard day.

## Store settings

- App category: Lifestyle
- Website: https://selfkeeper.app/
- Email: the developer email you chose for the account. Google shows it on the app's page.
- Privacy policy: https://selfkeeper.app/privacy/

## Release notes (500)

The first version: your life on your phone, from your photos and the copies of your data you add. Me, Today, My story and People; answers to your questions in a short sentence; a page for a hard day; and nothing is sent anywhere.

# Play Console's questions (Policy → App content)

- **Privacy policy:** https://selfkeeper.app/privacy/
- **App access:** All functionality is available without special access. There's no sign-in.
- **Ads:** No, the app doesn't contain ads.
- **Content rating:** it isn't a game. Answer No to every question: violence, sexuality, language, drugs, gambling, users talking to each other, sharing the user's location, and digital purchases. Selfkeeper reads where photos were taken, but it never shares that with anyone.
- **Target audience:** 18 and over.
- **News app:** No.
- **Advertising ID:** No. The app doesn't use it.
- **Government app, financial features:** No, none.
- **Health apps:** Selfkeeper shows sleep, steps, mood and period dates from files the person adds, so declare health features: Activity and Fitness, Sleep Management, and Period Tracking. It isn't a medical device, gives no medical advice, and doesn't use Health Connect or body sensors. Urgent help only lists emergency numbers and crisis lines: the app gives no counseling. Google asks for the "not a medical device" line at the end of the full description.
- **Data safety:** "Does your app collect or share any of the required user data types?" No. That's accurate because the app makes no network requests of its own, except downloading the person's own file from their own computer on their home Wi-Fi when they ask; the day and place of photos, the text of downloads the person adds (sleep, steps, mood and period dates too), notes and homes stay on the phone, and in the phone's own backup if it's on; a question spoken into Ask is turned into text on the phone, and the voice isn't kept or sent; and it has no analytics, ads or crash reports. If anything that sends data is ever added, these answers have to change first.

## Photo and video permissions declaration

Play Console asks why the app needs `READ_MEDIA_IMAGES` instead of the Android photo picker. Paste:

> Selfkeeper builds a timeline of a person's life from their photo library: for every photo it reads the date it was taken and, with the media location permission, where. From those it shows where the person was each month, where they lived and their trips, and on each later opening it adds the photos taken since. This needs read access to the whole library, kept over time. The Android photo picker gives one-time access to photos picked by hand, which can't show a life from a library of thousands of photos or notice new ones. Photos are never uploaded or changed, and the app keeps no copies; only each photo's date and place are kept, on the device. If the person allows only selected photos, Selfkeeper works with those.

# Testing before going public

A personal account made after November 13, 2023 can publish only after a closed test: at least 12 people opted in for 14 days in a row.

1. Testing → Closed testing → Create track. Upload the `.aab` from a GitHub release (android-v and the version).
2. Testers: add their Gmail addresses (each needs an Android phone with that Google account), or a Google Group. Copy the opt-in link and send it to them.
3. Each tester opens the link, taps "Become a tester", then installs Selfkeeper from Google Play. They should keep it installed for the 14 days.
4. After 14 days with 12 or more testers: Dashboard → Apply for production. Google says the review usually takes 7 days or less.

What to send testers:

> I'm testing my app, Selfkeeper, on Google Play before it goes public, and Google asks for 12 people to keep it for 14 days. Could you join? Open this link on your Android phone, tap "Become a tester", then install Selfkeeper from Google Play: [link]. It reads your photos' dates and places on your phone and sends nothing anywhere. To look around without your own photos, tap "Skip", then "Look around a made-up life first".
