package io.github.buildsterbashster.cardboardblocks;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.input.InputManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;

/**
 * The controller. Above all its motion sensors: Android 12 and later hand them to apps, but no browser passes them on.
 * Also the button under its touchpad, and buttons and sticks for the case that the page is not told about them.
 */
final class Pad implements SensorEventListener, InputManager.InputDeviceListener {
    private static final int SONY = 0x054c, PAUSE = 3500;   // a reading every 3.5 thousandths of a second is plenty, some controllers send four times as many
    private final InputManager inputs;
    private final HandlerThread thread = new HandlerThread("controller");       // of its own, so that a busy screen does not hold the readings up
    private final Handler hand;
    private final Readings readings = new Readings();
    private final int[] sticks = new int[4];
    private SensorManager sensors;
    private int from = -1;
    private volatile boolean on, there, moving, pressed, seen;
    private volatile long heard;                            // when the last reading came
    private volatile int keys, hats;
    private volatile String what = "none";

    Pad(Context c) {
        inputs = (InputManager) c.getSystemService(Context.INPUT_SERVICE);
        thread.start();
        hand = new Handler(thread.getLooper());
    }

    void start() {
        if (on) return;
        on = true;
        inputs.registerInputDeviceListener(this, hand);
        again();
    }

    void stop() {
        if (!on) return;
        on = false;
        inputs.unregisterInputDeviceListener(this);
        hand.removeCallbacks(look);
        hand.removeCallbacks(watch);
        hand.post(new Runnable() { @Override public void run() { if (!on) leave(); } });
        keys = hats = 0;
        pressed = false;
    }

    void end() { thread.quitSafely(); }

    /** The game changed over: whatever was held down counts as let go. */
    void letGo() { pressed = false; keys = hats = 0; }

    /* ---- finding it ---- */

    private final Runnable look = new Runnable() { @Override public void run() { if (on) search(); } };

    private final Runnable watch = new Runnable() {         // and a look every few seconds, should it have gone quiet
        @Override public void run() {
            if (!on) return;
            if (!moving || SystemClock.elapsedRealtime() - heard > 3000) search();
            hand.postDelayed(this, 4000);
        }
    };

    private void again() {                                  // a controller that was just switched on shows its sensors a moment later
        hand.removeCallbacks(look);
        hand.removeCallbacks(watch);
        for (int ms : new int[]{0, 300, 1200}) hand.postDelayed(look, ms);
        hand.postDelayed(watch, 3000);
    }

    @Override public void onInputDeviceAdded(int id) { again(); }

    @Override public void onInputDeviceRemoved(int id) { again(); }

    @Override public void onInputDeviceChanged(int id) { again(); }

    private void search() {
        boolean any = false;
        int best = -1;
        SensorManager with = null;
        StringBuilder text = new StringBuilder();
        for (int id : InputDevice.getDeviceIds()) {
            InputDevice d = InputDevice.getDevice(id);
            if (d == null || d.isVirtual()) continue;
            boolean game = has(d.getSources(), InputDevice.SOURCE_GAMEPAD) || has(d.getSources(), InputDevice.SOURCE_JOYSTICK), turns = false;
            if (Build.VERSION.SDK_INT >= 31) {
                try {
                    SensorManager m = d.getSensorManager();
                    turns = m != null && m.getDefaultSensor(Sensor.TYPE_GYROSCOPE) != null;
                    if (turns && (with == null || d.getVendorId() == SONY)) { with = m; best = id; }
                } catch (RuntimeException e) { /* then it has none */ }
            }
            if (!game && !turns) continue;
            any = true;
            if (text.length() > 0) text.append(", ");
            text.append(String.format("%04x:%04x", d.getVendorId(), d.getProductId())).append(turns ? " with motion" : " without motion");
        }
        there = any;
        what = any ? text.toString() : "none";
        if (with != null && best == from && moving && SystemClock.elapsedRealtime() - heard < 3000) return;       // it goes on as it is
        leave();
        if (with == null) return;
        try {
            Sensor turn = with.getDefaultSensor(Sensor.TYPE_GYROSCOPE), pull = with.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            sensors = with;
            from = best;
            moving = with.registerListener(this, turn, PAUSE, hand);
            if (moving && pull != null) with.registerListener(this, pull, PAUSE, hand);
            heard = SystemClock.elapsedRealtime();
        } catch (RuntimeException e) { leave(); }
    }

    private void leave() {
        if (sensors != null) try { sensors.unregisterListener(this); } catch (RuntimeException e) { /* it is gone already */ }
        sensors = null;
        from = -1;
        moving = false;
        readings.clear();
    }

    @Override public void onSensorChanged(SensorEvent e) {
        heard = SystemClock.elapsedRealtime();
        if (e.values.length > 2) readings.add(e.sensor.getType() == Sensor.TYPE_GYROSCOPE, e.timestamp, SystemClock.elapsedRealtimeNanos(), e.values[0], e.values[1], e.values[2]);
    }

    @Override public void onAccuracyChanged(Sensor s, int how) { }

    private static boolean has(int all, int one) { return (all & one) == one; }

    /* ---- buttons, sticks, touchpad ---- */

    private static int bit(int key) {                       // in the order that web pages use
        switch (key) {
            case KeyEvent.KEYCODE_BUTTON_A: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
            case KeyEvent.KEYCODE_BUTTON_START: return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            case KeyEvent.KEYCODE_BUTTON_MODE: return 16;
            default: return -1;
        }
    }

    /** True if this key belongs to a controller. */
    boolean key(KeyEvent e) {
        int code = e.getKeyCode(), b = bit(code);
        if (!KeyEvent.isGamepadButton(code)) {
            InputDevice d = b < 0 ? null : e.getDevice();
            if (d == null || !has(d.getSources(), InputDevice.SOURCE_GAMEPAD)) return false;
        }
        if (b >= 0) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) { keys |= 1 << b; seen = true; }
            else if (e.getAction() == KeyEvent.ACTION_UP) keys &= ~(1 << b);
        }
        return true;
    }

    /** True if a stick, a trigger or the cross of a controller moved. */
    boolean sticks(MotionEvent e) {
        if (!has(e.getSource(), InputDevice.SOURCE_JOYSTICK) || e.getActionMasked() != MotionEvent.ACTION_MOVE) return false;
        float x = e.getAxisValue(MotionEvent.AXIS_X), y = e.getAxisValue(MotionEvent.AXIS_Y), z = e.getAxisValue(MotionEvent.AXIS_Z), r = e.getAxisValue(MotionEvent.AXIS_RZ);
        float l2 = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE)), r2 = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
        float hx = e.getAxisValue(MotionEvent.AXIS_HAT_X), hy = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        synchronized (sticks) {
            sticks[0] = Math.round(x * 1000);
            sticks[1] = Math.round(y * 1000);
            sticks[2] = Math.round(z * 1000);
            sticks[3] = Math.round(r * 1000);
        }
        hats = (l2 > .25f ? 1 << 6 : 0) | (r2 > .25f ? 1 << 7 : 0) | (hy < -.5f ? 1 << 12 : 0) | (hy > .5f ? 1 << 13 : 0) | (hx < -.5f ? 1 << 14 : 0) | (hx > .5f ? 1 << 15 : 0);
        if (hats != 0 || Math.max(Math.max(Math.abs(x), Math.abs(y)), Math.max(Math.abs(z), Math.abs(r))) > .3f) seen = true;
        return true;
    }

    /** Android makes a mouse out of the touchpad. True if this was a press on it. */
    boolean touchpad(MotionEvent e) {
        InputDevice d = (e.getSource() & InputDevice.SOURCE_CLASS_POINTER) == 0 ? null : e.getDevice();
        if (d == null || d.getVendorId() != SONY) return false;
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: case 11: pressed = true; return true;          // 11 and 12: a button goes down, comes up
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: case 12: pressed = false; return true;
            case MotionEvent.ACTION_MOVE: return true;
            default: return false;
        }
    }

    /* ---- for the page ---- */

    /** Everything since the last time, as "flags;buttons;sticks;motion". The page explains the numbers (app.js). */
    String read() {
        StringBuilder s = new StringBuilder(320);
        s.append((there ? 1 : 0) | (moving ? 2 : 0) | (pressed ? 4 : 0) | (seen ? 8 : 0)).append(';').append(keys | hats).append(';');
        synchronized (sticks) { s.append(sticks[0]).append(',').append(sticks[1]).append(',').append(sticks[2]).append(',').append(sticks[3]); }
        s.append(';');
        readings.write(s);
        return s.toString();
    }

    String about() { return "Android " + Build.VERSION.RELEASE + ", " + Build.MODEL + ", controller " + what; }
}
