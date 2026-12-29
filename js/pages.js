/* 🏠 Hôm nay · 📈 Tiến độ · ⚙️ Cài đặt. */
(() => {
  'use strict';
  const A = window.App, { $, $$, esc, S, save, D, DOMS, DOM, dateKey, dayNum, pad } = A;
  const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'; };
  const WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const dots = n => { let h = ''; const d = new Date(); d.setDate(d.getDate() - n + 1); for (let i = 0; i < n; i++) { const k = dateKey(d), r = S.daily[k]; h += `<i class="${A.studied(k) ? ((r.lessons || 0) > 0 ? 'ok' : 'half') : ''}${k === dateKey() ? ' today' : ''}" title="${d.getDate()}/${d.getMonth() + 1}${r?.sec ? ' · ' + Math.round(r.sec / 60) + ' phút' : ''}"></i>`; d.setDate(d.getDate() + 1); } return h; };

  A.pages.today = {
    title: 'Hôm nay',
    render(view) {
      const ses = A.session, act = ses.active, done = ses.doneToday(), now = new Date();
      let Ls = ses.plan();
      const allDone = done && Ls.every(L => S.history.some(h => h.date === dateKey() && h.ids.includes(L.id)));
      const due = A.dueCards(999).length, learned = D.lessons.filter(L => S.lessons[L.id]).length, sec = S.daily[dateKey()]?.sec || 0, streak = A.streakAlive();
      const cta = act ? `<button class="btn big" id="go">▶ Học tiếp · đang ở phần «${esc(ses.resumeLabel())}»</button>`
        : allDone ? `<div class="done-box">✅ <b>Hôm nay bạn đã học xong.</b> Nghỉ là một phần của việc nhớ.</div><div class="row"><button class="btn ghost" id="more">＋ Học thêm một buổi nữa</button>${due ? `<a class="btn ghost" href="#review">🔁 Ôn ${due} câu đến hạn</a>` : ''}</div>`
          : `<button class="btn big" id="go">▶ Bắt đầu buổi học 50 phút</button>`;
      view.innerHTML = `<div class="home">
        <section class="card hero">
          <div><p class="eyebrow">${WD[now.getDay()].toUpperCase()} · ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}</p>
            <h2>${hello()}.</h2>
            <p class="muted">${act ? 'Bạn đang có một buổi học dở. Học tiếp đúng chỗ đã dừng.' : allDone ? 'Ba bài hôm nay đã vào trí nhớ dài hạn một bước.' : `Hôm nay: ôn ${due} câu cũ, học 3 bài mới, viết một câu tự luận.`}</p>
            ${cta}</div>
          <div class="hero-side"><div class="streak-big"><span>🔥</span><b>${streak}</b><small>ngày liên tiếp${S.streak.best > streak ? ` · kỷ lục ${S.streak.best}` : ''}</small></div><div class="dots">${dots(7)}</div></div>
        </section>
        ${act || allDone ? '' : `<h3 class="sec-h">Ba bài hôm nay <small class="muted">· mỗi ngày ba lĩnh vực khác nhau</small></h3>
        <div class="plan">${Ls.map((L, i) => `<div class="pcard" style="--c:${DOM[L.dom].color}"><div class="p-dom">${DOM[L.dom].icon} ${esc(DOM[L.dom].name)}${S.lessons[L.id] ? ' · <span class="warn">học lại</span>' : ''}</div><b>${esc(L.title)}</b><p class="small muted">${esc(L.q)}</p><button class="link" data-swap="${i}">↻ Đổi bài khác</button></div>`).join('')}</div>`}
        <div class="stats">
          <a class="card stat" href="#review"><b>${due}</b><span>câu đến hạn ôn</span></a>
          <a class="card stat" href="#lib"><b>${learned}<small>/${D.lessons.length}</small></b><span>bài đã học</span></a>
          <a class="card stat" href="#progress"><b>${Math.round(sec / 60)}′</b><span>đã học hôm nay</span></a>
          <a class="card stat" href="#saved"><b>${S.saved.length}</b><span>tin đã lưu</span></a>
        </div>
        <h3 class="sec-h">🌳 Cây tư tưởng <small class="muted">· bấm từng nhánh để xem lời giải</small></h3>${A.treeLinks()}
        <div id="home-wx"></div>
        <h3 class="sec-h">📰 Tin nổi bật <a class="small" href="#news">Xem tất cả ›</a></h3>
        <div class="nlist" id="home-news"><div class="loading"><span></span> Đang tải tin…</div></div>
        <h3 class="sec-h">🔥 Đang được tìm nhiều <a class="small" href="#trend">Xem xu hướng ›</a></h3>
        <div class="chips" id="home-hot"></div>
      </div>`;
      $('#go')?.addEventListener('click', () => { if (act) A.go('learn'); else ses.start(ses.plan().map(L => L.id)); });
      $('#more')?.addEventListener('click', () => { ses.plan(true); A.go('today'); });
      $$('[data-swap]').forEach(b => b.onclick = () => { if (ses.swap(+b.dataset.swap)) A.go('today'); else A.toast('Không còn bài khác để đổi.', 2500); });
      A.sync?.homeCard?.();
      A.news.weatherCard($('#home-wx'), true);
      A.news.load().then(() => {
        if (A.page !== 'today') return;
        const top = A.news.top(5); $('#home-news').innerHTML = top.length ? top.map(x => A.news.card(x)).join('') : '<p class="muted pad">Chưa có tin.</p>';
        $('#home-hot').innerHTML = A.news.top(10, 'hot').map(x => `<a class="chip" href="${esc(A.safeUrl(x.u))}" target="_blank" rel="noopener noreferrer">🔥 ${esc(x.t)}</a>`).join('') || '<span class="muted small">Chưa có dữ liệu xu hướng.</span>';
      }).catch(() => { if (A.page === 'today') { $('#home-news').innerHTML = '<p class="muted pad">Chưa tải được tin (mất mạng). Phần học vẫn dùng bình thường.</p>'; } });
    },
  };

  /* ---------- 📈 Tiến độ ---------- */
  /* Nhắc học qua mail, đặt ngay tại trang Tiến độ: bật/tắt và chọn giờ. Lịch chạy trên GitHub (kho dữ liệu riêng), không cần máy nào đang mở. */
  function mailCard(box) {
    if (!box) return;
    const sy = A.sync, head = '<h3>📧 Nhắc học qua mail</h3>';
    if (!sy?.on) { box.innerHTML = head + `<p class="muted">Hôm nào chưa học, GitHub gửi một thư nhắc tới mail của bạn. Cần bật đồng bộ trước (một lần).</p><button class="btn" id="pm-sync">☁️ Bật đồng bộ</button>`; $('#pm-sync').onclick = () => sy?.open(); return; }
    const times = sy.mailTimes();
    box.innerHTML = head + `<p class="muted">Hôm nào đến giờ nhắc mà chưa học buổi nào, GitHub gửi thư tới địa chỉ mail của tài khoản GitHub của bạn. Đã học rồi thì không gửi.</p>
      <div class="row pm-row"><label>Giờ nhắc 1 <input class="input" type="time" id="pm-t1" value="${esc(times[0] || '12:30')}"></label><label>Giờ nhắc 2 <input class="input" type="time" id="pm-t2" value="${esc(times[1] || '')}"></label></div>
      <div class="row"><button class="btn" id="pm-on" disabled>…</button><button class="btn ghost" id="pm-off" hidden>Tắt nhắc</button><span id="pm-st" class="muted small">đang kiểm tra…</span></div><p class="small" id="pm-msg"></p>`;
    const on = $('#pm-on'), off = $('#pm-off'), st = $('#pm-st'), msg = $('#pm-msg');
    const draw = v => { st.innerHTML = v ? '<span class="good">● đang bật</span>' : 'chưa bật'; on.textContent = v ? '💾 Lưu giờ nhắc' : '📧 Bật nhắc học'; on.disabled = false; off.hidden = !v; };
    sy.mailOn().then(draw, () => draw(sy.mailFlag));
    const run = async want => {
      const ts = [$('#pm-t1').value, $('#pm-t2').value].filter(Boolean);
      if (want && !ts.length) { msg.innerHTML = '<span class="bad">Chọn ít nhất một giờ nhắc.</span>'; return; }
      on.disabled = off.disabled = true; msg.textContent = 'Đang ghi lịch nhắc lên GitHub…';
      try { if (want) { S.remind = ts; save(); } draw(await sy.mail(want)); msg.innerHTML = want ? `✅ Đã đặt: nhắc lúc ${sy.mailTimes().join(' và ')} (giờ Việt Nam; GitHub có thể trễ 5–30 phút). Chưa thấy thư: xem hộp Spam, và trên GitHub vào Settings → Notifications bật Email.` : 'Đã tắt nhắc học.'; }
      catch (e) { msg.innerHTML = `<span class="bad">❌ ${esc(String(e.message).slice(0, 300))}</span>`; on.disabled = false; }
      off.disabled = false;
    };
    on.onclick = () => run(true); off.onclick = () => run(false);
  }
  /* Nguyên tắc của trang này (góp ý người học: «đừng để số liệu nào vô nghĩa»): số nào cũng nói rõ nghĩa, bấm vào được, và dẫn tới một việc làm được ngay. Chưa có dữ liệu thì không vẽ thanh rỗng. */
  const keyAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); };
  function advice(due, weak) {
    const act = A.session.active, t = S.daily[dateKey()] || {};
    if (act) return ['▶ Học tiếp buổi đang dở', `Đang ở phần «${A.session.resumeLabel()}». Làm nốt thì buổi học mới được chấm điểm.`, '#learn'];
    if (due) return [`🔁 Ôn ${due} câu đến hạn`, `Khoảng ${Math.max(1, Math.round(due * 0.5))} phút. Đây là các câu bạn sắp quên.`, '#review'];
    if (!A.session.doneToday()) return ['▶ Học buổi hôm nay', (t.sec || 0) >= 60 ? `Hôm nay đã học ${Math.round(t.sec / 60)} phút.` : 'Hôm nay chưa học phút nào.', '#today'];
    if (weak) return [`📖 Đọc lại «${weak.title}»`, `Bài này bạn chỉ còn nhớ khoảng ${A.mastery(weak)}%.`, '#lesson/' + weak.id];
    return ['📚 Đọc thêm một bài', 'Hôm nay đã học xong và không còn câu nào đến hạn.', '#lib'];
  }
  A.pages.progress = {
    title: 'Tiến độ',
    render(view) {
      const H = S.history, today = dayNum(), cards = Object.entries(S.cards).filter(([k]) => { const [l, q] = k.split('#'); return D.byId[l]?.quiz[+q]; }).map(x => x[1]);
      const asked = cards.filter(c => c.n), solid = asked.filter(c => c.s >= 21).length, due = A.dueCards(999).length;
      const week = [...Array(7)].map((_, i) => { const k = keyAgo(6 - i), d = S.daily[k] || {}; return { k, m: Math.round((d.sec || 0) / 60), q: d.q || 0, ok: d.ok || 0 }; });
      const wm = week.reduce((a, d) => a + d.m, 0), wq = week.reduce((a, d) => a + d.q, 0), wok = week.reduce((a, d) => a + d.ok, 0), days = week.filter(d => A.studied(d.k)).length, top = Math.max(50, ...week.map(d => d.m));
      const learned = D.lessons.filter(L => S.lessons[L.id]), weakL = learned.map(L => [L, A.mastery(L)]).filter(x => x[1] != null && x[1] < 70).sort((a, b) => a[1] - b[1]);
      const fc = [...Array(7)].map((_, i) => cards.filter(c => i === 0 ? (c.due ?? 0) <= today : c.due === today + i).length), mx = Math.max(1, ...fc);
      const [aT, aD, aH] = advice(due, weakL[0]?.[0]), sv = A.surveySummary(), started = DOMS.map(d => [d, A.domStat(d)]).filter(x => x[1].done), rest = DOMS.length - started.length;
      const stat = (id, big, label, sub) => `<button type="button" class="card stat" data-st="${id}"><b>${big}</b><span>${label}</span><small>${sub} ›</small></button>`;
      view.innerHTML = `<div class="page-head"><h2>📈 Tiến độ</h2><p class="muted">Bấm vào số nào cũng xem được nó nghĩa là gì và cần làm gì.</p></div>
        <section class="card pad next-do"><small class="muted">NÊN LÀM NGAY</small><a class="btn big" href="${aH}">${esc(aT)}</a><p class="muted">${esc(aD)}</p></section>
        <div class="stats">
          ${stat('streak', `🔥 ${A.streakAlive()}`, 'ngày liên tiếp', A.studied(dateKey()) ? 'hôm nay đã tính' : 'hôm nay chưa tính')}
          ${stat('time', wm + '′', '7 ngày qua', `${days}/7 ngày có học`)}
          ${stat('learned', `${learned.length}<small>/${D.lessons.length}</small>`, 'bài đã học', weakL.length ? `${weakL.length} bài cần xem lại` : 'xem danh sách')}
          ${stat('mem', asked.length ? `${solid}<small>/${asked.length}</small>` : '–', 'câu đã nhớ bền', wq ? `tuần này đúng ${Math.round(100 * wok / wq)}%` : 'chưa có câu nào tuần này')}
        </div>
        <section class="card pad"><h3>Số phút học 7 ngày qua</h3>${wm ? `<div class="bars goal" style="--g:${50 / top}">${week.map((d, i) => `<div class="${d.m >= 50 ? 'full' : ''}"><b>${d.m || ''}</b><i style="height:${Math.round(d.m / top * 78)}%"></i><small>${i === 6 ? 'Nay' : WD[new Date(d.k + 'T00:00:00').getDay()].replace('Thứ ', '').replace('Chủ nhật', 'CN')}</small></div>`).join('')}</div><p class="small muted">Mục tiêu mỗi ngày 50 phút; cột xanh là ngày đã đạt. ${wm >= 350 ? 'Tuần này đã đủ 350 phút.' : `Tuần này còn thiếu ${350 - wm} phút.`}</p>` : '<p class="muted">7 ngày qua chưa có phút học nào. Học một buổi là biểu đồ có số ngay.</p>'}</section>
        ${cards.length ? `<section class="card pad"><h3>Câu cần ôn trong 7 ngày tới</h3><div class="bars">${fc.map((n, i) => `<div><b>${n || ''}</b><i style="height:${Math.round(n / mx * 78)}%"></i><small>${i === 0 ? 'Nay' : i === 1 ? 'Mai' : '+' + i}</small></div>`).join('')}</div>${due ? `<div class="row"><a class="btn" href="#review">🔁 Ôn ${due} câu hôm nay</a></div>` : '<p class="small muted">Hôm nay không còn câu nào cần ôn.</p>'}</section>` : ''}
        ${started.length ? `<section class="card pad"><h3>Lĩnh vực đang học</h3>${started.map(([d, st]) => `<a class="rbar dom" href="#lib/${d.id}"><span>${d.icon} ${esc(d.name)}</span><div><i style="width:${st.done / st.n * 100}%;background:${d.color}"></i></div><b>${st.done}/${st.n}</b></a>`).join('')}<p class="small muted">Thanh là số bài đã học. ${rest ? `<a href="#lib">Còn ${rest} lĩnh vực chưa bắt đầu ›</a>` : ''}</p></section>` : ''}
        <section class="card pad"><h3>📝 Khảo sát sau buổi học</h3>${sv.n ? `<p>Hài lòng trung bình <b>${sv.avg.toFixed(1).replace('.', ',')}/5</b> · ${sv.n} phiếu. Thích: ${esc(sv.like)}. Chưa thích: ${esc(sv.dis)}.</p>` : ''}<p class="muted">${sv.left === 7 && sv.n ? 'Vừa đủ 7 phiếu: bản tổng hợp đã vào 💬 Lỗi.' : `Còn ${sv.left} phiếu nữa là đủ 7 để chỉnh bài học theo ý bạn.`} Phiếu hiện ở trang kết quả sau mỗi buổi.</p></section>
        <section class="card pad" id="pg-mail"></section>
        ${H.length ? `<section class="card pad"><h3>Lịch sử buổi học</h3><div class="tbl"><table class="hist"><tr><th>Ngày</th><th>Điểm</th><th>Phút</th><th>Bài</th></tr>${[...H].reverse().slice(0, 40).map(h => `<tr data-h="${esc(h.id)}"><td>${esc(h.date.split('-').reverse().slice(0, 2).join('/'))}</td><td><b class="${h.overall >= 85 ? 'good' : h.overall >= 70 ? '' : 'bad'}">${h.overall}</b></td><td>${h.min}</td><td class="small">${h.ids.map(id => D.byId[id] ? DOM[D.byId[id].dom].icon : '').join(' ')} ${esc(h.ids.map(id => D.byId[id]?.title).filter(Boolean)[0] || '')}</td></tr>`).join('')}</table></div></section>` : ''}`;
      $$('[data-h]').forEach(x => x.onclick = () => A.go('report', x.dataset.h));
      const INFO = {
        streak() { const t = S.daily[dateKey()] || {}, m = Math.floor((t.sec || 0) / 60), a = t.acts || 0; A.modal(`<h2>🔥 Chuỗi ${A.streakAlive()} ngày</h2><p>Kỷ lục: ${Math.max(S.streak.best || 0, A.streakAlive())} ngày.</p><p>${A.studied(dateKey()) ? '✅ Hôm nay đã được tính vào chuỗi.' : `Hôm nay chưa tính. Cần <b>thêm ${10 - m} phút học</b> hoặc <b>trả lời thêm ${10 - a} câu</b>.`}</p><h4>28 ngày gần đây</h4><div class="dots wide">${dots(28)}</div><p class="small muted">Xanh: xong một buổi. Vàng: có học (từ 10 phút hoặc 10 câu). Xám: nghỉ. Nghỉ trọn một ngày thì chuỗi về 0.</p>`); },
        time() { const all = Math.round(Object.values(S.daily).reduce((a, d) => a + (d.sec || 0), 0) / 60); A.modal(`<h2>⏱ Thời gian học</h2><p>7 ngày qua: <b>${wm} phút</b>, có học ${days}/7 ngày. Từ trước tới nay: <b>${all} phút</b>, ${H.length} buổi hoàn thành.</p><p class="muted">Chỉ đếm lúc đang mở buổi học. Tạm dừng, chuyển ứng dụng hay đọc tin không tính.</p>${!H.length && all ? '<p class="tip">Bạn đã học nhưng chưa kết thúc buổi nào nên chưa có điểm. Bận thì bấm ✕ Thoát → «Kết thúc sớm và ghi kết quả».</p>' : ''}`); },
        learned() { A.modal(`<h2>📚 Bài đã học</h2>${learned.length ? `${weakL.length ? `<h4>Nhớ dưới 70%, nên xem lại</h4><div class="col">${weakL.map(x => A.lrow(x[0])).join('')}</div>` : ''}<h4>Tất cả ${learned.length} bài</h4><div class="col">${learned.map(L => A.lrow(L)).join('')}</div>` : '<p class="muted">Chưa học bài nào.</p>'}`, 'wide'); $('#modal').addEventListener('click', e => { if (e.target.closest('a')) A.closeModal(); }); },
        mem() { const wk = Object.entries(S.cards).filter(([, c]) => c.l).sort((a, b) => b[1].l - a[1].l).map(([k, c]) => { const [l, q] = k.split('#'), L = D.byId[l]; return L?.quiz[+q] && { L, q: L.quiz[+q], c }; }).filter(Boolean).slice(0, 10); A.modal(`<h2>🧠 Trí nhớ</h2><p><b>${solid}</b> trong ${asked.length} câu đã trả lời được coi là nhớ bền: app dự đoán sau 3 tuần không ôn bạn vẫn nhớ khoảng 90%.</p>${wq ? `<p>7 ngày qua: đúng ${wok}/${wq} câu.</p>` : ''}${wk.length ? `<h4>Các câu hay sai nhất</h4>${wk.map(w => `<div class="wq"><b>${esc(w.q.q)}</b><p class="good">✔ ${esc(w.q.o[w.q.a])}</p><p class="small muted">Sai ${w.c.l} lần · <a href="#lesson/${esc(w.L.id)}">${esc(w.L.title)}</a></p></div>`).join('')}` : ''}`, 'wide'); $('#modal').addEventListener('click', e => { if (e.target.closest('a')) A.closeModal(); }); },
      };
      $$('[data-st]').forEach(b => b.onclick = () => INFO[b.dataset.st]());
      mailCard($('#pg-mail'));
    },
  };

  /* ---------- ⚙️ Cài đặt ---------- */
  const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const hasData = d => Object.keys(d.cards || {}).length + (d.history || []).length + (d.saved || []).length + (d.notes || []).length > 0;
  A.openSettings = async function (focus) {
    const on = id => !Array.isArray(S.doms) || !S.doms.length || S.doms.includes(id);
    const box = A.modal(`<h2>⚙️ Cài đặt</h2>
      <h4>Giao diện</h4>
      <div class="row"><div class="seg" id="st-theme"><button data-v="light" class="${S.theme !== 'dark' ? 'on' : ''}">☀️ Sáng</button><button data-v="dark" class="${S.theme === 'dark' ? 'on' : ''}">🌙 Tối</button></div>
        <label class="switch"><input type="checkbox" id="st-mute" ${S.mute ? '' : 'checked'}> Âm báo đúng/sai</label></div>
      <h4>Lĩnh vực muốn học <small class="muted">(bỏ chọn thì bài của lĩnh vực đó không vào buổi học hằng ngày)</small></h4>
      <div class="chips" id="st-doms">${DOMS.map(d => `<button class="chip ${on(d.id) ? 'on' : ''}" data-d="${d.id}">${d.icon} ${esc(d.name)}</button>`).join('')}</div>
      <h4 id="st-ai-h">🤖 AI (tùy chọn)</h4><div id="st-ai"></div>
      <h4>Dữ liệu của bạn</h4>
      <div class="row"><button class="btn ghost" id="st-exp">⬇ Xuất dữ liệu</button><label class="btn ghost">⬆ Nhập từ tệp<input type="file" id="st-imp" accept=".json,application/json" hidden></label><button class="btn ghost" id="st-bak">🗂 Bản sao lưu tự động</button></div>
      <div id="st-bak-list"></div>
      <p class="small muted">Dữ liệu nằm trong trình duyệt của máy này. Tệp xuất không chứa khóa AI. Nhập tệp là GỘP với dữ liệu đang có.</p>
      <h4>Ứng dụng</h4>
      <div class="row"><span>Phiên bản: <b>v${A.update?.version || A.VER || '?'}</b></span><button class="btn ghost sm" id="st-upd">🔄 Kiểm tra bản mới</button><button class="btn ghost sm" id="st-lock">🔒 Khóa app</button></div>
      <p class="small muted">Thêm vào màn hình chính: trên iPhone bấm nút Chia sẻ → «Thêm vào Màn hình chính»; trên Android/Chrome bấm ⋮ → «Cài đặt ứng dụng».</p>
      <details class="small"><summary class="bad">Vùng nguy hiểm</summary><p>Xóa toàn bộ tiến độ, tin đã lưu, ghi chú trong máy này. Không hoàn tác được (trừ khi còn bản sao lưu tự động hoặc bản trên GitHub).</p><button class="btn danger sm" id="st-wipe">🗑 Xóa toàn bộ dữ liệu trong máy này</button></details>`);
    box.querySelectorAll('#st-theme button').forEach(b => b.onclick = () => { S.theme = b.dataset.v; save(); A.applyTheme(); box.querySelectorAll('#st-theme button').forEach(x => x.classList.toggle('on', x === b)); });
    box.querySelector('#st-mute').onchange = e => { S.mute = !e.target.checked; save(); };
    box.querySelectorAll('#st-doms [data-d]').forEach(b => b.onclick = () => {
      let cur = DOMS.map(d => d.id).filter(on); const id = b.dataset.d;
      cur = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
      if (cur.length < 3) return A.toast('Giữ ít nhất 3 lĩnh vực để mỗi buổi có 3 bài khác nhau.', 3000);
      S.doms = cur.length === DOMS.length ? undefined : cur; if (!S.doms) delete S.doms;
      if (!A.session.active) delete S.plan; /* kế hoạch hôm nay tính lại theo lựa chọn mới */
      save(); b.classList.toggle('on'); if (A.page === 'today' || A.page === 'lib') A.go(A.page, A.arg);
    });
    A.aiPanel(box.querySelector('#st-ai'));
    box.querySelector('#st-exp').onclick = () => { const d = JSON.parse(JSON.stringify(S)); delete d.ai; delete d.active; download(`tri-thuc-50-${dateKey()}.json`, JSON.stringify(d)); A.toast('Đã xuất tệp dữ liệu.', 2500); };
    box.querySelector('#st-imp').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text()); if (!d || typeof d !== 'object' || Array.isArray(d) || !('cards' in d || 'history' in d || 'saved' in d)) throw Error('Tệp này không phải dữ liệu của app.');
        if ((d.v || 1) > (S.v || 1)) throw Error('Tệp được xuất từ bản app mới hơn. Cập nhật app (🔄) rồi nhập lại.');
        A.migrateDoc(d); delete d.ai; delete d.active;
        const mine = hasData(S);
        if (!confirm(mine ? 'Gộp dữ liệu trong tệp với dữ liệu đang có trong máy này?' : 'Nhập dữ liệu từ tệp vào máy này?')) return;
        const m = mine ? A.mergeState(JSON.parse(JSON.stringify(S)), d) : { ...JSON.parse(JSON.stringify(S)), ...d }; m.ai = S.ai; m.at = Date.now();
        A.replaceAll(m, mine ? 'merge' : 'replace');
      } catch (err) { A.toast('❌ ' + err.message, 6000); } finally { e.target.value = ''; }
    };
    box.querySelector('#st-bak').onclick = async () => {
      const L = await A.backups.list(), el = box.querySelector('#st-bak-list');
      el.innerHTML = L.length ? `<div class="col">${L.map(b => `<div class="gs-row"><span><b>${esc(b.day.split('-').reverse().join('/'))}</b><br><span class="small muted">${b.sessions} buổi · ${b.lessons} bài · ${b.saved} tin lưu</span></span><button class="btn ghost sm" data-b="${esc(b.day)}">Khôi phục</button></div>`).join('')}</div>` : '<p class="small muted">Chưa có bản sao lưu nào (app tự chụp mỗi ngày một bản, giữ 14 ngày).</p>';
      el.querySelectorAll('[data-b]').forEach(x => x.onclick = async () => { if (!confirm(`Đưa dữ liệu trở về bản ngày ${x.dataset.b}? Những gì làm sau ngày đó sẽ mất.`)) return; try { await A.backups.restore(x.dataset.b); } catch (e) { A.toast('❌ ' + e.message, 5000); } });
    };
    box.querySelector('#st-upd').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Đang kiểm tra…'; const has = await A.update?.check(); if (!has) { e.target.textContent = '✅ Đang là bản mới nhất'; } };
    box.querySelector('#st-lock').onclick = () => { if (confirm('Khóa app? Lần mở sau phải nhập lại mã 4 số.')) window.AppLock?.lock(); };
    box.querySelector('#st-wipe').onclick = () => { if (!confirm('XÓA TOÀN BỘ dữ liệu học, tin đã lưu và ghi chú trong máy này?')) return; if (!confirm('Chắc chắn? Việc này không hoàn tác được.')) return; try { localStorage.removeItem('tt.news'); localStorage.removeItem('tt.wx'); } catch { } A.replaceAll(null); };
    if (focus === 'ai') setTimeout(() => box.querySelector('#st-ai-h')?.scrollIntoView({ block: 'start' }), 50);
  };
})();
