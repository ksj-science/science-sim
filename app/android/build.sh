#!/usr/bin/env bash
# 휴대폰 앱(APK) 만들기. 먼저: node tools/build-app.mjs
#   우분투 공식 꾸러미만 씀: apt-get install -y aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk-headless
#   서명 키: KEY=/path/key.jks (없으면 새로 만듦). 키는 저장소에 올리지 않는다. 같은 키로 만들어야 휴대폰에서 덮어 설치(기록 유지)된다.
set -euo pipefail
cd "$(dirname "$0")"; W=../../.work/app; B=$W/build; KEY=${KEY:-$W/science-map.jks}; PASS=${PASS:-sciencemap}; OUT=${OUT:-$W/science-map.apk}
J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf "$B"; mkdir -p "$B/cls" "$B/res" "$B/assets"; cp -r res/. "$B/res/"; node icon.mjs "$(realpath "$B")/res"; cp -r $W/www "$B/assets/www"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias app -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Science Map"
javac -nowarn -source 8 -target 8 -bootclasspath $J -d "$B/cls" $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/cls" 2>/dev/null || dalvik-exchange --dex --output="$B/classes.dex" "$B/cls"
aapt package -f -M AndroidManifest.xml -S "$B/res" -A "$B/assets" -I $J --ignore-assets '' -0 woff2 -0 webp -F "$B/a.apk"
(cd "$B" && aapt add a.apk classes.dex >/dev/null); zipalign -f 4 "$B/a.apk" "$B/b.apk"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --key-pass "pass:$PASS" --ks-key-alias app --out "$OUT" "$B/b.apk"; apksigner verify --min-sdk-version 24 "$OUT"; ls -lh "$OUT"
