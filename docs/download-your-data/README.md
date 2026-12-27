# How to download your data

Download what you want to keep. You don't have to do all of it at once. Apps move their menus around, so if a step isn't where this page says, search the app's help for "download your information" or "export".

Keep the files on your own computer or an encrypted drive. Don't email them, and don't upload them anywhere you didn't choose.

The Selfkeeper app can help. Its first card, Get your data, opens each service's download page, remembers what you asked for, and moves each export from your Downloads folder into your exports folder when you press Move to my folder. It only looks at file names there.

## Telegram (on a computer)
1. Install [Telegram Desktop](https://desktop.telegram.org/) and log in.
2. **Settings → Advanced → Export Telegram data.**
3. Tick **Personal chats** (and groups, if you want them), plus **Photos**, **Voice messages** and **Videos** if they matter to you.
4. Format: **Machine-readable JSON**. Click **Export**. It can take a while.

## WhatsApp (on the phone, one chat at a time)
- **iPhone:** open a chat → tap the name at the top → **Export chat** → **With all media** → save it to Files.
- **Android:** open a chat → **⋮ → More → Export chat** → **Include media**.
- **Every chat at once, from an iPhone:** see the next section.
- WhatsApp's own steps: [How to export your chat history](https://faq.whatsapp.com/1180414079177245).

## Messages and photos on an iPhone (iMessage, texts and every WhatsApp chat at once)
1. Connect the iPhone to your computer. On Windows, open the **Apple Devices** app (or **iTunes**). On a Mac, open **Finder** and click the iPhone.
2. Choose **Back up all of the data on your iPhone to this computer** (**to this Mac** on a Mac), then **Back Up Now**. If **Encrypt local backup** is on, you'll need its password.
3. In the Selfkeeper app, under **Get your data**, press **Find backups**, then **Copy messages**. Tick **Also copy its photos** to add the backup's photos too.

The copy goes into your exports folder as `iphone-` and the month of the backup. The backup itself isn't changed. Keep the older copies: an iPhone set to keep messages for a year forgets older ones, and Selfkeeper counts each message once. Photos go into `iphone-photos`, and each later backup adds only the new ones. With iCloud Photos on, the photos aren't in the backup: download them from iCloud.com instead.

On a Mac, **Messages on this Mac** copies everything Messages keeps there. First turn on Selfkeeper in **System Settings → Privacy & Security → Full Disk Access**, or the Mac won't let it read Messages.

## Instagram
[Open Instagram's download page](https://accountscenter.instagram.com/info_and_permissions/dyi/), or in the app: **Settings → Meta Account** (some people still see **Accounts Center**) **→ Your information and permissions → Export your information**. Then **Create export** → your profile → **Export to device** → all your information → Format **JSON**, Media quality **High**, Date range **All time** → **Start export**. You'll get an email when it's ready. Instagram says it can take up to 30 days. After that you have 4 days to download it.

## Facebook
[Open Facebook's download page](https://accountscenter.facebook.com/info_and_permissions/dyi/), or in the app: **Settings → Meta Account** (or **Accounts Center**) **→ Your information and permissions → Export your information**, then the same choices as Instagram: **Create export**, **Export to device**, **JSON**, **All time**, **High** quality, **Start export**. You have 4 days to download it once it's ready.

Since 2024 most Messenger chats with one person are encrypted, and Facebook leaves them out of this download, so a chat can seem to stop that spring. They come in a second file. On a computer, open facebook.com/messages and follow [Facebook's steps for encrypted chats](https://www.facebook.com/help/messenger-app/677912386869109). Add that file as it is, next to the first one: Selfkeeper joins the two halves of a chat. I haven't tried it on a real second file yet, so if yours isn't read, please open an issue and say so.

## Google (photos, Drive, contacts, calendar, YouTube)
1. Go to [Google Takeout](https://takeout.google.com).
2. **Deselect all**, then tick what you want: **Google Photos**, **Drive**, **Contacts**, **Calendar**, and **Mail** or **YouTube** if you want them.
3. If you tick **My Activity** or **YouTube**, choose **JSON** instead of HTML for My Activity and for YouTube history. Selfkeeper reads only the JSON.
4. **Next step → Export once → .zip → Create export.** The link in the email works for about a week, and lets you download the copy 5 times. To get a new copy by itself every two months for a year, choose **Add to Drive** and scheduled exports instead. Then, in the Selfkeeper app on your computer (from version 0.2.2), choose the folder where they arrive in your Google Drive, and it shows you each one.
5. Your location history now lives on your phone. On an iPhone: **Google Maps → your picture → Settings → Location & Privacy → Export Timeline data**. On Android: **Settings → Location → Location services → Timeline → Export Timeline data**. Google's own steps: [Manage your Google Maps Timeline](https://support.google.com/maps/answer/6258979).

Look at two Timeline settings while you're there. With auto-delete on, Google Maps deletes the places older than 3, 18 or 36 months, and they can't be brought back. If you want to keep them, turn it off: in Google Maps, your picture → **Your Timeline → ⋮ or More → Location & privacy settings → Auto-delete Timeline**. The cloud at the top right of your Timeline then turns on a backup, an encrypted copy on Google's servers that you can bring to a new phone. It works only with auto-delete off. Whether to change either one is up to you. The exported file is yours in any case.

## LinkedIn (on a computer)
[Open LinkedIn's download page](https://www.linkedin.com/mypreferences/d/download-my-data), or **Me → Settings & Privacy → Data privacy → Get a copy of your data**. Tick only **Positions**, then **Request archive**. It arrives by email within minutes, and the link works for 72 hours. Selfkeeper reads only your jobs. If you want everything LinkedIn has, take the larger archive instead, which takes a day or two. LinkedIn is a sales version of your career, so also write down what really happened in your own words.

## Spotify, X, Netflix, ChatGPT, Goodreads
- **Spotify:** [Privacy settings](https://www.spotify.com/account/privacy/) → tick only **Extended streaming history** → **Request data**. It covers the whole life of your account, while **Account data** has only the past year. It can take up to a month.
- **X (Twitter):** [Download an archive of your data](https://x.com/settings/download_your_data) → **Request archive**.
- **Netflix:** [Viewing activity](https://www.netflix.com/viewingactivity) → choose your profile → **Download all** at the bottom of the page. The file comes right away. If you canceled Netflix, [ask for a copy of your information](https://www.netflix.com/account/getmyinfo) instead, which can take up to 30 days. Netflix keeps what you watched for 24 months after you leave.
- **ChatGPT:** [Data controls](https://chatgpt.com/#settings/DataControls) → **Export data → Export → Confirm export**. It can take up to 7 days. The link comes by email or text message and works for 24 hours.
- **Goodreads** (on a computer): [Import and export](https://www.goodreads.com/review/import) → **Export Library**, then the link that appears under the button.

## Diaries, more chats, films and books
Selfkeeper reads these too. I haven't tried a real export of any of them yet, so if yours isn't read, please open an issue and say which service it was, without the file.

- **Apple's Journal** (iPhone): **Settings → Apps → Journal → Export All Journal Entries → Export**. It saves `AppleJournalEntries.zip` in Files. [Apple's steps](https://support.apple.com/121822).
- **Day One:** **Settings → Import/Export**, every journal, all dates, format **JSON**. [Day One's steps](https://dayoneapp.com/guides/tips-and-tutorials/exporting-entries).
- **Journey:** **Settings → Data & Cloud Services** → the place your journal is kept in → **Export**, as a ZIP and not as a document.
- **Claude:** on [claude.ai](https://claude.ai/settings) in a browser (the phone app has no export): **Settings → Privacy → Export data**. The link comes by email, works for 24 hours, and maybe only once. [Their steps](https://support.claude.com/en/articles/9450526-export-your-claude-data).
- **Gemini:** in Google Takeout, **My Activity** as **JSON** has it. The box called Gemini doesn't: it has only your Gems.
- **Signal:** in the app: **Settings → Chats → Export chat history**, without media. It makes a folder called `signal-export-` and the date; the file you need is `main.jsonl` in it. If the button isn't there, Signal needs an update. The folder isn't locked: anyone who opens it can read your chats, so delete it once they're in. [Signal's steps](https://support.signal.org/hc/articles/360007059752).
- **Snapchat:** [My Data](https://accounts.snapchat.com/accounts/downloadmydata) → JSON files, with your chat history and friends. It has only the messages that were saved in a chat.
- **TikTok:** in the app: **Settings and privacy → Account → Download your data**, format **JSON**. You have about 4 days to download it once it's ready.
- **Letterboxd:** [Settings → Data](https://letterboxd.com/settings/data/) → **Export your data**.
- **StoryGraph:** **Manage Account** → export your library.

## Health
- **iPhone:** **Health** app → your picture → **Export All Health Data**.
- **Samsung:** **Samsung Health → Settings → Download personal data**.
- Other apps (sleep, cycle, mood, food) usually have **Export** in their settings.

## Photos
- **iPhone / iCloud:** connect the phone to a computer and copy the photos, or download them from [iCloud Photos](https://www.icloud.com/photos/).
- **Google Photos:** through Google Takeout (above).
- **Old drives and folders:** copy the folders as they are. Don't rename anything.

## Paper documents
Scan with your phone (iPhone: **Notes → camera → Scan Documents**, or a free scanner app), one PDF per document. You don't need to name them.

## For someone else
If you're building an archive for someone else, get their written agreement first. There's a [consent form](consent.md) you can adapt.
