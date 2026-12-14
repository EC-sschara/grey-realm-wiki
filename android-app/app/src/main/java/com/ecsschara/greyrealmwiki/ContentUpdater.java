package com.ecsschara.greyrealmwiki;

import android.content.Context;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/**
 * Downloads only content files whose SHA-256 differs from the APK baseline
 * or from a previously applied content update.
 */
public class ContentUpdater {

    private static final String TAG = "GreyRealmContent";
    private static final String DEFAULT_BASE_URL =
            "https://EC-sschara.github.io/grey-realm-wiki/";
    private static final String MANIFEST_URL =
            "https://EC-sschara.github.io/grey-realm-wiki/assets/content-manifest.json";

    public static class Entry {
        public final String path;
        public final long size;
        public final String sha256;

        Entry(String path, long size, String sha256) {
            this.path = path;
            this.size = size;
            this.sha256 = sha256;
        }
    }

    public static class Plan {
        public final String contentVersion;
        public final String baseUrl;
        public final List<Entry> changed;
        public final long totalBytes;

        Plan(String contentVersion, String baseUrl, List<Entry> changed, long totalBytes) {
            this.contentVersion = contentVersion;
            this.baseUrl = baseUrl;
            this.changed = changed;
            this.totalBytes = totalBytes;
        }
    }

    public interface CheckCallback {
        void onAvailable(Plan plan);
        void onNoUpdate();
        void onError(String message);
    }

    public interface DownloadCallback {
        void onProgress(long downloaded, long total);
        void onComplete();
        void onError(String message);
    }

    private final Context context;
    private final File siteDir;
    private final File stateFile;

    public ContentUpdater(Context context) {
        this.context = context.getApplicationContext();
        this.siteDir = new File(this.context.getFilesDir(), "site");
        this.stateFile = new File(siteDir, "content-state.json");
    }

    public File getSiteDir() {
        return siteDir;
    }

    public void check(CheckCallback callback) {
        new Thread(() -> {
            try {
                JSONObject base = readJsonAsset("content-base.json");
                JSONObject remote = fetchJson(MANIFEST_URL);
                if (base == null || remote == null) {
                    callback.onError("内容清单读取失败");
                    return;
                }

                Map<String, String> baseHashes = hashesFromManifest(base);
                Map<String, String> stateHashes = readStateHashes();
                Map<String, String> localHashes = new HashMap<>(baseHashes);
                localHashes.putAll(stateHashes);

                String contentVersion = remote.optString("contentVersion", "");
                String baseUrl = remote.optString("baseUrl", DEFAULT_BASE_URL);
                if (!baseUrl.startsWith("https://")) {
                    baseUrl = DEFAULT_BASE_URL;
                }
                if (!baseUrl.endsWith("/")) {
                    baseUrl += "/";
                }

                JSONArray files = remote.optJSONArray("files");
                if (files == null) {
                    callback.onNoUpdate();
                    return;
                }

                List<Entry> changed = new ArrayList<>();
                long total = 0;
                for (int i = 0; i < files.length(); i++) {
                    JSONObject item = files.optJSONObject(i);
                    if (item == null) continue;
                    String path = item.optString("path", "");
                    if (!isSafePath(path)) continue;

                    String remoteHash = item.optString("sha256", "").toLowerCase();
                    if (remoteHash.isEmpty()) continue;
                    String localHash = localHashes.get(path);
                    File localFile = new File(siteDir, path);
                    boolean stateHasFile = stateHashes.containsKey(path);
                    boolean changedFile = localHash == null
                            || !localHash.equalsIgnoreCase(remoteHash)
                            || (stateHasFile && !localFile.isFile());

                    if (changedFile) {
                        long size = item.optLong("size", 0);
                        changed.add(new Entry(path, size, remoteHash));
                        total += Math.max(0, size);
                    }
                }

                if (changed.isEmpty()) {
                    callback.onNoUpdate();
                } else {
                    callback.onAvailable(new Plan(contentVersion, baseUrl, changed, total));
                }
            } catch (Exception e) {
                Log.w(TAG, "content check failed", e);
                callback.onError(e.getMessage() == null ? "更新检查失败" : e.getMessage());
            }
        }, "content-check").start();
    }

    public void download(Plan plan, DownloadCallback callback) {
        new Thread(() -> {
            File stage = new File(context.getCacheDir(), "content-stage");
            try {
                deleteRecursive(stage);
                if (!stage.mkdirs() && !stage.isDirectory()) {
                    throw new IOException("无法创建更新临时目录");
                }

                long downloaded = 0;
                for (Entry entry : plan.changed) {
                    File target = new File(stage, entry.path);
                    File parent = target.getParentFile();
                    if (parent != null && !parent.exists() && !parent.mkdirs()) {
                        throw new IOException("无法创建目录：" + entry.path);
                    }
                    long before = downloaded;
                    downloaded = downloadFile(entry, plan.baseUrl, target, before, plan.totalBytes, callback);
                }

                for (Entry entry : plan.changed) {
                    File source = new File(stage, entry.path);
                    File target = new File(siteDir, entry.path);
                    File parent = target.getParentFile();
                    if (parent != null && !parent.exists() && !parent.mkdirs()) {
                        throw new IOException("无法创建目录：" + entry.path);
                    }
                    if (target.exists() && !target.delete()) {
                        throw new IOException("无法替换文件：" + entry.path);
                    }
                    if (!source.renameTo(target)) {
                        copyFile(source, target);
                    }
                }

                JSONObject state = readState();
                JSONObject stateFiles = state.optJSONObject("files");
                if (stateFiles == null) {
                    stateFiles = new JSONObject();
                    state.put("files", stateFiles);
                }
                state.put("contentVersion", plan.contentVersion);
                for (Entry entry : plan.changed) {
                    stateFiles.put(entry.path, entry.sha256);
                }
                writeJsonAtomic(stateFile, state);

                deleteRecursive(stage);
                callback.onComplete();
            } catch (Exception e) {
                deleteRecursive(stage);
                Log.w(TAG, "content download failed", e);
                callback.onError(e.getMessage() == null ? "内容下载失败" : e.getMessage());
            }
        }, "content-download").start();
    }

    private long downloadFile(Entry entry, String baseUrl, File target,
                              long alreadyDownloaded, long total,
                              DownloadCallback callback) throws Exception {
        HttpURLConnection connection = null;
        File part = new File(target.getPath() + ".part");
        try {
            URL url = new URL(baseUrl + entry.path);
            connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setRequestProperty("User-Agent", "GreyRealmWikiApp");
            connection.setRequestProperty("Cache-Control", "no-cache");
            connection.setInstanceFollowRedirects(true);

            int code = connection.getResponseCode();
            if (code != HttpURLConnection.HTTP_OK) {
                throw new IOException("HTTP " + code + "：" + entry.path);
            }

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long downloaded = alreadyDownloaded;
            long count = 0;

            try (InputStream input = new BufferedInputStream(connection.getInputStream());
                 OutputStream output = new BufferedOutputStream(new FileOutputStream(part))) {
                byte[] buffer = new byte[64 * 1024];
                int read;
                while ((read = input.read(buffer)) != -1) {
                    output.write(buffer, 0, read);
                    digest.update(buffer, 0, read);
                    count += read;
                    downloaded += read;
                    callback.onProgress(downloaded, total);
                }
            }

            String actual = toHex(digest.digest());
            if (!actual.equalsIgnoreCase(entry.sha256)) {
                throw new IOException("SHA-256 不匹配：" + entry.path);
            }
            if (entry.size > 0 && count != entry.size) {
                throw new IOException("文件大小不匹配：" + entry.path);
            }
            if (target.exists() && !target.delete()) {
                throw new IOException("无法写入：" + target.getName());
            }
            if (!part.renameTo(target)) {
                throw new IOException("无法完成写入：" + entry.path);
            }
            return downloaded;
        } finally {
            if (part.exists()) {
                part.delete();
            }
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private JSONObject fetchJson(String url) throws Exception {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(url).openConnection();
            connection.setConnectTimeout(8000);
            connection.setReadTimeout(8000);
            connection.setRequestProperty("User-Agent", "GreyRealmWikiApp");
            connection.setRequestProperty("Cache-Control", "no-cache");
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                return null;
            }
            try (InputStream input = connection.getInputStream();
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = input.read(buffer)) != -1) {
                    output.write(buffer, 0, read);
                }
                return new JSONObject(output.toString(StandardCharsets.UTF_8.name()));
            }
        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }

    private JSONObject readJsonAsset(String name) {
        try (InputStream input = context.getAssets().open(name);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = input.read(buffer)) != -1) {
                output.write(buffer, 0, read);
            }
            return new JSONObject(output.toString(StandardCharsets.UTF_8.name()));
        } catch (Exception e) {
            Log.w(TAG, "asset manifest unavailable", e);
            return null;
        }
    }

    private Map<String, String> hashesFromManifest(JSONObject manifest) {
        Map<String, String> result = new HashMap<>();
        JSONArray files = manifest.optJSONArray("files");
        if (files == null) return result;
        for (int i = 0; i < files.length(); i++) {
            JSONObject item = files.optJSONObject(i);
            if (item == null) continue;
            String path = item.optString("path", "");
            String hash = item.optString("sha256", "");
            if (isSafePath(path) && !hash.isEmpty()) {
                result.put(path, hash.toLowerCase());
            }
        }
        return result;
    }

    private Map<String, String> readStateHashes() {
        Map<String, String> result = new HashMap<>();
        JSONObject state = readState();
        JSONObject files = state.optJSONObject("files");
        if (files == null) return result;
        Iterator<String> keys = files.keys();
        while (keys.hasNext()) {
            String path = keys.next();
            String hash = files.optString(path, "");
            if (isSafePath(path) && !hash.isEmpty()) {
                result.put(path, hash.toLowerCase());
            }
        }
        return result;
    }

    private JSONObject readState() {
        if (!stateFile.isFile()) return new JSONObject();
        try (InputStream input = new FileInputStream(stateFile);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = input.read(buffer)) != -1) {
                output.write(buffer, 0, read);
            }
            return new JSONObject(output.toString(StandardCharsets.UTF_8.name()));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    private void writeJsonAtomic(File target, JSONObject json) throws Exception {
        File parent = target.getParentFile();
        if (parent != null && !parent.exists() && !parent.mkdirs()) {
            throw new IOException("无法创建状态目录");
        }
        File temp = new File(target.getPath() + ".tmp");
        try (FileOutputStream output = new FileOutputStream(temp)) {
            output.write(json.toString().getBytes(StandardCharsets.UTF_8));
            output.getFD().sync();
        }
        if (target.exists() && !target.delete()) {
            throw new IOException("无法写入状态文件");
        }
        if (!temp.renameTo(target)) {
            throw new IOException("无法完成状态文件写入");
        }
    }

    private boolean isSafePath(String path) {
        if (path == null || path.isEmpty()) return false;
        if (path.startsWith("/") || path.contains("..") || path.contains("\\")) return false;
        return path.equals("index.html") || path.startsWith("assets/");
    }

    private String toHex(byte[] bytes) {
        StringBuilder out = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            out.append(String.format("%02x", b & 0xff));
        }
        return out.toString();
    }

    private void copyFile(File source, File target) throws IOException {
        try (InputStream input = new FileInputStream(source);
             OutputStream output = new FileOutputStream(target)) {
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = input.read(buffer)) != -1) {
                output.write(buffer, 0, read);
            }
        }
        if (!source.delete()) {
            Log.w(TAG, "could not delete staged file " + source);
        }
    }

    private void deleteRecursive(File file) {
        if (file == null || !file.exists()) return;
        if (file.isDirectory()) {
            File[] children = file.listFiles();
            if (children != null) {
                for (File child : children) deleteRecursive(child);
            }
        }
        file.delete();
    }
}
