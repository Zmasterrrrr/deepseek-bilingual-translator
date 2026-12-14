/* DeepSeek 双语译 — popup */
(() => {
  'use strict';
  const D = globalThis.DSBT;
  const MAX = D.MAX_SELECTION_CHARS;

  const ICONS = {
    translate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h9M8 3v2M6 5c.6 2.9 2.8 5.6 6.1 7.4M11.5 5c-.9 3.3-3.2 6.3-7.5 8.3"></path><path d="m14 20 3.4-9 3.4 9M15.2 17h4.4"></path></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"></rect></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.8-3M4 4v4h4"></path><path d="M4 13a8 8 0 0 0 14.8 3M20 20v-4h-4"></path></svg>'
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    openOptions: $('openOptions'),
    keyNotice: $('keyNotice'), keyNoticeText: $('keyNoticeText'), noticeSetup: $('noticeSetup'),
    pageCard: $('pageCard'), pageBadge: $('pageBadge'), pageTitle: $('pageTitle'), pageDesc: $('pageDesc'),
    progressWrap: $('progressWrap'), progressBar: $('progressBar'), progressText: $('progressText'),
    pagePrimary: $('pagePrimary'), pagePrimaryIcon: $('pagePrimaryIcon'), pagePrimaryLabel: $('pagePrimaryLabel'),
    pageRestore: $('pageRestore'), brandModel: $('brandModel'), languageSelect: $('languageSelect'),
    quickInput: $('quickInput'), quickCount: $('quickCount'), quickTranslate: $('quickTranslate'),
    quickTranslateLabel: $('quickTranslateLabel'), quickResult: $('quickResult'), resultText: $('resultText'),
    resultMeta: $('resultMeta'), copyResult: $('copyResult'), copyResultLabel: $('copyResultLabel'),
    quickError: $('quickError'), modelFooter: $('modelFooter'), popupToast: $('popupToast')
  };

  let settings = null;
  let targetTab = null;
  let pageInfo = { state: 'idle', translated: 0, total: 0, error: '', hasApiKey: false, targetLanguage: 'zh-CN' };
  let pollTimer = null;
  let languageRequestSeq = 0;
  let targetSettingPromise = Promise.resolve();
  let quickBusy = false;
  let quickTranslationSeq = 0;
  let toastTimer = null;
  let copyTimer = null;

  function populateLanguages() {
    els.languageSelect.textContent = '';
    for (const language of D.LANGUAGES) {
      const option = document.createElement('option');
      option.value = language.code;
      option.textContent = language.nativeName;
      option.title = language.name;
      els.languageSelect.appendChild(option);
    }
  }

  function wireEvents() {
    els.openOptions.addEventListener('click', openOptions);
    els.noticeSetup.addEventListener('click', openOptions);
    els.languageSelect.addEventListener('change', onLanguageChange);
    els.pagePrimary.addEventListener('click', onPagePrimary);
    els.pageRestore.addEventListener('click', onPageRestore);
    els.quickInput.addEventListener('input', onQuickInput);
    els.quickInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        void onQuickTranslate();
      }
    });
    els.quickTranslate.addEventListener('click', onQuickTranslate);
    els.copyResult.addEventListener('click', onCopyResult);
  }

  function sendBackground(message) {
    try {
      return chrome.runtime.sendMessage(message).catch((error) => ({
        ok: false,
        error: (error && error.message) || '扩展后台暂时不可用，请重试。',
        code: 'RUNTIME_ERROR'
      }));
    } catch (error) {
      return Promise.resolve({ ok: false, error: (error && error.message) || '扩展后台暂时不可用，请重试。', code: 'RUNTIME_ERROR' });
    }
  }

  function showPopupToast(message) {
    if (toastTimer) clearTimeout(toastTimer);
    els.popupToast.textContent = message;
    els.popupToast.hidden = false;
    toastTimer = window.setTimeout(() => { els.popupToast.hidden = true; toastTimer = null; }, 2300);
  }

  function pulseKeyNotice(message) {
    if (message) els.keyNoticeText.textContent = message;
    els.keyNotice.hidden = false;
    els.keyNotice.classList.remove('pulse');
    void els.keyNotice.offsetWidth;
    els.keyNotice.classList.add('pulse');
  }

  function hideQuickError() {
    els.quickError.hidden = true;
    els.quickError.textContent = '';
  }

  function showQuickError(message) {
    els.quickError.textContent = message;
    els.quickError.hidden = false;
  }

  function updateCounter() {
    els.quickCount.textContent = els.quickInput.value.length + ' / ' + MAX;
  }

  function updateQuickButton() {
    els.quickTranslate.disabled = quickBusy || !els.quickInput.value.trim();
    els.quickTranslate.classList.toggle('is-loading', quickBusy);
    els.quickTranslateLabel.textContent = quickBusy ? '翻译中…' : '翻译';
  }

  function setQuickBusy(busy) {
    quickBusy = busy;
    updateQuickButton();
  }

  function onQuickInput() {
    updateCounter();
    updateQuickButton();
    if (!els.quickError.hidden) hideQuickError();
  }

  function applySettings(next) {
    settings = Object.assign({}, settings || D.publicSettings(D.DEFAULT_SETTINGS), next || {});
    if (els.languageSelect.querySelector('option[value="' + settings.targetLanguage + '"]')) {
      els.languageSelect.value = settings.targetLanguage;
    }
    const display = D.isV41FlashModel(settings.model) ? 'V4.1 Flash' : D.getModelDisplayName(settings.model);
    els.brandModel.textContent = display + ' · 网页双语翻译';
    els.modelFooter.textContent = settings.model || 'deepseek-flash';
    if (settings.hasApiKey) {
      els.keyNotice.hidden = true;
    } else {
      els.keyNoticeText.textContent = '尚未配置 API Key，翻译功能暂不可用。';
      els.keyNotice.hidden = false;
    }
    updateQuickButton();
    if (pageInfo.state === 'idle' || pageInfo.state === 'translating' || pageInfo.state === 'translated' || pageInfo.state === 'error') {
      renderPage();
    }
  }

  async function resolveTargetTab() {
    // When popup.html is opened directly as a tab (for preview or automated checks),
    // an explicit numeric tab id lets it target the page that was open before it.
    const previewTabId = new URLSearchParams(location.search).get('targetTabId');
    if (previewTabId && /^\d{1,12}$/.test(previewTabId)) {
      try {
        const previewTab = await chrome.tabs.get(Number(previewTabId));
        if (previewTab && D.isSupportedPageUrl(previewTab.url)) return previewTab;
      } catch (error) { /* fall back to the normal active-tab resolution */ }
    }
    let tabs;
    try { tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); } catch (error) { return null; }
    let tab = tabs && tabs[0];
    if (!tab) return null;
    const extensionRoot = chrome.runtime.getURL('');
    if (typeof tab.url === 'string' && tab.url.startsWith(extensionRoot)) {
      try {
        const all = await chrome.tabs.query({ currentWindow: tab.windowId });
        const candidates = all.filter((candidate) => candidate.id !== tab.id && D.isSupportedPageUrl(candidate.url));
        candidates.sort((a, b) => (Number(b.lastAccessed) || 0) - (Number(a.lastAccessed) || 0));
        tab = candidates[0] || tab;
      } catch (error) { /* keep original tab */ }
    }
    return tab;
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = window.setInterval(() => { void refreshPageState({ silent: true }); }, 420);
  }

  function applyTabState(payload) {
    pageInfo = Object.assign({}, pageInfo, payload || {}, {
      state: (payload && payload.state) || 'idle',
      translated: Number(payload && payload.translated) || 0,
      total: Number(payload && payload.total) || 0
    });
    renderPage();
    if (pageInfo.state === 'translating') startPolling(); else stopPolling();
  }

  async function refreshPageState(options) {
    const opts = options || {};
    if (!targetTab || !D.isSupportedPageUrl(targetTab.url)) {
      stopPolling();
      pageInfo = { state: 'unavailable', translated: 0, total: 0, error: '', targetLanguage: settings ? settings.targetLanguage : 'zh-CN' };
      renderPage();
      return;
    }
    try {
      const response = await chrome.tabs.sendMessage(targetTab.id, { type: 'DSBT_GET_STATE' }, { frameId: 0 });
      if (response && typeof response.state === 'string') {
        applyTabState(response);
      } else if (!opts.silent) {
        pageInfo = { state: 'idle', translated: 0, total: 0, error: '', hasApiKey: Boolean(settings && settings.hasApiKey), targetLanguage: settings ? settings.targetLanguage : 'zh-CN' };
        renderPage();
      }
    } catch (error) {
      stopPolling();
      if (!opts.silent) {
        pageInfo = { state: 'idle', translated: 0, total: 0, error: '', hasApiKey: Boolean(settings && settings.hasApiKey), targetLanguage: settings ? settings.targetLanguage : 'zh-CN' };
        renderPage();
      }
    }
  }

  function renderPage() {
    const state = pageInfo.state || 'idle';
    const language = D.languageByCode((settings && settings.targetLanguage) || 'zh-CN');
    let badge = '待翻译';
    let tone = 'neutral';
    let title = '双语对照阅读';
    let desc = '保留原文，在每段下方呈现' + language.nativeName + '译文。';
    let label = '翻译此页';
    let icon = 'translate';
    let disable = false;
    let showProgress = false;
    let showRestore = false;
    let stopStyle = false;

    if (state === 'unavailable') {
      badge = '不支持'; tone = 'neutral'; title = '此页面暂不支持'; desc = pageInfo.message || 'Edge 内置页面、扩展商店等受保护页面无法翻译。请打开普通网页后再试。';
      label = '当前页面不可用'; icon = 'translate'; disable = true;
    } else if (state === 'translating') {
      badge = '翻译中'; tone = 'progress'; title = '正在生成双语对照'; desc = '保留原文，逐段添加译文，请稍候…';
      label = '停止翻译'; icon = 'stop'; showProgress = true; stopStyle = true;
    } else if (state === 'translated') {
      badge = '已双语'; tone = 'success'; title = '双语对照已开启'; desc = '已翻译 ' + pageInfo.translated + ' 段，原文完整保留。';
      label = '重新翻译'; icon = 'refresh'; showRestore = true;
    } else if (state === 'error') {
      badge = '已中断'; tone = 'danger'; title = '翻译未完成';
      desc = (pageInfo.error || '翻译中断，请重试。') + (pageInfo.total > 0 ? '（' + pageInfo.translated + ' / ' + pageInfo.total + ' 段已完成）' : '');
      label = '重试翻译'; icon = 'refresh'; showRestore = true;
    }

    els.pageCard.dataset.state = state;
    els.pageBadge.textContent = badge;
    els.pageBadge.dataset.tone = tone;
    els.pageTitle.textContent = title;
    els.pageDesc.textContent = desc;
    els.pageDesc.title = desc;
    els.pagePrimaryLabel.textContent = label;
    els.pagePrimary.disabled = disable;
    els.pagePrimary.classList.toggle('is-stop', stopStyle);
    els.pageRestore.hidden = !showRestore;
    if (els.pagePrimaryIcon.dataset.icon !== icon) {
      els.pagePrimaryIcon.innerHTML = ICONS[icon];
      els.pagePrimaryIcon.dataset.icon = icon;
    }
    els.progressWrap.hidden = !showProgress;
    if (showProgress) {
      const total = Number(pageInfo.total) || 0;
      const translated = Number(pageInfo.translated) || 0;
      const percent = total > 0 ? Math.min(100, Math.round((translated / total) * 100)) : 0;
      els.progressBar.style.width = percent + '%';
      els.progressText.textContent = total > 0 ? '已完成 ' + translated + ' / ' + total + ' 段' : '正在准备译文…';
    }
  }

  async function ensureContent(tab) {
    try {
      const pong = await chrome.tabs.sendMessage(tab.id, { type: 'DSBT_PING' }, { frameId: 0 });
      if (pong && pong.ok) return;
    } catch (error) { /* inject below */ }
    await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['content.css'] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['shared.js', 'content.js'] });
  }

  async function sendToTarget(message) {
    if (!targetTab || !D.isSupportedPageUrl(targetTab.url)) throw new Error('UNSUPPORTED_PAGE');
    await ensureContent(targetTab);
    return chrome.tabs.sendMessage(targetTab.id, message, { frameId: 0 });
  }

  async function onPagePrimary() {
    if (!settings || pageInfo.state === 'unavailable') return;
    if (!settings.hasApiKey) {
      pulseKeyNotice('尚未配置 API Key，请先完成设置。');
      showPopupToast('请先配置 API Key');
      return;
    }
    const messageType = pageInfo.state === 'translating' ? 'DSBT_RESTORE_PAGE' : 'DSBT_START_PAGE_TRANSLATION';
    els.pagePrimary.disabled = true;
    try {
      const response = await sendToTarget({ type: messageType });
      if (response && typeof response.state === 'string') applyTabState(response);
      else await refreshPageState();
    } catch (error) {
      stopPolling();
      pageInfo = Object.assign({}, pageInfo, {
        state: 'unavailable',
        message: '无法在此页面加载翻译脚本。请刷新网页后重试，或换一个普通网页。'
      });
      renderPage();
      showPopupToast('此页面暂时无法翻译');
    }
  }

  async function onPageRestore() {
    if (!targetTab || pageInfo.state === 'unavailable') return;
    try {
      const response = await sendToTarget({ type: 'DSBT_RESTORE_PAGE' });
      if (response && typeof response.state === 'string') applyTabState(response);
      else await refreshPageState();
    } catch (error) {
      showPopupToast('未能还原：请刷新网页后重试');
    }
  }

  function onLanguageChange() {
    const next = els.languageSelect.value;
    const seq = ++languageRequestSeq;
    els.languageSelect.disabled = true;
    targetSettingPromise = sendBackground({ type: 'DSBT_SET_TARGET_LANGUAGE', targetLanguage: next }).then((response) => {
      if (seq !== languageRequestSeq) return response;
      if (response && response.ok) {
        applySettings(response.settings);
      } else {
        els.languageSelect.value = settings ? settings.targetLanguage : 'zh-CN';
        showPopupToast((response && response.error) || '切换语言失败，请重试');
      }
      return response;
    }).finally(() => {
      if (seq === languageRequestSeq) els.languageSelect.disabled = false;
    });
    void targetSettingPromise.then(() => {
      if (targetTab && D.isSupportedPageUrl(targetTab.url)) {
        window.setTimeout(() => { void refreshPageState({ silent: true }); }, 120);
      }
    });
  }

  async function onQuickTranslate() {
    if (quickBusy) return;
    const text = els.quickInput.value.trim();
    if (!text) { els.quickInput.focus(); return; }
    if (!settings || !settings.hasApiKey) {
      showQuickError('请先到扩展设置中填写 DeepSeek API Key。');
      pulseKeyNotice('尚未配置 API Key，请先完成设置。');
      return;
    }
    await targetSettingPromise.catch(() => {});
    if (!settings || !settings.hasApiKey) return;
    if (text.length > MAX) {
      showQuickError('单次最多翻译 ' + MAX + ' 个字符，请缩短文字或使用整页翻译。');
      return;
    }

    const seq = ++quickTranslationSeq;
    hideQuickError();
    els.quickResult.hidden = true;
    setQuickBusy(true);
    const startedAt = performance.now();
    const response = await sendBackground({ type: 'DSBT_TRANSLATE_TEXT', text, requestId: 'quick_' + Date.now() + '_' + seq });
    if (seq !== quickTranslationSeq) return;
    setQuickBusy(false);

    if (response && response.ok) {
      els.keyNotice.hidden = true;
      els.resultText.textContent = response.translation;
      const elapsed = Math.max(0.1, (performance.now() - startedAt) / 1000).toFixed(1) + ' 秒';
      const meta = [D.getModelDisplayName(settings.model)];
      meta.push(elapsed);
      if (response.cached) meta.push('缓存命中');
      if (response.detectedLanguage) meta.push('源语言：' + response.detectedLanguage);
      els.resultMeta.textContent = meta.join(' · ');
      els.copyResultLabel.textContent = '复制';
      els.quickResult.hidden = false;
    } else {
      const code = (response && response.code) || 'ERROR';
      const message = (response && response.error) || '翻译失败，请稍后重试。';
      showQuickError(message);
      if (['MISSING_API_KEY', 'INVALID_URL', 'UNAUTHORIZED', 'INSUFFICIENT_BALANCE', 'FORBIDDEN', 'NOT_FOUND'].includes(code)) {
        pulseKeyNotice(message);
      }
    }
  }

  function legacyPopupCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
    area.remove();
    return ok;
  }

  async function onCopyResult() {
    const text = els.resultText.textContent || '';
    if (!text) return;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (error) { ok = legacyPopupCopy(text); }
    els.copyResultLabel.textContent = ok ? '已复制' : '复制失败';
    showPopupToast(ok ? '译文已复制到剪贴板' : '复制失败，请手动选择译文');
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => { els.copyResultLabel.textContent = '复制'; copyTimer = null; }, 1600);
  }

  async function openOptions() {
    try {
      await chrome.runtime.openOptionsPage();
    } catch (error) {
      try { await chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html') }); } catch (innerError) { showPopupToast('无法打开设置页'); }
    }
  }

  async function init() {
    populateLanguages();
    wireEvents();
    updateCounter();
    const settingsResponse = await sendBackground({ type: 'DSBT_GET_PUBLIC_SETTINGS' });
    settings = Object.assign({}, D.publicSettings(D.DEFAULT_SETTINGS), settingsResponse && settingsResponse.ok ? settingsResponse.settings : {});
    targetTab = await resolveTargetTab();
    applySettings(settings);

    if (!targetTab || !D.isSupportedPageUrl(targetTab.url)) {
      pageInfo = { state: 'unavailable', translated: 0, total: 0, error: '', targetLanguage: settings.targetLanguage };
      renderPage();
      return;
    }
    await refreshPageState({ silent: true });
  }

  void init().catch((error) => {
    if (settings) showPopupToast('面板初始化失败，请关闭后重试');
  });
})();

