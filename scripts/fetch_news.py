#!/usr/bin/env python3
"""Lấy tin tức và xu hướng từ các nguồn RSS công khai, ghi ra data/news.json cho app đọc.

Chạy tự động trên GitHub Actions (.github/workflows/site.yml) theo lịch, hoặc chạy tay:
    python -I -B scripts/fetch_news.py            ghi data/news.json
    python -I -B scripts/fetch_news.py --probe    chỉ in mỗi nguồn lấy được mấy tin, không ghi tệp

Chỉ dùng thư viện chuẩn của Python. Mỗi tin chỉ giữ: tiêu đề, mô tả ngắn, đường dẫn tới bài gốc, tên nguồn, giờ đăng, ảnh nhỏ (nếu RSS có).
App không sao chép nội dung bài báo: người đọc bấm vào là sang trang gốc.

Thêm / bớt nguồn: sửa bảng FEEDS bên dưới. Một nguồn hỏng không làm hỏng cả lượt chạy; nếu MỌI nguồn của một mục đều hỏng
thì giữ lại tin cũ của mục đó từ lần chạy trước (để bảng tin không bao giờ trống).
"""
import concurrent.futures as cf
import datetime as dt
import email.utils
import gzip
import hashlib
import html
import json
import pathlib
import re
import sys
import threading
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "news.json"
UA = "Mozilla/5.0 (compatible; TinTucBot/1.0; RSS reader)"
TIMEOUT = 20
GLOCK = threading.Lock()


def gnews(q):
    return "https://news.google.com/rss/search?q=" + urllib.parse.quote(q) + "&hl=vi&gl=VN&ceid=VN:vi"


# board: "news" = Bảng tin, "trend" = Xu hướng.  max: số tin giữ lại.  days: tin cũ hơn số ngày này thì bỏ.
CATS = [
    {"id": "noibat", "board": "news", "name": "Nổi bật", "icon": "⭐", "max": 30, "days": 2},
    {"id": "thoisu", "board": "news", "name": "Thời sự", "icon": "🗞️", "max": 30, "days": 2},
    {"id": "thegioi", "board": "news", "name": "Thế giới", "icon": "🌍", "max": 30, "days": 2},
    {"id": "kinhdoanh", "board": "news", "name": "Kinh doanh · Tài chính", "icon": "💼", "max": 30, "days": 2},
    {"id": "congnghe", "board": "news", "name": "Công nghệ · AI", "icon": "🤖", "max": 30, "days": 3},
    {"id": "khoahoc", "board": "news", "name": "Khoa học", "icon": "🔬", "max": 24, "days": 5},
    {"id": "giaoduc", "board": "news", "name": "Giáo dục", "icon": "🎓", "max": 20, "days": 3},
    {"id": "suckhoe", "board": "news", "name": "Sức khỏe", "icon": "🩺", "max": 20, "days": 3},
    {"id": "hot", "board": "trend", "name": "Đang được tìm nhiều", "icon": "🔥", "max": 25, "days": 2},
    {"id": "showbiz", "board": "trend", "name": "Showbiz", "icon": "🎬", "max": 30, "days": 2},
    {"id": "tiktok", "board": "trend", "name": "TikTok · Mạng xã hội", "icon": "📱", "max": 24, "days": 4},
    {"id": "vtv", "board": "trend", "name": "Thời sự VTV", "icon": "📺", "max": 24, "days": 2},
    {"id": "thoitiet", "board": "trend", "name": "Thời tiết", "icon": "⛅", "max": 16, "days": 2},
    {"id": "congan", "board": "trend", "name": "Công an · Pháp luật", "icon": "🚓", "max": 30, "days": 2},
    {"id": "chinhtri", "board": "trend", "name": "Chính trị", "icon": "🏛️", "max": 24, "days": 3},
    {"id": "thethao", "board": "trend", "name": "Thể thao", "icon": "⚽", "max": 20, "days": 2},
    {"id": "cuoi", "board": "trend", "name": "Chuyện hài hước", "icon": "😄", "max": 24, "days": 30},
]

# (mục, tên nguồn, địa chỉ RSS). Tên nguồn None = lấy tên báo trong từng tin (Google News).
FEEDS = [
    ("noibat", "VnExpress", "https://vnexpress.net/rss/tin-noi-bat.rss"),
    ("noibat", "Tuổi Trẻ", "https://tuoitre.vn/rss/tin-moi-nhat.rss"),
    ("noibat", "Thanh Niên", "https://thanhnien.vn/rss/home.rss"),
    ("noibat", "Dân Trí", "https://dantri.com.vn/rss/home.rss"),
    ("noibat", None, "https://news.google.com/rss?hl=vi&gl=VN&ceid=VN:vi"),
    ("thoisu", "VnExpress", "https://vnexpress.net/rss/thoi-su.rss"),
    ("thoisu", "Tuổi Trẻ", "https://tuoitre.vn/rss/thoi-su.rss"),
    ("thoisu", "Thanh Niên", "https://thanhnien.vn/rss/thoi-su.rss"),
    ("thoisu", "VietNamNet", "https://vietnamnet.vn/thoi-su.rss"),
    ("thegioi", "VnExpress", "https://vnexpress.net/rss/the-gioi.rss"),
    ("thegioi", "Tuổi Trẻ", "https://tuoitre.vn/rss/the-gioi.rss"),
    ("thegioi", "Thanh Niên", "https://thanhnien.vn/rss/the-gioi.rss"),
    ("kinhdoanh", "VnExpress", "https://vnexpress.net/rss/kinh-doanh.rss"),
    ("kinhdoanh", "Tuổi Trẻ", "https://tuoitre.vn/rss/kinh-doanh.rss"),
    ("kinhdoanh", "CafeF", "https://cafef.vn/home.rss"),
    ("kinhdoanh", "VnEconomy", "https://vneconomy.vn/tai-chinh.rss"),
    ("congnghe", "VnExpress", "https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss"),
    ("congnghe", "VnExpress", "https://vnexpress.net/rss/so-hoa.rss"),
    ("congnghe", "Tuổi Trẻ", "https://tuoitre.vn/rss/nhip-song-so.rss"),
    ("congnghe", "GenK", "https://genk.vn/rss/home.rss"),
    ("congnghe", None, gnews("trí tuệ nhân tạo AI when:2d")),
    ("khoahoc", "VnExpress", "https://vnexpress.net/rss/khoa-hoc.rss"),
    ("khoahoc", "Tuổi Trẻ", "https://tuoitre.vn/rss/khoa-hoc.rss"),
    ("khoahoc", "Dân Trí", "https://dantri.com.vn/rss/khoa-hoc.rss"),
    ("giaoduc", "VnExpress", "https://vnexpress.net/rss/giao-duc.rss"),
    ("giaoduc", "Tuổi Trẻ", "https://tuoitre.vn/rss/giao-duc.rss"),
    ("suckhoe", "VnExpress", "https://vnexpress.net/rss/suc-khoe.rss"),
    ("suckhoe", "Tuổi Trẻ", "https://tuoitre.vn/rss/suc-khoe.rss"),
    ("hot", "Google Trends", "https://trends.google.com/trending/rss?geo=VN"),
    ("showbiz", "VnExpress", "https://vnexpress.net/rss/giai-tri.rss"),
    ("showbiz", "Tuổi Trẻ", "https://tuoitre.vn/rss/giai-tri.rss"),
    ("showbiz", "Thanh Niên", "https://thanhnien.vn/rss/giai-tri.rss"),
    ("showbiz", "Kênh14", "https://kenh14.vn/star.rss"),
    ("tiktok", None, gnews("TikTok when:3d")),
    ("tiktok", None, gnews("mạng xã hội xôn xao when:2d")),
    ("vtv", "VTV", "https://vtv.vn/rss/home.rss"),
    ("vtv", "VTV", "https://vtv.vn/rss/trong-nuoc.rss"),
    ("vtv", None, gnews("site:vtv.vn when:1d")),
    ("thoitiet", None, gnews("dự báo thời tiết when:1d")),
    ("thoitiet", None, gnews("bão OR áp thấp nhiệt đới OR không khí lạnh when:2d")),
    ("congan", "Công an Nhân dân", "https://cand.com.vn/rss/home.rss"),
    ("congan", "VnExpress", "https://vnexpress.net/rss/phap-luat.rss"),
    ("congan", "Tuổi Trẻ", "https://tuoitre.vn/rss/phap-luat.rss"),
    ("congan", None, gnews("Bộ Công an when:1d")),
    ("chinhtri", "VietNamNet", "https://vietnamnet.vn/chinh-tri.rss"),
    ("chinhtri", "Báo Chính phủ", "https://baochinhphu.vn/chinh-tri.rss"),
    ("chinhtri", "VOV", "https://vov.vn/rss/chinh-tri.rss"),
    ("chinhtri", None, gnews("Quốc hội OR Chính phủ OR Bộ Chính trị when:1d")),
    ("thethao", "VnExpress", "https://vnexpress.net/rss/the-thao.rss"),
    ("thethao", "Tuổi Trẻ", "https://tuoitre.vn/rss/the-thao.rss"),
    ("cuoi", "VnExpress", "https://vnexpress.net/rss/cuoi.rss"),
    ("cuoi", "Tuổi Trẻ Cười", "https://tuoitre.vn/rss/thu-gian.rss"),
    ("cuoi", None, gnews('"dở khóc dở cười" OR "cười ra nước mắt" OR "hài hước" when:7d')),
]

NS = {
    "media": "http://search.yahoo.com/mrss/",
    "ht": "https://trends.google.com/trending/rss",
    "atom": "http://www.w3.org/2005/Atom",
    "content": "http://purl.org/rss/1.0/modules/content/",
}
TAG = re.compile(r"<[^>]+>")
WS = re.compile(r"\s+")


def clean(s, limit=0):
    """Bỏ thẻ HTML, giải mã ký tự, gọn khoảng trắng, cắt ở ranh giới từ."""
    s = html.unescape(TAG.sub(" ", html.unescape(s or "")))
    s = WS.sub(" ", s).strip()
    if limit and len(s) > limit:
        s = s[:limit].rsplit(" ", 1)[0].rstrip(" ,.;:-") + "…"
    return s


def when(s):
    """Giờ đăng → mili giây (UTC). Không đọc được thì 0."""
    if not s:
        return 0
    s = s.strip()
    try:
        d = email.utils.parsedate_to_datetime(s)
    except Exception:  # noqa: BLE001
        try:
            d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        except Exception:  # noqa: BLE001
            return 0
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone(dt.timedelta(hours=7)))  # báo Việt Nam không ghi múi giờ: coi là giờ Việt Nam
    return int(d.timestamp() * 1000)


def safe_url(u):
    u = (u or "").strip()
    return u if re.match(r"https?://[^\s\"'<>]+$", u) else ""


def image(it, desc_raw):
    for path in ("media:content", "media:thumbnail", "ht:picture"):
        e = it.find(path, NS)
        if e is not None:
            u = e.get("url") or (e.text or "")
            if safe_url(u):
                return u.strip()
    e = it.find("enclosure")
    if e is not None and "image" in (e.get("type") or "image") and safe_url(e.get("url")):
        return e.get("url").strip()
    m = re.search(r"<img[^>]+src=[\"']([^\"']+)", html.unescape(desc_raw or ""))
    return safe_url(m.group(1)).replace("http://", "https://") if m and safe_url(m.group(1)) else ""


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml, text/xml, */*", "Accept-Language": "vi,en;q=0.8"})
    google = "google.com" in url
    for attempt in range(3):
        try:
            if google:  # Google giới hạn số yêu cầu dồn dập: gọi lần lượt, cách nhau một nhịp
                with GLOCK:
                    time.sleep(1.2)
                    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:  # noqa: S310
                        raw = r.read()
            else:
                with urllib.request.urlopen(req, timeout=TIMEOUT) as r:  # noqa: S310 (địa chỉ cố định trong bảng FEEDS)
                    raw = r.read()
            break
        except Exception as e:  # noqa: BLE001
            code = getattr(e, "code", 0)
            if attempt == 2 or code in (401, 403, 404, 410):
                raise
            time.sleep(6 if code == 429 else 2)
    if raw[:2] == b"\x1f\x8b":  # máy chủ trả dạng nén dù không được yêu cầu (cand.com.vn)
        raw = gzip.decompress(raw)
    i = raw.find(b"<")  # bỏ BOM / ký tự rác trước thẻ đầu tiên
    return raw[i:] if i > 0 else raw


def parse(cat, src, url):
    raw = fetch(url)
    root = ET.fromstring(raw)
    items = []
    is_trend = "trends.google" in url
    for it in root.iter("item"):
        title = clean(it.findtext("title"))
        link = safe_url(it.findtext("link"))
        desc_raw = it.findtext("description") or ""
        source = src
        if is_trend:
            # Google Trends: tiêu đề là từ khóa; mô tả lấy từ các bài báo đi kèm.
            news = it.findall("ht:news_item", NS)
            traffic = clean(it.findtext("ht:approx_traffic", namespaces=NS))
            heads = [clean(n.findtext("ht:news_item_title", namespaces=NS)) for n in news]
            first = safe_url(news[0].findtext("ht:news_item_url", namespaces=NS)) if news else ""
            desc = (f"{traffic} lượt tìm. " if traffic else "") + " · ".join(h for h in heads[:2] if h)
            link = first or "https://www.google.com/search?q=" + urllib.parse.quote(title)
            img = image(it, "")
            desc = clean(desc, 240)
        else:
            if src is None:  # Google News: «Tiêu đề - Tên báo», mô tả chỉ lặp lại tiêu đề
                source = clean(it.findtext("source")) or "Google News"
                if title.endswith(" - " + source):
                    title = title[: -len(source) - 3].strip()
                desc = ""
            else:
                desc = re.sub(r"^(VTV\.vn|TTO|\(Dân trí\)|\(NLĐO\))\s*[-–:]\s*", "", clean(desc_raw, 260))
                if desc == title:
                    desc = ""
            img = image(it, desc_raw)
        if not title or not link:
            continue
        ts = when(it.findtext("pubDate") or it.findtext("{http://purl.org/dc/elements/1.1/}date"))
        items.append({
            "id": hashlib.sha1(link.encode()).hexdigest()[:12],
            "cat": cat, "src": source, "t": title[:200], "d": desc, "u": link, "ts": ts, **({"img": img} if img else {}),
        })
    return items


def norm(t):
    return re.sub(r"[\W_]+", "", t.lower())[:60]


def main():
    probe = "--probe" in sys.argv
    now = int(dt.datetime.now(dt.timezone.utc).timestamp() * 1000)
    old = {}
    try:
        old = json.loads(OUT.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        pass
    got, status = {}, []
    with cf.ThreadPoolExecutor(max_workers=12) as ex:
        futs = {ex.submit(parse, c, s, u): (c, s, u) for c, s, u in FEEDS}
        for f in cf.as_completed(futs):
            c, s, u = futs[f]
            try:
                items = f.result()
                got.setdefault(c, []).append((FEEDS.index((c, s, u)), items))
                status.append({"cat": c, "src": s or "Google News", "url": u, "n": len(items)})
            except Exception as e:  # noqa: BLE001
                status.append({"cat": c, "src": s or "Google News", "url": u, "n": 0, "err": f"{type(e).__name__}: {e}"[:160]})
    status.sort(key=lambda x: [f[2] for f in FEEDS].index(x["url"]))
    if probe:
        for s in status:
            print(f"{s['n']:>4}  {s['cat']:<10} {s['src']:<18} {s['url'][:90]}  {s.get('err', '')}")
        return 0

    out, seen_url = [], set()
    for cat in CATS:
        cid = cat["id"]
        lists = [items for _, items in sorted(got.get(cid, []), key=lambda x: x[0])]
        cutoff = now - cat["days"] * 86400000
        merged, seen_title = [], set()
        # Xen kẽ các nguồn (mỗi nguồn một tin lần lượt) để không báo nào chiếm hết mục.
        for lst in lists:
            lst[:] = [x for x in lst if not x["ts"] or cutoff <= x["ts"] <= now + 3600000]
            if cid != "hot":
                lst.sort(key=lambda x: -x["ts"])
        i = 0
        while len(merged) < cat["max"] and any(i < len(lst) for lst in lists):
            for lst in lists:
                if i < len(lst):
                    x = lst[i]
                    k = norm(x["t"])
                    if x["u"] in seen_url or k in seen_title:
                        continue
                    seen_url.add(x["u"])
                    seen_title.add(k)
                    merged.append(x)
            i += 1
        merged = merged[: cat["max"]]
        if not merged:  # mọi nguồn của mục này hỏng: giữ tin cũ
            merged = [x for x in old.get("items", []) if x.get("cat") == cid][: cat["max"]]
            for x in merged:
                seen_url.add(x["u"])
        if cid != "hot":  # mới trước; trong cùng khung 3 giờ giữ thứ tự xen kẽ nguồn (nguồn có mô tả đứng trước)
            merged.sort(key=lambda x: -(x["ts"] // 10800000))
        out.extend(merged)

    doc = {
        "at": now,
        "cats": [{k: c[k] for k in ("id", "board", "name", "icon")} for c in CATS],
        "items": out,
        "feeds": [{k: v for k, v in s.items() if k != "url"} for s in status],
    }
    total_ok = sum(1 for s in status if s["n"])
    if not out or total_ok == 0:
        print("Không lấy được tin nào: giữ nguyên tệp cũ.")
        return 0 if old else 1
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Đã ghi {len(out)} tin từ {total_ok}/{len(status)} nguồn → {OUT.relative_to(ROOT)}")
    for s in status:
        if not s["n"]:
            print("  ⚠ nguồn không có tin:", s["cat"], s["src"], s.get("err", ""))
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
