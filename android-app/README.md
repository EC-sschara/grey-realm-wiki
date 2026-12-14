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
- `versionCode 4`
- `versionName GR-09`

## 发布

Actions 构建成功后会：

- 上传 debug APK artifact
- 创建/更新 GitHub Release：`app-v4`

## 签名

仓库内置固定测试签名：

```text
keystore/greyrealm-debug.keystore
alias: greyrealm
```

同一签名可保证后续 APK 覆盖安装。  
这不是商店发布密钥，密码是公开的；正式上架前应换成独立 release keystore，并放进 GitHub Secrets。

## 更新约定

- 每次发版递增 `versionCode`
- 同步更新 `wiki-site/assets/app-version.json`
- 同步修改 Actions 的 release tag
