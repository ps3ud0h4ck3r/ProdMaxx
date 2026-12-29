set -x; mkdir -p look; cd look
adb root; sleep 5; adb wait-for-device
U=https://prodmaxx.superakash.workers.dev
echo "_ --disable-fre --no-default-browser-check --no-first-run --disable-digital-asset-link-verification-for-url=$U" > cl
adb push cl /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb install ../android/app/build/outputs/apk/debug/app-debug.apk
adb shell dumpsys package com.android.chrome | grep versionName
adb shell am start -W -n dev.workers.superakash.prodmaxx/com.google.androidbrowserhelper.trusted.LauncherActivity
for i in 1 2 4 10 20; do sleep $i; adb exec-out screencap -p > s$i.png; done
adb shell dumpsys activity activities | grep -iE 'resumed|prodmaxx' | head -20 > activities.txt
adb forward tcp:9222 localabstract:chrome_devtools_remote
node ../android/mic.mjs > mic.txt 2>&1 &
sleep 6; adb exec-out screencap -p > mic1.png
tap() { adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml $1.xml; python3 - $1.xml <<'P' | xargs -r adb shell input tap
import re,sys
for n in re.findall(r'<node [^>]*>', open(sys.argv[1]).read()):
    t=re.search(r' text="([^"]*)"',n)[1]
    if re.match(r'(while using|allow while|allow$)',t,re.I):
        a,b,c,d=map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n)[1])); print((a+c)//2,(b+d)//2); break
P
}
tap m1; sleep 4; adb exec-out screencap -p > mic2.png; tap m2; sleep 4; adb exec-out screencap -p > mic3.png
adb shell input keyevent HOME; sleep 2; adb shell input swipe 500 1900 500 500; sleep 4; adb exec-out screencap -p > drawer.png
adb logcat -d | grep -iE 'prodmaxx|twa|TrustedWeb|digital' > log.txt; curl -si $U/ | head -20 > site.txt; true
