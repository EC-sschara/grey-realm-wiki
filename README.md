<div align="center">

```text
╔══════════════════════════════════════════════════════════════════════════╗
║   PORT-27 // QIMING HARBOR CUSTOMS · DIFFERENCE ENGINE ARCHIVE           ║
║   灰 境 拓 殖 队 · 档 案 W I K I                                         ║
║   GREY REALM EXPEDITION // STEAM, BRASS, SWORD & MIST                    ║
╚══════════════════════════════════════════════════════════════════════════╝
```

<h3>⚓ 启明港差分机档案库 · 蒸汽、黄铜、剑与魔法、北极雾海</h3>

<p>
  <em>「蒸汽嗡鸣作响，浓雾自北极航道涌来。煤炭、齿轮、铅垂线与古老的咒咏共同重塑着新旧世界。」</em>
</p>



<p>
  <a href="https://EC-sschara.github.io/grey-realm-wiki/">
    <img src="https://img.shields.io/badge/⚓_在线访问-启明港档案库-c29545?style=for-the-badge&labelColor=1a1613" alt="在线访问启明港档案库" />
  </a>
  <a href="llms.txt">
    <img src="https://img.shields.io/badge/🤖_AI_入口-llms.txt-6e8f9e?style=for-the-badge&labelColor=1a1613" alt="llms.txt" />
  </a>
  <a href="ai/index.txt">
    <img src="https://img.shields.io/badge/📜_纯文本总目-87_条目-8a6729?style=for-the-badge&labelColor=1a1613" alt="纯文本总目" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/REVISION-GR--09.1-e0b861?style=flat-square&labelColor=231e19" alt="版本 GR-09.1" />
  <img src="https://img.shields.io/badge/UPDATED-2026--12--15-c29545?style=flat-square&labelColor=231e19" alt="更新日期" />
  <img src="https://img.shields.io/badge/DIVISIONS-6_大部类-a85c3a?style=flat-square&labelColor=231e19" alt="6大部类" />
  <img src="https://img.shields.io/badge/VOLUME-~7.2_万字-356e4d?style=flat-square&labelColor=231e19" alt="馆藏字数" />
  <img src="https://img.shields.io/badge/STATUS-BETA_档案测试版-8f3229?style=flat-square&labelColor=231e19" alt="Beta 测试版" />
</p>

<p>
  <a href="#-档案库概览">档案库概览</a> ·
  <a href="#-六大打孔卡部类">六大部类</a> ·
  <a href="#-ai-与纯文本检索接口">AI 检索接口</a> ·
  <a href="#-仓库结构与校验">仓库结构</a> ·
  <a href="#-航道公告">航道公告</a>
</p>

</div>

---

> [!IMPORTANT]
> **启明港海关通告（Beta）**：本仓库为原创世界观企划 **「灰境拓殖队」** 的静态百科发布站与 **AI-Readable 纯文本镜像库**。当前处于 Beta 测试阶段，内容与规则仍在持续修订，欢迎直接通过在线站点阅读或接入 AI 工具检索。

---

## ⚙ 档案库概览

**灰境 WIKI（启明港差分机档案库）** 是一座以 **蒸汽朋克、剑与魔法、北极雾海与旧大陆余烬** 为底色的世界设定百科，同时服务于 **人类玩家阅读** 与 **大语言模型 / AI Agent 检索**：

| 维度                       | 说明                                                                                                                                                                 |
|:------------------------ |:------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **🌐 交互式差分机站点**          | 部署于 GitHub Pages（[`EC-sschara.github.io/grey-realm-wiki`](https://EC-sschara.github.io/grey-realm-wiki/)），采用深铁与黄铜机械仪表美学，内置关键词虚线跳转、**薄瞑剧院互动算分器**与北极航道 **「看海」沉浸模式**。 |
| **🤖 原生 AI-Readable 协议** | 站点全部正文在构建时自动导出为结构化纯文本，提供标准 [`llms.txt`](llms.txt)、分部类文本与单篇文档，无需执行 JavaScript 即可被 LLM、爬虫与知识库完整读取。                                                                   |
| **🔐 可校验档案清单**           | 根目录 [`site-manifest.json`](site-manifest.json) 记录全站 106 个发布文件的 `sha256-tree-v1` 哈希与版本标识，便于增量同步与完整性校验。                                                              |

### 馆藏计量铭牌 `TELEMETRY`

```text
┌──────────────────────┬──────────────────────┬──────────────────────┬──────────────────────┐
│  DOCUMENTS // 文献   │  VOLUME // 馆藏字数   │  DIVISIONS // 部类   │  REVISION // 版本    │
│      87 个条目       │      约 7.2 万字      │       6 大部类       │  GR-09.1 (2026-12-15)│
└──────────────────────┴──────────────────────┴──────────────────────┴──────────────────────┘
```

---

## 🗂 六大打孔卡部类

档案库沿用启明港差分机的 **打孔卡（Punch Card）** 编号体系，涵盖世界观、建卡规则、审卡问答、游玩指引、人文地理与商业市场：

| 卡片编号      | 部类名称              | 核心内容摘要                                                             | 条目数 | 纯文本直达                                                    |
|:---------:|:----------------- |:------------------------------------------------------------------ |:---:|:--------------------------------------------------------:|
| `CARD-01` | **Ⅰ. 基础设定**       | 世界各地技术水平、奇械百科、施法与魔法、异界迷雾研究、异界物品流通与 **异界寄染 DLC**                    | 6   | [`ai/sections/lore.txt`](ai/sections/lore.txt)           |
| `CARD-02` | **Ⅱ. 创建角色**       | 海关登记簿表格、薄瞑剧院测试分表 & 算分器、技能分类与消耗、装备词条、伤害威胁等级、范例人设                    | 6   | [`ai/sections/character.txt`](ai/sections/character.txt) |
| `CARD-03` | **Ⅲ. 常见 Q&A 与守则** | 画风与审卡细则、技能/武器/背景常见问答总录，以及 **DM 守则** 与 **玩家守则**                     | 18  | [`ai/sections/qa.txt`](ai/sections/qa.txt)               |
| `CARD-04` | **Ⅳ. 游玩指引**       | 战斗玩法指引、新人引导、非委托日常生活、薄瞑剧院与角斗场、剧本投稿与自由探索                             | 6   | [`ai/sections/guide.txt`](ai/sections/guide.txt)         |
| `CARD-05` | **Ⅴ. 人文地理**       | **旧世界**（欧齐亚诺、卡罗琳诸国、云国、塔乌尔、奥尔汗等）与 **新世界**（住民、纯白教廷、前哨站、星海 DLC、十一行会等） | 18  | [`ai/sections/geo.txt`](ai/sections/geo.txt)             |
| `CARD-06` | **Ⅵ. 市场**         | 克朗与凭据、深角集市、魔药商店、启明港的香烟、舌尖上的启明港、**蒸奇工坊 DLC** 与 **消耗品 DLC**          | 33  | [`ai/sections/market.txt`](ai/sections/market.txt)       |

<details>
<summary><b>📑 展开查看快速导航：新手入港推荐阅读路线</b></summary>

1. **了解画风与底色**：[`1. 世界各地技术水平`](ai/doc/lore-tech.txt) → [`4. 异界迷雾性质的研究`](ai/doc/lore-mist.txt) → [`Q: 世设的画风大概如何？`](ai/doc/qa-01.txt)
2. **准备角色与审卡**：[`1. 海关登记簿（玩家表格）`](ai/doc/char-form.txt) → [`2. 薄瞑剧院测试分表`](ai/doc/char-theater.txt) → [`6. 范例人设 · 皮尔庞特·巴尔弗`](ai/doc/char-example.txt)
3. **熟悉规则与入群**：[`玩家守则`](ai/doc/rule-pl.txt) → [`1. 战斗玩法指引`](ai/doc/guide-combat.txt) → [`2. 新人引导指引`](ai/doc/guide-newbie.txt)

</details>

---

## 🤖 AI 与纯文本检索接口

网页界面依赖 JavaScript 渲染；为了方便 **AI 助手、RAG 知识库、MCP 工具或无头浏览器** 直接读取，仓库同步维护了完整的纯文本镜像：

| 入口文件                                            | 适用场景      | 说明                                                                      |
|:----------------------------------------------- |:--------- |:----------------------------------------------------------------------- |
| [`llms.txt`](llms.txt)                          | **首选入口**  | 符合 `llms.txt` 规范的站点总览，含全部分区与 87 篇条目的链接及摘要                               |
| [`ai/index.txt`](ai/index.txt)                  | **目录检索**  | 结构化纯文本总目，列明每个条目的 ID、路径与首段摘录                                             |
| [`ai/sections/<key>.txt`](ai/sections/lore.txt) | **按部类读取** | 一次获取单个部类的完整正文（`lore` / `character` / `qa` / `guide` / `geo` / `market`） |
| [`ai/doc/<id>.txt`](ai/doc/lore-tech.txt)       | **精准查阅**  | 按条目 ID 精确读取单篇文档，最小化上下文消耗                                                |
| [`ai/all.txt`](ai/all.txt)                      | **全库导入**  | 全站 87 篇正文合并单文件（约 7.2 万字符），适合直接导入知识库或长上下文模型                              |

> [!TIP]
> **给 AI 助手的提示词建议**：可将 `https://EC-sschara.github.io/grey-realm-wiki/llms.txt` 作为入口提供给具备联网能力的模型，让其按需抓取 `ai/sections/` 或 `ai/doc/` 下的具体条目进行查证或辅助建卡。

---

## 🧭 仓库结构与校验

本分支（`main`）为 GitHub Pages 发布根目录，由本地构建管线自动同步生成：

```text
grey-realm-wiki/
├── index.html              # 启明港差分机交互式 Wiki 入口
├── assets/                 # 站点样式 (site.css)、逻辑 (app.js / boot.js) 与角色立绘
├── data/
│   └── library.js          # 站点前端检索数据库
├── llms.txt                # AI / LLM 标准导航入口
├── ai/
│   ├── index.txt           # 纯文本总目（87 条目索引）
│   ├── all.txt             # 全库正文合并单文件
│   ├── sections/           # 6 大部类分卷纯文本
│   └── doc/                # 87 篇独立条目纯文本
├── site-manifest.json      # 全站文件清单与 SHA-256 校验树 (sha256-tree-v1)
├── sitemap.xml             # 搜索引擎站点地图
├── robots.txt              # 爬虫抓取声明
└── .nojekyll               # 禁用 Jekyll 处理，直接托管静态资源
```

---

## ⚓ 航道公告

- **在线站点**：<https://EC-sschara.github.io/grey-realm-wiki/>
- **当前版本**：`GR-09.1`（修订日期：`2026-12-15`）
- **维护方式**：本仓库文件由上游源内容自动构建并推送至 `main` 分支，GitHub Pages 通常在推送后 1–3 分钟内生效。

<div align="center">

---

<sub>⚙ GREY REALM EXPEDITION · PORT-27 DIFFERENCE ENGINE ARCHIVE ⚙</sub><br/>
<sub>「浓雾弥漫，无论在雾中看见什么，坚定决心。」</sub>

</div>
