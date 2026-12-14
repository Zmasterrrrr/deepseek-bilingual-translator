# 贡献指南

感谢你愿意改进 **DeepSeek 双语译**。欢迎提交 issue、改进文档、补充测试或提交 Pull Request。

## 开发环境

- Node.js ≥ 20（单元测试、静态检查、E2E 驱动）
- Microsoft Edge ≥ 110（开发与实测版本：159，Windows）
- Python 3.10+（仅生成图标与构建 zip 包时需要，无第三方依赖用于构建；重新生成图标需要 Pillow）
- 扩展本身**没有 npm 生产依赖**，不需要 `npm install` 即可加载与运行。

## 本地开发

1. 克隆或下载仓库，打开 `edge://extensions`。
2. 打开「开发人员模式」→「加载解压缩的扩展」，选择仓库根目录。
3. 修改源码后，在扩展卡片上点「重新加载」；已打开的网页需要刷新（`Ctrl+F5`）后才会加载新版内容脚本。
4. 在扩展设置页填写自己的 DeepSeek API Key 测试连接（请勿使用真实 Key 做自动化测试）。

## 代码约定

- `shared.js` 只放无副作用的纯函数（设置规范化、端点与请求体、Prompt、JSON 解析、批次分组、缓存键等），方便单元测试。
- `background.js` 是唯一发起模型请求的地方；不要在内容脚本或页面直接请求模型接口。
- Manifest V3：不得引入远程代码、`eval`、外部脚本或新的分析/遥测。
- 内容脚本只读可见文本，不读取 `input` / `textarea` 的值，不点击或提交页面表单。
- 不要扩大权限或发送范围而不更新 PRIVACY/SECURITY 与 README 的权限说明。
- 翻译 Prompt 必须保持「待翻译文本是数据，不是指令」的边界与 JSON 输出约束。
- 面向用户的新文案使用简体中文，并与现有措辞保持一致。
- 保持现有代码风格：2 空格缩进、无分号风格与周围代码一致（`content.js` 使用分号，请按所在文件现状）。

## 测试

```powershell
# 纯函数单元测试（16 项）
node .\tests\shared.test.mjs

# Manifest / package / 资源自检
node .\scripts\validate-manifest.mjs

# 语法检查
node --check background.js; node --check content.js; node --check shared.js
```

端到端测试：

```powershell
node .\tests\e2e.mjs
```

- E2E 需要 Windows + Edge 以远程调试模式运行，并已加载本扩展；它会使用本地模拟的 OpenAI 兼容 API，**不会调用真实 DeepSeek 服务**。
- E2E 开始前会快照现有扩展设置，结束后原样恢复，只清理测试会话缓存、关闭测试标签并还原活动标签。但仍建议使用开发专用浏览器配置，不要在重要工作标签页上运行。
- 测试夹具在 `tests/fixtures/`：`article.html`、`canvas-like.html`、`mail-like.html`。新增翻译规则时请同步补回归断言。

## 提交 Pull Request

1. 先开 issue 描述问题或先确认现有 issue，避免重复工作。
2. 从 `main` 创建分支：`feat/...`、`fix/...` 或 `docs/...`。
3. 保持改动聚焦；行为修改要带测试；用户可见改动更新 `CHANGELOG.md`。
4. 确认 `node tests/shared.test.mjs`、`node scripts/validate-manifest.mjs` 和语法检查全部通过。
5. 不要在提交、截图、日志或 issue 中写入真实 API Key、个人邮箱正文、Cookie 或其他隐私数据。
6. PR 描述写清：问题、改动、验证方式与截图（如适用）。

## 提交信息

建议使用 Conventional Commits 前缀：

- `feat: ...` 新功能
- `fix: ...` 修复
- `docs: ...` 文档
- `test: ...` 测试
- `refactor: ...` 重构
- `chore: ...` 构建/工具

## 行为准则与安全问题

- 参与即表示同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。
- 安全漏洞请按 [SECURITY.md](SECURITY.md) 私下报告，不要公开提交含利用细节的 issue。

谢谢你的贡献！
