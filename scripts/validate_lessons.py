#!/usr/bin/env python3
"""Kiểm tra các tệp bài học trong data/lessons/*.json đúng định dạng (xem docs/SOAN-BAI.md).

Dùng:  python -I -B scripts/validate_lessons.py            (kiểm tra mọi tệp)
       python -I -B scripts/validate_lessons.py data/lessons/ai.json
Thoát mã 0 nếu mọi tệp đạt, 1 nếu có lỗi.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOMS = ["cn", "ai", "tt", "mk", "tc", "kd", "dt", "thue", "tl", "gt", "at", "vh", "lt"]


def words(s):
    return len(re.findall(r"\S+", s))


def check(path):
    errs = []
    dom = path.stem
    if dom not in DOMS:
        return [f"tên tệp phải là một trong {DOMS}"]
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        return [f"JSON hỏng: {e}"]
    if not isinstance(data, list) or not data:
        return ["tệp phải là một mảng bài học"]
    seen = set()
    for i, L in enumerate(data):
        if not isinstance(L, dict):
            errs.append(f"bài {i + 1}: phải là một đối tượng")
            continue
        tag = f"bài {i + 1} ({L.get('id', '?')})"

        def e(m, tag=tag):
            errs.append(f"{tag}: {m}")

        if not re.fullmatch(rf"{dom}-\d\d", str(L.get("id", ""))):
            e(f"id phải có dạng {dom}-NN")
        if L.get("id") in seen:
            e("id trùng")
        seen.add(L.get("id"))
        if L.get("dom") != dom:
            e(f"dom phải là '{dom}'")
        for k in ("title", "q"):
            if not isinstance(L.get(k), str) or len(L[k].strip()) < 8:
                e(f"thiếu {k}")
        if len(str(L.get("title", ""))) > 90:
            e("title dài quá 90 ký tự")
        if L.get("lv") not in (1, 2, 3):
            e("lv phải là 1, 2 hoặc 3")
        secs = L.get("secs")
        body = 0
        if not isinstance(secs, list) or len(secs) < 4:
            e("cần ít nhất 4 phần trong secs")
            secs = []
        for s in secs:
            if not isinstance(s, dict) or not isinstance(s.get("h"), str) or not isinstance(s.get("p"), list) or not s["p"]:
                e("mỗi phần cần h (tiêu đề) và p (mảng đoạn văn)")
                continue
            for p in s["p"]:
                if not isinstance(p, str):
                    e("đoạn văn phải là chuỗi")
                else:
                    body += words(p)
        if body < 550:
            e(f"thân bài mới {body} từ, cần từ 550 trở lên")
        if body > 1300:
            e(f"thân bài {body} từ, dài quá 1300")
        keys = L.get("keys")
        if not isinstance(keys, list) or not 3 <= len(keys) <= 5 or not all(isinstance(k, str) for k in keys):
            e("keys cần 3–5 ý chốt")
        terms = L.get("terms")
        if not isinstance(terms, list) or len(terms) < 3 or not all(isinstance(t, dict) and t.get("t") and t.get("d") for t in terms):
            e("terms cần ít nhất 3 mục {t, d}")
        src = L.get("src")
        if not isinstance(src, list) or len(src) < 3:
            e("src cần ít nhất 3 nguồn")
        else:
            for s in src:
                if not isinstance(s, dict) or not isinstance(s.get("c"), str) or len(s["c"]) < 15:
                    e("mỗi nguồn cần c (trích dẫn đầy đủ)")
                elif "u" in s and not re.match(r"https://", str(s["u"])):
                    e(f"đường dẫn nguồn phải bắt đầu bằng https://: {s.get('u')}")
            n = len(src)
            for s in secs:
                for p in (s.get("p") or []) if isinstance(s, dict) else []:
                    for m in re.findall(r"\[(\d+)\]", p if isinstance(p, str) else ""):
                        if not 1 <= int(m) <= n:
                            e(f"chú thích [{m}] không có trong src")
        quiz = L.get("quiz")
        if not isinstance(quiz, list) or len(quiz) != 6:
            e("quiz cần đúng 6 câu")
        else:
            for j, q in enumerate(quiz):
                if not isinstance(q, dict) or not isinstance(q.get("q"), str) or not isinstance(q.get("o"), list) or len(q["o"]) != 4:
                    e(f"câu {j + 1}: cần q và đúng 4 lựa chọn o")
                    continue
                if q.get("a") not in (0, 1, 2, 3):
                    e(f"câu {j + 1}: a phải là 0–3")
                if not isinstance(q.get("why"), str) or len(q["why"]) < 20:
                    e(f"câu {j + 1}: thiếu lời giải thích why")
                if len(set(map(str, q["o"]))) != 4:
                    e(f"câu {j + 1}: lựa chọn bị trùng")
                if any(re.search(r"tất cả|cả ba|cả hai|cả a|không có đáp án|các ý trên", str(o), re.I) for o in q["o"]):
                    e(f"câu {j + 1}: không dùng lựa chọn kiểu 'tất cả các ý trên' (app xáo thứ tự lựa chọn)")
            # Mẹo đoán: nếu đáp án đúng thường là lựa chọn dài nhất thì người học đoán được mà không cần hiểu.
            good = [q for q in quiz if isinstance(q, dict) and isinstance(q.get("o"), list) and len(q["o"]) == 4 and q.get("a") in (0, 1, 2, 3)]
            longest = sum(1 for q in good if all(len(str(q["o"][q["a"]])) > len(str(o)) for k, o in enumerate(q["o"]) if k != q["a"]))
            if longest > 3:
                e(f"đáp án đúng là lựa chọn dài nhất ở {longest}/6 câu: viết các lựa chọn sai dài và chi tiết ngang đáp án đúng (tối đa 3/6)")
            for j, q in enumerate(good):
                ls = sorted(len(str(o)) for k, o in enumerate(q["o"]) if k != q["a"])
                if len(str(q["o"][q["a"]])) > 1.6 * ls[1] + 12:
                    e(f"câu {j + 1}: đáp án đúng dài hơn hẳn các lựa chọn khác")
        th = L.get("think")
        if not isinstance(th, dict) or not isinstance(th.get("q"), str) or not isinstance(th.get("pts"), list) or len(th["pts"]) < 3:
            e("think cần q và ít nhất 3 ý trong pts")
    return errs


def main():
    files = [pathlib.Path(a) for a in sys.argv[1:]] or sorted((ROOT / "data" / "lessons").glob("*.json"))
    bad = 0
    total = 0
    for f in files:
        errs = check(f)
        try:
            n = len(json.loads(f.read_text(encoding="utf-8")))
        except Exception:  # noqa: BLE001
            n = 0
        total += n
        if errs:
            bad += 1
            print(f"✗ {f.name}: {len(errs)} lỗi")
            for x in errs:
                print("   -", x)
        else:
            print(f"✓ {f.name}: {n} bài")
    print(f"Tổng: {total} bài trong {len(files)} tệp, {bad} tệp lỗi")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
