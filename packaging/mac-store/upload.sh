#!/bin/bash
# From the finished app to TestFlight, without a Mac of one's own: gets the certificates from Apple, signs and packs the app, has
# Apple check it, uploads it and waits until Apple has gone through it. Sending it to App Review stays a button in App Store Connect.
#   packaging/mac-store/upload.sh Selfkeeper.app
# Runs on GitHub's Mac with four secrets: ASC_KEY, ASC_KEY_ID, ASC_ISSUER_ID and MAC_SIGNING_KEY. docs/mac-app-store.md says how to make them.
set -euo pipefail
umask 077  # the keys are in files for a few minutes, and only this user can read them
app=$1 here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d) before=()
keychain="$work/store.keychain-db" package="$work/Selfkeeper.pkg"
while IFS= read -r line; do before+=("$line"); done < <(security list-keychains -d user | sed 's/^ *"//; s/"$//')
forget() {
  security list-keychains -d user -s ${before[@]+"${before[@]}"}
  security delete-keychain "$keychain" 2> /dev/null || true
  rm -rf "$work"
}
trap forget EXIT
stop() { echo "$1" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"; exit 1; }
fact() { plutil -extract "$1" raw "$app/Contents/Info.plist"; }
apple() { python3 "$here/apple.py" "$1" "$work" "${@:2}"; }

bundle=$(fact CFBundleIdentifier)
version=$(fact CFBundleShortVersionString)
apple prepare "$bundle"  # says what's missing, if something is, before anything is made at Apple

password=$(uuidgen)
security create-keychain -p "$password" "$keychain"
security set-keychain-settings -lut 3600 "$keychain"
security unlock-keychain -p "$password" "$keychain"
security list-keychains -d user -s "$keychain" ${before[@]+"${before[@]}"}
for file in key.pem app.cer installer.cer; do
  security import "$work/$file" -k "$keychain" -T /usr/bin/codesign -T /usr/bin/productbuild > /dev/null
done
security set-key-partition-list -S apple-tool:,apple: -s -k "$password" "$keychain" > /dev/null
trusted() { [[ "$(security find-identity -v "$keychain")" == *"$(cat "$work/$1.sha1")"* ]]; }
for name in app installer; do
  trusted $name && continue
  apple issuer $name  # Apple's certificate between this one and Apple's root isn't on this Mac
  security verify-cert -q -l -L -p basic -c "$work/issuer.cer" || stop "The certificate from apple.com doesn't lead to a root this Mac trusts, so nothing is signed."
  security import "$work/issuer.cer" -k "$keychain" > /dev/null
  trusted $name || stop "This Mac doesn't trust the $name certificate from Apple, so nothing is signed."
  echo "Added Apple's certificate behind the $name certificate"
done

APP_IDENTITY=$(cat "$work/app.sha1") INSTALLER_IDENTITY=$(cat "$work/installer.sha1")
BUILD_NUMBER=${BUILD_NUMBER:-${GITHUB_RUN_NUMBER:+$GITHUB_RUN_NUMBER.$GITHUB_RUN_ATTEMPT}}  # higher every time, also when a run is started again
export APP_IDENTITY INSTALLER_IDENTITY BUILD_NUMBER PROFILE="$work/store.provisionprofile"
"$here/sign.sh" "$app" "$package"
build=$(fact CFBundleVersion)

read -r key_id issuer < "$work/upload.ids"
altool() { ${ALTOOL:-xcrun altool} "$@" --apple-id "$(cat "$work/app.id")" --api-key "$key_id" --api-issuer "$issuer" --p8-file-path "$work/upload.p8"; }
echo "Apple checks Selfkeeper $version ($build)"
altool --validate-app "$package" || stop "Apple's check found something in the app. The lines above this one in the log say what. Nothing was uploaded."
altool --upload-package "$package" || stop "The upload to Apple didn't work. The lines above this one in the log say why."
apple wait "$bundle" "$version" "$build"
