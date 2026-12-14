/* DeepSeek 双语译 — options */
(() => {
  'use strict';
  const D = globalThis.DSBT;
  const $ = (id) => document.getElementById(id);
  const els = {
    saveState: $('saveState'), saveStateText: $('saveStateText'), form: $('settingsForm'),
    apiKey: $('apiKey'), toggleKey: $('toggleKey'), baseUrl: $('baseUrl'), model: $('model'), modelHint: $('modelHint'),
    useOfficial: $('useOfficial'), testBtn: $('testBtn'), testBtnLabel: $('testBtnLabel'), testSpinner: $('testSpinner'),
    testResult: $('testResult'), testTitle: $('testTitle'), testDetail: $('testDetail'), targetLanguage: $('targetLanguage'),
    selectionTrigger: $('selectionTrigger'), clearCache: $('clearCache'), resetPrefs: $('resetPrefs'),
    saveBtn: $('saveBtn'), saveBtnLabel: $('saveBtnLabel'), toast: $('toast')
  };

  let currentSettings = D.normalizeSettings();
  let dirty = false;
  let saving = false;
  let testing = false;
  let testSeq = 0;
  let toastTimer = null;

  function populateLanguages() {
    els.targetLanguage.textContent = '';
    for (const language of D.LANGUAGES) {
      const option = document.createElement('option');
      option.value = language.code;
      option.textContent = language.nativeName + '  ·  ' + language.name;
      els.targetLanguage.appendChild(option);
    }
  }

  function showToast(message) {
    if (toastTimer) clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.hidden = false;
    toastTimer = window.setTimeout(() => { els.toast.hidden = true; toastTimer = null; }, 3200);
  }

  function setSaveState(state, text) {
    els.saveState.dataset.state = state;
    els.saveStateText.textContent = text;
  }

  function markDirty() {
    if (dirty) return;
    dirty = true;
    setSaveState('dirty', '有未保存的更改');
  }

  function readForm() {
    return {
      apiKey: els.apiKey.value.trim(),
      baseUrl: els.baseUrl.value.trim(),
      model: els.model.value.trim(),
      targetLanguage: els.targetLanguage.value,
      selectionTrigger: els.selectionTrigger.checked
    };
  }

  function fillForm(settings) {
    els.apiKey.value = settings.apiKey || '';
    els.baseUrl.value = settings.baseUrl || D.DEFAULT_SETTINGS.baseUrl;
    els.model.value = settings.model || D.DEFAULT_SETTINGS.model;
    els.targetLanguage.value = settings.targetLanguage || D.DEFAULT_SETTINGS.targetLanguage;
    els.selectionTrigger.checked = settings.selectionTrigger !== false;
    els.apiKey.type = 'password';
    els.toggleKey.textContent = '显示';
    els.toggleKey.setAttribute('aria-label', '显示 API Key');
    els.toggleKey.title = '显示 API Key';
    updateModelHint();
  }

  function fieldContainer(name) {
    return els.form.querySelector('[data-field="' + name + '"]');
  }

  function clearErrors() {
    els.form.querySelectorAll('.field.invalid').forEach((field) => field.classList.remove('invalid'));
    els.form.querySelectorAll('.field-error').forEach((error) => { error.hidden = true; error.textContent = ''; });
  }

  function setFieldError(name, message) {
    const container = fieldContainer(name);
    if (!container) return;
    container.classList.add('invalid');
    const error = container.querySelector('[data-error-for="' + name + '"]');
    if (error) { error.textContent = message; error.hidden = false; }
  }

  function validateCandidate(candidate, requireKey) {
    clearErrors();
    let valid = true;
    if (candidate.apiKey && /\s/.test(candidate.apiKey)) {
      setFieldError('apiKey', 'API Key 中不应包含空格或换行，请检查后重试。');
      valid = false;
    }
    if (requireKey && !candidate.apiKey) {
      setFieldError('apiKey', '请先填写 DeepSeek API Key，再测试连接。');
      valid = false;
    }
    try {
      D.normalizeBaseUrl(candidate.baseUrl);
    } catch (error) {
      setFieldError('baseUrl', (error && error.userMessage) || (error && error.message) || 'API 地址格式无效。');
      valid = false;
    }
    if (!candidate.model) {
      setFieldError('model', '请填写模型 ID；DeepSeek 官方 API 使用 deepseek-flash。');
      valid = false;
    } else if (!/^[A-Za-z0-9._:/-]{1,120}$/.test(candidate.model)) {
      setFieldError('model', '模型 ID 只能包含字母、数字、点、冒号、斜杠、下划线和连字符。');
      valid = false;
    }
    if (!valid) {
      const firstInvalid = els.form.querySelector('.field.invalid input, .field.invalid select');
      if (firstInvalid) firstInvalid.focus();
    }
    return valid;
  }

  function addCode(text) {
    const code = document.createElement('code');
    code.textContent = text;
    return code;
  }

  function updateModelHint() {
    const rawBase = els.baseUrl.value.trim();
    const model = els.model.value.trim() || D.DEFAULT_SETTINGS.model;
    let official = false;
    try { official = D.isOfficialDeepSeekEndpoint(D.normalizeEndpoint(rawBase)); } catch (error) { official = false; }
    const parts = [];
    if (official) {
      if (model.toLowerCase() === 'deepseek-flash') {
        parts.push('官方 API 使用 ', addCode('deepseek-flash'), '，即 DeepSeek V4.1 Flash。');
      } else if (D.isV41FlashModel(model)) {
        parts.push('官方 API 的模型 ID 是 ', addCode('deepseek-flash'), '；该名称仅适用于兼容网关。');
      } else {
        parts.push('将原样发送模型 ID；官方 API 可使用 ', addCode('deepseek-flash'), ' 调用 V4.1 Flash。');
      }
    } else if (D.isV41FlashModel(model)) {
      parts.push('兼容网关 · 将原样发送 V4.1 Flash 模型 ID：', addCode(model));
    } else {
      parts.push('兼容网关 · 将原样发送模型 ID：', addCode(model));
    }
    els.modelHint.replaceChildren(...parts);
  }

  function onFormChanged(event) {
    if (event && event.target && typeof event.target.closest === 'function') {
      const field = event.target.closest('.field');
      if (field) {
        field.classList.remove('invalid');
        const error = field.querySelector('.field-error');
        if (error) { error.hidden = true; error.textContent = ''; }
      }
    }
    if (!els.testResult.hidden) els.testResult.hidden = true;
    if (testing) {
      testSeq += 1;
      testing = false;
      resetTestButton();
    }
    markDirty();
    updateModelHint();
  }

  function resetTestButton() {
    els.testBtn.disabled = false;
    els.testSpinner.hidden = true;
    els.testBtnLabel.textContent = '测试连接';
  }

  async function sendBackground(message) {
    try {
      return await chrome.runtime.sendMessage(message);
    } catch (error) {
      return { ok: false, error: (error && error.message) || '无法连接扩展后台，请刷新设置页重试。', code: 'RUNTIME_ERROR' };
    }
  }

  async function loadSettings() {
    let stored = null;
    try {
      const result = await chrome.storage.local.get(D.SETTINGS_KEY);
      stored = result && result[D.SETTINGS_KEY];
    } catch (error) { stored = null; }
    const hasStored = Boolean(stored);
    currentSettings = D.normalizeSettings(stored || {});
    fillForm(currentSettings);
    dirty = false;
    if (currentSettings.apiKey) {
      setSaveState('saved', '所有更改已保存');
    } else {
      setSaveState('attention', '尚未配置 API Key');
    }
  }

  async function saveSettings() {
    if (saving) return false;
    const candidate = readForm();
    if (!validateCandidate(candidate, false)) {
      showToast('请先修正标出的字段。');
      return false;
    }
    saving = true;
    els.saveBtn.disabled = true;
    els.saveBtnLabel.textContent = '保存中…';
    try {
      const response = await sendBackground({ type: 'DSBT_SAVE_SETTINGS', settings: candidate });
      if (response && response.ok) {
        currentSettings = D.normalizeSettings(response.settings);
        fillForm(currentSettings);
        dirty = false;
        els.testResult.hidden = true;
        setSaveState('saved', '所有更改已保存');
        showToast(currentSettings.apiKey ? '设置已保存，返回网页即可开始翻译。' : '设置已保存；填写 API Key 后即可开始翻译。');
        return true;
      }
      if (response && response.field) setFieldError(response.field, response.error || '此字段无效。');
      showToast((response && response.error) || '保存失败，请稍后重试。');
      return false;
    } catch (error) {
      showToast('保存失败，请稍后重试。');
      return false;
    } finally {
      saving = false;
      els.saveBtn.disabled = false;
      els.saveBtnLabel.textContent = '保存设置';
    }
  }

  function testTitleForError(code) {
    const titles = {
      UNAUTHORIZED: 'API Key 校验失败',
      INSUFFICIENT_BALANCE: '账户余额不足',
      FORBIDDEN: '没有权限调用该模型',
      NOT_FOUND: '接口地址不存在',
      NETWORK: '网络连接失败',
      TIMEOUT: '连接超时',
      BAD_REQUEST: '请求被拒绝',
      INVALID_URL: 'API 地址格式无效',
      MISSING_API_KEY: '缺少 API Key',
      MISSING_MODEL: '缺少模型 ID',
      RATE_LIMITED: '请求过于频繁',
      SERVER_ERROR: '服务暂时不可用'
    };
    return titles[code] || '连接测试未通过';
  }

  function showTestResult(tone, title, detail) {
    els.testResult.dataset.tone = tone;
    els.testTitle.textContent = title;
    els.testDetail.textContent = detail;
    els.testResult.hidden = false;
  }

  async function testConnection() {
    if (testing) return;
    const candidate = readForm();
    if (!validateCandidate(candidate, true)) {
      showToast('请先修正连接信息，再测试。');
      return;
    }
    testing = true;
    const seq = ++testSeq;
    els.testResult.hidden = true;
    els.testBtn.disabled = true;
    els.testSpinner.hidden = false;
    els.testBtnLabel.textContent = '正在连接…';
    try {
      const response = await sendBackground({ type: 'DSBT_TEST_CONNECTION', settings: candidate });
      if (seq !== testSeq) return;
      if (response && response.ok) {
        const detail = '模型 ' + (response.displayModel || response.model) + ' 已返回译文：' + response.translation + (response.detectedLanguage ? '（源语言：' + response.detectedLanguage + '）' : '');
        showTestResult('success', '连接成功 · ' + response.latencyMs + ' ms', detail);
        if (dirty) showToast('连接测试成功 · 记得点击「保存设置」保存配置。');
      } else {
        const code = (response && response.code) || 'ERROR';
        if (response && response.field) setFieldError(response.field, response.error || '此字段无效。');
        showTestResult('error', testTitleForError(code), (response && response.error) || '无法连接，请检查配置后重试。');
      }
    } catch (error) {
      if (seq === testSeq) showTestResult('error', '连接测试未通过', (error && error.message) || '无法连接扩展后台，请重试。');
    } finally {
      if (seq === testSeq) {
        testing = false;
        resetTestButton();
      }
    }
  }

  function applyOfficialPreset() {
    els.baseUrl.value = D.DEFAULT_SETTINGS.baseUrl;
    els.model.value = 'deepseek-flash';
    updateModelHint();
    onFormChanged(null);
    showToast('已填入官方 V4.1 Flash 配置，点击「保存设置」生效。');
  }

  function resetPreferences() {
    els.baseUrl.value = D.DEFAULT_SETTINGS.baseUrl;
    els.model.value = D.DEFAULT_SETTINGS.model;
    els.targetLanguage.value = D.DEFAULT_SETTINGS.targetLanguage;
    els.selectionTrigger.checked = true;
    updateModelHint();
    onFormChanged(null);
    showToast('已恢复默认偏好；API Key 保持不变，点击「保存设置」生效。');
  }

  async function clearCache() {
    els.clearCache.disabled = true;
    try {
      const response = await sendBackground({ type: 'DSBT_CLEAR_CACHE' });
      showToast(response && response.ok ? '会话译文缓存已清除。' : ((response && response.error) || '清除缓存失败，请重试。'));
    } catch (error) {
      showToast('清除缓存失败，请重试。');
    } finally {
      els.clearCache.disabled = false;
    }
  }

  function toggleApiKeyVisibility() {
    const show = els.apiKey.type === 'password';
    els.apiKey.type = show ? 'text' : 'password';
    els.toggleKey.textContent = show ? '隐藏' : '显示';
    const label = show ? '隐藏 API Key' : '显示 API Key';
    els.toggleKey.setAttribute('aria-label', label);
    els.toggleKey.title = label;
  }

  function wireEvents() {
    els.form.addEventListener('input', onFormChanged);
    els.form.addEventListener('change', onFormChanged);
    els.form.addEventListener('submit', (event) => { event.preventDefault(); void saveSettings(); });
    els.saveBtn.addEventListener('click', () => { void saveSettings(); });
    els.testBtn.addEventListener('click', () => { void testConnection(); });
    els.toggleKey.addEventListener('click', toggleApiKeyVisibility);
    els.useOfficial.addEventListener('click', applyOfficialPreset);
    els.resetPrefs.addEventListener('click', resetPreferences);
    els.clearCache.addEventListener('click', () => { void clearCache(); });
    window.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void saveSettings();
      }
    });
    window.addEventListener('beforeunload', (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    });
  }

  const versionEl = $('extensionVersion');
  if (versionEl) versionEl.textContent = 'v' + chrome.runtime.getManifest().version;
  populateLanguages();
  wireEvents();
  void loadSettings();
})();

