# Google Play listing

Copy these into Play Console. The limits are Google's. The steps from a new account to a published app are in [docs/android-app.md](../../docs/android-app.md#3-google-play).

## App name (30 characters)

Selfkeeper

If Google says the name is too close to another app's: **Selfkeeper: My Digital Self** (27).

## Short description (80)

Reclaim your data and start your digital self, on your own phone.

## Full description (4,000)

Companies have known for years where you went, who you wrote to and what you looked for. Selfkeeper lets you take a copy of that back and ask it about your own life.

It puts your photos, chats and posts together on your phone as a digital self that you can ask. When did Leo and I meet? Who am I losing touch with? What would I say to this? It answers from your own life, and you correct it when it's wrong.

It also knows your year ahead. My 2027 lists the dates that are already in your own photos, chats, notes and calendar: Grandpa turning 94 in June, six years since you met Leo, five since the trip to Lisbon. If you wrote something back then, it's under the date, and a tap shows the years before. Ask "How will a new job go?" and it tells you how your last one began.

It starts with your photos: from the day and place each one was taken, it works out your trips and the places you lived, which takes a minute or two. After that you can type "Where did I go in 2023?" or "How many countries have I been to?" and get a short answer.

Add a chat, and you can ask about people. "What did Grandpa write to me?" shows his words with their dates, and "When did I first write to Leo?" gives you the day. Under an answer you can see what it came from. If nothing you added has the answer, Selfkeeper says it doesn't know, and you can write it down for next time.

IN THE APP
• My 2027: birthdays, how long it has been since you met someone, moved or took a trip, your plans and your calendar, with the days left until the nearest one. Photos with places, a few notes or a longer chat with a friend are enough for the first dates.
• Today: a memory from around this date in another year, birthdays coming up, and someone you haven't written to in a while.
• My story: your years and months, and a page for every trip. You can name the chapters.
• People: a page for each person, with kind things they wrote to you. If you don't know what to write back, it finds how you answered a message like that before. On phones with Gemini Nano it can draft the reply, and you send it yourself.
• Me: a few lines about who you are, drafted from your life, for you to fix where they're wrong.
• I'm having a hard day: a quiet page in large type with your people, one of them a tap away if you typed in the number, and a note you left yourself on a better day. Emergency numbers and crisis lines are there too.

WHAT YOU ADD, AND HOW LONG IT TAKES
Photos are enough to start. A photo gives a place only if the camera saved one.
A WhatsApp chat can be added right away. For Google, Telegram, Facebook, Instagram, Spotify and others, you ask the company for a copy of your data, and Selfkeeper shows you the steps. Some copies are ready in minutes and most within a few days, but Instagram and Spotify can take up to a month.

PRIVACY
Selfkeeper sends nothing anywhere. It has no account, no ads and no tracking. It doesn't change your photos or keep copies of them. If your phone's backup is on, it includes what Selfkeeper keeps. You can lock the app with your face, your fingerprint or your phone's passcode, and delete everything in Settings.

You can look around before you add anything. The app comes with the life of a made-up woman, Irene Brooks, with a grandfather, a cat named Pixel and somebody called Leo.

Selfkeeper is free and open source: github.com/claudiakitova/selfkeeper

Selfkeeper is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It only shows the sleep, steps, mood and period dates from files you add. For medical advice, diagnosis or treatment, talk to a doctor.

## Graphics

- App icon (512 × 512): [play/icon-512.png](play/icon-512.png)
- Feature graphic (1024 × 500): [play/feature-graphic.png](play/feature-graphic.png)
- Phone screenshots (2 to 8): of the made-up life only, so your own stays out of the store. On an Android phone, tap "Skip", then "Look around a made-up life first", and take Me, My story, a trip, People, Today, an answer and the page for a hard day.

## Store settings

- App category: Lifestyle
- Website: https://selfkeeper.app/
- Email: the developer email you chose for the account. Google shows it on the app's page.
- Privacy policy: https://selfkeeper.app/privacy/

## Release notes (500)

The first version: your life on your phone, from your photos and the copies of your data you add. Three tabs: Me, My story and People; answers to your questions in a short sentence; a page for a hard day; and nothing is sent anywhere.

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
