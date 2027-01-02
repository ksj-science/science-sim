package kr.jjunsaem.sciencemap;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** 앱 안에 담은 웹 화면(assets/www)을 인터넷 없이 띄운다. https 주소처럼 보이지만 모두 앱 안의 파일로 답한다. */
public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private WebView web;
  private boolean wide = false;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(11, 110, 138));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl().getHost(), r.getUrl().getPath()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { if (url.startsWith("mailto:")) { try { startActivity(new android.content.Intent(android.content.Intent.ACTION_SENDTO, android.net.Uri.parse(url))); } catch (Exception e) { /* 메일 앱 없음 */ } return true; } return !url.startsWith("https://" + HOST + "/"); }
    });
    web.addJavascriptInterface(new Object() {
      @JavascriptInterface public void landscape(final boolean on) { runOnUiThread(new Runnable() { @Override public void run() { turn(on); } }); }
    }, "Android");
    FrameLayout box = new FrameLayout(this);
    box.setBackgroundColor(Color.rgb(11, 110, 138));
    box.addView(web, new FrameLayout.LayoutParams(-1, -1));
    // 안드로이드 15부터는 화면이 상태 막대·카메라 구멍 밑까지 깔리므로 그만큼 안쪽으로 들인다
    if (Build.VERSION.SDK_INT >= 35) box.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
        android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        v.setPadding(i.left, i.top, i.right, i.bottom);
        return WindowInsets.CONSUMED;
      }
    });
    setContentView(box);
    if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() { @Override public void onBackInvoked() { back(); } });
    web.loadUrl("https://" + HOST + "/app/index.html");
  }

  private WebResourceResponse answer(String host, String path) {
    if (HOST.equals(host) && path != null && !path.contains("..")) {
      try {
        String file = path.endsWith("/") ? path + "index.html" : path;
        InputStream in;
        // 다른 말(/en/, /vi/ …)에는 번역해서 바뀐 파일만 있다. 없으면 한국어판과 함께 쓰는 파일
        try { in = getAssets().open("www" + file); } catch (IOException e) { if (!file.matches("/[a-z]{2}/.*")) throw e; in = getAssets().open("www" + file.substring(3)); }
        Map<String, String> h = new HashMap<String, String>();
        h.put("Cache-Control", "no-cache");
        String t = mime(path);
        return new WebResourceResponse(t, t.startsWith("text/") || t.endsWith("json") ? "utf-8" : null, 200, "OK", h, in);
      } catch (IOException e) { /* 없는 파일 → 404 */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
  }

  private static String mime(String p) {
    if (p.endsWith("/") || p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".json")) return "application/json";
    if (p.endsWith(".webp")) return "image/webp";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".jpg")) return "image/jpeg";
    if (p.endsWith(".svg")) return "image/svg+xml";
    if (p.endsWith(".woff2")) return "font/woff2";
    if (p.endsWith(".mp3")) return "audio/mpeg";
    return "application/octet-stream";
  }

  /** 실험은 가로(화면 꽉 차게, 꺼지지 않게), 지도는 세로 */
  private void turn(boolean on) {
    wide = on;
    setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    bars();
  }

  private void bars() {
    if (Build.VERSION.SDK_INT >= 35) {
      WindowInsetsController c = getWindow().getInsetsController(); if (c == null) return;
      c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
      if (wide) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
      return;
    }
    int v = View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
    if (wide) v = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
    else if (Build.VERSION.SDK_INT >= 26) v |= 0x00000010; // 흰 아래 막대에 어두운 단추
    getWindow().getDecorView().setSystemUiVisibility(v);
  }

  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bars(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  @Override public void onBackPressed() { back(); }

  private void back() {
    web.evaluateJavascript("window.appBack ? appBack() : false", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }
}
