package io.github.buildsterbashster.cardboardblocks;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * The game itself. One copy comes with the app. When the site has a newer one, that is fetched and used from then on, also without a connection.
 * The page asks for "version.txt" when it starts and in the menu; the answer is the newest version that lies ready here, so it only starts anew once all of it has arrived.
 */
final class Pages {
    interface Source { InputStream open(String name) throws IOException; }

    static final class Answer {
        final String type;
        final InputStream body;
        Answer(String type, InputStream body) { this.type = type; this.body = body; }
    }

    private final String site;
    private final Source inside;
    private final File page, mark, next;
    private final Object fetching = new Object();
    private volatile long have, bad;                        // bad: a version that did not start
    private final long inApp;
    private volatile boolean fetched;

    Pages(String site, File dir, Source inside) {
        this.site = site;
        this.inside = inside;
        dir.mkdirs();
        page = new File(dir, "index.html");
        mark = new File(dir, "version.txt");
        next = new File(dir, "next.html");
        long first = 0, later = 0;
        try { first = number(inside.open("version.txt")); } catch (IOException e) { /* cannot be */ }
        try { if (page.length() > 100000) later = number(new FileInputStream(mark)); } catch (IOException e) { /* nothing was fetched yet */ }
        inApp = first;
        fetched = later > first;
        have = fetched ? later : first;
        if (!fetched) { mark.delete(); page.delete(); }     // the app itself brings a newer one along
    }

    /** What to give the page for this file, or null for anything that is not kept here. */
    Answer answer(String name) {
        try {
            if (name.isEmpty() || name.equals("index.html")) {
                if (fetched) try { return new Answer("text/html", new FileInputStream(page)); } catch (IOException e) { fetched = false; }
                return new Answer("text/html", inside.open("index.html"));
            }
            if (name.equals("version.txt")) {
                look();
                return new Answer("text/plain", new ByteArrayInputStream((have + "\n").getBytes("UTF-8")));
            }
        } catch (IOException e) { /* then the site itself has to answer */ }
        return null;
    }

    /** The page on the screen does not start. Fetches a newer one if there is one; if not, the one that came with the app is used until then. True if there is something else to show now. */
    boolean rescue() {
        long was = have;
        look();
        if (have > was) return true;
        synchronized (fetching) {
            if (!fetched) return false;
            bad = have;
            have = inApp;
            fetched = false;
            mark.delete();
            page.delete();
            return true;
        }
    }

    private void look() {
        synchronized (fetching) {
            try {
                long there = number(new ByteArrayInputStream(get(site + "version.txt?" + System.currentTimeMillis(), 100)));
                if (there <= have || there == bad) return;
                byte[] all = get(site + "index.html?v=" + there, 32 << 20);
                String text = new String(all, "UTF-8");
                if (!text.contains("BUILD = " + there + ";") || !text.trim().endsWith("</html>")) return;       // half of it, or still the old one: another time
                FileOutputStream o = new FileOutputStream(next);
                try {
                    o.write(all);
                    o.getFD().sync();
                } finally { o.close(); }
                mark.delete();
                if (!next.renameTo(page)) return;
                FileOutputStream m = new FileOutputStream(mark);
                try { m.write(Long.toString(there).getBytes("UTF-8")); } finally { m.close(); }
                have = there;
                fetched = true;
            } catch (IOException e) { /* no connection. The game goes on with what it has */ }
        }
    }

    private static long number(InputStream in) throws IOException {
        try {
            String t = new String(Kept.all(in, 100), "UTF-8").trim();
            return t.matches("\\d{12}") ? Long.parseLong(t) : 0;
        } finally { in.close(); }
    }

    private static byte[] get(String url, int most) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setConnectTimeout(5000);
            c.setReadTimeout(10000);
            c.setUseCaches(false);
            if (c.getResponseCode() != 200) throw new IOException("answer " + c.getResponseCode());
            InputStream in = c.getInputStream();
            try { return Kept.all(in, most); } finally { in.close(); }
        } finally { c.disconnect(); }
    }
}
