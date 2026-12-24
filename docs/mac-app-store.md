# The Mac app on the App Store

This page is the way from here to the Mac App Store, step by step. You don't need a Mac: GitHub's Macs build the app, try it, sign it and send it to Apple. You do your part in a browser, plus one short step on any computer.

The Mac app goes under the same App Store listing as the iPhone app. On the day it's released it replaces the iPhone app on Macs. After that, Apple doesn't let you take the Mac out of the listing again.

You need the Apple Developer account you used for the iPhone app. Steps 1 to 4 are done once.

## 1. A key for sending the app to Apple

1. Open [App Store Connect](https://appstoreconnect.apple.com). If it shows a new agreement, accept it first: Apple takes no uploads before that. Then open **Users and Access** → **Integrations**. If you see **Request Access**, press it, agree, and wait until Apple says yes.
2. Choose **Team Keys**, then **Generate API Key** (it's a **+** if you already have a key).
3. Name it "GitHub". Under **Access**, choose **Admin**: Apple lets only that role make certificates, and a key's role can't be changed later. Press **Generate**.
4. Press **Download API Key** next to it. You get a file whose name ends in `.p8`. Apple gives it only once.
5. Leave the page open. Step 3 needs the **Key ID** next to the key and the **Issuer ID** near the top.

## 2. A key for signing the app

Apple takes only apps signed with your own key. You make it once.

1. Open a terminal. On Windows: **Start**, type "PowerShell", press Enter. Only a tablet or a phone? See [Without a computer](#without-a-computer).
2. Paste this, then press Enter twice when it asks for a passphrase:
   ```
   cd ~
   ssh-keygen -t rsa -b 2048 -m PEM -f mac-signing-key
   ```
3. Show the key:
   ```
   cat mac-signing-key
   ```
   It starts with `-----BEGIN RSA PRIVATE KEY-----` and ends with `-----END RSA PRIVATE KEY-----`. Everything from the first dash to the last is the key.
4. Save the key somewhere safe, like your password manager. Every later version needs the same one.

If Windows doesn't know `ssh-keygen`: **Start** → **Optional Features** → add **OpenSSH Client**, and open PowerShell again.

## 3. Give both keys to GitHub

1. In the repository on github.com: **Settings** → **Environments** → **New environment**. Name it `app-store` and press **Configure environment**.
2. Under **Deployment branches and tags**, choose **Selected branches and tags**.
3. Press **Add deployment branch or tag rule**. Choose **Tag** as the **Ref type**, type `mac-store-*`, and press **Add rule**. Now only an upload can use the keys.
4. Under **Environment secrets**, press **Add environment secret** and add these four, with exactly these names:

| Name | What to paste |
|---|---|
| `ASC_KEY` | Everything in the `.p8` file. Open it with Notepad |
| `ASC_KEY_ID` | The Key ID |
| `ASC_ISSUER_ID` | The Issuer ID |
| `MAC_SIGNING_KEY` | The whole key from step 2, with its first and last line |

GitHub then lists the four names and never shows what's in them. Put the `.p8` file in your password manager too, and delete both files from the computer. Never put them in the repository, a chat or an email.

## 4. Add the Mac to the listing

1. In App Store Connect → **Apps** → Selfkeeper, press **Add Platform** on the left, choose **macOS**, and press **Add**.
2. A macOS version 1.0 appears. Change its number to the app's own, `0.2.2` (it's `version` in [`pyproject.toml`](../pyproject.toml)), and press **Save**.

## 5. Upload

Tell me to upload it. Or do it yourself, in your copy of the repository:

```
git pull
git tag mac-store-0.2.2-1
git push origin mac-store-0.2.2-1
```

Don't make this tag on GitHub's Releases page. A release there would break the download links on the website.

You can watch it at github.com: **Actions** → **mac-store**. GitHub's Mac builds the app, uses it like a person would, signs it, asks Apple to check it, and sends it. The first time, it also gets your two Mac certificates from Apple. When everything is green, Apple has it. They email you when it's ready in App Store Connect.

If something is red, open it: the last lines say what's wrong and what to do.

**If Apple doesn't let GitHub make a certificate**, the run's page has a file for you, and says which two kinds of certificate to choose:

1. On the run's page, under **Artifacts**, download **certificate-request**, and unzip it.
2. Open [your certificates](https://developer.apple.com/account/resources/certificates/list) at Apple and press **+**. Choose **Mac App Distribution**, press **Continue**, choose the file `selfkeeper.certSigningRequest`, and press **Continue**. You don't need to download the certificate.
3. Do it again with **Mac Installer Distribution** and the same file.
4. Back on the run's page: **Re-run jobs** → **Re-run failed jobs**.

If Apple says you have too many certificates, stop and tell me. Don't revoke the one Expo made: the iPhone app needs it.

## 6. The encryption question

In App Store Connect → Selfkeeper → **TestFlight** → **macOS**, the build may say **Missing Compliance**. Press **Manage** next to it.

The Mac app can open encrypted iPhone backups. It does that with standard encryption (AES) that comes with the app, not with macOS. So choose the answer about **standard encryption algorithms**, not the answer you gave for the iPhone app, which has none. If the app is offered in France, Apple then asks for a French form. Stop there and tell me.

## 7. Let someone try it on a Mac

GitHub's Mac has already used the app, with made-up data. It can't show how the app gets on with someone's own Messages, iPhone backup and phone. So ask one person to try it. They need a Mac with an Apple chip (M1 or later) and macOS 14 or later.

1. In App Store Connect → Selfkeeper → **TestFlight**: if there's no group under **Internal Testing**, press **+** next to it, name one, and press **Create**. Apple wants that group before you can invite anyone else.
2. Press **+** next to **External Testing**, name the group "Mac", and press **Create**.
3. In that group, press **Add Builds**, choose **macOS** and the version, select the build, and press **Add**.
4. Paste **What to Test** from [`listing.md`](../packaging/mac-store/listing.md), tick **Automatically notify testers**, and press **Submit Review**. If Apple asks for test information first, the description is on the same page, and the email is yours.
5. Press **+** next to **Testers** and add the person's email address.

Apple looks at the first build before anyone gets it. Then your tester gets an email. On their Mac they install **TestFlight** from the App Store, open the email, and press **View in TestFlight**, **Accept** and **Install**. The test lasts up to 90 days.

Go on when they say that everything on the list works. If something doesn't, send me what they saw.

## 8. The store page and the review

First open [selfkeeper.app/privacy](https://selfkeeper.app/privacy/). It must say "iPhone, Android and Mac". If it doesn't, tell me before you go on.

In App Store Connect → Selfkeeper → the macOS version, fill in:

| What | Where it is |
|---|---|
| Screenshots | [`packaging/mac-store/pictures/`](../packaging/mac-store/pictures/), in the order of their names |
| Promotional text, description | [`packaging/mac-store/listing.md`](../packaging/mac-store/listing.md) |
| Keywords | The same page. Replace the iPhone app's |
| Support URL, marketing URL, copyright | Apple copies them from the iPhone app |
| Build | Press **+** next to **Build** and choose the one your tester tried |
| App Review notes | [`listing.md`](../packaging/mac-store/listing.md). Replace the iPhone app's, and untick **Sign-in required** |
| App Store Version Release | **Manually release this version**, if you want to choose the day |

The name, category, price, privacy policy and App Privacy answers are the iPhone app's.

The age rating is the iPhone app's too, but Apple has added questions to it. Open **App Information** → **Age Rating** and answer any that are new: the answers are in [`review-notes.md`](../mobile/store/review-notes.md#age-rating). Apple doesn't take the app for review before that.

Then press **Save**, **Add for Review**, and **Submit for Review**.

Apple emails you their answer. If it's no, send me what they wrote. If it's yes and you chose to release it yourself, press **Release This Version**. It can take a day to appear in the store.

## The next versions

1. Tell me what's new. I raise the version number and upload it.
2. In App Store Connect, press **+** next to **macOS**, type the new number, and press **Create**.
3. Fill in **What's New**, choose the new build, and do the end of step 8 again.

## Take a key back

If a key gets lost, or someone else may have seen it:

- **The key for sending:** **Users and Access** → **Integrations** → **Team Keys** → **Edit**, select it, **Revoke Key**, **Revoke**. It stops working at once and can't be brought back. Make a new one (step 1) and paste its three values into GitHub again (step 3).
- **The key for signing:** in [your certificates](https://developer.apple.com/account/resources/certificates/list) at Apple, revoke the two Mac ones, not the one Expo made. Make a new key (step 2) and paste it into GitHub. Versions already in the store keep working.

To take both away from GitHub: **Settings** → **Environments**, and the bin next to `app-store`.

## Without a computer

GitHub can open a computer for you in the browser. It's free for a personal account, up to a monthly limit you won't reach here.

1. In the repository: **Code** → **Codespaces** → **+**. A window with a terminal at the bottom opens.
2. Do step 2 in that terminal.
3. When the key is saved in GitHub and in your password manager, open [github.com/codespaces](https://github.com/codespaces) and delete it: **…** → **Delete**.
