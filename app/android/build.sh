#!/usr/bin/env bash
# 휴대폰 앱 만들기: 구글플레이에 올리는 AAB + 바로 설치하는 APK. 먼저: node tools/build-app.mjs
#   SDK=<안드로이드 SDK 폴더>  dl.google.com/android/repository 의 platform-36_r02.zip → platforms/android-36, build-tools_r36.1_linux.zip → build-tools/android-16
#   BT=<bundletool과 딸린 jar들이 든 폴더>  com.android.tools.build:bundletool:1.18.3 (gradle로 내려받음: mavenCentral + google)
#   서명 키: KEY=/path/key.jks (없으면 새로 만듦). 키는 저장소에 올리지 않는다. 같은 키로 만들어야 덮어 설치(기록 유지)되고, 플레이 콘솔도 같은 업로드 키만 받는다.
set -euo pipefail
cd "$(dirname "$0")"; W=$(realpath ../../.work/app); B=$W/build; KEY=${KEY:-$W/science-map.jks}; PASS=${PASS:-sciencemap}; OUT=${OUT:-$W/science-map.apk}; AAB=${AAB:-$W/science-map.aab}
SDK=$(realpath "$SDK"); BT=$(realpath "$BT"); J=$SDK/platforms/android-36/android.jar; T=$(echo "$SDK"/build-tools/*/); unset _JAVA_OPTIONS
rm -rf "$B"; mkdir -p "$B/cls" "$B/res" "$B/dex" "$B/base"; cp -r res/. "$B/res/"; node icon.mjs "$B/res"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias app -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Science Map"
javac -nowarn -source 8 -target 8 -bootclasspath "$J" -d "$B/cls" $(find src -name '*.java')
"$T/d8" --release --min-api 24 --lib "$J" --output "$B/dex" $(find "$B/cls" -name '*.class')
"$T/aapt2" compile --dir "$B/res" -o "$B/res.zip"
link() { "$T/aapt2" link --manifest AndroidManifest.xml -I "$J" --auto-add-overlay -o "$1" "${@:2}" "$B/res.zip"; }
# AAB
link "$B/p.zip" --proto-format; (cd "$B/base" && unzip -q ../p.zip && mkdir manifest dex assets && mv AndroidManifest.xml manifest/ && cp ../dex/classes.dex dex/ && cp -r "$W/www" assets/www && zip -qr ../base.zip .)
echo '{"compression":{"uncompressedGlob":["assets/**.woff2","assets/**.webp"]}}' > "$B/c.json"
rm -f "$AAB"; bt() { java -cp "$BT/*" com.android.tools.build.bundletool.BundleToolMain "$@"; }
bt build-bundle --modules="$B/base.zip" --config="$B/c.json" --output="$AAB"; jarsigner -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -sigalg SHA256withRSA -digestalg SHA-256 "$AAB" app >/dev/null
bt validate --bundle="$AAB" >/dev/null; jarsigner -verify "$AAB" | grep -q 'jar verified'
# APK (AAB에서 뽑은 것이라 내용이 같음)
rm -f "$B/u.apks"; bt build-apks --bundle="$AAB" --output="$B/u.apks" --mode=universal --aapt2="$T/aapt2" --ks="$KEY" --ks-pass="pass:$PASS" --key-pass="pass:$PASS" --ks-key-alias=app; unzip -qp "$B/u.apks" universal.apk > "$OUT"
"$T/apksigner" verify --min-sdk-version 24 "$OUT"; "$T/aapt2" dump badging "$OUT" | grep -E '^(package|minSdk|targetSdk|sdkVersion|uses-perm|application:)'; ls -lh "$OUT" "$AAB"
