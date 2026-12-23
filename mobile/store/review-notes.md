# For App Review, and App Store Connect's questions

## Notes for App Review

Paste into App Store Connect → the version → App Review Information → Notes.

> Selfkeeper works entirely on the device. It has no account or sign-in and sends nothing over the internet. (iOS itself may fetch a photo from the person's own iCloud Photos to show it.) The app's only network use is optional: Selfkeeper for Windows or Mac can send the person's own file to the app over their home Wi-Fi (Send to my phone). The app then downloads it from the computer's local address, after the person taps Add it.
>
> The first screen has two short pages describing the app, then Where to start. To review it without personal data, tap "Skip", then "Look around a made-up life first". It shows a made-up person's years, trips, chats, posts and music (her photos are shown as colored tiles).
>
> Face ID, Touch ID or the passcode is asked for only when the person turns on the lock in Me → Settings. The system does the check; the app gets only yes or no.
>
> "Call" buttons open the system dialer (a tel: link) with a number the person typed. The app doesn't read contacts. If someone types into Ask that they want to die or hurt themselves, the app doesn't search or generate text: it shows a calm message, their own people to call, emergency numbers (112, 911), crisis lines (988, 116 123, and +7 495 989-50-50 when the question is in Russian) and a link to findahelpline.com, which opens in the browser. The same page, "Urgent help", is the last row of "I'm having a hard day". The check for such words runs on the device.
>
> "Start with my photos" asks for photo library access. The app reads only each photo's creation date and location, to show where the person was each month, where they lived and their trips. Photos are never uploaded or changed, and the app keeps no copies of them.
>
> "Ask myself", the field on the first tab (Me), takes a question and opens Ask with the answer. Ask searches the person's own data on the device. On devices with Apple Intelligence (iOS 26 or later), Apple's Foundation Models framework writes a short answer from the lines that match, with the on-device model (SystemLanguageModel); nothing is sent. In the made-up life, try "When did I meet Leo?".
>
> The reply button on each person's page (People tab), also in Ask, helps the person answer a message the way they write. It finds the replies they wrote to similar messages in their own chats, on the device. On devices with Apple Intelligence it says "Draft my reply", and the on-device model (SystemLanguageModel) drafts a new reply from those; nothing is sent. On other devices it says "Help me answer", shows their own past replies and drafts nothing. "Share or copy" opens the system share sheet with that text. In the made-up life, try "See you at 7?".
>
> HealthKit: Me → Add to my digital self → Health → Turn on Health. The app asks to read sleep analysis, step count, menstrual flow and state of mind, and writes nothing. It shows them on the person's days, months and in "What made me well", uses them for answers in Ask on the device, and shows last night's sleep on Today, which can be hidden. The data is never sent, never used for ads, and its file is excluded from the iCloud backup. It gives no medical advice or diagnosis.
>
> Calendar: Me → Add to my digital self → Calendar → Turn on Calendar. The app asks for full access because it reads events; it never creates, changes or deletes one. Past events show on their days, and what is next shows on Today.
>
> These two rows show once the person starts their own life; the made-up life doesn't have them. To see them without photos, open a zip, text or JSON file in the app from Files (Share → Selfkeeper) and tap "Add it".
>
> The app opens zip, text, JSON, CSV, XML and calendar files from other apps' share sheets, for example a chat exported from WhatsApp. It asks before reading one.
>
> The microphone button in that field asks for microphone access. Speech is recognized on the device only (SFSpeechRecognitionRequest.requiresOnDeviceRecognition), the recognized words fill the question field, and the audio is neither stored nor sent. The button appears only where the device can recognize speech on the device.
>
> "Add to my digital self" links to services' own data-download pages (for example takeout.google.com) or opens their apps (WhatsApp, Google Maps). The app doesn't sign in to them. "Add files" opens the system file picker; the app reads only the files the person picks, on the device, and keeps their text parts in its own storage.

No demo account is needed: there is no sign-in.

## App Privacy

App Store Connect → App Privacy → "Do you or your third-party partners collect data from this app?" → **No, we do not collect data from this app.** The label then reads "Data Not Collected".

That's accurate because:
- the app makes no network requests of its own, except downloading the person's own file from their own computer on their home Wi-Fi when they ask (nothing is sent from the phone);
- what it reads from Health and the calendar stays on the device, and what is from Health is left out of the iCloud backup;
- the day and place of photos, the text of downloads the person adds, notes and homes are stored only on the device, and in the phone's own backup if it's on;
- a question spoken into Ask is recognized on the device, and the audio is neither stored nor sent;
- it includes no analytics, ads or crash-reporting code.

If you ever add crash reports or anything else that sends data, these answers have to change first.

## Export compliance

Already answered in the app (`usesNonExemptEncryption: false` in `app.json`): the app uses no encryption of its own.

## Age rating

Answer "None" or "No" to every question except "Health or wellness topics", which is "Yes": the app shows sleep, steps, moods and period dates from files the person adds and from Apple Health. The rating is 9+.

