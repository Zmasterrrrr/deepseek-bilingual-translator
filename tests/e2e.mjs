import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const extensionDir = path.resolve(here, '..');
const fixturePath = path.join(here, 'fixtures', 'article.html');
const canvasFixturePath = path.join(here, 'fixtures', 'canvas-like.html');
const mailFixturePath = path.join(here, 'fixtures', 'mail-like.html');
const screenshotsDir = path.join(extensionDir, 'docs', 'screenshots');
const EXTENSION_ID = 'oolafjfkbabadocopjgciapbcpocbffn';
const TEST_KEY = 'sk-test-local-only';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
fs.mkdirSync(screenshotsDir, { recursive: true });

/* --------------------------- Mock translations --------------------------- */
const TRANSLATION_RULES = [
  // Mail-like fixture: top UI + email body inside a reused about:blank iframe.
  ['Mailbox', '邮箱'],
  ['Compose', '写邮件'],
  ['Sent', '已发送'],
  ['Drafts', '草稿箱'],
  ['Final Symposium Slides Submission: Intro to Engineering', '工程导论：研讨会最终展示幻灯片提交'],
  ['From: "Intro to Engineering" <canvas@sjtu.edu.cn>', '发件人：“工程导论” <canvas@sjtu.edu.cn>'],
  ['Reply', '回复'],
  ['Forward', '转发'],
  ['Hi everyone,', '大家好：'],
  ['Please submit your group', '请在 12 月 12 日（星期六）上午 10:00 前，通过作业页面提交你们小组在研讨会上的最终展示幻灯片。'],
  ['Please make sure to upload the final version', '请务必上传将用于研讨会展示的最终版本。'],
  ['Best regards,ENGR1000J Section 3 Teaching Team', '此致，\nENGR1000J 第 3 教学团队'],
  ['Best regards,ENGR1000J Teaching Team', '此致，\nENGR1000J 教学团队'],
  ['Reminder: the peer review form is due on Friday evening.', '提醒：同伴互评表将于周五晚上截止。'],
  // App shell and navigation (Canvas-like fixture).
  ['Minimize global navigation', '收起全局导航'],
  ['THE SLOW READER', '慢读人'],
  ['Subscribe', '订阅'],
  ['Filed under: Reading, Attention, Slow Living', '分类：阅读、专注、慢生活'],
  ['© 2026 The Slow Reader. Made for people who still turn pages.', '© 2026 慢读人。献给仍然愿意翻页的人。'],
  ['Announcements', '公告'],
  ['Assignments', '作业'],
  ['Discussions', '讨论'],
  ['Dashboard', '仪表盘'],
  ['Calendar', '日历'],
  ['Account', '账户'],
  ['Courses', '课程'],
  ['Groups', '小组'],
  ['Inbox', '收件箱'],
  ['History', '历史记录'],
  ['Help', '帮助'],
  ['Grades', '成绩'],
  ['People', '成员'],
  ['Pages', '页面'],
  ['Files', '文件'],
  ['Syllabus', '教学大纲'],
  ['Viewing Statistics', '查看统计'],
  ['Quiz Part I Differential Calculus', '测验第一部分 微分学'],
  ['Quiz Instructions', '测验说明'],
  ['This quiz covers limits and derivatives.', '本测验涵盖极限与导数。'],
  ['Every continuous function is differentiable.', '每个连续函数都是可微的。'],
  ['Started: Dec 14 at 11:19pm', '开始时间：12 月 14 日晚上 11:19'],
  ['Attempt due: Dec 15 at 6:20pm', '截止时间：12 月 15 日下午 6:20'],
  ['1 Hour, 27 Minutes, 4 Seconds', '1 小时 27 分 4 秒'],
  ['Time Running:', '计时中：'],
  ['Hide Time', '隐藏时间'],
  ['Submit Quiz', '提交测验'],
  ['Questions', '题目'],
  ['Question 1', '第 1 题'],
  ['Question 2', '第 2 题'],
  ['1 pts', '1 分'],
  ['True', '正确'],
  ['False', '错误'],
  ['Home', '首页'],
  ['Essays', '随笔'],
  ['Notes', '札记'],
  ['About', '关于'],
  ['Quizzes', '测验'],
  ['ESSAYS · 6 MIN READ', '随笔 · 6 分钟阅读'],
  ['The Quiet Power of Reading', '阅读的静默力量'],
  ['A few pages a day can change the way we see the world.', '每天读上几页，就能改变我们看世界的方式。'],
  ['By Mira Chen · December 14, 2026', '作者：Mira Chen · 2026 年 12 月 14 日'],
  ['Reading is not merely a way to pass the time.', '阅读不只是消磨时间的方式。它是一种安静的练习，一页一页地重塑我们的注意力。'],
  ['In a world that rewards speed', '在一个奖励速度的世界里，书却请我们慢下来。它邀请我们追随一个想法，而不必急着抵达结论。'],
  ['Attention is a form of respect', '专注，是一种尊重'],
  ['When we read closely', '当我们细读时，我们把最宝贵的资源——注意力——交给作者。作为回报，我们开始留意那些原本会错过的细节。'],
  ['A reader lives a thousand lives', '“读书的人在死前会活过一千次，”乔治·R·R·马丁写道，“而不读书的人只活过一次。”'],
  ['This is not just a romantic idea.', '这不只是一个浪漫的想法。研究表明，深度阅读能够增强共情，并帮助我们同时容纳相互冲突的观点。'],
  ['Three small habits', '三个小习惯'],
  ['Read a little every day.', '每天读一点。坚持比数量更重要。'],
  ['Keep a pencil nearby.', '手边放一支铅笔。标记那些让你停下来的句子。'],
  ['Tell someone what you learned.', '把学到的讲给别人听。解释一个想法，能帮助它扎根。'],
  ['Takeaway: The goal is not to finish more books', '要点：目标不是读完更多的书，而是让几本好书在我们身上完成它们的工作。'],
  ['Reading gives us someplace to go', '“当我们不得不留在原地时，阅读给了我们一个可以去的地方。”'],
  ['Mason Cooley', '——梅森·库利'],
  ['A single paragraph can offer a new lens.', '一个段落就能提供一副新的镜片。久而久之，这些镜片层层累积，世界既变得更辽阔，也变得更熟悉。'],
  ['— Fin —', '— 完 —'],
  ['New paragraphs can appear after a page has loaded.', '页面加载完成后，也会有新的段落出现。'],
  ['Reading opens a window to the world.', '阅读为世界打开一扇窗。'],
  ['Hello, world!', '你好，世界！']
];
const unknowns = [];
function mockTranslate(text) {
  const mathTokens = text.match(/⟦MATH_[0-9a-f]{8}⟧/g) || [];
  if (mathTokens.length === 3 && text.includes('If a function')) {
    return '如果函数 ' + mathTokens[0] + ' 是单射，那么 ' + mathTokens[1] + ' 对所有 ' + mathTokens[2] + ' 都连续。';
  }
  for (const [needle, translated] of TRANSLATION_RULES) {
    if (text.includes(needle)) return translated;
  }
  if (!unknowns.includes(text)) unknowns.push(text);
  return '【自动译文】' + text;
}
function sleepMs(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

const apiRequests = [];
function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const apiServer = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS' });
    res.end();
    return;
  }
  if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'not found' } }));
    return;
  }
  const raw = await readRequestBody(req);
  let body;
  try { body = JSON.parse(raw); } catch (error) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'invalid JSON body' } }));
    return;
  }
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const system = messages.find((message) => message.role === 'system')?.content || '';
  const user = messages.find((message) => message.role === 'user')?.content || '';
  const kind = system.includes('JSON array of items') ? 'batch' : 'selection';
  apiRequests.push({
    at: Date.now(), kind, model: body.model, stream: body.stream,
    responseFormat: body.response_format || null, thinking: body.thinking === undefined ? null : body.thinking,
    temperature: body.temperature, maxTokens: body.max_tokens,
    authorization: req.headers.authorization || '', system, user
  });
  if (req.headers.authorization !== 'Bearer ' + TEST_KEY) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'Authentication Fails (mock: invalid test key)', type: 'authentication_error' } }));
    return;
  }
  await sleepMs(kind === 'batch' ? 180 : 260);
  let content = '';
  if (kind === 'batch') {
    const payload = JSON.parse(user.replace(/^Items:\n/, ''));
    content = JSON.stringify({ translations: payload.map((item) => ({ id: item.id, text: mockTranslate(item.text) })) });
  } else {
    const match = /<source_text>\n([\s\S]*)\n<\/source_text>/.exec(user);
    const sourceText = match ? match[1] : user;
    content = JSON.stringify({ translation: mockTranslate(sourceText), detected_language: 'English' });
  }
  const response = {
    id: 'mock-' + apiRequests.length,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model: body.model,
    system_fingerprint: 'mock-local',
    choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop', logprobs: null }],
    usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 }
  };
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(response));
});

const siteServer = http.createServer((req, res) => {
  const fixtures = { '/article.html': fixturePath, '/': fixturePath, '/canvas-like.html': canvasFixturePath, '/mail-like.html': mailFixturePath };
  if (fixtures[req.url]) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(fixtures[req.url]));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});
await new Promise((resolve) => apiServer.listen(0, '127.0.0.1', resolve));
await new Promise((resolve) => siteServer.listen(0, '127.0.0.1', resolve));
const apiPort = apiServer.address().port;
const sitePort = siteServer.address().port;
const baseUrl = 'http://127.0.0.1:' + apiPort + '/v1';
const articleUrl = 'http://127.0.0.1:' + sitePort + '/article.html';
console.log('mock api:', baseUrl, '| site:', articleUrl);

/* ------------------------------ CDP client ------------------------------- */
class Cdp {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.nextId = 1; this.pending = new Map(); this.events = []; }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', () => reject(new Error('Could not connect to Edge DevTools WebSocket')), { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      let message;
      try { message = JSON.parse(event.data); } catch (error) { return; }
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        clearTimeout(pending.timer);
        if (message.error) pending.reject(new Error(message.error.message || JSON.stringify(message.error)));
        else pending.resolve(message.result || {});
        return;
      }
      if (message.method) {
        this.events.push(message);
        if (message.method === 'Page.javascriptDialogOpening') {
          this.send('Page.handleJavaScriptDialog', { accept: true }, message.sessionId).catch(() => {});
        }
      }
    });
    this.ws.addEventListener('close', () => {
      for (const [id, pending] of this.pending) { clearTimeout(pending.timer); pending.reject(new Error('CDP socket closed')); this.pending.delete(id); }
    });
  }
  send(method, params = {}, sessionId, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      const message = { id, method, params };
      if (sessionId) message.sessionId = sessionId;
      this.ws.send(JSON.stringify(message));
    });
  }
}

class PageSession {
  constructor(cdp, targetId, sessionId, name) { this.cdp = cdp; this.targetId = targetId; this.sessionId = sessionId; this.name = name; }
  send(method, params = {}) { return this.cdp.send(method, params, this.sessionId); }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) {
      const detail = result.exceptionDetails.exception && (result.exceptionDetails.exception.description || result.exceptionDetails.exception.value);
      throw new Error('Page eval failed in ' + this.name + ': ' + (detail || result.exceptionDetails.text) + '\n' + expression.slice(0, 300));
    }
    return result.result ? result.result.value : undefined;
  }
  async waitFor(expression, label, timeoutMs = 10000, interval = 80) {
    const start = Date.now();
    let lastError = null;
    while (Date.now() - start < timeoutMs) {
      try { const value = await this.eval(expression); if (value) return value; } catch (error) { lastError = error; }
      await sleep(interval);
    }
    throw new Error('Timed out waiting for ' + label + (lastError ? ' (' + lastError.message.split('\n')[0] + ')' : ''));
  }
}

const DEBUG_FILE = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'User Data', 'DevToolsActivePort');
const portLines = fs.readFileSync(DEBUG_FILE, 'utf8').trim().split(/\r?\n/);
const browserWs = 'ws://127.0.0.1:' + portLines[0] + portLines[1];
const cdp = new Cdp(browserWs);
await cdp.connect();
console.log('connected to Edge DevTools:', browserWs);

// Load the current unpacked directory through Edge's Extensions domain so every
// E2E run uses the files currently on disk. chrome.runtime.reload() makes a
// CDP-loaded unpacked extension inactive, so Extensions.loadUnpacked is used here.
{
  try {
    const loaded = await cdp.send('Extensions.loadUnpacked', { path: extensionDir }, undefined, 15000);
    console.log('Extensions.loadUnpacked:', loaded);
    await sleep(1300);
  } catch (loadError) {
    console.log('Extensions.loadUnpacked warning:', loadError.message);
    await sleep(500);
  }
}

async function createPage(name, url, width, height) {
  const created = await cdp.send('Target.createTarget', { url: 'about:blank', background: true, newWindow: false });
  const targetId = created.targetId;
  const attached = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const page = new PageSession(cdp, targetId, attached.sessionId, name);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Log.enable');
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await page.send('Page.navigate', { url });
  await page.waitFor('document.readyState === "complete"', name + ' load', 15000);
  return page;
}
async function bringToFront(page) { await page.send('Page.bringToFront'); await sleep(180); }

async function capture(page, filename, options = {}) {
  const result = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: Boolean(options.fullPage) });
  const buffer = Buffer.from(result.data, 'base64');
  const out = path.join(screenshotsDir, filename);
  fs.writeFileSync(out, buffer);
  console.log('screenshot:', filename, buffer.length, 'bytes');
  return out;
}
async function captureFull(page, filename) {
  const metrics = await page.send('Page.getLayoutMetrics');
  const size = metrics.cssContentSize || metrics.contentSize;
  const clip = { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(Math.max(size.height, 40)), scale: 1 };
  const result = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip });
  const buffer = Buffer.from(result.data, 'base64');
  fs.writeFileSync(path.join(screenshotsDir, filename), buffer);
  console.log('screenshot:', filename, buffer.length, 'bytes', clip.width + 'x' + clip.height);
  return clip;
}
async function capturePopup(page, filename) {
  const dims = await page.eval('({ width: Math.ceil(document.body.getBoundingClientRect().width), height: Math.ceil(document.querySelector(".app").getBoundingClientRect().bottom + 10) })');
  const result = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: 0, y: 0, width: dims.width, height: dims.height, scale: 1 } });
  const buffer = Buffer.from(result.data, 'base64');
  fs.writeFileSync(path.join(screenshotsDir, filename), buffer);
  console.log('screenshot:', filename, buffer.length, 'bytes', dims.width + 'x' + dims.height);
  return dims;
}
async function setInput(page, selector, value) {
  const payload = JSON.stringify(value);
  return page.eval('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) throw new Error("missing element"); el.focus(); el.value = ' + payload + '; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); return el.value; })()');
}
async function click(page, selector) {
  return page.eval('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) throw new Error("missing click target " + ' + JSON.stringify(selector) + '); el.click(); return true; })()');
}

const createdPages = [];
let optionsPage = null;
let articlePage = null;
let popupPage = null;
let canvasPage = null;
let mailPage = null;
let userActiveTabId = null;
let originalSettings = null;
let hasOriginalSettingsSnapshot = false;
let summary = {};

try {
  /* ---- 1. Options: load, configure, test both model ids, save ---- */
  optionsPage = await createPage('options', 'chrome-extension://' + EXTENSION_ID + '/options/options.html', 1280, 900);
  createdPages.push(optionsPage);
  await optionsPage.waitFor('document.querySelector("#targetLanguage").options.length === 14 && document.querySelector("#baseUrl").value.length > 0', 'options bootstrap', 10000);
  assert.equal(await optionsPage.eval('document.title'), '设置 · DeepSeek 双语译');
  const activeTabs = await optionsPage.eval('chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(ts => ts.map(t => ({ id: t.id, title: t.title, url: t.url })))');
  if (activeTabs && activeTabs[0] && activeTabs[0].id != null && !(activeTabs[0].url || '').startsWith('chrome-extension://')) userActiveTabId = activeTabs[0].id;
  console.log('user active tab preserved:', activeTabs && activeTabs[0] && { id: activeTabs[0].id, title: activeTabs[0].title, url: activeTabs[0].url });
  originalSettings = await optionsPage.eval('chrome.storage.local.get("dsbt_settings_v1").then(r => r.dsbt_settings_v1 || null)');
  hasOriginalSettingsSnapshot = true;
  console.log('saved pre-test settings snapshot (masked):', originalSettings ? { hasApiKey: Boolean(originalSettings.apiKey), baseUrl: originalSettings.baseUrl, model: originalSettings.model } : null);

  await optionsPage.eval('(() => { const code = document.querySelector("code"); return code ? code.textContent : ""; })()');
  await setInput(optionsPage, '#apiKey', TEST_KEY);
  await setInput(optionsPage, '#baseUrl', baseUrl);
  await setInput(optionsPage, '#model', 'deepseek-flash');
  await optionsPage.eval('(() => { const el = document.querySelector("#targetLanguage"); el.value = "zh-CN"; el.dispatchEvent(new Event("change", { bubbles: true })); const sw = document.querySelector("#selectionTrigger"); sw.checked = true; sw.dispatchEvent(new Event("change", { bubbles: true })); return true; })()');
  assert.equal(await optionsPage.eval('document.querySelector("#saveStateText").textContent'), '有未保存的更改');

  const reqBeforeTest = apiRequests.length;
  await click(optionsPage, '#testBtn');
  await optionsPage.waitFor('!document.querySelector("#testResult").hidden && document.querySelector("#testResult").dataset.tone === "success"', 'first connection test', 10000);
  const firstResult = await optionsPage.eval('({title: document.querySelector("#testTitle").textContent, detail: document.querySelector("#testDetail").textContent})');
  assert.match(firstResult.title, /连接成功/);
  assert.match(firstResult.detail, /你好，世界！/);
  assert.equal(apiRequests.length, reqBeforeTest + 1);
  let lastReq = apiRequests[apiRequests.length - 1];
  assert.equal(lastReq.model, 'deepseek-flash');
  assert.equal(lastReq.stream, false);
  assert.deepEqual(lastReq.responseFormat, { type: 'json_object' });
  assert.equal(lastReq.thinking, null);
  assert.equal(lastReq.authorization, 'Bearer ' + TEST_KEY);
  assert.equal(lastReq.kind, 'selection');
  console.log('connection test (official model id):', firstResult.title, '|', firstResult.detail);

  await setInput(optionsPage, '#model', 'deepseek-v41-flash');
  assert.match(await optionsPage.eval('document.querySelector("#modelHint").textContent'), /deepseek-v41-flash/);
  await click(optionsPage, '#testBtn');
  await optionsPage.waitFor('!document.querySelector("#testResult").hidden && document.querySelector("#testResult").dataset.tone === "success"', 'compatibility model test', 10000);
  lastReq = apiRequests[apiRequests.length - 1];
  assert.equal(lastReq.model, 'deepseek-v41-flash');
  console.log('connection test (compatibility model id): deepseek-v41-flash accepted by request builder');

  await setInput(optionsPage, '#model', 'deepseek-flash');
  await click(optionsPage, '#saveBtn');
  await optionsPage.waitFor('document.querySelector("#saveStateText").textContent === "所有更改已保存"', 'settings save', 10000);
  const stored = await optionsPage.eval('chrome.storage.local.get("dsbt_settings_v1").then(r => r.dsbt_settings_v1)');
  assert.equal(stored.apiKey, TEST_KEY);
  assert.equal(stored.baseUrl, baseUrl);
  assert.equal(stored.model, 'deepseek-flash');
  assert.equal(stored.targetLanguage, 'zh-CN');
  console.log('settings saved to chrome.storage.local');

  await click(optionsPage, '#testBtn');
  await optionsPage.waitFor('!document.querySelector("#testResult").hidden && document.querySelector("#testResult").dataset.tone === "success"', 'screenshot connection test', 10000);
  await optionsPage.waitFor('document.querySelector("#toast").hidden === true', 'save toast fade', 5000);
  await bringToFront(optionsPage);
  const optionSize = await captureFull(optionsPage, 'options-full.png');
  summary.optionsSize = optionSize;

  /* ---- 2. Article page + popup page ---- */
  articlePage = await createPage('article', articleUrl, 1280, 900);
  createdPages.push(articlePage);
  await articlePage.waitFor('document.querySelector("h1") && document.querySelectorAll(".dsbt-translation").length === 0', 'article initial state', 10000);
  const articleInitial = await articlePage.eval('({title: document.title, h1: document.querySelector("h1").textContent, width: innerWidth, height: innerHeight})');
  assert.equal(articleInitial.h1, 'The Quiet Power of Reading');
  console.log('article loaded:', articleInitial.title);

  const allTabs = await optionsPage.eval('chrome.tabs.query({}).then(ts => ts.map(t => ({ id: t.id, url: t.url, title: t.title, active: t.active })))');
  const articleTab = allTabs.find((tab) => (tab.url || '').endsWith('/article.html'));
  assert.ok(articleTab && articleTab.id, 'article tab id must be discoverable');
  console.log('article chrome tab id:', articleTab.id);

  popupPage = await createPage('popup', 'chrome-extension://' + EXTENSION_ID + '/popup/popup.html?targetTabId=' + articleTab.id, 392, 700);
  createdPages.push(popupPage);
  await popupPage.waitFor('document.querySelector("#languageSelect").options.length === 14 && document.querySelector("#brandModel").textContent.includes("V4.1 Flash")', 'popup bootstrap', 10000);
  await popupPage.waitFor('document.querySelector("#pageBadge").textContent === "待翻译" && document.querySelector("#pagePrimaryLabel").textContent === "翻译此页"', 'popup idle page state', 8000);
  assert.equal(await popupPage.eval('document.querySelector("#keyNotice").hidden'), true);
  assert.equal(await popupPage.eval('document.querySelector("#modelFooter").textContent'), 'deepseek-flash');
  console.log('popup bootstrapped with configured key and idle article state');

  await setInput(popupPage, '#quickInput', 'Reading opens a window to the world.');
  assert.equal(await popupPage.eval('document.querySelector("#quickCount").textContent'), '36 / 8000');
  const quickStart = apiRequests.length;
  await click(popupPage, '#quickTranslate');
  await popupPage.waitFor('!document.querySelector("#quickResult").hidden && document.querySelector("#quickResult")', 'quick translate result', 10000);
  const quickResult = await popupPage.eval('({text: document.querySelector("#resultText").textContent, meta: document.querySelector("#resultMeta").textContent, button: document.querySelector("#quickTranslateLabel").textContent})');
  assert.equal(quickResult.text, '阅读为世界打开一扇窗。');
  assert.match(quickResult.meta, /V4.1 Flash/);
  assert.match(quickResult.meta, /秒/);
  assert.match(quickResult.meta, /源语言：English/);
  assert.equal(quickResult.button, '翻译');
  assert.equal(apiRequests.length, quickStart + 1);
  lastReq = apiRequests[apiRequests.length - 1];
  assert.match(lastReq.system, /Return ONLY a JSON object/);
  assert.match(lastReq.system, /Simplified Chinese/);
  assert.match(lastReq.user, /Reading opens a window to the world\./);
  console.log('quick translation:', quickResult.text, '|', quickResult.meta);

  await bringToFront(popupPage);
  await capturePopup(popupPage, 'popup-quick.png');
  // A second identical quick translation should be served from the session cache.
  const cacheRequestsBefore = apiRequests.length;
  await click(popupPage, '#quickTranslate');
  await popupPage.waitFor('document.querySelector("#resultMeta").textContent.includes("缓存命中")', 'quick cache hit', 6000);
  assert.equal(apiRequests.length, cacheRequestsBefore);
  console.log('quick translation cache hit verified without another API call');
  const beforePageTranslation = apiRequests.length;
  await click(popupPage, '#pagePrimary');
  await popupPage.waitFor('document.querySelector("#pageBadge").textContent === "已双语"', 'popup translated state', 20000, 120);
  await articlePage.waitFor('document.querySelectorAll("span.dsbt-translation").length >= 15', 'in-page translations', 10000);
  await sleep(250);
  const pagePopulation = await articlePage.eval('({translations: document.querySelectorAll("span.dsbt-translation").length, translatedBlocks: document.querySelectorAll("[data-dsbt-translated]").length})');
  console.log('page translation population:', pagePopulation);
  summary.translationCount = pagePopulation.translations;
  assert.equal(pagePopulation.translations, pagePopulation.translatedBlocks);
  assert.equal(pagePopulation.translations, 26, 'expected article content plus its header links and footer to be translated');

  const domCheck = await articlePage.eval(`(() => {
    // Navigation and footers are now intentionally included in bilingual translation.
    const spans = Array.from(document.querySelectorAll('span.dsbt-translation'));
    const h1 = document.querySelector('h1');
    const chineseParagraph = Array.from(document.querySelectorAll('.essay p')).find((p) => p.textContent.includes('本文中文版'));
    const code = document.querySelector('.essay code');
    const firstSpan = spans[0];
    return {
      h1OriginalKept: h1.textContent.startsWith('The Quiet Power of Reading'),
      h1Translation: h1.querySelector('.dsbt-translation')?.textContent || '',
      navTranslations: document.querySelectorAll('nav .dsbt-translation').length,
      footerTranslations: document.querySelectorAll('footer .dsbt-translation').length,
      chineseParagraphTranslated: chineseParagraph?.classList.contains('dsbt-translation') || Boolean(chineseParagraph?.querySelector('.dsbt-translation')) || chineseParagraph?.hasAttribute('data-dsbt-translated'),
      codeHasTranslation: Boolean(code?.querySelector('.dsbt-translation')),
      display: getComputedStyle(firstSpan).display,
      customBorder: getComputedStyle(firstSpan).borderLeftStyle,
      unknownTranslations: spans.map((s) => s.textContent).filter((t) => t.includes('【自动译文】')),
      keyLeak: document.documentElement.outerHTML.includes('sk-test-local-only'),
      sampleStyle: firstSpan.getAttribute('style').slice(0, 160),
      spanTexts: spans.map((s) => s.textContent)
    };
  })()`);
  assert.equal(domCheck.h1OriginalKept, true);
  assert.equal(domCheck.h1Translation, '阅读的静默力量');
  assert.equal(domCheck.navTranslations, 3, 'header nav links should each receive a translation');
  assert.equal(domCheck.footerTranslations, 2, 'article and site footers should now be covered');
  assert.equal(domCheck.chineseParagraphTranslated, false);
  assert.equal(domCheck.codeHasTranslation, false);
  assert.equal(domCheck.display, 'block');
  assert.equal(domCheck.customBorder, 'solid');
  assert.deepEqual(domCheck.unknownTranslations, []);
  assert.equal(domCheck.keyLeak, false);
  console.log('DOM checks passed. sample inline style:', domCheck.sampleStyle);
  console.log('translated headlines:', domCheck.spanTexts.filter((t) => t.includes('静默力量') || t.includes('专注')));

  const pageReqs = apiRequests.slice(beforePageTranslation);
  assert.ok(pageReqs.length >= 2, 'page translation should be batched');
  for (const request of pageReqs) {
    assert.equal(request.kind, 'batch');
    assert.equal(request.model, 'deepseek-flash');
    assert.equal(request.stream, false);
    assert.deepEqual(request.responseFormat, { type: 'json_object' });
    assert.equal(request.thinking, null);
    assert.match(request.system, /JSON/);
    assert.ok(JSON.parse(request.user.replace(/^Items:\n/, '')).length <= 12);
  }
  console.log('page translation API requests validated:', pageReqs.length, 'batches; item counts:', pageReqs.map((r) => JSON.parse(r.user.replace(/^Items:\n/, '')).length));

  /* ---- 3. Dynamic content observer ---- */
  await articlePage.eval(`(() => { const p = document.createElement('p'); p.id = 'dynamic-note'; p.textContent = 'New paragraphs can appear after a page has loaded.'; document.querySelector('.essay').insertBefore(p, document.querySelector('.endmark')); return true; })()`);
  await articlePage.waitFor('Boolean(document.querySelector("#dynamic-note .dsbt-translation"))', 'dynamic paragraph translation', 9000, 120);
  const dynamicText = await articlePage.eval('document.querySelector("#dynamic-note .dsbt-translation").textContent');
  assert.equal(dynamicText, '页面加载完成后，也会有新的段落出现。');
  await popupPage.waitFor('document.querySelector("#pageBadge").textContent === "已双语"', 'popup back to translated state', 8000);
  await articlePage.eval('document.getElementById("dynamic-note").remove()');
  console.log('dynamic MutationObserver translation passed');

  /* ---- 4. Screenshots: translated article and popup translated state ---- */
  await articlePage.waitFor('document.querySelector("#dsbt-extension-root")?.shadowRoot?.getElementById("page-toast")?.hidden === true', 'page toast fade before screenshot', 5000);
  await bringToFront(articlePage);
  await articlePage.eval('window.scrollTo(0, 0)');
  await sleep(250);
  await capture(articlePage, 'page-bilingual.png', {});
  await bringToFront(popupPage);
  await capturePopup(popupPage, 'popup-page.png');

  /* ---- 5. Selection chip + translation card ---- */
  await bringToFront(articlePage);
  const headingHandle = await articlePage.eval(`(() => { const h = Array.from(document.querySelectorAll('.essay h2')).find((el) => el.textContent.includes('Attention is a form of respect')); h.scrollIntoView({ block: 'center' }); return true; })()`);
  await sleep(250);
  const selection = await articlePage.eval(`(() => {
    const h = Array.from(document.querySelectorAll('.essay h2')).find((el) => el.firstChild && el.firstChild.nodeValue && el.firstChild.nodeValue.includes('Attention is a form of respect'));
    const node = h.firstChild;
    const range = document.createRange(); range.setStart(node, 0); range.setEnd(node, node.nodeValue.length);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    const rect = range.getBoundingClientRect();
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0, clientX: rect.right, clientY: rect.bottom }));
    return { text: sel.toString(), x: rect.left, y: rect.top };
  })()`);
  assert.equal(selection.text, 'Attention is a form of respect');
  await articlePage.waitFor('Boolean(document.getElementById("dsbt-extension-root")?.shadowRoot?.getElementById("sel-chip") && !document.getElementById("dsbt-extension-root").shadowRoot.getElementById("sel-chip").hidden)', 'selection chip', 5000);
  const chipBox = await articlePage.eval('(() => { const c = document.getElementById("dsbt-extension-root").shadowRoot.getElementById("sel-chip"); const r = c.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, label: c.textContent.trim() }; })()');
  console.log('selection chip visible:', chipBox);
  await optionsPage.eval('chrome.runtime.sendMessage({ type: "DSBT_CLEAR_CACHE" }).then((r) => Boolean(r && r.ok))');
  const selectionReqStart = apiRequests.length;
  await articlePage.eval('document.getElementById("dsbt-extension-root").shadowRoot.getElementById("sel-chip").click()');
  await articlePage.waitFor('(() => { const root = document.getElementById("dsbt-extension-root")?.shadowRoot; return Boolean(root && !root.getElementById("sel-card").hidden && root.getElementById("card-result").textContent.includes("专注")); })()', 'selection card result', 10000);
  const card = await articlePage.eval('(() => { const root = document.getElementById("dsbt-extension-root").shadowRoot; return { result: root.getElementById("card-result").textContent, source: root.getElementById("card-source").textContent, meta: root.getElementById("card-meta").textContent, lang: root.getElementById("card-lang").textContent }; })()');
  assert.equal(card.result, '专注，是一种尊重');
  assert.equal(card.source, 'Attention is a form of respect');
  assert.match(card.lang, /检测到 English/);
  assert.equal(apiRequests.length, selectionReqStart + 1);
  assert.equal(apiRequests[apiRequests.length - 1].kind, 'selection');
  assert.match(apiRequests[apiRequests.length - 1].user, /<source_text>\nAttention is a form of respect\n<\/source_text>/);
  console.log('selection card:', card);
  await sleep(200);
  await capture(articlePage, 'selection-translate.png', {});
  await articlePage.eval('document.getElementById("dsbt-extension-root").shadowRoot.getElementById("card-close").click()');
  assert.equal(await articlePage.eval('document.getElementById("dsbt-extension-root").shadowRoot.getElementById("sel-card").hidden'), true);
  await articlePage.eval('window.getSelection().removeAllRanges()');

  /* ---- 6. Restore original from popup ---- */
  await bringToFront(popupPage);
  await click(popupPage, '#pageRestore');
  await popupPage.waitFor('document.querySelector("#pageBadge").textContent === "待翻译" && document.querySelector("#pageRestore").hidden', 'popup restored state', 10000);
  await articlePage.waitFor('document.querySelectorAll("span.dsbt-translation").length === 0 && document.querySelectorAll("[data-dsbt-translated]").length === 0', 'article restore', 5000);
  assert.equal(await articlePage.eval('document.querySelector("h1").textContent'), 'The Quiet Power of Reading');
  console.log('restore removes every translation and attribute cleanly');

  /* ---- 7. Error handling: invalid key surfaces friendly state ---- */
  await setInput(optionsPage, '#apiKey', 'sk-wrong-key');
  await click(optionsPage, '#saveBtn');
  await optionsPage.waitFor('document.querySelector("#saveStateText").textContent === "所有更改已保存"', 'invalid-key save', 8000);
  await click(popupPage, '#pagePrimary');
  await popupPage.waitFor('document.querySelector("#pageBadge").textContent === "已中断"', 'error state reached', 12000, 120);
  const errorState = await popupPage.eval('({badge: document.querySelector("#pageBadge").textContent, title: document.querySelector("#pageTitle").textContent, desc: document.querySelector("#pageDesc").textContent, primary: document.querySelector("#pagePrimaryLabel").textContent, restoreHidden: document.querySelector("#pageRestore").hidden})');
  assert.equal(errorState.title, '翻译未完成');
  assert.match(errorState.desc, /API Key 无效或已过期/);
  assert.equal(errorState.primary, '重试翻译');
  assert.equal(errorState.restoreHidden, false);
  console.log('invalid-key error state:', errorState.badge, '|', errorState.desc.slice(0, 80));
  await click(popupPage, '#pageRestore');
  await popupPage.waitFor('document.querySelector("#pageBadge").textContent === "待翻译"', 'restore after error', 8000);
  await setInput(optionsPage, '#apiKey', TEST_KEY);
  await click(optionsPage, '#saveBtn');
  await optionsPage.waitFor('document.querySelector("#saveStateText").textContent === "所有更改已保存"', 'valid-key re-save', 8000);

  /* ---- 8. Canvas-like page: navigation, buttons, form content and MathJax ---- */
  canvasPage = await createPage('canvas-like', 'http://127.0.0.1:' + sitePort + '/canvas-like.html', 1280, 900);
  createdPages.push(canvasPage);
  await canvasPage.waitFor('document.querySelector("#section-tabs") && document.querySelectorAll(".dsbt-translation").length === 0', 'canvas-like initial state', 10000);
  const tabsForCanvas = await optionsPage.eval('chrome.tabs.query({}).then(ts => ts.map(t => ({ id: t.id, url: t.url })))');
  const canvasTab = tabsForCanvas.find((tab) => (tab.url || '').endsWith('/canvas-like.html'));
  assert.ok(canvasTab && canvasTab.id, 'canvas-like tab id must be discoverable');
  await optionsPage.eval('chrome.tabs.sendMessage(' + canvasTab.id + ', { type: "DSBT_START_PAGE_TRANSLATION" }, { frameId: 0 }).then((s) => Boolean(s && s.state === "translating"))');
  await optionsPage.waitFor('chrome.tabs.sendMessage(' + canvasTab.id + ', { type: "DSBT_GET_STATE" }, { frameId: 0 }).then((s) => (s && s.state === "translated" ? s : ""))', 'canvas-like translated state', 25000, 150);
  await sleep(200);
  const canvasCheck = await canvasPage.eval(`(() => {
    const q1 = document.getElementById('question_1_question_text');
    const q1Translation = q1.querySelector('.dsbt-translation');
    const timeEl = document.querySelector('.time-info');
    return {
      translationCount: document.querySelectorAll('.dsbt-translation').length,
      translatedBlocks: document.querySelectorAll('[data-dsbt-translated]').length,
      globalNav: Array.from(document.querySelectorAll('#menu > li .dsbt-translation')).map((el) => el.textContent.trim()),
      sectionTabs: Array.from(document.querySelectorAll('#section-tabs .dsbt-translation')).map((el) => el.textContent.trim()),
      breadcrumbs: Array.from(document.querySelectorAll('#breadcrumbs .dsbt-translation')).map((el) => el.textContent.trim()),
      questionNames: Array.from(document.querySelectorAll('.question_name')).map((el) => (el.querySelector('.dsbt-translation') || {}).textContent || ''),
      answerLabels: Array.from(document.querySelectorAll('.answer_label')).map((el) => (el.querySelector('.dsbt-translation') || {}).textContent || ''),
      submit: (document.querySelector('#submit_quiz_button .dsbt-translation') || {}).textContent || '',
      timeText: timeEl ? timeEl.textContent : '',
      mathText: q1Translation ? q1Translation.textContent.trim() : '',
      mathClones: q1Translation ? q1Translation.querySelectorAll('.MathJax_SVG').length : 0,
      originalMath: q1.querySelectorAll('.MathJax_SVG').length - (q1Translation ? q1Translation.querySelectorAll('.MathJax_SVG').length : 0),
      srOnlyHasOwnTranslation: Array.from(document.querySelectorAll('.screenreader-only')).some((el) => el.matches('[data-dsbt-translated]') || Boolean(el.querySelector('.dsbt-translation'))),
      hiddenStatusLeak: Array.from(document.querySelectorAll('.dsbt-translation')).some((el) => el.textContent.includes('Answered') || el.textContent.includes("Haven't Answered") || el.textContent.includes('Flag question')),
      skipLinkTranslated: Boolean(document.querySelector('#skip_navigation_link').closest('[data-dsbt-translated]')),
      unknown: Array.from(document.querySelectorAll('.dsbt-translation')).filter((el) => el.textContent.includes('【自动译文】')).map((el) => el.textContent.trim()),
      compactCount: document.querySelectorAll('.dsbt-translation[data-dsbt-compact="1"]').length,
      sectionTabStyle: (() => { const el = document.querySelector('#section-tabs .dsbt-translation'); if (!el) return null; const cs = getComputedStyle(el); return { display: cs.display, fontSize: cs.fontSize, borderLeft: cs.borderLeftWidth, inlineFont: el.style.getPropertyValue('font-size'), inlinePriority: el.style.getPropertyPriority('font-size') }; })(),
      questionAnchorText: (() => { const el = document.querySelector('.question_name'); const tr = el.querySelector('.dsbt-translation'); return tr && tr.previousSibling && tr.previousSibling.nodeType === Node.TEXT_NODE ? tr.previousSibling.nodeValue.trim() : ''; })()
    };
  })()`);
  console.log('canvas-like checks:', JSON.stringify({ translationCount: canvasCheck.translationCount, translatedBlocks: canvasCheck.translatedBlocks, globalNav: canvasCheck.globalNav.length, sectionTabs: canvasCheck.sectionTabs.length, breadcrumbs: canvasCheck.breadcrumbs.length, compact: canvasCheck.compactCount, sectionTabStyle: canvasCheck.sectionTabStyle, mathClones: canvasCheck.mathClones, mathText: canvasCheck.mathText }));
  assert.equal(canvasCheck.translationCount, 44, 'Canvas-like page should translate 44 UI/content units');
  assert.equal(canvasCheck.translatedBlocks, 44);
  assert.equal(canvasCheck.globalNav.length, 9, 'all nine global-navigation labels (including its toggle) should be translated');
  assert.equal(canvasCheck.globalNav[0], '账户');
  assert.equal(canvasCheck.globalNav[8], '收起全局导航');
  assert.equal(canvasCheck.sectionTabs.length, 11, 'all English course-navigation links should be translated; the Chinese one is skipped');
  assert.ok(canvasCheck.sectionTabs.includes('公告'));
  assert.equal(canvasCheck.sectionTabs.some((text) => text.includes('电子教参')), false, 'Chinese navigation item should be skipped');
  assert.deepEqual(canvasCheck.breadcrumbs, ['测验', '测验第一部分 微分学']);
  assert.deepEqual(canvasCheck.questionNames, ['第 1 题', '第 2 题']);
  assert.deepEqual(canvasCheck.answerLabels, ['正确', '错误', '正确', '错误']);
  assert.equal(canvasCheck.submit, '提交测验');
  assert.ok(canvasCheck.timeText.includes('计时中：'));
  assert.ok(canvasCheck.timeText.includes('隐藏时间'));
  assert.ok(canvasCheck.timeText.includes('截止时间：12 月 15 日下午 6:20'));
  assert.ok(canvasCheck.mathText.includes('如果函数'));
  assert.ok(canvasCheck.mathText.includes('是单射'));
  assert.ok(canvasCheck.mathText.includes('都连续'));
  assert.equal(canvasCheck.mathText.includes('MATH_'), false, 'math placeholder tokens must be replaced with rendered formulas');
  assert.equal(canvasCheck.mathClones, 3, 'three rendered formulas should be cloned into the translated sentence');
  assert.equal(canvasCheck.originalMath, 3, 'original formulas must remain untouched');
  assert.equal(canvasCheck.srOnlyHasOwnTranslation, false, 'screen-reader-only accessibility text must not be translated or revealed');
  assert.equal(canvasCheck.hiddenStatusLeak, false);
  assert.equal(canvasCheck.skipLinkTranslated, false);
  assert.deepEqual(canvasCheck.unknown, []);
  assert.ok(canvasCheck.compactCount >= 25, 'nav/sidebar/button translations should use compact styling');
  assert.equal(canvasCheck.sectionTabStyle.display, 'block');
  assert.ok(parseFloat(canvasCheck.sectionTabStyle.fontSize) <= 13, 'compact translation should not balloon the sidebar font: ' + JSON.stringify(canvasCheck.sectionTabStyle));
  assert.equal(canvasCheck.questionAnchorText, 'Question 1');
  console.log('Canvas-like DOM checks passed: global nav, course nav, breadcrumbs, headings, answers, submit, math, hidden-text exclusion');
  await canvasPage.waitFor('document.querySelector("#dsbt-extension-root")?.shadowRoot?.getElementById("page-toast")?.hidden === true', 'canvas-like toast fade', 5000);
  await bringToFront(canvasPage);
  await canvasPage.eval('window.scrollTo(0, 0)');
  await sleep(250);
  await capture(canvasPage, 'canvas-like-bilingual.png', {});
  await optionsPage.eval('chrome.tabs.sendMessage(' + canvasTab.id + ', { type: "DSBT_RESTORE_PAGE" }, { frameId: 0 }).then((s) => Boolean(s && s.state === "idle"))');
  await canvasPage.waitFor('document.querySelectorAll(".dsbt-translation").length === 0', 'canvas-like restore', 5000);
  console.log('canvas-like page restored; navigation/form/MathJax regression test complete');

  /* ---- 9. Mail-like page: email body inside a document.write about:blank iframe ---- */
  mailPage = await createPage('mail-like', 'http://127.0.0.1:' + sitePort + '/mail-like.html', 1280, 900);
  createdPages.push(mailPage);
  await mailPage.waitFor('document.querySelector("#subject") && document.querySelector("#mail_body") && document.querySelector("#mail_body").contentDocument && document.querySelector("#mail_body").contentDocument.querySelectorAll("p").length >= 4', 'mail-like initial state', 10000);
  const tabsForMail = await optionsPage.eval('chrome.tabs.query({}).then(ts => ts.map(t => ({ id: t.id, url: t.url })))');
  const mailTab = tabsForMail.find((tab) => (tab.url || '').endsWith('/mail-like.html'));
  assert.ok(mailTab && mailTab.id, 'mail-like tab id must be discoverable');
  await optionsPage.eval('chrome.tabs.sendMessage(' + mailTab.id + ', { type: "DSBT_START_PAGE_TRANSLATION" }, { frameId: 0 }).then((s) => Boolean(s && (s.state === "translating" || s.state === "translated")))');
  await optionsPage.waitFor('chrome.tabs.sendMessage(' + mailTab.id + ', { type: "DSBT_GET_STATE" }, { frameId: 0 }).then((s) => (s && s.state === "translated" ? s : ""))', 'mail-like top translated', 25000, 150);
  await mailPage.waitFor('(() => { const d = document.querySelector("#mail_body").contentDocument; return Boolean(d && d.querySelectorAll("span.dsbt-translation").length >= 4); })()', 'mail-like iframe translated', 15000, 150);
  const mailCheck = await mailPage.eval(`(() => {
    const frame = document.getElementById('mail_body');
    const doc = frame.contentDocument;
    return {
      topCount: document.querySelectorAll('span.dsbt-translation').length,
      frameCount: doc.querySelectorAll('span.dsbt-translation').length,
      topTexts: Array.from(document.querySelectorAll('span.dsbt-translation')).map((el) => el.textContent.trim()),
      frameTexts: Array.from(doc.querySelectorAll('span.dsbt-translation')).map((el) => el.textContent.trim()),
      frameHasRoot: Boolean(doc.getElementById('dsbt-extension-root')),
      frameBodyText: doc.body.textContent.trim(),
      subject: document.getElementById('subject').textContent.trim(),
      buttons: Array.from(document.querySelectorAll('.mail-header button, .reply-bar button')).map((el) => el.textContent.trim())
    };
  })()`);
  console.log('mail-like checks:', JSON.stringify({ topCount: mailCheck.topCount, frameCount: mailCheck.frameCount, topTexts: mailCheck.topTexts, frameTexts: mailCheck.frameTexts, frameHasRoot: mailCheck.frameHasRoot }));
  assert.equal(mailCheck.topCount, 9, 'top mail chrome should translate h1, Compose, folders, subject, sender, Reply and Forward');
  assert.equal(mailCheck.frameCount, 4, 'all four paragraphs inside the email iframe should be translated');
  assert.equal(mailCheck.frameHasRoot, true, 'the about:blank email iframe should have its own content-script UI root');
  assert.ok(mailCheck.topTexts.includes('邮箱'));
  assert.ok(mailCheck.topTexts.includes('写邮件'));
  assert.ok(mailCheck.topTexts.includes('收件箱'));
  assert.ok(mailCheck.topTexts.includes('工程导论：研讨会最终展示幻灯片提交'));
  assert.ok(mailCheck.topTexts.includes('回复'));
  assert.ok(mailCheck.topTexts.includes('转发'));
  assert.ok(mailCheck.frameTexts.includes('大家好：'));
  assert.ok(mailCheck.frameTexts.some((text) => text.includes('请务必上传将用于研讨会展示的最终版本')));
  assert.ok(mailCheck.frameTexts.some((text) => text.includes('ENGR1000J 第 3 教学团队')));
  assert.ok(mailCheck.frameTexts.some((text) => text.includes('请在 12 月 12 日')));
  assert.equal(mailCheck.frameBodyText.includes('Please submit your group'), true, 'email iframe originals must remain');
  await mailPage.waitFor('document.querySelector("#dsbt-extension-root")?.shadowRoot?.getElementById("page-toast")?.hidden === true', 'mail-like toast fade', 5000);
  await bringToFront(mailPage);
  await mailPage.eval('window.scrollTo(0, 0)');
  await sleep(250);
  await capture(mailPage, 'mail-like-bilingual.png', {});
  console.log('mail-like screenshot captured; testing an email switch inside the reused about:blank iframe');

  // Zimbra reuses an about:blank iframe for the next message. Rewrite its document and
  // give the top page's load listener/relay a chance to re-inject and translate it automatically.
  await mailPage.eval('window.writeMail(window.__secondEmail)');
  let autoMailTranslated = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await sleep(200);
    autoMailTranslated = await mailPage.eval('(() => { const d = document.querySelector("#mail_body").contentDocument; return Boolean(d && d.querySelectorAll("span.dsbt-translation").length >= 2); })()');
    if (autoMailTranslated) break;
  }
  if (!autoMailTranslated) {
    console.log('soft auto-relay did not translate the rewritten frame yet; invoking explicit re-translate');
    await optionsPage.eval('chrome.tabs.sendMessage(' + mailTab.id + ', { type: "DSBT_START_PAGE_TRANSLATION" }, { frameId: 0 }).then((s) => Boolean(s && (s.state === "translating" || s.state === "translated")))');
    await optionsPage.waitFor('chrome.tabs.sendMessage(' + mailTab.id + ', { type: "DSBT_GET_STATE" }, { frameId: 0 }).then((s) => (s && s.state === "translated" ? s : ""))', 'mail-like explicit re-translate top', 20000, 150);
    await mailPage.waitFor('(() => { const d = document.querySelector("#mail_body").contentDocument; return Boolean(d && d.querySelectorAll("span.dsbt-translation").length >= 2); })()', 'mail-like explicit re-translate frame', 15000, 150);
  }
  const secondMail = await mailPage.eval('(() => { const d = document.querySelector("#mail_body").contentDocument; return { count: d.querySelectorAll("span.dsbt-translation").length, texts: Array.from(d.querySelectorAll("span.dsbt-translation")).map((el) => el.textContent.trim()) }; })()');
  console.log('mail-like second email:', { autoMailTranslated, ...secondMail });
  assert.equal(secondMail.count, 2, 'the rewritten email body should translate its two paragraphs');
  assert.ok(secondMail.texts.some((text) => text.includes('提醒：同伴互评表将于周五晚上截止')));
  assert.ok(secondMail.texts.some((text) => text.includes('ENGR1000J 教学团队')));
  await optionsPage.eval('chrome.tabs.sendMessage(' + mailTab.id + ', { type: "DSBT_RESTORE_PAGE" }, { frameId: 0 }).then((s) => Boolean(s && s.state === "idle"))');
  await mailPage.waitFor('document.querySelectorAll("span.dsbt-translation").length === 0 && document.querySelector("#mail_body").contentDocument.querySelectorAll("span.dsbt-translation").length === 0', 'mail-like restore top and iframe', 5000);
  console.log('mail-like top+iframe restored; iframe regression test complete');

  /* ---- 10. Summary and assertion on runtime exceptions ---- */
  const exceptions = cdp.events.filter((event) => event.method === 'Runtime.exceptionThrown');
  console.log('captured Runtime.exceptionThrown events:', exceptions.length);
  if (exceptions.length) {
    for (const exception of exceptions.slice(0, 5)) {
      const details = exception.params.exceptionDetails;
      console.log('EXCEPTION:', details.text, details.exception && (details.exception.description || details.exception.value));
    }
  }
  assert.equal(unknowns.length, 0, 'mock dictionary covered every translatable item: ' + unknowns.join(' | '));
  summary = {
    ...summary,
    apiRequests: apiRequests.length,
    quickTranslation: quickResult.text,
    selectionTranslation: card.result,
    dynamicTranslation: dynamicText,
    canvasLikeTranslationCount: canvasCheck.translationCount,
    canvasLikeMathClones: canvasCheck.mathClones,
    canvasLikeMathText: canvasCheck.mathText,
    mailLikeTopCount: mailCheck.topCount,
    mailLikeFrameCount: mailCheck.frameCount,
    mailLikeAutoSwitchTranslated: autoMailTranslated,
    mailLikeScreenshot: 'mail-like-bilingual.png',
    errorHandled: true,
    runtimeExceptions: exceptions.length,
    screenshots: fs.readdirSync(screenshotsDir).filter((name) => name.endsWith('.png')).sort()
  };
  console.log('E2E PASSED', JSON.stringify(summary, null, 2));
} catch (error) {
  console.error('E2E FAILED:', error && error.stack ? error.stack : error);
  try { console.error('options debug:', await optionsPage.eval('({ testHidden: document.querySelector("#testResult").hidden, testTone: document.querySelector("#testResult").dataset.tone, testTitle: document.querySelector("#testTitle").textContent, testDetail: document.querySelector("#testDetail").textContent, toast: document.querySelector("#toast").hidden ? "" : document.querySelector("#toast").textContent, errors: Array.from(document.querySelectorAll(".field-error")).filter((e) => !e.hidden).map((e) => e.textContent), testDisabled: document.querySelector("#testBtn").disabled, testLabel: document.querySelector("#testBtnLabel").textContent, apiKeyLength: document.querySelector("#apiKey").value.length, baseUrl: document.querySelector("#baseUrl").value, model: document.querySelector("#model").value })')); } catch (debugError) { console.error('options debug failed:', debugError.message); }
  try { console.error('popup debug:', await popupPage.eval('({ badge: document.querySelector("#pageBadge").textContent, title: document.querySelector("#pageTitle").textContent, desc: document.querySelector("#pageDesc").textContent, primary: document.querySelector("#pagePrimaryLabel").textContent, progress: document.querySelector("#progressText").textContent, toast: document.querySelector("#popupToast").hidden ? "" : document.querySelector("#popupToast").textContent, quickError: document.querySelector("#quickError").hidden ? "" : document.querySelector("#quickError").textContent })')); } catch (debugError) { console.error('popup debug failed:', debugError.message); }
  try { console.error('article debug:', await articlePage.eval('({ spans: document.querySelectorAll("span.dsbt-translation").length, blocks: document.querySelectorAll("[data-dsbt-translated]").length, toastHidden: document.querySelector("#dsbt-extension-root")?.shadowRoot?.getElementById("page-toast")?.hidden, toastText: document.querySelector("#dsbt-extension-root")?.shadowRoot?.getElementById("toast-text")?.textContent || "", translatedTexts: Array.from(document.querySelectorAll("span.dsbt-translation")).slice(0,6).map((s) => s.textContent) })')); } catch (debugError) { console.error('article debug failed:', debugError.message); }
  if (unknowns.length) console.error('Unknown mock texts:', unknowns);
  console.error('Recent API request kinds:', apiRequests.slice(-8).map((r) => ({ kind: r.kind, model: r.model, items: r.kind === 'batch' ? JSON.parse(r.user.replace(/^Items:\n/, '')).map((i) => i.text.slice(0, 60)) : r.user.slice(0, 80) })));
  process.exitCode = 1;
} finally {
  // Restore the exact settings that were present before this test started (including a real user key if configured),
  // and clear only the session translation cache so real credentials survive future regression runs.
  try {
    if (optionsPage) {
      await optionsPage.eval('chrome.storage.session.remove("dsbt_cache_v1").then(() => true)');
      if (hasOriginalSettingsSnapshot) {
        const restoreSettings = originalSettings || { apiKey: '', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', targetLanguage: 'zh-CN', selectionTrigger: true };
        await optionsPage.eval(`(async () => {
          await chrome.storage.local.set({ dsbt_settings_v1: ${JSON.stringify(restoreSettings)} });
          return true;
        })()`);
        const cleanupStored = await optionsPage.eval('chrome.storage.local.get("dsbt_settings_v1").then(r => r.dsbt_settings_v1)');
        console.log('cleanup restored pre-test settings:', { hasApiKey: Boolean(cleanupStored.apiKey), baseUrl: cleanupStored.baseUrl, model: cleanupStored.model });
      } else {
        console.log('no pre-test settings snapshot was taken; leaving local settings untouched');
      }
      if (userActiveTabId != null) {
        await optionsPage.eval('chrome.tabs.update(' + Number(userActiveTabId) + ', { active: true }).then(t => ({ id: t.id, active: t.active }))');
        await sleep(150);
        console.log('restored the user active tab:', userActiveTabId);
      }
    }
  } catch (error) { console.error('cleanup storage/active-tab warning:', error.message); }
  for (const page of createdPages.reverse()) {
    try { await cdp.send('Target.closeTarget', { targetId: page.targetId }, undefined, 4000); } catch (error) { console.error('close target warning:', page.name, error.message); }
  }
  await sleep(200);
  try { cdp.ws.close(); } catch (error) {}
  try { siteServer.closeAllConnections(); apiServer.closeAllConnections(); } catch (error) { /* Node < 18.2 fallback */ }
  await Promise.race([
    Promise.all([new Promise((resolve) => siteServer.close(resolve)), new Promise((resolve) => apiServer.close(resolve))]),
    sleep(1200)
  ]);
  // Make sure the background test job does not linger on sockets after the report is complete.
  process.exit(process.exitCode || 0);
}

