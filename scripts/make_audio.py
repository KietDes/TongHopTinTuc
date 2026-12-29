#!/usr/bin/env python3
"""Làm giọng đọc tiếng Việt (mp3) cho bài học và bản tin bằng Piper (mạng nơ-ron, mã nguồn mở, chạy ngay trên máy GitHub, không cần khóa, không tốn phí).

Dùng (trong GitHub Actions):
  python scripts/make_audio.py lessons --out audio --model voice/vi.onnx --budget 3000
  python scripts/make_audio.py news    --out audio --model voice/vi.onnx --budget 240
  python scripts/make_audio.py index   --out audio            (chỉ ghi lại audio/index.json từ các tệp đang có)

Tên tệp có mã băm của lời đọc: lời không đổi thì không làm lại; lời đổi thì tệp cũ tự bị xóa.
Hết --budget giây thì dừng, phần còn lại để lần chạy sau. App thiếu tệp nào thì dùng giọng của máy cho tệp đó.
Giọng: vi_VN-vais1000-medium (dữ liệu VAIS-1000, giấy phép CC BY 4.0).
"""
import argparse
import hashlib
import json
import multiprocessing as mp
import pathlib
import re
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
STYLE = "v1|0.667|0.6"  # đổi cách đọc thì đổi chuỗi này để làm lại toàn bộ
KBPS = 32
ORDER = ["đầu tiên", "tiếp theo", "tin thứ ba", "tin thứ tư", "tin thứ năm", "tin thứ sáu"]


def clean(t):
    t = re.sub(r"\*\*|\[\d+\]", "", str(t or ""))
    t = re.sub(r"https?://\S+", "", t)
    t = t.replace("«", '"').replace("»", '"').replace("→", ", ").replace("≈", "khoảng ").replace("≥", "từ ").replace("%", " phần trăm")
    t = re.sub(r"(\d)\s*[–-]\s*(\d)", r"\1 đến \2", t)
    t = re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF]", "", t)
    return re.sub(r"\s+", " ", t).strip()


def stop(t):
    t = clean(t)
    return t if not t or t[-1] in ".?!…" else t + "."


def lesson_parts(L):
    """Phải khớp với lessonParts trong js/voice.js (giọng của máy đọc cùng nội dung)."""
    out = [L["title"], L.get("q")]
    ex = L.get("ex") or {}
    if ex.get("p"):
        out += ["Ví dụ dễ hiểu. " + ex.get("t", ""), *ex["p"]]
    for s in L["secs"]:
        out += [s["h"], *s["p"]]
    if L.get("core"):
        out += ["Tóm lại. " + L["core"]]
    return [stop(x) for x in out if x]


def brief_parts(cat, items, limit=100):
    """Điểm tin khoảng 30 giây: các tin đầu mục, tối đa `limit` tiếng."""
    out, n, k = [f"Điểm tin {clean(cat['name'])}."], 6, 0
    for it in items:
        if k >= 5:
            break
        head = f"{ORDER[k].capitalize()}: {stop(it['t'])}"
        w = len(head.split())
        if n + w > limit:
            continue
        n += w
        k += 1
        first = re.split(r"(?<=[.!?])\s", clean(it.get("d")))[0]
        if first and cat["id"] != "hot" and n + len(first.split()) + 14 * max(0, 3 - k) <= limit:
            head += " " + stop(first)
            n += len(first.split())
        out.append(head)
    return out


def name(key, parts):
    return f"{key}-{hashlib.sha1((STYLE + '|'.join(parts)).encode()).hexdigest()[:10]}.mp3"


_voice = None


def init(model):
    global _voice
    from piper_tts import PiperVoice
    _voice = PiperVoice.load(model)


def make(job):
    path, parts, deadline = job
    if time.time() > deadline:
        return None
    try:
        import lameenc
        from piper_tts import SynthesisConfig
        cfg = SynthesisConfig(noise_scale=0.667, noise_w_scale=0.6)
        pcm, rate = bytearray(), 22050
        for part in parts:
            for ch in _voice.synthesize(part, syn_config=cfg):
                rate = ch.sample_rate
                pcm += ch.audio_int16_bytes + bytes(2 * int(rate * 0.28))  # nghỉ giữa câu
            pcm += bytes(2 * int(rate * 0.35))  # nghỉ thêm giữa đoạn
        enc = lameenc.Encoder()
        enc.set_bit_rate(KBPS)
        enc.set_in_sample_rate(rate)
        enc.set_channels(1)
        enc.set_quality(5)
        data = enc.encode(bytes(pcm)) + enc.flush()
        tmp = pathlib.Path(str(path) + ".tmp")
        tmp.write_bytes(bytes(data))
        tmp.replace(path)
        return len(pcm) / 2 / rate
    except Exception as e:  # noqa: BLE001
        print(f"::warning::{pathlib.Path(path).name}: {e}")
        return None


def run(want, folder, a):
    folder.mkdir(parents=True, exist_ok=True)
    keep = {n for n, _ in want}
    for f in folder.iterdir():
        if f.name not in keep:
            f.unlink()
    jobs = [(str(folder / n), p, time.time() + a.budget) for n, p in want if not (folder / n).exists()]
    print(f"{folder.name}: cần {len(want)}, đã có {len(want) - len(jobs)}, làm mới {len(jobs)}")
    if not jobs:
        return
    t0 = time.time()
    with mp.Pool(mp.cpu_count(), init, (a.model,)) as pool:
        secs = [s for s in pool.imap_unordered(make, jobs) if s]
    print(f"{folder.name}: xong {len(secs)}/{len(jobs)} tệp, {sum(secs) / 60:.0f} phút tiếng, mất {time.time() - t0:.0f} giây")


def lessons():
    byord = []
    for f in sorted((ROOT / "data" / "lessons").glob("*.json")):
        for i, L in enumerate(json.loads(f.read_text(encoding="utf-8"))):
            p = lesson_parts(L)
            byord.append((i, L["id"], name(L["id"], p), p))
    return sorted(byord, key=lambda x: (x[0], x[1]))  # bài nền làm trước


def news():
    d = json.loads((ROOT / "data" / "news.json").read_text(encoding="utf-8"))
    out = []
    for c in d["cats"]:
        items = [x for x in d["items"] if x["cat"] == c["id"]]
        if items:
            p = brief_parts(c, items)
            out.append(("c", c["id"], name("c-" + c["id"], p), p))
    for x in d["items"]:
        p = [stop(x["t"])] + ([stop(x["d"])] if x.get("d") else [])
        out.append(("i", x["id"], name(re.sub(r"\W", "", x["id"]), p), p))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["lessons", "news", "index"])
    ap.add_argument("--out", default="audio")
    ap.add_argument("--model", default="")
    ap.add_argument("--budget", type=int, default=240)
    a = ap.parse_args()
    out = pathlib.Path(a.out)
    if a.what == "lessons":
        run([(n, p) for _, _, n, p in lessons()], out / "l", a)
    if a.what == "news":
        run([(n, p) for _, _, n, p in news()], out / "n", a)
    idx = {"l": {i: n for _, i, n, _ in lessons() if (out / "l" / n).exists()}, "c": {}, "i": {}}
    for k, i, n, p in news():
        if (out / "n" / n).exists():
            idx[k][i] = [n, p] if k == "c" else n
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("index:", {k: len(v) for k, v in idx.items()})


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
