package io.github.buildsterbashster.cardboardblocks;

/** Keeps what the motion sensors say until the page asks for it, once a frame. */
final class Readings {
    private static final int EACH = 6, MOST = 400 * EACH;
    private final int[] list = new int[MOST];
    private final long[] own = new long[2], phone = new long[2];                // when the last reading of each kind came: by the controller's clock, and by the phone's
    private int n;

    /** turn: how fast it turns, in radians a second. Otherwise what pulls at it, in metres a second squared. Times are in billionths of a second. */
    synchronized void add(boolean turn, long ownTime, long phoneTime, float x, float y, float z) {
        int k = turn ? 1 : 0, scale = turn ? 10000 : 1000;
        if (n == MOST) {                                    // nobody asks. The older half can go
            System.arraycopy(list, MOST / 2, list, 0, MOST / 2);
            n = MOST / 2;
        }
        list[n++] = turn ? 4 : 1;
        list[n++] = since(own[k], ownTime);
        list[n++] = since(phone[k], phoneTime);
        list[n++] = Math.round(x * scale);
        list[n++] = Math.round(y * scale);
        list[n++] = Math.round(z * scale);
        own[k] = ownTime;
        phone[k] = phoneTime;
    }

    private static int since(long before, long now) {       // in millionths of a second
        return before == 0 || now <= before ? 0 : (int) Math.min((now - before) / 1000, 1000000);
    }

    synchronized void write(StringBuilder s) {
        for (int i = 0; i < n; i++) {
            if (i > 0) s.append(',');
            s.append(list[i]);
        }
        n = 0;
    }

    synchronized void clear() {
        n = 0;
        own[0] = own[1] = phone[0] = phone[1] = 0;
    }
}
