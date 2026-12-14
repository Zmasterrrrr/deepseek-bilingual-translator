from pathlib import Path
import hashlib
import json
import zipfile

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
DIST.mkdir(exist_ok=True)
VERSION = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))["version"]
ZIP_PATH = DIST / f"deepseek-bilingual-translator-v{VERSION}.zip"
INSTALL = "DeepSeek 双语译 1.2.0 — 快速安装\n================================\n\n1. 将本文件夹放到一个不会被移动或删除的位置。\n2. 在 Edge 地址栏打开 edge://extensions\n3. 打开左下角「开发人员模式」。\n4. 点击「加载解压缩的扩展」，选择本文件夹（其中包含 manifest.json）。\n5. 在工具栏打开「DeepSeek 双语译」→ 右上角齿轮进入设置。\n6. 在 DeepSeek 开放平台创建 API Key，粘贴到「DeepSeek API Key」。\n7. 点击「测试连接」，看到成功提示后点击「保存设置」。\n\n模型 ID 说明\n------------\nDeepSeek 官方 API 的 V4.1 Flash 模型 ID 是 deepseek-flash（不是 deepseek-v41-flash）。\n默认地址 https://api.deepseek.com 与模型 deepseek-flash 已配好，通常只需要填写 API Key。\n如果你的兼容网关提供 deepseek-v41-flash 模型，可在设置中改「API 地址」和「模型 ID」，插件会原样发送该 ID。\n\n常用快捷键\n----------\nAlt+Shift+D  打开 DeepSeek 双语译面板\nAlt+Shift+T  翻译 / 还原当前网页\nAlt+Shift+S  翻译当前选中的文字\n可在 edge://extensions/shortcuts 中自定义。\n\n隐私\n----\nAPI Key 仅保存在本机 Edge 扩展本地存储中；不会同步、不会上传到插件作者的服务器。\n只有您主动翻译的文本会发送到您在设置中填写的 API 地址。\n译文缓存只保留在当前浏览器会话中。\n\n完整说明与截图见压缩包内的 README.md 和 docs/。\n"

runtime = [
    "manifest.json", "background.js", "content.js", "content.css", "shared.js",
    "popup/popup.html", "popup/popup.css", "popup/popup.js",
    "options/options.html", "options/options.css", "options/options.js",
    "icons/icon16.png", "icons/icon32.png", "icons/icon48.png", "icons/icon128.png",
]
extras = [
    "README.md", "CHANGELOG.md", "LICENSE", "package.json",
    "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "SECURITY.md", "PRIVACY.md",
    "docs/ARCHITECTURE.md", "docs/TEST_REPORT.md",
]
screens = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "docs" / "screenshots").glob("*.png"))
files = runtime + extras + screens

for rel in files:
    if not (ROOT / rel).is_file():
        raise SystemExit("missing release file: " + rel)

with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for rel in files:
        archive.write(ROOT / rel, "deepseek-bilingual-translator/" + rel)
    archive.writestr("deepseek-bilingual-translator/INSTALL.txt", INSTALL)

digest = hashlib.sha256(ZIP_PATH.read_bytes()).hexdigest()
(DIST / "SHA256SUMS.txt").write_text(digest + "  " + ZIP_PATH.name + "\n", encoding="utf-8")
print("built", ZIP_PATH)
print("size", ZIP_PATH.stat().st_size)
print("sha256", digest)
print("entries", len(files) + 1)
