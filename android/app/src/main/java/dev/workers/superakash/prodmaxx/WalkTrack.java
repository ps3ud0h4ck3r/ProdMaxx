package dev.workers.superakash.prodmaxx;

import java.util.ArrayList;
import java.util.List;

/** The path walked and its length. The rules are the same as WalkMath in app/walk.js, and a test compares the two. */
final class WalkTrack {
    private static final double UNSURE = 35, STEP = 12, FAST = 6;
    private static final int SETTLE = 10;

    final long start;
    double metres;
    /** Separate stretches of {latitude, longitude, time}. */
    final List<List<double[]>> stretches = new ArrayList<>();
    private double[] raw;
    private int bad;

    WalkTrack(long start) { this.start = start; }

    static double far(double[] a, double[] b) {
        double p = Math.sin(Math.toRadians(b[0] - a[0]) / 2), q = Math.sin(Math.toRadians(b[1] - a[1]) / 2);
        double s = p * p + Math.cos(Math.toRadians(a[0])) * Math.cos(Math.toRadians(b[0])) * q * q;
        return 12742000 * Math.asin(Math.min(1, Math.sqrt(s)));
    }

    private static double speed(double[] a, double[] b) { return far(a, b) / Math.max(1, (b[2] - a[2]) / 1000); }

    private double[] tip() {
        if (stretches.isEmpty()) return null;
        List<double[]> s = stretches.get(stretches.size() - 1);
        return s.get(s.size() - 1);
    }

    void open(double[] f) { List<double[]> s = new ArrayList<>(); s.add(f); stretches.add(s); }

    void join(double[] f) { metres += far(tip(), f); stretches.get(stretches.size() - 1).add(f); }

    /** 0: nothing new, 1: the first point of a new stretch, 2: the next point of the current one. */
    int add(double lat, double lng, double unsure, long time) {
        if (!(unsure <= UNSURE)) return 0;
        double[] f = {lat, lng, time}, before = raw, last = tip();
        raw = f;
        if (last == null) { open(f); return 1; }
        if (speed(last, f) > FAST) {
            bad = before != null && speed(before, f) <= FAST ? bad + 1 : 0;
            if (bad < SETTLE) return 0;
            bad = 0; open(f); return 1;
        }
        bad = 0;
        if (far(last, f) < Math.max(STEP, unsure)) return 0;
        join(f); return 2;
    }

    /** The last good position is where the walk ended, even if it is only a few steps on. */
    void finish() {
        double[] last = tip();
        if (last != null && raw != null && speed(last, raw) <= FAST && far(last, raw) >= 3) join(raw);
    }
}
