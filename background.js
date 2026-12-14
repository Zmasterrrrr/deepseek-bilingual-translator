/* DeepSeek 双语译 — MV3 background service worker */
importScripts('shared.js');

const D = self.DSBT;
const {
  SETTINGS_KEY, CACHE_KEY, MAX_SELECTION_CHARS, MAX_ITEM_CHARS,
  MAX_BATCH_ITEMS, MAX_BATCH_CHARS
} = D;

const REQUEST_TIMEOUT_MS = 90000;
const CACHE_LIMIT = 600;
const MENU_PAGE = 'dsbt-translate-page';
const MENU_SELECTION = 'dsbt-translate-selection';

const inFlight = new Map();
let cacheMap = null;
let cacheLoading = null;

function fail(message, code, extra) {
  const error = new Error(message);
  error.userMessage = message;
  error.code = code || 'DSBT_ERROR';
  if (extra) Object.assign(error, extra);
  return error;
}

function serializableError(error) {
  const payload = {
    ok: false,
    error: (error && error.userMessage) || (error && error.message) || '操作失败，请稍后重试。',
    code: (error && error.code) || 'ERROR'
  };
  if (error && error.status) payload.status = error.status;
  if (error && error.field) payload.field = error.field;
  return payload;
}

function isTrustedExtensionPage(sender) {
  // Extension pages run in a tab, so sender.tab is set; origin is the reliable signal.
  return Boolean(sender && typeof sender.url === 'string' && sender.url.startsWith(chrome.runtime.getURL('')));
}

function normalizeRequestId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 128 ? value : null;
}

/* ----------------------------- Settings ----------------------------- */

async function getSettings() {
  try {
    const stored = await chrome.storage.local.get(SETTINGS_KEY);
    return D.normalizeSettings(stored && stored[SETTINGS_KEY]);
  } catch (error) {
    return D.normalizeSettings();
  }
}

async function getValidatedSettings() {
  const settings = await getSettings();
  if (!settings.apiKey) {
    throw fail('尚未配置 DeepSeek API Key。请打开扩展设置，填写 API Key 后再试。', 'MISSING_API_KEY');
  }
  if (!settings.model) {
    throw fail('尚未填写模型 ID，请打开扩展设置完成配置。', 'MISSING_MODEL');
  }
  D.normalizeEndpoint(settings.baseUrl);
  return settings;
}

async function secureStorage() {
  try {
    if (chrome.storage.local.setAccessLevel) {
      await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    }
    if (chrome.storage.session && chrome.storage.session.setAccessLevel) {
      await chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
    }
  } catch (error) { /* older Edge versions use trusted-context storage by default */ }
}

async function ensureDefaultSettings() {
  try {
    const stored = await chrome.storage.local.get(SETTINGS_KEY);
    if (!stored || stored[SETTINGS_KEY] == null) {
      await chrome.storage.local.set({ [SETTINGS_KEY]: D.normalizeSettings() });
    }
  } catch (error) { /* ignore bootstrap errors */ }
}

async function broadcastPublicSettings() {
  try {
    const publicState = D.publicSettings(await getSettings());
    const tabs = await chrome.tabs.query({});
    await Promise.all(tabs.map((tab) =>
      chrome.tabs.sendMessage(tab.id, { type: 'DSBT_SETTINGS_CHANGED', settings: publicState }).catch(() => {})
    ));
  } catch (error) { /* tabs without our content script are expected */ }
}

/* ------------------------------ Cache ------------------------------- */

async function loadCache() {
  if (cacheMap) return cacheMap;
  if (!cacheLoading) {
    cacheLoading = (async () => {
      try {
        const stored = await chrome.storage.session.get(CACHE_KEY);
        const entries = stored && stored[CACHE_KEY];
        cacheMap = new Map(Array.isArray(entries) ? entries : []);
      } catch (error) {
        cacheMap = new Map();
      }
      cacheLoading = null;
      return cacheMap;
    })();
  }
  return cacheLoading;
}

function readCache(map, key) {
  if (!map.has(key)) return null;
  const value = map.get(key);
  map.delete(key);
  map.set(key, value);
  return value;
}

async function writeCache(entries) {
  if (!entries.length) return;
  const map = await loadCache();
  for (const [key, value] of entries) {
    map.delete(key);
    map.set(key, value);
  }
  while (map.size > CACHE_LIMIT) {
    map.delete(map.keys().next().value);
  }
  try {
    await chrome.storage.session.set({ [CACHE_KEY]: Array.from(map.entries()) });
  } catch (error) { /* cache is a best-effort optimization */ }
}

async function clearCache() {
  cacheMap = new Map();
  cacheLoading = null;
  try { await chrome.storage.session.remove(CACHE_KEY); } catch (error) { /* ignore */ }
}

/* ---------------------------- HTTP / API ---------------------------- */

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) {
      reject(fail('已取消翻译。', 'ABORTED'));
      return;
    }
    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(fail('已取消翻译。', 'ABORTED'));
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
  });
}

function extractApiMessage(rawText, data) {
  let message = '';
  if (data && data.error) {
    message = typeof data.error === 'string' ? data.error : (data.error.message || data.error.type || '');
  }
  if (!message && data && typeof data.message === 'string') message = data.message;
  if (!message) {
    message = String(rawText || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  return String(message || '').slice(0, 400);
}

function errorForHttpStatus(status, apiMessage, useJsonMode) {
  const detail = apiMessage ? '：' + apiMessage : '';
  if (status === 401) return fail('API Key 无效或已过期，请在扩展设置中检查。', 'UNAUTHORIZED', { status });
  if (status === 402) return fail('DeepSeek 账户余额不足，请前往开放平台充值后重试。', 'INSUFFICIENT_BALANCE', { status });
  if (status === 403) return fail('没有权限调用该模型，请检查 API Key 与模型 ID。', 'FORBIDDEN', { status });
  if (status === 404) return fail('找不到 API 接口（404），请检查 API 地址是否正确。', 'NOT_FOUND', { status });
  if (status === 429) return fail('请求过于频繁（429），请稍后再试。', 'RATE_LIMITED', { status, retryable: true });
  if (status >= 500) return fail('DeepSeek 服务暂时不可用（' + status + '），请稍后重试。', 'SERVER_ERROR', { status, retryable: true });
  if (status === 400 && useJsonMode && /response_format|json_object|json mode/i.test(apiMessage || '')) {
    return fail('当前 API 不支持 JSON 输出模式，正在尝试兼容方式。', 'JSON_MODE_UNSUPPORTED', { status });
  }
  if (status === 400) return fail('请求被拒绝（400）' + detail, 'BAD_REQUEST', { status });
  return fail('翻译请求失败（' + status + '）' + detail, 'API_ERROR', { status, retryable: status >= 500 });
}

async function callChatOnce(config, body, signal, useJsonMode) {
  const endpoint = D.normalizeEndpoint(config.baseUrl);
  const controller = new AbortController();
  let timedOut = false;
  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }
  const timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT_MS);
  try {
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + config.apiKey
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: 'no-store'
      });
    } catch (networkError) {
      if (signal && signal.aborted) throw fail('已取消翻译。', 'ABORTED');
      if (timedOut) throw fail('请求超时，请检查网络后重试。', 'TIMEOUT');
      throw fail('网络连接失败，请检查网络或 API 地址是否正确。', 'NETWORK');
    }

    let rawText = '';
    try { rawText = await response.text(); } catch (readError) {
      if (signal && signal.aborted) throw fail('已取消翻译。', 'ABORTED');
      if (timedOut) throw fail('请求超时，请检查网络后重试。', 'TIMEOUT');
      throw fail('读取 API 响应失败，请重试。', 'NETWORK');
    }
    let data = null;
    try { data = rawText ? JSON.parse(rawText) : null; } catch (parseError) { data = null; }

    if (!response.ok) {
      const apiMessage = extractApiMessage(rawText, data);
      throw errorForHttpStatus(response.status, apiMessage, useJsonMode);
    }
    if (!data || !Array.isArray(data.choices) || !data.choices[0]) {
      throw fail('API 返回格式异常，请确认地址是 OpenAI 兼容的 Chat Completions 接口。', 'BAD_RESPONSE');
    }
    const choice = data.choices[0];
    if (choice.finish_reason === 'length') {
      throw fail('翻译结果超出单次输出长度限制。', 'TRUNCATED');
    }
    if (choice.finish_reason === 'content_filter') {
      throw fail('内容被模型安全策略拦截，请换一段文字再试。', 'CONTENT_FILTER');
    }
    const content = choice.message && choice.message.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw fail('模型返回了空内容，请重试。', 'BAD_EMPTY');
    }
    return content;
  } catch (error) {
    if (error && error.userMessage) throw error;
    if (signal && signal.aborted) throw fail('已取消翻译。', 'ABORTED');
    if (timedOut) throw fail('请求超时，请检查网络后重试。', 'TIMEOUT');
    if (error && error.name === 'AbortError') throw fail('已取消翻译。', 'ABORTED');
    throw fail('翻译请求失败：' + ((error && error.message) || '未知错误'), 'NETWORK');
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', forwardAbort);
  }
}

async function requestWithRetries(config, messages, options, signal) {
  const { maxTokens, useJsonMode } = options;
  const body = D.buildChatRequestBody(config, messages, { maxTokens, useJsonMode });
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (signal && signal.aborted) throw fail('已取消翻译。', 'ABORTED');
    try {
      return await callChatOnce(config, body, signal, useJsonMode);
    } catch (error) {
      lastError = error;
      const retryable = Boolean(error && error.retryable) && !['ABORTED', 'TIMEOUT', 'JSON_MODE_UNSUPPORTED'].includes(error.code);
      if (!retryable || attempt >= 2) throw error;
      await sleep(650 * Math.pow(2, attempt) + Math.floor(Math.random() * 250), signal);
    }
  }
  throw lastError || fail('翻译请求失败，请重试。', 'API_ERROR');
}

async function requestModel(config, messages, options, signal) {
  const opts = options || {};
  const maxTokens = opts.maxTokens || 2048;
  try {
    return await requestWithRetries(config, messages, { maxTokens, useJsonMode: true }, signal);
  } catch (error) {
    if (error && error.code === 'JSON_MODE_UNSUPPORTED') {
      return await requestWithRetries(config, messages, { maxTokens, useJsonMode: false }, signal);
    }
    throw error;
  }
}

/* --------------------------- Translations --------------------------- */

async function translateSelection(config, text, languageCode, options) {
  const opts = options || {};
  const map = await loadCache();
  const key = D.cacheKey(text, languageCode, config.model);
  if (!opts.skipCache) {
    const hit = readCache(map, key);
    if (hit && typeof hit.translation === 'string' && hit.translation.trim()) {
      return {
        translation: hit.translation,
        detectedLanguage: hit.detectedLanguage || '',
        cached: true
      };
    }
  }

  const messages = D.buildSelectionMessages(text, languageCode);
  const maxTokens = Math.min(4096, Math.max(512, text.length * 3));
  const content = await requestModel(config, messages, { maxTokens }, opts.signal);
  const parsed = D.parseSelectionPayload(D.parseJsonLoose(content));
  if (!opts.skipCache) await writeCache([[key, parsed]]);
  return { translation: parsed.translation, detectedLanguage: parsed.detectedLanguage, cached: false };
}

async function translateEntries(entries, config, languageCode, signal, depth) {
  const level = depth || 0;
  const output = new Map();
  if (!entries.length) return output;
  const groups = D.groupBatchItems(entries, MAX_BATCH_ITEMS, MAX_BATCH_CHARS);

  for (const group of groups) {
    const totalChars = group.reduce((sum, entry) => sum + entry.text.length, 0);
    const maxTokens = Math.min(12000, Math.max(768, Math.ceil(totalChars * 3) + 256));
    try {
      // Internal entries carry a numeric `uid`; map it to the `id` field the model prompt expects.
      const promptItems = group.map((entry) => ({ id: entry.uid, text: entry.text }));
      const content = await requestModel(config, D.buildBatchMessages(promptItems, languageCode), { maxTokens }, signal);
      const got = D.parseBatchPayload(D.parseJsonLoose(content));
      const missing = [];
      for (const entry of group) {
        const translated = got.get(String(entry.uid));
        if (translated) output.set(entry.uid, translated);
        else missing.push(entry);
      }
      if (missing.length === group.length) {
        throw fail('模型没有返回对应的译文，请重试。', 'MODEL_MISSING');
      }
      if (missing.length) {
        if (level >= 4) throw fail('模型未返回全部段落的译文，请重试。', 'MODEL_MISSING');
        const more = await translateEntries(missing, config, languageCode, signal, level + 1);
        for (const [uid, translated] of more) output.set(uid, translated);
      }
    } catch (error) {
      const formatError = error && ['BAD_JSON', 'INVALID_PAYLOAD', 'BAD_EMPTY', 'TRUNCATED', 'MODEL_MISSING'].includes(error.code);
      if (!formatError || level >= 4) throw error;
      if (group.length > 1) {
        const middle = Math.ceil(group.length / 2);
        const first = await translateEntries(group.slice(0, middle), config, languageCode, signal, level + 1);
        const second = await translateEntries(group.slice(middle), config, languageCode, signal, level + 1);
        for (const [uid, translated] of first) output.set(uid, translated);
        for (const [uid, translated] of second) output.set(uid, translated);
      } else {
        const retried = await translateEntries(group, config, languageCode, signal, level + 1);
        for (const [uid, translated] of retried) output.set(uid, translated);
      }
    }
  }
  return output;
}

async function translateBatch(config, items, languageCode, signal) {
  const map = await loadCache();
  const normalized = items.map((item) => ({ id: item.id, text: String(item.text).trim() }));
  for (const item of normalized) {
    if (!item.text) throw fail('批量翻译中存在空文本。', 'EMPTY_TEXT');
    if (item.text.length > MAX_ITEM_CHARS) throw fail('存在过长的段落，请缩短后重试。', 'TEXT_TOO_LONG');
  }

  const uniqueTexts = Array.from(new Set(normalized.map((item) => item.text)));
  const lookup = new Map();
  const pending = [];
  const cacheEntries = [];
  uniqueTexts.forEach((text, index) => {
    const key = D.cacheKey(text, languageCode, config.model);
    const hit = readCache(map, key);
    if (hit && typeof hit.translation === 'string' && hit.translation.trim()) {
      lookup.set(text, hit.translation);
    } else {
      pending.push({ uid: index, text });
    }
  });

  if (pending.length) {
    const translated = await translateEntries(pending, config, languageCode, signal, 0);
    for (const entry of pending) {
      const value = translated.get(entry.uid);
      if (typeof value !== 'string' || !value.trim()) {
        throw fail('模型未返回全部段落的译文，请重试。', 'MODEL_MISSING');
      }
      lookup.set(entry.text, value);
      cacheEntries.push([D.cacheKey(entry.text, languageCode, config.model), { translation: value, detectedLanguage: '' }]);
    }
    await writeCache(cacheEntries);
  }

  return normalized.map((item) => ({ id: item.id, text: lookup.get(item.text) }));
}

/* ------------------------- Badge / UI helpers ------------------------ */

function applyTabBadge(tabId, state, done, total, errorText) {
  if (!Number.isInteger(tabId)) return;
  let text = '';
  let color = '#4D6BFE';
  let title = 'DeepSeek 双语译';
  if (state === 'translating') {
    text = total > 0 ? Math.min(99, Math.round((done / total) * 100)) + '%' : '…';
    color = '#4D6BFE';
    title = total > 0 ? 'DeepSeek 双语译 · 正在翻译 ' + done + ' / ' + total : 'DeepSeek 双语译 · 正在翻译…';
  } else if (state === 'translated') {
    text = '译';
    color = '#4D6BFE';
    title = 'DeepSeek 双语译 · 已翻译 ' + done + ' 段';
  } else if (state === 'error') {
    text = '!';
    color = '#D92D20';
    title = 'DeepSeek 双语译 · 翻译中断' + (errorText ? '：' + String(errorText).slice(0, 60) : '');
  }
  chrome.action.setBadgeText({ tabId, text }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color }).catch(() => {});
  try { chrome.action.setBadgeTextColor({ tabId, color: '#FFFFFF' }).catch(() => {}); } catch (error) { /* ignore */ }
  chrome.action.setTitle({ tabId, title }).catch(() => {});
}

function handlePageState(message, sender) {
  if (!sender || !sender.tab || sender.frameId !== 0) return;
  applyTabBadge(sender.tab.id, message.state, Number(message.translated) || 0, Number(message.total) || 0, message.error || '');
}

/* -------------------------- Script injection ------------------------- */

async function ensureContentScript(tabId) {
  try {
    const pong = await chrome.tabs.sendMessage(tabId, { type: 'DSBT_PING' }, { frameId: 0 });
    if (pong && pong.ok) return true;
  } catch (error) { /* not injected yet */ }
  await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
  await chrome.scripting.executeScript({ target: { tabId }, files: ['shared.js', 'content.js'] });
  return true;
}

async function ensureAllFramesContent(tabId) {
  // 邮件正文/在线文档等 iframe 在加载后可能被 document.write 重写，单靠 manifest 的
  // all_frames/match_about_blank 不足以保证当前 document 仍有内容脚本；
  // 这里在开始整页翻译前向所有 frame 补注入一次（已有脚本的 frame 由内容脚本内的加载守卫直接跳过）。
  try {
    await chrome.scripting.insertCSS({ target: { tabId, allFrames: true }, files: ['content.css'] });
  } catch (error) { /* some restricted child frames may reject CSS injection */ }
  try {
    await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ['shared.js', 'content.js'] });
  } catch (error) { /* still broadcast to frames that already have the script */ }
}

async function sendToTabEnsuring(tabId, message, options) {
  await ensureContentScript(tabId);
  return chrome.tabs.sendMessage(tabId, message, Object.assign({ frameId: 0 }, options || {}));
}

/* --------------------------- Event wiring ---------------------------- */

async function setupMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_PAGE, title: '用 DeepSeek 双语翻译此页', contexts: ['page']
    }, () => void chrome.runtime.lastError);
    chrome.contextMenus.create({
      id: MENU_SELECTION, title: '用 DeepSeek 翻译所选文字', contexts: ['selection']
    }, () => void chrome.runtime.lastError);
  });
}

chrome.runtime.onInstalled.addListener(() => {
  secureStorage();
  ensureDefaultSettings();
  setupMenus();
});

chrome.runtime.onStartup.addListener(() => {
  secureStorage();
  setupMenus();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[SETTINGS_KEY]) void broadcastPublicSettings();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') applyTabBadge(tabId, 'idle', 0, 0, '');
});

chrome.tabs.onRemoved.addListener((tabId) => {
  for (const [key, entry] of inFlight) {
    if (entry && entry.tabId === tabId) {
      try { entry.controller.abort(); } catch (error) { /* ignore */ }
      inFlight.delete(key);
    }
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab || !Number.isInteger(tab.id)) return;
  if (info.menuItemId === MENU_SELECTION) {
    const text = typeof info.selectionText === 'string' ? info.selectionText.trim() : '';
    if (!text) return;
    const frameId = Number.isInteger(info.frameId) ? info.frameId : 0;
    void (async () => {
      try {
        // 右键划词可能发生在邮件正文 iframe 中，需要先确保该 frame 有内容脚本，再定向发送。
        await ensureAllFramesContent(tab.id);
        await chrome.tabs.sendMessage(tab.id, { type: 'DSBT_TRANSLATE_SELECTED_TEXT', text }, { frameId });
      } catch (error) { /* restricted pages and closed tabs are expected */ }
    })();
  } else if (info.menuItemId === MENU_PAGE) {
    sendToTabEnsuring(tab.id, { type: 'DSBT_TOGGLE_PAGE' }).catch(() => {});
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  try {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs[0];
    if (!tab || !Number.isInteger(tab.id)) return;
    if (command === 'toggle-bilingual') {
      await sendToTabEnsuring(tab.id, { type: 'DSBT_TOGGLE_PAGE' });
    } else if (command === 'translate-selection') {
      await sendToTabEnsuring(tab.id, { type: 'DSBT_TRANSLATE_CURRENT_SELECTION' });
    }
  } catch (error) { /* restricted pages and missing tabs are expected */ }
});

async function handleBackgroundMessage(message, sender) {
  switch (message.type) {
    case 'DSBT_GET_PUBLIC_SETTINGS': {
      return { ok: true, settings: D.publicSettings(await getSettings()) };
    }
    case 'DSBT_SET_TARGET_LANGUAGE': {
      if (!D.LANGUAGES.some((language) => language.code === message.targetLanguage)) {
        throw fail('不支持的目标语言。', 'BAD_LANGUAGE');
      }
      const current = await getSettings();
      const next = { ...current, targetLanguage: message.targetLanguage };
      await chrome.storage.local.set({ [SETTINGS_KEY]: next });
      return { ok: true, settings: D.publicSettings(next) };
    }
    case 'DSBT_SAVE_SETTINGS': {
      if (!isTrustedExtensionPage(sender)) throw fail('只能在扩展设置页保存配置。', 'FORBIDDEN');
      const current = await getSettings();
      const incoming = message.settings && typeof message.settings === 'object' ? message.settings : {};
      const raw = { ...current, ...incoming };
      if (!Object.prototype.hasOwnProperty.call(incoming, 'apiKey')) raw.apiKey = current.apiKey;
      const candidate = D.normalizeSettings(raw);
      try {
        candidate.baseUrl = D.normalizeBaseUrl(candidate.baseUrl);
      } catch (error) {
        if (error) error.field = 'baseUrl';
        throw error;
      }
      if (!candidate.model) {
        const error = fail('请填写模型 ID（官方 API 为 deepseek-flash）。', 'MISSING_MODEL');
        error.field = 'model';
        throw error;
      }
      if (!/^[A-Za-z0-9._:/-]{1,120}$/.test(candidate.model)) {
        const error = fail('模型 ID 只能包含字母、数字、点、冒号、斜杠、下划线和连字符。', 'BAD_MODEL');
        error.field = 'model';
        throw error;
      }
      await chrome.storage.local.set({ [SETTINGS_KEY]: candidate });
      return { ok: true, settings: candidate };
    }
    case 'DSBT_TEST_CONNECTION': {
      if (!isTrustedExtensionPage(sender)) throw fail('只能在扩展设置页测试连接。', 'FORBIDDEN');
      const current = await getSettings();
      const incoming = message.settings && typeof message.settings === 'object' ? message.settings : {};
      const raw = { ...current, ...incoming };
      if (!Object.prototype.hasOwnProperty.call(incoming, 'apiKey')) raw.apiKey = current.apiKey;
      const candidate = D.normalizeSettings(raw);
      candidate.baseUrl = D.normalizeBaseUrl(candidate.baseUrl);
      if (!candidate.apiKey) throw fail('请先填写 DeepSeek API Key，再测试连接。', 'MISSING_API_KEY');
      if (!candidate.model) throw fail('请先填写模型 ID，再测试连接。', 'MISSING_MODEL');
      const controller = new AbortController();
      const startedAt = Date.now();
      const result = await translateSelection(candidate, 'Hello, world!', candidate.targetLanguage, {
        signal: controller.signal,
        skipCache: true
      });
      return {
        ok: true,
        translation: result.translation,
        detectedLanguage: result.detectedLanguage || '',
        latencyMs: Date.now() - startedAt,
        model: candidate.model,
        displayModel: D.getModelDisplayName(candidate.model)
      };
    }
    case 'DSBT_TRANSLATE_TEXT': {
      const config = await getValidatedSettings();
      const text = typeof message.text === 'string' ? message.text.trim() : '';
      if (!text) throw fail('请输入要翻译的文字。', 'EMPTY_TEXT');
      if (text.length > MAX_SELECTION_CHARS) {
        throw fail('单次最多翻译 ' + MAX_SELECTION_CHARS + ' 个字符。请分段选择，或直接使用整页翻译。', 'TEXT_TOO_LONG');
      }
      const rid = normalizeRequestId(message.requestId);
      const controller = new AbortController();
      if (rid) inFlight.set(rid, { controller, tabId: sender && sender.tab ? sender.tab.id : undefined });
      try {
        const result = await translateSelection(config, text, config.targetLanguage, { signal: controller.signal });
        return { ok: true, ...result };
      } finally {
        if (rid) inFlight.delete(rid);
      }
    }
    case 'DSBT_TRANSLATE_BATCH': {
      const config = await getValidatedSettings();
      const items = message.items;
      if (!Array.isArray(items) || items.length === 0 || items.length > MAX_BATCH_ITEMS + 12) {
        throw fail('批量翻译请求无效。', 'BAD_BATCH');
      }
      const cleanItems = items.map((item) => {
        if (!item || typeof item !== 'object') throw fail('批量翻译请求无效。', 'BAD_BATCH');
        if (typeof item.id !== 'number' && typeof item.id !== 'string') throw fail('批量翻译请求缺少编号。', 'BAD_BATCH');
        if (typeof item.text !== 'string' || !item.text.trim()) throw fail('批量翻译请求包含空文本。', 'BAD_BATCH');
        return { id: item.id, text: item.text };
      });
      const rid = normalizeRequestId(message.requestId);
      const controller = new AbortController();
      if (rid) inFlight.set(rid, { controller, tabId: sender && sender.tab ? sender.tab.id : undefined });
      try {
        const results = await translateBatch(config, cleanItems, config.targetLanguage, controller.signal);
        return { ok: true, results };
      } finally {
        if (rid) inFlight.delete(rid);
      }
    }
    case 'DSBT_ABORT_REQUEST': {
      const rid = normalizeRequestId(message.requestId);
      const entry = rid ? inFlight.get(rid) : null;
      if (entry) {
        try { entry.controller.abort(); } catch (error) { /* ignore */ }
        return { ok: true, aborted: true };
      }
      return { ok: true, aborted: false };
    }
    case 'DSBT_CLEAR_CACHE': {
      if (!isTrustedExtensionPage(sender)) throw fail('只能在扩展设置页进行此操作。', 'FORBIDDEN');
      await clearCache();
      return { ok: true };
    }
    case 'DSBT_OPEN_OPTIONS': {
      await chrome.runtime.openOptionsPage();
      return { ok: true };
    }
    case 'DSBT_RELAY_FRAMES': {
      // 顶层内容脚本是整页翻译的协调者；它请求后台为所有 frame 准备脚本并广播 frame 命令。
      if (!sender || !sender.tab || sender.frameId !== 0) throw fail('只有顶层页面可以广播 frame 翻译命令。', 'FORBIDDEN');
      const command = message.command === 'restore' ? 'restore' : 'start';
      if (command === 'start') await ensureAllFramesContent(sender.tab.id);
      try {
        // 不传 frameId：Chrome 会把消息广播到该标签页的所有 frame；顶层内容脚本会忽略此消息。
        await chrome.tabs.sendMessage(sender.tab.id, { type: 'DSBT_FRAME_COMMAND', command, force: Boolean(message.force) });
      } catch (error) { /* no responsive child frame is fine */ }
      return { ok: true };
    }
    default:
      throw fail('未知的扩展请求。', 'UNKNOWN_MESSAGE');
  }
}

const BACKGROUND_TYPES = new Set([
  'DSBT_GET_PUBLIC_SETTINGS', 'DSBT_SET_TARGET_LANGUAGE', 'DSBT_SAVE_SETTINGS',
  'DSBT_TEST_CONNECTION', 'DSBT_TRANSLATE_TEXT', 'DSBT_TRANSLATE_BATCH',
  'DSBT_ABORT_REQUEST', 'DSBT_CLEAR_CACHE', 'DSBT_OPEN_OPTIONS', 'DSBT_RELAY_FRAMES'
]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return undefined;
  if (message.type === 'DSBT_PAGE_STATE') {
    handlePageState(message, sender);
    sendResponse({ ok: true });
    return undefined;
  }
  if (!BACKGROUND_TYPES.has(message.type)) return undefined;
  handleBackgroundMessage(message, sender)
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse(serializableError(error)));
  return true;
});

