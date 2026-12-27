package io.github.buildsterbashster.cardboardblocks;

import android.app.Activity;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;

import com.google.ar.core.ArCoreApk;
import com.google.ar.core.Camera;
import com.google.ar.core.CameraConfig;
import com.google.ar.core.CameraConfigFilter;
import com.google.ar.core.Config;
import com.google.ar.core.Frame;
import com.google.ar.core.Pose;
import com.google.ar.core.Session;
import com.google.ar.core.TrackingState;
import com.google.ar.core.exceptions.UnavailableDeviceNotCompatibleException;
import com.google.ar.core.exceptions.UnavailableException;

import java.util.EnumSet;
import java.util.List;

/**
 * Where the phone is in the room, in metres. Google Play Services for AR (ARCore) looks through the camera and works that out; the picture itself is neither shown nor kept.
 * It runs only while somebody plays in Cardboard and wants to walk with their own feet. The page asks for the last place with every picture it draws.
 */
final class Walk {
    private final Activity app;
    private HandlerThread thread;
    private Handler on;
    private volatile boolean wanted;                        // the game wants it
    private volatile boolean awake = true;                  // the app is on the screen
    private volatile String last = "off";
    private volatile Place at;                              // the last place, as long as it knows where it is
    private Session session;                                // from here on: only on the thread above
    private boolean running;
    private long asked, seen;
    private EGLDisplay display;
    private EGLContext context;
    private EGLSurface surface;

    private static final class Place {
        final long n, born;
        final String rest;

        Place(long n, long born, Pose p) {
            this.n = n;
            this.born = born;
            rest = p.tx() + " " + p.ty() + " " + p.tz() + " " + p.qx() + " " + p.qy() + " " + p.qz() + " " + p.qw();
        }
    }

    Walk(Activity a) { app = a; }

    /**
     * "off", "wait", "camera" (may not use it), "install" (Google Play Services for AR is missing or too old), "never" (this phone cannot do it), "lost why", or
     * "at n age x y z qx qy qz qw": the time of the picture and how old it is now, both in milliseconds, then where the camera was in it, in metres, and how it was turned.
     * The y axis points up; the camera looks along its own -z.
     */
    String read() {
        Place p = at;
        return p == null ? last : "at " + p.n + " " + (SystemClock.elapsedRealtime() - p.born) + " " + p.rest;
    }

    /** The user said no to the camera. */
    void refused() {
        wanted = false;
        last = "camera";
    }

    void want(boolean yes) {
        wanted = yes;
        go();
    }

    void sleep(boolean yes) {
        awake = !yes;
        go();
    }

    private synchronized void go() {
        final boolean run = wanted && awake;
        if (thread == null) {
            if (!run) return;
            thread = new HandlerThread("walk");
            thread.start();
            on = new Handler(thread.getLooper());
        }
        on.post(new Runnable() { @Override public void run() { if (run) begin(); else halt(); } });
    }

    synchronized void end() {
        wanted = false;
        if (thread == null) return;
        on.post(new Runnable() { @Override public void run() { halt(); } });
        thread.quitSafely();
        thread = null;
    }

    private void begin() {
        on.removeCallbacks(again);
        if (running) return;                                // it looks for the next place by itself
        last = "wait";
        try {
            ArCoreApk.Availability can = ArCoreApk.getInstance().checkAvailability(app);
            if (can.isTransient() && wanted) {              // it is still finding out
                on.postDelayed(again, 250);
                return;
            }
            if (can.isUnsupported()) { last = "never"; return; }
            if (can == ArCoreApk.Availability.SUPPORTED_NOT_INSTALLED || can == ArCoreApk.Availability.SUPPORTED_APK_TOO_OLD) { last = "install"; return; }
            if (session == null) {
                int tex = openGl();
                session = new Session(app);
                CameraConfigFilter f = new CameraConfigFilter(session);
                f.setTargetFps(EnumSet.of(CameraConfig.TargetFps.TARGET_FPS_30));
                f.setDepthSensorUsage(EnumSet.of(CameraConfig.DepthSensorUsage.DO_NOT_USE));
                List<CameraConfig> all = session.getSupportedCameraConfigs(f);
                CameraConfig small = null;                  // nobody looks at the picture: the smallest costs the least
                for (CameraConfig c : all) if (small == null || c.getTextureSize().getWidth() < small.getTextureSize().getWidth() || c.getTextureSize().getWidth() == small.getTextureSize().getWidth() && c.getImageSize().getWidth() < small.getImageSize().getWidth()) small = c;
                if (small != null) session.setCameraConfig(small);
                Config how = new Config(session);
                how.setUpdateMode(Config.UpdateMode.BLOCKING);
                how.setPlaneFindingMode(Config.PlaneFindingMode.DISABLED);
                how.setLightEstimationMode(Config.LightEstimationMode.DISABLED);
                session.configure(how);
                session.setCameraTextureName(tex);
            }
            session.resume();
            running = true;
            asked = SystemClock.elapsedRealtime();
            on.post(step);
        } catch (UnavailableDeviceNotCompatibleException e) {
            drop();
            last = "never";
        } catch (UnavailableException e) {
            drop();
            last = "install";
        } catch (SecurityException e) {
            drop();
            last = "camera";
        } catch (Exception e) {
            drop();
            last = "lost " + e.getClass().getSimpleName();
            on.postDelayed(again, 4000);
        } catch (LinkageError e) {                          // the library does not fit this phone
            drop();
            last = "never";
        }
    }

    private final Runnable again = new Runnable() {
        @Override public void run() { if (wanted && awake) begin(); }
    };

    private final Runnable step = new Runnable() {
        @Override public void run() {
            if (!running || !wanted || !awake) return;
            try {
                Frame f = session.update();
                long t = f.getTimestamp();
                if (t != seen) {
                    seen = t;
                    Camera c = f.getCamera();
                    if (c.getTrackingState() == TrackingState.TRACKING) {
                        at = new Place(t / 1000000, SystemClock.elapsedRealtime() - age(t), c.getPose());
                    } else {
                        last = SystemClock.elapsedRealtime() - asked < 1500 ? "wait" : "lost " + c.getTrackingFailureReason();
                        at = null;
                    }
                }
                on.post(this);
            } catch (Exception e) {                         // somebody else has the camera, or it went away
                halted();
                last = "lost " + e.getClass().getSimpleName();
                on.postDelayed(again, 3000);
            }
        }
    };

    /** How long ago the picture was taken, in milliseconds. Cameras count by one of two clocks. */
    private static long age(long t) {
        long a = (System.nanoTime() - t) / 1000000;
        if (a < 0 || a > 400) a = (SystemClock.elapsedRealtimeNanos() - t) / 1000000;
        return a < 0 || a > 400 ? 45 : a;
    }

    private void halted() {
        running = false;
        at = null;
        try { if (session != null) session.pause(); } catch (Exception e) { /* it was not running */ }
    }

    private void halt() {
        halted();
        drop();
        last = "off";
    }

    private void drop() {                                   // frees the camera and everything else
        running = false;
        at = null;
        if (session != null) { try { session.close(); } catch (RuntimeException e) { /* gone */ } session = null; }
        if (display != null) {
            EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            if (surface != null) EGL14.eglDestroySurface(display, surface);
            if (context != null) EGL14.eglDestroyContext(display, context);
            EGL14.eglReleaseThread();
            display = null;
            surface = null;
            context = null;
        }
    }

    /** ARCore hands every picture of the camera to the graphics chip, so it wants a place there, even if nobody looks at it. */
    private int openGl() {
        display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        int[] v = new int[2];
        if (!EGL14.eglInitialize(display, v, 0, v, 1)) throw new IllegalStateException("no display");
        EGLConfig[] c = new EGLConfig[1];
        int[] n = new int[1];
        EGL14.eglChooseConfig(display, new int[]{EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGL14.EGL_SURFACE_TYPE, EGL14.EGL_PBUFFER_BIT, EGL14.EGL_NONE}, 0, c, 0, 1, n, 0);
        if (n[0] < 1) throw new IllegalStateException("no config");
        context = EGL14.eglCreateContext(display, c[0], EGL14.EGL_NO_CONTEXT, new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE}, 0);
        surface = EGL14.eglCreatePbufferSurface(display, c[0], new int[]{EGL14.EGL_WIDTH, 1, EGL14.EGL_HEIGHT, 1, EGL14.EGL_NONE}, 0);
        if (!EGL14.eglMakeCurrent(display, surface, surface, context)) throw new IllegalStateException("no context");
        int[] t = new int[1];
        GLES20.glGenTextures(1, t, 0);
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, t[0]);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR);
        return t[0];
    }
}
