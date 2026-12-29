/* 🔊 Giọng đọc: bài học, điểm tin 30 giây, từng tin.
   Ưu tiên tệp mp3 giọng nơ-ron làm sẵn trên GitHub (audio/index.json, xem scripts/make_audio.py). Chưa có tệp, mất mạng, hoặc người học chọn «giọng của máy» thì dùng speechSynthesis với giọng tiếng Việt tốt nhất máy có.
   Khóa: 'l:<mã bài>' · 'c:<mục tin>' · 'i:<mã tin>'. Tốc độ (S.rate) đổi được ngay khi đang đọc. */
(() => {
  'use strict';
  const A = window.App, { $$, esc, S, save, D } = A;
  let idx = null, idxAt = 0, idxJob = null;
  const loadIdx = () => {
    if (idx && Date.now() - idxAt < 6e5) return;
    idxJob ||= fetch('audio/index.json?t=' + Math.floor(Date.now() / 6e5)).then(r => r.ok ? r.json() : null).then(d => { if (d && d.l) { idx = d; idxAt = Date.now(); } }).catch(() => { }).finally(() => { idxJob = null; });
  };
  const RATES = [0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];
  const rate = () => RATES.includes(S.rate) ? S.rate : 1;
  const rateTxt = () => String(rate()).replace('.', ',') + '×';
  const LS = 'tt.voice'; /* chọn giọng là chuyện của từng máy, không đồng bộ */
  const useDevice = () => { try { return localStorage[LS] === 'may'; } catch { return false; } };

  const plain = t => String(t || '').replace(/\*\*/g, '').replace(/\[\d+\]/g, '').replace(/https?:\/\/\S+/g, '').replace(/[«»]/g, '"').trim();
  function lessonParts(L) {
    const ex = L.ex; return [L.title, L.q, ...(ex ? ['Ví dụ dễ hiểu. ' + ex.t, ...ex.p] : []), ...L.secs.flatMap(s => [s.h, ...s.p]), L.core ? 'Tóm lại. ' + L.core : ''].filter(Boolean).map(plain);
  }
  function briefParts(cat) {
    const ready = idx?.c?.[cat]; if (ready) return ready[1];
    const doc = A.news.doc, c = doc?.cats.find(x => x.id === cat); if (!c) return [];
    let n = 6; const out = [`Điểm tin ${c.name}.`];
    for (const x of doc.items.filter(i => i.cat === cat)) { const w = plain(x.t).split(/\s+/).length; if (out.length > 5 || n + w > 100) break; n += w; out.push(plain(x.t) + '.'); }
    return out;
  }
  function source(key) {
    const k = key[0], id = key.slice(2);
    if (k === 'l') { const L = D.byId[id]; return L && { parts: lessonParts(L), file: !L.ai && idx?.l?.[id] ? 'audio/l/' + idx.l[id] : '' }; }
    if (k === 'c') return { parts: briefParts(id), file: idx?.c?.[id] ? 'audio/n/' + idx.c[id][0] : '' };
    const it = A.news.doc?.items.find(x => x.id === id) || S.saved.find(x => x.id === id);
    return it && { parts: [it.t, it.d].filter(Boolean).map(plain), file: idx?.i?.[id] ? 'audio/n/' + idx.i[id] : '' };
  }

  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  if (canSpeak) try { speechSynthesis.getVoices(); } catch { }
  function bestVoice() {
    const sc = v => (/natural|neural/i.test(v.name) ? 8 : 0) + (/premium|enhanced|nâng cao|cao cấp/i.test(v.name) ? 6 : 0) + (/google|siri/i.test(v.name) ? 3 : 0) + (v.localService ? 0 : 1);
    return speechSynthesis.getVoices().filter(v => /^vi/i.test(v.lang)).sort((a, b) => sc(b) - sc(a))[0];
  }

  const audio = new Audio(); audio.preload = 'none';
  let cur = null; /* { key, dev, sents, i, on } */
  const paint = () => $$('.vo').forEach(el => {
    const me = cur?.key === el.dataset.vo, on = me && cur.on, b = el.querySelector('.vo-play');
    b.textContent = on ? '⏸ Tạm dừng' : me ? '▶ Đọc tiếp' : b.dataset.label; b.classList.toggle('on', !!on); el.classList.toggle('live', me);
    const r = el.querySelector('.vo-rate b'); if (r) r.textContent = rateTxt();
    const s = el.querySelector('.vo-src'); if (s) s.textContent = me ? (cur.dev ? 'giọng của máy' : 'giọng AI') : '';
  });
  const prog = p => { const i = cur && $$('.vo').find(e => e.dataset.vo === cur.key)?.querySelector('.vo-bar i'); if (i) i.style.width = Math.min(100, p * 100) + '%'; };
  function stop() { if (!cur) return; prog(0); const d = cur.dev; cur = null; if (d) { try { speechSynthesis.cancel(); } catch { } } else audio.pause(); paint(); }
  function say() {
    const c = cur; if (!c || !c.dev || !c.on) return;
    if (c.i >= c.sents.length) return stop();
    const t = c.sents[c.i], u = new SpeechSynthesisUtterance(t), v = bestVoice(); u.lang = 'vi-VN'; if (v) u.voice = v;
    /* Đỡ đều đều: câu hỏi lên giọng, tiêu đề ngắn đọc chậm hơn, các câu còn lại đổi nhẹ cao độ. */
    u.pitch = /\?$/.test(t) ? 1.12 : [1, 1.05, 0.96][c.i % 3]; u.rate = rate() * (t.length < 45 ? 0.95 : 1);
    u.onend = () => { if (cur === c && c.on && c.u === u) { c.i++; prog(c.i / c.sents.length); setTimeout(() => { if (cur === c && c.on && c.u === u) say(); }, 160); } };
    u.onerror = e => { if (cur === c && c.u === u && !/cancel|interrupt/.test(e.error)) { stop(); A.toast('Máy này chưa có giọng đọc tiếng Việt. Vào Cài đặt của máy → Trợ năng → Nội dung được đọc để thêm giọng.', 6000); } };
    c.u = u; speechSynthesis.speak(u);
  }
  function device(key, parts) {
    if (!canSpeak) { cur = null; paint(); return A.toast('Trình duyệt này không có giọng đọc.', 3000); }
    cur = { key, dev: true, on: true, i: 0, sents: parts.flatMap(p => p.match(/[^.!?…]+[.!?…]*["»)]*\s*/g) || [p]).map(s => s.trim()).filter(s => /[\p{L}\d]/u.test(s)) };
    try { speechSynthesis.cancel(); } catch { } paint(); say();
  }
  function toggle(key) {
    if (cur?.key === key) {
      cur.on = !cur.on;
      if (cur.dev) { if (cur.on) say(); else { cur.u = null; speechSynthesis.cancel(); } } else if (cur.on) audio.play().catch(() => { }); else audio.pause();
      return paint();
    }
    stop(); const s = source(key); if (!s || !s.parts.length) return A.toast('Chưa có nội dung để đọc.', 2500);
    if (!s.file || useDevice()) return device(key, s.parts);
    const c = cur = { key, on: true, parts: s.parts }; audio.src = s.file; audio.playbackRate = audio.defaultPlaybackRate = rate(); paint();
    audio.play().catch(e => { if (cur !== c || e.name === 'AbortError') return; if (e.name === 'NotAllowedError') { c.on = false; paint(); } else device(key, s.parts); });
  }
  audio.ontimeupdate = () => { if (cur && !cur.dev && audio.duration) prog(audio.currentTime / audio.duration); };
  audio.onended = () => { if (cur && !cur.dev) stop(); };
  audio.onpause = () => { if (cur && !cur.dev && !audio.ended && cur.on) { cur.on = false; paint(); } };
  audio.onplay = () => { if (cur && !cur.dev && !cur.on) { cur.on = true; paint(); } };
  function setRate(d) {
    const i = RATES.indexOf(rate()) + d; if (i < 0 || i >= RATES.length) return; S.rate = RATES[i]; save();
    audio.playbackRate = audio.defaultPlaybackRate = rate(); paint();
    if (cur?.dev && cur.on) { cur.u = null; speechSynthesis.cancel(); setTimeout(say, 60); }
  }
  function skip(sec) {
    if (!cur) return;
    if (!cur.dev) { if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.5, audio.currentTime + sec)); return; }
    cur.i = Math.max(0, Math.min(cur.sents.length - 1, cur.i + (sec < 0 ? -1 : 1))); if (cur.on) { cur.u = null; speechSynthesis.cancel(); setTimeout(say, 60); }
  }
  /** Thanh nghe đọc. mini: chỉ một nút nhỏ (thẻ tin). */
  function html(key, label = '🔊 Nghe đọc bài', mini) {
    loadIdx();
    if (mini) return `<span class="vo mini-vo" data-vo="${esc(key)}"><button type="button" class="vo-play" data-label="${esc(label)}">${label}</button></span>`;
    return `<div class="vo" data-vo="${esc(key)}"><button type="button" class="btn ghost sm vo-play" data-label="${esc(label)}">${label}</button>
      <span class="vo-ctl"><button type="button" data-skip="-10" aria-label="Lùi lại">⏪</button><button type="button" data-skip="10" aria-label="Tới tiếp">⏩</button></span>
      <span class="vo-rate"><button type="button" data-rate="-1" aria-label="Đọc chậm lại">− Chậm</button><b>${rateTxt()}</b><button type="button" data-rate="1" aria-label="Đọc nhanh lên">Nhanh +</button></span>
      <button type="button" class="link vo-sw">${useDevice() ? 'Dùng giọng AI' : 'Đổi giọng'}</button><small class="vo-src muted"></small><span class="vo-bar"><i></i></span></div>`;
  }
  document.addEventListener('click', e => {
    const el = e.target.closest?.('.vo'); if (!el) return; const b = e.target.closest('button'); if (!b) return; e.preventDefault();
    if (b.classList.contains('vo-play')) return toggle(el.dataset.vo);
    if (b.dataset.rate) return setRate(+b.dataset.rate);
    if (b.dataset.skip) return skip(+b.dataset.skip);
    if (b.classList.contains('vo-sw')) { const dev = !useDevice(); try { localStorage[LS] = dev ? 'may' : 'ai'; } catch { } $$('.vo-sw').forEach(x => { x.textContent = dev ? 'Dùng giọng AI' : 'Đổi giọng'; }); const k = cur?.key; stop(); A.toast(dev ? 'Đã chuyển sang giọng có sẵn của máy này.' : 'Đã chuyển sang giọng AI.', 2200); if (k) toggle(k); }
  });
  addEventListener('hashchange', stop); addEventListener('pagehide', stop);
  A.voice = { html, stop, load: loadIdx, briefParts, get cur() { return cur; } };
})();
