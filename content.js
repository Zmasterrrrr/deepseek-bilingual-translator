/* DeepSeek 双语译 — content script */
(() => {
  'use strict';
  if (globalThis.__DSBT_CONTENT_LOADED__) return;
  globalThis.__DSBT_CONTENT_LOADED__ = true;
  const D = globalThis.DSBT;
  if (!D) return;

  const IS_TOP_FRAME = (() => { try { return window === window.top; } catch (error) { return false; } })();

  const SHADOW_CSS = "\n*, *::before, *::after { box-sizing: border-box; }\n[hidden] { display: none !important; }\nbutton { font-family: inherit; }\n.sel-chip {\n  position: fixed;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  height: 34px;\n  padding: 0 11px 0 5px;\n  border: 0;\n  border-radius: 999px;\n  background: #101828;\n  color: #ffffff;\n  font: 600 12px/1 \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", sans-serif;\n  letter-spacing: .02em;\n  box-shadow: 0 8px 24px rgba(16, 24, 40, .24), 0 0 0 1px rgba(255, 255, 255, .08);\n  cursor: pointer;\n  pointer-events: auto;\n  animation: dsbt-chip-in .16s ease-out both;\n  transition: transform .16s ease, box-shadow .16s ease, background .16s ease;\n}\n.sel-chip:hover { background: #1d2939; transform: translateY(-1px); box-shadow: 0 10px 28px rgba(16, 24, 40, .28), 0 0 0 1px rgba(255, 255, 255, .12); }\n.sel-chip:active { transform: translateY(0); }\n.sel-chip:focus-visible { outline: 2px solid #84a1ff; outline-offset: 2px; }\n.chip-orb {\n  width: 24px;\n  height: 24px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border-radius: 50%;\n  background: linear-gradient(135deg, #6f8cff, #3550e8);\n  color: #fff;\n  font: 700 11px/1 \"Microsoft YaHei UI\", sans-serif;\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .22);\n}\n.sel-card {\n  position: fixed;\n  width: min(368px, calc(100vw - 24px));\n  max-height: calc(100vh - 24px);\n  overflow: auto;\n  padding: 15px 15px 13px;\n  border: 1px solid #e4e7ec;\n  border-radius: 18px;\n  background: #ffffff;\n  color: #101828;\n  box-shadow: 0 24px 64px rgba(16, 24, 40, .24), 0 2px 8px rgba(16, 24, 40, .08);\n  font: 400 13px/1.5 \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", sans-serif;\n  text-align: left;\n  pointer-events: auto;\n  animation: dsbt-card-in .18s ease-out both;\n  scrollbar-width: thin;\n}\n.card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }\n.brand { display: flex; align-items: center; gap: 9px; min-width: 0; }\n.brand-mark {\n  width: 32px; height: 32px; flex: 0 0 32px;\n  display: inline-flex; align-items: center; justify-content: center;\n  border-radius: 10px;\n  background: linear-gradient(135deg, #1c2e88 0%, #4262ff 55%, #7f99ff 100%);\n  color: #fff; font: 700 15px/1 \"Microsoft YaHei UI\", sans-serif;\n  box-shadow: 0 4px 10px rgba(77, 107, 254, .28);\n}\n.brand-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }\n.brand-copy strong { font: 650 14px/1.2 \"Segoe UI\", \"Microsoft YaHei UI\", sans-serif; color: #101828; }\n.brand-copy span { font-size: 11px; color: #667085; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.icon-x {\n  width: 28px; height: 28px; flex: 0 0 28px; padding: 0;\n  border: 0; border-radius: 9px; background: transparent; color: #667085;\n  font: 400 22px/1 Arial, sans-serif; cursor: pointer;\n  display: inline-flex; align-items: center; justify-content: center;\n}\n.icon-x:hover { background: #f2f4f7; color: #101828; }\n.icon-x:focus-visible { outline: 2px solid #4d6bfe; outline-offset: 2px; }\n.card-source {\n  margin-top: 12px; padding: 9px 11px;\n  border-radius: 10px; background: #f5f7fb;\n  color: #475467; font-size: 12.5px; line-height: 1.6;\n  white-space: pre-wrap; overflow-wrap: anywhere;\n  max-height: 104px; overflow: auto;\n  scrollbar-width: thin;\n}\n.rule { height: 1px; margin: 12px 0 10px; background: linear-gradient(90deg, #e4e7ec, rgba(228, 231, 236, 0)); }\n.result-row { display: flex; align-items: flex-start; gap: 9px; min-height: 24px; }\n.card-result {\n  flex: 1; min-width: 0; color: #101828; font-size: 14.5px; font-weight: 500;\n  line-height: 1.72; white-space: pre-wrap; overflow-wrap: anywhere;\n}\n.spinner {\n  width: 16px; height: 16px; flex: 0 0 16px; margin-top: 5px;\n  border: 2px solid #dfe4ff; border-top-color: #4d6bfe; border-radius: 50%;\n  animation: dsbt-spin .8s linear infinite;\n}\n.card-error {\n  color: #b42318; background: #fef3f2; border: 1px solid #fee4e2;\n  border-radius: 10px; padding: 8px 10px; font-size: 12.5px; line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n.card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 12px; }\n.card-meta { color: #98a2b3; font-size: 10.5px; letter-spacing: .01em; }\n.foot-actions { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; }\n.pill-btn {\n  height: 28px; padding: 0 10px; border: 1px solid #e4e7ec; border-radius: 8px;\n  background: #fff; color: #344054; font: 600 11.5px/1 \"Segoe UI\", \"Microsoft YaHei UI\", sans-serif;\n  cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease;\n}\n.pill-btn:hover { background: #f5f7ff; border-color: #c7d2fe; color: #2c46d9; }\n.pill-btn:focus-visible { outline: 2px solid #4d6bfe; outline-offset: 2px; }\n.pill-btn.accent { background: #4d6bfe; border-color: #4d6bfe; color: #fff; }\n.pill-btn.accent:hover { background: #3c56e8; border-color: #3c56e8; color: #fff; }\n.page-toast {\n  position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);\n  display: flex; align-items: center; gap: 8px;\n  max-width: min(560px, calc(100vw - 32px));\n  padding: 10px 12px 10px 14px; border-radius: 999px;\n  background: #101828; color: #fff;\n  box-shadow: 0 14px 36px rgba(16, 24, 40, .28), 0 0 0 1px rgba(255, 255, 255, .08);\n  font: 600 12.5px/1.4 \"Segoe UI\", \"Microsoft YaHei UI\", \"PingFang SC\", sans-serif;\n  pointer-events: auto;\n  animation: dsbt-toast-in .22s ease-out both;\n}\n#toast-text { min-width: 0; overflow-wrap: anywhere; }\n.toast-spinner {\n  width: 13px; height: 13px; flex: 0 0 13px;\n  border: 2px solid rgba(255, 255, 255, .28); border-top-color: #ffffff; border-radius: 50%;\n  animation: dsbt-spin .8s linear infinite;\n}\n.toast-action {\n  margin-left: 4px; padding: 5px 10px; border: 0; border-radius: 999px;\n  background: rgba(255, 255, 255, .14); color: #fff;\n  font: 600 11.5px/1 \"Segoe UI\", \"Microsoft YaHei UI\", sans-serif;\n  cursor: pointer; white-space: nowrap;\n}\n.toast-action:hover { background: rgba(255, 255, 255, .24); }\n.toast-action:focus-visible { outline: 2px solid #a5b8ff; outline-offset: 2px; }\n@keyframes dsbt-spin { to { transform: rotate(360deg); } }\n@keyframes dsbt-chip-in { from { opacity: 0; transform: translateY(4px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }\n@keyframes dsbt-card-in { from { opacity: 0; transform: translateY(6px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }\n@keyframes dsbt-toast-in { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }\n@media (prefers-reduced-motion: reduce) {\n  .sel-chip, .sel-card, .page-toast { animation: none; }\n  .sel-chip, .pill-btn { transition: none; }\n}\n";
  const SHADOW_HTML = "<button id=\"sel-chip\" class=\"sel-chip\" type=\"button\" hidden aria-label=\"使用 DeepSeek 翻译所选文字\">\n  <span class=\"chip-orb\">译</span><span class=\"chip-text\">翻译</span>\n</button>\n<section id=\"sel-card\" class=\"sel-card\" role=\"dialog\" aria-labelledby=\"card-title\" hidden>\n  <header class=\"card-head\">\n    <div class=\"brand\">\n      <span class=\"brand-mark\">译</span>\n      <div class=\"brand-copy\"><strong id=\"card-title\">DeepSeek 翻译</strong><span id=\"card-lang\">→ 简体中文</span></div>\n    </div>\n    <button id=\"card-close\" type=\"button\" class=\"icon-x\" aria-label=\"关闭\" title=\"关闭\">×</button>\n  </header>\n  <div id=\"card-source\" class=\"card-source\"></div>\n  <div class=\"rule\"></div>\n  <div class=\"result-row\"><div id=\"card-status\" class=\"spinner\" hidden></div><div id=\"card-result\" class=\"card-result\" aria-live=\"polite\"></div></div>\n  <div id=\"card-error\" class=\"card-error\" role=\"alert\" hidden></div>\n  <footer class=\"card-foot\">\n    <span id=\"card-meta\" class=\"card-meta\">DeepSeek V4.1 Flash</span>\n    <div class=\"foot-actions\">\n      <button id=\"card-action\" type=\"button\" class=\"pill-btn accent\" hidden></button>\n      <button id=\"card-copy\" type=\"button\" class=\"pill-btn\" hidden>复制译文</button>\n      <button id=\"card-retry\" type=\"button\" class=\"pill-btn\" hidden>重试</button>\n    </div>\n  </footer>\n</section>\n<div id=\"page-toast\" class=\"page-toast\" role=\"status\" aria-live=\"polite\" hidden>\n  <span id=\"toast-spinner\" class=\"toast-spinner\" hidden></span>\n  <span id=\"toast-text\"></span>\n  <button id=\"toast-action\" type=\"button\" class=\"toast-action\" hidden></button>\n</div>";

  // Be inclusive: navigation, footer, buttons, labels and form prose are useful UI text too.
  // Only non-text/code, invisible/accessibility-only, control values and math renderers are skipped.
  const SKIP_SELECTOR = '[data-dsbt-ignore], script, style, noscript, template, textarea, input, select, option, code, pre, kbd, samp, svg, math, canvas, [contenteditable=""], [contenteditable="true"], [translate="no"], [aria-hidden="true"], .screenreader-only, .sr-only, .visually-hidden, .katex, .katex-mathml, mjx-container, .MathJax, .MathJax_SVG, .MathJax_Display, .MathJax_Preview';
  const SEMANTIC_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, dt, dd, figcaption, caption, th, td, summary, legend, [role="heading"], [role="paragraph"], [role="listitem"], [role="menuitem"], [role="tab"]';
  const INTERACTIVE_SELECTOR = 'a, button, label, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"]';
  const MATH_SCRIPT_TYPE = /^math\/tex(?:\s*;|$)/i;
  const MATH_TOKEN_PATTERN = /⟦MATH_[0-9a-f]{8}⟧/g;
  const BLOCK_TAGS = new Set(['DIV', 'SECTION', 'ARTICLE', 'MAIN', 'ASIDE', 'HEADER', 'FOOTER', 'NAV', 'FORM', 'FIELDSET', 'FIGURE', 'UL', 'OL', 'DL', 'TABLE', 'TBODY', 'TR', 'THEAD', 'TFOOT', 'DETAILS', 'CENTER', 'ADDRESS', 'LEGEND']);
  const CONFIG_ERROR_CODES = new Set(['MISSING_API_KEY', 'INVALID_URL', 'UNAUTHORIZED', 'INSUFFICIENT_BALANCE', 'FORBIDDEN', 'NOT_FOUND', 'MISSING_MODEL']);
  const FALLBACK_PUBLIC = Object.assign({}, D.publicSettings(D.DEFAULT_SETTINGS));

  let settings = Object.assign({}, FALLBACK_PUBLIC);
  let resolveSettingsReady;
  const settingsReady = new Promise((resolve) => { resolveSettingsReady = resolve; });

  let pageState = 'idle';
  let total = 0;
  let completed = 0;
  let pageError = '';
  let generation = 0;
  let unitCounter = 0;
  let requestCounter = 0;
  const activeRequestIds = new Set();

  let dynamicTimer = null;
  let dynamicRunning = false;
  let observer = null;

  let host = null;
  let shadow = null;
  let ui = null;
  let pendingSelection = null;
  let cardAnchor = null;
  let cardToken = 0;
  let currentSelectionText = '';
  let activeSelectionRequestId = null;
  let cardActionHandler = null;
  let toastTimer = null;
  let toastActionHandler = null;

  function sendRuntime(message) {
    try {
      const result = chrome.runtime.sendMessage(message);
      if (result && typeof result.then === 'function') {
        return result.catch((error) => ({
          ok: false,
          error: (error && error.message) ? error.message : '扩展后台暂时不可用，请重试。',
          code: 'RUNTIME_ERROR'
        }));
      }
      return Promise.resolve(result);
    } catch (error) {
      return Promise.resolve({
        ok: false,
        error: (error && error.message) ? error.message : '扩展后台暂时不可用，请重试。',
        code: 'RUNTIME_ERROR'
      });
    }
  }

  function relayFrames(command, force) {
    if (!IS_TOP_FRAME) return;
    void sendRuntime({ type: 'DSBT_RELAY_FRAMES', command, force: Boolean(force) });
  }

  function getStatePayload() {
    return {
      ok: true,
      state: pageState,
      translated: completed,
      total: total,
      error: pageError,
      targetLanguage: settings.targetLanguage,
      hasApiKey: Boolean(settings.hasApiKey)
    };
  }

  function emitState() {
    const payload = getStatePayload();
    delete payload.ok;
    void sendRuntime(Object.assign({ type: 'DSBT_PAGE_STATE' }, payload));
  }

  function normalizeError(error) {
    if (error && error.userMessage) return error;
    const message = (error && error.message) ? error.message : '翻译失败，请重试。';
    return { message, code: (error && error.code) || 'ERROR' };
  }

  /* ----------------------------- Shadow UI ----------------------------- */

  function initUI() {
    if (host && host.isConnected) return;
    // 被复用的 about:blank iframe 可能用 document.open()/write() 换过文档：
    // 此时旧 host 已脱离文档，需要在新 document 上重新创建 Shadow UI。
    if (!host || !host.isConnected) {
      host = null; shadow = null; ui = null; pendingSelection = null; cardAnchor = null; currentSelectionText = '';
    }
    host = document.createElement('div');
    host.id = 'dsbt-extension-root';
    host.setAttribute('data-dsbt-ignore', 'ui');
    host.style.cssText = 'all: initial !important; display: block !important; position: fixed !important; top: 0 !important; left: 0 !important; width: 0 !important; height: 0 !important; z-index: 2147483647 !important; pointer-events: none !important;';
    shadow = host.attachShadow({ mode: 'open' });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(SHADOW_CSS);
      shadow.adoptedStyleSheets = [sheet];
    } catch (error) {
      const style = document.createElement('style');
      style.textContent = SHADOW_CSS;
      shadow.appendChild(style);
    }
    const wrapper = document.createElement('div');
    wrapper.innerHTML = SHADOW_HTML;
    shadow.appendChild(wrapper);
    ui = {
      chip: shadow.getElementById('sel-chip'),
      card: shadow.getElementById('sel-card'),
      cardClose: shadow.getElementById('card-close'),
      cardLang: shadow.getElementById('card-lang'),
      cardSource: shadow.getElementById('card-source'),
      cardStatus: shadow.getElementById('card-status'),
      cardResult: shadow.getElementById('card-result'),
      cardError: shadow.getElementById('card-error'),
      cardMeta: shadow.getElementById('card-meta'),
      cardAction: shadow.getElementById('card-action'),
      cardCopy: shadow.getElementById('card-copy'),
      cardRetry: shadow.getElementById('card-retry'),
      toast: shadow.getElementById('page-toast'),
      toastSpinner: shadow.getElementById('toast-spinner'),
      toastText: shadow.getElementById('toast-text'),
      toastAction: shadow.getElementById('toast-action')
    };
    ui.chip.addEventListener('mousedown', (event) => event.preventDefault());
    ui.chip.addEventListener('click', onChipClick);
    ui.cardClose.addEventListener('click', closeCard);
    ui.cardCopy.addEventListener('click', copyCardTranslation);
    ui.cardRetry.addEventListener('click', onCardRetry);
    ui.cardAction.addEventListener('click', () => { if (typeof cardActionHandler === 'function') cardActionHandler(); });
    ui.toastAction.addEventListener('click', () => { if (typeof toastActionHandler === 'function') toastActionHandler(); });
    (document.documentElement || document.body).appendChild(host);
  }

  function isInsideUI(event) {
    return Boolean(host && typeof event.composedPath === 'function' && event.composedPath().includes(host));
  }

  function copyRect(rect) {
    if (!rect) return null;
    const left = Number(rect.left) || 0;
    const top = Number(rect.top) || 0;
    const width = Number(rect.width) || Math.max(0, (Number(rect.right) || 0) - left);
    const height = Number(rect.height) || Math.max(0, (Number(rect.bottom) || 0) - top);
    const right = Number(rect.right) || (left + width);
    const bottom = Number(rect.bottom) || (top + height);
    return { left, top, right, bottom, width, height };
  }

  function defaultAnchorRect() {
    const width = Math.min(360, Math.max(260, window.innerWidth - 24));
    const left = Math.max(12, (window.innerWidth - width) / 2);
    const top = Math.max(40, window.innerHeight * 0.24);
    return { left, top, right: left + width, bottom: top + 30, width, height: 30 };
  }

  function getSelectionInfoFromWindow() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
    const text = selection.toString().replace(/\u00a0/g, ' ').trim();
    if (!text || !/\p{L}/u.test(text)) return null;
    const anchorNode = selection.anchorNode;
    const anchorEl = anchorNode ? (anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement) : null;
    if (anchorEl && anchorEl.closest && anchorEl.closest('[data-dsbt-ignore]')) return null;
    let rect = null;
    try {
      const range = selection.getRangeAt(0);
      const rects = Array.from(range.getClientRects()).filter((item) => item.width > 0 && item.height > 0);
      rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    } catch (error) { return null; }
    const copied = copyRect(rect);
    if (!copied || copied.width <= 0 || copied.height <= 0) return null;
    return { text, rect: copied };
  }

  function placeChip(rect) {
    initUI();
    ui.chip.hidden = false;
    const chipWidth = ui.chip.offsetWidth;
    const chipHeight = ui.chip.offsetHeight;
    const margin = 8;
    let left = rect.right - chipWidth + 18;
    left = Math.min(window.innerWidth - chipWidth - margin, Math.max(margin, left));
    let top = rect.bottom + 8;
    if (top + chipHeight > window.innerHeight - margin) top = rect.top - chipHeight - 8;
    top = Math.min(window.innerHeight - chipHeight - margin, Math.max(margin, top));
    ui.chip.style.left = Math.round(left) + 'px';
    ui.chip.style.top = Math.round(top) + 'px';
  }

  function scheduleSelectionChip() {
    window.setTimeout(() => {
      if (!settings.selectionTrigger) return;
      const info = getSelectionInfoFromWindow();
      if (!info) { if (ui) ui.chip.hidden = true; pendingSelection = null; return; }
      if (D.shouldSkipForTarget(info.text, settings.targetLanguage)) {
        if (ui) ui.chip.hidden = true;
        pendingSelection = null;
        return;
      }
      pendingSelection = info;
      placeChip(info.rect);
    }, 0);
  }

  function onChipClick() {
    if (!pendingSelection) return;
    const selection = pendingSelection;
    pendingSelection = null;
    initUI();
    ui.chip.hidden = true;
    void translateSelection(selection.text, selection.rect);
  }

  function onDocumentMouseUp(event) {
    if (event.button !== 0 || isInsideUI(event) || !settings.selectionTrigger) return;
    scheduleSelectionChip();
  }

  function onDocumentMouseDown(event) {
    if (isInsideUI(event)) return;
    if (ui) ui.chip.hidden = true;
    pendingSelection = null;
    if (ui && !ui.card.hidden) closeCard();
  }

  function onDocumentKeyUp(event) {
    if (event.key === 'Shift' || event.shiftKey) {
      if (settings.selectionTrigger) scheduleSelectionChip();
    }
  }

  function onDocumentKeyDown(event) {
    if (event.key === 'Escape') {
      if (ui) ui.chip.hidden = true;
      pendingSelection = null;
      if (ui && !ui.card.hidden) closeCard();
    }
  }

  function onWindowScroll() {
    if (ui) ui.chip.hidden = true;
    pendingSelection = null;
  }

  function onWindowResize() {
    if (ui) ui.chip.hidden = true;
    pendingSelection = null;
    repositionCard();
  }

  function positionCard(anchor) {
    if (!ui || !anchor || ui.card.hidden) return;
    const margin = 12;
    const width = ui.card.offsetWidth;
    const height = ui.card.offsetHeight;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    let left = Math.min(Math.max(margin, anchor.left), Math.max(margin, viewportWidth - width - margin));
    let top = anchor.bottom + 12;
    if (top + height > viewportHeight - margin) {
      const above = anchor.top - height - 12;
      top = above >= margin ? above : Math.max(margin, viewportHeight - height - margin);
    }
    ui.card.style.left = Math.round(left) + 'px';
    ui.card.style.top = Math.round(top) + 'px';
  }

  function repositionCard() {
    if (ui && !ui.card.hidden && cardAnchor) positionCard(cardAnchor);
  }

  function setCardAction(label, handler) {
    if (!ui) return;
    cardActionHandler = handler;
    ui.cardAction.hidden = !label;
    ui.cardAction.textContent = label || '';
  }

  function showCardError(message, code, canRetry) {
    if (!ui) return;
    ui.cardStatus.hidden = true;
    ui.cardResult.textContent = '';
    ui.cardCopy.hidden = true;
    ui.cardError.hidden = false;
    ui.cardError.textContent = message;
    ui.cardRetry.hidden = !canRetry;
    ui.cardAction.hidden = true;
    cardActionHandler = null;
    repositionCard();
  }

  function abortSelectionRequest() {
    if (activeSelectionRequestId) {
      void sendRuntime({ type: 'DSBT_ABORT_REQUEST', requestId: activeSelectionRequestId });
      activeSelectionRequestId = null;
    }
  }

  function closeCard() {
    if (!ui) return;
    cardToken += 1;
    abortSelectionRequest();
    ui.card.hidden = true;
    currentSelectionText = '';
    cardAnchor = null;
    cardActionHandler = null;
  }

  function onCardRetry() {
    if (!currentSelectionText) return;
    void translateSelection(currentSelectionText, cardAnchor || defaultAnchorRect());
  }

  async function translateSelection(text, anchorRect) {
    initUI();
    await settingsReady;
    const value = String(text || '').replace(/\u00a0/g, ' ').trim();
    if (!value) return;
    abortSelectionRequest();
    const token = ++cardToken;
    currentSelectionText = value;
    cardAnchor = copyRect(anchorRect) || defaultAnchorRect();
    ui.chip.hidden = true;
    pendingSelection = null;
    ui.card.hidden = false;
    ui.cardError.hidden = true;
    ui.cardError.textContent = '';
    ui.cardResult.textContent = '';
    ui.cardCopy.hidden = true;
    ui.cardRetry.hidden = true;
    ui.cardAction.hidden = true;
    cardActionHandler = null;
    ui.cardSource.textContent = value;
    const language = D.languageByCode(settings.targetLanguage);
    ui.cardLang.textContent = '→ ' + language.nativeName;
    ui.cardMeta.textContent = D.getModelDisplayName(settings.model);
    ui.cardStatus.hidden = true;
    positionCard(cardAnchor);

    if (value.length > D.MAX_SELECTION_CHARS) {
      showCardError('所选文字超过 ' + D.MAX_SELECTION_CHARS + ' 个字符，请分段选择，或直接使用整页双语翻译。', 'TEXT_TOO_LONG', false);
      return;
    }

    if (!settings.hasApiKey) {
      showCardError('还没有配置 DeepSeek API Key。请到扩展设置中填写后再试。', 'MISSING_API_KEY', false);
      setCardAction('去设置', () => { void sendRuntime({ type: 'DSBT_OPEN_OPTIONS' }); });
      return;
    }

    ui.cardStatus.hidden = false;
    ui.cardMeta.textContent = D.getModelDisplayName(settings.model) + ' · 正在翻译…';
    const requestId = 'sel_' + Date.now() + '_' + (++requestCounter);
    activeSelectionRequestId = requestId;
    const startedAt = performance.now();
    const response = await sendRuntime({ type: 'DSBT_TRANSLATE_TEXT', text: value, requestId });
    if (token !== cardToken) return;
    if (activeSelectionRequestId === requestId) activeSelectionRequestId = null;
    ui.cardStatus.hidden = true;
    const elapsed = Math.max(0.1, (performance.now() - startedAt) / 1000).toFixed(1) + ' 秒';

    if (response && response.ok) {
      ui.cardError.hidden = true;
      ui.cardResult.textContent = response.translation;
      ui.cardCopy.hidden = false;
      ui.cardRetry.hidden = true;
      ui.cardAction.hidden = true;
      cardActionHandler = null;
      ui.cardMeta.textContent = D.getModelDisplayName(settings.model) + ' · ' + elapsed + (response.cached ? ' · 缓存命中' : '');
      ui.cardLang.textContent = '→ ' + language.nativeName + (response.detectedLanguage ? ' · 检测到 ' + response.detectedLanguage : '');
      repositionCard();
    } else {
      const code = (response && response.code) || 'ERROR';
      const message = (response && response.error) || '翻译失败，请重试。';
      const canRetry = !CONFIG_ERROR_CODES.has(code);
      ui.cardMeta.textContent = D.getModelDisplayName(settings.model);
      ui.cardLang.textContent = '→ ' + language.nativeName;
      showCardError(message, code, canRetry);
      if (CONFIG_ERROR_CODES.has(code)) {
        setCardAction('去设置', () => { void sendRuntime({ type: 'DSBT_OPEN_OPTIONS' }); });
      }
    }
  }

  function legacyCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('data-dsbt-ignore', 'ui-copy');
    area.setAttribute('readonly', '');
    area.style.cssText = 'position: fixed !important; left: -9999px !important; top: 0 !important; opacity: 0 !important; pointer-events: none !important;';
    (document.body || document.documentElement).appendChild(area);
    area.focus();
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  }

  async function copyCardTranslation() {
    if (!ui) return;
    const text = ui.cardResult.textContent || '';
    if (!text) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (error) {
      ok = legacyCopy(text);
    }
    const previous = ui.cardCopy.textContent;
    ui.cardCopy.textContent = ok ? '已复制 ✓' : '复制失败';
    window.setTimeout(() => { if (ui && ui.cardCopy.textContent !== previous) ui.cardCopy.textContent = previous; }, 1300);
  }

  /* ----------------------------- Toast UI ------------------------------ */

  function showToast(message, options) {
    initUI();
    const opts = options || {};
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    ui.toastText.textContent = message;
    ui.toastSpinner.hidden = !opts.loading;
    ui.toastAction.hidden = !opts.actionLabel;
    toastActionHandler = typeof opts.onAction === 'function' ? opts.onAction : null;
    if (opts.actionLabel) ui.toastAction.textContent = opts.actionLabel;
    ui.toast.hidden = false;
    if (opts.timeout) {
      toastTimer = window.setTimeout(() => {
        if (ui) ui.toast.hidden = true;
        toastActionHandler = null;
        toastTimer = null;
      }, opts.timeout);
    }
  }

  function hideToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (ui) ui.toast.hidden = true;
    toastActionHandler = null;
  }

  function showProgressToast() {
    if (!IS_TOP_FRAME) return;
    if (pageState !== 'translating') return;
    showToast(total > 0 ? '正在双语翻译 ' + completed + ' / ' + total + '…' : '正在准备双语翻译…', {
      loading: true,
      actionLabel: '停止',
      onAction: () => restorePage({ message: '已停止翻译，原文已还原。' })
    });
  }

  function showErrorToast() {
    showToast('翻译中断：' + (pageError || '请稍后重试。'), {
      actionLabel: '重试',
      onAction: () => { void startPageTranslation('retry'); },
      timeout: 10000
    });
  }

  /* --------------------------- Page translation ------------------------ */

  function abortActiveRequests() {
    for (const requestId of activeRequestIds) {
      void sendRuntime({ type: 'DSBT_ABORT_REQUEST', requestId });
    }
    activeRequestIds.clear();
  }

  function clearPageTranslations() {
    document.querySelectorAll('[data-dsbt-ignore="translation"]').forEach((node) => node.remove());
    document.querySelectorAll('[data-dsbt-translated]').forEach((element) => {
      element.removeAttribute('data-dsbt-translated');
      element.removeAttribute('data-dsbt-block-uid');
    });
  }

  function isElementVisible(element) {
    try {
      if (typeof element.checkVisibility === 'function') {
        if (!element.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return false;
      } else {
        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
      }
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    } catch (error) {
      return false;
    }
  }

  function findUnitBlock(start, scope) {
    const node = start && start.nodeType === 1 ? start : (start ? start.parentElement : null);
    if (!node) return null;
    let block = node.closest(SEMANTIC_SELECTOR);
    if (block && (!scope || scope.contains(block))) {
      if (block !== scope && block !== document.body && block !== document.documentElement) return block;
    }
    let cursor = node;
    while (cursor && cursor !== scope && cursor !== document.body) {
      if (typeof cursor.matches === 'function' && cursor.matches(INTERACTIVE_SELECTOR)) { block = cursor; break; }
      if (BLOCK_TAGS.has(cursor.tagName)) { block = cursor; break; }
      cursor = cursor.parentElement;
    }
    if (!block || block === scope || block === document.body || block === document.documentElement) return null;
    return block;
  }

  function topLevelChild(block, node) {
    let cursor = node;
    while (cursor && cursor.parentNode && cursor.parentNode !== block) cursor = cursor.parentNode;
    return cursor && cursor.parentNode === block ? cursor : null;
  }

  function makeMathToken(tex) {
    return '⟦MATH_' + D.fnv1a64(String(tex || '')).slice(0, 8) + '⟧';
  }

  function findRenderedMathForScript(script) {
    let sibling = script.previousElementSibling;
    while (sibling) {
      if (sibling.matches && sibling.matches('.MathJax_SVG, .MathJax_Display, .MathJax_Chrome, .MathJax_MathML, .katex, mjx-container, .MathJax')) return sibling;
      if (sibling.matches && sibling.matches('.MathJax_Preview')) { sibling = sibling.previousElementSibling; continue; }
      break;
    }
    return null;
  }

  function isCompactTranslation(element) {
    try {
      if (element.matches('a, button, label, th, summary, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"]')) return true;
      if (element.closest('nav, [role="navigation"], aside, [role="complementary"], #section-tabs, #header, .ic-app-header, footer, [role="contentinfo"]')) return true;
    } catch (error) { return false; }
    return false;
  }

  function collectPageUnits(root) {
    const scope = root || document.body;
    if (!scope) return [];
    const groups = new Map();
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();

    while (node) {
      const current = node;
      node = walker.nextNode();
      const raw = current.nodeValue;
      if (!raw || !raw.trim()) continue;
      const parent = current.parentElement;
      if (!parent) continue;
      if (parent.closest('#dsbt-extension-root, [data-dsbt-ignore="translation"]')) continue;

      // MathJax v2 leaves a TeX source node next to its rendered SVG/CHTML.
      // Turn that formula into a stable token so it stays inside the translated sentence.
      const isMathScript = parent.tagName === 'SCRIPT' && MATH_SCRIPT_TYPE.test(parent.getAttribute('type') || '');
      if (isMathScript) {
        if (parent.closest('.screenreader-only, .sr-only, .visually-hidden, [aria-hidden="true"]')) continue;
        const block = findUnitBlock(parent, scope);
        if (!block || block.hasAttribute('data-dsbt-translated')) continue;
        const rendered = findRenderedMathForScript(parent);
        if (!rendered) continue;
        const mathRect = rendered.getBoundingClientRect();
        if (mathRect.width <= 0 || mathRect.height <= 0) continue;
        const token = makeMathToken(raw);
        let group = groups.get(block);
        if (!group) { group = { parts: [], anchor: null, math: [] }; groups.set(block, group); }
        group.parts.push(token);
        group.math.push({ token, rendered });
        const anchor = topLevelChild(block, parent);
        if (anchor) group.anchor = anchor;
        continue;
      }

      if (parent.closest(SKIP_SELECTOR)) continue;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.width <= 2 && rect.height <= 2) continue;
      if (rect.right < -200 || rect.bottom < -200) continue;
      const block = findUnitBlock(parent, scope);
      if (!block || block.hasAttribute('data-dsbt-translated')) continue;

      let group = groups.get(block);
      if (!group) { group = { parts: [], anchor: null, math: [] }; groups.set(block, group); }
      group.parts.push(raw);
      const anchor = topLevelChild(block, current);
      if (anchor) group.anchor = anchor;
    }

    const units = [];
    for (const [element, group] of groups) {
      if (element.hasAttribute('data-dsbt-translated')) continue;
      if (!isElementVisible(element)) continue;
      const text = group.parts.join('').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      const textWithoutMath = text.replace(MATH_TOKEN_PATTERN, ' ').trim();
      if (text.length < 2 || text.length > D.MAX_ITEM_CHARS) continue;
      if (textWithoutMath.length < 2 || !/\p{L}/u.test(textWithoutMath)) continue;
      if (D.shouldSkipForTarget(textWithoutMath, settings.targetLanguage)) continue;
      units.push({ uid: ++unitCounter, el: element, text, anchor: group.anchor, math: group.math });
    }
    return units;
  }

  function styleTranslationSpan(span, element, languageCode, compact) {
    const headingMatch = /^H([1-6])$/.exec(element.tagName);
    const headingRole = element.getAttribute('role') === 'heading';
    let baseSize = 16;
    try { baseSize = parseFloat(window.getComputedStyle(element).fontSize) || 16; } catch (error) { baseSize = 16; }
    if (compact) {
      // List items often inherit a large body font while their link/button label is small.
      try {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        let textNode = walker.nextNode();
        while (textNode) {
          if (textNode.nodeValue.trim() && textNode.parentElement) {
            const candidate = parseFloat(window.getComputedStyle(textNode.parentElement).fontSize);
            if (candidate) { baseSize = candidate; break; }
          }
          textNode = walker.nextNode();
        }
      } catch (error) { /* keep block size */ }
    }
    let size = baseSize * 0.94;
    if (compact) {
      size = Math.max(11, Math.min(13, baseSize * 0.86));
    } else if (headingMatch) {
      const ratios = { 1: 0.56, 2: 0.66, 3: 0.76, 4: 0.82, 5: 0.88, 6: 0.92 };
      size = Math.max(15, Math.min(26, baseSize * ratios[headingMatch[1]]));
    } else if (headingRole) {
      size = Math.max(15, Math.min(24, baseSize * 0.72));
    }
    if (!compact) size = Math.max(13, Math.min(30, size));
    const lineHeight = compact ? Math.round(Math.max(15, size * 1.38)) : Math.round(Math.max(19, size * 1.62));
    const styles = {
      display: 'block',
      margin: (compact ? Math.max(1, Math.round(size * 0.14)) : Math.max(4, Math.round(size * 0.34))) + 'px 0 0 0',
      padding: compact ? '0 0 0 ' + Math.max(5, Math.round(size * 0.42)) + 'px' : '0 0 0 ' + Math.max(8, Math.round(size * 0.72)) + 'px',
      borderLeft: (compact ? '1.5px' : '2px') + ' solid rgba(77, 107, 254, ' + (compact ? '0.68' : '0.82') + ')',
      borderRadius: '0',
      fontFamily: 'inherit',
      fontSize: size.toFixed(2) + 'px',
      lineHeight: lineHeight + 'px',
      fontWeight: compact ? '500' : ((headingMatch || headingRole) ? '600' : '400'),
      fontStyle: 'normal',
      color: 'inherit',
      opacity: '0.86',
      textAlign: 'inherit',
      textIndent: '0',
      textTransform: 'none',
      letterSpacing: 'normal',
      textDecoration: 'none',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
      wordBreak: 'normal',
      boxSizing: 'border-box',
      direction: 'auto',
      position: 'relative',
      zIndex: '0',
      maxWidth: '100%',
      width: 'auto',
      float: 'none',
      clear: 'both'
    };
    // Isolate injected copy from arbitrary page CSS such as `.logo span { ... }`.
    // Reset every property first, then apply our complete inline style on top.
    span.style.setProperty('all', 'initial', 'important');
    for (const [property, value] of Object.entries(styles)) {
      const cssProperty = property.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
      span.style.setProperty(cssProperty, value, 'important');
    }
    span.setAttribute('lang', languageCode);
    if (compact) span.setAttribute('data-dsbt-compact', '1');
  }

  function appendTranslatedContent(span, unit, translatedText) {
    const mathByToken = new Map((unit.math || []).map((entry) => [entry.token, entry]));
    const tokenPattern = /⟦\s*MATH_([0-9a-f]{8})\s*⟧/gi;
    let cursor = 0;
    let match;
    while ((match = tokenPattern.exec(translatedText))) {
      if (match.index > cursor) span.appendChild(document.createTextNode(translatedText.slice(cursor, match.index)));
      const token = '⟦MATH_' + match[1].toLowerCase() + '⟧';
      const entry = mathByToken.get(token);
      if (entry && entry.rendered) {
        const clone = entry.rendered.cloneNode(true);
        if (clone.removeAttribute) {
          clone.removeAttribute('id');
          clone.removeAttribute('tabindex');
          clone.setAttribute('aria-hidden', 'true');
          clone.querySelectorAll('[id]').forEach((child) => child.removeAttribute('id'));
        }
        span.appendChild(clone);
      } else if (entry) {
        span.appendChild(document.createTextNode(' '));
      } else {
        span.appendChild(document.createTextNode(match[0]));
      }
      cursor = tokenPattern.lastIndex;
    }
    if (cursor < translatedText.length) span.appendChild(document.createTextNode(translatedText.slice(cursor)));
    if (!span.childNodes.length) span.textContent = translatedText;
  }

  function applyTranslation(unit, translatedText) {
    const element = unit.el;
    if (!element || !element.isConnected) return false;
    if (element.hasAttribute('data-dsbt-translated')) return false;
    const span = document.createElement('span');
    span.className = 'dsbt-translation';
    span.setAttribute('data-dsbt-ignore', 'translation');
    span.setAttribute('data-dsbt-lang', settings.targetLanguage);
    span.setAttribute('translate', 'no');
    span.setAttribute('dir', 'auto');
    appendTranslatedContent(span, unit, translatedText);
    styleTranslationSpan(span, element, settings.targetLanguage, isCompactTranslation(element));
    element.setAttribute('data-dsbt-translated', '1');
    element.setAttribute('data-dsbt-block-uid', String(unit.uid));
    if (unit.anchor && unit.anchor.parentNode === element) element.insertBefore(span, unit.anchor.nextSibling);
    else element.appendChild(span);
    return true;
  }

  function makeBatches(units) {
    return D.groupBatchItems(units, D.MAX_BATCH_ITEMS, D.MAX_BATCH_CHARS);
  }

  async function translateBatchNodes(batch, myGeneration) {
    const requestId = 'page_' + Date.now() + '_' + (++requestCounter);
    activeRequestIds.add(requestId);
    let response;
    try {
      response = await sendRuntime({
        type: 'DSBT_TRANSLATE_BATCH',
        requestId,
        items: batch.map((unit, index) => ({ id: index + 1, text: unit.text }))
      });
    } finally {
      activeRequestIds.delete(requestId);
    }
    if (myGeneration !== generation) return;
    if (!response || !response.ok) {
      const error = new Error((response && response.error) || '翻译请求失败，请重试。');
      error.code = (response && response.code) || 'UNKNOWN';
      throw error;
    }
    const lookup = new Map((response.results || []).map((result) => [String(result.id), result.text]));
    const prepared = [];
    for (let index = 0; index < batch.length; index += 1) {
      const translated = lookup.get(String(index + 1));
      if (typeof translated !== 'string' || !translated.trim()) {
        const error = new Error('模型未返回全部段落的译文，请重试。');
        error.code = 'MODEL_MISSING';
        throw error;
      }
      prepared.push({ unit: batch[index], text: translated.trim() });
    }
    let added = 0;
    for (const item of prepared) {
      if (item.unit.el && item.unit.el.isConnected && applyTranslation(item.unit, item.text)) added += 1;
    }
    completed += added;
    emitState();
    showProgressToast();
  }

  async function runUnitTranslation(units, myGeneration, dynamic) {
    const batches = makeBatches(units);
    let cursor = 0;
    let batchError = null;

    async function worker() {
      while (myGeneration === generation && !batchError && cursor < batches.length) {
        const batch = batches[cursor++];
        try {
          await translateBatchNodes(batch, myGeneration);
        } catch (error) {
          if (!batchError) {
            batchError = normalizeError(error);
            abortActiveRequests();
          }
        }
      }
    }

    const workerCount = Math.min(2, Math.max(1, batches.length));
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (myGeneration !== generation) return { cancelled: true };
    if (batchError) {
      pageState = 'error';
      pageError = batchError.message || '翻译失败，请重试。';
      emitState();
      showErrorToast();
      return { ok: false };
    }
    pageState = 'translated';
    pageError = '';
    emitState();
    if (IS_TOP_FRAME) showToast(dynamic ? '已翻译新增的 ' + units.length + ' 段内容。' : '双语翻译完成，共 ' + completed + ' 段。', { timeout: 2400 });
    return { ok: true };
  }

  async function startPageTranslation(trigger) {
    await settingsReady;
    if (pageState === 'translating') return getStatePayload();
    if (!settings.hasApiKey) {
      showToast('请先在扩展设置中填写 DeepSeek API Key，再开始双语翻译。', {
        actionLabel: '去设置',
        onAction: () => { void sendRuntime({ type: 'DSBT_OPEN_OPTIONS' }); hideToast(); },
        timeout: 8000
      });
      return getStatePayload();
    }

    generation += 1;
    const myGeneration = generation;
    abortActiveRequests();
    clearPageTranslations();
    pageError = '';
    // 邮件正文、嵌入式编辑器和在线文档等常位于 iframe 中：通知后台把所有 frame 的脚本准备好，
    // 再向子 frame 广播 start。子 frame 只负责自己 document 的翻译，不显示全页进度。
    relayFrames('start', true);
    const units = collectPageUnits(document.body);
    if (!units.length) {
      pageState = 'idle';
      total = 0;
      completed = 0;
      emitState();
      showToast('没有找到需要翻译的正文内容。', { timeout: 2800 });
      return getStatePayload();
    }

    pageState = 'translating';
    total = units.length;
    completed = 0;
    emitState();
    showProgressToast();
    void runUnitTranslation(units, myGeneration, false).catch((error) => {
      if (myGeneration !== generation) return;
      pageState = 'error';
      pageError = normalizeError(error).message;
      emitState();
      showErrorToast();
    });
    return getStatePayload();
  }

  function restorePage(options) {
    const opts = options || {};
    if (IS_TOP_FRAME && opts.relay !== false) relayFrames('restore', false);
    generation += 1;
    abortActiveRequests();
    clearPageTranslations();
    pageState = 'idle';
    pageError = '';
    total = 0;
    completed = 0;
    emitState();
    hideToast();
    if (opts.message && IS_TOP_FRAME) showToast(opts.message, { timeout: 1800 });
    return getStatePayload();
  }

  async function queueDynamicTranslation() {
    if (pageState !== 'translated' || dynamicRunning) return;
    dynamicRunning = true;
    try {
      await settingsReady;
      if (pageState !== 'translated') return;
      if (!settings.hasApiKey) return;
      const units = collectPageUnits(document.body);
      if (!units.length) return;
      const myGeneration = generation;
      completed = document.querySelectorAll('[data-dsbt-translated="1"]').length;
      total = completed + units.length;
      pageState = 'translating';
      pageError = '';
      emitState();
      showProgressToast();
      await runUnitTranslation(units, myGeneration, true);
    } catch (error) {
      if (pageState === 'translating') {
        pageState = 'error';
        pageError = normalizeError(error).message;
        emitState();
        showErrorToast();
      }
    } finally {
      dynamicRunning = false;
    }
  }

  function setupObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver((mutations) => {
      if (pageState !== 'translated') return;
      let relevant = false;
      for (const mutation of mutations) {
        for (const added of mutation.addedNodes) {
          if (added.nodeType === Node.TEXT_NODE) {
            if (added.nodeValue && added.nodeValue.trim()) { relevant = true; break; }
          } else if (added.nodeType === Node.ELEMENT_NODE) {
            if (typeof added.matches === 'function' && added.matches('[data-dsbt-ignore], .dsbt-translation')) continue;
            if (added.closest && added.closest('[data-dsbt-ignore]')) continue;
            relevant = true; break;
          }
        }
        if (relevant) break;
      }
      if (!relevant) return;
      if (dynamicTimer) clearTimeout(dynamicTimer);
      dynamicTimer = window.setTimeout(() => { void queueDynamicTranslation(); }, 700);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  /* ------------------------- Runtime messages -------------------------- */

  function applySettings(next) {
    const previousTarget = settings.targetLanguage;
    settings = Object.assign({}, FALLBACK_PUBLIC, next || {});
    if (previousTarget !== settings.targetLanguage && pageState !== 'idle') {
      restorePage({ message: '目标语言已更改，请重新翻译此页。' });
    }
    if (!settings.selectionTrigger) {
      if (ui) ui.chip.hidden = true;
      pendingSelection = null;
      if (ui && !ui.card.hidden) closeCard();
    }
  }

  async function handleRuntimeMessage(message) {
    if (!message || typeof message.type !== 'string') return undefined;
    switch (message.type) {
      case 'DSBT_PING':
        return { ok: true, ...getStatePayload() };
      case 'DSBT_GET_STATE':
        return getStatePayload();
      case 'DSBT_SETTINGS_CHANGED':
        applySettings(message.settings);
        return { ok: true };
      case 'DSBT_FRAME_COMMAND': {
        if (IS_TOP_FRAME) return undefined;
        if (message.command === 'restore') {
          return restorePage({ relay: false });
        }
        if (message.command === 'start') {
          if (!message.force) {
            // 文档被 document.open()/write() 重写后，旧状态可能还停留在 translated；
            // 若页面里已没有任何译文，就把它当作新文档重新翻译。
            if (pageState === 'translated' && document.querySelectorAll('[data-dsbt-translated]').length === 0) pageState = 'idle';
            if (pageState === 'translated' || pageState === 'translating') return getStatePayload();
          }
          return startPageTranslation('frame');
        }
        return { ok: true };
      }
      case 'DSBT_TOGGLE_PAGE': {
        await settingsReady;
        if (pageState === 'translating' || pageState === 'translated') {
          return restorePage({ message: '已恢复原文。' });
        }
        return startPageTranslation('toggle');
      }
      case 'DSBT_START_PAGE_TRANSLATION': {
        await settingsReady;
        if (pageState === 'translating') return getStatePayload();
        return startPageTranslation('start');
      }
      case 'DSBT_RESTORE_PAGE':
        return restorePage({ message: '已恢复原文。' });
      case 'DSBT_TRANSLATE_SELECTED_TEXT': {
        await settingsReady;
        const text = typeof message.text === 'string' ? message.text.replace(/\u00a0/g, ' ').trim() : '';
        if (!text) return { ok: false, error: '没有可翻译的文字。', code: 'EMPTY_TEXT' };
        const selectedNow = getSelectionInfoFromWindow();
        const anchor = selectedNow && selectedNow.text === text ? selectedNow.rect : defaultAnchorRect();
        void translateSelection(text, anchor);
        return { ok: true };
      }
      case 'DSBT_TRANSLATE_CURRENT_SELECTION': {
        await settingsReady;
        const selectedNow = getSelectionInfoFromWindow();
        if (!selectedNow) {
          showToast('请先选中要翻译的文字。', { timeout: 2800 });
          return { ok: false, error: '没有选中的文字。', code: 'EMPTY_TEXT' };
        }
        if (ui) ui.chip.hidden = true;
        pendingSelection = null;
        void translateSelection(selectedNow.text, selectedNow.rect);
        return { ok: true };
      }
      default:
        return undefined;
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || typeof message.type !== 'string') return undefined;
    if (!message.type.startsWith('DSBT_')) return undefined;
    if (!IS_TOP_FRAME) {
      // 子 frame 只处理 frame 广播、设置同步，以及后台通过 frameId 定向发来的右键划词请求。
      if (!['DSBT_FRAME_COMMAND', 'DSBT_SETTINGS_CHANGED', 'DSBT_TRANSLATE_SELECTED_TEXT'].includes(message.type)) return undefined;
    } else if (message.type === 'DSBT_FRAME_COMMAND') {
      return undefined;
    }
    Promise.resolve(handleRuntimeMessage(message))
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ ok: false, error: normalizeError(error).message, code: normalizeError(error).code || 'ERROR' }));
    return true;
  });

  /* ------------------------------- Boot -------------------------------- */

  initUI();
  setupObserver();
  // 挂在 window 上而不是 document 上：即使 iframe 里被 document.open()/write() 换过文档，
  // 窗口级监听仍然有效，划词浮层可以在新正文里继续使用。
  window.addEventListener('mouseup', onDocumentMouseUp, true);
  window.addEventListener('mousedown', onDocumentMouseDown, true);
  window.addEventListener('keyup', onDocumentKeyUp, true);
  window.addEventListener('keydown', onDocumentKeyDown, true);
  window.addEventListener('scroll', onWindowScroll, true);
  window.addEventListener('resize', onWindowResize, true);
  if (IS_TOP_FRAME) {
    // Webmail（如 Zimbra）常复用 about:blank iframe 装载/切换邮件正文。
    // 整页已经是双语状态时，如果这类 frame 重新加载，就向它们补发一次非强制的 frame start；
    // 已经翻译过的 frame 会跳过，新文档（或刚被 document.write 重写的 frame）会自动翻译。
    window.addEventListener('load', (event) => {
      const target = event.target;
      if (pageState !== 'translated' || !target || target.tagName !== 'IFRAME') return;
      const src = target.getAttribute('src') || '';
      if (src && src !== 'about:blank') return;
      window.setTimeout(() => {
        if (pageState === 'translated') relayFrames('start', false);
      }, 450);
    }, true);
  }

  (async function loadInitialSettings() {
    const result = await sendRuntime({ type: 'DSBT_GET_PUBLIC_SETTINGS' });
    if (result && result.ok && result.settings) settings = Object.assign({}, FALLBACK_PUBLIC, result.settings);
    if (resolveSettingsReady) resolveSettingsReady();
    emitState();
  })();
})();

