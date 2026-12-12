# Google Play listing

Copy these into Play Console. The limits are Google's. The steps from a new account to a published app are in [docs/android-app.md](../../docs/android-app.md#3-google-play).

## App name (30 characters)

Selfkeeper

If Google says the name is too close to another app's: **Selfkeeper: My Digital Self** (27).

## Short description (80)

Your digital self: everything about you in one place. Nothing leaves your phone.

## Full description (4,000)

Selfkeeper makes your digital self on your phone: everything about you in one place. Your photos, chats and posts are held by a dozen companies, and you only see them through their apps. Selfkeeper puts them together, for you to read and correct.

It starts with your photos. Selfkeeper reads the day and place of each one and works out your months, where you lived and your trips, in a minute or two. Then you ask each company for a copy of your data, and your chats, posts, music and more join as the copies arrive.

Nothing leaves your phone. There's no account, no Selfkeeper server, no ads and no tracking. Your pictures are never copied, changed or sent anywhere.

WHAT IT GIVES YOU
• Your story, month by month: where you were, who you talked to most, what you listened to, watched and read, and what you posted.
• Your trips, worked out for you: "Lisbon (Portugal), Aug 13–21, 2021, 9 days, 22 photos".
• Where you lived, year by year. If Selfkeeper guesses wrong, say where you lived, and that wins.
• Your life so far: your years, people, trips, countries and homes, your first photo, your longest trip.
• On this day: what happened on today's date in other years.
• Answers about your life: type or say "When did I meet Leo?" and see what your notes and chats say. On phones with Gemini Nano, the answer is written for you too, on the phone.
• Now: who you're in touch with lately, anniversaries coming up, and the plans you write down.
• Notes of your own: a move, a job, a person, a birth, a loss. They come first in every month.
• Plain words and real dates, easy to read on a hard day. Large text and dark mode follow your phone's settings.

HOW LONG IT TAKES
Your photos give it your months, homes and trips today. For the rest, Selfkeeper shows you, step by step, how to ask Google, Instagram, Facebook, WhatsApp, Telegram, Spotify, Netflix, LinkedIn, X, ChatGPT and more for a copy of your data. Some copies are ready right away and most within a few days; Spotify and Netflix can take up to a month. When a copy arrives, add it, and Selfkeeper reads it on your phone. Big zips are fine: it keeps only the text parts, never the photos or videos inside.

UNDER THE HOOD
Places are worked out offline, from a list of towns inside the app. What Selfkeeper keeps is in its own folder on your phone, backed up with the rest of it. On phones with Gemini Nano, answers are written on the phone. The rules are the same as in the Selfkeeper computer app, and the code is open.

LOOK AROUND FIRST
Not ready to share anything? Look around a made-up life first: her photos, chats, posts and music.

FREE AND OPEN
Selfkeeper is free and open source. There's also a Selfkeeper computer app: github.com/claudiakitova/selfkeeper

## Graphics

- App icon (512 × 512): [play/icon-512.png](play/icon-512.png)
- Feature graphic (1024 × 500): [play/feature-graphic.png](play/feature-graphic.png)
- Phone screenshots (2 to 8): on your phone, open Selfkeeper and take screenshots of the first four pages (Your digital self, Under the hood, How long it takes, What it gives you). Then tap "Look around a made-up life first" on Where to start, and take a year, a month, Trips and Where I lived (power and volume down). The made-up life keeps your own out of the store.

## Store settings

- App category: Lifestyle
- Website: https://nubifere.com/selfkeeper/
- Email: the developer email you chose for the account. Google shows it on the app's page.
- Privacy policy: https://nubifere.com/selfkeeper/privacy/

## Release notes (500)

The first version: your digital self on your phone, made from your photos and the copies of your data you add, with your months, trips, homes, people, On this day, answers to your questions, and notes and plans of your own.

# Play Console's questions (Policy → App content)

- **Privacy policy:** https://nubifere.com/selfkeeper/privacy/
- **App access:** All functionality is available without special access. There's no sign-in.
- **Ads:** No, the app doesn't contain ads.
- **Content rating:** it isn't a game. Answer No to every question: violence, sexuality, language, drugs, gambling, users talking to each other, sharing the user's location, and digital purchases. Selfkeeper reads where photos were taken, but it never shares that with anyone.
- **Target audience:** 18 and over.
- **News app:** No.
- **Advertising ID:** No. The app doesn't use it.
- **Government app, financial features, health app:** No, none, no.
- **Data safety:** "Does your app collect or share any of the required user data types?" No. That's accurate because the app makes no network requests of its own; the day and place of photos, the text of downloads the person adds, notes and homes stay on the phone; a question spoken into Ask is turned into text on the phone, and the voice isn't kept or sent; and it has no analytics, ads or crash reports. If anything that sends data is ever added, these answers have to change first.

## Photo and video permissions declaration

Play Console asks why the app needs `READ_MEDIA_IMAGES` instead of the Android photo picker. Paste:

> Selfkeeper builds a timeline of a person's life from their photo library: for every photo it reads the date it was taken and, with the media location permission, where. From those it shows where the person was each month, where they lived and their trips, and on each later opening it adds the photos taken since. This needs read access to the whole library, kept over time. The Android photo picker gives one-time access to photos picked by hand, which can't show a life from a library of thousands of photos or notice new ones. Photos are never copied, uploaded or changed; only each photo's date and place are kept, on the device. If the person allows only selected photos, Selfkeeper works with those.

# Testing before going public

A personal account made after November 13, 2023 can publish only after a closed test: at least 12 people opted in for 14 days in a row.

1. Testing → Closed testing → Create track. Upload the `.aab` from a GitHub release (android-v and the version).
2. Testers: add their Gmail addresses (each needs an Android phone with that Google account), or a Google Group. Copy the opt-in link and send it to them.
3. Each tester opens the link, taps "Become a tester", then installs Selfkeeper from Google Play. They should keep it installed for the 14 days.
4. After 14 days with 12 or more testers: Dashboard → Apply for production. Google says the review usually takes 7 days or less.

What to send testers:

> I'm testing my app, Selfkeeper, on Google Play before it goes public, and Google asks for 12 people to keep it for 14 days. Could you join? Open this link on your Android phone, tap "Become a tester", then install Selfkeeper from Google Play: [link]. It reads only your photos' dates and places, and nothing leaves your phone. To look around without your own photos, tap "Skip", then "Look around a made-up life first".
