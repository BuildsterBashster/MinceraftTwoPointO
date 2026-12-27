#!/bin/bash
# Builds the Android app with the tools that Debian and Ubuntu bring along:
#   apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java android-framework-res default-jdk-headless
# KEY is the signing key (PKCS12, alias "app"), KEYPASS its password. The key is not in this repo: whoever has it can make apps that install over this one.
# An update only installs over an older app if it is signed with the same key.
set -e
cd "$(dirname "$0")"
: "${OUT:=/tmp/cardboard-app}" "${GAME:=..}" "${ARCORE:=../../arcore}"
# ARCORE is Google's library for walking in Cardboard (ARCore 1.25): the unpacked arcore_client.aar out of github.com/google-ar/arcore-unity-sdk, with classes.jar, jni/ and res/.
# It is Google's own work under the Google APIs Terms of Service and the Apache licence, so it does not lie in this repo.
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
RES=/usr/share/android-framework-res/framework-res.apk
rm -rf "$OUT"; mkdir -p "$OUT"/{stubs,classes,assets,lib,words}
for d in layout raw values values-de values-es values-fr values-nl; do cp -r "$ARCORE/res/$d" "$OUT/words/"; done          # the words of its install window
for a in arm64-v8a armeabi-v7a x86_64; do mkdir "$OUT/lib/$a"; cp "$ARCORE/jni/$a/libarcore_sdk_jni.so" "$ARCORE/jni/$a/libarcore_sdk_c.so" "$OUT/lib/$a/"; done
cp "$GAME/index.html" "$GAME/version.txt" "$OUT/assets/"
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath $JAR -d "$OUT/stubs" $(find stubs -name '*.java')
javac -Xlint:all,-options,-serial,-deprecation -source 8 -target 8 -encoding UTF-8 -g:source,lines -bootclasspath "$OUT/stubs:$JAR" -classpath "$ARCORE/classes.jar" -d "$OUT/classes" $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=28 --output="$OUT/classes.dex" "$OUT/classes" "$ARCORE/classes.jar"
aapt package -f -M AndroidManifest.xml -S res -S "$OUT/words" --auto-add-overlay -A "$OUT/assets" -I $RES -0 arsc -F "$OUT/raw.apk"
(cd "$OUT" && aapt add raw.apk classes.dex lib/*/*.so > /dev/null)
zipalign -f -p 4 "$OUT/raw.apk" "$OUT/flat.apk"
if [ -n "$KEY" ]; then
  apksigner sign --ks "$KEY" --ks-key-alias app --ks-pass env:KEYPASS --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --out "$OUT/Cardboard-Blocks-VR.apk" "$OUT/flat.apk"
  apksigner verify --verbose --print-certs "$OUT/Cardboard-Blocks-VR.apk"
  ls -l "$OUT/Cardboard-Blocks-VR.apk"
fi
