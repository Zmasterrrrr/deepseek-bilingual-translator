# 测试报告（v1.2.0）

- 日期：2026-12-15
- 浏览器：Microsoft Edge 159.0.4402.55（Windows）
- 运行时：Node.js v24.21.0
- 扩展版本：**1.2.0**
- 加载方式：Edge 扩展管理页「加载解压缩的扩展」；回归测试使用本地模拟的 OpenAI 兼容接口
- 回归夹具：[article.html](../tests/fixtures/article.html)（双语文章）、[canvas-like.html](../tests/fixtures/canvas-like.html)（按真实 Canvas 页面 DOM 结构复刻的测验页）、[mail-like.html](../tests/fixtures/mail-like.html)（按真实 Zimbra 页面结构复刻的邮件页）

## 结论

| 检查项 | 结果 |
| --- | --- |
| 共享模块单元测试 | 16 / 16 通过 |
| Edge 端到端主流程（文章页 + 弹出面板 + 划词 + 动态内容 + 错误处理） | 通过 |
| Edge 端到端扩展覆盖（Canvas 风格：导航、按钮、表单、右侧栏、MathJax 公式） | 通过 |
| 画布页翻译单元 | 44 / 44；其中全局导航 9、课程导航 11、面包屑 2、主体 15、右侧栏 7 |
| 邮件 iframe 翻译（v1.2.0） | 顶层 9 / 9 + 邮件正文 iframe 4 / 4；第二封邮件正文 2 / 2；还原后均为 0 |
| Canvas 夹具 MathJax 公式回填 | 3 / 3 个公式克隆进译文，原文 3 个公式原样保留 |
| 运行时未捕获异常（Runtime.exceptionThrown） | 0 |
| 测试后设置、缓存、标签清理 | 通过：测试前设置快照原样恢复（含已有的本机 API Key，不输出）、会话缓存清除、测试标签关闭、原活动标签恢复 |

> 端到端测试使用本地模拟的 OpenAI 兼容 API 与测试 Key，没有调用真实 DeepSeek API，也没有产生真实 API 费用。官方 DeepSeek 协议细节来自官方文档，并由请求体单元测试固定。真实 API 连通性请在设置页填写自己的 Key 后点击「测试连接」验证。
>
> 为设计 1.1.0 的覆盖规则，开发时用只读 DevTools 检查了真实 Canvas 页面的 DOM（导航 ul#section-tabs、全局导航按钮、form#submit_quiz_form、span.screenreader-only、.MathJax_SVG 与 script[type=math/tex] 等结构），再在离线复刻夹具上跑自动化回归；没有向测验提交答案或写入课程内容。

## 1.2.0 变更对应的验证：邮件正文 iframe

- 2026-12-15 对真实 SJTU 邮箱（Zimbra Webmail）页面做了只读 DevTools DOM 检查：邮件正文位于一个 `src="about:blank"` 的 iframe 中，正文由脚本写入。检查时顶层已有 v1.1.0 注入的 `#dsbt-extension-root`，但 iframe 内 `hasRoot=false`、`translations=0`。**iframe 没有被注入内容脚本，是邮件正文整段未翻译的直接原因。**
- v1.2.0 清单启用 `all_frames: true` 与 `match_about_blank: true`。顶层内容脚本协调整页动作，后台 `DSBT_RELAY_FRAMES` 先 `scripting.insertCSS/executeScript({ allFrames: true })` 补注入，再广播 `DSBT_FRAME_COMMAND`；弹出面板/状态查询固定 `frameId: 0`，iframe 内右键划词用 `info.frameId` 定向。
- 邮件夹具回归（本地静态页 + 本地模拟 API，不访问真实邮箱服务）：
  - 顶层 9 个单元：Mailbox、Compose、Inbox、Sent、Drafts、主题、发件人、Reply、Forward，全部翻译（9/9）。
  - about:blank iframe 内 4 段正文“Hi everyone / Please submit... / Please make sure... / Best regards...”全部翻译（4/4），iframe 中存在自己的 `#dsbt-extension-root`；总译文数 13，原英文保留。
  - 检查到 iframe 译文包含「大家好：」「请在 12 月 12 日（星期六）上午 10:00 前…」「请务必上传将用于研讨会展示的最终版本。」「此致，\nENGR1000J 第 3 教学团队」。
  - 通过 `document.open()/write()/close()` 把同一个 iframe 换成第二封邮件：自动 load 中继没有触发（autoMailTranslated=false）；随后从顶层重新发送 `DSBT_START_PAGE_TRANSLATION`（即用户点「重新翻译」）后，iframe 2/2 段翻译成功、顶层也重新完成，证明「换邮件后再点一次重新翻译」的路径有效。
  - 顶层 `DSBT_RESTORE_PAGE` 后，顶层与 iframe 的 `span.dsbt-translation` 均为 0，确认 restore 广播覆盖子 frame。
  - 截图：`docs/screenshots/mail-like-bilingual.png`。
- 说明：自动 load 中继未在 about:blank 复写场景中触发，因此不宣称“切换邮件后自动翻译”；应以点击一次「重新翻译」为准，README 已写明。

## 1.1.0 变更对应的验证

### 1. 更多英文可见文本进入翻译

- 移除了 nav、header、footer、form 整体跳过规则，移除了 button、[role=button] 整体跳过规则。
- 文章页翻译单元从 v1.0.0 的 19 个提升到 **26 个**：
  - 站点标题链接、3 个导航链接、Subscribe 按钮、分类页脚、站点页脚全部得到译文（导航 3、页脚 2）
  - 中文段落仍被语言检测跳过；行内 code 仍未误译
  - 3 个批次，段数分布 [12, 12, 2]；页面进度/还原断言全部通过
- Canvas 风格页：
  - #menu > li 下 9 个全局导航标签（Account / Dashboard / Courses / Groups / Calendar / Inbox / History / Help / Minimize global navigation）全部翻译，译文紧凑显示在图标标签下方
  - 课程导航的 11 个英文链接全部翻译；原有的「电子教参知识库」中文链接没有被误译
  - 面包屑、页面标题、Quiz Instructions 标题与说明、题目名、分值、说明正文、True/False 选项、提交按钮、右侧栏 Question 列表、Time Running、Hide Time、Attempt due、倒计时全部翻译
  - 单元定位改为“语义块/交互控件（按钮/链接/label）优先”，译文紧跟对应原句或控件插入，而非堆到大容器末尾（测试验证 Question 1 -> 第 1 题 紧跟原题名）

### 2. 隐藏的可访问性文本不再泄露进译文

- 在真实 Canvas DOM 中，右侧题目列表同时有可见的 Question 1 与 1×1 的 span.screenreader-only “Answered”；v1.0.0 会把后者也当正文翻译（导致“已回答 第1题”重复出现）。
- v1.1.0 的跳过规则新增 .screenreader-only、.sr-only、.visually-hidden，并过滤 1×1 或离屏（如 left:-10000px 的 Skip To Content）文本。
- Canvas 风格夹具校验结果：
  - screenreader-only 元素自身没有被标记 data-dsbt-translated、也没有译文子元素
  - 译文文本中不出现 Answered / Haven't Answered / Flag question
  - Skip To Content 跳转链接未被翻译
  - 44 个译文块中不包含隐藏文本译文

### 3. MathJax v2 公式保留

- 真实 Canvas 的题目文本为：纯文本 + .MathJax_SVG 渲染块 + 紧邻的 script[type="math/tex"] 元素（TeX 源码，如 f:\mathbb{R}\to\mathbb{R}）。
- 新提取器将每个 TeX 脚本转为稳定的 ⟦MATH_xxxxxxxx⟧ 占位符，随句子一起发往模型，并在 Prompt 中要求原样保留；译文渲染时把占位符替换为原 .MathJax_SVG 的克隆节点。
- Canvas 风格夹具结果：
  - 原题文本仍有 3 个 .MathJax_SVG；译文里嵌入 3 个克隆（移除重复 id/tabindex，设置 aria-hidden="true"）
  - 译文实际文本：如果函数 f : ℝ → ℝ 是单射，那么 f−1(x) = 1 / f(x) 对所有 x ∈ ℝ 都连续。
  - 译文不含遗留 MATH_ 占位符或【自动译文】兜底文案

### 4. 排版/样式问题修复

- 修复 style.setProperty('fontSize', ...) 等 camelCase 属性名导致字号、行高、字体粗细等内联样式不生效的问题：现在统一转换为 kebab-case。
- 为每个注入的译文设置 all: initial !important 后再应用完整内联样式，防止站点 CSS（如 .logo span { background: ...; height: ... }）污染译文。
- 紧凑样式实测：Canvas 课程导航译文计算字号 **11px**（原侧栏标签 12.5px），display 为 block，左侧强调线有效；data-dsbt-compact="1" 的紧凑译文共 **30** 个。
- 译文内联样式验证：display:block、font-size:11px !important、line-height:15px !important、text-decoration:none、all:initial 均生效。

## 测试计数

- API 请求总计：**18**
  - 3 次连接测试（官方 deepseek-flash、兼容模型 deepseek-v41-flash、截图前复测）
  - 1 次快速翻译首次请求；第二次同文本命中会话缓存，未发请求
  - 文章页 3 个批量（[12, 12, 2]）
  - 动态新增段落 1 个批量（1 段）
  - 划词（清空缓存后）1 次独立 selection 请求
  - 无效 Key 错误处理：2 个并发 401 请求（第三批在错误后中止）
  - Canvas 风格页 4 个批量（44 段）
  - 邮件夹具：顶层 9 段 1 个批量、iframe 4 段 1 个批量；第二封邮件正文 2 段 1 个批量（顶层再次翻译全部命中缓存，无额外请求）
- 运行时未捕获异常：0
- 截图（docs/screenshots/）：
  - options-full.png
  - popup-quick.png、popup-page.png
  - page-bilingual.png、selection-translate.png
  - canvas-like-bilingual.png
  - mail-like-bilingual.png（v1.2.0 新增）

## 回归覆盖的其他既有功能

- 设置页连接测试：官方 deepseek-flash 与兼容 deepseek-v41-flash 都成功；错误 Key 进入「已中断 / 翻译未完成」状态并显示「API Key 无效或已过期，请在扩展设置中检查。」
- 快速翻译「Reading opens a window to the world.」→「阅读为世界打开一扇窗。」；元信息含模型名、耗时、源语言；再次点击命中缓存
- 页面进度、已双语状态、重新翻译/还原原文按钮、逐段插入后的 h1 原文保留
- 动态 MutationObserver：新增一段英文后自动补充翻译，状态回到已双语
- 划词：悬浮按钮、原文/译文卡片、检测语言、复制按钮、关闭；清空缓存后本次为新鲜 selection 请求
- 还原原文：移除所有 span.dsbt-translation 与 data-dsbt-translated，h1.textContent 恢复为原英文
- 所有自动化结束后：测试脚本把测试前的扩展设置快照原样恢复（含已有的本机 API Key，值不输出、不写入文档）；会话缓存清除、测试标签关闭、原活动标签恢复。

## 环境限制（未验证）

- **真实 DeepSeek 线上 API**：回归测试使用本地模拟的 OpenAI 兼容接口与测试 Key，没有调用真实 DeepSeek API 或产生真实费用；官方协议与请求体由单元测试固定。真实邮箱页仅做了只读 DOM 检查，没有在真实邮件正文上发起模型调用。
- **Edge 原生工具栏弹出流程**：自动化以独立标签打开 popup/popup.html?targetTabId=... 验证同一份弹出面板代码；原生右键菜单与键盘快捷键没有在自动化中点击（与弹出面板复用同一后台消息处理逻辑）。
- **其他网站的实际排版**：站点差异很大，译文采用保守的行内样式和 all:initial 隔离，但极窄/固定高度容器可能仍产生轻微布局变化；可在设置中关闭划词按钮，或使用还原原文。
- **跨浏览器**：仅实测 Edge 159；Manifest V3 实现一般兼容新版 Chromium。

## 运行方式

~~~powershell
node .\tests\shared.test.mjs
node .\scripts\validate-manifest.mjs
node .\tests\e2e.mjs
~~~

tests/e2e.mjs 需要 Edge 以远程调试模式运行（用户数据目录含 DevToolsActivePort）；脚本使用本地模拟 API、从当前目录 Extensions.loadUnpacked 重载扩展；开始前快照并在结束后原样恢复原有扩展设置，仅清理测试会话缓存并关闭测试标签。

## 测试设置保护

自动化会在开始前快照 `chrome.storage.local` 中原有的设置，结束时原样恢复（包括已有 API Key，不输出、不落盘）；仅清理测试产生的会话缓存，关闭测试标签并恢复原来活动的标签。若未成功取得快照，脚本不会覆盖本地设置，避免误清用户 Key。
