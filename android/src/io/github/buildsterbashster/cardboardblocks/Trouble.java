package io.github.buildsterbashster.cardboardblocks;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.os.Build;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.PrintWriter;
import java.io.StringWriter;

/** If the app falls over, it says why the next time it starts, so that a picture of the screen is enough to find the mistake. */
final class Trouble {
    private static boolean watching;

    static void watch(Context c) {
        if (watching) return;
        watching = true;
        final File file = file(c);
        final Thread.UncaughtExceptionHandler before = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override public void uncaughtException(Thread t, Throwable e) {
                try {
                    StringWriter s = new StringWriter();
                    e.printStackTrace(new PrintWriter(s, true));
                    FileOutputStream o = new FileOutputStream(file);
                    try { o.write(("App 1.0, Android " + Build.VERSION.RELEASE + ", " + Build.MODEL + "\n" + s).getBytes("UTF-8")); } finally { o.close(); }
                } catch (Throwable x) { /* nothing more to be done */ }
                if (before != null) before.uncaughtException(t, e);
            }
        });
    }

    static void tell(Activity a) {
        File file = file(a);
        if (!file.exists()) return;
        try {
            FileInputStream in = new FileInputStream(file);
            String text;
            try { text = new String(Kept.all(in, 1 << 20), "UTF-8"); } finally { in.close(); }
            file.delete();
            new AlertDialog.Builder(a).setTitle("The app stopped last time").setMessage("A picture of this helps to repair it:\n\n" + text.substring(0, Math.min(1500, text.length()))).setPositiveButton("OK", null).show();
        } catch (IOException | RuntimeException e) { /* then without */ }
    }

    private static File file(Context c) { return new File(c.getFilesDir(), "trouble.txt"); }
}
