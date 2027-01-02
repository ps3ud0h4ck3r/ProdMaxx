package dev.workers.superakash.prodmaxx;

import static android.Manifest.permission.ACCESS_COARSE_LOCATION;
import static android.Manifest.permission.ACCESS_FINE_LOCATION;
import static android.Manifest.permission.ACTIVITY_RECOGNITION;
import static android.Manifest.permission.POST_NOTIFICATIONS;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The walk screen. It shows the same page as the site (app/walk.js, packed into the app), but the path comes from
 * WalkService. Any web page can open this screen, so nothing starts until the person presses Start here.
 */
public final class WalkActivity extends Activity implements LocationListener {
    private static final String SITE = "https://prodmaxx.superakash.workers.dev/", INSIDE = SITE + "in-app/";

    private WebView web;
    private volatile double[] here;
    private boolean asked, startAfterAsking;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        read(getIntent());
        WalkService.restore(this);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ground));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setGeolocationEnabled(false);
        // OpenStreetMap asks apps to name themselves.
        web.getSettings().setUserAgentString("ProdMaxx/" + BuildConfig.VERSION_NAME + " (Android; +" + SITE + ")");
        web.addJavascriptInterface(new Bridge(), "ProdMaxxWalk");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("https://tile.openstreetmap.org/")) return null;
                String name = u.startsWith(INSIDE) ? u.substring(INSIDE.length()).replaceAll("[?#].*", "") : "";
                String type = name.endsWith(".html") ? "text/html" : name.endsWith(".css") ? "text/css" : name.endsWith(".js") ? "text/javascript" : "font/woff2";
                try { return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open(name)); }
                catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (RuntimeException e) { Log.w("ProdMaxx", "No app opens that link", e); }
                return true;
            }
        });
        web.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) { Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()); v.setPadding(0, 0, 0, 0); ((android.view.View) v.getParent()).setPadding(i.left, i.top, i.right, i.bottom); }
            return in;
        });
        android.widget.FrameLayout box = new android.widget.FrameLayout(this);
        box.setBackgroundColor(getColor(R.color.ground));
        box.addView(web);
        setContentView(box);
        load();
    }

    private void load() { web.loadUrl(INSIDE + "walk.html"); }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (read(i)) load(); }

    /** The planner passes the goal, today's metres so far and the colours. The notification passes nothing. */
    private boolean read(Intent i) {
        Uri u = i.getData();
        if (u == null || !u.isHierarchical()) return false;
        SharedPreferences.Editor e = WalkService.prefs(this).edit();
        try {
            e.putFloat("goal", Math.max(100, Math.min(100000, Float.parseFloat(u.getQueryParameter("goal")))));
            if (WalkService.walk == null) e.putFloat("before", Math.max(0, Math.min(300000, Float.parseFloat(u.getQueryParameter("before")))));
        } catch (RuntimeException x) { Log.w("ProdMaxx", "Opened without a goal"); }
        String look = u.getQueryParameter("look");
        if (look != null && look.matches("[a-z]{1,12}")) e.putString("look", look);
        e.apply();
        return true;
    }

    private boolean may(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    @Override protected void onResume() {
        super.onResume();
        if (may(ACCESS_FINE_LOCATION)) look(); else if (!asked) ask(false);
    }

    @Override protected void onPause() { super.onPause(); getSystemService(LocationManager.class).removeUpdates(this); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    private void look() {
        LocationManager m = getSystemService(LocationManager.class);
        try {
            for (String p : new String[] {LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER}) {
                if (!m.getAllProviders().contains(p)) continue;
                Location l = m.getLastKnownLocation(p);
                if (l != null && System.currentTimeMillis() - l.getTime() < 120_000) onLocationChanged(l);
                m.requestLocationUpdates(p, 1000, 0, this);
            }
        } catch (SecurityException e) { Log.w("ProdMaxx", "Location was switched off for the app just now", e); return; }
        if (WalkService.walk != null && !WalkService.running) WalkService.follow(this); // Android had closed the app mid-walk
    }

    @Override public void onLocationChanged(Location l) {
        // A rough position from the network never replaces a recent exact one.
        if (here != null && l.getAccuracy() > 35 && here[2] <= 35 && l.getTime() - here[3] < 20_000) return;
        here = new double[] {l.getLatitude(), l.getLongitude(), l.hasAccuracy() ? l.getAccuracy() : 999, l.getTime()};
    }
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override public void onStatusChanged(String p, int s, Bundle b) {}

    private void ask(boolean thenStart) {
        asked = true; startAfterAsking = thenStart;
        List<String> l = new ArrayList<>(List.of(ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION));
        if (Build.VERSION.SDK_INT >= 33) l.add(POST_NOTIFICATIONS);
        if (Build.VERSION.SDK_INT >= 29 && WalkService.counter(this) != null) l.add(ACTIVITY_RECOGNITION);
        WalkService.prefs(this).edit().putBoolean("askedSteps", true).apply();
        requestPermissions(l.toArray(new String[0]), 1);
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] answers) {
        if (startAfterAsking && names.length > 0) {
            if (may(ACCESS_FINE_LOCATION)) WalkService.begin(this);
            else if (!shouldShowRequestPermissionRationale(ACCESS_FINE_LOCATION)) // Android no longer shows its question
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
        }
        startAfterAsking = false;
    }

    /** Counting steps came later than measuring, so a phone that already allowed location is asked once more. */
    private boolean askForSteps() { return Build.VERSION.SDK_INT >= 29 && !WalkService.mayCount(this) && WalkService.counter(this) != null && !WalkService.prefs(this).getBoolean("askedSteps", false); }

    private String note(boolean on) {
        LocationManager m = getSystemService(LocationManager.class);
        if (!may(ACCESS_FINE_LOCATION)) return "ProdMaxx needs your precise location to measure a walk. Press Start and allow it.";
        if (!m.isProviderEnabled(LocationManager.GPS_PROVIDER)) return "Location is switched off on this phone. Turn it on to measure your walk.";
        if (on && !WalkService.running) return "Picking your walk up again.";
        double[] at = here;
        if (at == null || at[2] > 35) return "Looking for GPS. Step outside for a clear signal.";
        PowerManager p = getSystemService(PowerManager.class);
        if (p.isPowerSaveMode() && (Build.VERSION.SDK_INT < 28 || p.getLocationPowerSaveMode() != PowerManager.LOCATION_MODE_NO_CHANGE)) return "Battery saver can stop GPS while the phone is locked. Turn it off for this walk.";
        return on ? "You can lock the phone. The walk keeps counting." : "Ready when you are.";
    }

    /** Hands the finished walk to the planner, which saves it under its start time, so sending it twice does no harm. */
    private void send(String walk) {
        startActivity(new Intent(this, LauncherActivity.class).setAction(Intent.ACTION_VIEW).setData(Uri.parse(SITE + "#walk=" + Uri.encode(walk))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
    }

    private final class Bridge {
        /*
         * The page waits for these answers. They must not wait for the main thread, because Android sometimes makes the main
         * thread wait for the page, and then the app hangs.
         */

        /** Everything the page draws. The path is only sent when it has more points than the page knows. */
        @JavascriptInterface public String state(int known) {
            try { synchronized (WalkService.class) { return read(known); } }
            catch (JSONException e) { Log.e("ProdMaxx", "The walk screen could not be updated", e); return "{}"; }
        }

        private String read(int known) throws JSONException {
            WalkTrack w = WalkService.walk;
            double[] at = here;
            SharedPreferences p = WalkService.prefs(WalkActivity.this);
            JSONObject o = new JSONObject().put("on", w != null).put("note", note(w != null)).put("goal", p.getFloat("goal", 5000)).put("before", p.getFloat("before", 0)).put("look", p.getString("look", "ember")).put("last", p.contains("last"));
            if (at != null) o.put("here", new JSONArray(new double[] {at[0], at[1], at[2]}));
            if (w == null) return o.toString();
            int n = 0; for (List<double[]> s : w.stretches) n += s.size();
            o.put("a", w.start).put("m", w.metres).put("n", n).put("steps", WalkService.steps(WalkActivity.this));
            if (n != known) o.put("segs", path(w));
            return o.toString();
        }

        private JSONArray path(WalkTrack w) throws JSONException {
            JSONArray all = new JSONArray();
            for (List<double[]> s : w.stretches) { JSONArray a = new JSONArray(); for (double[] f : s) a.put(new JSONArray(new double[] {f[0], f[1], f[2]})); all.put(a); }
            return all;
        }

        @JavascriptInterface public void start() { runOnUiThread(() -> { if (WalkService.walk != null) return; if (may(ACCESS_FINE_LOCATION) && !askForSteps()) WalkService.begin(WalkActivity.this); else ask(true); }); }

        /** Ends the walk and returns its path. The page packs it and gives it to keep(). */
        @JavascriptInterface public String end() {
            WalkTrack w = WalkService.end(WalkActivity.this);
            try { return w == null ? "{}" : new JSONObject().put("a", w.start).put("m", w.metres).put("segs", path(w)).put("steps", WalkService.steps(WalkActivity.this)).toString(); }
            catch (JSONException e) { Log.e("ProdMaxx", "The walk could not be ended", e); return "{}"; }
        }

        @JavascriptInterface public void keep(String walk) { runOnUiThread(() -> { WalkService.prefs(WalkActivity.this).edit().putString("last", walk).apply(); send(walk); }); }
        @JavascriptInterface public void again() { runOnUiThread(() -> { String w = WalkService.prefs(WalkActivity.this).getString("last", null); if (w != null) send(w); }); }
        @JavascriptInterface public void close() { runOnUiThread(WalkActivity.this::finish); }
    }
}
