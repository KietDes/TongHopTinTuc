/* Tri Thức 50′ · lõi: lưu trữ, dữ liệu bài học, ôn tập ngắt quãng (FSRS), chuỗi ngày, tiện ích giao diện, bộ định tuyến trang.
   Mọi module khác dùng window.App. Thứ tự nạp xem index.html. Không có bước build: JS thuần. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pad = n => String(n).padStart(2, '0');
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayNum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const fmt = s => `${Math.floor(Math.max(0, s) / 60)}:${pad(Math.floor(Math.max(0, s) % 60))}`;
  const VER = +((document.currentScript?.src || '').match(/[?&]v=(\d+)/) || [])[1] || 0;
  /** Chỉ cho phép đường dẫn http(s) đi vào thuộc tính href/src (tin tức và nguồn dẫn đến từ dữ liệu ngoài). */
  const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '';
  /** Đoạn văn bài học: chỉ có **đậm** và chú thích nguồn [n]. */
  const md = (t, id) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(\d+)\]/g, (m, n) => `<sup><a class="cite" href="#src-${esc(id || '')}-${n}" data-cite="${n}">[${n}]</a></sup>`);
  const ago = ts => {
    if (!ts) return '';
    const m = Math.round((Date.now() - ts) / 6e4);
    if (m < 1) return 'vừa xong'; if (m < 60) return m + ' phút trước';
    const h = Math.round(m / 60); if (h < 24) return h + ' giờ trước';
    const d = Math.round(h / 24); if (d < 8) return d + ' ngày trước';
    const x = new Date(ts); return `${pad(x.getDate())}/${pad(x.getMonth() + 1)}/${x.getFullYear()}`;
  };

  /* ---------- 13 lĩnh vực ---------- */
  const DOMS = [
    { id: 'cn', name: 'Công nghệ', icon: '🛰️', color: '#2563eb' },
    { id: 'ai', name: 'Trí tuệ nhân tạo', icon: '🤖', color: '#7c3aed' },
    { id: 'tt', name: 'Truyền thông', icon: '📡', color: '#db2777' },
    { id: 'mk', name: 'Marketing', icon: '🎯', color: '#ea580c' },
    { id: 'tc', name: 'Tài chính', icon: '🏦', color: '#0d9488' },
    { id: 'kd', name: 'Kinh doanh', icon: '💼', color: '#b45309' },
    { id: 'dt', name: 'Đầu tư', icon: '📈', color: '#16a34a' },
    { id: 'thue', name: 'Thuế', icon: '🧾', color: '#64748b' },
    { id: 'tl', name: 'Tâm lý · Phật, Đạo, Nho', icon: '☯️', color: '#9333ea' },
    { id: 'gt', name: 'Giao tiếp', icon: '🗣️', color: '#0891b2' },
    { id: 'at', name: 'An toàn thông tin', icon: '🛡️', color: '#dc2626' },
    { id: 'vh', name: 'Văn hóa', icon: '🏮', color: '#c2410c' },
    { id: 'lt', name: 'Lượng tử · Nguyên tử', icon: '⚛️', color: '#4f46e5' },
  ];
  const DOM = Object.fromEntries(DOMS.map(d => [d.id, d]));

  /* ---------- Lưu trữ (kho cục bộ, kiểu offline-first) ----------
     - Một tài liệu JSON 'tt1' có số phiên bản lược đồ S.v; mở bản cũ thì tự nâng cấp qua MIGRATE.
     - Mỗi lần ghi đóng dấu S.at; bản trước giữ ở 'tt1.bak' (tối đa 1 lần/phút). Bản chính hỏng → tự phục hồi từ bản sao.
     - Ảnh chụp mỗi ngày vào IndexedDB 'tt-backup' (giữ 14 ngày) → ⚙️ Cài đặt → Bản sao lưu tự động.
     - Hai tab cùng mở, hoặc hai máy đồng bộ: hợp nhất theo từng bản ghi (mergeState), không ghi đè mất tiến độ.
     KHÓA RIÊNG ('tt1', 'tt.*'): app này chung tên miền kietdes.github.io với app tiếng Trung ('tlt2', 'tlt.*') nên không được trùng khóa. */
  const KEY = 'tt1', BAK = 'tt1.bak', SCHEMA = 1;
  const DEF = {
    v: SCHEMA, at: 0, theme: 'light', cards: {}, lessons: {}, history: [], daily: {}, streak: { best: 0 },
    saved: [], marks: {}, notes: [], feedback: [], aiLessons: [], surveys: [], active: null,
    ai: { provider: 'anthropic', key: '', model: '' }, city: { name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
  };
  const parse = str => { try { const d = JSON.parse(str || 'null'); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; } };
  let S, restored = false;
  {
    let raw = null, had = false;
    try { had = !!localStorage[KEY]; raw = parse(localStorage[KEY]); if (!raw && had) { raw = parse(localStorage[BAK]); restored = !!raw; } } catch { }
    S = Object.assign(structuredClone(DEF), raw || {});
  }
  let frozen = false, lastBak = 0, primaryBad = restored;
  function save() {
    if (frozen) return;
    S.at = Date.now();
    if (Date.now() - lastBak > 60e3) { lastBak = Date.now(); if (primaryBad) primaryBad = false; else try { if (localStorage[KEY]) localStorage[BAK] = localStorage[KEY]; } catch { try { localStorage.removeItem(BAK); } catch { } } }
    try { localStorage[KEY] = JSON.stringify(S); }
    catch { toast('Không lưu được tiến độ: bộ nhớ trình duyệt đầy. Vào ⚙️ Cài đặt → Xuất dữ liệu để giữ an toàn.'); }
    window.App?.sync?.touch?.();
  }
  /** Thay toàn bộ nội dung S tại chỗ (mọi module giữ cùng một đối tượng S; không bao giờ gán S = …). */
  function adopt(d) { for (const k of Object.keys(S)) if (!(k in d)) delete S[k]; Object.assign(S, d); }
  /** Dấu "đã xóa": gộp hai máy thì mục đã xóa ở máy này không sống lại từ máy kia (giữ 180 ngày). */
  function forget(key) { (S.gone ||= {})[key] = Date.now(); }

  /** Hợp nhất hai bản tiến độ (hai tab, hai máy). Bản ghi nào mới hơn thì giữ; lịch sử và nhật ký thì gộp. */
  function mergeState(a, b) {
    const [n, o] = (a.at || 0) >= (b.at || 0) ? [a, b] : [b, a];
    const m = structuredClone(n);
    const newerMap = k => { const out = { ...(o[k] || {}), ...(n[k] || {}) }; for (const id in o[k] || {}) if (n[k]?.[id] && (o[k][id]?.t || 0) > (n[k][id]?.t || 0)) out[id] = o[k][id]; return out; };
    m.cards = newerMap('cards'); m.lessons = newerMap('lessons');
    const byId = new Map(); [...(o.history || []), ...(n.history || [])].forEach(h => byId.set(h.id, h));
    m.history = [...byId.values()].sort((x, y) => (x.at || 0) - (y.at || 0)).slice(-400);
    m.daily = { ...(o.daily || {}) };
    for (const k in n.daily || {}) { const x = o.daily?.[k] || {}, y = n.daily[k] || {}; m.daily[k] = {}; for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) m.daily[k][f] = Math.max(+x[f] || 0, +y[f] || 0); }
    const gone = { ...(o.gone || {}) }; for (const k in n.gone || {}) gone[k] = Math.max(gone[k] || 0, n.gone[k]);
    m.gone = Object.fromEntries(Object.entries(gone).filter(([, t]) => Date.now() - t < 180 * 864e5));
    const stamp = x => x?.mt || x?.at || 0;
    const live = (pre, key) => x => (m.gone[pre + key(x)] || 0) < (stamp(x) || 1);
    const uniNew = (xs, ys, key) => { const mp = new Map(); [...(xs || []), ...(ys || [])].forEach(x => { const p = mp.get(key(x)); if (!p || stamp(x) >= stamp(p)) mp.set(key(x), x); }); return [...mp.values()]; };
    m.saved = uniNew(o.saved, n.saved, x => x.id).filter(live('sv:', x => x.id)).sort((x, y) => (y.at || 0) - (x.at || 0)).slice(0, 2000);
    m.notes = uniNew(o.notes, n.notes, x => x.at).filter(live('nt:', x => x.at)).sort((x, y) => y.at - x.at);
    m.aiLessons = uniNew(o.aiLessons, n.aiLessons, x => x.id).filter(live('al:', x => x.id)).slice(-60);
    m.surveys = uniNew(o.surveys, n.surveys, x => x.id).sort((x, y) => (x.at || 0) - (y.at || 0)).slice(-400);
    if (o.tree || n.tree) m.tree = { ...(o.tree || {}), ...(n.tree || {}) };
    m.marks = { ...(o.marks || {}), ...(n.marks || {}) };
    for (const id in m.marks) { m.marks[id] = Math.max(o.marks?.[id] || 0, n.marks?.[id] || 0); if ((m.gone['mk:' + id] || 0) >= m.marks[id]) delete m.marks[id]; }
    /* Ghi chú lỗi: gộp theo từng ghi chú; bản sửa sau cùng (mt) quyết định "đã sửa". */
    const fb = new Map();
    for (const f of [...(o.feedback || []), ...(n.feedback || [])]) {
      const k = f.at + '|' + f.text, p = fb.get(k); if (!p) { fb.set(k, f); continue; }
      const [a2, b2] = (f.mt || 0) >= (p.mt || 0) ? [f, p] : [p, f], x = { ...b2, ...a2 };
      if ((a2.mt || 0) === (b2.mt || 0)) { x.done = !!(a2.done || b2.done); if (a2.fixedAt || b2.fixedAt) x.fixedAt = a2.fixedAt || b2.fixedAt; }
      fb.set(k, x);
    }
    m.feedback = [...fb.values()].filter(x => (m.gone['fb:' + x.at] || 0) < (x.mt || x.at || 1)).sort((x, y) => x.at - y.at);
    if (!Object.keys(m.gone).length) delete m.gone;
    m.streak = { ...(n.streak || {}), best: Math.max(o.streak?.best || 0, n.streak?.best || 0) };
    return m;
  }
  addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue || frozen) return;
    const other = parse(e.newValue); if (!other) return;
    const m = mergeState(S, other); m.active = S.active; adopt(m);
  });

  const MIGRATE = {};
  function migrateDoc(d) { while ((d.v || 1) < SCHEMA) { const v = d.v || 1; try { MIGRATE[v]?.(d); } catch (e) { console.error('migrate', v, e); } d.v = v + 1; } for (const k of ['cards', 'lessons', 'daily', 'marks']) if (!d[k] || typeof d[k] !== 'object' || Array.isArray(d[k])) d[k] = {}; for (const k of ['history', 'saved', 'notes', 'feedback', 'aiLessons', 'surveys']) if (!Array.isArray(d[k])) d[k] = []; if (!d.streak || typeof d.streak !== 'object') d.streak = { best: 0 }; return d; }
  migrateDoc(S);
  if (!S.ai || typeof S.ai !== 'object') S.ai = structuredClone(DEF.ai);
  if (!S.city || typeof S.city.lat !== 'number') S.city = structuredClone(DEF.city);

  /* Ảnh chụp mỗi ngày (IndexedDB). */
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open('tt-backup', 1); r.onupgradeneeded = () => r.result.createObjectStore('snap'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idbReq = q => new Promise((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  async function snapshot() {
    if (frozen) return;
    try {
      const raw = localStorage[KEY]; if (!raw) return;
      const db = await idb(), st = db.transaction('snap', 'readwrite').objectStore('snap');
      st.put(raw, dateKey());
      const keys = (await idbReq(st.getAllKeys())).sort();
      keys.slice(0, -14).forEach(k => st.delete(k));
    } catch { }
  }
  const backups = {
    async list() { try { const db = await idb(), st = db.transaction('snap').objectStore('snap'); const ks = await idbReq(st.getAllKeys()); const vs = await idbReq(st.getAll()); return ks.map((k, i) => { const d = parse(vs[i]) || {}; return { day: k, lessons: Object.keys(d.lessons || {}).length, sessions: (d.history || []).length, saved: (d.saved || []).length }; }).reverse(); } catch { return []; } },
    async restore(day) { const db = await idb(); const v = await idbReq(db.transaction('snap').objectStore('snap').get(day)); const d = parse(v); if (!d) throw Error('Bản sao lưu hỏng'); d.ai = S.ai; replaceAll(d); },
  };
  /** how = 'merge': dữ liệu đã gộp (nhập tệp vào máy đang có tiến độ). Còn lại (khôi phục, xóa) → báo cho đồng bộ đây là thay toàn bộ. */
  function replaceAll(data, how) {
    frozen = true;
    /* Báo đồng bộ TRƯỚC khi ghi: onReplace đóng dấu data.epoch, dấu đó phải nằm trong bản được ghi. */
    if (how !== 'merge') try { window.App?.sync?.onReplace?.(data); } catch { }
    try { if (data) { try { localStorage.removeItem(BAK); } catch { } localStorage[KEY] = JSON.stringify(data); } else localStorage.removeItem(KEY); }
    catch { frozen = false; throw Error('Bộ nhớ trình duyệt đầy, chưa thay được dữ liệu. Tiến độ hiện tại vẫn còn nguyên.'); }
    location.reload();
  }

  /* ---------- Dữ liệu bài học ---------- */
  const D = { lessons: [], byId: {}, byDom: {}, ready: null, missing: [] };
  const getJSON = async (url, tries = 3) => { for (let i = 0; ; i++) { try { const r = await fetch(url); if (!r.ok) { const e = Error('HTTP ' + r.status); e.status = r.status; throw e; } return await r.json(); } catch (e) { if (i >= tries - 1 || e.status === 404) throw e; await sleep(700 * (i + 1)); } } };
  /** Bài hợp lệ tối thiểu để app không vỡ khi một tệp dữ liệu sai (cũng dùng cho bài do AI soạn). */
  function validLesson(L) {
    return !!(L && typeof L === 'object' && typeof L.id === 'string' && DOM[L.dom] && typeof L.title === 'string' && Array.isArray(L.secs) && L.secs.length
      && L.secs.every(s => s && typeof s.h === 'string' && Array.isArray(s.p) && s.p.every(p => typeof p === 'string'))
      && Array.isArray(L.quiz) && L.quiz.length >= 3 && L.quiz.every(q => q && typeof q.q === 'string' && Array.isArray(q.o) && q.o.length === 4 && q.o.every(o => typeof o === 'string' || typeof o === 'number') && [0, 1, 2, 3].includes(q.a)));
  }
  function addLesson(L, ai) {
    if (!validLesson(L) || D.byId[L.id]) return false;
    L.keys = Array.isArray(L.keys) ? L.keys.filter(x => typeof x === 'string') : []; L.terms = Array.isArray(L.terms) ? L.terms.filter(t => t && t.t && t.d) : [];
    L.src = Array.isArray(L.src) ? L.src.filter(s => s && typeof s.c === 'string') : []; L.q = typeof L.q === 'string' ? L.q : '';
    if (!L.think || typeof L.think.q !== 'string') L.think = null; else L.think.pts = Array.isArray(L.think.pts) ? L.think.pts.filter(x => typeof x === 'string') : [];
    L.vid = L.vid && /^[\w-]{11}$/.test(L.vid.id || '') && !ai ? { id: L.vid.id, t: String(L.vid.t || ''), ch: String(L.vid.ch || ''), lang: /^[a-z]{2}$/.test(L.vid.lang || '') ? L.vid.lang : 'en' } : null;
    /* Ví dụ dễ hiểu, câu cô đọng, vận dụng (tùy chọn): sai khuôn thì bỏ, bài vẫn chạy. */
    const str = x => typeof x === 'string' && x;
    L.ex = L.ex && str(L.ex.t) && Array.isArray(L.ex.p) && L.ex.p.every(str) ? { t: L.ex.t, p: L.ex.p, map: (Array.isArray(L.ex.map) ? L.ex.map : []).filter(m => Array.isArray(m) && str(m[0]) && str(m[1])) } : null;
    L.core = str(L.core) || ''; L.use = Array.isArray(L.use) ? L.use.filter(u => u && str(u.w) && str(u.d)) : [];
    if (ai) L.ai = true;
    L.ord = (D.byDom[L.dom] || []).length; /* thứ tự trong tệp = thứ tự học: từ nền đến nâng cao */
    D.lessons.push(L); D.byId[L.id] = L; (D.byDom[L.dom] ||= []).push(L); return true;
  }
  D.ready = (async () => {
    const res = await Promise.all(DOMS.map(d => getJSON(`data/lessons/${d.id}.json?v=${VER}`).catch(() => { D.missing.push(d.id); return []; })));
    res.forEach(arr => Array.isArray(arr) && arr.forEach(L => addLesson(L)));
    for (const L of S.aiLessons || []) addLesson(structuredClone(L), true);
    if (!D.lessons.length) throw Error('Không tải được bài học');
  })();
  /** Bài AI soạn vừa nhận từ máy khác (đồng bộ): đưa vào thư viện ngay, không cần tải lại trang. */
  const reloadAiLessons = () => { let n = 0; for (const L of S.aiLessons || []) if (!D.byId[L.id] && addLesson(structuredClone(L), true)) n++; return n; };
  /** Sơ đồ tư duy của một lĩnh vực (data/maps/<id>.json). Không có hoặc hỏng thì trả null: trang vẫn chạy. */
  const maps = {};
  const loadMap = id => maps[id] ||= getJSON(`data/maps/${id}.json?v=${VER}`, 2).then(m => m && Array.isArray(m.branches) ? m : null).catch(() => { delete maps[id]; return null; });
  const lessonWords = L => L.secs.reduce((n, s) => n + s.p.join(' ').split(/\s+/).length, 0);

  /* ---------- Ôn tập ngắt quãng: FSRS-5, trọng số mặc định, mục tiêu nhớ 90% ----------
     Mỗi câu hỏi của một bài đã học là một thẻ: S.cards["<mã bài>#<số câu>"] = { s (độ bền, ngày), d (độ khó 1–10), due (số ngày), t (lúc chấm), n (số lần), l (số lần sai) }.
     Chấm: 1 = sai, 2 = đúng nhưng chậm, 3 = đúng. Khoảng cách ôn = s (với mục tiêu 90% thì khoảng cách bằng độ bền). */
  const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const FF = 19 / 81, clampD = d => Math.min(10, Math.max(1, d));
  const retr = (t, s) => Math.pow(1 + FF * Math.max(0, t) / Math.max(0.01, s), -0.5);
  const d0 = g => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1);
  function fsrs(c, g, today = dayNum()) {
    c = c ? { ...c } : null;
    if (!c || !c.s) { c = { s: W[g - 1], d: d0(g), n: 0, l: 0 }; }
    else {
      const el = Math.max(0, today - (c.last ?? today)), r = retr(el, c.s);
      const dNew = clampD(W[7] * d0(4) + (1 - W[7]) * (c.d + (-W[6] * (g - 3)) * (10 - c.d) / 9));
      if (el < 1) c.s = c.s * Math.exp(W[17] * (g - 3 + W[18]));
      else if (g === 1) c.s = Math.min(c.s, W[11] * Math.pow(c.d, -W[12]) * (Math.pow(c.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
      else c.s = c.s * (1 + Math.exp(W[8]) * (11 - c.d) * Math.pow(c.s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1));
      c.d = dNew;
    }
    c.s = Math.min(3650, Math.max(0.1, +c.s.toFixed(3))); c.d = +c.d.toFixed(3);
    c.n = (c.n || 0) + 1; if (g === 1) c.l = (c.l || 0) + 1;
    c.last = today; c.due = today + (g === 1 ? 1 : Math.max(1, Math.round(c.s))); c.t = Date.now();
    return c;
  }
  /** Chấm một thẻ. ms: thời gian trả lời (đúng nhưng quá 25 giây coi là "đúng chậm"). */
  function grade(cid, ok, ms = 0) { const g = !ok ? 1 : ms > 25000 ? 2 : 3, r = dayRec(); r.q = (r.q || 0) + 1; if (ok) r.ok = (r.ok || 0) + 1; S.cards[cid] = fsrs(S.cards[cid], g); return g; }
  /** Thẻ đến hạn, sắp quên nhất trước. Chỉ lấy thẻ của bài còn tồn tại. */
  function dueCards(limit = 99, today = dayNum()) {
    const out = [];
    for (const cid in S.cards) { const c = S.cards[cid]; if ((c.due ?? 0) > today) continue; const [lid, qi] = cid.split('#'), L = D.byId[lid]; if (!L || !L.quiz[+qi]) continue; out.push({ cid, L, q: L.quiz[+qi], r: retr(today - (c.last ?? today), c.s || 1) }); }
    return out.sort((a, b) => a.r - b.r).slice(0, limit);
  }
  /** Mức nắm một bài 0–100: trung bình khả năng nhớ hiện tại của các thẻ đã có; chưa học = null. */
  function mastery(L, today = dayNum()) {
    const cs = L.quiz.map((_, i) => S.cards[L.id + '#' + i]).filter(Boolean); if (!cs.length) return null;
    return Math.round(100 * cs.reduce((a, c) => a + retr(today - (c.last ?? today), c.s || 1) * (c.l && c.n === c.l ? 0.4 : 1), 0) / L.quiz.length);
  }

  /* ---------- Chuỗi ngày ----------
     Một ngày được tính khi: học xong một buổi, hoặc có ≥ 10 lượt trả lời, hoặc ≥ 10 phút học. Hết trọn một ngày không học mới về 0. */
  const DAYMIN = 10;
  const dayRec = (k = dateKey()) => (S.daily[k] ||= {});
  const studied = k => { const d = S.daily[k]; return !!d && ((d.lessons || 0) > 0 || (d.acts || 0) >= DAYMIN || (d.sec || 0) >= 600); };
  function streakAlive() {
    let n = 0; const d = new Date();
    if (!studied(dateKey(d))) d.setDate(d.getDate() - 1);
    while (n < 5000 && studied(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function paintStreak() { const n = streakAlive(); if (n > (S.streak.best || 0)) S.streak.best = n; const el = $('#streak'); if (el) el.textContent = n; }
  function act(n = 1) { const k = dateKey(), was = studied(k), d = dayRec(k); d.acts = (d.acts || 0) + n; if (!was && studied(k)) { paintStreak(); toast(`🔥 Hôm nay đã tính vào chuỗi: ${streakAlive()} ngày liên tiếp.`, 3500); } }
  function addTime(sec) { const k = dateKey(), was = studied(k), d = dayRec(k); d.sec = Math.round((d.sec || 0) + sec); if (!was && studied(k)) paintStreak(); }
  function markSession() { const d = dayRec(); d.lessons = (d.lessons || 0) + 1; paintStreak(); save(); }

  /* ---------- Giao diện dùng chung ---------- */
  let toastT = 0;
  function toast(msg, ms = 4500) {
    let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.onclick = () => t.classList.remove('show'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
  }
  function closeModal() { $('#modal')?.remove(); }
  function modal(html, cls = '') {
    closeModal();
    const m = document.createElement('div'); m.id = 'modal'; m.className = 'modal';
    m.innerHTML = `<div class="modal-box ${cls}" role="dialog" aria-modal="true"><button class="x" aria-label="Đóng">×</button>${html}</div>`;
    m.addEventListener('mousedown', e => { if (e.target === m) closeModal(); });
    m.querySelector('.x').onclick = closeModal;
    document.body.appendChild(m);
    return m.querySelector('.modal-box');
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal')) closeModal(); });

  /** Một câu trắc nghiệm. Xáo thứ tự lựa chọn; chọn xong hiện đáp án + lời giải thích, người học tự bấm «Tiếp» (cần thời gian đọc lời giải).
      onDone(ok, ms). Phím 1–4 để chọn, Enter để tiếp. Trả về hàm hủy. */
  function mcq(box, { q, o, a, why, tag = '', onDone, next = 'Tiếp ➜', note = '' }) {
    const order = shuffle([0, 1, 2, 3]), t0 = Date.now(); let picked = false, done = false;
    box.innerHTML = `<div class="quiz">${tag ? `<div class="q-tag">${tag}</div>` : ''}<div class="q-text">${esc(q)}</div>
      <div class="choices">${order.map((k, i) => `<button class="choice" data-k="${k}"><i>${i + 1}</i><span>${esc(o[k])}</span></button>`).join('')}</div>
      <div class="q-fb" aria-live="polite"></div></div>`;
    const fb = box.querySelector('.q-fb');
    const finish = ok => { if (done) return; done = true; removeEventListener('keydown', keys); onDone?.(ok, Date.now() - t0); };
    const choose = k => {
      if (picked) return; picked = true; const ok = k === a, ms = Date.now() - t0;
      box.querySelectorAll('.choice').forEach(b => { b.disabled = true; if (+b.dataset.k === a) b.classList.add('right'); else if (+b.dataset.k === k) b.classList.add('wrong'); });
      beep(ok);
      fb.innerHTML = `<div class="why ${ok ? 'ok' : 'no'}"><b>${ok ? '✅ Đúng.' : '❌ Chưa đúng.'}</b> ${esc(why || '')}${note ? `<div class="small muted">${note}</div>` : ''}</div><div class="row end"><button class="btn" id="q-next">${next}</button></div>`;
      const nb = fb.querySelector('#q-next'); nb.onclick = () => finish(ok); nb._ms = ms;
      setTimeout(() => nb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
    };
    box.querySelectorAll('.choice').forEach(b => b.onclick = () => choose(+b.dataset.k));
    const keys = e => {
      if (!box.isConnected) return removeEventListener('keydown', keys);
      if ($('#modal') || $('#fb-panel') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (!picked && /^[1-4]$/.test(e.key)) { e.preventDefault(); choose(order[+e.key - 1]); }
      else if (picked && e.key === 'Enter') { e.preventDefault(); fb.querySelector('#q-next')?.click(); }
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }
  let actx = null;
  function beep(ok) {
    act(1);
    if (S.mute) return;
    try {
      actx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = ok ? 880 : 220; g.gain.setValueAtTime(0.06, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (ok ? 0.18 : 0.3));
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.32);
    } catch { }
  }

  /* ---------- Trang ---------- */
  const pages = {};
  let page = '', arg = '', navToken = 0;
  async function go(name, a = '') {
    if (!pages[name]) name = 'today';
    const mine = ++navToken;
    page = name; arg = a; App.page = name; App.arg = a;
    const want = '#' + name + (a ? '/' + a : '');
    if (location.hash !== want) { try { window.history.replaceState(null, '', location.pathname + location.search + want); } catch { } }
    $$('#nav [data-page]').forEach(x => x.classList.toggle('active', x.dataset.page === (pages[name].nav || name)));
    document.body.dataset.page = name;
    const view = $('#view'); view.innerHTML = '<div class="loading"><span></span> Đang tải…</div>';
    try { await D.ready; } catch { if (mine !== navToken) return; view.innerHTML = `<section class="card pad center"><h2>Chưa tải được bài học</h2><p class="muted">Kiểm tra mạng rồi thử lại.</p><button class="btn" onclick="location.reload()">🔄 Tải lại</button></section>`; return; }
    if (mine !== navToken) return;
    view.innerHTML = '';
    try { await pages[name].render(view, a); } catch (e) { console.error(e); view.innerHTML = `<section class="card pad"><h2>Trang này gặp lỗi</h2><p class="muted">${esc(e.message)}</p><p>Bấm 💬 → 📝 Lỗi để ghi lại, rồi tải lại trang.</p><button class="btn" onclick="location.reload()">🔄 Tải lại</button></section>`; }
    if (mine === navToken) { scrollTo(0, 0); }
  }
  const route = () => { const m = location.hash.match(/^#([a-z]+)(?:\/(.+))?$/); const n = m?.[1] || 'today', a = m?.[2] ? decodeURIComponent(m[2]) : ''; if (n !== page || a !== arg) go(n, a); };
  addEventListener('hashchange', () => {
    /* Đang trong buổi học mà bấm sang trang khác: buổi học tự tạm dừng và được giữ lại (xem learn.js). */
    route();
  });
  function applyTheme() { document.body.dataset.theme = S.theme === 'dark' ? 'dark' : 'light'; const b = $('#theme'); if (b) b.textContent = S.theme === 'dark' ? '☀️' : '🌙'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', S.theme === 'dark' ? '#0d1024' : '#4338ca'); }

  const App = window.App = Object.assign(window.App || {}, {
    $, $$, esc, shuffle, sleep, pad, dateKey, dayNum, fmt, md, ago, safeUrl, VER, DOMS, DOM, KEY,
    S, save, adopt, mergeState, migrateDoc, replaceAll, forget, backups, snapshot,
    D, validLesson, addLesson, reloadAiLessons, loadMap, lessonWords, fsrs, grade, dueCards, mastery, retr,
    studied, streakAlive, paintStreak, act, addTime, markSession,
    toast, modal, closeModal, mcq, beep, pages, go, applyTheme, page: '', arg: '',
    get restored() { return restored; },
  });

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(); paintStreak();
    $('#theme')?.addEventListener('click', () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); });
    $('#settings')?.addEventListener('click', () => App.openSettings?.());
    if (restored) toast('Dữ liệu chính bị hỏng, đã tự khôi phục từ bản dự phòng gần nhất.', 7000);
    try { navigator.storage?.persist?.(); } catch { }
    setTimeout(snapshot, 4000);
    route();
  });
  addEventListener('pagehide', () => { try { if (!frozen && localStorage[KEY]) save(); } catch { } });
})();
