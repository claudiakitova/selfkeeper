# Microsoft Store listing

Copy these into Partner Center. The limits are Microsoft's (Store Policies 7.20).

## Name

Selfkeeper

## Short description (270 characters are shown)

Take back your photos, chats and posts, and put them together on your own computer: one page of your life by year and month, and answers to questions about it from your own records.

## Description (10,000)

Your photos, chats and posts are held by a dozen companies, and you only see them through their apps. Selfkeeper puts them together on your computer, on one page that is yours.

You ask each service for a copy of your data, put the copies in one folder, and press "Make my page". The page shows your life by year and month: where you were, who you talked to, and what you posted, listened to, read and watched. It opens in your browser. Selfkeeper never changes your original files.

ASK ABOUT YOUR LIFE
Type "When did I meet Leo?" and Selfkeeper shows the records that match, with their dates. This uses no AI, and nothing leaves your computer.

If you want a written answer, you can choose generative AI: a model on your own computer, through Ollama, which you install separately, or Google Gemini with your own key. With Gemini, your question and the matching records go to Google, but never the lines of your chats. AI can be wrong, so each answer lists the records it used, and you can report a bad one.

PEOPLE IN YOUR PHOTOS
Selfkeeper can find the faces in your photos and group the ones of the same person. You name each group once, and your page shows who is in your photos each month. This happens on your computer. The first time, it downloads two models for it.

WHAT IT READS
Photos, Telegram, WhatsApp, Messenger and Instagram chats, Android texts, iPhone messages and calls from a backup on your computer, sent Gmail, Google location history, Facebook, Instagram and X posts, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, ChatGPT chats, mood diaries, Apple Health, Google Fit, Flo, and notes you write yourself. Zips can stay zipped.

HOW LONG IT TAKES
The app opens each service's page for you and remembers when you asked. Some copies are ready right away, and others take days. Instagram and Spotify can take up to 30 days. Photos already on your computer are enough to start.

ON YOUR PHONE TOO
"Send to my phone" passes everything on your page to the Selfkeeper phone app over your own Wi-Fi. That file isn't encrypted on the way, so use a Wi-Fi you trust.

PRIVACY
Selfkeeper has no account, no ads and no tracking. It is free and open source: github.com/claudiakitova/selfkeeper

Selfkeeper counts and shows what is in your records. It gives no medical advice.

## Features (20, each up to 200 characters)

- One page of your life, by year and month
- Reads exports from more than 20 services, zipped or not
- Copies your messages from an iPhone backup on your computer
- Finds the trips you took and the places you lived
- Groups the faces in your photos on your computer
- Answers questions from your own records, with their dates
- Optional AI answers: a model on your computer, or Google Gemini with your own key
- No account, no ads, no tracking

## Search terms (7)

life archive, personal data, timeline, google takeout, memories, chat history, data export

## Category and price

Lifestyle. Free.

## Addresses

- Privacy policy: https://selfkeeper.app/privacy/computer/
- Website: https://selfkeeper.app/
- Support: hello@selfkeeper.app

## Copyright

2026 Claudia Kitova

## Pictures

The screenshots are in packaging/store/screenshots, in order. All of them show Irene's made-up life. The 300 x 300 icon is packaging/store/icon-300.png.

1. Your life on one page, by year and month
2. Ask about your life, and see the records behind the answer
3. Get your data back from each service

## Questions Partner Center asks

- Does the product access, collect or transmit personal information? Yes. It reads the files the person chooses, on their computer.
- Does it use live generative AI? Yes. It is optional and off until the person chooses it.
- Why does it need runFullTrust? "Selfkeeper is a packaged desktop app (Python, Win32). It reads a folder of data exports that the user chooses anywhere on the computer, and iPhone backups made by iTunes or Apple Devices, and saves an HTML page next to that folder. It doesn't ask for administrator rights, install services or drivers, or change system settings."

## Notes for certification

> No account is needed. To test without personal data: download https://github.com/claudiakitova/selfkeeper/archive/refs/heads/main.zip and extract it. In Selfkeeper, choose the folder demo/exports, which holds the life of a made-up person, and press "Make my page". The page opens in the browser. Then type "When did I meet Leo?" under "Ask about your life". "My records" uses no AI and no network.
>
> Generative AI is optional. "Google Gemini" needs the user's own key, and "Model on this computer" needs Ollama. Under an answer written by AI there is a link to report it by email.
>
> "Find faces" downloads two OpenCV model files (data, not code) from GitHub once and checks their fingerprints. Photos stay on the computer.
>
> "Send to my phone" opens a local web server on the home network for up to 15 minutes, only after the user presses the button, so Windows may ask about the firewall. It hands the user's own file to the Selfkeeper app on their phone.
