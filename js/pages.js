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
  A.pages.progress = {
    title: 'Tiến độ',
    render(view) {
      const H = S.history, mins = Math.round(Object.values(S.daily).reduce((a, d) => a + (d.sec || 0), 0) / 60), cards = Object.values(S.cards);
      const solid = cards.filter(c => (c.s || 0) >= 21).length, today = dayNum();
      const fc = [...Array(7)].map((_, i) => cards.filter(c => i === 0 ? (c.due ?? 0) <= today : c.due === today + i).length), mx = Math.max(1, ...fc);
      const avg = H.length ? Math.round(H.slice(-10).reduce((a, h) => a + h.overall, 0) / Math.min(10, H.length)) : 0;
      view.innerHTML = `<div class="page-head"><h2>📈 Tiến độ</h2><p class="muted">Số đo thật: thời gian học, bài đã qua, và trí nhớ còn giữ được bao nhiêu.</p></div>
        <div class="stats">
          <div class="card stat"><b>🔥 ${A.streakAlive()}</b><span>ngày liên tiếp · kỷ lục ${Math.max(S.streak.best || 0, A.streakAlive())}</span></div>
          <div class="card stat"><b>${H.length}</b><span>buổi học · TB 10 buổi gần nhất ${avg || '–'}</span></div>
          <div class="card stat"><b>${mins >= 120 ? (mins / 60).toFixed(1) + ' giờ' : mins + '′'}</b><span>tổng thời gian học</span></div>
          <div class="card stat"><b>${solid}<small>/${cards.length}</small></b><span>câu đã nhớ bền (≥ 3 tuần)</span></div>
        </div>
        <section class="card pad" id="pg-mail"></section>
        <section class="card pad"><h3>28 ngày gần đây</h3><div class="dots wide">${dots(28)}</div><p class="small muted">Xanh: học xong một buổi. Vàng: có học (≥ 10 phút hoặc ≥ 10 câu). Xám: nghỉ.</p></section>
        <section class="card pad"><h3>Câu đến hạn ôn trong 7 ngày tới</h3><div class="bars">${fc.map((n, i) => `<div><i style="height:${Math.round(n / mx * 100)}%"></i><b>${n}</b><small>${i === 0 ? 'Nay' : i === 1 ? 'Mai' : '+' + i}</small></div>`).join('')}</div></section>
        <section class="card pad"><h3>13 lĩnh vực</h3>${DOMS.map(d => { const st = A.domStat(d); return `<a class="rbar dom" href="#lib/${d.id}"><span>${d.icon} ${esc(d.name)}</span><div><i style="width:${st.n ? st.done / st.n * 100 : 0}%;background:${d.color}"></i></div><b>${st.done}/${st.n}</b></a>`; }).join('')}<p class="small muted">Thanh: số bài đã học trong lĩnh vực.</p></section>
        <section class="card pad"><h3>Lịch sử buổi học</h3>${H.length ? `<div class="tbl"><table class="hist"><tr><th>Ngày</th><th>Điểm</th><th>Phút</th><th>Bài</th></tr>${[...H].reverse().slice(0, 40).map(h => `<tr data-h="${esc(h.id)}"><td>${esc(h.date.split('-').reverse().slice(0, 2).join('/'))}</td><td><b class="${h.overall >= 85 ? 'good' : h.overall >= 70 ? '' : 'bad'}">${h.overall}</b></td><td>${h.min}</td><td class="small">${h.ids.map(id => D.byId[id] ? DOM[D.byId[id].dom].icon : '').join(' ')} ${esc(h.ids.map(id => D.byId[id]?.title).filter(Boolean)[0] || '')}…</td></tr>`).join('')}</table></div>` : '<p class="muted">Chưa có buổi học nào. Bắt đầu ở trang Hôm nay.</p>'}</section>`;
      $$('[data-h]').forEach(r => r.onclick = () => A.go('report', r.dataset.h));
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
