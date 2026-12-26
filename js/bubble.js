/* 💬 Bong bóng luôn hiện ở góc màn hình, ba thẻ:
   💬 Hỏi AI  — hỏi về bài đang đọc (tự lấy bài đang hiện làm ngữ cảnh). Cần khóa AI; chưa có thì hiện khung thêm khóa.
   📒 Sổ ghi  — gặp ý hay thì ghi lại ngay, kèm bài đang học (S.notes). Xem lại ở 🔖 Kho lưu → Sổ ghi.
   📝 Lỗi     — gặp lỗi của app thì gõ vài chữ. Tự ghi kèm: trang, phần buổi học, nội dung đang hiện, ngày giờ (S.feedback).
   Ghi chú lỗi nằm trong máy đang dùng; đã bật ☁️ Đồng bộ GitHub thì tự lên kho dữ liệu riêng, nơi AI lập trình đọc được khi người học nói «sửa feedback».
   Bong bóng kéo được (thả ra thì hít vào mép gần nhất, nhớ vị trí theo tỉ lệ màn hình ở S.fbPos, chỉ lưu ở máy này). */
(() => {
  'use strict';
  const A = window.App, { $, esc, S, save, D, DOM, pad } = A;
  const list = () => (S.feedback ||= []);
  const stamp = t => { const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const REPO = (() => { const m = location.hostname.match(/^([^.]+)\.github\.io$/), r = location.pathname.split('/')[1]; return m && r ? `${m[1]}/${r}` : 'KietDes/TongHopTinTuc'; })();
  const device = () => { const u = navigator.userAgent; return `${/iPhone/.test(u) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : 'Máy tính'} ${innerWidth}×${innerHeight} · bản v${A.update?.version || A.VER}`; };

  /** Bài học đang hiện trên màn hình (trang đọc bài, khung xem lại, hoặc phần đang học trong buổi). */
  function curLesson() {
    const el = document.querySelector('#modal .lesson[data-lesson], #view .lesson[data-lesson]'); if (el && D.byId[el.dataset.lesson]) return D.byId[el.dataset.lesson];
    const s = A.session?.active; if (s && A.session.running) { const k = A.session.STEPS[s.step]?.k; if (/^l\d$/.test(k)) return D.byId[s.ids[+k[1]]] || null; }
    return null;
  }
  /** Chụp lại «đang ở đâu» lúc mở bong bóng. */
  function where() {
    const page = document.querySelector(`#nav a[data-page="${A.page}"] span`)?.textContent || A.pages[A.page]?.title || A.page;
    const step = A.session?.where?.() || '', L = curLesson();
    const shown = ['#step .q-text', '#view .q-text', '#step h2', '#view .lesson h2', '#view .page-head h2'].map(s => document.querySelector(s)?.textContent?.trim()).find(Boolean) || '';
    return { page, step, shown: shown.replace(/\s+/g, ' ').slice(0, 90), hash: location.hash || '#today', ...(L ? { ref: L.id } : {}) };
  }

  let dragged = false;
  function place(b) {
    const p = S.fbPos; if (!p) return;
    const w = b.offsetWidth || 48, x = Math.min(Math.max(6, p.x * innerWidth - w / 2), innerWidth - w - 6), y = Math.min(Math.max(6, p.y * innerHeight - w / 2), innerHeight - w - 6);
    Object.assign(b.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
  }
  function draggable(b) {
    let id = null, sx = 0, sy = 0, ox = 0, oy = 0, moved = false;
    b.style.touchAction = 'none';
    b.addEventListener('pointerdown', e => { id = e.pointerId; const r = b.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; moved = false; dragged = false; try { b.setPointerCapture(id); } catch { } });
    b.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < 8) return;
      moved = true; b.classList.add('drag'); const w = b.offsetWidth;
      Object.assign(b.style, { left: Math.min(Math.max(4, ox + dx), innerWidth - w - 4) + 'px', top: Math.min(Math.max(4, oy + dy), innerHeight - w - 4) + 'px', right: 'auto', bottom: 'auto' });
    });
    const end = e => {
      if (e.pointerId !== id) return; id = null; b.classList.remove('drag'); if (!moved) return;
      dragged = true; setTimeout(() => dragged = false, 400);
      const r = b.getBoundingClientRect(), w = r.width, left = r.left + w / 2 < innerWidth / 2;
      S.fbPos = { x: (left ? 6 + w / 2 : innerWidth - 6 - w / 2) / innerWidth, y: (r.top + w / 2) / innerHeight }; save(); place(b);
    };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    addEventListener('resize', () => place(b));
  }
  const synced = x => !!A.sync?.has?.(x.mt || x.at);
  const unsent = () => list().filter(x => !x.done && !synced(x));
  function render() {
    let b = $('#fb-btn');
    if (!b) {
      b = document.createElement('button'); b.id = 'fb-btn'; b.title = 'Hỏi AI · Sổ ghi · Ghi lỗi (giữ và kéo để dời sang chỗ không vướng)'; b.setAttribute('aria-label', 'Mở bong bóng trợ giúp');
      b.onclick = () => { if (dragged) { dragged = false; return; } toggle(); }; document.body.appendChild(b);
      draggable(b); place(b);
    }
    const n = list().filter(x => !x.done).length, u = unsent().length;
    b.innerHTML = `💬${n ? `<b class="${u ? '' : 'ok'}">${u || n}</b>` : ''}`;
  }
  const TABS = [['ask', '💬 Hỏi AI'], ['nb', '📒 Sổ ghi'], ['fb', '📝 Lỗi']];
  function toggle(tab, ctx) {
    const old = $('#fb-panel'); if (old && !tab) return old.remove(); old?.remove();
    tab = TABS.some(t => t[0] === tab) ? tab : S.bubbleTab || 'ask';
    const here = { ...where(), ...(ctx || {}) };
    const p = document.createElement('div'); p.id = 'fb-panel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Hỏi AI, sổ ghi, ghi lỗi');
    p.innerHTML = `<div class="fb-head"><div class="fb-tabs">${TABS.map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><button class="x" aria-label="Đóng">×</button></div><div id="fb-body"></div>`;
    document.body.appendChild(p);
    p.querySelector('.x').onclick = () => p.remove();
    p.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.bubbleTab = b.dataset.tab; save(); toggle(b.dataset.tab, ctx); });
    ({ ask: askTab, nb: noteTab, fb: feedbackTab }[tab])(p.querySelector('#fb-body'), here);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#fb-panel') && !$('#modal')) $('#fb-panel').remove(); });

  /* ---------- 💬 Hỏi AI ---------- */
  const chats = new Map(); /* ngữ cảnh (mã bài hoặc 'chung') → lịch sử hỏi đáp của phiên này; không lưu lâu dài */
  const rich = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[-•]\s+/gm, '• ').replace(/\n/g, '<br>');
  const lessonText = L => `BÀI ĐANG HỌC: ${L.title} (lĩnh vực ${DOM[L.dom].name})\nCâu hỏi lớn: ${L.q}\n\n${L.secs.map(s => `## ${s.h}\n${s.p.join('\n')}`).join('\n\n')}\n\nÝ chốt: ${L.keys.join(' | ')}\n\nNguồn dẫn của bài:\n${L.src.map((s, i) => `[${i + 1}] ${s.c}`).join('\n')}`.slice(0, 9000);
  const ASK_SYS = L => `Bạn là trợ giảng của app tự học «Tri Thức 50′», giúp một người trưởng thành hiểu sâu điều họ đang học.\n${A.AI_RULES}\n- Trả lời ngắn gọn (thường 120–220 từ), đúng trọng tâm câu hỏi. Nếu câu hỏi nằm ngoài bài, vẫn trả lời theo đúng các nguyên tắc trên.\n- Khi người học đang ở trong phần câu hỏi trắc nghiệm, không đưa thẳng đáp án: gợi ý cách nghĩ.\n${L ? '\n' + lessonText(L) : ''}`;
  const QUICK = [['Giải thích dễ hơn', 'Giải thích lại ý chính của bài này bằng lời đơn giản hơn, kèm một ví dụ đời thường.'], ['Ví dụ ở Việt Nam', 'Cho một ví dụ cụ thể ở Việt Nam cho thấy điều bài này nói. Nếu không chắc số liệu thì nói rõ.'], ['Phản biện mạnh nhất', 'Phản biện mạnh nhất đối với lập luận của bài này là gì, và bằng chứng nào đứng sau phản biện đó?'], ['Áp dụng vào công việc', 'Tôi nên áp dụng điều này vào công việc và quyết định hằng ngày như thế nào? Cho 3 việc cụ thể.'], ['Đọc thêm gì?', 'Muốn đào sâu chủ đề này thì nên đọc những công trình nào (chỉ nêu công trình bạn chắc chắn có thật), theo thứ tự từ dễ đến khó?']];
  function askTab(box, ctx) {
    const L = ctx.ref && D.byId[ctx.ref] || null, key = L ? L.id : 'chung';
    if (!A.aiOn()) { box.innerHTML = '<p class="small">Hỏi đáp cần một khóa AI. Thêm một lần, dùng cho mọi máy đã bật đồng bộ.</p><div id="ask-ai"></div>'; return A.aiPanel(box.querySelector('#ask-ai'), () => askTab(box, ctx)); }
    const hist = chats.get(key) || []; chats.set(key, hist);
    let ctl = null;
    box.innerHTML = `<p class="small muted fb-ctx">${L ? `📖 Đang hỏi về: <b>${esc(L.title)}</b>` : '💡 Hỏi bất cứ điều gì trong 13 lĩnh vực. Mở một bài học rồi hỏi thì AI trả lời sát bài hơn.'}</p>
      <div class="ask-log" id="ask-log"></div>
      ${L ? `<div class="chips ask-q">${QUICK.map(([n], i) => `<button class="chip" data-q="${i}">${n}</button>`).join('')}</div>` : ''}
      <div class="row nowrap ask-in"><textarea id="ask-what" rows="2" placeholder="Hỏi điều bạn đang vướng…"></textarea><button class="btn" id="ask-go">Hỏi</button></div>
      <p class="small muted">AI có thể sai. Con số và trích dẫn quan trọng nên tự kiểm lại ở nguồn gốc.</p>`;
    const log = box.querySelector('#ask-log'), ta = box.querySelector('#ask-what'), go = box.querySelector('#ask-go');
    const paint = (live) => { log.innerHTML = hist.map(m => `<div class="amsg ${m.role === 'user' ? 'me' : ''}">${m.role === 'user' ? esc(m.content) : rich(m.content)}</div>`).join('') + (live != null ? `<div class="amsg">${live ? rich(live) : '<span class="spin-dot"></span> Đang nghĩ…'}</div>` : ''); log.scrollTop = log.scrollHeight; };
    const send = async q => {
      q = String(q || '').trim(); if (!q) return ta.focus();
      if (ctl) return;
      hist.push({ role: 'user', content: q }); ta.value = ''; paint(''); go.textContent = 'Dừng'; ctl = new AbortController();
      try {
        const ans = await A.ask(hist.slice(-12), { sys: ASK_SYS(L), max: 1100, signal: ctl.signal, onText: t => { if (box.isConnected) paint(t); } });
        hist.push({ role: 'assistant', content: ans }); A.act(1);
      } catch (e) {
        if (e.status === 'user') hist.pop(); else hist.push({ role: 'assistant', content: `⚠️ ${e.message}. Thử hỏi lại sau ít phút.` });
      } finally { ctl = null; if (box.isConnected) { go.textContent = 'Hỏi'; paint(); if (hist.at(-1)?.content.startsWith('⚠️')) hist.splice(-2, 2); } }
    };
    go.onclick = () => { if (ctl) return ctl.abort(); send(ta.value); };
    ta.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go.click(); } if (e.key === 'Escape') $('#fb-panel')?.remove(); };
    box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => send(QUICK[+b.dataset.q][1]));
    paint(); if (innerWidth > 760) ta.focus();
  }

  /* ---------- 📒 Sổ ghi ---------- */
  function noteTab(box, ctx) {
    const L = ctx.ref && D.byId[ctx.ref] || null;
    box.innerHTML = `<p class="small muted fb-ctx">${L ? `📖 Ghi kèm bài: <b>${esc(L.title)}</b>` : '📒 Ghi lại một ý, một câu hỏi, một việc muốn thử.'}</p>
      <textarea id="nb-text" rows="4" placeholder="Viết bằng lời của bạn: ý đáng nhớ, điều chưa hiểu, việc sẽ làm khác đi…"></textarea>
      <div class="row"><button class="btn sm" id="nb-save">Lưu vào sổ</button><a class="link" href="#saved/note" id="nb-all">Mở sổ (${S.notes.length}) ›</a></div>
      <div id="nb-list">${S.notes.slice(0, 3).map(x => `<div class="fb-item"><div class="small muted">${stamp(x.at)}${x.ref && D.byId[x.ref] ? ' · ' + esc(D.byId[x.ref].title) : ''}</div><div>${esc(x.text.length > 160 ? x.text.slice(0, 160) + '…' : x.text)}</div></div>`).join('')}</div>`;
    const ta = box.querySelector('#nb-text');
    const add = () => {
      const text = ta.value.trim(); if (!text) return ta.focus();
      S.notes.unshift({ at: Math.max(Date.now(), ...S.notes.map(x => x.at + 1)), text: text.slice(0, 4000), ...(L ? { ref: L.id, title: L.title } : {}) }); A.act(2); save();
      $('#fb-panel')?.remove(); A.toast('📒 Đã ghi vào sổ. Xem lại ở 🔖 Kho lưu → Sổ ghi.', 3000);
      if (A.page === 'saved') A.go('saved', 'note');
    };
    box.querySelector('#nb-save').onclick = add;
    box.querySelector('#nb-all').onclick = () => $('#fb-panel')?.remove();
    ta.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add(); if (e.key === 'Escape') $('#fb-panel')?.remove(); };
    if (innerWidth > 760) ta.focus();
  }

  /* ---------- 📝 Ghi lỗi ---------- */
  function toMd(L) {
    if (!L.length) return '';
    return `# Góp ý khi dùng app Tri Thức 50′ (${L.length})\n\n` + [...L].sort((a, b) => a.at - b.at).map((x, i) => `${i + 1}. [${stamp(x.at)}] ${x.page}${x.step ? ' › ' + x.step : ''} (${x.hash})${x.shown ? ` — đang hiện: "${x.shown}"` : ''}\n   ${x.text.replace(/\n/g, '\n   ')}`).join('\n') + `\n\n_${device()}_`;
  }
  function feedbackTab(box, ctx) {
    const at = Date.now();
    box.innerHTML = `<p class="small muted fb-ctx">📍 ${esc(ctx.page)}${ctx.step ? ' › ' + esc(ctx.step) : ''}${ctx.shown ? ` · đang hiện: ${esc(ctx.shown)}` : ''}<br>🕒 ${stamp(at)}</p>
      <textarea id="fb-text" rows="3" placeholder="Lỗi gì? Ví dụ: câu 2 đáp án sai, nút không bấm được, bài này có số liệu cũ…"></textarea>
      <div class="row"><button class="btn sm" id="fb-save">Lưu ghi chú</button><span class="small muted">Ctrl+Enter để lưu</span></div>
      <div id="fb-send-box"></div><div id="fb-list"></div>`;
    const ta = box.querySelector('#fb-text'); if (!list().length && innerWidth > 760) ta.focus();
    const add = () => {
      const text = ta.value.trim(); if (!text) return ta.focus();
      list().push({ at: Math.max(Date.now(), ...list().map(x => x.at + 1)), page: ctx.page, step: ctx.step || '', shown: ctx.shown || '', hash: ctx.hash, ...(ctx.ref ? { ref: ctx.ref } : {}), dev: device(), text: text.slice(0, 2000), done: false });
      save(); render(); A.sync?.flush?.();
      $('#fb-panel')?.remove();
      A.toast(A.sync?.on ? '✅ Đã lưu ghi chú. Tự đồng bộ lên GitHub.' : '✅ Đã lưu ghi chú vào máy này. Bật ☁️ Đồng bộ GitHub (⚙️ Cài đặt) để ghi chú tự tới chỗ sửa.', 3500);
    };
    box.querySelector('#fb-save').onclick = add;
    ta.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add(); if (e.key === 'Escape') $('#fb-panel')?.remove(); };
    draw();
  }
  function drawSend() {
    const box = $('#fb-send-box'); if (!box) return;
    const und = list().filter(x => !x.done), un = unsent();
    if (!und.length) return box.innerHTML = list().length ? '<p class="small good fb-state">✅ Mọi ghi chú đã được sửa.</p>' : '';
    if (A.sync?.on) return box.innerHTML = `<p class="small fb-state ${un.length ? 'warn' : 'good'}">${un.length ? `⏳ ${un.length} ghi chú đang chờ đồng bộ (cần mạng).` : `☁️ ${und.length} ghi chú đã đồng bộ lên GitHub.`} Vào chỗ lập trình nói “sửa feedback” là được, không cần gửi gì thêm.</p>`;
    const md = () => toMd(und), body = md().slice(0, 5000);
    box.innerHTML = `<div class="fb-send"><p class="small fb-state"><b class="bad">${und.length} ghi chú mới chỉ nằm trong máy này</b>, chưa tới chỗ sửa.</p>
      <button class="btn fb-go" id="fb-sync">☁️ Bật đồng bộ GitHub (ghi là tự tới nơi)</button>
      <div class="row fb-alt"><span class="small muted">Hoặc gửi tay:</span>${navigator.share ? '<button class="btn ghost sm" id="fb-share">📲 Chia sẻ</button>' : ''}<button class="btn ghost sm" id="fb-copy">📋 Sao chép</button><a class="btn ghost sm" target="_blank" rel="noopener" href="https://github.com/${REPO}/issues/new?title=${encodeURIComponent('Góp ý khi dùng app (' + und.length + ' mục)')}&body=${encodeURIComponent(body)}">📤 Mở issue</a></div>
      <p class="small muted">Issue trên GitHub là công khai: đừng ghi thông tin riêng tư.</p></div>`;
    box.querySelector('#fb-sync').onclick = () => { $('#fb-panel')?.remove(); A.sync?.open(); };
    const copy = async () => { try { await navigator.clipboard.writeText(md()); } catch { const t = document.createElement('textarea'); t.value = md(); document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } A.toast('📋 Đã sao chép. Dán vào khung chat với AI lập trình.', 3500); };
    box.querySelector('#fb-copy').onclick = copy;
    box.querySelector('#fb-share')?.addEventListener('click', () => navigator.share({ title: `Góp ý khi dùng app (${und.length})`, text: md() }).catch(e => { if (e?.name !== 'AbortError') copy(); }));
  }
  function draw() {
    drawSend();
    const box = $('#fb-list'); if (!box) return;
    const L = list().map((x, i) => ({ ...x, i })).sort((a, b) => a.done - b.done || b.at - a.at);
    const tag = x => x.done ? (x.fixedAt ? ' · <b class="good">✅ đã sửa</b>' : '') : A.sync?.on ? (synced(x) ? ' · <b class="good">☁️ đã đồng bộ</b>' : ' · <b class="warn">⏳ chờ đồng bộ</b>') : ' · <b class="bad">chưa gửi</b>';
    const item = x => `<div class="fb-item ${x.done ? 'done' : ''}"><div class="small muted">${stamp(x.at)} · ${esc(x.page)}${x.step ? ' › ' + esc(x.step) : ''}${x.shown ? ` · ${esc(x.shown)}` : ''}${tag(x)}</div><div>${esc(x.text)}</div><div class="fb-act"><button class="link" data-done="${x.i}">${x.done ? '↺ Chưa sửa' : '✓ Đã sửa'}</button> <button class="link" data-del="${x.i}">🗑 Xóa</button></div></div>`;
    const open = L.filter(x => !x.done), fixed = L.filter(x => x.done);
    box.innerHTML = (open.length ? open.map(item).join('') : `<p class="small muted">${fixed.length ? 'Không còn ghi chú nào chờ sửa.' : 'Chưa có ghi chú nào.'}</p>`)
      + (fixed.length ? `<details class="fb-fixed"><summary>✅ Đã sửa (${fixed.length})</summary>${fixed.map(item).join('')}<button class="btn ghost sm" id="fb-clear">🗑 Xóa hết ${fixed.length} ghi chú đã sửa</button></details>` : '');
    const clr = box.querySelector('#fb-clear');
    if (clr) clr.onclick = () => { if (!confirm(`Xóa ${fixed.length} ghi chú đã sửa? Ghi chú chờ sửa vẫn giữ nguyên.`)) return; for (let k = list().length - 1; k >= 0; k--) if (list()[k].done) { A.forget('fb:' + list()[k].at); list().splice(k, 1); } save(); draw(); render(); A.sync?.flush?.(); };
    box.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { const x = list()[+b.dataset.done]; x.done = !x.done; x.mt = Date.now(); if (!x.done) delete x.fixedAt; save(); draw(); render(); });
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!confirm('Xóa ghi chú này?')) return; const x = list()[+b.dataset.del]; A.forget('fb:' + x.at); list().splice(+b.dataset.del, 1); save(); draw(); render(); });
  }

  A.bubble = { open: (tab, ctx) => toggle(tab || 'ask', ctx), close: () => $('#fb-panel')?.remove() };
  A.feedback = { list, toMd, open: tab => toggle(tab || 'fb'), unsent, repo: REPO, refresh: () => { render(); if ($('#fb-list')) draw(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
