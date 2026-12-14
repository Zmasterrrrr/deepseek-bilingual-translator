# Changelog

## 1.2.0 — 2026-12-15

### Added

- 邮件正文/iframe 翻译：manifest 设置 `all_frames: true` 与 `match_about_blank: true`，支持 Zimbra 等把邮件正文写在 `about:blank` iframe 里的页面。
- 顶层内容脚本通过后台 `DSBT_RELAY_FRAMES` 协调：后台 `ensureAllFramesContent` 用 `scripting.insertCSS/executeScript({ allFrames: true })` 补注入所有 frame，再广播 `DSBT_FRAME_COMMAND`（start/restore）。
- 面板状态查询、探测与控制消息固定发到 `frameId: 0`；右键翻译所选文字按 `contextMenus` 的 `info.frameId` 定向到 iframe。
- iframe 被 `document.open()/write()` 重写后，可重新创建 Shadow UI；划词监听改挂 window 级，切邮件后仍可使用。
- 新增 `tests/fixtures/mail-like.html` 与端到端回归：顶层 9 单元 + 邮件正文 4 段（13/13），第二封邮件正文 2/2，还原后全部清除；新增 `docs/screenshots/mail-like-bilingual.png`。
- 完善开源项目结构：补充架构文档、隐私说明、安全策略、贡献指南、行为准则、Issue/PR 模板与 GitHub Actions CI。
- 设置页页脚版本号改为从 `chrome.runtime.getManifest().version` 动态读取，不再硬编码旧版本。

### Changed

- 端到端测试先快照原设置，结束后原样恢复，并仅清理测试会话缓存。
- `package.json` 增加 license / repository / homepage / bugs 元数据与 validate / build 脚本。

## 1.1.0 — 2026-12-14

### Fixed

- 整页翻译不再跳过 `nav`、`header`、`footer`、`form`，并允许 `button`、链接、`label` 等交互控件内的可见文本参与翻译，覆盖页面导航、面包屑、侧边栏、页脚、测验题目/选项与提交按钮。
- 文本单元改为按语义块或交互控件定位，译文紧跟对应原句/控件插入，避免把多个 UI 文本合并或堆到大容器末尾。
- 新增 `.screenreader-only`、`.sr-only`、`.visually-hidden`、1×1 隐藏文本、离屏跳转链接的过滤，不再把隐藏的“Answered / Flag question”等可访问性文本译出来。
- 支持 Canvas 常见的 MathJax v2 公式：从 `script[type="math/tex"]` 生成并保留占位符，译文渲染时嵌入原 `.MathJax_SVG` 渲染克隆。
- 修复内联样式属性名为 camelCase 导致字号/行高/粗细等未生效的问题；译文现在使用 kebab-case 样式名。
- 每个译文元素添加 `all: initial !important` 隔离站点 CSS（例如 `.logo span` 的背景、宽高）。

### Tests

- 单元测试 16 / 16 通过（新增 Prompt 占位符约束断言）。
- Edge 端到端回归通过：文章页 26 个翻译单元、Canvas 风格页 44 个单元、MathJax 3 / 3 个公式、运行时异常 0。
- 新增 `tests/fixtures/canvas-like.html`、`docs/screenshots/canvas-like-bilingual.png` 与 `tests/e2e.mjs` 覆盖部分。

## 1.0.0 — 2026-12-14

- 首个版本：整页双语对照、划词翻译、快速翻译、动态内容观察、14 种目标语言、设置页连接测试、本地会话缓存、右键菜单与快捷键。
