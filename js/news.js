/* 📰 Bảng tin · 🔥 Xu hướng · 🔖 Kho lưu · ⛅ Thời tiết.

   Tin đến từ data/news.json, do scripts/fetch_news.py ghi lại theo lịch trên GitHub Actions (xem .github/workflows/site.yml).
   Web tĩnh không tự gọi được RSS của các báo (trình duyệt chặn gọi chéo tên miền), nên máy chủ GitHub lấy hộ rồi phát kèm trang.
   Mỗi tin chỉ có: tiêu đề, mô tả ngắn, nguồn, giờ đăng, ảnh nhỏ, đường dẫn tới bài gốc. Bấm là sang trang báo.
   Tin KHÔNG lưu thì trôi theo ngày (lần cập nhật sau thay bằng tin mới). Bấm 🔖 thì bản tóm tắt của tin nằm lại trong Kho lưu (S.saved), đồng bộ giữa các máy.
   Thời tiết: gọi thẳng api.open-meteo.com (miễn phí, không cần khóa, cho phép gọi từ trình duyệt). */
(() => {
  'use strict';
  const A = window.App, { $, $$, esc, S, save, ago, safeUrl, D, DOM } = A;
  const CK = 'tt.news', WK = 'tt.wx';
  let doc = null, loading = null, loadedAt = 0;
  const cached = () => { try { return JSON.parse(localStorage[CK] || 'null'); } catch { return null; } };
  const okDoc = d => d && Array.isArray(d.items) && Array.isArray(d.cats);
  /** Tải bảng tin. Mạng hỏng thì dùng bản đã lưu trong máy. force: bỏ qua bản đang giữ trong bộ nhớ. */
  function load(force) {
    if (doc && !force && Date.now() - loadedAt < 10 * 6e4) return Promise.resolve(doc);
    return loading ||= (async () => {
      try {
        const r = await fetch('data/news.json?t=' + Math.floor(Date.now() / (force ? 1000 : 6e5)), { cache: 'no-store' });
        if (!r.ok) throw Error('HTTP ' + r.status);
        const d = await r.json(); if (!okDoc(d)) throw Error('sai định dạng');
        d.items = d.items.filter(x => x && typeof x.t === 'string' && safeUrl(x.u) && typeof x.id === 'string');
        doc = d; loadedAt = Date.now(); doc.offline = false;
        try { localStorage[CK] = JSON.stringify(d); } catch { }
      } catch (e) {
        if (!doc) { const c = cached(); if (okDoc(c)) { doc = c; doc.offline = true; } }
        if (!doc) throw e; doc.offline = true;
      } finally { loading = null; }
      return doc;
    })();
  }
  const isSaved = id => S.saved.some(x => x.id === id);
  function toggleSave(it) {
    const i = S.saved.findIndex(x => x.id === it.id);
    if (i >= 0) { S.saved.splice(i, 1); A.forget('sv:' + it.id); save(); return false; }
    S.saved.unshift({ id: it.id, cat: it.cat, src: it.src, t: it.t, d: it.d || '', u: it.u, ts: it.ts || 0, ...(it.img ? { img: it.img } : {}), at: Date.now() });
    if (S.gone) delete S.gone['sv:' + it.id];
    save(); return true;
  }
  const catName = id => doc?.cats.find(c => c.id === id) || { name: id, icon: '📰' };
  /** Một thẻ tin. Dùng cho bảng tin, xu hướng, kho lưu, trang Hôm nay. */
  function card(it, opt = {}) {
    const u = safeUrl(it.u), img = safeUrl(it.img), sv = isSaved(it.id), hot = it.cat === 'hot';
    return `<article class="ncard ${img ? '' : 'noimg'}" data-id="${esc(it.id)}">
      ${img ? `<a class="n-img" href="${esc(u)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer"></a>` : ''}
      <div class="n-body">
        <a class="n-title" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${hot ? '🔥 ' : ''}${esc(it.t)}</a>
        ${it.d ? `<p class="n-desc">${esc(it.d)}</p>` : ''}
        <div class="n-meta"><span>${opt.cat ? esc(catName(it.cat).icon + ' ' + catName(it.cat).name) + ' · ' : ''}${esc(it.src || '')}${it.ts ? ' · ' + ago(it.ts) : ''}</span>
          <span class="n-act">${A.voice.html('i:' + it.id, '🔊 Nghe', true)}<button class="n-save ${sv ? 'on' : ''}" data-save="${esc(it.id)}" aria-pressed="${sv}" title="${sv ? 'Bỏ lưu' : 'Lưu vào kho'}">${sv ? '🔖 Đã lưu' : '🔖 Lưu'}</button><a class="n-open" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Mở ↗</a></span></div>
      </div></article>`;
  }
  /* Ảnh hỏng thì bỏ khung ảnh (sự kiện error không nổi bọt nên bắt ở pha capture). */
  document.addEventListener('error', e => { const im = e.target; if (im?.tagName === 'IMG' && im.closest('.n-img')) { const c = im.closest('.ncard'); im.closest('.n-img').remove(); c?.classList.add('noimg'); } }, true);
  /* Nút Lưu ở mọi nơi có thẻ tin. */
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-save]'); if (!b) return; e.preventDefault();
    const id = b.dataset.save, it = doc?.items.find(x => x.id === id) || S.saved.find(x => x.id === id); if (!it) return;
    const on = toggleSave(it); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '🔖 Đã lưu' : '🔖 Lưu'; b.title = on ? 'Bỏ lưu' : 'Lưu vào kho';
    A.toast(on ? '🔖 Đã lưu vào Kho lưu.' : 'Đã bỏ lưu.', 1800);
    if (!on && A.page === 'saved') b.closest('.ncard')?.remove();
    paintSavedCount();
  });
  function paintSavedCount() { const el = $('#saved-n'); if (el) { el.textContent = S.saved.length || ''; el.hidden = !S.saved.length; } }
  const stampOf = t => { const d = new Date(t), p = A.pad; return `${p(d.getHours())}:${p(d.getMinutes())} ngày ${p(d.getDate())}/${p(d.getMonth() + 1)}`; };
  const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  function board(view, kind, arg) {
    const title = kind === 'news' ? '📰 Bảng tin' : '🔥 Xu hướng';
    const sub = kind === 'news' ? 'Tin nổi bật từ các báo lớn, gom theo chủ đề.' : 'Điều mọi người đang tìm, đang xem, đang bàn.';
    view.innerHTML = `<div class="page-head"><div class="ph-row"><h2>${title}</h2><button class="icon" id="n-reload" title="Lấy bản tin mới nhất">🔄</button></div><p class="muted">${sub} <span id="n-at"></span></p></div>
      <div class="chips scroll" id="n-cats"></div>
      <div class="search"><input class="input" id="n-q" type="search" placeholder="🔎 Lọc theo từ khóa…" autocomplete="off"></div>
      <div id="n-brief"></div><div id="n-wx"></div><div class="nlist" id="n-list"><div class="loading"><span></span> Đang tải tin…</div></div>
      <p class="small muted center n-foot">Tin chưa lưu sẽ trôi theo ngày. Thấy bài đáng giữ thì bấm 🔖 Lưu: bài nằm trong <a href="#saved">Kho lưu</a> cho tới khi bạn xóa.</p>`;
    const key = kind === 'news' ? 'newsCat' : 'trendCat'; let q = '';
    const paint = () => {
      const cats = doc.cats.filter(c => c.board === kind);
      let cur = cats.find(c => c.id === (arg || S[key]))?.id || 'all';
      $('#n-cats').innerHTML = [{ id: 'all', name: 'Tất cả', icon: '✨' }, ...cats].map(c => `<button class="chip ${c.id === cur ? 'on' : ''}" data-c="${esc(c.id)}">${esc(c.icon)} ${esc(c.name)}</button>`).join('');
      $('#n-at').innerHTML = `Cập nhật lúc <b>${stampOf(doc.at)}</b>${doc.offline ? ' · <span class="warn">đang xem bản lưu trong máy (mất mạng)</span>' : Date.now() - doc.at > 30 * 36e5 ? ' · <span class="warn">bản tin đã cũ hơn một ngày</span>' : ''}`;
      const list = () => {
        let items = doc.items.filter(x => cur === 'all' ? cats.some(c => c.id === x.cat) : x.cat === cur);
        if (cur === 'all') { /* «Tất cả»: xen kẽ các mục, mỗi mục vài tin đầu */
          const by = cats.map(c => items.filter(x => x.cat === c.id)), mix = []; for (let i = 0; i < 6; i++) for (const l of by) if (l[i]) mix.push(l[i]); items = mix;
        }
        if (q) { const n = norm(q); items = doc.items.filter(x => cats.some(c => c.id === x.cat) && norm(x.t + ' ' + (x.d || '') + ' ' + x.src).includes(n)); }
        $('#n-list').innerHTML = items.length ? items.map(x => card(x, { cat: cur === 'all' || !!q })).join('') : `<p class="muted center pad">${q ? 'Không có tin nào khớp từ khóa.' : 'Mục này chưa có tin. Thử bấm 🔄.'}</p>`;
        const bc = cur === 'all' ? (kind === 'news' ? 'noibat' : 'hot') : cur, bn = doc.cats.find(c => c.id === bc);
        A.voice.stop(); $('#n-brief').innerHTML = q || !bn ? '' : `<div class="card pad brief"><b>🎙️ Điểm tin 30 giây · ${esc(bn.name)}</b>${A.voice.html('c:' + bc, '▶ Nghe điểm tin')}<details class="small"><summary>Xem lời đọc</summary><div id="n-btx"></div></details></div>`;
        const dt = $('#n-brief details'); if (dt) dt.ontoggle = () => { $('#n-btx').innerHTML = A.voice.briefParts(bc).map(p => `<p>${esc(p)}</p>`).join(''); };
        const wx = $('#n-wx'); if (cur === 'thoitiet' && !q) weatherCard(wx); else wx.innerHTML = '';
      };
      $$('#n-cats [data-c]').forEach(b => b.onclick = () => { cur = b.dataset.c; S[key] = cur; save(); $$('#n-cats .chip').forEach(x => x.classList.toggle('on', x === b)); list(); });
      $('#n-cats .chip.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
      list();
      const inp = $('#n-q'); inp.onkeydown = e => e.stopPropagation(); inp.oninput = () => { q = inp.value.trim(); list(); };
    };
    const run = force => load(force).then(() => { if (A.page === kind) paint(); }).catch(() => { if (A.page === kind) $('#n-list').innerHTML = '<div class="center pad"><p class="muted">Chưa tải được bảng tin. Kiểm tra mạng rồi thử lại.</p><button class="btn" id="n-retry">🔄 Thử lại</button></div>', $('#n-retry').onclick = () => run(true); });
    $('#n-reload').onclick = async () => { const b = $('#n-reload'); b.classList.add('spin'); await run(true); b.classList.remove('spin'); if (doc) A.toast(doc.offline ? 'Mất mạng: đang xem bản lưu trong máy.' : `Bản tin mới nhất: ${stampOf(doc.at)}.`, 2500); };
    return run(false);
  }
  A.pages.news = { title: 'Bảng tin', render: (v, a) => { board(v, 'news', a); } };
  A.pages.trend = { title: 'Xu hướng', render: (v, a) => { board(v, 'trend', a); } };

  /* ---------- 🔖 Kho lưu ---------- */
  A.pages.saved = {
    title: 'Kho lưu',
    render(view, arg) {
      const tabs = [['news', '📰 Tin đã lưu', () => S.saved.length], ['mark', '🔖 Bài đánh dấu', () => Object.keys(S.marks).filter(id => D.byId[id]).length], ['note', '📒 Sổ ghi', () => S.notes.length]];
      let cur = tabs.some(t => t[0] === arg) ? arg : S.savedTab || 'news', q = '';
      view.innerHTML = `<div class="page-head"><h2>🔖 Kho lưu</h2><p class="muted">Những gì bạn chọn giữ lại: tin tức, bài học, ghi chú. Đồng bộ giữa các máy khi đã bật ☁️.</p></div>
        <div class="tabs" id="sv-tabs"></div><div class="search"><input class="input" id="sv-q" type="search" placeholder="🔎 Tìm trong kho…" autocomplete="off"></div><div id="sv-list"></div>`;
      const draw = () => {
        $('#sv-tabs').innerHTML = tabs.map(([k, n, c]) => `<button class="tab ${k === cur ? 'on' : ''}" data-t="${k}">${n} <small>${c()}</small></button>`).join('');
        $$('#sv-tabs [data-t]').forEach(b => b.onclick = () => { cur = b.dataset.t; S.savedTab = cur; save(); draw(); });
        const box = $('#sv-list'), n = norm(q);
        if (cur === 'news') {
          const L = S.saved.filter(x => !n || norm(x.t + ' ' + x.d + ' ' + x.src).includes(n));
          box.innerHTML = L.length ? `<div class="nlist">${L.map(x => card(x, { cat: !!doc })).join('')}</div>${S.saved.length > 5 && !q ? '<div class="row center"><button class="link" id="sv-clear">🗑 Xóa hết tin đã lưu</button></div>' : ''}`
            : `<div class="center pad empty"><div class="big-emoji">🔖</div><p class="muted">${q ? 'Không thấy tin nào khớp.' : 'Chưa lưu tin nào. Ở Bảng tin hoặc Xu hướng, bấm 🔖 Lưu trên bài muốn giữ.'}</p>${q ? '' : '<a class="btn" href="#news">📰 Mở Bảng tin</a>'}</div>`;
          $('#sv-clear')?.addEventListener('click', () => { if (!confirm(`Xóa cả ${S.saved.length} tin đã lưu?`)) return; for (const x of S.saved) A.forget('sv:' + x.id); S.saved.length = 0; save(); paintSavedCount(); draw(); });
        } else if (cur === 'mark') {
          const L = Object.keys(S.marks).map(id => D.byId[id]).filter(Boolean).filter(x => !n || norm(x.title).includes(n)).sort((a, b) => S.marks[b.id] - S.marks[a.id]);
          box.innerHTML = L.length ? `<div class="col">${L.map(x => A.lrow(x)).join('')}</div>` : `<div class="center pad empty"><div class="big-emoji">📚</div><p class="muted">Chưa đánh dấu bài học nào. Mở một bài trong Thư viện rồi bấm 🔖 Đánh dấu.</p><a class="btn" href="#lib">📚 Mở Thư viện</a></div>`;
        } else {
          const L = S.notes.filter(x => !n || norm(x.text + ' ' + (x.title || '')).includes(n));
          box.innerHTML = `<div class="row"><button class="btn" id="nt-new">＋ Ghi chú mới</button></div>` + (L.length ? L.map(x => `<div class="note card pad" data-at="${x.at}"><div class="small muted">${stampOf(x.at)}${x.ref && D.byId[x.ref] ? ` · <a href="#lesson/${esc(x.ref)}">${esc(D.byId[x.ref].title)}</a>` : x.title ? ' · ' + esc(x.title) : ''}</div><p>${esc(x.text).replace(/\n/g, '<br>')}</p><div class="row end"><button class="link" data-del="${x.at}">🗑 Xóa</button></div></div>`).join('')
            : `<div class="center pad empty"><div class="big-emoji">📒</div><p class="muted">Sổ còn trống. Gặp ý hay khi đang học: bấm 💬 → 📒 Sổ ghi.</p></div>`);
          $('#nt-new').onclick = () => A.bubble?.open('nb');
          $$('#sv-list [data-del]').forEach(b => b.onclick = () => { if (!confirm('Xóa ghi chú này?')) return; const i = S.notes.findIndex(x => x.at === +b.dataset.del); if (i >= 0) { A.forget('nt:' + S.notes[i].at); S.notes.splice(i, 1); save(); draw(); } });
        }
      };
      const inp = $('#sv-q'); inp.onkeydown = e => e.stopPropagation(); inp.oninput = () => { q = inp.value.trim(); draw(); };
      draw(); load().then(() => { if (A.page === 'saved' && cur === 'news' && !q) draw(); }).catch(() => { });
    },
  };

  /* ---------- ⛅ Thời tiết ---------- */
  const CITIES = [['TP. Hồ Chí Minh', 10.8231, 106.6297], ['Hà Nội', 21.0285, 105.8542], ['Đà Nẵng', 16.0544, 108.2022], ['Biên Hòa (Đồng Nai)', 10.9574, 106.8426], ['Hải Phòng', 20.8449, 106.6881], ['Cần Thơ', 10.0452, 105.7469], ['Huế', 16.4637, 107.5909], ['Nha Trang', 12.2388, 109.1967], ['Đà Lạt', 11.9404, 108.4583], ['Vũng Tàu', 10.346, 107.0843], ['Buôn Ma Thuột', 12.6667, 108.05], ['Quy Nhơn', 13.776, 109.2237], ['Vinh', 18.6796, 105.6813], ['Thanh Hóa', 19.8067, 105.7852], ['Hạ Long', 20.9712, 107.0448], ['Thủ Dầu Một', 10.9804, 106.6519], ['Long Xuyên', 10.3864, 105.4352], ['Rạch Giá', 10.0125, 105.0809], ['Pleiku', 13.9833, 108], ['Sa Pa', 22.3364, 103.8438]];
  const WMO = c => c === 0 ? ['☀️', 'Trời quang'] : c <= 2 ? ['🌤️', 'Ít mây'] : c === 3 ? ['☁️', 'Nhiều mây'] : c <= 48 ? ['🌫️', 'Sương mù'] : c <= 57 ? ['🌦️', 'Mưa phùn'] : c <= 67 ? ['🌧️', 'Mưa'] : c <= 77 ? ['🌨️', 'Tuyết'] : c <= 82 ? ['🌧️', 'Mưa rào'] : c <= 86 ? ['🌨️', 'Mưa tuyết'] : ['⛈️', 'Dông'];
  let wx = null;
  async function weather() {
    const c = S.city, k = `${c.lat},${c.lon}`;
    if (wx && wx.k === k && Date.now() - wx.at < 30 * 6e4) return wx;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FBangkok&forecast_days=4`);
      if (!r.ok) throw Error('HTTP ' + r.status);
      const d = await r.json(); if (!d.current || !d.daily) throw Error('sai định dạng');
      wx = { k, at: Date.now(), cur: d.current, daily: d.daily }; try { localStorage[WK] = JSON.stringify(wx); } catch { }
    } catch (e) {
      if (!wx || wx.k !== k) { try { const o = JSON.parse(localStorage[WK] || 'null'); if (o?.k === k) wx = o; } catch { } }
      if (!wx || wx.k !== k) throw e;
    }
    return wx;
  }
  const DAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  async function weatherCard(el, mini) {
    if (!el) return;
    el.innerHTML = `<div class="wx card pad"><span class="muted">⛅ Đang lấy thời tiết ${esc(S.city.name)}…</span></div>`;
    try {
      const w = await weather(); if (!el.isConnected) return;
      const [ic, tx] = WMO(w.cur.weather_code), rnd = Math.round;
      el.innerHTML = `<div class="wx card pad ${mini ? 'mini' : ''}">
        <div class="wx-now"><span class="wx-ic">${ic}</span><div><b>${rnd(w.cur.temperature_2m)}°C</b><small>${tx} · cảm giác ${rnd(w.cur.apparent_temperature)}° · ẩm ${rnd(w.cur.relative_humidity_2m)}% · gió ${rnd(w.cur.wind_speed_10m)} km/h</small></div></div>
        <div class="wx-days">${w.daily.time.slice(0, 4).map((t, i) => { const [i2] = WMO(w.daily.weather_code[i]), d = new Date(t + 'T00:00:00'); return `<span><small>${i === 0 ? 'Hôm nay' : DAYS[d.getDay()]}</small><i>${i2}</i><b>${rnd(w.daily.temperature_2m_max[i])}°</b><small>${rnd(w.daily.temperature_2m_min[i])}° · 💧${w.daily.precipitation_probability_max[i] ?? 0}%</small></span>`; }).join('')}</div>
        <button class="wx-city link" id="wx-city">📍 ${esc(S.city.name)} · đổi</button>
        ${Date.now() - w.at > 2 * 36e5 ? '<small class="warn">Số liệu cũ (mất mạng).</small>' : ''}</div>`;
      el.querySelector('#wx-city').onclick = () => pickCity(() => weatherCard(el, mini));
    } catch { if (el.isConnected) { el.innerHTML = `<div class="wx card pad"><span class="muted">⛅ Chưa lấy được thời tiết ${esc(S.city.name)}.</span> <button class="link" id="wx-city">📍 Đổi nơi</button> <button class="link" id="wx-re">Thử lại</button></div>`; el.querySelector('#wx-city').onclick = () => pickCity(() => weatherCard(el, mini)); el.querySelector('#wx-re').onclick = () => weatherCard(el, mini); } }
  }
  function pickCity(done) {
    const box = A.modal(`<h2>📍 Xem thời tiết ở đâu?</h2><div class="chips">${CITIES.map((c, i) => `<button class="chip ${c[0] === S.city.name ? 'on' : ''}" data-i="${i}">${esc(c[0])}</button>`).join('')}</div>
      ${navigator.geolocation ? '<div class="row"><button class="btn ghost" id="wx-geo">🧭 Dùng vị trí hiện tại của máy</button></div><p class="small muted">Vị trí chỉ dùng để hỏi dự báo thời tiết (gửi tọa độ làm tròn tới Open-Meteo), không lưu ở đâu khác.</p>' : ''}`);
    const set = (name, lat, lon) => { S.city = { name, lat: +lat.toFixed(2), lon: +lon.toFixed(2) }; wx = null; save(); A.closeModal(); done?.(); };
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const c = CITIES[+b.dataset.i]; set(c[0], c[1], c[2]); });
    box.querySelector('#wx-geo')?.addEventListener('click', e => { e.target.disabled = true; e.target.textContent = 'Đang xin vị trí…'; navigator.geolocation.getCurrentPosition(p => set('Vị trí của tôi', p.coords.latitude, p.coords.longitude), () => { A.toast('Máy không cho lấy vị trí. Chọn một thành phố trong danh sách.', 4000); e.target.disabled = false; e.target.textContent = '🧭 Dùng vị trí hiện tại của máy'; }, { timeout: 10000, maximumAge: 6e5 }); });
  }

  A.news = { load, card, weatherCard, pickCity, isSaved, paintSavedCount, get doc() { return doc; }, top(n = 5, cat = 'noibat') { return doc ? doc.items.filter(x => x.cat === cat).slice(0, n) : []; } };
  document.addEventListener('DOMContentLoaded', paintSavedCount);
})();
