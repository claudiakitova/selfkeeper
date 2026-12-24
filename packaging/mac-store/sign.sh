#!/bin/bash
# Signs the finished app for the App Store and packs it into the .pkg that Apple takes. Doesn't send it anywhere.
#   packaging/mac-store/sign.sh Selfkeeper.app Selfkeeper.pkg
# upload.sh gives it APP_IDENTITY and INSTALLER_IDENTITY (certificates in the keychain), PROFILE (a .provisionprofile file) and BUILD_NUMBER.
# Without them it's a rehearsal: the same steps with no one's name, and a .pkg Apple would refuse.
set -euo pipefail
app=$1 pkg=$2 here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
rights="$work/entitlements.plist"
cp "$here/entitlements.plist" "$rights"
[ -z "${BUILD_NUMBER:-}" ] || plutil -replace CFBundleVersion -string "$BUILD_NUMBER" "$app/Contents/Info.plist"
bundle=$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist")

if [ -n "${PROFILE:-}" ]; then
  security cms -D -i "$PROFILE" > "$work/profile.plist"
  team=$(plutil -extract TeamIdentifier.0 raw "$work/profile.plist")
  allowed=$(/usr/libexec/PlistBuddy -c "Print :Entitlements:com.apple.application-identifier" "$work/profile.plist")
  [ "$allowed" = "$team.$bundle" ] || { echo "The profile is for another app than $bundle"; exit 1; }
  cp "$PROFILE" "$app/Contents/embedded.provisionprofile"
  /usr/libexec/PlistBuddy -c "Add :com.apple.application-identifier string $team.$bundle" "$rights"
  /usr/libexec/PlistBuddy -c "Add :com.apple.developer.team-identifier string $team" "$rights"
else
  echo "Rehearsal: no certificates, so this .pkg can't go to Apple"
fi

xattr -cr "$app"                        # Apple refuses a file marked as downloaded,
chmod -R u+rwX,go+rX,go-w "$app"        # and one that only its owner can read
codesign --force --deep --sign "${APP_IDENTITY:--}" "$app"
codesign --force --sign "${APP_IDENTITY:--}" --entitlements "$rights" "$app"
codesign --verify --deep --strict "$app"
if [ -n "${INSTALLER_IDENTITY:-}" ]; then
  productbuild --component "$app" /Applications --sign "$INSTALLER_IDENTITY" "$pkg" | grep -v identity  # that line has a person's name, and the log is public
  pkgutil --check-signature "$pkg" | grep Status
else
  productbuild --component "$app" /Applications "$pkg"
fi
echo "Packed: $(du -h "$pkg" | cut -f1 | xargs)"
