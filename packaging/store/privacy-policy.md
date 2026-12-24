# Selfkeeper for Windows and Mac: privacy policy

Last updated: Dec 24, 2026

Selfkeeper doesn't collect any information about you. It works on your computer, has no account, no analytics, no ads and no tracking, and nothing it reads comes to me. It sends something from your life only when you choose Google Gemini or Send to my phone, both described below. The version from the Microsoft Store has neither.

## What it reads

- the folder of exports you choose: photos, chats, posts, calendars, health records and whatever else you put there
- if you turn on Watch my Downloads folder: the names of the files there and the lists of files inside zips, to find your exports
- if you use the iPhone backup: your messages, WhatsApp chats, calls and contacts (for the names in your messages), and your photos if you choose them. If the backup is encrypted, you type its password, and Selfkeeper doesn't save it.
- on a Mac, if you press Copy next to Messages on this Mac: the messages and calls kept there, and your contacts for the names

Your exports can hold sensitive things, such as moods, sleep, period dates and other people's messages. Selfkeeper reads them to show them to you on your page and to answer your questions.

## What it keeps, and where

Everything is on your computer:

- your page, my-life.html, next to your exports folder, or in Documents if it can't be saved there
- what an iPhone backup, Messages on a Mac or your Downloads folder gave, in your exports folder, when you press the button for it
- if you use Find faces: the faces it found, the numbers it compares them by, and the names you gave them, in the file lifekeeper-faces.sqlite3 next to your exports folder
- if you use Send to my phone: the file it offers, my-life.selfkeeper.json, next to your page
- in your computer's folder for app data: which folder you chose, which services you asked for your data and when, and the two models for finding faces

These files aren't encrypted by Selfkeeper. Anyone who can open your files can read them, so lock your computer and consider turning on its disk encryption.

## What it sends, and when

- Google Gemini, only if you choose it under Ask about your life and paste your own key. Your question and the records that match it go to Google over an encrypted connection. The records can include your notes, posts, trips, moods, sleep, period dates and people's names. The lines of your chats are never sent. Google handles them under its own terms and privacy policy. To stop, choose My records. Your key isn't saved.
- Send to my phone, only when you press it. For 15 minutes, or until your phone has taken it, the file with everything on your page is offered on your own network, under a link that can't be guessed. It doesn't go over the internet. The file isn't encrypted on the way, so use a Wi-Fi you trust.
- Find faces downloads two models from GitHub the first time. None of your photos or faces are sent.
- A model on this computer is asked through Ollama, if you installed it, on the same computer.

The buttons under Get your data open each service's own page in your browser. What you do there is between you and that service.

## Deleting it

Delete the files listed above. Uninstalling removes the program and leaves your exports, your page and the faces file, because they are yours. The version from the Microsoft Store also takes its own app data with it.

## Children

Selfkeeper collects nothing from anyone, children included.

## Changes

If this policy changes, the new version will be posted on https://selfkeeper.app/privacy/computer/ with its date. Earlier versions stay in the history of this file on GitHub.

## Contact

Write to hello@selfkeeper.app. Then I have your address and what you wrote, and I use them only to answer you.
