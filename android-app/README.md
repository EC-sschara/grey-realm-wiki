# 灰境 WIKI Android WebView 壳

远程加载：

```text
https://EC-sschara.github.io/grey-realm-wiki/
```

失败/超时回退：

```text
file:///android_asset/index.html
```

构建方式：

- 本地：Android Studio 打开本目录
- 云端：仓库 Actions → **Build Grey Realm APK**

云端构建会自动把仓库根目录的 `index.html` 和 `assets/` 复制进：

```text
app/src/main/assets/
```

作为离线快照，不需要把 56MB 资源重复提交进 Android 目录。

当前配置：

- `applicationId`: `com.ecsschara.greyrealmwiki`
- `minSdk 24`
- `compileSdk 34`
- `targetSdk 34`
- `versionCode 1`
- `versionName GR-08`

debug APK 输出：

```text
app/build/outputs/apk/debug/app-debug.apk
```
