set -x; mkdir -p look; cd look
curl -sS -D - -o /dev/null -H 'Origin: https://prodmaxx.superakash.workers.dev' -H 'Referer: https://prodmaxx.superakash.workers.dev/' -A 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140' https://tile.openstreetmap.org/15/23751/13822.png > cors.txt
adb root; sleep 5; adb wait-for-device
U=https://prodmaxx.superakash.workers.dev; P=dev.workers.superakash.prodmaxx
echo "_ --disable-fre --no-default-browser-check --no-first-run --disable-digital-asset-link-verification-for-url=$U" > cl
adb push cl /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb install ../app.apk
shot() { adb exec-out screencap -p > $1.png; }
tap() { adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull /sdcard/u.xml u.xml >/dev/null; python3 - "$1" <<'P' | xargs -r adb shell input tap
import re,sys
for n in re.findall(r'<node [^>]*>', open('u.xml').read()):
    if re.match(sys.argv[1], re.search(r' text="([^"]*)"',n)[1], re.I):
        a,b,c,d=map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n)[1])); print((a+c)//2,(b+d)//2); break
P
}
fix() { adb emu geo fix $(python3 -c "print('%.6f %.6f' % (80.95+$1/99200, 26.85+$2/111195))") >/dev/null; }
fix 0 0
# From the planner in Chrome to the walk screen, by the same link the button uses.
adb shell am start -W -n $P/com.google.androidbrowserhelper.trusted.LauncherActivity; sleep 25; shot 01-planner
adb forward tcp:9222 localabstract:chrome_devtools_remote
big() { node ../android/page.mjs "document.body.insertAdjacentHTML('beforeend','<button id=zz style=position:fixed;z-index:99;left:0;top:60%;width:100%;height:30%;background:red>go</button>');zz.onclick=()=>{$1};1"; sleep 1; adb shell input tap 540 1750; }
big "location.href='intent://walk?goal=1000&before=200&look=ember#Intent;scheme=prodmaxx;package=$P;S.browser_fallback_url=https%3A%2F%2Fexample.com;end'" > intent.txt 2>&1
sleep 8; shot 02-tapped; adb shell dumpsys activity activities | grep -i resumed > resumed.txt; shot 03-ask; tap 'while using'; sleep 3; shot 04-after; tap 'allow$'; sleep 2; shot 04-steps; tap 'allow$'; sleep 2
adb shell dumpsys package $P | grep -E 'LOCATION|NOTIF|RECOGNITION' | grep granted > granted.txt; cat granted.txt
for q in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS ACTIVITY_RECOGNITION; do adb shell pm grant $P android.permission.$q; done
adb shell dumpsys sensorservice | grep -i step > sensors.txt
for i in 1 2 3 4 5 6 7 8; do fix 0 0; sleep 1; done; shot 05-ready; adb shell input tap 540 2208; sleep 2
for i in $(seq 1 25); do fix $((i*4)) 0; sleep 1; done; shot 06-walking
adb shell input keyevent POWER; sleep 1; adb shell dumpsys power | grep mWakefulness=
S=$(date +%s); while :; do D=$((100 + ($(date +%s)-S)*5)); [ $D -gt 1000 ] && break; [ $D -le 500 ] && fix $D 0 || fix 500 $((D-500)); sleep 1; done
adb shell dumpsys power | grep mWakefulness=
adb shell input keyevent WAKEUP; sleep 2; shot 07-locked; adb shell wm dismiss-keyguard; adb shell input swipe 500 1900 500 500; sleep 3; shot 08-unlocked
adb shell dumpsys activity services $P | head -40 > service.txt
adb shell cat /data/data/$P/files/walk.txt > points.txt; wc -l points.txt; adb shell cat /data/data/$P/shared_prefs/walk.xml > prefs.txt
# Android closes the app mid-walk, then the person opens it again.
adb shell am kill $P; adb shell kill $(adb shell pidof $P); sleep 4; adb shell am start -a android.intent.action.VIEW -d "'prodmaxx://walk?goal=1000&before=200&look=ember'"; sleep 8; shot 09-back
adb shell input tap 540 2208; sleep 12; shot 10-planner; node ../android/page.mjs "location.href + ' ' + document.title" > end.txt 2>&1; cat end.txt
adb shell am start -a android.intent.action.VIEW -d "'prodmaxx://walk?goal=1000&before=1000&look=paper'"; sleep 6; shot 11-paper; adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml again.xml; tap 'send my last'; sleep 8; shot 12-again
adb logcat -d | grep -iE 'prodmaxx|AndroidRuntime|chromium.*CONSOLE|cr_' | grep -v AppsFilter | tail -1500 > log.txt; adb shell 'cat /data/anr/*' | head -c 200000 > anr.txt; rm -f cl u.xml; find . -size 0 -delete; true
