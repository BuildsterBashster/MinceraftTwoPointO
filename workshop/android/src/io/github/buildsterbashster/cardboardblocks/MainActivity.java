package io.github.buildsterbashster.cardboardblocks;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Insets;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.DocumentsContract;
import android.view.Display;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The game on the whole screen, and around it what a page in a browser cannot do.
 * The rules of the game are all in the page, so that the page can change them without a new app.
 */
public final class MainActivity extends Activity {
    private static final String HOST = "buildsterbashster.github.io", PATH = "/MinceraftTwoPointO/", SITE = "https://" + HOST + PATH;
    private static final int DARK = 0xff10141c, PICK_FILE = 1, ASK_CAMERA = 2, PICK_FOLDER = 3, ASK_WALK = 4;
    private static final int MENU = 0, CARDBOARD = 2;       // 1 is the flat screen, 3 is AR

    private FrameLayout root;
    private WebView web;
    private Pages pages;
    private Kept kept;
    private Pad pad;
    private Walk walk;
    private volatile int mode = MENU;
    private volatile String cut = "0,0,0,0";                // how far the camera hole reaches into the picture: top, right, bottom, left
    private ValueCallback<Uri[]> picking;
    private PermissionRequest asking;
    private long opened;
    private volatile boolean alive;                         // the game has said that it runs
    private int rate;                                       // the pictures a second the game asks for, 0: as many as the screen can show
    private volatile String screen = "60";                  // how often the screen shows a new picture now, and at best

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Trouble.watch(this);
        kept = new Kept(new File(getFilesDir(), "kept"));
        pages = new Pages(SITE, new File(getFilesDir(), "game"), new Pages.Source() {
            @Override public InputStream open(String name) throws IOException { return getAssets().open(name); }
        });
        pad = new Pad(this);
        walk = new Walk(this);
        root = new FrameLayout(this);
        root.setBackgroundColor(DARK);
        setContentView(root);
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { return fit(in); }
        });
        openGame(codeIn(getIntent()));
        pace(0);
        Trouble.tell(this);
    }

    private void openGame(String code) {
        try {
            web = new WebView(this);
        } catch (RuntimeException e) {                      // Android is just renewing the part that shows pages, or it is switched off
            web = null;
            message("This phone cannot show the game right now. Update \"Android System WebView\" and Chrome in the Play Store, then open the app again.");
            return;
        }
        opened = SystemClock.elapsedRealtime();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setGeolocationEnabled(false);
        web.setBackgroundColor(DARK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View v) { return mode != MENU; }           // holding a finger down breaks a block, it does not select anything
        });
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(), "cbvrApp");
        root.addView(web, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.requestFocus();
        web.loadUrl(SITE + code);
        watch(web, 0);
    }

    /** A version of the game with a mistake in it could stay white for good, because the page itself asks for newer ones. So the app looks after it: no sign of life means another copy. */
    private void watch(final WebView mine, final int tries) {
        alive = false;
        root.postDelayed(new Runnable() {
            @Override public void run() {
                if (alive || web != mine || isFinishing()) return;
                new Thread(new Runnable() {
                    @Override public void run() {
                        final boolean other = pages.rescue();
                        runOnUiThread(new Runnable() {
                            @Override public void run() {
                                if (alive || web != mine || isFinishing()) return;
                                if (other) mine.loadUrl(SITE);
                                if (other || tries < 20) watch(mine, tries + 1);
                            }
                        });
                    }
                }).start();
            }
        }, 20000);
    }

    private void message(String text) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(18);
        t.setTextColor(0xffeeeeff);
        int p = Math.round(28 * getResources().getDisplayMetrics().density);
        t.setPadding(p, p, p, p);
        root.addView(t);
    }

    /* ---- the screen ---- */

    /** In the menu the page keeps clear of the camera hole and of the keyboard. While playing the picture fills the whole screen, so that its middle is the middle of the phone. */
    private WindowInsets fit(WindowInsets in) {
        Insets hole = in.getInsets(WindowInsets.Type.displayCutout()), keys = in.getInsets(WindowInsets.Type.ime());
        if (mode == MENU) {
            root.setPadding(hole.left, hole.top, hole.right, Math.max(hole.bottom, keys.bottom));
            cut = "0,0,0,0";
            return WindowInsets.CONSUMED;
        }
        root.setPadding(0, 0, 0, keys.bottom);              // the page asks for the camera hole itself, see cut()
        float d = getResources().getDisplayMetrics().density;
        cut = Math.round(hole.top / d) + "," + Math.round(hole.right / d) + "," + Math.round(hole.bottom / d) + "," + Math.round(hole.left / d);
        return WindowInsets.CONSUMED;
    }

    private void play(int now) {
        mode = now;
        pad.letGo();
        setRequestedOrientation(now == CARDBOARD ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        if (now == MENU) getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {                                               // while playing, a swipe from the edge belongs to the game and not to "back"
            List<Rect> all = now == MENU ? Collections.<Rect>emptyList() : Collections.singletonList(new Rect(0, 0, 10000, 10000));
            View.class.getMethod("setSystemGestureExclusionRects", List.class).invoke(root, all);
        } catch (Exception e) { /* then it stays as it is */ }
        root.requestApplyInsets();
        hideBars();
    }

    /**
     * Android shows 60 pictures a second unless somebody asks for more. So the game asks: for the way of the screen that has the same size and the most pictures a second,
     * or, to keep the phone cool, for the one that has just enough. The phone may still say no, when it saves power or is hot.
     */
    private void pace(int most) {
        rate = most;
        try {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode is = d.getMode(), best = null;
            float top = 0;
            for (Display.Mode m : d.getSupportedModes()) {
                if (m.getPhysicalWidth() != is.getPhysicalWidth() || m.getPhysicalHeight() != is.getPhysicalHeight()) continue;
                float hz = m.getRefreshRate();
                top = Math.max(top, hz);
                if (best == null) { best = m; continue; }
                float had = best.getRefreshRate();
                if (most == 0 ? hz > had : hz >= most - 1 ? hz < had || had < most - 1 : hz > had && had < most - 1) best = m;
            }
            screen = Math.round(d.getRefreshRate()) + " " + Math.round(top);
            if (best == null) return;
            WindowManager.LayoutParams p = getWindow().getAttributes();
            if (p.preferredDisplayModeId != best.getModeId()) {
                p.preferredDisplayModeId = best.getModeId();
                getWindow().setAttributes(p);
            }
            float want = most == 0 ? best.getRefreshRate() : Math.min(most, best.getRefreshRate());
            if (web != null) ask(View.class, web, "setRequestedFrameRate", float.class, want);                 // from Android 15 on every part of a window can ask for itself
            ask(android.view.Window.class, getWindow(), "setFrameRatePowerSavingsBalanced", boolean.class, most != 0);
        } catch (RuntimeException e) { /* then it stays as it is */ }
    }

    private static void ask(Class<?> of, Object it, String name, Class<?> kind, Object value) {
        try { of.getMethod(name, kind).invoke(it, value); } catch (Exception e) { /* an older Android */ }
    }

    private void hideBars() {
        WindowInsetsController c = getWindow().getInsetsController();
        if (c == null) return;
        c.setSystemBarsBehavior(2);                         // they come back for a moment with a swipe
        c.hide(WindowInsets.Type.systemBars());
    }

    /* ---- coming and going ---- */

    @Override
    protected void onStart() {
        super.onStart();
        if (web != null) web.onResume();
        pad.start();
        walk.sleep(false);
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideBars();
        pace(rate);
        walk.sleep(false);
    }

    @Override
    protected void onStop() {
        pad.stop();
        walk.sleep(true);
        if (web != null) web.onPause();                     // the page notices that and saves
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        pad.end();
        walk.end();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (!has) return;
        hideBars();
        if (web != null) web.requestFocus();
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.cbvrBack ? cbvrBack() : false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String did) { if (!"true".equals(did)) moveTaskToBack(true); }
        });
    }

    @Override
    protected void onNewIntent(Intent i) {                  // a friend's link while the game is open
        super.onNewIntent(i);
        String code = codeIn(i);
        if (web != null && !code.isEmpty()) web.evaluateJavascript("location.hash = '" + code + "'", null);
    }

    /** The code of a friend's game from a link, with its "#", or nothing. */
    private static String codeIn(Intent i) {
        Uri u = i == null ? null : i.getData();
        String f = ours(u) ? u.getFragment() : null;
        return f != null && f.matches("[A-Za-z0-9]{6}") ? "#" + f : "";
    }

    private static boolean ours(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equalsIgnoreCase(u.getHost()) && u.getPath() != null && (u.getPath() + "/").startsWith(PATH);
    }

    /* ---- the controller ---- */

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (!pad.key(e)) return super.dispatchKeyEvent(e);
        super.dispatchKeyEvent(e);
        return true;                                        // otherwise Android makes "back" out of the circle button
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (mode != MENU && pad.touchpad(e)) return true;
        if (!pad.sticks(e)) return super.dispatchGenericMotionEvent(e);
        super.dispatchGenericMotionEvent(e);
        return true;
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        return mode != MENU && pad.touchpad(e) || super.dispatchTouchEvent(e);      // while playing, the touchpad of the controller is no mouse
    }

    /* ---- files and the camera ---- */

    @Override
    protected void onActivityResult(int what, int how, Intent data) {
        super.onActivityResult(what, how, data);
        Uri u = how == RESULT_OK && data != null ? data.getData() : null;
        if (what == PICK_FOLDER) { folderPicked(u); return; }
        if (what != PICK_FILE || picking == null) return;
        ClipData many = how == RESULT_OK && data != null ? data.getClipData() : null;
        Uri[] all = u == null ? null : new Uri[]{u};
        if (many != null && many.getItemCount() > 0) {
            all = new Uri[many.getItemCount()];
            for (int i = 0; i < all.length; i++) all[i] = many.getItemAt(i).getUri();
        }
        picking.onReceiveValue(all);
        picking = null;
    }

    /** A folder with texture packs: the game may look into it from now on, also the next time. */
    private void folderPicked(Uri u) {
        String name = "";
        if (u != null) {
            try { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (RuntimeException e) { /* then only until the app is closed */ }
            String id = DocumentsContract.getTreeDocumentId(u);                                 // "primary:Download/packs"
            name = id.substring(Math.max(id.lastIndexOf('/'), id.lastIndexOf(':')) + 1);
        }
        if (web != null) web.evaluateJavascript("window.cbvrFolder && cbvrFolder(" + (u == null ? "null" : JSONObject.quote(u.toString())) + "," + JSONObject.quote(name.isEmpty() ? "Folder" : name) + ")", null);
    }

    /** What lies in a folder: name, whether it is a folder itself, how to reach it, its size. Null if the game may not look into it any more. */
    private String listFolder(String at) {
        Uri u = Uri.parse(at);
        if (!"content".equals(u.getScheme())) return null;
        JSONArray all = new JSONArray();
        Cursor c = null;
        try {
            String id = u.getPathSegments().contains("document") ? DocumentsContract.getDocumentId(u) : DocumentsContract.getTreeDocumentId(u);
            c = getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(u, id), new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE}, null, null, null);
            if (c == null) return null;
            while (c.moveToNext() && all.length() < 5000) all.put(new JSONArray().put(c.getString(1)).put(DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(2))).put(DocumentsContract.buildDocumentUriUsingTree(u, c.getString(0)).toString()).put(c.getLong(3)));
            return all.toString();
        } catch (RuntimeException e) {                      // moved, deleted, or no longer allowed
            return null;
        } finally { if (c != null) c.close(); }
    }

    /** One file out of such a folder, for the page. */
    private WebResourceResponse fileFor(Uri asked) {
        String at = asked.getQueryParameter("u");
        try {
            Uri u = Uri.parse(at == null ? "" : at);
            InputStream in = "content".equals(u.getScheme()) ? getContentResolver().openInputStream(u) : null;
            if (in != null) return new WebResourceResponse("application/octet-stream", null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), in);
        } catch (IOException e) { /* gone */ } catch (RuntimeException e) { /* not allowed */ }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.<String, String>emptyMap(), new java.io.ByteArrayInputStream(new byte[0]));
    }

    @Override
    public void onRequestPermissionsResult(int what, String[] names, int[] said) {
        super.onRequestPermissionsResult(what, names, said);
        if (what == ASK_WALK) {
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) walk.want(true);
            else walk.refused();
            return;
        }
        if (what != ASK_CAMERA || asking == null) return;
        PermissionRequest r = asking;
        asking = null;
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        else r.deny();
    }

    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!ours(r.getUrl())) return null;
            String path = r.getUrl().getPath();
            if (path.equals(PATH + "__file")) return fileFor(r.getUrl());
            Pages.Answer a = pages.answer(path.length() > PATH.length() ? path.substring(PATH.length()) : "");
            if (a == null) return null;
            Map<String, String> head = Collections.singletonMap("Cache-Control", "no-store");
            return new WebResourceResponse(a.type, "utf-8", 200, "OK", head, a.body);
        }

        // no @Override on this one and the next: they are newer than the class library that this is compiled against
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (ours(r.getUrl())) return false;
            if ("https".equals(r.getUrl().getScheme())) show(new Intent(Intent.ACTION_VIEW, r.getUrl()));    // other pages open in the browser
            return true;
        }

        // Android took the page's memory away, or the graphics driver gave up: start the page again. Everything that was saved is still there
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail why) {
            root.removeView(v);
            v.destroy();
            if (v != web) return true;
            web = null;
            play(MENU);
            if (SystemClock.elapsedRealtime() - opened > 15000) openGame("");
            else message("The game stopped right after it started. Close the app and open it again.");
            return true;
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> back, FileChooserParams p) {
            if (picking != null) picking.onReceiveValue(null);
            picking = back;
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            if (p != null && p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            try {
                startActivityForResult(i, PICK_FILE);
            } catch (ActivityNotFoundException e) {
                picking = null;
                back.onReceiveValue(null);
            }
            return true;
        }

        @Override
        public void onPermissionRequest(PermissionRequest r) {
            boolean camera = false;
            for (String s : r.getResources()) camera |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(s);
            if (!camera || !HOST.equalsIgnoreCase(r.getOrigin().getHost())) { r.deny(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return; }
            if (asking != null) asking.deny();
            asking = r;
            requestPermissions(new String[]{Manifest.permission.CAMERA}, ASK_CAMERA);
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest r) {
            if (r == asking) asking = null;
        }
    }

    private void show(Intent i) {
        try { startActivity(i); } catch (ActivityNotFoundException e) { /* nothing on this phone can do it */ }
    }

    /** What the page can ask for. It calls this from a thread of its own. */
    public final class Bridge {
        @JavascriptInterface public int version() { return 3; }

        @JavascriptInterface public void alive() { alive = true; }

        @JavascriptInterface public String pad() { return pad.read(); }

        @JavascriptInterface public String about() { return pad.about(); }

        @JavascriptInterface public String cut() { return cut; }

        @JavascriptInterface public void mode(final int now) {
            runOnUiThread(new Runnable() { @Override public void run() { if (web != null) play(now); } });
        }

        /** Follow the phone through the room, or stop doing that. where() says what came of it. */
        @JavascriptInterface public void walk(final boolean yes) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (yes && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[]{Manifest.permission.CAMERA}, ASK_WALK);
                    else walk.want(yes);
                }
            });
        }

        @JavascriptInterface public String where() { return walk.read(); }

        /** The most pictures a second that make sense now; 0 for as many as the screen can show. */
        @JavascriptInterface public void rate(final int most) {
            runOnUiThread(new Runnable() { @Override public void run() { pace(most); } });
        }

        /** How many pictures a second the screen shows now, and how many it can: "60 120". */
        @JavascriptInterface public String screen() {
            try { screen = Math.round(getWindowManager().getDefaultDisplay().getRefreshRate()) + screen.substring(Math.max(0, screen.indexOf(' '))); } catch (RuntimeException e) { /* the last answer */ }
            return screen;
        }

        /** How hot the phone is, by its own word: 0 not at all, 1 and 2 warm, 3 and more so hot that it slows itself down. */
        @JavascriptInterface public int heat() {
            try { return (Integer) PowerManager.class.getMethod("getCurrentThermalStatus").invoke(getSystemService(POWER_SERVICE)); } catch (Exception e) { return 0; }
        }

        @JavascriptInterface public String names() { return kept.names(); }

        @JavascriptInterface public String kept(String name) { return kept.read(name); }

        @JavascriptInterface public void keep(String name, String text) { kept.write(name, text); }

        @JavascriptInterface public void drop(String name) { kept.write(name, null); }

        /** Android shows its folders; the one that was picked comes back through cbvrFolder() in the page. */
        @JavascriptInterface public void folder() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                    try { startActivityForResult(i, PICK_FOLDER); } catch (ActivityNotFoundException e) { folderPicked(null); }
                }
            });
        }

        @JavascriptInterface public String list(String at) { return listFolder(at); }

        /** Puts a file into the Downloads of the phone. */
        @JavascriptInterface public boolean save(String name, String text) {
            ContentResolver all = getContentResolver();
            Uri one = null;
            try {
                ContentValues v = new ContentValues();
                v.put("_display_name", name);
                v.put("mime_type", "application/json");
                v.put("relative_path", "Download/");
                v.put("is_pending", 1);
                one = all.insert(Uri.parse("content://media/external_primary/downloads"), v);
                if (one == null) return false;
                OutputStream o = all.openOutputStream(one);
                if (o == null) throw new IOException("closed");
                try { o.write(text.getBytes("UTF-8")); } finally { o.close(); }
                v.clear();
                v.put("is_pending", 0);
                all.update(one, v, null, null);
                return true;
            } catch (Exception e) {
                if (one != null) try { all.delete(one, null, null); } catch (RuntimeException x) { /* gone already */ }
                return false;
            }
        }

        @JavascriptInterface public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() { show(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)); }
            });
        }
    }
}
