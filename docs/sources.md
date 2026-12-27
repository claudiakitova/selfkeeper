# Sources

Every source I know of, how to get it, and what it gives you, grouped by what it tells you about your life. The last column shows whether [Selfkeeper](../toolkit/selfkeeper/) reads it today.

"✓ new" means that I wrote the reader from descriptions of the file and tested it on made-up ones, and haven't tried a real export yet. These are also newer than version 0.2.2 of the computer app, so for now they need [the code from this repository](../README.md#what-it-reads) or version 0.2.1 of the phone app. If yours isn't read, please open an issue and say which service it was. Don't attach the file: it's private.

The phone app also takes files from services marked "not yet" or not listed here, when they have dates and words in them: it shows a few lines, asks whether they're yours and what to call them, and puts them on their days.

## Where you were

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| Phone photos | Copy from the phone; iCloud.com; Google Takeout → Photos; the Selfkeeper app copies them from an iPhone backup | Date and place of every photo: homes, trips, and who is in them | ✓ (place from the photo's data with Pillow, and pillow-heif for iPhone photos, or from Takeout's .json files) |
| Google location history | Takeout → Location History; or Google Maps → Your Timeline → export (phone) | Places visited, by day | ✓ both formats |
| Calendars | Google Calendar → Settings → Export; Apple Calendar → File → Export (.ics) | Appointments, trips, birthdays | ✓ |
| Travel bookings | Airline and booking site accounts, or the confirmation emails | Flights, hotels, dates | not yet |
| Uber, Bolt, taxi apps | Privacy settings → download your data | Trips around the city | not yet |
| Strava, Garmin, fitness trackers | Export activities (GPX, CSV) | Runs, walks, hikes with routes | not yet |
| Visas, tickets, travel documents | Your files and scans | Trips and the dates you crossed borders | not yet |

## Who you talked to

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| Telegram | Desktop app → Settings → Advanced → Export (JSON) | Every chat, with dates | ✓ |
| WhatsApp | Each chat → Export chat. On an iPhone, the Selfkeeper app copies every chat at once from an iPhone backup | One chat per file, or all of them | ✓ |
| Messenger, Instagram messages | Meta's "Export your information" (JSON). Encrypted Messenger chats come in [a second file](download-your-data/#facebook) | Chats from Facebook and Instagram | ✓ |
| Text messages (Android) | The "SMS Backup & Restore" app (XML) | Texts, by contact | ✓ |
| Text messages (iPhone, Mac) | The Selfkeeper app copies them from an iPhone backup on your computer (Apple Devices app or iTunes on Windows, Finder on a Mac), or from Messages on a Mac | iMessage and SMS, with names from your contacts | ✓ |
| Calls (iPhone, Mac) | The Selfkeeper app copies them from an encrypted iPhone backup, or from a Mac | Who called whom and for how long, for people in your contacts | ✓ |
| Email | Google Takeout → Mail (.mbox); Outlook → export (.pst) | The people you wrote to, and when | ✓ Gmail, sent mail only |
| Signal | Settings → Chats → Export chat history. It makes a folder, and the file to add is `main.jsonl` | Every chat, with dates. Messages that disappear by themselves aren't in it | ✓ new |
| Snapchat | [My Data](https://accounts.snapchat.com/accounts/downloadmydata), as JSON | Chats that were saved there. Messages that disappeared aren't in the copy | ✓ new |
| TikTok | Settings and privacy → Account → Download your data (JSON) | Chats, your comments and searches. The videos you watched are only links and are left out | ✓ new |
| Discord | Settings → Data & Privacy → Request data | Only your own side of each chat: what others wrote isn't in the copy | not yet |
| Viber, Slack | Each service's data download | Chats and posts | not yet |
| Contacts | Google Contacts or iCloud → export (.vcf). An iPhone backup's contacts come along with its messages | Names, birthdays | names for iPhone and Mac messages; birthdays and numbers in the iPhone app; .vcf not yet |
| Screenshots of chats | Chats you no longer have can be typed back in from screenshots, with a model's help | Conversations that were lost | not yet |

## What you wrote

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| Facebook, Instagram posts, stories and comments | "Export your information" (JSON) | Posts, stories and your comments, with dates | ✓ |
| X / Twitter | Settings → Your account → Download an archive | Tweets (retweets are left out because they're other people's words) | ✓ |
| Notes | Google Keep (Takeout) | Lists and notes with dates | ✓ |
| Diaries | Apple's Journal: Settings → Apps → Journal → Export All Journal Entries. Day One: Settings → Import/Export, as JSON. Journey: Settings → Data & Cloud Services → Export, as a zip | Your entries, with dates, and from Day One and Journey also where you were. Not the pictures | ✓ new |
| Notes apps | Notion (Markdown), Evernote (ENEX), Apple Notes (with an exporter app) | Notes | not yet |
| Mood diaries | DailyBean, Daylio and similar: export in each app (CSV) | A mood and a few words for each day | ✓ |
| Your own documents | Word and Excel files with notes, lists and plans | Notes you kept outside any app | not yet |
| Blogs, essays, articles | Your blog's export, or saved pages | Long writing | not yet |
| AI chats | ChatGPT → Settings → Data controls → Export | What you asked about, in your words (check that every chat is yours) | ✓ titles and dates |
| Claude, Gemini | Claude: on claude.ai, Settings → Privacy → Export data. Gemini: Google Takeout → My Activity (choose JSON) | The same | ✓ new, titles and dates |
| Search history | Google Takeout → My Activity → Search (choose JSON) | What you looked up, and when | ✓ |

## Music, films, books

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| Spotify | Account → Privacy → request "Extended streaming history" | What you listened to, month by month | ✓ |
| YouTube | Google Takeout → YouTube → history, as JSON | Channels you watched | ✓ |
| Netflix | Viewing activity → Download all | Series and films | ✓ |
| Goodreads | My Books → Import and export → Export library | Books read, with dates; read books without a date are listed under "Date unknown" | ✓ |
| StoryGraph | Manage Account → export your library | Books read, with dates. A book Goodreads has too counts once | ✓ new |
| Letterboxd | [Settings → Data](https://letterboxd.com/settings/data/) → Export your data | The films in your diary, and what you wrote about them | ✓ new |
| Apple Music, Kindle | Each service's privacy or export page | Listening, highlights | not yet |
| TV trackers | MyShows, Trakt, TV Time: export in each app | Series you watched, by episode | not yet |
| Courses | Course materials, notes and certificates | What you learned, and when | not yet |
| Hobbies | Patterns, drafts, scripts, photos of what you made | What you made in your free time | not yet |

## Work and money

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| LinkedIn | On a computer: Settings → Data privacy → Get a copy of your data → Positions | Jobs and dates. Like a CV, it's a sales version, so your own notes take priority | ✓ |
| CVs, contracts, payslips | Your files, scanned if on paper | Real titles, dates, pay | not yet |
| Work files | Projects, presentations, papers, a dissertation, job applications | What you actually worked on | not yet |
| Job search | Notion or spreadsheet trackers, applications, cover letters | Where you applied, and what happened | not yet |
| Time trackers | aTimeLogger, Toggl and similar: export (CSV) | How you spent your hours | ✓ aTimeLogger |
| Bank and card statements | Online banking (CSV or PDF) | Where you lived, big purchases, income | not yet |
| Tax and pension documents | Your tax office or pension fund's website (PDF) | Income and jobs by year, as the state recorded them | not yet |
| Budgets and spending spreadsheets | Your own files | What you earned and spent, in your categories | not yet |
| Amazon and shops | Privacy requests, order history | What you bought, and when | not yet |
| Marketplaces you sell on | Avito, eBay and similar: your listings and photos | What you sold, and when | not yet |

## Health

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| Apple Health | Health app → your picture → Export All Health Data (`export.zip`) | Steps a day and sleep a night | ✓ steps and sleep |
| Google Fit | Google Takeout → Fit | Steps a day | ✓ steps |
| Samsung Health, and weight and heart rate from any of them | Export in each app | Weight, heart rate | not yet |
| Patient portals and lab results | Download PDFs; some portals export standard records (FHIR) | Diagnoses, results, medications | not yet |
| Medical imaging | Ask the clinic for the files (DICOM) or the report | Scans such as X-rays and mammograms, with dates | not yet |
| Dental records | Ask your dentist for the treatment plan and images | Treatments and dates | not yet |
| Vaccination certificates | Your health service's app or website (PDF) | Vaccines and dates | not yet |
| Flo | Settings → Request my data (JSON) | When each period started | ✓ |
| Other cycle and food apps | Clue, FatSecret, MyFitnessPal: export in each app's settings | Daily patterns | not yet |
| Genetic tests | 23andMe, Genotek and similar: download the raw data and the reports | Risk markers. Keep them private and offline | not yet |

## Things only you have

| Source | How to get it | What it gives | Read |
|---|---|---|---|
| Your own notes | Write `my_events.csv` | The main events, in your words. Selfkeeper shows them first in each month | ✓ |
| Where you lived | Write `my_homes.csv` | Home for each period, so trips are found correctly | ✓ |
| Paper | Scan with your phone | Diplomas, letters, medical and legal papers | not yet (needs OCR) |
| Old phones, drives, cameras | Copy them whole | Years that were never exported | ✓ photos |
| Voice memos, recordings, home videos | Copy the files; digitize old tapes | Voices, meetings, conversations | not yet (needs transcription) |
| Family albums | Scan, and write who is in each photo | Childhood, parents, grandparents | ✓ (dates from file names) |

## What to add to Selfkeeper next

My order, by how many people have the source and how much it adds: Notion, bank statements (CSV), and Strava routes. To add one, see [CONTRIBUTING](../CONTRIBUTING.md).

## Credits

Town names and locations are from [GeoNames](https://www.geonames.org/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selfkeeper keeps a shortened copy: places with more than 15,000 people, with name, location, country and population.
