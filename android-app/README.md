# 灰境 WIKI Android 离线 WebView 壳

## 模式

**离线优先 + 内容包更新**：

```text
https://appassets.local/index.html
```

页面和资源不访问网络，由 WebView 从 APK 内置资源或 App 内部内容目录读取。

## 内容更新

App 启动后请求：

```text
https://EC-sschara.github.io/grey-realm-wiki/assets/content-manifest.json
```

清单列出：

- `index.html`
- 音频
- 角色图片

每个文件带 `size` 和 `sha256`。

App 会：

1. 读取 APK 内置的 `content-base.json`
2. 读取已应用的内容状态
3. 对比远程清单
4. **只下载缺失或哈希变化的文件**
5. 校验大小和 SHA-256
6. 写入 App 内部目录
7. 重新加载页面

内容更新不需要安装 APK。  
例如只改 `index.html`，就只下载约 0.8MB。

## 壳更新

只有 App 自身变化才需要更新 APK：

- 图标
- 权限
- WebView 配置
- 更新器逻辑

App 启动后会检查：

```text
https://EC-sschara.github.io/grey-realm-wiki/assets/app-version.json
```

新版本会弹出原生提示，并打开 GitHub Release。

## 构建

本地：

```text
Android Studio 打开本目录
```

云端：

```text
仓库 Actions → Build Grey Realm APK
```

构建时会：

- 把仓库根目录的 `index.html` 和 `assets/` 复制进 APK
- 把 `assets/content-manifest.json` 复制为 `content-base.json`
- 生成带固定测试签名的 APK
- 上传 artifact
- 创建/更新 GitHub Release

当前配置：

- `applicationId`: `com.ecsschara.greyrealmwiki`
- `minSdk 24`
- `compileSdk 34`
- `targetSdk 34`
- `versionCode 5`
- `versionName GR-09`

## 内容清单生成

修改站点后运行：

```powershell
python tools\build-content-manifest.py
```

然后发布站点，再构建 APK。

## 签名

固定测试签名：

```text
keystore/greyrealm-debug.keystore
alias: greyrealm
```

同一签名可覆盖安装。  
这不是商店发布密钥，密码公开；正式上架前应换成 release keystore 和 GitHub Secrets。
