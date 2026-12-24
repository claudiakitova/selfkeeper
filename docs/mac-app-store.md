# The Mac app on the App Store

The Mac app goes under the same App Store listing as the iPhone app. Once it's released, it replaces the iPhone app on Macs, and Apple doesn't let a platform be taken out of a listing again after both are approved.

You need a Mac, and the Apple Developer account you used for the iPhone app. Steps 1 to 4 are done once.

## 1. Two certificates

1. On your Mac, open **Keychain Access** → menu **Keychain Access** → **Certificate Assistant** → **Request a Certificate From a Certificate Authority**. Type your email, choose **Saved to disk**, and save the file.
2. At developer.apple.com/account → **Certificates** → **+**, choose **Apple Distribution**, upload that file, and download the certificate.
3. Do it again with **Mac Installer Distribution** and the same file.
4. Double-click both certificates to add them to your keychain.
5. In Keychain Access → **login** → **My Certificates**, select both (one starts with "Apple Distribution", the other with "3rd Party Mac Developer Installer"). Right-click → **Export 2 items** → save as `certificates.p12` with a new password.

Don't revoke the certificate Expo made for the iPhone app. If Apple says you have too many, stop and look at which ones are in use first.

## 2. A profile

At developer.apple.com/account → **Profiles** → **+**: choose **Mac App Store Connect**, the app ID `io.github.claudiakitova.selfkeeper`, and the Apple Distribution certificate from step 1. Name it "Selfkeeper Mac" and download it.

## 3. A key for uploading

In App Store Connect → **Users and Access** → **Integrations** → **App Store Connect API** → **Team Keys** → **+**: name it "GitHub", with the role **App Manager**. Download the `.p8` file (Apple gives it only once), and note the **Key ID** and the **Issuer ID** on that page.

## 4. Give them to GitHub

In the repository: **Settings** → **Environments** → **New environment**, named `app-store`. Under **Deployment branches and tags**, choose **Selected branches and tags** and add the tag rule `mac-store-*`. Then add these as **environment secrets**:

| Secret | What to paste |
|---|---|
| `MAC_CERTIFICATES` | In Terminal: `base64 -i certificates.p12 \| pbcopy`, then paste |
| `MAC_CERTIFICATES_PASSWORD` | The password from step 1 |
| `MAC_PROFILE` | `base64 -i Selfkeeper_Mac.provisionprofile \| pbcopy`, then paste |
| `ASC_KEY` | Everything in the `.p8` file, opened in TextEdit |
| `ASC_KEY_ID` | The Key ID |
| `ASC_ISSUER_ID` | The Issuer ID |

Never put these files in the repository, a chat or an email.

## 5. Add Mac to the listing

In App Store Connect → Selfkeeper → **Add Platform** → **macOS**. Then paste the texts from [`packaging/mac-store/listing.md`](../packaging/mac-store/listing.md).

## 6. Upload

Push a tag that starts with `mac-store-`:

```
git tag mac-store-0.2.2-1 && git push origin mac-store-0.2.2-1
```

GitHub builds the app, tests it in the sandbox, signs it, asks Apple to check it, and uploads it. Later it appears in App Store Connect → **TestFlight**. Install it from there and try it before you go on: this is the first time it runs with your real certificates.

Apple asks about encryption for each upload. The app opens encrypted iPhone backups with standard encryption (AES), and includes OpenSSL. Answer from what Apple's questions say, not from the iPhone app's answers, because that app has no encryption of its own.

## 7. Review

In the macOS version, choose the build, add the screenshots, and press **Add for Review**.
