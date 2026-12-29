/* 📚 Học: kế hoạch 3 bài mỗi ngày, buổi học 50 phút 6 phần, thư viện 13 lĩnh vực, trang đọc bài, bài do AI soạn.

   BUỔI HỌC 50 PHÚT (thứ tự cố định để người học không phải nghĩ "học gì tiếp"):
     1. Khởi động · Ôn lại 7′  : thẻ đến hạn (FSRS, sắp quên nhất trước). Chưa có thẻ thì «đoán trước» 1 câu của mỗi bài sắp học (không tính điểm).
     2–4. Bài 1 · 13′, Bài 2 · 13′, Bài 3 · 11′ : đọc → gấp bài lại → 4 câu hỏi (nhớ lại, không nhìn bài) → câu sai hỏi lại → ý chốt.
     5. Tự luận 4′  : một câu hỏi nối bài học với việc của chính mình; tự chấm theo các ý cần có, hoặc nhờ AI chấm.
     6. Chốt bài 2′ : mỗi bài một câu; câu sai hỏi lại đến khi đúng (buổi học luôn kết thúc bằng một câu đúng).
   Đồng hồ mỗi phần đếm ngược; hết giờ KHÔNG cắt ngang (đang đọc dở thì đọc nốt), chỉ đổi màu báo quá giờ.
   Điểm buổi = bài học 55% + ôn 15% + tự luận 15% + chốt 15% (phần không có thì chia lại trọng số). Từ 70 là đạt.
   Buổi đang học dở nằm ở S.active (chỉ ở máy này): rời trang hay tắt app thì quay lại học tiếp đúng phần đang dở. */
(() => {
  'use strict';
  const A = window.App, { $, $$, esc, S, save, D, DOMS, DOM, md, fmt, dateKey, dayNum } = A;
  const STEPS = [
    { k: 'review', name: 'Khởi động', icon: '🔁', min: 7 },
    { k: 'l0', name: 'Bài 1', icon: '📖', min: 13 },
    { k: 'l1', name: 'Bài 2', icon: '📖', min: 13 },
    { k: 'l2', name: 'Bài 3', icon: '📖', min: 11 },
    { k: 'think', name: 'Tự luận', icon: '✍️', min: 4 },
    { k: 'recap', name: 'Chốt bài', icon: '🏁', min: 2 },
  ];
  const TOTAL = 50, PASS = 70, ASK = 4; /* ASK: số câu hỏi ngay sau khi đọc; các câu còn lại của bài để dành cho phần Chốt và các ngày ôn sau */
  const pct = (ok, n) => n ? Math.round(100 * ok / n) : null;
  const lessonNo = L => L.ord ?? 99;
  const domOn = id => !Array.isArray(S.doms) || !S.doms.length || S.doms.includes(id);

  /* ---------- Kế hoạch hôm nay ----------
     Thứ tự gốc: bài đầu (nền nhất) của cả 13 lĩnh vực, rồi bài thứ hai… (thứ tự trong tệp là từ nền đến nâng cao) → mỗi ngày 3 lĩnh vực khác nhau, hơn 4 ngày đi hết một vòng 13 lĩnh vực.
     Hết bài mới thì lấy bài đã học mà đang nhớ kém nhất để học lại. */
  function queue(skip = []) {
    const pool = D.lessons.filter(L => domOn(L.dom) && !skip.includes(L.id));
    const order = (a, b) => lessonNo(a) - lessonNo(b) || DOMS.findIndex(d => d.id === a.dom) - DOMS.findIndex(d => d.id === b.dom);
    const fresh = pool.filter(L => !S.lessons[L.id] && !L.ai).sort(order);
    const ai = pool.filter(L => !S.lessons[L.id] && L.ai);
    const weak = pool.filter(L => S.lessons[L.id]).sort((a, b) => (A.mastery(a) ?? 0) - (A.mastery(b) ?? 0) || (S.lessons[a.id].t || 0) - (S.lessons[b.id].t || 0));
    return [...fresh, ...ai, ...weak];
  }
  function pick3(skip = []) {
    const q = queue(skip), out = [];
    for (const L of q) { if (out.length >= 3) break; if (!out.some(x => x.dom === L.dom)) out.push(L); }
    for (const L of q) { if (out.length >= 3) break; if (!out.includes(L)) out.push(L); }
    return out.map(L => L.id);
  }
  /** Ba bài của hôm nay. Giữ nguyên trong ngày (S.plan) trừ khi người học đổi bài hoặc đã học xong và muốn học thêm. */
  function plan(force) {
    const today = dateKey();
    let ids = S.plan?.date === today && !force ? (S.plan.ids || []).filter(id => D.byId[id]) : [];
    if (ids.length < 3) { const more = pick3(ids); ids = [...ids, ...more].slice(0, 3); S.plan = { date: today, ids }; save(); }
    return ids.map(id => D.byId[id]);
  }
  function swap(i) {
    const ids = plan().map(L => L.id), cand = queue(ids).filter(L => !ids.some((x, k) => k !== i && D.byId[x].dom === L.dom));
    const nxt = (cand[0] || queue(ids)[0]); if (!nxt) return false;
    ids[i] = nxt.id; S.plan = { date: dateKey(), ids }; save(); return true;
  }
  const doneToday = () => S.history.some(h => h.date === dateKey());

  /* ---------- Vẽ một bài ---------- */
  const lvDots = lv => '●'.repeat(lv || 1) + '○'.repeat(3 - (lv || 1));
  const readMin = L => Math.max(3, Math.round(A.lessonWords(L) / 170));
  /** opt.keys: hiện ý chốt (trong buổi học, ý chốt chỉ hiện SAU khi làm câu hỏi để việc nhớ lại là thật). */
  /* Video và nghe đọc: học ngay trong app, không mở trang khác. Video chỉ nạp khi bấm (nhẹ máy, và YouTube không biết gì cho tới lúc đó). */
  function mediaHtml(L) {
    const v = L.vid;
    return `<div class="l-media">
      ${v ? `<figure class="l-vid"><button class="vid-thumb" data-vid="${esc(v.id)}" aria-label="Phát video"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="vid-play">▶</span></button>
        <figcaption><b>🎬 ${esc(v.t)}</b><small>${esc(v.ch)} · ${LANG[v.lang] || v.lang} · Video của bên thứ ba để nghe giảng thêm; câu hỏi dựa trên bài viết bên dưới.</small>
          <div class="vid-sub" data-src="${esc(v.lang)}"><span>Phụ đề:</span>${subBtns(v.lang)}</div>
          ${v.lang === 'vi' ? '' : '<small>Phụ đề tiếng Việt do YouTube dịch máy từ lời gốc nên có chỗ chưa mượt. YouTube chưa cho app bật lồng tiếng Việt; muốn nghe tiếng Việt thì dùng nút «Nghe đọc bài» bên dưới.</small>'}</figcaption></figure>` : ''}
      ${A.voice.html('l:' + L.id)}
    </div>`;
  }
  /* Phụ đề của video (góp ý người học: video tiếng nước ngoài phải có tiếng Việt, mặc định bật).
     S.vidSub: 'vi' (mặc định) = phụ đề tiếng Việt, YouTube dịch máy từ lời gốc khi video không có sẵn bản Việt; 'src' = phụ đề tiếng gốc; 'off' = tắt.
     Điều khiển qua postMessage của khung nhúng YouTube (enablejsapi=1). YouTube không có lệnh bật lồng tiếng cho khung nhúng. */
  const LANG = { vi: 'tiếng Việt', en: 'tiếng Anh', zh: 'tiếng Trung', ja: 'tiếng Nhật', ko: 'tiếng Hàn', fr: 'tiếng Pháp', de: 'tiếng Đức' };
  const subMode = src => { const m = S.vidSub; return m === 'off' || m === 'src' ? m : src === 'vi' ? 'off' : 'vi'; };
  const subBtns = src => { const m = subMode(src), b = (k, t) => `<button type="button" data-sub="${k}" class="${m === k ? 'on' : ''}">${t}</button>`; return (src === 'vi' ? b('src', 'Tiếng Việt') : b('vi', 'Tiếng Việt') + b('src', LANG[src] ? LANG[src][0].toUpperCase() + LANG[src].slice(1) : 'Tiếng gốc')) + b('off', 'Tắt'); };
  const ytSend = (f, o) => { try { f.contentWindow.postMessage(JSON.stringify(o), 'https://www.youtube-nocookie.com'); } catch { } };
  function applySub(f, src, mode) {
    const cmd = (func, ...args) => ytSend(f, { event: 'command', func, args });
    if (mode === 'off') return cmd('unloadModule', 'captions');
    cmd('loadModule', 'captions');
    setTimeout(() => cmd('setOption', 'captions', 'track', mode === 'vi' && src !== 'vi' ? { languageCode: src, translationLanguage: { languageCode: 'vi', languageName: 'Vietnamese' } } : { languageCode: src }), 400);
  }
  const stopSpeak = () => A.voice.stop(); /* giọng đọc: voice.js */
  document.addEventListener('click', e => {
    const t = e.target.closest?.('.vid-thumb');
    if (t) {
      stopSpeak(); const id = t.dataset.vid; if (!/^[\w-]{11}$/.test(id)) return;
      const cap = t.closest('.l-vid')?.querySelector('.vid-sub'), src = cap?.dataset.src || 'en', mode = subMode(src);
      t.outerHTML = `<div class="vid-frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&hl=vi&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${mode === 'off' ? '' : `&cc_load_policy=1&cc_lang_pref=${mode === 'vi' ? 'vi' : src}`}" title="Video bài học" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
      const f = cap?.closest('.l-vid')?.querySelector('iframe'); if (f) f.addEventListener('load', () => { ytSend(f, { event: 'listening', id: 1, channel: 'widget' }); [1500, 4000, 8000].forEach(ms => setTimeout(() => f.isConnected && applySub(f, src, subMode(src)), ms)); });
      return;
    }
    const sb = e.target.closest?.('.vid-sub button');
    if (sb) {
      const box = sb.closest('.vid-sub'), src = box.dataset.src, mode = sb.dataset.sub;
      S.vidSub = mode; save(); box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === sb));
      const f = box.closest('.l-vid')?.querySelector('iframe'); if (f) applySub(f, src, mode);
      return;
    }
  });
  const exHtml = L => L.ex ? `<section class="ex-box"><h3>🧒 Dễ hiểu như lớp 5: ${esc(L.ex.t)}</h3>${L.ex.p.map(p => `<p>${md(p)}</p>`).join('')}${L.ex.map.length ? `<table class="ex-map"><tr><th>Trong câu chuyện</th><th>Trong bài học</th></tr>${L.ex.map.map(m => `<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td></tr>`).join('')}</table>` : ''}</section>` : '';
  const useHtml = L => L.use.length ? `<section class="use-box"><h3>🛠️ Đưa vào thực tế</h3>${L.use.map(u => `<div><b>${esc(u.w)}</b><p>${md(u.d)}</p></div>`).join('')}</section>` : '';
  const coreHtml = L => L.core ? `<p class="core-box"><b>Cô đọng:</b> ${md(L.core)}</p>` : '';
  /** opt.keys: hiện ý chốt; opt.ex === false: không vẽ ví dụ (đã vẽ ở chỗ khác); opt.fold: gấp phần chữ (kiểu «Xem trước, đọc sau»). */
  function lessonHtml(L, opt = { keys: true }) {
    const dom = DOM[L.dom];
    return `<article class="lesson" data-lesson="${esc(L.id)}">
      <div class="l-dom" style="--c:${dom.color}"><span>${dom.icon} ${esc(dom.name)}</span><span title="Độ khó">${lvDots(L.lv)}</span><span>≈ ${readMin(L)} phút đọc</span></div>
      <h2>${esc(L.title)}</h2>
      ${L.ai ? '<p class="tip ai-flag">✨ Bài do AI soạn theo yêu cầu của bạn. Nguồn dẫn chưa được kiểm chứng độc lập: hãy tra lại trước khi dùng.</p>' : ''}
      ${L.q ? `<p class="l-q">${esc(L.q)}</p>` : ''}
      ${mediaHtml(L)}
      ${opt.ex === false ? '' : exHtml(L)}
      ${opt.fold ? '<details class="l-box l-fold"><summary>📖 Mở bài viết</summary>' : ''}
      ${L.secs.map(s => `<div class="l-sec"><h3>${esc(s.h)}</h3>${s.p.map(p => `<p>${md(p, L.id)}</p>`).join('')}</div>`).join('')}
      ${opt.fold ? '</details>' : ''}
      ${useHtml(L)}
      ${opt.keys ? coreHtml(L) : ''}
      ${opt.keys && L.keys.length ? `<div class="keys"><h4>🔑 Ý chốt</h4><ul>${L.keys.map(k => `<li>${md(k)}</li>`).join('')}</ul></div>` : ''}
      ${L.terms.length ? `<details class="l-box"><summary>📘 Thuật ngữ (${L.terms.length})</summary><dl>${L.terms.map(t => `<dt>${esc(t.t)}</dt><dd>${esc(t.d)}</dd>`).join('')}</dl></details>` : ''}
      ${L.src.length ? `<details class="l-box l-src"><summary>📎 Nguồn dẫn (${L.src.length})</summary><ol>${L.src.map((s, i) => `<li id="src-${esc(L.id)}-${i + 1}">${esc(s.c)}${A.safeUrl(s.u) ? ` <a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">mở nguồn ↗</a>` : ''}</li>`).join('')}</ol></details>` : ''}
    </article>`;
  }
  /* Bấm chú thích [n]: mở khối nguồn và làm nổi dòng đó (không đổi địa chỉ trang, vì dấu # là của bộ định tuyến). */
  document.addEventListener('click', e => {
    const c = e.target.closest?.('a.cite'); if (!c) return; e.preventDefault();
    const art = c.closest('.lesson'), box = art?.querySelector('.l-src'); if (!box) return;
    box.open = true; const li = box.querySelectorAll('li')[+c.dataset.cite - 1]; if (!li) return;
    li.scrollIntoView({ block: 'center', behavior: 'smooth' }); li.classList.add('flash'); setTimeout(() => li.classList.remove('flash'), 1800);
  });

  /** Hỏi lần lượt các câu idxs của bài L. Mỗi câu chấm vào thẻ FSRS (trừ khi opt.dry). Câu sai được hỏi lại một lần ở cuối (không chấm lại).
      onEnd({ ok, n, wrong:[chỉ số câu] }). */
  function runQuiz(box, L, idxs, onEnd, opt = {}) {
    let i = 0, ok = 0; const wrong = [], retry = [];
    const one = (qi, again) => {
      const q = L.quiz[qi];
      A.mcq(box, {
        ...q, tag: `${opt.tag || esc(DOM[L.dom].icon + ' ' + L.title)} · ${again ? 'hỏi lại' : `câu ${i + 1}/${idxs.length}`}`,
        onDone: (good, ms) => {
          if (!again) { if (!opt.dry) A.grade(L.id + '#' + qi, good, ms); if (good) ok++; else { wrong.push(qi); retry.push(qi); } opt.onAnswer?.(qi, good); save(); }
          step();
        },
      });
    };
    const step = () => {
      if (i < idxs.length) return one(idxs[i++], false);
      if (retry.length) return one(retry.shift(), true);
      onEnd({ ok, n: idxs.length, wrong });
    };
    step();
  }
  /** Ghi nhận đã học một bài: điểm lần gần nhất, và tạo thẻ (đến hạn ngày mai) cho các câu chưa hỏi. */
  function markLesson(L, score) {
    const r = S.lessons[L.id] ||= { n: 0 }; r.n = (r.n || 0) + 1; r.t = Date.now(); if (score != null) r.sc = score;
    L.quiz.forEach((_, qi) => { const cid = L.id + '#' + qi; if (!S.cards[cid]) S.cards[cid] = { s: 0, d: 0, n: 0, l: 0, last: dayNum(), due: dayNum() + 1, t: Date.now() }; });
    save();
  }

  /* ---------- Kiểu học (góp ý: bài nào cũng một khuôn thì chán) ----------
     Mỗi buổi 3 bài học theo 3 kiểu khác nhau, mỗi ngày một thứ tự khác. Mỗi kiểu dựa trên một cách học đã được nghiên cứu.
     Đủ 7 phiếu khảo sát: kiểu nào bị chê từ 3 lần và nhiều hơn số lần được thích thì ra khỏi vòng xoay (luôn giữ ít nhất 4 kiểu). */
  const MODES = {
    doc: { icon: '📖', name: 'Đọc sâu', how: 'Đọc trọn bài một mạch, rồi trả lời từ trí nhớ.' },
    chuyen: { icon: '🧒', name: 'Chuyện trước', how: 'Đọc câu chuyện, tự nối nó với khái niệm, rồi mới vào bài.', why: 'Đi từ cụ thể đến trừu tượng', ok: L => L.ex?.map.length >= 2 },
    khuc: { icon: '🧩', name: 'Từng khúc', how: 'Đọc một phần, gấp lại, tự nhắc ý chính, rồi mở phần sau.', why: 'Nhớ lại ngay giúp giữ lâu hơn đọc lại' },
    nghe: { icon: '🎧', name: 'Xem và nghe trước', how: 'Xem video hoặc nghe đọc bài trước. Cần thì mở bài viết.', why: 'Kết hợp hình và lời' },
    san: { icon: '🔎', name: 'Săn thuật ngữ', how: 'Vừa đọc vừa để ý các thuật ngữ, đọc xong ghép chúng với nghĩa.', why: 'Đọc có mục tiêu', ok: L => L.terms.length >= 3 },
    day: { icon: '👩‍🏫', name: 'Dạy lại', how: 'Đọc xong, giảng lại bằng lời của mình cho một em lớp 5.', why: 'Tự giải thích làm lộ chỗ chưa hiểu' },
  };
  function modePool() {
    const all = Object.keys(MODES), sv = S.surveys || []; if (sv.length < 7) return all;
    const n = (f, k) => sv.filter(x => (x[f] || []).includes(k)).length;
    const bad = all.filter(k => n('dis', k) >= 3 && n('dis', k) > n('like', k)).sort((a, b) => n('dis', b) - n('dis', a)).slice(0, all.length - 4);
    return all.filter(k => !bad.includes(k));
  }
  function pickModes(ids) {
    const pool = modePool(), base = dayNum() + S.history.filter(h => h.date === dateKey()).length, step = pool.length >= 5 ? 2 : 1, used = [];
    return ids.map((id, i) => {
      const L = D.byId[id], fit = k => L && (!MODES[k].ok || MODES[k].ok(L)) && !used.includes(k);
      for (let j = 0; j < pool.length; j++) { const k = pool[(base + i * step + j) % pool.length]; if (fit(k)) { used.push(k); return k; } }
      return 'doc';
    });
  }
  /** Ghép cặp: bấm một ô bên trái rồi ô đúng nghĩa bên phải. onDone(số lần ghép sai). */
  function match(box, pairs, title, onDone) {
    const right = A.shuffle(pairs.map((_, i) => i)); let sel = null, left = pairs.length, miss = 0;
    box.innerHTML = `<div class="match"><h3>${title}</h3><p class="small muted">Bấm một ô bên trái, rồi bấm ô khớp với nó bên phải.</p><div class="mt-g"><div>${pairs.map((p, i) => `<button type="button" data-a="${i}">${esc(p[0])}</button>`).join('')}</div><div>${right.map(i => `<button type="button" data-b="${i}">${esc(pairs[i][1])}</button>`).join('')}</div></div><p class="mt-msg" aria-live="polite"></p></div>`;
    const as = [...box.querySelectorAll('[data-a]')], bs = [...box.querySelectorAll('[data-b]')], msg = box.querySelector('.mt-msg');
    as.forEach(b => b.onclick = () => { sel = b; as.forEach(x => x.classList.toggle('on', x === b)); });
    bs.forEach(b => b.onclick = () => {
      if (!sel) { msg.textContent = 'Chọn một ô bên trái trước.'; return; }
      if (b.dataset.b === sel.dataset.a) { [b, sel].forEach(x => { x.disabled = true; x.classList.remove('on'); x.classList.add('ok'); }); sel = null; msg.textContent = '✅ Khớp.'; A.act(1); if (!--left) { msg.textContent = miss ? `Xong, nhầm ${miss} lần.` : '🎯 Ghép đúng hết ngay lần đầu.'; onDone(miss); } }
      else { miss++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); msg.textContent = 'Chưa khớp, thử ô khác.'; }
    });
  }

  /* ---------- Buổi học ---------- */
  let timer = 0, paused = false, tickN = 0;
  const ses = () => S.active;
  const running = () => !!(ses() && A.page === 'learn' && $('#step'));
  const where = () => { const s = ses(); return s && running() ? STEPS[s.step]?.name || '' : ''; };
  const lessonsOf = s => s.ids.map(id => D.byId[id]).filter(Boolean);

  function start(ids) {
    S.active = { id: 's' + Date.now().toString(36), date: dateKey(), ids, modes: pickModes(ids), step: 0, sub: {}, spent: STEPS.map(() => 0), sc: { review: [0, 0], l: ids.map(() => null), think: null, recap: [0, 0] }, wrong: [], at: Date.now() };
    save(); A.go('learn');
  }
  function clock() {
    const s = ses(); if (!s || !$('#step-clock')) return;
    const left = STEPS[s.step].min * 60 - s.spent[s.step], all = s.spent.reduce((a, b) => a + b, 0), c = $('#step-clock');
    c.textContent = left >= 0 ? fmt(left) : '+' + fmt(-left); c.classList.toggle('over', left < 0);
    c.title = left < 0 ? 'Đã quá giờ dự kiến của phần này. Làm nốt rồi sang phần sau.' : 'Thời gian còn lại của phần này';
    $('#all-clock').textContent = `${fmt(all)} / ${TOTAL}:00`;
    $('#ses-bar').style.width = Math.min(100, all / (TOTAL * 60) * 100) + '%';
  }
  function tick() {
    const s = ses(); if (!s || !running() || paused || document.hidden || $('#modal')) return;
    s.spent[s.step]++; A.addTime(1); clock();
    if (++tickN % 15 === 0) save();
  }
  function frame(view) {
    const s = ses();
    view.innerHTML = `<div class="ses">
      <div class="ses-top">
        <div class="steps">${STEPS.map((p, i) => `<span class="pill ${i < s.step ? 'done' : i === s.step ? 'now' : ''}">${p.icon} <b>${p.name}</b> <small>${p.min}′</small></span>`).join('')}</div>
        <div class="clocks"><b id="step-clock">0:00</b><span class="muted" id="all-clock"></span><span class="grow"></span>
          <button class="btn ghost sm" id="ses-pause">⏸ Tạm dừng</button><button class="btn ghost sm" id="ses-exit">✕ Thoát</button></div>
        <div class="ses-progress"><i id="ses-bar"></i></div>
      </div>
      <section class="card step-body" id="step"></section>
    </div>`;
    $('#ses-pause').onclick = pause; $('#ses-exit').onclick = exit;
    clearInterval(timer); timer = setInterval(tick, 1000); paused = false; clock();
  }
  function pause() {
    paused = true;
    const box = A.modal(`<div class="center"><div class="big-emoji">⏸</div><h2>Đang tạm dừng</h2><p class="muted">Đồng hồ đã dừng. Buổi học được giữ nguyên.</p><button class="btn big" id="resume">▶ Học tiếp</button></div>`, 'narrow');
    box.querySelector('#resume').onclick = A.closeModal;
    const un = new MutationObserver(() => { if (!$('#modal')) { paused = false; un.disconnect(); } }); un.observe(document.body, { childList: true });
  }
  function exit() {
    const box = A.modal(`<h2>Thoát buổi học?</h2>
      <p>Các câu đã trả lời đều đã được ghi vào lịch ôn.</p>
      <div class="col"><button class="btn big" id="ex-keep">⏸ Tạm nghỉ, lát học tiếp</button>
      ${ses().sc.l.some(Boolean) ? '<button class="btn ghost" id="ex-end">🏁 Kết thúc sớm và ghi kết quả</button>' : ''}
      <button class="btn ghost" id="ex-drop">🗑 Bỏ buổi này (không ghi điểm buổi)</button>
      <button class="link" id="ex-back">Quay lại học</button></div>`, 'narrow');
    box.querySelector('#ex-keep').onclick = () => { save(); A.closeModal(); A.go('today'); };
    box.querySelector('#ex-end')?.addEventListener('click', () => { A.closeModal(); finish(); });
    box.querySelector('#ex-drop').onclick = () => { S.active = null; save(); A.closeModal(); A.go('today'); A.toast('Đã bỏ buổi học. Chọn lại bất cứ lúc nào.', 3000); };
    box.querySelector('#ex-back').onclick = A.closeModal;
  }
  function nextStep() {
    const s = ses(); if (!s) return;
    s.step++; s.sub = {}; save();
    if (s.step >= STEPS.length) return finish();
    const v = $('#view'); frame(v); draw(); scrollTo(0, 0);
  }
  function draw() {
    const s = ses(), k = STEPS[s.step].k, box = $('#step');
    if (k === 'review') return stepReview(box, s);
    if (k === 'think') return stepThink(box, s);
    if (k === 'recap') return stepRecap(box, s);
    return stepLesson(box, s, +k[1]);
  }
  const head = (t, sub) => `<div class="step-head"><h2>${t}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div id="step-main"></div>`;
  const nextBtn = (label = 'Sang phần tiếp ➜') => `<div class="row end"><button class="btn big" id="step-next">${label}</button></div>`;

  /* 1. Khởi động */
  function stepReview(box, s) {
    const L3 = lessonsOf(s), due = A.dueCards(40).filter(c => !s.ids.includes(c.L.id)), budget = STEPS[0].min * 60;
    box.innerHTML = head('🔁 Khởi động', due.length ? `${due.length} câu của các bài ĐÃ HỌC đang đến hạn ôn. Nhớ lại đúng lúc sắp quên là cách nhớ lâu nhất.` : 'Chưa có bài cũ nào cần ôn. Xem qua ba bài hôm nay rồi vào học: học trước, câu hỏi sau.');
    const main = $('#step-main'); let i = 0;
    /* Không hỏi gì về bài CHƯA học (góp ý của người học: chưa có nền thì không làm bài được). Chỉ ôn bài cũ, rồi cho xem trước ba bài hôm nay. */
    const preview = () => `<div class="col pre-list">${L3.map((L, k) => `<div class="pre-item" style="--c:${DOM[L.dom].color}"><span class="l-ic">${DOM[L.dom].icon}</span><span><small>Bài ${k + 1} · ${esc(DOM[L.dom].name)}${L.vid ? ' · 🎬 có video' : ''}</small><b>${esc(L.title)}</b>${L.q ? `<i>${esc(L.q)}</i>` : ''}</span></div>`).join('')}</div>`;
    const done = () => {
      const [ok, n] = s.sc.review;
      main.innerHTML = `<div class="center pad"><div class="big-emoji">${n ? (ok / n >= 0.8 ? '💪' : '🧩') : '🚀'}</div><h3>${n ? `Ôn xong: đúng ${ok}/${n} câu` : 'Sẵn sàng'}</h3>
        <p class="muted">${n ? 'Câu sai sẽ quay lại vào ngày mai; câu đúng sẽ lùi xa dần.' : 'Mỗi bài: xem video hoặc đọc (nghe) bài trước, sau đó mới trả lời câu hỏi.'}</p></div>
        <h4>Hôm nay học</h4>${preview()}${nextBtn('Vào Bài 1 ➜')}`;
      $('#step-next').onclick = nextStep;
    };
    const one = () => {
      if (i >= due.length || s.spent[0] > budget) return done();
      const c = due[i++];
      A.mcq(main, { ...c.q, tag: `🔁 Ôn ${i}/${due.length} · ${esc(DOM[c.L.dom].icon + ' ' + c.L.title)}`, onDone: (ok, ms) => { A.grade(c.cid, ok, ms); s.sc.review[1]++; if (ok) s.sc.review[0]++; else s.wrong.push(c.cid); save(); one(); } });
    };
    one();
  }

  /* 2–4. Bài học */
  function stepLesson(box, s, i) {
    const L = lessonsOf(s)[i];
    if (!L) return nextStep();
    if (!Array.isArray(s.modes) || s.modes.length !== s.ids.length) s.modes = pickModes(s.ids);
    const fits = k => MODES[k] && (!MODES[k].ok || MODES[k].ok(L));
    const read = () => {
      const k = fits(s.modes[i]) ? s.modes[i] : 'doc', M = MODES[k]; s.modes[i] = k;
      s.sub = { stage: 'read' }; save();
      const foot = `<div class="read-foot"><p class="small muted">Bấm nút dưới thì bài được gấp lại và bạn trả lời ${ASK} câu hỏi từ trí nhớ. Chưa chắc thì cứ xem lại, không ai giục.</p><button class="btn big" id="read-done">✅ Học xong · làm ${ASK} câu hỏi</button></div>`;
      const endFoot = () => { $('#l-end').innerHTML = foot; $('#read-done').onclick = quiz; };
      const goOn = () => $('#l-end').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      box.innerHTML = `<div class="mode"><span class="mode-ic">${M.icon}</span><span><b>Kiểu học: ${M.name}</b><small>${M.how}${M.why ? ` <i>(${M.why})</i>` : ''}</small></span><button type="button" class="link" id="mode-sw">↻ Đổi kiểu</button></div><div id="l-pre"></div><div id="l-main"></div><div id="l-end"></div>`;
      $('#mode-sw').onclick = () => { stopSpeak(); const ks = modePool().filter(fits); s.modes[i] = ks[(ks.indexOf(k) + 1) % ks.length]; read(); };
      const main = $('#l-main'), pre = $('#l-pre');
      if (k === 'chuyen') {
        pre.innerHTML = `<section class="ex-box"><h3>🧒 ${esc(L.ex.t)}</h3>${L.ex.p.map(p => `<p>${md(p)}</p>`).join('')}</section><div id="l-mt"></div>`;
        const show = () => { main.innerHTML = lessonHtml(L, { keys: false, ex: false }); endFoot(); };
        match($('#l-mt'), L.ex.map, 'Chi tiết nào ứng với khái niệm nào?', show);
        $('#l-mt').insertAdjacentHTML('beforeend', '<button type="button" class="link" id="mt-skip">Vào bài luôn ›</button>');
        $('#mt-skip').onclick = () => { $('#mt-skip').remove(); show(); };
      } else if (k === 'khuc') {
        main.innerHTML = lessonHtml(L, { keys: false }); const secs = $$('#l-main .l-sec'), use = $('#l-main .use-box'); let n = 0;
        secs.forEach((x, q) => { x.hidden = q > 0; }); if (use) use.hidden = true;
        const ask = () => {
          const cur = secs[n], h = L.secs[n].h, bar = document.createElement('div'); bar.className = 'kh-bar'; bar.innerHTML = `<button type="button" class="btn">Đọc xong phần ${n + 1}/${secs.length} · gấp lại</button>`; cur.after(bar);
          bar.querySelector('button').onclick = () => {
            cur.hidden = true; bar.innerHTML = `<div class="tip"><b>Không nhìn lại: phần «${esc(h)}» nói điều gì chính?</b><p class="small muted">Nói thành lời một câu, rồi bấm tiếp.</p><div class="row"><button type="button" class="btn ghost" data-r="0">Chưa nhớ · xem lại</button><button type="button" class="btn" data-r="1">Nói được rồi ➜</button></div></div>`;
            bar.querySelector('[data-r="0"]').onclick = () => { cur.hidden = false; bar.remove(); ask(); };
            bar.querySelector('[data-r="1"]').onclick = () => { bar.remove(); cur.hidden = false; A.act(1); n++; if (n < secs.length) { secs[n].hidden = false; ask(); secs[n].scrollIntoView({ block: 'start', behavior: 'smooth' }); } else { if (use) use.hidden = false; endFoot(); goOn(); } };
          };
        }; ask();
      } else if (k === 'san') {
        const T = A.shuffle(L.terms).slice(0, 5).map(t => [t.t, t.d]);
        pre.innerHTML = `<div class="tip"><b>🔎 Để ý khi đọc:</b> ${T.map(t => esc(t[0])).join(' · ')}</div>`;
        main.innerHTML = lessonHtml(L, { keys: false });
        $('#l-end').innerHTML = '<div class="read-foot"><button type="button" class="btn big" id="mt-go">🔎 Đọc xong · ghép thuật ngữ</button></div>';
        $('#mt-go').onclick = () => { stopSpeak(); pre.innerHTML = ''; main.innerHTML = ''; $('#l-end').innerHTML = ''; match(main, T, 'Ghép thuật ngữ với nghĩa', () => { endFoot(); goOn(); }); scrollTo(0, 0); };
      } else if (k === 'day') {
        main.innerHTML = lessonHtml(L, { keys: false });
        $('#l-end').innerHTML = '<div class="read-foot"><button type="button" class="btn big" id="dy-go">👩‍🏫 Đọc xong · giảng lại</button></div>';
        $('#dy-go').onclick = () => {
          stopSpeak(); main.innerHTML = `<h3>👩‍🏫 Giảng lại cho một em lớp 5</h3><p class="think-q">${esc(L.title)}</p><p class="muted small">3–4 câu, từ dễ hiểu, có một ví dụ của riêng bạn. Có thể bấm micro trên bàn phím để nói.</p><textarea id="dy-t" rows="5" placeholder="Em biết không, …"></textarea>`;
          $('#dy-t').onkeydown = e => e.stopPropagation(); $('#l-end').innerHTML = '<div class="row end"><button type="button" class="btn big" id="dy-ok">So với ý chốt ➜</button></div>'; scrollTo(0, 0);
          $('#dy-ok').onclick = () => { if ($('#dy-t').value.trim().length < 20) return A.toast('Viết ít nhất một hai câu rồi mới so.', 2500); A.act(2); $('#dy-t').readOnly = true; main.insertAdjacentHTML('beforeend', `<div class="keys"><h4>🔑 Lời giảng của bạn đã có những ý này chưa?</h4><ul>${L.keys.map(x => `<li>${md(x)}</li>`).join('')}</ul></div>`); endFoot(); goOn(); };
        };
      } else { main.innerHTML = lessonHtml(L, { keys: false, fold: k === 'nghe' }); endFoot(); }
      scrollTo(0, 0);
    };
    const quiz = () => {
      s.sub = { stage: 'quiz' }; save(); stopSpeak();
      box.innerHTML = head(`🧠 ${esc(L.title)}`, 'Trả lời từ trí nhớ. Sai không sao: lời giải thích ngay sau mỗi câu mới là lúc học.'); scrollTo(0, 0);
      const idxs = [...Array(Math.min(ASK, L.quiz.length)).keys()];
      runQuiz($('#step-main'), L, idxs, r => {
        s.sc.l[i] = [r.ok, r.n]; r.wrong.forEach(qi => s.wrong.push(L.id + '#' + qi)); markLesson(L, pct(r.ok, r.n));
        s.sub = { stage: 'sum' }; save(); sum();
      }, { tag: `${DOM[L.dom].icon} Bài ${i + 1}` });
    };
    const sum = () => {
      const [ok, n] = s.sc.l[i] || [0, 0];
      box.innerHTML = `<div class="step-head"><h2>${ok === n ? '🎯' : ok / n >= 0.5 ? '👍' : '🧩'} Bài ${i + 1}: đúng ${ok}/${n}</h2><p class="muted">${esc(L.title)}</p></div>
        ${coreHtml(L)}<div class="keys"><h4>🔑 Ý chốt cần mang theo</h4><ul>${L.keys.map(k => `<li>${md(k)}</li>`).join('')}</ul></div>
        <div class="row"><button class="btn ghost" id="re-read">📖 Xem lại bài</button><button class="btn ghost" id="note-it">📒 Ghi vào sổ</button><button class="btn ghost" id="ask-it">💬 Hỏi thêm về bài này</button></div>
        ${nextBtn(i < 2 ? `Sang Bài ${i + 2} ➜` : 'Sang phần Tự luận ➜')}`;
      $('#re-read').onclick = () => A.modal(lessonHtml(L), 'wide');
      $('#note-it').onclick = () => A.bubble?.open('nb', { ref: L.id });
      $('#ask-it').onclick = () => A.bubble?.open('ask', { ref: L.id });
      $('#step-next').onclick = nextStep; scrollTo(0, 0);
    };
    if (s.sub?.stage === 'sum' && s.sc.l[i]) sum(); else if (s.sub?.stage === 'quiz') quiz(); else read();
  }

  /* 5. Tự luận */
  const THINK_SYS = () => `Bạn là người chấm bài tự luận ngắn cho một app tự học của người trưởng thành.\n${A.AI_RULES}\nBạn nhận: bài học (tóm tắt), câu hỏi, các ý một câu trả lời tốt cần có, và câu trả lời của người học. Chấm nghiêm nhưng công bằng: chỉ tính ý nào người học thật sự nêu ra (diễn đạt khác vẫn tính). Trả về DUY NHẤT một khối JSON:\n{"score": số 0-100, "good": "1 câu: điểm làm được", "miss": ["ý còn thiếu hoặc sai, mỗi ý 1 câu, tối đa 3"], "fix": "1-2 câu: cách nghĩ đúng hơn, dựa trên nội dung bài"}`;
  function stepThink(box, s) {
    const Ls = lessonsOf(s).filter(L => L.think);
    if (!Ls.length) { s.sc.think = null; return nextStep(); }
    /* Mặc định chọn bài vừa làm kém nhất: nơi cần nghĩ thêm nhất. */
    let cur = s.sub.pick && D.byId[s.sub.pick] || [...Ls].sort((a, b) => (pct(...(s.sc.l[s.ids.indexOf(a.id)] || [1, 1])) ?? 100) - (pct(...(s.sc.l[s.ids.indexOf(b.id)] || [1, 1])) ?? 100))[0];
    const render = () => {
      box.innerHTML = head('✍️ Tự luận', 'Viết ra bằng lời của mình là lúc biết mình hiểu thật hay chỉ thấy quen. Vài câu là đủ.') ;
      $('#step-main').innerHTML = `<div class="chips">${Ls.map(L => `<button class="chip ${L === cur ? 'on' : ''}" data-l="${esc(L.id)}">${DOM[L.dom].icon} ${esc(L.title.length > 34 ? L.title.slice(0, 32) + '…' : L.title)}</button>`).join('')}</div>
        <p class="think-q">${esc(cur.think.q)}</p>
        <textarea id="think-a" rows="6" placeholder="Viết câu trả lời của bạn (3–6 câu)…">${esc(s.sub.text || '')}</textarea>
        <div class="row end"><button class="link" id="think-skip" title="Phần Tự luận sẽ tính 0 điểm">Bỏ qua (tính 0 điểm phần này)</button><button class="btn big" id="think-go">Xong · xem các ý cần có</button></div>`;
      $$('#step-main [data-l]').forEach(b => b.onclick = () => { s.sub.text = $('#think-a').value; cur = D.byId[b.dataset.l]; s.sub.pick = cur.id; save(); render(); });
      const ta = $('#think-a'); ta.oninput = () => { s.sub.text = ta.value; }; ta.onkeydown = e => e.stopPropagation();
      $('#think-skip').onclick = () => { s.sc.think = 0; s.sub = {}; save(); nextStep(); };
      $('#think-go').onclick = () => { const t = ta.value.trim(); if (t.length < 30) { A.toast('Viết thêm một chút (ít nhất vài câu) rồi mới so với đáp án.', 3000); return ta.focus(); } s.sub.text = t; s.sub.pick = cur.id; s.sub.checked = true; save(); check(t); };
    };
    const check = text => {
      (S.lessons[cur.id] ||= { n: 0 }).ans = text.slice(0, 2000); S.lessons[cur.id].t = Date.now(); A.act(3); save();
      const pts = cur.think.pts;
      $('#step-main').innerHTML = `<p class="think-q">${esc(cur.think.q)}</p><blockquote class="think-mine">${esc(text)}</blockquote>
        <h4>Câu trả lời của bạn có những ý này không? Đánh dấu ý đã có:</h4>
        <div class="col pts">${pts.map((p, i) => `<label class="pt"><input type="checkbox" data-p="${i}"><span>${md(p)}</span></label>`).join('')}</div>
        <div id="think-ai"></div>
        <div class="row end">${A.aiOn() ? '<button class="btn ghost" id="think-ask">🤖 Nhờ AI chấm</button>' : ''}<button class="btn big" id="think-done">Ghi điểm · sang Chốt bài ➜</button></div>`;
      let aiScore = null;
      $('#think-done').onclick = () => { const n = $$('#step-main [data-p]:checked').length; s.sc.think = aiScore ?? Math.round(100 * n / Math.max(1, pts.length)); s.sub = {}; save(); nextStep(); };
      const ab = $('#think-ask'); if (ab) ab.onclick = async () => {
        ab.disabled = true; const out = $('#think-ai'); out.innerHTML = '<p class="muted"><span class="spin-dot"></span> AI đang đọc bài của bạn…</p>';
        try {
          const r = A.jsonFrom(await A.ask([{ role: 'user', content: `BÀI HỌC: ${cur.title}\nÝ chốt: ${cur.keys.join(' | ')}\n\nCÂU HỎI: ${cur.think.q}\n\nCÁC Ý CẦN CÓ:\n${pts.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\nCÂU TRẢ LỜI CỦA NGƯỜI HỌC:\n${text}` }], { sys: THINK_SYS(), max: 900, whole: true }));
          aiScore = Math.max(0, Math.min(100, Math.round(+r.score || 0)));
          out.innerHTML = `<div class="tip"><b>🤖 AI chấm: ${aiScore}/100</b><p>✅ ${esc(r.good || '')}</p>${(Array.isArray(r.miss) ? r.miss : []).slice(0, 3).map(m => `<p>➖ ${esc(m)}</p>`).join('')}${r.fix ? `<p>💡 ${esc(r.fix)}</p>` : ''}<p class="small muted">Điểm AI chấm sẽ được ghi thay cho phần tự đánh dấu.</p></div>`;
        } catch (e) { out.innerHTML = `<p class="bad small">AI chưa chấm được (${esc(e.message)}). Bạn tự đánh dấu các ý ở trên nhé.</p>`; ab.disabled = false; }
      };
    };
    if (s.sub.checked) check(s.sub.text || ''); else render();
  }

  /* 6. Chốt bài */
  function stepRecap(box, s) {
    const items = lessonsOf(s).map(L => {
      const w = s.wrong.map(c => c.split('#')).find(([id]) => id === L.id);
      const qi = w ? +w[1] : Math.min(ASK, L.quiz.length - 1);
      return { L, qi };
    });
    box.innerHTML = head('🏁 Chốt bài', 'Mỗi bài một câu. Câu sai sẽ hỏi lại đến khi đúng.');
    const main = $('#step-main'), queue = [...items], seen = new Set(); let n = 0;
    const one = () => {
      if (!queue.length) return nextStep();
      const it = queue.shift(), first = !seen.has(it); seen.add(it);
      A.mcq(main, { ...it.L.quiz[it.qi], tag: `🏁 ${esc(DOM[it.L.dom].icon + ' ' + it.L.title)}${first ? ` · ${++n}/${items.length}` : ' · hỏi lại'}`, next: queue.length ? 'Tiếp ➜' : 'Xem kết quả ➜', onDone: (ok, ms) => { if (first) { A.grade(it.L.id + '#' + it.qi, ok, ms); s.sc.recap[1]++; if (ok) s.sc.recap[0]++; } if (!ok) queue.push(it); save(); one(); } });
    };
    one();
  }

  /* ---------- Kết thúc buổi, báo cáo ---------- */
  function score(s) {
    const lp = s.sc.l.filter(Boolean).map(([ok, n]) => pct(ok, n)), parts = [];
    if (lp.length) parts.push(['Bài học', Math.round(lp.reduce((a, b) => a + b, 0) / lp.length), 0.55]);
    if (s.sc.review[1]) parts.push(['Ôn lại', pct(...s.sc.review), 0.15]);
    if (s.sc.think != null) parts.push(['Tự luận', s.sc.think, 0.15]);
    if (s.sc.recap[1]) parts.push(['Chốt bài', pct(...s.sc.recap), 0.15]);
    const w = parts.reduce((a, p) => a + p[2], 0) || 1;
    return { parts, overall: Math.round(parts.reduce((a, p) => a + p[1] * p[2], 0) / w) };
  }
  function finish() {
    const s = ses(); clearInterval(timer); stopSpeak();
    const { parts, overall } = score(s), sec = s.spent.reduce((a, b) => a + b, 0);
    const rec = { id: s.id, at: Date.now(), date: dateKey(), min: Math.round(sec / 60), overall, ids: s.ids.filter((_, k) => s.sc.l[k]), modes: (s.modes || []).filter((_, k) => s.sc.l[k]), parts: Object.fromEntries(parts.map(p => [p[0], p[1]])), wrong: [...new Set(s.wrong)].slice(0, 30) };
    S.history.push(rec); S.active = null; A.markSession(); save(); A.sync?.flush?.();
    A.go('report', rec.id);
  }
  const letter = n => n >= 85 ? 'A' : n >= PASS ? 'B' : n >= 55 ? 'C' : 'D';
  /** Nhận xét kiểu giáo viên nghiêm: chuẩn cao + tin người học làm được; 1 điểm mạnh, tối đa 2 việc cần sửa, bước tiếp theo cụ thể. */
  function teacher(rec) {
    const P = Object.entries(rec.parts), best = [...P].sort((a, b) => b[1] - a[1])[0], weak = P.filter(p => p[1] < PASS).sort((a, b) => a[1] - b[1]).slice(0, 2);
    const ADV = {
      'Bài học': 'Lần tới đọc chậm hơn và dừng sau mỗi phần để tự nhắc lại ý chính bằng lời của mình trước khi đọc tiếp.',
      'Ôn lại': 'Các thẻ sai đã được xếp lại vào ngày mai. Mở app mỗi ngày, dù chỉ 5 phút ôn, quan trọng hơn một buổi dài rồi nghỉ ba ngày.',
      'Tự luận': 'Đừng bỏ phần tự luận: viết ra ba câu bằng lời của mình là phép thử hiểu thật. Lần tới viết trước, rồi mới so với các ý cần có.',
      'Chốt bài': 'Câu chốt sai nghĩa là ý đó chưa đọng. Mở lại «Ý chốt» của bài trong Thư viện và đọc to một lần trước khi ngủ.',
    };
    const lines = [];
    lines.push(best ? `Điểm mạnh hôm nay: <b>${esc(best[0])}</b> đạt ${best[1]}/100.` : 'Bạn đã đi hết buổi học.');
    if (!weak.length) lines.push(rec.overall >= 85 ? 'Không có phần nào dưới chuẩn. Giữ đúng nhịp này: ngày mai các câu hôm nay sẽ quay lại để kiểm tra bạn còn nhớ không.' : 'Mọi phần đều đạt. Muốn lên mức A: trả lời chậm lại một nhịp ở những câu thấy «quen quen».');
    for (const [k, v] of weak) lines.push(`<b>${esc(k)}</b> mới ${v}/100. ${ADV[k] || ''}`);
    if (rec.min < 35) lines.push(`Buổi này bạn học ${rec.min} phút, chưa tới 50. Học nhanh không sai, nhưng đọc lướt thì tuần sau quên: còn thời gian thì ôn thêm thẻ hoặc đọc thêm một bài ở Thư viện.`);
    return lines;
  }
  A.pages.report = {
    title: 'Kết quả buổi học', nav: 'today',
    render(view, id) {
      const rec = S.history.find(h => h.id === id) || S.history.at(-1);
      if (!rec) return A.go('today');
      const g = letter(rec.overall), Ls = rec.ids.map(x => D.byId[x]).filter(Boolean), due = A.dueCards(999, dayNum() + 1).length;
      const wrong = (rec.wrong || []).map(c => { const [lid, qi] = c.split('#'), L = D.byId[lid]; return L && L.quiz[+qi] ? { L, q: L.quiz[+qi] } : null; }).filter(Boolean);
      view.innerHTML = `<section class="card pad report">
        <div class="rep-head"><div class="grade g-${g}">${g}</div><div><p class="eyebrow">KẾT QUẢ BUỔI HỌC · ${esc(rec.date.split('-').reverse().join('/'))}</p><h2>${rec.overall}/100 · ${rec.overall >= PASS ? 'Đạt' : 'Chưa đạt'}</h2><p class="muted">${rec.min} phút học · ${Ls.length} bài · 🔥 chuỗi ${A.streakAlive()} ngày</p></div></div>
        ${Object.entries(rec.parts).map(([k, v]) => `<div class="rbar"><span>${esc(k)}</span><div><i class="${v >= 85 ? 'g' : v >= PASS ? 'y' : 'r'}" style="width:${v}%"></i></div><b>${v}</b></div>`).join('')}
        <div class="teacher"><div class="t-ava">🧑‍🏫</div><div>${teacher(rec).map(l => `<p>${l}</p>`).join('')}<p><b>Bước tiếp theo:</b> ngày mai có ${due} câu đến hạn ôn và 3 bài mới.</p></div></div>
        <div id="sv"></div>
        <h3>Bài đã học</h3>
        <div class="col">${Ls.map(L => `<a class="lrow" href="#lesson/${esc(L.id)}"><span class="l-ic" style="--c:${DOM[L.dom].color}">${DOM[L.dom].icon}</span><span><b>${esc(L.title)}</b><small>${esc(DOM[L.dom].name)}</small></span><span class="muted">Xem lại ›</span></a>`).join('')}</div>
        ${wrong.length ? `<details class="l-box" open><summary>❗ ${wrong.length} câu đã sai trong buổi (đọc lại lời giải)</summary>${wrong.map(w => `<div class="wq"><b>${esc(w.q.q)}</b><p class="good">✔ ${esc(w.q.o[w.q.a])}</p><p class="small muted">${esc(w.q.why || '')}</p></div>`).join('')}</details>` : ''}
        ${rec.min < TOTAL - 5 ? `<div class="tip">⏱ Còn khoảng <b>${TOTAL - rec.min} phút</b> cho đủ 50′. <a href="#lib">Đọc thêm một bài</a> hoặc <a href="#news">xem bảng tin hôm nay</a>.</div>` : ''}
        <div class="row center"><a class="btn big" href="#today">🏠 Về trang Hôm nay</a><a class="btn ghost" href="#news">📰 Đọc tin hôm nay</a></div>
      </section>`;
      A.surveyCard($('#sv'), rec);
    },
  };

  A.pages.learn = {
    title: 'Buổi học', nav: 'today',
    render(view) {
      const s = ses();
      if (!s) return A.go('today');
      /* Bài trong buổi dở không còn tồn tại (dữ liệu đổi): bỏ buổi đó. */
      if (lessonsOf(s).length !== s.ids.length || s.step >= STEPS.length) { S.active = null; save(); return A.go('today'); }
      frame(view); draw();
    },
  };

  /* ---------- Ôn nhanh ngoài buổi học ---------- */
  function quickReview(view, back = 'today') {
    const due = A.dueCards(20); let i = 0, ok = 0;
    view.innerHTML = `<section class="card step-body"><div class="step-head"><h2>🔁 Ôn nhanh</h2><p class="muted">${due.length ? `${due.length} câu đến hạn.` : ''}</p></div><div id="qr"></div></section>`;
    const box = $('#qr');
    const one = () => {
      if (!box.isConnected) return;
      if (i >= due.length) { box.innerHTML = `<div class="center pad"><div class="big-emoji">${due.length ? '✅' : '🌤️'}</div><h3>${due.length ? `Xong: đúng ${ok}/${due.length}` : 'Chưa có câu nào đến hạn'}</h3><p class="muted">${due.length ? 'Câu sai quay lại ngày mai.' : 'Học một buổi để có thẻ ôn, hoặc quay lại vào ngày mai.'}</p><a class="btn" href="#${back}">Xong</a></div>`; return; }
      const c = due[i++];
      A.mcq(box, { ...c.q, tag: `🔁 ${i}/${due.length} · ${esc(DOM[c.L.dom].icon + ' ' + c.L.title)}`, onDone: (g, ms) => { A.grade(c.cid, g, ms); if (g) ok++; save(); one(); } });
    };
    one();
  }
  A.pages.review = { title: 'Ôn nhanh', nav: 'today', render: v => quickReview(v) };

  /* ---------- Thư viện ---------- */
  const domStat = d => { const Ls = D.byDom[d.id] || [], done = Ls.filter(L => S.lessons[L.id]).length, ms = Ls.map(L => A.mastery(L)).filter(x => x != null); return { n: Ls.length, done, m: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / Ls.length) : 0 }; };
  A.domStat = domStat;
  /** Một dòng bài học. no: số thứ tự trong lộ trình (trang lĩnh vực). Luôn cho thấy: đã học chưa, học mấy lần, điểm lần cuối, còn nhớ bao nhiêu. */
  const lrow = (L, no) => {
    const r = S.lessons[L.id], m = A.mastery(L);
    return `<a class="lrow ${r ? 'done' : ''}" href="#lesson/${esc(L.id)}"><span class="l-ic" style="--c:${DOM[L.dom].color}">${r ? '✓' : typeof no === 'number' ? no : DOM[L.dom].icon}</span><span><b>${typeof no === 'number' ? `Bài ${no}. ` : ''}${esc(L.title)}</b><small>${L.ai ? '✨ AI soạn · ' : ''}${lvDots(L.lv)} · ≈ ${readMin(L)} phút${L.vid ? ' · 🎬 video' : ''}${r ? ` · đã học ${r.n || 1} lần${r.sc != null ? ` · lần cuối đúng ${r.sc}%` : ''}` : ' · chưa học'}</small>${m != null ? `<span class="mini"><i style="width:${m}%"></i></span>` : ''}</span>${m != null ? `<span class="badge ${m >= 70 ? 'ok' : m >= 40 ? 'mid' : 'low'}" title="Mức nhớ hiện tại">nhớ ${m}%</span>` : '<span class="badge new">mới</span>'}${S.marks[L.id] ? '<span title="Đã đánh dấu">🔖</span>' : ''}</a>`;
  };
  A.lrow = lrow;
  A.pages.lib = {
    title: 'Thư viện',
    render(view, arg) {
      if (arg && DOM[arg]) return domPage(view, DOM[arg]);
      const total = D.lessons.length, done = D.lessons.filter(L => S.lessons[L.id]).length;
      view.innerHTML = `<div class="page-head"><h2>📚 Thư viện tri thức</h2><p class="muted">${total} bài trong 13 lĩnh vực · đã học ${done}. Mỗi bài mở bằng một vấn đề ít người nghĩ tới, có lập luận, phản biện và nguồn dẫn.</p></div>
        <div class="search"><input class="input" id="lib-q" type="search" placeholder="🔎 Tìm bài theo tên, thuật ngữ…" autocomplete="off"></div>
        <div id="lib-res"></div>
        <div id="lib-tree"><div class="sec-h"><h3>🌳 Cây tư tưởng</h3></div>${A.treeLinks()}<div class="sec-h"><h3>13 lĩnh vực</h3></div></div>
        <div class="dgrid" id="lib-doms">${DOMS.map(d => { const st = domStat(d), on = domOn(d.id); return `<a class="dcard ${on ? '' : 'off'}" href="#lib/${d.id}" style="--c:${d.color}"><span class="d-ic">${d.icon}</span><b>${esc(d.name)}</b><small>${st.done}/${st.n} bài${on ? '' : ' · đang tắt'}</small><span class="mini"><i style="width:${st.n ? st.done / st.n * 100 : 0}%"></i></span></a>`; }).join('')}</div>
        ${D.missing.length ? `<p class="small warn">Chưa tải được: ${D.missing.map(x => esc(DOM[x].name)).join(', ')}. Kiểm tra mạng rồi bấm 🔄.</p>` : ''}`;
      const inp = $('#lib-q'), res = $('#lib-res'), norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
      inp.onkeydown = e => e.stopPropagation();
      inp.oninput = () => {
        const q = norm(inp.value.trim()); $('#lib-doms').hidden = $('#lib-tree').hidden = !!q;
        if (!q) return res.innerHTML = '';
        const hit = D.lessons.filter(L => norm(L.title + ' ' + L.q + ' ' + L.keys.join(' ') + ' ' + L.terms.map(t => t.t).join(' ')).includes(q)).slice(0, 30);
        res.innerHTML = hit.length ? `<div class="col">${hit.map(L => lrow(L)).join('')}</div>` : '<p class="muted pad center">Không thấy bài nào khớp.</p>';
      };
    },
  };
  /* Sơ đồ tư duy của lĩnh vực: dòng vận hành chính + các nhánh; mỗi ý con trỏ tới bài dạy nó (✓ = đã học). */
  function mapHtml(m, d) {
    const chip = id => { const L = D.byId[id]; if (!L) return ''; const done = !!S.lessons[id]; return `<a class="mm-l ${done ? 'done' : ''}" href="#lesson/${esc(id)}" title="${esc(L.title)}">${done ? '✓ ' : ''}Bài ${L.ord + 1}</a>`; };
    const kids = b => (Array.isArray(b.kids) ? b.kids : []).filter(k => k && k.t);
    return `<section class="card pad mm" style="--c:${d.color}"><h3>🧭 Sơ đồ hệ thống</h3>
      ${m.sum ? `<p class="mm-sum">${esc(m.sum)}</p>` : ''}
      ${Array.isArray(m.flow) && m.flow.length ? `<div class="mm-flow">${m.flow.map(x => `<span>${esc(x)}</span>`).join('<i>➜</i>')}</div>` : ''}
      <div class="mm-root"><span>${d.icon} ${esc(d.name)}</span></div>
      <div class="mm-grid">${m.branches.filter(b => b && b.t).map(b => `<div class="mm-b"><b>${esc(b.t)}</b>${b.d ? `<small>${esc(b.d)}</small>` : ''}
        <ul>${kids(b).map(k => `<li><span>${esc(k.t)}</span>${k.d ? `<small>${esc(k.d)}</small>` : ''}<span class="mm-ls">${(Array.isArray(k.ls) ? k.ls : []).map(chip).join('') || '<em>chưa có bài</em>'}</span></li>`).join('')}</ul></div>`).join('')}</div>
      <p class="small muted">Bấm vào «Bài n» để mở bài dạy ý đó. ✓ là bài đã học.</p></section>`;
  }
  function domPage(view, d) {
    const Ls = D.byDom[d.id] || [], st = domStat(d), core = Ls.filter(L => !L.ai), extra = Ls.filter(L => L.ai), next = core.find(L => !S.lessons[L.id]);
    view.innerHTML = `<div class="page-head"><a class="back" href="#lib">‹ Thư viện</a><h2><span style="color:${d.color}">${d.icon}</span> ${esc(d.name)}</h2>
        <div class="dom-prog" style="--c:${d.color}"><div><i style="width:${st.n ? st.done / st.n * 100 : 0}%"></i></div><b>Đã học ${st.done}/${st.n} bài</b><span class="muted">· còn nhớ trung bình ${st.m}%</span></div></div>
      ${d.id === 'tl' ? A.treeLinks() : ''}
      <div id="dom-map"></div>
      <div class="sec-h"><h3>🪜 Lộ trình: từ nền đến nâng cao</h3>${next ? `<a href="#lesson/${esc(next.id)}">Học bài tiếp theo ›</a>` : ''}</div>
      <div class="col">${core.length ? core.map((L, i) => lrow(L, i + 1)).join('') : '<p class="muted pad center">Chưa có bài nào cho lĩnh vực này.</p>'}</div>
      ${extra.length ? `<div class="sec-h"><h3>✨ Bài AI soạn thêm</h3></div><div class="col">${extra.map(L => lrow(L)).join('')}</div>` : ''}
      <section class="card pad ai-make"><h3>✨ Nhờ AI soạn bài mới</h3>
        <p class="small muted">Hết bài, hoặc muốn đào sâu một đề tài riêng trong lĩnh vực này? AI soạn một bài đúng khuôn (vấn đề, lập luận, phản biện, 6 câu hỏi). Bài AI soạn luôn được gắn nhãn, và nguồn dẫn cần bạn tự kiểm lại.</p>
        ${A.aiOn() ? `<div class="row nowrap"><input class="input" id="mk-topic" placeholder="Đề tài muốn học (để trống: AI tự chọn)" autocomplete="off"><button class="btn" id="mk-go">Soạn bài</button></div><p class="small" id="mk-msg"></p>` : '<button class="btn ghost" id="mk-key">🔑 Thêm khóa AI để dùng</button>'}
      </section>`;
    A.loadMap(d.id).then(m => { const box = $('#dom-map'); if (m && box && A.page === 'lib' && A.arg === d.id) box.innerHTML = mapHtml(m, d); });
    $('#mk-key')?.addEventListener('click', () => A.openSettings?.('ai'));
    const go = $('#mk-go'); if (go) { $('#mk-topic').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go.click(); }; go.onclick = () => makeLesson(d, $('#mk-topic').value.trim(), go, $('#mk-msg')); }
  }
  const MAKE_SYS = () => `Bạn soạn một bài học cho app tự học «Tri Thức 50′».\n${A.AI_RULES}\nNgười học: người Việt trưởng thành, đã đi làm, muốn bổ túc kiến thức nền. Bài KHÔNG sơ đẳng: mở bằng một vấn đề ít người nghĩ tới (nghịch lý, ngộ nhận phổ biến), rồi lập luận theo bằng chứng mạnh nhất hiện có, có phần phản biện hoặc giới hạn của bằng chứng, có phần vận dụng.\nTrả về DUY NHẤT một khối JSON đúng khuôn sau, không lời dẫn:\n{"title":"tối đa 90 ký tự","q":"câu hỏi lớn của bài, 1-2 câu","lv":1|2|3,"secs":[{"h":"tên phần","p":["đoạn văn","đoạn văn"]}],"keys":["3-5 ý chốt"],"terms":[{"t":"thuật ngữ (nguyên gốc)","d":"định nghĩa một câu"}],"src":[{"c":"Tác giả (năm). Tên công trình. Nơi công bố."}],"quiz":[{"q":"câu hỏi","o":["4 lựa chọn"],"a":0,"why":"vì sao đúng, vì sao lựa chọn hay nhầm lại sai"}],"think":{"q":"câu hỏi tự luận gắn với công việc của người học","pts":["3-5 ý cần có"]}}\nYêu cầu: 4-5 phần trong secs, tổng 650-900 từ; chỉ dùng **đậm** và chú thích [n] trỏ tới src; đúng 6 câu quiz kiểm tra hiểu và vận dụng, mỗi câu 4 lựa chọn dài xấp xỉ nhau, vị trí đáp án đúng thay đổi, không dùng «tất cả các ý trên»; 3-5 nguồn CÓ THẬT (không ghi đường dẫn).`;
  async function makeLesson(d, topic, btn, msg) {
    btn.disabled = true; msg.innerHTML = '<span class="spin-dot"></span> AI đang soạn bài (khoảng 1 phút)…';
    try {
      const have = (D.byDom[d.id] || []).map(L => '- ' + L.title).join('\n');
      const L = A.jsonFrom(await A.ask([{ role: 'user', content: `Lĩnh vực: ${d.name}.\n${topic ? 'Đề tài người học muốn: ' + topic : 'Tự chọn một đề tài hay, khác các bài đã có.'}\n\nCác bài ĐÃ CÓ (không soạn trùng):\n${have || '(chưa có)'}` }], { sys: MAKE_SYS(), max: 7000, whole: true, effort: 'medium', timeout: 240000, first: 60000, onText: t => { msg.innerHTML = `<span class="spin-dot"></span> AI đang viết… ${t.length} ký tự`; } }));
      L.id = `${d.id}-a${Date.now().toString(36)}`; L.dom = d.id; L.at = Date.now(); if (![1, 2, 3].includes(L.lv)) L.lv = 2;
      if (!A.validLesson(L) || A.lessonWords(L) < 300) throw Error('Bài AI trả về chưa đủ khuôn. Thử lại.');
      for (const s of L.src || []) delete s.u; /* không tin đường dẫn do AI viết ra */
      S.aiLessons.push(structuredClone(L)); A.addLesson(L, true); save(); A.sync?.flush?.();
      A.toast('✨ Đã soạn xong bài mới.', 3000); A.go('lesson', L.id);
    } catch (e) { msg.innerHTML = `<span class="bad">❌ ${esc(String(e.message).slice(0, 200))}</span>`; btn.disabled = false; }
  }

  /* ---------- Trang đọc một bài ---------- */
  A.pages.lesson = {
    title: 'Bài học', nav: 'lib',
    render(view, id) {
      const L = D.byId[id]; if (!L) return A.go('lib');
      const r = S.lessons[L.id], d = DOM[L.dom];
      const bar = () => `<a class="back" href="#lib/${d.id}">‹ ${esc(d.name)}</a><span class="grow"></span><button class="btn ghost sm" id="l-mark">${S.marks[L.id] ? '🔖 Đã đánh dấu' : '🔖 Đánh dấu'}</button>${L.ai ? '<button class="btn ghost sm" id="l-del">🗑 Xóa bài AI</button>' : ''}`;
      view.innerHTML = `<div class="l-bar">${bar()}</div><section class="card pad">${lessonHtml(L)}
        ${L.think ? `<div class="l-think"><h4>✍️ Câu hỏi tự luận</h4><p class="think-q">${esc(L.think.q)}</p>${r?.ans ? `<blockquote class="think-mine"><small class="muted">Bạn đã viết:</small><br>${esc(r.ans)}</blockquote>` : ''}<details class="l-box"><summary>Các ý một câu trả lời tốt cần có</summary><ul>${L.think.pts.map(p => `<li>${md(p)}</li>`).join('')}</ul></details></div>` : ''}
        <div class="row center l-act"><button class="btn big" id="l-quiz">🧠 Làm ${L.quiz.length} câu hỏi</button><button class="btn ghost" id="l-ask">💬 Hỏi về bài này</button><button class="btn ghost" id="l-note">📒 Ghi vào sổ</button></div>
        <div id="l-quiz-box"></div></section>`;
      const wire = () => {
        $('#l-mark').onclick = () => { if (S.marks[L.id]) { delete S.marks[L.id]; A.forget('mk:' + L.id); } else S.marks[L.id] = Date.now(); save(); $('.l-bar').innerHTML = bar(); wire(); };
        $('#l-del')?.addEventListener('click', () => { if (!confirm('Xóa bài AI soạn này? Lịch ôn của bài cũng bị xóa.')) return; S.aiLessons = S.aiLessons.filter(x => x.id !== L.id); A.forget('al:' + L.id); delete S.lessons[L.id]; for (const k of Object.keys(S.cards)) if (k.startsWith(L.id + '#')) delete S.cards[k]; save(); location.hash = '#lib/' + d.id; location.reload(); });
      };
      wire();
      $('#l-ask').onclick = () => A.bubble?.open('ask', { ref: L.id });
      $('#l-note').onclick = () => A.bubble?.open('nb', { ref: L.id });
      $('#l-quiz').onclick = () => {
        /* Gấp bài lại trước khi hỏi: nhìn bài mà trả lời thì không phải là nhớ lại. */
        stopSpeak(); const box = $('#l-quiz-box'), hide = [$('#view .lesson'), $('#view .l-think'), $('.l-act')].filter(Boolean); hide.forEach(x => x.hidden = true); scrollTo(0, 0);
        runQuiz(box, L, L.quiz.map((_, i) => i), res => {
          markLesson(L, pct(res.ok, res.n));
          box.innerHTML = `<div class="center pad"><div class="big-emoji">${res.ok === res.n ? '🎯' : '👍'}</div><h3>Đúng ${res.ok}/${res.n}</h3><p class="muted">Các câu này đã vào lịch ôn ngắt quãng.</p><div class="row center"><button class="btn ghost" id="l-again">📖 Mở lại bài</button><a class="btn" href="#lib/${d.id}">Về ${esc(d.name)}</a></div></div>`;
          $('#l-again').onclick = () => A.go('lesson', L.id);
        });
      };
    },
  };

  A.session = {
    STEPS, MODES, modePool, TOTAL, PASS, plan, swap, start, doneToday, where, lessonHtml, quickReview,
    get running() { return running(); }, get busy() { return running(); }, get active() { return ses(); },
    resumeLabel() { const s = ses(); return s ? STEPS[Math.min(s.step, STEPS.length - 1)].name : ''; },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && ses()) save(); });
})();
