# Mac App Store texts

The name, subtitle, category, age rating, privacy policy and App Privacy answers are shared with the iPhone app ([its texts](../../mobile/store/listing.md)). These are only for the Mac. "Data Not Collected" stays true: this version has no Gemini. The numbers are Apple's limits.

## Promotional text (170)

Get your photos, chats and posts back from the companies that hold them, and see your whole life on one page. It's made on your Mac, and nothing is sent anywhere.

## Description (4,000)

Your photos, chats and posts are held by a dozen companies, and you only see them through their apps. Selfkeeper for Mac helps you get them back and makes one page of your life from them, by year and month: where you were, who you talked to, and what you posted, listened to, read and watched.

HOW IT WORKS
1. Ask each service for a copy of your data. Selfkeeper opens the right page for each one, and shows you when a copy arrives in your Downloads folder.
2. Choose the folder with your copies. Zips can stay zipped.
3. Press "Make my page". It opens in your browser and is saved as one file in a folder you choose.

WHAT IT READS
Photos, Telegram, WhatsApp, Messenger and Instagram chats, Google location history, Facebook, Instagram and X posts, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, ChatGPT chats, mood diaries, Apple Health exports, and notes you write yourself. It can also copy your messages and photos from an iPhone backup on your Mac, and your messages from Messages, when you open those folders for it.

ASK ABOUT YOUR LIFE
Type "When did I meet Leo?" and get the answer from your own records, with the records it came from. If you use Ollama, a separate free program that runs AI models on your Mac, it can write the answer too.

PEOPLE IN YOUR PHOTOS
Selfkeeper finds the faces in your photos and groups each person. You name someone once, and your page shows who was with you each month.

ON YOUR IPHONE TOO
Send everything on your page to Selfkeeper on your iPhone over your own Wi-Fi.

PRIVACY
Everything happens on your Mac. Selfkeeper has no account, no ads and no tracking, and sends nothing over the internet. Your original files are never changed.

Selfkeeper is free and open source: github.com/claudiakitova/selfkeeper

## Keywords (100)

archive,export,takeout,life,timeline,photos,chats,faces,backup,messages,diary,memories,data,history

## Notes for App Review

> Selfkeeper makes one web page from copies of the person's own data. It has no account and sends nothing over the internet.
>
> To review it, download the made-up sample data: https://github.com/claudiakitova/selfkeeper/archive/refs/heads/main.zip and unzip it. In Selfkeeper press "Choose folder…", choose demo/exports inside it, then "Make my page". It asks once for a folder to save the page in; choose any folder outside demo/exports, such as Documents. The page opens in the browser. Then ask "When did I meet Leo?" in the same window.
>
> Folders: the app opens only folders the person chooses in the system's window, and keeps that permission with security-scoped bookmarks. Downloads access is for "Watch my Downloads folder", off at first: it looks for copies of the person's data there, and moves one only when they press "Move to my folder".
>
> iPhone backups and Messages: only when the person presses "Find backups" or "Copy" and opens that folder in the system's window. The app copies from them into the person's own folder and changes nothing there.
>
> Network: "Send to my phone" offers one file to the person's phone on their own Wi-Fi, for one download or 15 minutes. That's when macOS asks about devices on the local network. "Model on this computer" is optional and talks to Ollama on the same Mac, if they have it. Buttons for each service open its page in the browser.
>
> Faces are found and grouped on the Mac with models inside the app. Nothing about them leaves it.

## Screenshots, in this order

[`pictures.py`](pictures.py) takes them on GitHub's Mac with Irene's made-up life, and they're in [`pictures/`](pictures/). Apple takes 1 to 10, as .jpg or .png, in one of these sizes: 1280 x 800, 1440 x 900, 2560 x 1600 or 2880 x 1800.

1. The page, at a year with photos and people
2. The window: Get your data
3. Asking "When did I meet Leo?"
4. A month on the page

## TestFlight: What to Test

Thank you for trying Selfkeeper on your Mac. Nothing you do in it leaves your Mac. Please try these, with your own things:

1. Press "Choose folder…" and choose a folder with photos or downloads of your data. Press "Make my page". Does the page open in your browser?
2. At "Messages on this Mac", press Copy, then Open in both windows, without clicking anything inside them. Does it say how many messages it copied? If it says that macOS didn't allow it, send me the exact words and your macOS version (Apple menu → About This Mac).
3. If you back up an iPhone to this Mac: press "Find backups", then Open. Does your iPhone appear, and can you copy from it?
4. Press "Find faces". Are the people grouped right?
5. Press "Send to my phone". Press Allow if your Mac asks. Does your phone open the link?
6. Quit Selfkeeper and open it again. Does it still know your folder?

Tell me what didn't work, with a picture of it if you can.

## TestFlight: Beta App Description

Selfkeeper makes one page of your life from copies of your own data: photos, chats, posts, places and music, by year and month. Everything happens on your Mac.
