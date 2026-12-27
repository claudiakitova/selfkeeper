# Google Play listing

Copy these into Play Console. The limits are Google's. The steps from a new account to a published app are in [docs/android-app.md](../../docs/android-app.md#3-google-play).

## App name (30 characters)

Selfkeeper

If Google says the name is too close to another app's: **Selfkeeper: My Digital Self** (27).

## Short description (80)

Reclaim your digital self. Ask it about your life, on your own phone.

Google doesn't want a price or a promotion here, so "free" and "no ads" stand only in the full description.

## Full description (4,000)

The same as in the App Store ([listing.md](listing.md)), without what only the iPhone app has: Health, the phone's calendar, reminders and contacts, and its own messages and notes. Paste everything from "Companies use" down.

Companies use what they know about you to predict what you'll do next. Take back a copy, and see for yourself what comes next.
Free, with no ads and no in-app purchases.

Selfkeeper puts your chats, notes, photos and posts together on your phone as your digital self. You ask it about your life, and it answers from them.

ASK IT ABOUT YOUR LIFE
• When did I meet Leo?
• Who am I losing touch with?
• How will a new job go?
If the answer isn't there, it says it doesn't know.

WHAT IT PREDICTS
• Where will I go next?
• Will my wishes come true?
• Will it be as bad as I think?
• Will an old friend write back?

ALSO INSIDE
• Your years and trips, back to your first photo
• The dates you already know in the year ahead
• What your people wrote to you
• A quiet page for a hard day

WHERE TO START
Photos are enough. Your homes and trips appear once Selfkeeper has read the day and place of each one, which takes longer if you have many.

A WhatsApp chat can come in right away. For Google, Instagram or Spotify you ask for a copy first, and some take a couple of weeks.

You can also look around a made-up life first.

YOU DECIDE
You can correct it, hide what you don't want to see, and delete everything with one button.

Selfkeeper is free, with no in-app purchases, no ads, no account and no tracking. It sends nothing anywhere. If your phone's Google backup is on, Google keeps a copy of what's in the app.

Selfkeeper is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. It only shows the sleep, steps, mood and period dates from files you add. For medical advice, diagnosis or treatment, talk to a doctor.

## Graphics

- App icon (512 × 512): [play/icon-512.png](play/icon-512.png)
- Feature graphic (1024 × 500): [play/feature-graphic.png](play/feature-graphic.png)
- Phone screenshots: Google takes 2 to 8, no more than 2.3 times as tall as they are wide. An app can be recommended on Google Play only with four or more in 9:16, at least 1080 x 1920. These are eight, 1980 x 3520, each with a line on top, one real card of the app, and a painting of Irene's made-up life:

1. Reclaim your digital self
2. Ask it about your life
3. See what it predicts
4. What worried you, and how it really went
5. See what's coming in your 2027
6. Keep what your people wrote to you
7. Your years, back to your first photo
8. Selfkeeper sends nothing anywhere

The App Store has two more: Write to someone after a long silence, and A quiet page for a hard day.

## Store settings

- App category: Lifestyle
- Website: https://selfkeeper.app/
- Email: the developer email you chose for the account. Google shows it on the app's page.
- Privacy policy: https://selfkeeper.app/privacy/

## Release notes (500, version 0.2.1)

Paste them with the language's tag around them:

<en-US>
Selfkeeper now shows what it predicts: where you'll go next, whether your wishes come true, and whether it will be as bad as you think.

• Three tabs: Me, My story and People
• Your years, made of your photos
• Write down what worries you, and see later how it really went
• "This isn't right" under an answer lets you correct it
</en-US>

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
