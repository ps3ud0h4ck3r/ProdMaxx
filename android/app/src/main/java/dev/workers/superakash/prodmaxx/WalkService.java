package dev.workers.superakash.prodmaxx;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.IOException;
import java.util.Locale;

/**
 * Follows a walk while the phone is locked. Android allows this because it starts from the open walk screen and shows a
 * notification the whole time. Every point is written to a private file, so a walk survives the app being closed.
 */
public final class WalkService extends Service implements LocationListener, SensorEventListener {
    private static final String LIVE = "walk", DONE = "walk-goal";

    /** The walk going on now, or null. The walk screen's page reads it from another thread, so hold this class's lock. */
    static WalkTrack walk;
    static volatile boolean running;

    private PowerManager.WakeLock awake;

    /** Steps counted on this walk, or 0 when the phone cannot count them. */
    static int steps(Context c) { return prefs(c).getInt("steps", 0); }

    static boolean mayCount(Context c) { return Build.VERSION.SDK_INT < 29 || c.checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED; }
    static Sensor counter(Context c) { return c.getSystemService(SensorManager.class).getDefaultSensor(Sensor.TYPE_STEP_COUNTER); }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("walk", MODE_PRIVATE); }
    private static File file(Context c) { return new File(c.getFilesDir(), "walk.txt"); }

    /** Picks up a walk that was going on when Android closed the app. */
    static synchronized void restore(Context c) {
        if (walk != null || !file(c).exists()) return;
        try (BufferedReader r = new BufferedReader(new FileReader(file(c)))) {
            WalkTrack t = new WalkTrack(Long.parseLong(r.readLine().trim()));
            for (String l; (l = r.readLine()) != null; ) {
                String[] p = l.split(",");
                if (p.length != 4) continue; // a line cut short when the phone switched off
                double[] f = {Double.parseDouble(p[1]), Double.parseDouble(p[2]), Double.parseDouble(p[3])};
                if (p[0].equals("1") || t.stretches.isEmpty()) t.open(f); else t.join(f);
            }
            walk = t;
        } catch (IOException | RuntimeException e) { Log.e("ProdMaxx", "The saved walk could not be read", e); file(c).delete(); }
    }

    static synchronized void begin(Context c) {
        walk = new WalkTrack(System.currentTimeMillis());
        prefs(c).edit().remove("steps").remove("count").apply();
        file(c).delete();
        write(c, walk.start + "\n");
        follow(c);
    }

    static void follow(Context c) { c.startForegroundService(new Intent(c, WalkService.class)); }

    static synchronized WalkTrack end(Context c) {
        WalkTrack t = walk;
        if (t != null) t.finish();
        walk = null;
        file(c).delete();
        c.stopService(new Intent(c, WalkService.class));
        return t;
    }

    private static void write(Context c, String line) {
        try (FileWriter w = new FileWriter(file(c), true)) { w.write(line); } catch (IOException e) { Log.e("ProdMaxx", "A walk point was not saved", e); }
    }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(1, live(), ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION); else startForeground(1, live());
            if (walk == null) { stopSelf(); return START_NOT_STICKY; }
            if (!running) {
                getSystemService(LocationManager.class).requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper());
                awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ProdMaxx:walk");
                awake.acquire(12 * 3600_000L);
                running = true;
                Sensor s = counter(this);
                if (s != null && mayCount(this)) getSystemService(SensorManager.class).registerListener(this, s, SensorManager.SENSOR_DELAY_NORMAL);
            }
        } catch (SecurityException | IllegalArgumentException | IllegalStateException e) { // location was switched off for the app, or the phone has no GPS
            Log.e("ProdMaxx", "The walk cannot be followed", e);
            stopSelf();
        }
        return START_NOT_STICKY; // opening the walk screen starts it again
    }

    @Override public void onDestroy() {
        running = false;
        getSystemService(LocationManager.class).removeUpdates(this);
        getSystemService(SensorManager.class).unregisterListener(this);
        if (awake != null && awake.isHeld()) awake.release();
    }

    @Override public void onLocationChanged(Location l) {
        synchronized (WalkService.class) { took(l); }
    }

    private void took(Location l) {
        if (walk == null) return;
        double goal = prefs(this).getFloat("goal", 5000), before = prefs(this).getFloat("before", 0), was = before + walk.metres;
        int r = walk.add(l.getLatitude(), l.getLongitude(), l.hasAccuracy() ? l.getAccuracy() : 999, l.getTime());
        if (r == 0) return;
        write(this, r + "," + l.getLatitude() + "," + l.getLongitude() + "," + l.getTime() + "\n");
        getSystemService(NotificationManager.class).notify(1, live());
        if (was < goal && before + walk.metres >= goal) getSystemService(NotificationManager.class).notify(2, note(DONE).setContentTitle(km(goal) + " km done").setContentText("That is today’s goal.").setAutoCancel(true).build());
    }

    /** The phone's count runs from its last restart, so only the difference since the last look is added. */
    @Override public void onSensorChanged(SensorEvent e) {
        synchronized (WalkService.class) {
            if (walk == null) return;
            SharedPreferences p = prefs(this);
            int now = (int) e.values[0], last = p.getInt("count", -1);
            p.edit().putInt("count", now).putInt("steps", p.getInt("steps", 0) + (last < 0 ? 0 : now >= last ? now - last : now)).apply();
        }
    }
    @Override public void onAccuracyChanged(Sensor s, int accuracy) {}

    // Older Android versions call these and crash without them.
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override public void onStatusChanged(String p, int s, Bundle b) {}
    @Override public IBinder onBind(Intent i) { return null; }

    private static String km(double m) { return String.format(Locale.ROOT, "%.2f", Math.floor(m / 10) / 100); }

    private Notification.Builder note(String channel) {
        NotificationManager n = getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel(LIVE, "Walk in progress", NotificationManager.IMPORTANCE_LOW));
        n.createNotificationChannel(new NotificationChannel(DONE, "Walk goal reached", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, WalkActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Builder(this, channel).setSmallIcon(R.drawable.nudge).setColor(getColor(R.color.brand)).setContentIntent(open);
    }

    private Notification live() {
        double m = walk == null ? 0 : walk.metres;
        Notification.Builder b = note(LIVE).setContentTitle(km(m) + " km").setContentText("Walk in progress. Tap for the map.").setOngoing(true).setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setWhen(walk == null ? System.currentTimeMillis() : walk.start).setShowWhen(true).setUsesChronometer(true);
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }
}
