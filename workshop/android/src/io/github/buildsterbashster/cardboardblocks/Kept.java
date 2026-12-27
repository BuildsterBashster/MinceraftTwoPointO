package io.github.buildsterbashster.cardboardblocks;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * A second copy of everything the game saves, one file each, written at once. The page's own storage can take minutes to reach the disk,
 * and what was built in that time would be gone if the app were swiped away. Android also backs these files up.
 */
final class Kept {
    private final File dir;
    private final ExecutorService hand = Executors.newSingleThreadExecutor();

    Kept(File dir) {
        this.dir = dir;
        dir.mkdirs();
    }

    /** The names of everything there is, one on each line. */
    String names() {
        settle();
        StringBuilder s = new StringBuilder();
        File[] all = dir.listFiles();
        if (all != null) for (File f : all) {
            if (f.getName().endsWith(".new")) continue;
            try { s.append(URLDecoder.decode(f.getName(), "UTF-8")).append('\n'); } catch (IOException | IllegalArgumentException e) { /* not one of ours */ }
        }
        return s.toString();
    }

    /** What was kept under this name, or null. */
    String read(String name) {
        settle();
        try {
            InputStream in = new FileInputStream(file(name));
            try { return new String(all(in, 64 << 20), "UTF-8"); } finally { in.close(); }
        } catch (IOException e) { return null; }
    }

    /** Keeps this text under this name; null throws it away. */
    void write(final String name, final String text) {
        if (name == null) return;
        hand.execute(new Runnable() { @Override public void run() { put(name, text); } });
    }

    private void put(String name, String text) {
        File to = null, next = null;
        try {
            to = file(name);
            if (text != null) {
                next = new File(dir, to.getName() + ".new");
                FileOutputStream o = new FileOutputStream(next);
                try {
                    o.write(text.getBytes("UTF-8"));
                    o.getFD().sync();
                } finally { o.close(); }
                if (next.renameTo(to)) return;
            }
        } catch (IOException e) { /* no room left, most likely */ }
        if (next != null) next.delete();
        if (to != null) to.delete();                        // no copy is better than an old one, which would take the place of a newer save
    }

    private void settle() {                                 // what is still being written comes first
        try { hand.submit(new Runnable() { @Override public void run() { } }).get(); } catch (Exception e) { /* then without */ }
    }

    private File file(String name) throws IOException { return new File(dir, URLEncoder.encode(name, "UTF-8")); }

    static byte[] all(InputStream in, int most) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) {
            out.write(b, 0, n);
            if (out.size() > most) throw new IOException("too long");
        }
        return out.toByteArray();
    }
}
