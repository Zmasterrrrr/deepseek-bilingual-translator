# DeepSeek 双语译

[![CI](https://github.com/Zmasterrrrr/deepseek-bilingual-translator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Zmasterrrrr/deepseek-bilingual-translator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0b7285.svg)](manifest.json)
[![Edge](https://img.shields.io/badge/Edge-%E2%89%A5%20110-0078d7.svg)](https://www.microsoft.com/edge)

> 接入 **DeepSeek V4.1 Flash** 的 Edge 网页双语翻译插件：保留原文，在原文之下呈现译文。支持整页双语对照、**iframe / 邮件正文**、划词翻译、MathJax 公式保留与快捷翻译。

![设置页](docs/screenshots/options-full.png)

## 功能亮点

- **整页双语对照**：保留原网页结构，在段落、标题、列表项、表格单元格、导航、面包屑、侧边栏、按钮、页眉页脚、测验题目与选项等可见英文附近插入中文译文。支持进度提示、停止、重新翻译与还原原文。
- **iframe / 邮件正文**：支持站点嵌套 iframe 与使用 `about:blank` 的邮件正文（Zimbra Webmail 等）。点击「翻译此页」会同时翻译外层界面和邮件正文；切换邮件后如果新正文还没出现译文，再点一次「重新翻译」。
- **公式保留**：识别 Canvas 等页面的 MathJax v2 公式（`<script type="math/tex">`），用占位符随句子发给模型，译文显示时把原公式渲染结果嵌回句子。
- **干净提取**：自动跳过屏幕阅读器专用文本（`.screenreader-only` / `.sr-only` / `.visually-hidden`）、1×1 隐藏文本、离屏跳转链接、`aria-hidden` 装饰、`code` / `pre` 代码块、输入框当前值、`option` 等。
- **划词翻译**：选中网页文字后出现悬浮按钮，原文与译文以卡片展示，可复制、重试；也支持右键菜单与快捷键。
- **弹出面板**：一键翻译当前网页、切换目标语言、输入文字快速翻译，显示页面状态、进度与错误。
- **动态内容**：整页翻译完成后，页面新增的段落会在约 0.7 秒防抖后自动进入增量翻译队列。
- **14 种目标语言**：简体中文、繁體中文、English、日本語、한국어、Français、Deutsch、Español、Русский、Português、Italiano、العربية、Tiếng Việt、ไทย。
- **节省调用**：约 12 段 / 3000 字符一批、最多 2 个并发请求；同一浏览器会话内相同文本命中缓存，不重复计费。
- **本地优先**：API Key 只保存在本机 Edge 扩展本地存储，并仅对扩展可信页面开放；无遥测、无远程代码、无作者中转服务器。

| 划词翻译 | 双语文章 |
| --- | --- |
| ![划词翻译](docs/screenshots/selection-translate.png) | ![双语文章](docs/screenshots/page-bilingual.png) |

![Canvas 风格测验页：导航、按钮、题目、选项与公式均保留原文并显示译文](docs/screenshots/canvas-like-bilingual.png)

![邮件夹具：顶部控件和 about:blank iframe 中的邮件正文均已双语显示](docs/screenshots/mail-like-bilingual.png)

| 弹出面板 · 快速翻译 | 弹出面板 · 整页已翻译 |
| --- | --- |
| ![弹出面板](docs/screenshots/popup-quick.png) | ![整页已翻译](docs/screenshots/popup-page.png) |

## 安装

### 方式一：下载安装包（普通用户）

1. 打开 [Releases](https://github.com/Zmasterrrrr/deepseek-bilingual-translator/releases/latest)，下载 `deepseek-bilingual-translator-v1.2.0.zip`（也可直接下载仓库内的 [dist/deepseek-bilingual-translator-v1.2.0.zip](dist/deepseek-bilingual-translator-v1.2.0.zip)）。
2. 解压到不会被移动或删除的位置；压缩包内有一个 `deepseek-bilingual-translator` 文件夹，根目录包含 `manifest.json`。
3. 在 Edge 地址栏打开 `edge://extensions`，打开左下角「开发人员模式」。
4. 点击「加载解压缩的扩展」，选择包含 `manifest.json` 的 `deepseek-bilingual-translator` 文件夹。
5. 点击工具栏的「DeepSeek 双语译」→ 齿轮进入设置，填写 API Key 并保存。

### 方式二：源码加载（开发/贡献者）

1. 克隆本仓库：`git clone https://github.com/Zmasterrrrr/deepseek-bilingual-translator.git`
2. 打开 `edge://extensions` → 开发人员模式 → 「加载解压缩的扩展」→ 选择仓库根目录（含 `manifest.json`）。
3. 修改源码后在扩展卡片点「重新加载」；已打开的网页请按 `Ctrl+F5` 刷新，让新版内容脚本生效。

> 从旧版升级：刷新需要翻译的网页，再点「翻译此页」。旧页面里残留的旧内容脚本不会自动更新。

## 快速开始

1. 在 [DeepSeek 开放平台](https://platform.deepseek.com/api_keys) 创建 API Key。
2. 打开扩展设置页，粘贴 API Key，点击「测试连接」；看到绿色「连接成功」后保存。
3. 打开任意普通 `http(s)` 网页，点击扩展图标 →「翻译此页」。
4. 阅读完成后可点击「还原原文」；如果中途失败，可点击「重试」。
5. 邮件正文场景：先打开一封邮件，点「翻译此页」，外层界面与 iframe 正文会一起翻译；切到另一封邮件后，再点一次「重新翻译」。

> 翻译会把当前页面需要翻译的文本发送到您在设置中填写的 API 地址。首次使用前请确认已保存正确的 Key，并了解对应 API 的计费与隐私政策。

## 使用说明

### 整页双语翻译

- 在弹出面板点击「翻译此页」，或按 `Alt+Shift+T`。
- 页面下方会显示进度；可点「停止」取消。
- 完成后，原文保留，译文以蓝色竖线标出；在弹出的面板点「还原原文」可移除注入内容。
- 已翻译页面会显示「已双语 · 已翻译 N 段」，主按钮变成「重新翻译」。
- 新增内容会自动进入增量翻译；中途失败可重试或还原。

### 划词翻译

1. 选中至少包含一个字母的网页文字。
2. 文字末尾出现「译 · 翻译」悬浮按钮。
3. 点击后出现卡片，显示原文、译文、所用模型、耗时与源语言；支持复制与重试。
4. 也可右键 →「用 DeepSeek 翻译所选文字」，或按 `Alt+Shift+S`。

可以在设置中关闭「划词后显示翻译按钮」，不影响右键菜单与整页翻译。目标语言文字会自动跳过。

### 快速翻译

在弹出面板下方输入或粘贴文字（最多 8000 字符），点击「翻译」或按 `Ctrl+Enter`。目标语言下拉框与设置保持同步。

### 快捷键

| 默认快捷键 | 动作 |
| --- | --- |
| `Alt+Shift+D` | 打开 DeepSeek 双语译面板 |
| `Alt+Shift+T` | 翻译 / 还原当前网页 |
| `Alt+Shift+S` | 翻译当前选中的文字 |

可在 `edge://extensions/shortcuts` 自定义；如果快捷键被浏览器或站点占用，以设置页显示的为准。

## 模型与接口

DeepSeek 官方 API 的 V4.1 Flash 正式模型 ID 是 `deepseek-flash`（不是 `deepseek-v41-flash`）。根据 DeepSeek 官方 2026-09-10 的发布说明与 2026-12-14 的模型价格页，`deepseek-flash` 当前对应 **DeepSeek-V4.1-Flash-1214**。

- 默认配置：API 地址 `https://api.deepseek.com`，模型 ID `deepseek-flash`，界面显示 DeepSeek V4.1 Flash。
- 请求：OpenAI 兼容 `POST /chat/completions`；地址末尾自动补全 `/chat/completions`；官方地址会带 `response_format: { "type": "json_object" }`、`stream: false`、`temperature: 0.2` 与 `thinking: { "type": "disabled" }`。
- 兼容网关：在设置里填写它的 API 地址和实际模型 ID（例如 `deepseek-v41-flash`）。非 `api.deepseek.com` 地址不会发送 `thinking`；若网关不支持 JSON Output 会自动回退到不带 `response_format` 的一次重试。
- 远程 API 必须使用 HTTPS；`http://` 仅允许 `localhost`、`127.0.0.1`、`::1`，方便本机网关。

参考：[DeepSeek 发布说明](https://api-docs.deepseek.com/zh-cn/news/news260910/) · [模型与价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) · [Chat Completion](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion/) · [JSON Mode](https://api-docs.deepseek.com/zh-cn/guides/json_mode/)

## 权限与隐私

- **API Key** 保存在 `chrome.storage.local`，并设为仅扩展可信上下文可读；只有后台 Service Worker 会把它发送给您配置的 API 地址。
- **只发送需要翻译的文本**：整页翻译仅提取可见文本；划词与快速翻译仅发送您明确选中/输入的文本。不读取 `input` 值，不读取 Cookie，不提交表单。
- **缓存只在当前浏览器会话**：`chrome.storage.session`，关闭浏览器或点击「清除译文缓存」即清空。
- **无遥测**：没有分析、统计、远程配置、远程脚本或第三方 CDN。

| 权限 | 用途 |
| --- | --- |
| `storage` | 保存本地设置与会话级译文缓存 |
| `contextMenus` | 右键「翻译此页 / 翻译所选文字」 |
| `scripting` | 对安装前已打开的标签页按需注入内容脚本；为 iframe 补注入 |
| `<all_urls>`（主机权限） | 在普通网页（含 iframe）注入内容脚本；连接您配置的 API 地址 |

完整说明见 [PRIVACY.md](PRIVACY.md) 与 [SECURITY.md](SECURITY.md)。仅支持 `http://` / `https://` 普通页面；`edge://`、扩展商店、内置 PDF 阅读器等受保护页面不可用。

## 项目结构

```text
deepseek-bilingual-translator/
├─ manifest.json              Manifest V3 清单（固定 key、命令、权限、all_frames）
├─ shared.js                  纯函数：设置、语言、Prompt、JSON 解析、请求体、缓存键
├─ background.js              Service Worker：模型调用、重试、缓存、菜单、徽标、frame 中继
├─ content.js / content.css   文本提取、译文渲染、划词浮层、动态内容、iframe 协调
├─ popup/                     弹出面板（状态、整页控制、快速翻译）
├─ options/                   设置页（API Key、地址、模型、语言、连接测试、缓存）
├─ icons/                     16 / 32 / 48 / 128 PNG 图标
├─ scripts/
│  ├─ make_icons.py           图标生成脚本（Pillow）
│  ├─ build_release.py         打包 zip 与 SHA256SUMS（标准库）
│  └─ validate-manifest.mjs    清单 / 包版本 / 资源 / 哈希自检
├─ tests/
│  ├─ shared.test.mjs          单元测试（16 项）
│  ├─ e2e.mjs                  Edge CDP 端到端回归
│  └─ fixtures/                文章、Canvas 风格测验页、邮件 iframe 夹具
├─ docs/
│  ├─ ARCHITECTURE.md          架构与消息流
│  ├─ TEST_REPORT.md           测试报告
│  └─ screenshots/             效果截图
├─ dist/                       v1.2.0 安装包与 SHA256SUMS
├─ .github/                    CI、Issue 模板、PR 模板
├─ CONTRIBUTING.md             贡献指南
├─ CODE_OF_CONDUCT.md          行为准则
├─ SECURITY.md                 安全策略
├─ PRIVACY.md                  隐私说明
├─ CHANGELOG.md                版本历史
├─ LICENSE                     MIT
├─ package.json
└─ README.md
```

## 开发与测试

环境：Node.js ≥ 20、Edge ≥ 110（开发与实测：Edge 159.0.4402.55 / Windows / Node 24.21.0）。

```powershell
# 单元测试（16 项）：设置清洗、端点规范化、官方/兼容请求体、JSON 解析、缓存键、批次分组、语言过滤
node .\tests\shared.test.mjs

# 清单/版本/资源/许可证/发布包自检
node .\scripts\validate-manifest.mjs

# 语法检查
node --check background.js; node --check content.js; node --check shared.js

# 本地端到端回归：真实 Edge + 本地模拟 OpenAI 兼容 API
node .\tests\e2e.mjs
```

- 端到端测试**不会调用真实 DeepSeek 服务**，使用本地模拟接口；需 Windows + Edge 远程调试模式。
- 测试开始前会快照现有扩展设置、结束后原样恢复，只清理测试会话缓存、关闭测试标签并还原活动标签。仍建议使用开发专用浏览器配置。
- 详细结果与真实 Zimbra 页面 DOM 只读检查见 [docs/TEST_REPORT.md](docs/TEST_REPORT.md)；架构与消息流见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

### 发布新版本

```powershell
python .\scripts\build_release.py
node .\scripts\validate-manifest.mjs
```

更新 `manifest.json` 与 `package.json` 的版本号，补 `CHANGELOG.md`，重新打包并提交 `dist/`；GitHub Actions 会跑单元检查并构建可下载 artifact。

## 已知限制

- 支持顶层页面与可注入的 iframe（含邮件正文的 `about:blank` frame、跨域 HTTP(S) iframe）；不处理无法注入的沙箱 iframe、Canvas 画布内文字、站点 Shadow DOM 内文字与图片文字识别。
- 邮件正文 iframe 被复用时（`document.open()/write()` 换邮件），切换另一封邮件后如未自动出现译文，请再点一次「重新翻译」。
- 不翻译：`code` / `pre` / `kbd` / `samp`、`input` 当前值、`select` / `option`、`aria-hidden` 装饰、屏幕阅读器专用文本、1×1 隐藏文本、离屏跳转链接等。
- 公式支持目前覆盖 MathJax v2 的 `<script type="math/tex">`（按真实 Canvas 页面 DOM 复刻夹具验证）；不识别 KaTeX、MathJax v3、图片公式。
- 导航/按钮插入译文可能影响少数固定高度容器；已使用紧凑译文并提高样式优先级。
- 单个超过 5000 字符的正文块会被跳过；划词与快速翻译单次上限 8000 字符。
- 隐藏元素不翻译；展开后如属于新增内容会自动进入增量队列。
- 自动翻译可能受目标网站使用条款限制，请遵守相应条款与当地法律，仅处理您有权翻译的内容。
- API 费用、速率限制、内容审核由您配置的 API 服务提供方决定；`deepseek-flash` 的价格与额度以 DeepSeek 官方页面为准。

## 常见问题

**测试连接提示 400 / 模型不存在？**  
若 API 地址是 `https://api.deepseek.com`，模型 ID 请填 `deepseek-flash`。若使用兼容网关，请向网关确认模型名与地址，并确认支持 OpenAI 格式的 `/chat/completions`。

**页面显示「此页面暂不支持」？**  
当前标签是 `edge://`、扩展商店、PDF 内置阅读器等受保护页面，或无法注入脚本。请打开普通 `http(s)` 页面后重试。

**改了设置但当前网页没变化？**  
切换目标语言会还原当前页面旧译文并提示重新翻译；修改 API 地址或 Key 后，已打开页面请重新点「翻译此页」。大多数设置在下次请求时生效。

**怎么彻底删除？**  
`edge://extensions` → DeepSeek 双语译 →「删除」。API Key 只存在扩展本地存储，删除扩展即清除。

## 参与贡献

欢迎 Issue、文档改进与 PR。提交前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)；安全漏洞请按 [SECURITY.md](SECURITY.md) 私下报告。历史更新见 [CHANGELOG.md](CHANGELOG.md)。

## 许可

本项目采用 [MIT License](LICENSE) © 2026 DeepSeek 双语译 contributors。

DeepSeek、DeepSeek V4.1 Flash 等为其各自权利人的商标或名称；本项目是非官方社区项目，与 DeepSeek 公司无隶属或背书关系。
