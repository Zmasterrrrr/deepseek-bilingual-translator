# 安全策略

## 支持的版本

| 版本 | 是否接收安全修复 |
| --- | --- |
| 1.2.x | ✅ |
| 1.1.x 及更早 | ❌ 请升级到 1.2.x |

## 报告漏洞

**请不要在公开 issue 中披露安全漏洞、API Key、Cookie 或邮件正文。**

优先使用 GitHub 的私密漏洞报告：

<https://github.com/Zmasterrrrr/deepseek-bilingual-translator/security/advisories/new>

如果该入口不可用，可先提交一个只写「需要私下报告安全问题」的 issue，不要附利用细节。

报告时请尽量包含：

- 受影响的版本与浏览器/操作系统；
- 问题类型与影响（例如 API Key 泄露、任意站点脚本执行、权限越界）；
- 最小复现步骤或 PoC（不要使用真实凭据与真实邮箱内容）；
- 如果发现 Key 已暴露，请先到 DeepSeek 开放平台吊销并轮换 Key，再报告。

## 安全模型

- **API Key 仅在本机**：保存于 `chrome.storage.local`，并设置 `setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" })`；网页与内容脚本无法直接读取。Key 只由后台 Service Worker 发往用户在设置中配置的 API 地址。
- **文本发送边界**：整页翻译只发送提取出的可见文本；划词与快速翻译只发送用户选中或输入的文本。作者不运营中转服务器，也不收集遥测。
- **无远程代码**：所有 JS/CSS/图标随扩展打包；不加载远程脚本，不使用 `eval`。
- **输入隔离**：内容脚本不读取 `input`/`textarea` 的值，不点击、不提交页面表单；译文以 Shadow DOM UI 和带标记的节点呈现。
- **权限最小化**：`storage`、`contextMenus`、`scripting`、`<all_urls>` 主机权限；`<all_urls>` 用于用户选择分享的普通网页以及连接用户自己配置的 API。

## 已知边界

- 浏览器扩展运行在浏览器进程与用户配置文件之内；已攻陷的浏览器、恶意扩展、泄露的 API Key、操作系统级恶意软件不在防护范围。
- 用户主动把敏感文本送去翻译时，文本会按所选 API 提供方的条款被处理；请阅读 [PRIVACY.md](PRIVACY.md) 并避免发送无权分享的内容。
- 我们无法控制第三方 API 网关的隐私与安全实践。

## 处理流程

维护者会尽快确认收到报告，评估影响并准备修复与版本说明；在修复发布前，请暂时不要公开披露漏洞细节。
