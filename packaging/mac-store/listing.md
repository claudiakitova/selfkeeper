# Mac App Store texts

The name, subtitle, category, age rating, privacy policy and App Privacy answers are shared with the iPhone app ([its texts](../../mobile/store/listing.md)). These are only for the Mac. "Data Not Collected" stays true: this version has no Gemini. The numbers are Apple's limits.

## Promotional text (170)

Get your photos, chats and posts back from the companies that hold them, and see your whole life on one page. It's made on your Mac, and nothing goes over the internet.

## Description (4,000)

Your photos, chats and posts are held by a dozen companies, and you only see them through their apps. Selfkeeper for Mac helps you get them back and makes one page of your life from them, by year and month: where you were, who you talked to, and what you posted, listened to, read and watched.

HOW IT WORKS
1. Ask each service for a copy of your data. Selfkeeper opens the right page for each one and, if you like, watches your Downloads folder for the copies.
2. Choose the folder with your copies. Zips can stay zipped.
3. Press "Make my page". It opens in your browser and is saved as one file in a folder you choose.

WHAT IT READS
Photos, Telegram, WhatsApp, Messenger and Instagram chats, Google location history, Facebook, Instagram and X posts, calendars, Google Keep, LinkedIn, Spotify, YouTube, Netflix, Goodreads, AI chats, mood diaries, Apple Health exports, and notes you write yourself. It can also copy your messages and photos from an iPhone backup on your Mac, and your messages from Messages, when you open those folders for it.

ASK ABOUT YOUR LIFE
Type "When did I meet Leo?" and get the answer from your own records, with the records it came from. If you use Ollama, a separate free program that runs AI models on your Mac, it can write the answer too.

PEOPLE IN YOUR PHOTOS
Selfkeeper finds the faces in your photos and groups each person. You name someone once, and your page shows who was with you each month. You can delete all faces with one button.

TRY IT FIRST
You can look around before you add anything. The app comes with the life of a made-up woman, Irene Brooks, with a grandfather, a cat named Pixel and somebody called Leo.

ON YOUR IPHONE TOO
Send everything on your page to Selfkeeper on your iPhone over your own Wi-Fi.

PRIVACY
Everything happens on your Mac. Selfkeeper has no account, no ads and no tracking, and sends nothing over the internet. Your original files are never changed.

Selfkeeper is free and open source: github.com/claudiakitova/selfkeeper

## Keywords (100)

archive,export,takeout,life,timeline,photos,chats,faces,backup,messages,diary,memories,data,history

## Notes for App Review

App Store Connect → the version → App Review Information → Notes. Apple allows 4,000 characters. Put the Mac and the macOS version it was tried on where the brackets are.

> Selfkeeper makes one private page from copies of a person's own data. It's free, has no account, works the same in every country and uses no outside service. Tested on [Mac, macOS].
>
> TRY IT WITHOUT ANY DATA: press "Try it with a made-up life", near the top of the window. The app reads the exports of Irene Brooks, who doesn't exist, from inside the app and opens her page in a second window. In the first window, ask "When did I meet Leo?" and press "Send to my phone". "Stop, and use my own data" ends it.
>
> WITH YOUR OWN FILES: press "Choose folder…", choose a folder with photos, then "Make my page". The app asks once where to save the page and opens it in the browser. Then press "Find faces". A person is shown from the third picture of them on.
>
> WHAT EACH PERMISSION IS FOR
> app-sandbox: everything runs in the sandbox, without exceptions.
> files.user-selected.read-write: to read the folder with the person's exports, save the page, and copy messages or an iPhone backup into that folder. The person chooses every folder in the system's window.
> files.bookmarks.app-scope: to remember those folders, so they are asked for only once.
> files.downloads.read-write: for "Watch my Downloads folder", which is off at first. It finds exports by their names (in an unfamiliar zip, by the names of the files inside). A file moves only when the person presses "Move to my folder".
> network.server: only for "Send to my phone", which appears once a page is made. The Mac offers one file to a phone on the same Wi-Fi, for one download or 15 minutes. macOS may ask about the local network at that moment.
> network.client: the window is a WKWebView, which needs it even to show the app's own page. "Model on this computer" uses it too. That's optional and talks only to Ollama on the same Mac, if the person has it.
>
> MESSAGES, CONTACTS, IPHONE BACKUPS: read only after the person presses "Copy" or "Find backups" and opens each folder in the system's window. The app copies them into the person's own folder and never changes the originals. Contacts are the second window after "Copy". They only put names on the messages, and with Cancel the messages are copied without names. The app doesn't ask for Full Disk Access.
>
> FACE DATA: the app looks for faces only when the person presses "Find faces", with models that are inside the app. For each face it keeps a small picture, numbers that describe it, and the name the person types. They are used only to group photos by person. All of it stays in the app's container on this Mac, is never sent or shared, and is kept until the person presses "Delete all faces", beside "Find faces". The page the person saves also shows the names they typed.
>
> The names of services only say whose files the app can read. It never signs in to them: "Open" shows the service's own page in the browser.

## Screenshots, in this order

[`pictures.py`](pictures.py) takes them on GitHub's Mac with Irene's made-up life, and they're in [`pictures/`](pictures/). Apple takes 1 to 10, as .jpg or .png, in one of these sizes: 1280 x 800, 1440 x 900, 2560 x 1600 or 2880 x 1800.

1. The page from the top: totals, the years and the first months
2. The window: Get your data
3. Asking "When did I meet Leo?"
4. A month on the page

## TestFlight: What to Test

Thank you for trying Selfkeeper on your Mac. Nothing you do in it goes over the internet. Please try these, with your own things:

1. Press "Choose folder…" and choose a folder with photos or downloads of your data. Press "Make my page". Does the page open in your browser?
2. At "Messages on this Mac", press Copy, then Open in both windows, without clicking anything inside them. Does it say how many messages it copied? If it says that macOS didn't allow it, send me the exact words and your macOS version (Apple menu → About This Mac).
3. If you back up an iPhone to this Mac: press "Find backups", then Open. Does your iPhone appear, and can you copy from it?
4. Press "Find faces". Are the people grouped right? Does "Delete all faces" take them away?
5. Press "Send to my phone". Press Allow if your Mac asks. Does your phone open the link?
6. Quit Selfkeeper and open it again. Does it still know your folder?
7. Press "Try it with a made-up life". Is it clear that it isn't yours, and are your own things back after you stop?

Tell me what didn't work, with a picture of it if you can.

## TestFlight: Beta App Description

Selfkeeper makes one page of your life from copies of your own data: photos, chats, posts, places and music, by year and month. Everything happens on your Mac.
