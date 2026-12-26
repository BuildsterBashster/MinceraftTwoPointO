package io.github.buildsterbashster.cardboardblocks;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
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

/**
 * The game on the whole screen, and around it what a page in a browser cannot do.
 * The rules of the game are all in the page, so that the page can change them without a new app.
 */
public final class MainActivity extends Activity {
    private static final String HOST = "buildsterbashster.github.io", PATH = "/MinceraftTwoPointO/", SITE = "https://" + HOST + PATH;
    private static final int DARK = 0xff10141c, PICK_FILE = 1, ASK_CAMERA = 2;
    private static final int MENU = 0, CARDBOARD = 2;       // 1 is the flat screen, 3 is AR

    private FrameLayout root;
    private WebView web;
    private Pages pages;
    private Kept kept;
    private Pad pad;
    private volatile int mode = MENU;
    private volatile String cut = "0,0,0,0";                // how far the camera hole reaches into the picture: top, right, bottom, left
    private ValueCallback<Uri[]> picking;
    private PermissionRequest asking;
    private long opened;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Trouble.watch(this);
        kept = new Kept(new File(getFilesDir(), "kept"));
        pages = new Pages(SITE, new File(getFilesDir(), "game"), new Pages.Source() {
            @Override public InputStream open(String name) throws IOException { return getAssets().open(name); }
        });
        pad = new Pad(this);
        root = new FrameLayout(this);
        root.setBackgroundColor(DARK);
        setContentView(root);
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { return fit(in); }
        });
        openGame(codeIn(getIntent()));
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
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideBars();
    }

    @Override
    protected void onStop() {
        pad.stop();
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
        if (what != PICK_FILE || picking == null) return;
        Uri u = how == RESULT_OK && data != null ? data.getData() : null;
        picking.onReceiveValue(u == null ? null : new Uri[]{u});
        picking = null;
    }

    @Override
    public void onRequestPermissionsResult(int what, String[] names, int[] said) {
        super.onRequestPermissionsResult(what, names, said);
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
        @JavascriptInterface public int version() { return 1; }

        @JavascriptInterface public String pad() { return pad.read(); }

        @JavascriptInterface public String about() { return pad.about(); }

        @JavascriptInterface public String cut() { return cut; }

        @JavascriptInterface public void mode(final int now) {
            runOnUiThread(new Runnable() { @Override public void run() { if (web != null) play(now); } });
        }

        @JavascriptInterface public String names() { return kept.names(); }

        @JavascriptInterface public String kept(String name) { return kept.read(name); }

        @JavascriptInterface public void keep(String name, String text) { kept.write(name, text); }

        @JavascriptInterface public void drop(String name) { kept.write(name, null); }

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
