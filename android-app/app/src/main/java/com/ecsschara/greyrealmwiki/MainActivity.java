package com.ecsschara.greyrealmwiki;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String VIRTUAL_URL = "https://appassets.local/index.html";
    private static final String VIRTUAL_HOST = "appassets.local";
    private static final String UPDATE_MANIFEST_URL =
            "https://EC-sschara.github.io/grey-realm-wiki/assets/app-version.json";

    private WebView webView;
    private ContentUpdater contentUpdater;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(Color.rgb(31, 27, 23));
        getWindow().setNavigationBarColor(Color.rgb(20, 17, 14));

        contentUpdater = new ContentUpdater(this);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(20, 17, 14));

        FrameLayout root = new FrameLayout(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                    return null;
                }
                return serveLocal(uri.getPath(), request.getRequestHeaders());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                String host = uri.getHost();

                if ("file".equalsIgnoreCase(scheme)) {
                    return false;
                }
                if (VIRTUAL_HOST.equalsIgnoreCase(host)) {
                    return false;
                }

                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        webView.loadUrl(VIRTUAL_URL);
        checkForAppUpdate();
        checkForContentUpdate();
    }

    private WebResourceResponse serveLocal(String rawPath, Map<String, String> requestHeaders) {
        String path = rawPath == null ? "/index.html" : rawPath;
        if (path.isEmpty() || "/".equals(path)) {
            path = "/index.html";
        }
        if (path.startsWith("/")) {
            path = path.substring(1);
        }
        if (path.contains("..") || path.contains("\\")) {
            return notFound();
        }

        InputStream stream = null;
        long total = -1;
        try {
            File updated = new File(contentUpdater.getSiteDir(), path);
            if (updated.isFile()) {
                total = updated.length();
                stream = new FileInputStream(updated);
            } else {
                stream = getAssets().open("assets/" + path);
                total = stream.available();
            }
        } catch (IOException e) {
            return notFound();
        }

        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        headers.put("Pragma", "no-cache");
        headers.put("Accept-Ranges", "bytes");
        if (total > 0) {
            headers.put("Content-Length", String.valueOf(total));
        }

        String rangeHeader = null;
        if (requestHeaders != null) {
            rangeHeader = requestHeaders.get("range");
            if (rangeHeader == null) rangeHeader = requestHeaders.get("Range");
        }

        if (rangeHeader != null && total > 0) {
            long[] range = parseRange(rangeHeader, total);
            if (range == null) {
                headers.put("Content-Range", "bytes */" + total);
                return new WebResourceResponse(
                        "text/plain", "utf-8", 416, "Range Not Satisfiable", headers,
                        new ByteArrayInputStream("Range not satisfiable".getBytes(StandardCharsets.UTF_8)));
            }
            try {
                skipFully(stream, range[0]);
            } catch (IOException e) {
                try { stream.close(); } catch (IOException ignored) {}
                return notFound();
            }
            long length = range[1] - range[0] + 1;
            headers.put("Content-Length", String.valueOf(length));
            headers.put("Content-Range", "bytes " + range[0] + "-" + range[1] + "/" + total);
            return new WebResourceResponse(
                    mimeFor(path), "utf-8", 206, "Partial Content", headers,
                    new LimitedInputStream(stream, length));
        }

        return new WebResourceResponse(mimeFor(path), "utf-8", 200, "OK", headers, stream);
    }

    private long[] parseRange(String header, long total) {
        if (header == null || !header.startsWith("bytes=")) return null;
        String spec = header.substring(6).split(",")[0].trim();
        int dash = spec.indexOf('-');
        if (dash < 0) return null;
        try {
            String first = spec.substring(0, dash).trim();
            String second = spec.substring(dash + 1).trim();
            long start;
            long end;
            if (first.isEmpty()) {
                long suffix = Long.parseLong(second);
                if (suffix <= 0) return null;
                start = Math.max(0, total - suffix);
                end = total - 1;
            } else {
                start = Long.parseLong(first);
                end = second.isEmpty() ? total - 1 : Long.parseLong(second);
            }
            if (start < 0 || end < start || start >= total) return null;
            end = Math.min(end, total - 1);
            return new long[]{start, end};
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private void skipFully(InputStream input, long count) throws IOException {
        long remaining = count;
        while (remaining > 0) {
            long skipped = input.skip(remaining);
            if (skipped <= 0) {
                if (input.read() == -1) break;
                skipped = 1;
            }
            remaining -= skipped;
        }
    }

    private static class LimitedInputStream extends FilterInputStream {
        private long remaining;

        LimitedInputStream(InputStream in, long limit) {
            super(in);
            this.remaining = limit;
        }

        @Override
        public int read() throws IOException {
            if (remaining <= 0) return -1;
            int value = super.read();
            if (value != -1) remaining--;
            return value;
        }

        @Override
        public int read(byte[] buffer, int offset, int length) throws IOException {
            if (remaining <= 0) return -1;
            int allowed = (int) Math.min(length, remaining);
            int read = super.read(buffer, offset, allowed);
            if (read > 0) remaining -= read;
            return read;
        }

        @Override
        public int available() throws IOException {
            return (int) Math.min(super.available(), remaining);
        }

        @Override
        public long skip(long count) throws IOException {
            long allowed = Math.min(count, remaining);
            long skipped = super.skip(allowed);
            remaining -= skipped;
            return skipped;
        }
    }

    private WebResourceResponse notFound() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse(
                "text/plain",
                "utf-8",
                404,
                "Not Found",
                headers,
                new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8))
        );
    }

    private String mimeFor(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private void checkForContentUpdate() {
        contentUpdater.check(new ContentUpdater.CheckCallback() {
            @Override
            public void onAvailable(ContentUpdater.Plan plan) {
                runOnUiThread(() -> showContentUpdateDialog(plan));
            }

            @Override
            public void onNoUpdate() {
            }

            @Override
            public void onError(String message) {
                // Offline startup should remain silent.
            }
        });
    }

    private void showContentUpdateDialog(ContentUpdater.Plan plan) {
        String message = "发现内容更新：" + plan.changed.size() + " 个文件，约 "
                + formatBytes(plan.totalBytes) + "。\n\n"
                + "只下载变化的文件，不会重新安装 App。";
        new AlertDialog.Builder(this)
                .setTitle("内容更新 · " + plan.contentVersion)
                .setMessage(message)
                .setPositiveButton("更新", (dialog, which) -> startContentDownload(plan))
                .setNegativeButton("稍后", null)
                .show();
    }

    private void startContentDownload(ContentUpdater.Plan plan) {
        ProgressDialog progress = new ProgressDialog(this);
        progress.setTitle("正在更新内容");
        progress.setMessage("准备下载…");
        progress.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        progress.setMax(100);
        progress.setCancelable(false);
        progress.show();

        contentUpdater.download(plan, new ContentUpdater.DownloadCallback() {
            @Override
            public void onProgress(long downloaded, long total) {
                int percent = total > 0 ? (int) (downloaded * 100 / total) : 0;
                runOnUiThread(() -> {
                    if (!progress.isShowing()) return;
                    progress.setProgress(Math.min(100, percent));
                    progress.setMessage(formatBytes(downloaded) + " / " + formatBytes(total));
                });
            }

            @Override
            public void onComplete() {
                runOnUiThread(() -> {
                    if (progress.isShowing()) progress.dismiss();
                    new AlertDialog.Builder(MainActivity.this)
                            .setTitle("内容已更新")
                            .setMessage("变化文件已下载并校验完成。")
                            .setCancelable(false)
                            .setPositiveButton("重新载入", (dialog, which) -> webView.reload())
                            .show();
                });
            }

            @Override
            public void onError(String message) {
                runOnUiThread(() -> {
                    if (progress.isShowing()) progress.dismiss();
                    new AlertDialog.Builder(MainActivity.this)
                            .setTitle("更新失败")
                            .setMessage(message + "\n\n旧内容仍然保留。")
                            .setPositiveButton("知道了", null)
                            .show();
                });
            }
        });
    }

    private String formatBytes(long bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return String.format("%.1f KB", bytes / 1024.0);
        return String.format("%.1f MB", bytes / 1024.0 / 1024.0);
    }

    private void checkForAppUpdate() {
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                URL url = new URL(UPDATE_MANIFEST_URL);
                connection = (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(5000);
                connection.setRequestProperty("User-Agent", "GreyRealmWikiApp");
                connection.setRequestProperty("Cache-Control", "no-cache");

                if (connection.getResponseCode() != 200) {
                    return;
                }

                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        body.append(line);
                    }
                }

                JSONObject json = new JSONObject(body.toString());
                int latestCode = json.optInt("versionCode", 0);
                if (latestCode <= BuildConfig.VERSION_CODE) {
                    return;
                }

                String versionName = json.optString("versionName", "新版本");
                String notes = json.optString("notes", "");
                String apkUrl = json.optString("apkUrl", "");

                runOnUiThread(() -> showAppUpdateDialog(versionName, notes, apkUrl));
            } catch (Exception ignored) {
                // Offline or GitHub Pages unavailable.
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
            }
        }, "app-update-check").start();
    }

    private void showAppUpdateDialog(String versionName, String notes, String apkUrl) {
        AlertDialog.Builder builder = new AlertDialog.Builder(this)
                .setTitle("发现新版本 · " + versionName)
                .setMessage(notes)
                .setNegativeButton("稍后", null);

        if (!apkUrl.isEmpty()) {
            builder.setPositiveButton("打开下载页", (dialog, which) -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)));
                } catch (Exception ignored) {
                }
            });
        }

        builder.show();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
