# 灰境 WIKI Android 离线 WebView 壳

## 模式

**离线优先**：

```text
file:///android_asset/index.html
```

所有页面、图片、128kbps 音频都打进 APK，不依赖网络即可打开。

## 更新

更新与页面加载分离：

- App 启动后后台请求：

```text
https://EC-sschara.github.io/grey-realm-wiki/assets/app-version.json
```

- 如果远程 `versionCode` 大于本机 `BuildConfig.VERSION_CODE`
- 弹出原生“发现新版本”对话框
- 点击“打开下载页”进入 GitHub Releases

页面内容更新需要重新发 APK；不会静默替换本地页面。

## 构建

本地：

```text
Android Studio 打开本目录
```

云端：

```text
仓库 Actions → Build Grey Realm APK
```

云端会把仓库根目录的 `index.html` 和 `assets/` 复制进 APK 的 `assets/`，作为完整离线包。

当前配置：

- `applicationId`: `com.ecsschara.greyrealmwiki`
- `minSdk 24`
- `compileSdk 34`
- `targetSdk 34`
- `versionCode 2`
- `versionName GR-08`

## 发布

Actions 构建成功后会：

- 上传 debug APK artifact
- 创建/更新 GitHub Release：`app-v2`

## 注意

目前是 **debug 签名**。  
不同机器或不同 Actions 构建的 debug 签名可能不同，不能保证覆盖安装。正式长期更新需要固定 release keystore。
