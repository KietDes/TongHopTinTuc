/* 🤖 AI (tùy chọn): hỏi đáp về bài học, chấm câu tự luận, soạn bài mới.
   App chạy đủ mọi phần khi KHÔNG có AI. Có khóa thì thêm ba việc trên.
   Khóa do người học tự dán (⚙️ Cài đặt → AI), nằm trong máy; đã bật ☁️ đồng bộ thì đi theo kho dữ liệu riêng tư sang máy khác.
   Cách gọi Claude giữ nguyên như app tiếng Trung (đã chạy ổn định): gọi thẳng api.anthropic.com từ trình duyệt, luôn stream,
   system prompt dạng khối có cache_control, không gửi temperature, max_tokens chừa chỗ cho phần "nghĩ". */
(() => {
  'use strict';
  const A = window.App, { esc, S, save, sleep } = A;
  const PROVIDERS = A.PROVIDERS = { anthropic: 'Claude', groq: 'Groq', openrouter: 'OpenRouter', gemini: 'Gemini', openai: 'ChatGPT' };
  const CLAUDE = [
    { id: 'claude-opus-5-6', name: 'Claude Opus 5.6 — sâu nhất' },
    { id: 'claude-sonnet-5-6', name: 'Claude Sonnet 5.6 — cân bằng' },
    { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5 — nhanh, rẻ' },
  ];
  const AV = '2026-10-21';
  const antHeaders = (K, beta) => ({ 'Content-Type': 'application/json', 'x-api-key': K, 'anthropic-version': AV, 'anthropic-dangerous-direct-browser-access': 'true', ...(beta ? { 'anthropic-beta': beta } : {}) });
  const base = P => ({ groq: 'https://api.groq.com/openai/v1', openai: 'https://api.openai.com/v1', openrouter: 'https://openrouter.ai/api/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta/openai' }[P]);
  const guess = k => /^sk-or-/.test(k) ? 'openrouter' : /^sk-ant-/.test(k) ? 'anthropic' : /^AIza/.test(k) ? 'gemini' : /^gsk_/.test(k) ? 'groq' : /^sk-/.test(k) ? 'openai' : 'groq';
  const score = (id, pref) => { const v = (id.match(/\d+(\.\d+)?/g) || ['0']).map(parseFloat); return (pref.test(id) ? 1000 : 0) + Math.max(...v) * 10 - (/preview/.test(id) ? 5 : 0); };

  async function listModels(cfg) {
    const P = cfg.provider, K = cfg.key; let ids = [];
    if (P === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: antHeaders(K) }), d = await r.json().catch(() => ({}));
      if (!r.ok || d.error) throw Error(r.status === 401 ? 'Khóa Claude không đúng (401).' : d.error?.message || 'HTTP ' + r.status);
      const all = (d.data || []).map(m => m.id);
      ids = CLAUDE.map(c => c.id).filter(x => all.includes(x));
      if (!ids.length) ids = all.filter(n => /opus|sonnet|haiku/.test(n)).slice(0, 3);
      /* Mặc định cho việc học: Sonnet (đủ sâu, giá vừa). Người học đổi được trong Cài đặt. */
      const want = cfg.pick || ids.find(x => /sonnet/.test(x)); if (want && ids.includes(want)) ids = [want, ...ids.filter(x => x !== want)];
    } else {
      const r = await fetch(base(P) + '/models', { headers: { Authorization: 'Bearer ' + K } }), d = await r.json().catch(() => ({}));
      if (!r.ok || d.error) throw Error(r.status === 401 || r.status === 403 ? 'Khóa không đúng hoặc đã hết hạn.' : d.error?.message || d.error || 'HTTP ' + r.status);
      ids = (d.data || []).map(m => String(m.id).replace(/^models\//, ''));
      if (P === 'openai') { ids = ids.filter(n => /^(gpt|o\d|chatgpt)/.test(n) && !/(audio|realtime|tts|transcribe|image|search|instruct|codex)/.test(n)); ids.sort((a, b) => score(b, /mini/) - score(a, /mini/)); }
      else if (P === 'groq') { ids = ids.filter(n => !/(whisper|tts|guard|playai|orpheus|prompt|allam|safeguard|compound)/i.test(n)); const pref = n => /gpt-oss-120b/.test(n) ? 4 : /qwen/i.test(n) ? 3 : /gpt-oss/.test(n) ? 2 : /llama|kimi/i.test(n) ? 1 : 0; ids.sort((a, b) => pref(b) - pref(a)); }
      else if (P === 'gemini') { ids = ids.filter(n => /gemini/.test(n) && !/(image|tts|embed|live|audio|vision|exp|learnlm|robotics|computer)/.test(n)); ids.sort((a, b) => score(b, /flash/) - score(a, /flash/)); }
      else { ids = ids.filter(n => /:free$/.test(n)); ids.sort((a, b) => score(b, /(qwen|deepseek|gemini|llama)/) - score(a, /(qwen|deepseek|gemini|llama)/)); }
    }
    if (!ids.length) throw Error('Khóa hợp lệ nhưng không có model trò chuyện.');
    return ids.slice(0, 4);
  }
  const claudeName = id => CLAUDE.find(c => c.id === id)?.name.split(' — ')[0] || id || '';
  A.aiLabel = cfg => cfg?.key ? PROVIDERS[cfg.provider] + (cfg.provider === 'anthropic' ? ' · ' + claudeName(cfg.models?.[0]) : '') : '';
  A.aiOn = () => !!(S.ai?.key || S.ai?.backup?.key);
  /** Khóa vừa tới từ máy khác (đồng bộ): hỏi lại danh sách model cho khóa nào chưa có. */
  A.aiRefresh = async () => { for (const c of [S.ai, S.ai.backup]) if (c?.key && !c.models?.length) { try { c.pick = c.pick || S.ai.pick || ''; c.models = await listModels(c); c.model = c.models[0]; save(); } catch { } } };
  A.addAIKey = async function (k) {
    k = String(k || '').trim(); if (!k) throw Error('Chưa dán khóa.');
    if (/^sk-ant-(admin|oat|sid)/.test(k)) throw Error('Đây không phải khóa API. Tạo khóa ở mục API Keys của Claude Console.');
    const cfg = { provider: guess(k), key: k, models: [], pick: S.ai.pick || '' };
    cfg.models = await listModels(cfg);
    const cur = S.ai.key ? { provider: S.ai.provider, key: S.ai.key, models: S.ai.models || [], pick: S.ai.pick || '' } : null;
    /* Khóa Claude luôn là chính; khóa khác thành chính nếu chưa có chính hoặc chính không phải Claude; còn lại làm dự phòng. */
    const main = !cur || cur.key === k || cfg.provider === 'anthropic' || cur.provider !== 'anthropic';
    if (main) {
      if (cur && cur.key !== k && cur.provider !== cfg.provider) S.ai.backup = cur;
      Object.assign(S.ai, { provider: cfg.provider, key: k, models: cfg.models, model: cfg.models[0], noFallback: false });
    } else S.ai.backup = cfg;
    S.ai.mt = Date.now(); save(); return main ? 'main' : 'backup';
  };
  A.removeAIKey = slot => {
    if (slot === 'backup') delete S.ai.backup;
    else if (S.ai.backup?.key) { const b = S.ai.backup; delete S.ai.backup; Object.assign(S.ai, { provider: b.provider, key: b.key, models: b.models || [], model: b.models?.[0] || '' }); }
    else Object.assign(S.ai, { key: '', models: [], model: '' });
    S.ai.mt = Date.now(); save();
  };
  A.setClaudeModel = id => { S.ai.pick = id; S.ai.mt = Date.now(); for (const c of [S.ai, S.ai.backup]) if (c?.provider === 'anthropic' && c.models?.includes(id)) { c.models = [id, ...c.models.filter(x => x !== id)]; c.model = id; } save(); };

  /** Khóa AI của app tiếng Trung trên CÙNG trình duyệt này (cùng tên miền nên đọc được). Chỉ đọc, và chỉ khi người học bấm nút. */
  function siblingKeys() {
    try { const o = JSON.parse(localStorage.tlt2 || 'null')?.ai; if (!o) return []; return [o, o.backup].filter(c => c && typeof c.key === 'string' && c.key.length > 10 && c.provider in PROVIDERS).map(c => c.key); } catch { return []; }
  }

  /** Khung cài AI. el: nơi vẽ; onChange(): gọi khi khóa thay đổi. */
  A.aiPanel = function (el, onChange) {
    const draw = () => {
      const m = S.ai.key ? S.ai : null, b = S.ai.backup?.key ? S.ai.backup : null, cl = [m, b].find(c => c?.provider === 'anthropic');
      const sib = !m && siblingKeys().length;
      el.innerHTML = `<div class="ai-panel">
        ${m ? `<div class="ai-row"><span>🤖 AI chính: <b>${esc(A.aiLabel(m))}</b></span><button class="link" data-rm="main">Gỡ</button></div>` : '<p class="small"><b class="warn">Chưa có AI.</b> App vẫn chạy đủ: học, ôn, tin tức. Có AI thì thêm: hỏi đáp về bài, chấm câu tự luận, soạn bài mới.</p>'}
        ${b ? `<div class="ai-row"><span>🛟 Dự phòng: <b>${esc(A.aiLabel(b))}</b></span><button class="link" data-rm="backup">Gỡ</button></div>` : ''}
        ${cl ? `<label class="field">Model Claude<select id="ai-pick">${CLAUDE.filter(c => cl.models?.includes(c.id)).map(c => `<option value="${c.id}" ${c.id === cl.models[0] ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>` : ''}
        ${sib ? '<button class="btn ghost" id="ai-sib">🔑 Dùng khóa AI đã nhập ở app Tiếng Trung trên máy này</button>' : ''}
        <div class="row nowrap"><input class="input" id="ai-key" type="password" placeholder="Dán khóa: sk-ant-… (Claude) hoặc gsk_… (Groq, miễn phí)" autocomplete="off"><button class="btn" id="ai-save">Lưu</button></div>
        <p class="small" id="ai-msg"></p>
        <details class="small"><summary><b>Cách lấy khóa</b></summary><ol>
          <li><b>Claude</b> (trả phí theo lượt dùng, hiểu sâu nhất): <a href="https://platform.claude.com/keys/api-keys" target="_blank" rel="noopener">platform.claude.com → API Keys</a> → Create Key, sao chép dòng <code>sk-ant-…</code>. Đặt giới hạn chi tiêu mỗi tháng ở mục Billing.</li>
          <li><b>Groq</b> (miễn phí, có giới hạn lượt): <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a> → Create API Key, sao chép dòng <code>gsk_…</code>.</li>
          <li>Dán vào ô trên rồi bấm Lưu. Đừng gửi khóa cho ai, kể cả dán vào khung chat.</li></ol></details>
      </div>`;
      const msg = el.querySelector('#ai-msg');
      const add = async k => { msg.textContent = 'Đang kiểm tra khóa…'; try { const w = await A.addAIKey(k); A.toast(w === 'main' ? '✅ Đã bật AI: ' + A.aiLabel(S.ai) : '✅ Đã thêm khóa dự phòng.', 2500); draw(); onChange?.(); return true; } catch (e) { msg.innerHTML = `<span class="bad">❌ ${esc(String(e.message).slice(0, 160))}</span>`; return false; } };
      el.querySelector('#ai-save').onclick = () => add(el.querySelector('#ai-key').value);
      el.querySelector('#ai-key').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') el.querySelector('#ai-save').click(); };
      el.querySelector('#ai-sib')?.addEventListener('click', async () => { for (const k of siblingKeys()) await add(k); });
      el.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { if (!confirm(A.sync?.on ? 'Gỡ khóa này?\n\nĐang bật đồng bộ: khóa sẽ được gỡ ở MỌI máy của bạn.' : 'Gỡ khóa này khỏi máy?')) return; A.removeAIKey(x.dataset.rm); draw(); onChange?.(); });
      el.querySelector('#ai-pick')?.addEventListener('change', e => { A.setClaudeModel(e.target.value); draw(); A.toast('Đã chọn ' + claudeName(e.target.value), 1500); });
    };
    draw();
  };

  /* ---------- Gọi AI ----------
     Xoay vòng: khóa chính → khóa dự phòng; mỗi khóa thử lần lượt các model. 429 → nghỉ model đó theo retry-after; lỗi tạm (5xx, hết giờ) → nghỉ 60 giây, thử model kế;
     401/403 → khóa hỏng, sang khóa sau. Mất mạng → thử lại một lần rồi báo đúng tên lỗi. */
  const cool = {};
  const clean = t => String(t).replace(/<think>[\s\S]*?(<\/think>|$)/g, '');
  const fail = async r => { const d = await r.json().catch(() => ({})); const e = Error(d.error?.message || (typeof d.error === 'string' ? d.error : '') || 'HTTP ' + r.status); e.status = r.status; e.retry = +r.headers.get('retry-after') || 0; return e; };
  async function readSSE(r, pick, onChunk) {
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', out = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) {
        if (!l.startsWith('data:')) continue; const j = l.slice(5).trim(); if (!j || j === '[DONE]') continue;
        let o; try { o = JSON.parse(j); } catch { continue; }
        if (o.type === 'error' || (o.error && !o.choices)) { const t = o.error?.type || '', e = Error(o.error?.message || 'AI lỗi giữa chừng'); e.status = t === 'overloaded_error' ? 529 : t === 'rate_limit_error' ? 429 : +o.error?.code || 500; throw e; }
        const p = pick(o); if (p && p.reset) out = ''; else out += p || '';
      }
      onChunk(out);
    }
    return out;
  }
  function antMessages(list) {
    const out = [];
    for (const m of list) { const role = m.role === 'assistant' ? 'assistant' : 'user', content = String(m.content ?? '').trim(); if (!content) continue; if (out.length && out.at(-1).role === role) out.at(-1).content += '\n' + content; else out.push({ role, content }); }
    if (!out.length || out[0].role !== 'user') out.unshift({ role: 'user', content: '(Bắt đầu)' });
    if (out.at(-1).role !== 'user') out.push({ role: 'user', content: '(Tiếp tục)' });
    return out;
  }
  async function callAI(cfg, model, messages, opt) {
    const P = cfg.provider, K = cfg.key, MAX = opt.max || 900;
    const ctl = new AbortController(); let why = '', partial = '';
    const stall = 20000; let to = setTimeout(() => { why = 'slow'; ctl.abort(); }, opt.first || 25000);
    const cap = setTimeout(() => { why = 'stall'; ctl.abort(); }, opt.timeout || (opt.whole ? 150000 : 90000));
    const tick = out => { partial = out; clearTimeout(to); to = setTimeout(() => { why = 'stall'; ctl.abort(); }, stall); opt.onText?.(clean(out)); };
    if (opt.signal) opt.signal.addEventListener('abort', () => { why = 'user'; ctl.abort(); });
    try {
      let r;
      if (P === 'anthropic') {
        const fb = /opus|sonnet/.test(model) && !cfg.noFallback;
        const body = { model, max_tokens: MAX + 4000, stream: true, system: [{ type: 'text', text: opt.sys || '', cache_control: { type: 'ephemeral' } }], messages: antMessages(messages), output_config: { effort: opt.effort || (MAX > 1500 ? 'medium' : 'low') }, ...(fb ? { fallbacks: 'default' } : {}) };
        r = await fetch('https://api.anthropic.com/v1/messages', { signal: ctl.signal, method: 'POST', headers: antHeaders(K, fb ? 'server-side-fallback-2026-07-01' : ''), body: JSON.stringify(body) });
        if (!r.ok) { const e = await fail(r); if (fb && r.status === 400 && /fallback|beta/i.test(e.message)) { cfg.noFallback = true; save(); clearTimeout(to); clearTimeout(cap); return await callAI(cfg, model, messages, opt); } throw e; }
        let stop = '';
        const text = clean(await readSSE(r, j => {
          if (j.type === 'content_block_start' && j.content_block?.type === 'fallback') return { reset: true };
          if (j.type === 'message_delta') stop = j.delta?.stop_reason || stop;
          return j.type === 'content_block_delta' && j.delta?.type === 'text_delta' ? j.delta.text : '';
        }, tick)).trim();
        if (!text) { const e = Error(stop === 'refusal' ? 'AI từ chối câu này' : 'AI chưa trả lời (' + (stop || 'rỗng') + ')'); e.status = 'empty'; throw e; }
        if (opt.whole && stop === 'max_tokens') { const e = Error('Câu trả lời bị cắt giữa chừng'); e.status = 'empty'; throw e; }
        return text;
      }
      r = await fetch(base(P) + '/chat/completions', { signal: ctl.signal, method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + K }, body: JSON.stringify({ model, messages: [{ role: 'system', content: opt.sys || '' }, ...messages], max_tokens: MAX + (/(gpt-oss|qwen|o\d|gpt-5)/i.test(model) ? 2000 : 0), stream: true, ...(P === 'groq' && /gpt-oss/.test(model) ? { reasoning_effort: 'low' } : {}) }) });
      if (!r.ok) throw await fail(r);
      const text = clean(await readSSE(r, j => j.choices?.[0]?.delta?.content, tick)).trim();
      if (!text) { const e = Error('AI chưa trả lời'); e.status = 'empty'; throw e; }
      return text;
    } catch (e) {
      if (ctl.signal.aborted) {
        if (why === 'user') { const t = Error('Đã dừng'); t.status = 'user'; throw t; }
        if (why === 'stall' && !opt.whole && clean(partial).trim().length > 40) return clean(partial).trim();
        const t = Error(why === 'slow' ? 'AI phản hồi chậm' : 'AI trả lời quá lâu'); t.status = 'timeout'; throw t;
      }
      throw e;
    } finally { clearTimeout(to); clearTimeout(cap); }
  }
  /** messages: [{role:'user'|'assistant', content}]. opt: { sys, max, onText(phần đã nhận), whole (cần trọn câu trả lời, ví dụ JSON), effort, signal }. Trả về chuỗi. */
  async function ask(messages, opt = {}) {
    const cfgs = [S.ai, S.ai.backup].filter(c => c?.key);
    if (!cfgs.length) { const e = Error('Chưa có khóa AI. Vào ⚙️ Cài đặt → AI để thêm.'); e.status = 'nokey'; throw e; }
    let lastErr = null, net = 0;
    for (const cfg of cfgs) {
      let models; try { if (!cfg.models?.length) { cfg.models = await listModels(cfg); save(); } models = cfg.models; } catch (e) { lastErr = e; continue; }
      for (const model of models) {
        const id = cfg.key.slice(-6) + model; if ((cool[id] || 0) > Date.now()) continue;
        for (let attempt = 0; attempt < 2; attempt++) {
          try { return await callAI(cfg, model, messages, opt); }
          catch (e) {
            lastErr = e;
            if (e.status === 'user') throw e;
            if (e.name === 'TypeError') { if (++net < 2) { await sleep(900); continue; } const n = Error('Mất mạng hoặc mạng chập chờn'); n.status = 'network'; throw n; }
            if (e.status === 429 || /rate limit|quota|exceeded/i.test(e.message)) cool[id] = Date.now() + (e.retry ? e.retry * 1000 + 500 : 60000);
            else if (e.status === 404 || e.status === 400 && /model/i.test(e.message)) { cfg.models = []; save(); }
            else if (e.status === 'timeout' || e.status === 'empty' || e.status >= 500) cool[id] = Date.now() + 30e3;
            break;
          }
        }
        if (lastErr?.status === 401 || lastErr?.status === 403) break;
      }
    }
    if (lastErr?.status === 401 || lastErr?.status === 403) lastErr = Object.assign(Error('Khóa AI sai, hết hạn hoặc hết tiền. Kiểm tra trong ⚙️ Cài đặt → AI.'), { status: lastErr.status });
    throw lastErr || Error('AI đang hết lượt, thử lại sau ít phút');
  }
  A.ask = ask;
  /** Lấy khối JSON đầu tiên trong câu trả lời (AI hay bọc trong ```json). */
  A.jsonFrom = t => { const s = String(t), a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) throw Error('AI trả về sai định dạng'); return JSON.parse(s.slice(a, b + 1)); };

  /* Nguyên tắc biên tập chung cho mọi lời AI trong app (cùng tinh thần với docs/SOAN-BAI.md). */
  A.AI_RULES = `Nguyên tắc bắt buộc:
- Trả lời bằng tiếng Việt, rõ ràng, đi thẳng vào vấn đề, cho người trưởng thành đã đi làm.
- Không nêu quan điểm cá nhân. Mọi nhận định quy về bằng chứng: nghiên cứu, sách học thuật, văn bản pháp luật, số liệu chính thức. Ghi tên tác giả và năm khi dẫn.
- Chỉ dẫn nguồn bạn chắc chắn có thật. Không chắc một con số hay một trích dẫn thì nói rõ là không chắc, không bịa.
- Chỗ nào giới khoa học còn tranh luận hoặc kết quả không lặp lại được thì nói rõ và nêu cả hai phía.
- Không khuyến nghị mua bán tài sản cụ thể, không tư vấn y tế hay pháp lý cho trường hợp riêng; chỉ giải thích nguyên lý và bằng chứng.
- Không dùng markdown ngoài **chữ đậm** và gạch đầu dòng bằng dấu "- ".`;
})();
