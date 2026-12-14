# 架构说明

本文面向维护者，说明 DeepSeek 双语译 v1.2.0 的模块边界、消息流、文本提取与发布流程。

## 1. 总览

这是一个 Manifest V3 扩展，无构建依赖、无远程代码：

- **Popup**（`popup/`）：展示当前标签页状态，发起翻译/还原、快速翻译与目标语言切换；
- **Options**（`options/`）：保存 API Key、API 地址、模型 ID、目标语言与划词开关，测试连接、清理缓存；
- **Background Service Worker**（`background.js`）：唯一持有并调用模型 API 的组件；负责缓存、批次请求、取消、上下文菜单、快捷键与徽标；
- **Content Scripts**（`shared.js` + `content.js` + `content.css`）：在顶层页面与所有 iframe 内提取文本、渲染译文、显示进度/错误提示、处理划词浮层与动态内容；
- **Shared**（`shared.js`）：纯函数集合，被 Service Worker（`importScripts`）、内容脚本、popup/options 页面共同加载，也由 Node 单元测试直接测试。

```text
┌────────────┐   tabs.sendMessage / runtime.sendMessage   ┌───────────────────────┐
│ popup/     │ ─────────────────────────────────────────▶ │ background service    │
│ options/   │ ◀───────────────────────────────────────── │ worker                │
└────────────┘      UI 状态、设置、测试连接、翻译 API     │ 缓存 · 批处理 · 重试   │
                                                         │ 菜单 · 快捷键 · 徽标   │
                                                         └────────────┬──────────┘
                                                                      │ fetch
                                                                      ▼
                                                       用户配置的 OpenAI 兼容 API

顶层 content script (frameId=0) ── DSBT_RELAY_FRAMES ──▶ background ── allFrames 补注入
        │                                                    │
        │ DSBT_FRAME_COMMAND start / restore（广播）           │
        ▼                                                    ▼
  子 frame content script（邮件正文 iframe 等） ◀─────────────┘
```

## 2. 文件职责

| 文件 | 职责 |
| --- | --- |
| `manifest.json` | MV3 清单：固定 `key`（扩展 ID）、权限、`all_frames` / `match_about_blank`、命令、popup 与 options |
| `shared.js` | 常量、设置规范化、端点规范化、语言列表、Prompt、请求体构造、JSON 解析、批次分组、缓存键、URL 判断 |
| `background.js` | 设置存取、API 调用与兼容回退、重试/超时/取消、会话缓存、页面状态徽标、菜单/快捷键、多 frame 中继 |
| `content.js` | 文本单元收集与过滤、译文插入/样式、Shadow DOM UI、动态 MutationObserver、划词翻译、frame 消息处理 |
| `content.css` | 注入的页面级基础样式（页面内提示等辅助样式；译文主要使用 Shadow DOM/内联样式） |
| `popup/*` | 当前页面状态、整页操作、快捷翻译 |
| `options/*` | 配置与连接测试 |
| `scripts/make_icons.py` | 由 Pillow 生成 16/32/48/128 图标 |
| `scripts/build_release.py` | 仅用 Python 标准库打包 `dist/*.zip` 与 `SHA256SUMS.txt` |
| `scripts/validate-manifest.mjs` | 发布前自检：清单/包版本、资源存在性、许可证、截图与 zip 哈希 |
| `tests/*` | Node 内置测试运行器的单元测试；Edge CDP 端到端回归；HTML 夹具 |

## 3. 设置与存储

`chrome.storage.local`：

- `dsbt_settings_v1 = { apiKey, baseUrl, model, targetLanguage, selectionTrigger }`
- `secureStorage()` 调用 `setAccessLevel("TRUSTED_CONTEXTS")`，使网页内容脚本无法读取设置。
- `chrome.storage.session`：`dsbt_cache_v1`，最多 600 条、仅当前浏览器会话；缓存键包含文本、目标语言、模型。
- 设置变更通过 `DSBT_SETTINGS_CHANGED` 广播到标签页中的内容脚本（含子 frame）。

默认值：`baseUrl=https://api.deepseek.com`、`model=deepseek-flash`、`targetLanguage=zh-CN`、`selectionTrigger=true`。

## 4. 消息与流程

### 4.1 整页翻译

1. Popup 通过 `chrome.tabs.sendMessage(tabId, {type:"DSBT_GET_STATE"}, {frameId:0})` 查询顶层内容脚本；若未注入，background 用 `chrome.scripting.insertCSS/executeScript` 注入顶层。
2. 用户点「翻译此页」→ `DSBT_START_PAGE_TRANSLATION` → 顶层 `content.js`：
   - `collectPageUnits(document.body)` 收集可翻译文本单元；
   - 通过 background `DSBT_RELAY_FRAMES` 令所有 frame 准备好脚本并广播 `DSBT_FRAME_COMMAND {command:"start", force}`；
   - 将顶层单元按约 12 段 / 3000 字符分组，`DSBT_TRANSLATE_BATCH` 至 background；最多 2 个 worker 并发；
   - 每批返回后立即把译文插入对应原文块下方/控件附近，并更新进度。
3. Background 将请求发往配置的 `/chat/completions`，处理 429/5xx 重试、超时、取消与缓存。
4. 顶层内容脚本用 `DSBT_PAGE_STATE` 更新徽标（忽略子 frame 的页面状态）；成功/失败分别显示 toast。

### 4.2 iframe / 邮件正文（v1.2.0）

邮件（Zimbra 等）常把正文写入 `src="about:blank"` 的同源 iframe，或复用同一 iframe 通过 `document.open()/write()/close()` 换邮件。仅顶层注入（v1.1）无法覆盖。

- 清单 `all_frames: true` + `match_about_blank: true`；
- `DSBT_RELAY_FRAMES`：顶层 → background。start 时 background 先 `scripting.insertCSS/executeScript({target:{tabId, allFrames:true}})` 补注入（已有脚本的 frame 由加载守卫直接跳过），再 `chrome.tabs.sendMessage` 不指定 frameId 广播 `DSBT_FRAME_COMMAND`；restore 时仅广播；
- 子 frame 只处理 `DSBT_FRAME_COMMAND`、`DSBT_SETTINGS_CHANGED` 与定向的 `DSBT_TRANSLATE_SELECTED_TEXT`；弹出面板的查询/控制都带 `{frameId:0}`，避免子 frame 抢答；
- 顶层负责 toast/徽标；子 frame 只翻译自己的 document，不显示全页进度；
- 子 frame 收到非强制 start 时，如果状态是 `translated` 但 document 中已没有 `[data-dsbt-translated]`（被 `document.open()` 重写），则自动视为新文档重新翻译；
- 划词事件监听挂在 `window` 上，`initUI()` 发现旧 Shadow host 已脱离文档时会在新 document 上重建，适配文档被复用；
- 右键划词使用 `contextMenus` 的 `info.frameId` 定向发送，并在发送前确保所有 frame 已注入。

> 实测说明：测试夹具中用 `document.open()/write()` 换邮件后，自动 relay 没有触发；用户再点一次「重新翻译」即可完整翻译第二封邮件。文档不宣称自动换邮件。

### 4.3 划词与快速翻译

- 选中文字后，内容脚本在 Shadow DOM 中显示悬浮按钮；点击以 `DSBT_TRANSLATE_TEXT` 请求 background（不走整页缓存路径），结果显示在卡片中。
- Popup 快速翻译使用 `DSBT_TRANSLATE_TEXT`；输入上限 8000 字符；目标语言切换用 `DSBT_SET_TARGET_LANGUAGE`。
- 右键菜单与 `Alt+Shift+S` 通过 `DSBT_TRANSLATE_CURRENT_SELECTION` 读取窗口当前选区；iframe 内右键则按 frameId 定向。

### 4.4 错误、重试与取消

- 请求默认 90 秒超时；`DSBT_ABORT_REQUEST` 配合请求 ID 触发 AbortController；
- 对可重试的 HTTP 状态/网络错误做有限退避；401/403 映射为「API Key 无效或已过期」等可操作错误；
- 整页状态：`idle` / `translating` / `translated` / `error`；错误后保留已翻译内容和「重试 / 还原」入口；
- 设置目标语言变更时，各内容脚本先还原旧译文，再等待用户重新翻译。

## 5. 文本单元与渲染

`content.js` 中 `collectPageUnits` 的核心规则：

- 跳过 `script/style/noscript/template/textarea/select/option`、`code/pre/kbd/samp`、可编辑区、输入值、`aria-hidden` 装饰、隐藏文本（`display:none`、1×1、`.screenreader-only` / `.sr-only` / `.visually-hidden`、离屏跳转链接等）；
- 跳过已注入译文（`data-dsbt-ignore="translation"` / `span.dsbt-translation`）与已处理块；
- 跳过已经是目标语言的文本（语言检测），但保留中英混合的短小 UI 标签；
- 语义块优先（`p`、标题、`li`、`td`、`legend`、`role=heading` 等）；无合适语义块时优先交互控件（`button`、`a`、`label`、`role=button|link|checkbox|radio|switch|menuitem|tab`）；
- 译文紧跟原句或控件插入（`unit.anchor` 定位），而不是全部堆到容器末尾；
- 为每个译文 `<span class="dsbt-translation" data-dsbt-ignore="translation">` 设 `all: initial !important` 后用 kebab-case 内联样式隔离站点 CSS；导航/侧栏/按钮等使用紧凑样式（`data-dsbt-compact="1"`）；
- MathJax v2：识别 `script[type="math/tex"]`，先替换为 `⟦MATH_xxxxxxxx⟧` 占位符，Prompt 要求保留；渲染译文时用相邻 `.MathJax_SVG` 克隆回填（移除重复 id/tabindex，aria-hidden）；
- 动态内容：MutationObserver 监听 `childList`；翻译完成后新增的可见文本在防抖后进入增量翻译。

## 6. 模型协议

- 官方默认：`POST https://api.deepseek.com/chat/completions`，`Authorization: Bearer <Key>`；
- 官方地址发送 `thinking: {type:"disabled"}`、`response_format: {type:"json_object"}`、`stream:false`、`temperature:0.2`；
- 兼容网关（非 `api.deepseek.com`）：不发送 DeepSeek 专用 `thinking`；如果 JSON Output 不被支持，自动退回不带 `response_format` 的一次重试；
- 请求体构造、JSON 容错解析、批次上限与缓存键都在 `shared.js` 中并受单元测试保护；
- `baseUrl` 必须是 HTTPS；仅 `localhost` / `127.0.0.1` / `::1` 允许 HTTP 方便本地网关；
- 模型 ID 默认 `deepseek-flash`（官方当前对应 DeepSeek-V4.1-Flash-1214）；兼容网关可填 `deepseek-v41-flash` 等实际 ID。

## 7. 安全与隐私边界

详见 [PRIVACY.md](../PRIVACY.md) 与 [SECURITY.md](../SECURITY.md)。要点：

- API Key 只存 `storage.local` 且 `TRUSTED_CONTEXTS`；只有 background 发起请求；
- 内容脚本不读取 `input` 值、不提交表单、不读取 Cookie；
- 无遥测与远程代码；
- `DSBT_SAVE_SETTINGS` / `DSBT_CLEAR_CACHE` 等敏感消息在 background 内校验发送者必须是扩展可信页面；
- 多 frame 的 `DSBT_RELAY_FRAMES` 只接受 `sender.frameId === 0` 的顶层请求。

## 8. 测试与发布

- 单元测试：`node tests/shared.test.mjs`（16 项，无第三方依赖）。
- E2E：`node tests/e2e.mjs`，Windows + 远程调试 Edge；本地模拟 OpenAI 兼容 API；夹具覆盖文章页、Canvas 风格测验页与邮件 iframe；测试前快照并在结束时恢复设置，仅清理会话缓存与测试标签。
- 发布：`python scripts/build_release.py` 生成 `dist/deepseek-bilingual-translator-v{version}.zip` 与 `SHA256SUMS.txt`；`node scripts/validate-manifest.mjs` 检查清单、包版本、资源与哈希。
- CI：`.github/workflows/ci.yml` 在 Node 20/22 上跑单元测试、清单校验与语法检查，并构建 zip artifact。
