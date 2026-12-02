// ==UserScript==
// @name         北化优慕课 AI 自动答题
// @namespace    https://course.buct.edu.cn/
// @version      1.0.3
// @description  北化优慕课在线测试自动抓题、AI 答题、自动选择并交卷（支持答题降速防超时）
// @match        https://course.buct.edu.cn/meol/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  if (window.top !== window) return;
  const isTestPage = location.pathname.endsWith('/stu_qtest_main.jsp');
  const pageWindow = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;

  const STORE = {
    apiKey: 'buct_ai_api_key',
    baseUrl: 'buct_ai_base_url',
    model: 'buct_ai_model',
    autoSubmit: 'buct_ai_auto_submit',
    answerIntervalMs: 'buct_ai_answer_interval_ms',
    autoSlow: 'buct_ai_auto_slow',
  };
  const DEFAULT_BASE = 'https://api.deepseek.com/v1';
  const DEFAULT_MODEL = 'deepseek-chat';
  const DEFAULT_ANSWER_INTERVAL_MS = 1000;
  const MAX_ANSWER_INTERVAL_MS = 10000;

  const state = {
    running: false,
    stop: false,
    questions: [],
    answers: [],
    delayMs: DEFAULT_ANSWER_INTERVAL_MS,
    autoSlow: true,
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function clampInterval(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return DEFAULT_ANSWER_INTERVAL_MS;
    return Math.min(MAX_ANSWER_INTERVAL_MS, Math.max(300, Math.round(parsed)));
  }

  function loadConfig() {
    return {
      apiKey: String(GM_getValue(STORE.apiKey, '') || ''),
      baseUrl: String(GM_getValue(STORE.baseUrl, DEFAULT_BASE) || DEFAULT_BASE),
      model: String(GM_getValue(STORE.model, DEFAULT_MODEL) || DEFAULT_MODEL),
      autoSubmit: Boolean(GM_getValue(STORE.autoSubmit, true)),
      answerIntervalMs: clampInterval(GM_getValue(STORE.answerIntervalMs, DEFAULT_ANSWER_INTERVAL_MS)),
      autoSlow: Boolean(GM_getValue(STORE.autoSlow, true)),
    };
  }

  function saveConfig(config) {
    GM_setValue(STORE.apiKey, config.apiKey);
    GM_setValue(STORE.baseUrl, config.baseUrl);
    GM_setValue(STORE.model, config.model);
    GM_setValue(STORE.autoSubmit, config.autoSubmit);
    GM_setValue(STORE.answerIntervalMs, config.answerIntervalMs);
    GM_setValue(STORE.autoSlow, config.autoSlow);
  }

  /* ------------------------------------------------------------------ */
  /* UI                                                                 */
  /* ------------------------------------------------------------------ */

  const host = document.createElement('div');
  host.id = 'buct-ai-helper-host';
  host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483647;';
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; }
      .panel { width: 330px; background:#fff; border:1px solid #d9d9d9; border-radius:12px; box-shadow:0 8px 30px rgba(0,0,0,.18); font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif; color:#222; overflow:hidden; }
      .head { display:flex; align-items:center; gap:8px; padding:10px 12px; background:#1f6feb; color:#fff; }
      .head .title { font-weight:600; flex:1; }
      .dot { width:8px; height:8px; border-radius:50%; background:#9be9a8; }
      .body { padding:10px 12px; }
      .status { font-size:12px; color:#555; min-height:18px; margin-bottom:8px; }
      .row { display:flex; gap:8px; }
      button { border:0; border-radius:7px; padding:7px 10px; cursor:pointer; font:inherit; }
      button.primary { background:#1f6feb; color:#fff; flex:1; }
      button.secondary { background:#eef2f7; color:#1f2d3d; }
      button.danger { background:#ffe8e8; color:#b42318; }
      button:disabled { opacity:.5; cursor:not-allowed; }
      .log { margin-top:8px; max-height:130px; overflow:auto; background:#f6f8fa; border-radius:7px; padding:6px 8px; font:11px/1.5 Consolas,monospace; color:#444; white-space:pre-wrap; }
      .mask { position:fixed; inset:0; background:rgba(0,0,0,.35); display:none; align-items:center; justify-content:center; }
      .mask.open { display:flex; }
      .modal { width:370px; max-width:92vw; background:#fff; border-radius:12px; padding:16px; box-shadow:0 12px 40px rgba(0,0,0,.25); font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif; color:#222; }
      .modal h3 { margin:0 0 6px; font-size:15px; }
      .modal p { margin:0 0 12px; color:#666; font-size:12px; }
      .field { margin-bottom:10px; }
      .field label { display:block; font-size:12px; color:#444; margin-bottom:4px; }
      .field input[type=text], .field input[type=password] { width:100%; border:1px solid #ccd4e0; border-radius:7px; padding:7px 8px; font:inherit; }
      .field input[type=file] { width:100%; font-size:12px; }
      .check { display:flex; align-items:center; gap:6px; font-size:12px; color:#444; margin:8px 0 12px; }
      .modal .row { justify-content:flex-end; }
      .modal button.primary { flex:0 0 auto; }
    </style>
    <div class="panel">
      <div class="head"><span class="dot"></span><span class="title">优慕课 AI 答题</span></div>
      <div class="body">
        <div class="status" id="status">初始化中…</div>
        <div class="row">
          <button class="primary" id="start">开始答题</button>
          <button class="secondary" id="settings">设置</button>
          <button class="danger" id="stop" style="display:none">停止</button>
        </div>
        <div class="log" id="log"></div>
      </div>
    </div>
    <div class="mask" id="mask">
      <div class="modal">
        <h3>AI 接口设置</h3>
        <p>首次使用填写 API Key，保存后会持久保存；后续测试无需再填。</p>
        <div class="field"><label>API Key</label><input type="password" id="apiKey" placeholder="sk-..."></div>
        <div class="field"><label>Base URL（OpenAI 兼容）</label><input type="text" id="baseUrl" placeholder="https://api.deepseek.com/v1"></div>
        <div class="field"><label>模型</label><input type="text" id="model" placeholder="deepseek-chat"></div>
        <div class="field"><label>答题间隔（毫秒，1000 ≈ 1 秒）</label><input type="number" id="answerIntervalMs" min="300" max="10000" step="100" value="1000"></div>
        <label class="check"><input type="checkbox" id="autoSlow"> 页面超时自动降速</label>
        <label class="check"><input type="checkbox" id="autoSubmit"> 答完自动交卷</label>
        <div class="field"><label>从 api-key.txt 导入</label><input type="file" id="keyFile" accept=".txt,text/plain"></div>
        <div class="row">
          <button class="secondary" id="closeSettings">关闭</button>
          <button class="primary" id="saveSettings">保存</button>
        </div>
      </div>
    </div>
  `;

  const $ = (selector) => shadow.querySelector(selector);
  const statusEl = $('#status');
  const logEl = $('#log');
  const startBtn = $('#start');
  const settingsBtn = $('#settings');
  const stopBtn = $('#stop');

  if (!isTestPage) {
    startBtn.style.display = 'none';
    stopBtn.style.display = 'none';
  }

  function log(message) {
    const time = new Date().toLocaleTimeString();
    logEl.textContent += `[${time}] ${message}\n`;
    logEl.scrollTop = logEl.scrollHeight;
    console.log('[BUCT-AI]', message);
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function updateButtons() {
    const config = loadConfig();
    startBtn.disabled = state.running || !config.apiKey;
    stopBtn.style.display = state.running && isTestPage ? '' : 'none';
    settingsBtn.disabled = state.running;
  }

  function isTimeoutError(error) {
    const message = String(error && error.message ? error.message : error);
    return /超时|timeout|timed out|加载超时|响应超时/i.test(message);
  }

  async function slowDownAfterError(error, context) {
    if (!state.autoSlow || !isTimeoutError(error)) return false;
    const next = Math.min(MAX_ANSWER_INTERVAL_MS, Math.max(state.delayMs * 2, DEFAULT_ANSWER_INTERVAL_MS));
    if (next <= state.delayMs) return false;
    state.delayMs = next;
    log(`${context}检测到超时，答题间隔自动提高到 ${state.delayMs} ms`);
    setStatus(`页面超时，已降速到 ${state.delayMs} ms`);
    await sleep(state.delayMs);
    return true;
  }

  function openSettings() {
    const config = loadConfig();
    $('#apiKey').value = config.apiKey;
    $('#baseUrl').value = config.baseUrl;
    $('#model').value = config.model;
    $('#answerIntervalMs').value = String(config.answerIntervalMs);
    $('#autoSlow').checked = config.autoSlow;
    $('#autoSubmit').checked = config.autoSubmit;
    $('#mask').classList.add('open');
  }

  function closeSettings() {
    $('#mask').classList.remove('open');
  }

  function readSettings() {
    return {
      apiKey: $('#apiKey').value.trim(),
      baseUrl: ($('#baseUrl').value.trim() || DEFAULT_BASE).replace(/\/+$/, ''),
      model: $('#model').value.trim() || DEFAULT_MODEL,
      answerIntervalMs: clampInterval($('#answerIntervalMs').value),
      autoSlow: $('#autoSlow').checked,
      autoSubmit: $('#autoSubmit').checked,
    };
  }

  function extractKeyFromText(text) {
    const lines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    for (const line of lines) {
      if (line.startsWith('#')) continue;
      const match = line.match(/(?:api[_-]?key\s*[=:]\s*)?(sk-[A-Za-z0-9_\-]+)/i);
      if (match) return match[1];
    }
    for (const line of lines) {
      if (line.startsWith('#')) continue;
      const value = line.includes('=') ? line.split('=').slice(1).join('=').trim() : line;
      if (value && value.length >= 8 && !value.includes('你的')) return value;
    }
    return '';
  }

  $('#settings').addEventListener('click', openSettings);
  $('#closeSettings').addEventListener('click', closeSettings);
  $('#mask').addEventListener('click', (event) => {
    if (event.target === $('#mask')) closeSettings();
  });

  $('#saveSettings').addEventListener('click', () => {
    const config = readSettings();
    if (!config.apiKey) {
      alert('请填写 API Key');
      return;
    }
    if (!/^https?:\/\//i.test(config.baseUrl)) {
      alert('Base URL 必须以 http:// 或 https:// 开头');
      return;
    }
    const hadKey = !!loadConfig().apiKey;
    saveConfig(config);
    closeSettings();
    updateButtons();
    setStatus(hadKey ? '设置已保存' : 'API Key 已保存');
    log('设置已保存，API Key 会持久保存在 Tampermonkey 本地存储中');
    if (!hadKey && isTestPage) {
      log('首次配置完成，自动开始答题…');
      setTimeout(() => { if (!state.running) startAnswering(); }, 600);
    } else if (!hadKey) {
      log('API Key 已保存，进入测试答题页后点「开始答题」');
      setStatus('已配置，进入测试页后可开始答题');
    }
  });

  $('#keyFile').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const key = extractKeyFromText(text);
      if (!key) {
        alert('文件里没有找到可用的 API Key');
        return;
      }
      $('#apiKey').value = key;
      log('已从 api-key.txt 读取 API Key，点击「保存」生效');
    } catch (error) {
      alert('读取文件失败：' + error.message);
    }
    event.target.value = '';
  });

  /* ------------------------------------------------------------------ */
  /* 题目读取                                                            */
  /* ------------------------------------------------------------------ */

  function getQuestionIds() {
    const ids = [];
    document.querySelectorAll('a[onclick^="jumpto("]').forEach((link) => {
      const match = String(link.getAttribute('onclick') || '').match(/jumpto\((\d+)\)/);
      if (match && !ids.includes(match[1])) ids.push(match[1]);
    });
    return ids;
  }

  function getQuestionFrame() {
    return pageWindow.frames['questionshow'] || (pageWindow.frames.length ? pageWindow.frames[0] : null);
  }

  async function waitForQuestion(id, timeout = 10000) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (state.stop) throw new Error('已停止');
      const frame = getQuestionFrame();
      try {
        const doc = frame.document;
        const form = doc.form1;
        const current = form && form.currentSubmitQuestionid ? String(form.currentSubmitQuestionid.value) : '';
        const inputs = doc.querySelectorAll('input[name="answer"]');
        if (current === String(id) && inputs.length) return { frame, doc, form };
      } catch (error) {
        /* iframe may be reloading */
      }
      await sleep(150);
    }
    throw new Error('等待题目加载超时：' + id);
  }

  function stripHtml(html) {
    const container = document.createElement('div');
    container.innerHTML = html;
    return (container.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function extractQuestion(id, frame, doc) {
    const hidden = Array.from(doc.querySelectorAll('input[type="hidden"]')).find((input) =>
      input.name && input.name.endsWith('_content') && input.value
    );
    let stem = hidden ? stripHtml(hidden.value) : '';
    if (!stem) {
      try {
        stem = frame.frames[0].document.body.innerText.trim();
      } catch (error) {
        /* ignore */
      }
    }
    const inputs = Array.from(doc.querySelectorAll('input[name="answer"]'));
    const type = inputs.some((input) => input.type === 'checkbox') ? 'multiple' : 'single';
    const options = inputs.map((input) => {
      const row = input.closest('tr');
      const rowText = row ? (row.innerText || '').trim() : '';
      const match = rowText.match(/^\s*([A-Za-z])\s*[、.．,，:：]?\s*([\s\S]*)$/);
      return {
        letter: match ? match[1].toUpperCase() : '',
        text: match ? match[2].trim() : rowText,
        value: input.value,
        type: input.type,
      };
    });
    return { id, stem, type, options };
  }

  async function collectQuestions() {
    const ids = getQuestionIds();
    if (!ids.length) throw new Error('没有找到题目导航，请确认已经进入测试答题页');
    const questions = [];
    for (let index = 0; index < ids.length; index++) {
      if (state.stop) throw new Error('已停止');
      const id = ids[index];
      setStatus(`读取题目 ${index + 1}/${ids.length}…`);
      let question = null;
      let lastError = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        if (state.stop) throw new Error('已停止');
        try {
          pageWindow.jumpto(id);
          const { frame, doc } = await waitForQuestion(id);
          await sleep(state.delayMs);
          question = extractQuestion(id, frame, doc);
          if (!question.stem) throw new Error('题目内容为空');
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
          if (attempt >= 3) break;
          log(`读取第 ${index + 1} 题失败（${error.message}），准备重试…`);
          if (!(await slowDownAfterError(error, '读取题目'))) await sleep(state.delayMs);
        }
      }
      if (!question) throw lastError || new Error('读取题目失败');
      questions.push(question);
      log(`题目 ${index + 1}/${ids.length} 读取完成`);
      await sleep(state.delayMs);
    }
    return questions;
  }

  /* ------------------------------------------------------------------ */
  /* AI                                                                 */
  /* ------------------------------------------------------------------ */

  function buildPrompt(questions) {
    const lines = [
      '你是中国高校课程在线测试的答题助手。请根据题干和选项选出正确答案。',
      '只输出 JSON，不要输出解释或 Markdown。格式：',
      '{"answers":[{"index":1,"letters":["A"]},{"index":2,"letters":["A","C"]}]}',
      'index 从 1 开始；单选只返回一个字母；多选返回全部正确字母。',
      '',
    ];
    questions.forEach((question, index) => {
      lines.push(`${index + 1}. 【${question.type === 'multiple' ? '多选' : '单选'}】${question.stem}`);
      question.options.forEach((option) => {
        lines.push(`${option.letter || '?'}. ${option.text}`);
      });
      lines.push('');
    });
    return lines.join('\n');
  }

  function callAI(config, prompt) {
    return new Promise((resolve, reject) => {
      const url = config.baseUrl.replace(/\/+$/, '') + '/chat/completions';
      GM_xmlhttpRequest({
        method: 'POST',
        url,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + config.apiKey,
        },
        data: JSON.stringify({
          model: config.model,
          messages: [
            { role: 'system', content: '你是一个严谨的中文课程答题助手，只输出合法 JSON。' },
            { role: 'user', content: prompt },
          ],
          temperature: 0,
          stream: false,
        }),
        timeout: 120000,
        onload: (response) => {
          if (response.status < 200 || response.status >= 300) {
            reject(new Error(`AI 接口 HTTP ${response.status}：${String(response.responseText || '').slice(0, 300)}`));
            return;
          }
          try {
            const data = JSON.parse(response.responseText);
            const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
            if (!content) {
              reject(new Error('AI 返回内容为空'));
              return;
            }
            resolve(content);
          } catch (error) {
            reject(new Error('AI 响应解析失败：' + error.message));
          }
        },
        onerror: () => reject(new Error('AI 请求失败（网络错误或接口不允许跨域）')),
        ontimeout: () => reject(new Error('AI 请求超时')),
      });
    });
  }

  function parseAnswers(text, questions) {
    let raw = String(text || '').trim();
    raw = raw.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) raw = raw.slice(start, end + 1);

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error('AI 没有返回合法 JSON');
    }
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.answers) ? parsed.answers : null);
    if (!list) throw new Error('AI JSON 缺少 answers');

    const byIndex = new Map();
    list.forEach((item, index) => {
      const answerIndex = Number(item && (item.index !== undefined ? item.index : index + 1));
      let letters = item && (item.letters !== undefined ? item.letters : item.answer !== undefined ? item.answer : item.answers !== undefined ? item.answers : item.value);
      if (typeof letters === 'string') {
        const value = letters.trim();
        if (/^[A-Za-z]+$/.test(value) && value.length > 1) {
          letters = value.split('');
        } else {
          letters = value.split(/[^A-Za-z]+/).filter(Boolean);
        }
      }
      if (!Array.isArray(letters)) letters = [];
      byIndex.set(answerIndex, letters.map((letter) => String(letter).toUpperCase()).filter((letter) => /^[A-Z]$/.test(letter)));
    });

    return questions.map((question, index) => {
      const letters = byIndex.get(index + 1) || [];
      if (!letters.length) throw new Error(`AI 没有给出第 ${index + 1} 题的答案`);
      if (question.type === 'single' && letters.length !== 1) {
        throw new Error(`第 ${index + 1} 题是单选，AI 返回了多个答案`);
      }
      return letters;
    });
  }

  /* ------------------------------------------------------------------ */
  /* 作答                                                                */
  /* ------------------------------------------------------------------ */

  async function applyAnswer(question, letters) {
    let lastError = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (state.stop) throw new Error('已停止');
      try {
        pageWindow.jumpto(question.id);
        const { doc } = await waitForQuestion(question.id);
        await sleep(state.delayMs);
        const inputs = Array.from(doc.querySelectorAll('input[name="answer"]'));
        const selected = [];
        for (const letter of letters) {
          const option = question.options.find((item) => item.letter === letter);
          if (!option) throw new Error(`第 ${question.id} 题找不到选项 ${letter}`);
          const input = inputs.find((item) => item.value === option.value);
          if (!input) throw new Error(`第 ${question.id} 题找不到选项输入框 ${letter}`);
          if (!input.checked) input.click();
          if (!input.checked) {
            const row = input.closest('tr');
            const cell = row ? row.querySelector('td:last-child') : null;
            if (cell) cell.click();
          }
          if (!input.checked) throw new Error(`第 ${question.id} 题选项 ${letter} 点击后未选中`);
          selected.push(letter);
        }
        if (question.type === 'single' && selected.length > 1) {
          throw new Error(`第 ${question.id} 题是单选，不能选择多个`);
        }
        log(`第 ${question.id} 题已选：${selected.join('、')}`);
        await sleep(state.delayMs);
        return;
      } catch (error) {
        lastError = error;
        if (attempt >= 3) break;
        log(`作答第 ${question.id} 题失败（${error.message}），准备重试…`);
        if (!(await slowDownAfterError(error, '作答'))) await sleep(state.delayMs);
      }
    }
    throw lastError || new Error('作答失败');
  }

  async function startAnswering() {
    if (state.running) return;
    if (!isTestPage) {
      setStatus('请在测试答题页使用');
      log('请在测试答题页使用（先开始一个测试）');
      return;
    }
    const config = loadConfig();
    if (!config.apiKey) {
      openSettings();
      return;
    }
    if (typeof pageWindow.jumpto !== 'function') {
      setStatus('当前页面不是测试答题页');
      log('未找到 jumpto，请先进入测试答题页');
      return;
    }
    if (typeof pageWindow.formSubmit !== 'function') {
      setStatus('当前页面不是测试答题页');
      log('未找到 formSubmit，请先进入测试答题页');
      return;
    }

    state.running = true;
    state.stop = false;
    state.questions = [];
    state.answers = [];
    state.delayMs = config.answerIntervalMs;
    state.autoSlow = config.autoSlow;
    updateButtons();
    setStatus('读取题目…');
    log(`开始读取题目（答题间隔 ${state.delayMs} ms，超时自动降速：${state.autoSlow ? '开启' : '关闭'}）`);

    try {
      const questions = await collectQuestions();
      if (state.stop) throw new Error('已停止');
      if (!questions.length) throw new Error('没有找到题目');
      state.questions = questions;

      setStatus(`已读取 ${questions.length} 道题，正在请求 AI…`);
      log(`共 ${questions.length} 道题，正在请求 AI`);
      const prompt = buildPrompt(questions);
      const text = await callAI(config, prompt);
      if (state.stop) throw new Error('已停止');

      const answers = parseAnswers(text, questions);
      state.answers = answers;
      log('AI 答案：' + answers.map((letters, index) => `${index + 1}.${letters.join('')}`).join('  '));

      for (let index = 0; index < questions.length; index++) {
        if (state.stop) throw new Error('已停止');
        const question = questions[index];
        const letters = answers[index];
        setStatus(`作答 ${index + 1}/${questions.length}…`);
        log(`作答第 ${index + 1} 题：${letters.join('')}`);
        await applyAnswer(question, letters);
      }
      if (state.stop) throw new Error('已停止');

      // 保存最后一题
      const last = questions[questions.length - 1];
      await sleep(state.delayMs);
      pageWindow.jumpto(last.id);
      await waitForQuestion(last.id);
      await sleep(state.delayMs);

      if (config.autoSubmit) {
        setStatus('交卷中…');
        log('全部作答完成，正在交卷');
        pageWindow.formSubmit('submit');
        await sleep(Math.max(2500, state.delayMs));
        log('已提交，请查看测试结果');
        setStatus('已交卷');
      } else {
        log('全部作答完成；已取消自动交卷，请人工检查后交卷');
        setStatus('已答完，未交卷');
      }
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      log('出错：' + message);
      setStatus('出错：' + message);
    } finally {
      state.running = false;
      startBtn.disabled = !loadConfig().apiKey;
      stopBtn.style.display = 'none';
      settingsBtn.disabled = false;
    }
  }

  startBtn.addEventListener('click', () => {
    if (!state.running) startAnswering();
  });

  stopBtn.addEventListener('click', () => {
    state.stop = true;
    setStatus('正在停止…');
    log('已请求停止，当前步骤结束后停止');
  });

  /* ------------------------------------------------------------------ */
  /* 初始化                                                              */
  /* ------------------------------------------------------------------ */

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('设置 API Key', openSettings);
  }

  const initialConfig = loadConfig();
  if (isTestPage) {
    if (!initialConfig.apiKey) {
      setStatus('首次使用：请填写 API Key');
      setTimeout(openSettings, 500);
    } else {
      setStatus('就绪');
    }
  } else {
    setStatus(initialConfig.apiKey ? '已配置 API Key' : '请点击「设置」填写 API Key');
  }
  updateButtons();
})();
