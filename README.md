# 灰境 WIKI · AI 可读版

> 启明港差分机档案库 —— 蒸汽朋克、魔法、北极雾海与旧大陆余烬的世界设定资料库。

**线上站点：** <https://EC-sschara.github.io/grey-realm-wiki/>

本仓库根目录就是 GitHub Pages 的发布目录，保存从本地工作区构建出的静态站点。内容源与构建工具保留在本地，不在此仓库。

## 这一版做了什么

- **内容、数据、表现分离**：站点数据在 `data/library.js`，页面、样式与交互脚本彼此独立。
- **AI 可读导出**：`llms.txt`、`ai/index.txt`、`ai/all.txt`、`ai/sections/*.txt` 与 `ai/doc/*.txt` 都由同一份内容生成。
- **更轻的页面**：旧版内嵌音乐已移除，不再有 BGM 播放器、音频 base64 或相关 UI。
- **版本清单**：`site-manifest.json` 保存对外版本、修订日期与站点文件的 SHA-256，供本地版本检查使用。

## 仓库结构

```text
index.html                 页面外壳
assets/                    样式、启动脚本、交互脚本、角色图
data/library.js            构建生成的页面数据
site-manifest.json         版本字段 + 站点文件 SHA-256 清单
ai/                        纯文本导出：总目、分区、逐条文档
llms.txt                   给联网 AI 的入口
robots.txt、sitemap.xml    抓取与站点地图
favicon.ico、.nojekyll
README.md
```

## AI 文本

- `ai/index.txt`——总目与逐条摘要；
- `ai/all.txt`——全库单文件；
- `ai/sections/<key>.txt`——按分区合并的纯文本；
- `ai/doc/<id>.txt`——逐条查询用文本；
- `llms.txt` 列出面向联网 AI 的入口。

---

结构上参考了公开仓库 Vedal Wiki 的「数据/表现分离 + 纯文本 AI 导出」思路；没有复制它的代码、文案或图片。
