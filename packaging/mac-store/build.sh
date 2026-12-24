#!/bin/bash
# Builds Selfkeeper for the Mac App Store, and Probe and Folders, the two small apps that test the sandbox. They end up in dist/.
#   packaging/mac-store/build.sh
# Needs a Mac with an Apple chip, Xcode, CMake and Python 3.12.10 (PYTHON says where, if it isn't python3). The first time takes about ten
# minutes, because three parts are made from source. They stay in wheels/, and with them it takes about a minute. Empty wheels/ after
# changing how they're made.
# The apps are signed with no one's name. sign.sh signs Selfkeeper for the store and gives it its build number.
set -euo pipefail
cd "$(dirname "$0")/../.."
here=$PWD/packaging/mac-store work=$PWD/build/store python=$PWD/build/store/python/bin/python
export MACOSX_DEPLOYMENT_TARGET=14.0 ARCHFLAGS="-arch arm64" PIP_DISABLE_PIP_VERSION_CHECK=1
mkdir -p "$work" wheels

# --- Three parts made from source ---
from_source() {  # name, version, fingerprint
  if compgen -G "wheels/${1//-/_}-$2-*.whl" > /dev/null; then return; fi
  if [ ! -d "$work/tools" ]; then
    "${PYTHON:-python3}" -m venv "$work/tools"
    "$work/tools/bin/pip" install -q --no-deps --require-hashes --only-binary :all: -r "$here/build-tools.txt"
  fi
  echo "Making $1 $2 from source"
  echo "$1==$2 --hash=sha256:$3" > "$work/$1.txt"
  PATH="$work/tools/bin:$PATH" "$work/tools/bin/pip" wheel -q --no-deps --no-build-isolation --no-binary :all: --require-hashes -r "$work/$1.txt" -w wheels
}
from_source proxy_tools 0.1.0 ccb3751f529c047e2d8a58440d86b205303cf0fe8146f784d1cbcd94f0a28010  # only comes as source
# The app's main program is PyInstaller's starter. Made here, it's made with the Xcode that Info.plist names.
PYINSTALLER_COMPILE_BOOTLOADER=1 PYINSTALLER_BOOTLOADER_WAF_ARGS=--no-universal2 \
  from_source pyinstaller 6.22.3 05eb2f5615503e72939a7224d68b4aff572c6b0438ee4a17d0a4b481f399362d
# OpenCV's own package brings FFmpeg with x265 (GPL), and asks Accelerate for names Apple refuses. Made here without both, with only what Find faces uses.
ENABLE_HEADLESS=1 CMAKE_BUILD_PARALLEL_LEVEL=4 CMAKE_ARGS="-DBUILD_LIST=core,imgproc,imgcodecs,dnn,flann,features2d,calib3d,objdetect,python3
  -DWITH_FFMPEG=OFF -DWITH_AVFOUNDATION=OFF -DWITH_GSTREAMER=OFF -DWITH_OPENEXR=OFF -DWITH_AVIF=OFF
  -DWITH_OPENJPEG=OFF -DWITH_JASPER=OFF -DWITH_WEBP=OFF -DWITH_TIFF=OFF -DWITH_LAPACK=OFF -DWITH_OPENCL=OFF
  -DBUILD_JPEG=ON -DBUILD_PNG=ON -DBUILD_ZLIB=ON -DBUILD_PROTOBUF=ON
  -DBUILD_TESTS=OFF -DBUILD_PERF_TESTS=OFF -DBUILD_opencv_apps=OFF" \
  from_source opencv-python-headless 4.14.0.94 4afa2ea1214453648be88259f035712454faa9039b686de7753569ba8eec1577

# --- A Python with everything, changed the way Apple wants it ---
rm -rf "$work/python"
"${PYTHON:-python3}" -m venv "$work/python"
"$python" -m pip install -q --no-deps --require-hashes --only-binary :all: -r "$here/build-requirements.txt"
"$python" -m pip install -q --no-deps --no-index wheels/*.whl
"$python" "$here/no_private_calls.py" "$work/changed"
"$python" -m unittest -q tests.test_mac_store_crypto  # macOS's own encryption opens a made-up iPhone backup
XDG_CACHE_HOME="$work/cache" PYTHONPATH=toolkit "$python" -c "from selfkeeper import faces; faces.models()"  # checks their fingerprints
"$python" "$here/photos.py" "$work/photos"
# The icon with the margin Mac icons have. Without it, it's a fifth bigger than the others in the Dock of macOS 15. No pictures smaller than
# 128: macOS 26 puts a grey frame around those, and makes good small ones itself.
rm -rf "$work/Selfkeeper.iconset"; mkdir "$work/Selfkeeper.iconset"
for size in 128 256 512; do
  sips -z $size $size "$here/icon.png" --out "$work/Selfkeeper.iconset/icon_${size}x$size.png" > /dev/null
  sips -z $((size * 2)) $((size * 2)) "$here/icon.png" --out "$work/Selfkeeper.iconset/icon_${size}x$size@2x.png" > /dev/null
done
iconutil -c icns "$work/Selfkeeper.iconset" -o "$work/Selfkeeper.icns"

# --- The apps ---
version=$("$python" -c "import tomllib; print(tomllib.load(open('pyproject.toml', 'rb'))['project']['version'])")
xcode=($(xcodebuild -version | awk '/^Xcode/{split($2, n, "."); printf "%d%d%d ", n[1], n[2], n[3]} /^Build/{print $3}'))  # 26.6 is 2660
sdk() { xcrun --sdk macosx "--show-sdk-$1"; }
app() {  # name, bundle id, script, more options
  local name=$1 id=$2 script=$3 plist="dist/$1.app/Contents/Info.plist"; shift 3
  # The changed urllib and macOS's own encryption come before Python's and anyone else's
  PYTHONPATH="$work/changed:$here/system_crypto" PYINSTALLER_CONFIG_DIR="$work/cache-$name" "$work/python/bin/pyinstaller" \
    --noconfirm --windowed --log-level WARN --name "$name" --osx-bundle-identifier "$id" --workpath "$work/$name" --specpath "$work/$name" \
    --icon "$work/Selfkeeper.icns" --add-data "$PWD/toolkit/selfkeeper/cities.tsv.gz:selfkeeper" --add-data "$work/cache/lifekeeper/models:selfkeeper/models" \
    --exclude-module tkinter --exclude-module pillow_heif --exclude-module ssl --exclude-module _ssl --exclude-module _hashlib \
    --hidden-import Quartz --paths toolkit "$@" "$script"
  put() { plutil -replace "$1" "-${3:-string}" "$2" "$plist"; }
  put CFBundleShortVersionString "$version"
  put CFBundleVersion "$version"  # sign.sh puts a higher number here for every upload
  put LSMinimumSystemVersion "$MACOSX_DEPLOYMENT_TARGET"
  put LSApplicationCategoryType public.app-category.lifestyle  # the iPhone app's category
  put NSHumanReadableCopyright "2026 Claudia Kitova"
  put NSLocalNetworkUsageDescription "Selfkeeper offers your page to your phone over your own Wi-Fi, when you press Send to my phone."
  put ITSAppUsesNonExemptEncryption NO bool  # it only uses macOS's own (system_crypto). check_app.py makes sure that stays true
  # What Xcode writes into the apps it builds. Without it Apple takes the app for one made with an unfinished Xcode, and TestFlight refuses it
  put CFBundleSupportedPlatforms '["MacOSX"]' json
  put DTPlatformName macosx
  put DTPlatformVersion "$(sdk platform-version)"
  put DTSDKName "macosx$(sdk version)"
  put DTSDKBuild "$(sdk build-version)"
  put DTXcode "${xcode[0]}"
  put DTXcodeBuild "${xcode[1]}"
  [ "$name" != Folders ] || put CFBundleDocumentTypes '[{"CFBundleTypeName":"Folder","CFBundleTypeRole":"Editor","LSItemContentTypes":["public.folder"]}]' json
  codesign --force --deep --sign - "dist/$name.app"
  codesign --force --sign - --entitlements "$here/entitlements.plist" "dist/$name.app"
  codesign --verify --deep --strict "dist/$name.app"
}
# The sample is the made-up life someone can try without exports of their own. Apple's reviewers need one
app Selfkeeper io.github.claudiakitova.selfkeeper toolkit/launch.py --add-data "$PWD/demo/exports:selfkeeper/sample" > "$work/Selfkeeper.log" 2>&1 & a=$!
app Probe app.selfkeeper.probe "$here/probe.py" --add-data "$PWD/demo/exports:exports" --add-data "$work/photos:photos" > "$work/Probe.log" 2>&1 & b=$!
app Folders app.selfkeeper.folders "$here/folders.py" --exclude-module cv2 > "$work/Folders.log" 2>&1 & c=$!
bad=0; for job in $a $b $c; do wait $job || bad=1; done
tail -n 25 "$work"/{Selfkeeper,Probe,Folders}.log
[ $bad = 0 ] && du -sh dist/*.app
exit $bad
