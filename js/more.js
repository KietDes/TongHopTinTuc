/* 🌳 Cây tư tưởng (Phật, Đạo, Nho) · 📝 Khảo sát sau buổi học. */
(() => {
  'use strict';
  const A = window.App, { $, $$, esc, S, save, md, dateKey } = A;

  /* ---------- 🌳 Cây tư tưởng ----------
     data/trees/<id>.json: { t, ic, sum, note, src:[{c,u}], root:{ k,t,o,s,d:[],e,r:[],kids:[] } }. Bấm tên nút: mở lời giải; bấm ▸: mở nhánh con. */
  const TREES = [['phat', '☸️', 'Phật giáo'], ['dao', '☯️', 'Đạo gia · Đạo giáo'], ['nho', '📜', 'Nho giáo']];
  const cache = {};
  const load = id => cache[id] ||= fetch(`data/trees/${id}.json?v=${A.VER}`).then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete cache[id]; throw e; });
  const kids = n => Array.isArray(n.kids) ? n.kids : [];
  const open = new Set();
  A.treeLinks = () => `<div class="tr-links">${TREES.map(([id, ic, t]) => `<a class="card" href="#tree/${id}"><span>${ic}</span><b>${t}</b><small>Bấm từng nhánh để xem lời giải</small></a>`).join('')}</div>`;
  A.pages.tree = {
    title: 'Cây tư tưởng', nav: 'lib',
    async render(view, arg) {
      const id = TREES.some(t => t[0] === arg) ? arg : 'phat';
      view.innerHTML = `<div class="page-head"><a class="back" href="#lib">‹ Thư viện</a><h2>🌳 Cây tư tưởng</h2></div>
        <div class="tabs">${TREES.map(([k, ic, t]) => `<a class="tab ${k === id ? 'on' : ''}" href="#tree/${k}">${ic} ${t}</a>`).join('')}</div><div id="tr"><div class="loading"><span></span> Đang tải…</div></div>`;
      let T; try { T = await load(id); } catch { const b = $('#tr'); if (b) b.innerHTML = '<p class="muted pad center">Chưa tải được cây này. Kiểm tra mạng rồi mở lại.</p>'; return; }
      if (A.page !== 'tree' || !$('#tr')) return;
      const all = [], walk = (n, path) => { all.push(n); n._p = path; kids(n).forEach(c => walk(c, [...path, n.t])); }; walk(T.root, []);
      const key = n => id + ':' + n.k;
      if (![...open].some(k => k.startsWith(id + ':'))) open.add(key(T.root));
      const seen = S.tree ||= {};
      const node = (n, d) => { const ks = kids(n), on = open.has(key(n)); return `<li><div class="tr-n d${d} ${seen[key(n)] ? 'seen' : ''}">${ks.length ? `<button class="tr-x" data-x="${esc(n.k)}" aria-expanded="${on}" aria-label="${on ? 'Thu' : 'Mở'} nhánh">${on ? '▾' : '▸'}</button>` : '<span class="tr-dot">•</span>'}<button class="tr-t" data-k="${esc(n.k)}"><b>${esc(n.t)}</b>${n.o ? `<i>${esc(n.o)}</i>` : ''}<small>${esc(n.s || '')}</small></button></div>${ks.length && on ? `<ul>${ks.map(c => node(c, d + 1)).join('')}</ul>` : ''}</li>`; };
      const draw = () => {
        const n = all.filter(x => seen[key(x)]).length;
        $('#tr').innerHTML = `<p>${esc(T.sum)}</p><div class="row"><span class="muted small">Đã xem ${n}/${all.length} mục</span><span class="grow"></span><button class="btn ghost sm" id="tr-all">Mở hết</button><button class="btn ghost sm" id="tr-none">Thu gọn</button></div>
          <ul class="tree">${node(T.root, 0)}</ul>${T.note ? `<p class="tip small">${esc(T.note)}</p>` : ''}
          <details class="l-box"><summary>📎 Nguồn đối chiếu (${T.src.length})</summary><ol>${T.src.map(s => `<li>${esc(s.c)}${A.safeUrl(s.u) ? ` <a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">mở ↗</a>` : ''}</li>`).join('')}</ol></details>`;
        $$('#tr [data-x]').forEach(b => b.onclick = () => { const k = id + ':' + b.dataset.x; if (open.has(k)) open.delete(k); else open.add(k); draw(); });
        $$('#tr [data-k]').forEach(b => b.onclick = () => show(all.findIndex(x => x.k === b.dataset.k)));
        $('#tr-all').onclick = () => { all.forEach(x => open.add(key(x))); draw(); };
        $('#tr-none').onclick = () => { all.forEach(x => open.delete(key(x))); open.add(key(T.root)); draw(); };
      };
      const show = i => {
        const n = all[i]; if (!n) return; seen[key(n)] = 1; save();
        const box = A.modal(`<p class="eyebrow">${esc(n._p.join(' › ') || T.t)}</p><h2>${esc(n.t)}</h2>${n.o ? `<p class="muted">${esc(n.o)}</p>` : ''}${n.s ? `<p><b>${esc(n.s)}</b></p>` : ''}
          ${(n.d || []).map(p => `<p>${md(p)}</p>`).join('')}${n.e ? `<div class="ex-box"><b>🧒 Ví dụ</b><p>${md(n.e)}</p></div>` : ''}
          ${kids(n).length ? `<div class="chips">${kids(n).map(c => `<button class="chip" data-go="${esc(c.k)}">${esc(c.t)} ›</button>`).join('')}</div>` : ''}
          ${(n.r || []).length ? `<p class="small muted">Nguồn: ${n.r.map(r => T.src[r - 1]).filter(Boolean).map(s => A.safeUrl(s.u) ? `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.c)}</a>` : esc(s.c)).join(' · ')}</p>` : ''}
          <div class="row"><button class="btn ghost" id="tr-prev" ${i ? '' : 'disabled'}>‹ Trước</button><span class="grow"></span><button class="btn" id="tr-next" ${i < all.length - 1 ? '' : 'disabled'}>Tiếp ›</button></div>`);
        box.querySelector('#tr-prev').onclick = () => show(i - 1); box.querySelector('#tr-next').onclick = () => show(i + 1);
        box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { open.add(key(n)); show(all.findIndex(x => x.k === b.dataset.go)); });
        draw();
      };
      draw();
    },
  };

  /* ---------- 📝 Khảo sát ----------
     Sau mỗi buổi: S.surveys[{ id (mã buổi), at, star 1-5, lvl, like[], dis[], text, modes[] }]. Cứ đủ 7 phiếu:
     (1) app tự bỏ kiểu học bị chê nhiều (xem modePool trong learn.js); (2) tự ghi một bản tổng hợp vào S.feedback để phiên sửa app sau đọc được. */
  const EVERY = 7, list = () => (S.surveys ||= []);
  const LVL = [['de', 'Quá dễ'], ['vua', 'Vừa sức'], ['kho', 'Quá khó']];
  const PARTS = [['vd', 'Ví dụ dễ hiểu'], ['bai', 'Nội dung bài'], ['video', 'Video'], ['giong', 'Giọng đọc'], ['hoi', 'Câu hỏi'], ['tl', 'Tự luận'], ['dai', 'Độ dài']];
  const modeName = k => { const m = A.session.MODES[k]; return m ? `${m.icon} ${m.name}` : (PARTS.find(p => p[0] === k) || [])[1] || k; };
  function summary(L) {
    const cnt = f => { const c = {}; L.forEach(x => (x[f] || []).forEach(k => { c[k] = (c[k] || 0) + 1; })); return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${modeName(k)} (${n})`).join(', ') || 'không có'; };
    const lv = LVL.map(([k, t]) => `${t}: ${L.filter(x => x.lvl === k).length}`).join(', '), tx = L.map(x => x.text).filter(Boolean);
    return { avg: L.reduce((a, x) => a + x.star, 0) / Math.max(1, L.length), lv, like: cnt('like'), dis: cnt('dis'), tx };
  }
  A.surveySummary = () => { const L = list(); return L.length ? { n: L.length, left: EVERY - L.length % EVERY, ...summary(L.slice(-EVERY)) } : { n: 0, left: EVERY }; };
  A.surveyCard = (box, rec) => {
    if (!box || !rec) return;
    const old = list().find(x => x.id === rec.id);
    if (old) { box.innerHTML = `<div class="tip">📝 Bạn đã chấm buổi này ${'★'.repeat(old.star)}${'☆'.repeat(5 - old.star)}. Cảm ơn bạn.</div>`; return; }
    const v = { star: 0, lvl: '', like: [], dis: [] }, ms = [...new Set(rec.modes || [])].filter(k => A.session.MODES[k]), opts = [...ms.map(k => [k, modeName(k)]), ...PARTS];
    const chips = f => opts.map(([k, t]) => `<button type="button" class="chip" data-f="${f}" data-v="${k}">${esc(t)}</button>`).join('');
    box.innerHTML = `<section class="sv"><h3>📝 Buổi học hôm nay thế nào?</h3><div class="sv-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-s="${n}" aria-label="${n} sao">☆</button>`).join('')}</div>
      <div id="sv-more" hidden><p><b>Độ khó</b></p><div class="chips">${LVL.map(([k, t]) => `<button type="button" class="chip" data-f="lvl" data-v="${k}">${t}</button>`).join('')}</div>
      <p><b>Thích phần nào?</b></p><div class="chips">${chips('like')}</div><p><b>Chưa thích phần nào?</b></p><div class="chips">${chips('dis')}</div>
      <textarea id="sv-t" rows="2" placeholder="Muốn cải tiến gì? (không bắt buộc)"></textarea><button class="btn big" id="sv-go">Gửi khảo sát</button></div></section>`;
    box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { v.star = +b.dataset.s; box.querySelectorAll('[data-s]').forEach(x => { x.textContent = +x.dataset.s <= v.star ? '★' : '☆'; }); box.querySelector('#sv-more').hidden = false; });
    box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      const f = b.dataset.f, k = b.dataset.v;
      if (f === 'lvl') { v.lvl = k; box.querySelectorAll('[data-f=lvl]').forEach(x => x.classList.toggle('on', x === b)); return; }
      const other = f === 'like' ? 'dis' : 'like'; v[other] = v[other].filter(x => x !== k); v[f] = v[f].includes(k) ? v[f].filter(x => x !== k) : [...v[f], k];
      box.querySelectorAll('[data-f=like],[data-f=dis]').forEach(x => x.classList.toggle('on', v[x.dataset.f].includes(x.dataset.v)));
    });
    box.querySelector('#sv-t').onkeydown = e => e.stopPropagation();
    box.querySelector('#sv-go').onclick = () => {
      if (list().some(x => x.id === rec.id)) return;
      list().push({ id: rec.id, at: Date.now(), ...v, text: box.querySelector('#sv-t').value.trim().slice(0, 1000), modes: ms });
      const n = list().length;
      if (n % EVERY === 0) {
        const s = summary(list().slice(-EVERY));
        S.feedback.push({ at: Date.now(), text: `[TỔNG HỢP ${EVERY} KHẢO SÁT, phiếu ${n - EVERY + 1}–${n}] Hài lòng TB ${s.avg.toFixed(1)}/5. Độ khó: ${s.lv}. Thích: ${s.like}. Chưa thích: ${s.dis}.${s.tx.length ? ' Ý kiến: ' + s.tx.join(' | ') : ''}`, page: 'Khảo sát', step: '', shown: '', hash: '#report', dev: `bản v${A.VER}`, done: false });
      }
      save(); A.sync?.flush?.();
      box.innerHTML = `<div class="tip">✅ Đã lưu khảo sát ${n % EVERY || EVERY}/${EVERY}. ${n % EVERY ? `Thêm ${EVERY - n % EVERY} phiếu nữa thì bài học được chỉnh theo ý bạn.` : 'Đủ 7 phiếu: app đã bớt kiểu học bạn không thích và ghi bản tổng hợp vào 💬 để cải tiến tiếp.'}</div>`;
    };
  };
})();
