# For App Review, and App Store Connect's questions

## Notes for App Review

Paste into App Store Connect → the version → App Review Information → Notes. Apple allows 4,000 characters.

> Selfkeeper works on the device. It has no account or sign-in and sends nothing over the internet. (iOS may fetch a photo from the person's own iCloud Photos to show it.) Its only network use is optional: it can download the person's own file from Selfkeeper on their computer, at a local address over home Wi-Fi, after they tap Add it.
>
> To review it without personal data: tap "Skip" on the first pages, then "Look around a made-up life first". It is the life of a made-up person; photos show as colored tiles.
>
> "Ask myself" on the first tab (Me) takes a question and searches the person's own data on the device. With Apple Intelligence (iOS 26 or later), Apple's on-device model (Foundation Models) writes a short answer from the matching lines. Try "When did I meet Leo?" and "What's coming in 2027?".
>
> "My 2027" (the first row in My story, 2027) lists dates already in the person's data (birthdays, years since something they wrote down, trips, plans, calendar events) with what they wrote back then. It works in the made-up life. If a question in Ask asks for a prediction ("Predict my 2027"), the answer is counted on the device from the person's own past and says that it is a guess. It predicts nothing about health, moods or money.
>
> The reply button on a person's page finds how the person answered similar messages in their own chats. With Apple Intelligence it says "Draft my reply" and the on-device model drafts one; otherwise "Help me answer" shows past replies. "Share or copy" opens the share sheet. Try "See you at 7?".
>
> If someone types into Ask that they want to die or hurt themselves, the app doesn't search or generate text. It shows a calm message, their own people to call, emergency numbers (112, 911), crisis lines (988, 116 123, and +7 495 989-50-50 for a question in Russian) and a link to findahelpline.com. The same page opens from "I need urgent help" on "I'm having a hard day". "Call" opens the dialer with a number the person typed or has in Contacts.
>
> Photos: the app reads only the date and place of each photo, and never uploads, changes or copies one.
>
> HealthKit: Me → My data → Add to my digital self → Health. It asks to read sleep, steps, menstrual flow, state of mind, workouts (no routes) and walking or running, cycling and swimming distance, and writes nothing. They show on days and months and in "What made me well", and answer questions in Ask. Health data is never sent or used for ads and is excluded from the iCloud backup. No medical advice or diagnosis.
>
> Calendar and Reminders, on the same page: full access is asked for because the app reads events, ticked reminders and what is due; it never creates, changes or deletes one.
>
> Contacts, on the same page: names, birthdays and phone numbers, for birthdays and Call buttons. All or some, as the person chooses.
>
> Shortcuts: messages and notes come in only through a shortcut the person adds and allows; the app opens its iCloud link or hands over the same shortcut as a file. The app has three actions for it: "Days of messages" and "Days of notes" say how many days back the person asked for, and "Add to Selfkeeper" keeps the text the shortcut hands over. It stays on the device. An iPhone finds 500 messages at a time, so after one tap the app opens Shortcuts again for the next 500, until none are missing or the person taps "Stop here".
>
> These rows are not in the made-up life. To see them without photos: Settings → "Delete everything and start over", "Skip", "Start with a copy of my data instead", then Me → My data → Add to my digital self.
>
> Files: the app opens zip, text, JSON, CSV, XML and calendar files that the person picks or shares to it, such as a WhatsApp chat, and asks before reading. Links lead to services' own data-download pages; the app doesn't sign in to them.
>
> Microphone: speech is recognized on the device only, fills the question field, and is neither stored nor sent. Face ID, Touch ID or the passcode is asked for only if the person turns on the lock.

No demo account is needed: there is no sign-in.

## App Privacy

App Store Connect → App Privacy → "Do you or your third-party partners collect data from this app?" → **No, we do not collect data from this app.** The label then reads "Data Not Collected".

That's accurate because:
- the app makes no network requests of its own, except downloading the person's own file from their own computer on their home Wi-Fi when they ask (nothing is sent from the phone);
- what it reads from Health, the calendar, reminders and contacts, and what a shortcut hands over, stays on the device, and what is from Health is left out of the iCloud backup;
- the day and place of photos, the text of downloads the person adds, notes and homes are stored only on the device, and in the phone's own backup if it's on;
- a question spoken into Ask is recognized on the device, and the audio is neither stored nor sent;
- it includes no analytics, ads or crash-reporting code.

If you ever add crash reports or anything else that sends data, these answers have to change first.

## Export compliance

Already answered in the app (`usesNonExemptEncryption: false` in `app.json`): the app uses no encryption of its own.

## Age rating

Answer "None" or "No" to every question except "Health or wellness topics", which is "Yes": the app shows sleep, steps, workouts, moods and period dates from files the person adds and from Apple Health. The rating is 9+.

Since November 16, 2026 every update also needs an answer to two new questions, and both are "No". "Shared Location" is about showing a real place to another person or group, and the app shows my places only to me. "Dating and Relationships" is about connecting people for dating, or a companion with romantic content, and the app has neither.

