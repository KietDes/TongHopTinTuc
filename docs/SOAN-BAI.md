# Quy chuẩn soạn bài học (dành cho người hoặc AI viết thêm bài)

App «Tri Thức 50′» có 13 lĩnh vực, mỗi lĩnh vực một tệp `data/lessons/<mã>.json` (một mảng bài học). Sau khi viết hoặc sửa, chạy:

```
python -I -B scripts/validate_lessons.py data/lessons/<mã>.json
```

Chỉ được coi là xong khi lệnh in `✓`.

## Người học và giọng văn

- Người học: người Việt trưởng thành, có học vấn đại học, đang làm việc, muốn **bổ túc kiến thức nền** để tư duy và ra quyết định tốt hơn. Họ KHÔNG cần định nghĩa nhập môn kiểu sách giáo khoa.
- Mỗi bài mở bằng **một vấn đề ít người nghĩ đến** (một nghịch lý, một ngộ nhận phổ biến, một câu hỏi "vì sao lại thế"), rồi đưa ra lập luận phù hợp nhất với bằng chứng khoa học hiện có.
- **Không quan điểm cá nhân.** Mọi nhận định phải quy về nguồn: «Theo…», «Nghiên cứu của… (năm) cho thấy…». Chỗ nào giới khoa học còn tranh luận, hoặc kết quả không lặp lại được, phải nói rõ là còn tranh luận và nêu cả hai phía.
- Viết tiếng Việt tự nhiên, câu ngắn vừa phải, thuật ngữ nước ngoài lần đầu xuất hiện thì kèm nguyên gốc trong ngoặc. Không dùng biệt ngữ khi có từ thường.
- Không chép nguyên văn tài liệu có bản quyền; trích dẫn nguyên văn tối đa một câu ngắn.

## Nguồn dẫn (quan trọng nhất)

- Chỉ dẫn nguồn **có thật và kiểm chứng được**: bài báo khoa học có bình duyệt, sách của nhà xuất bản học thuật, văn bản pháp luật, tiêu chuẩn (NIST, ISO…), báo cáo của tổ chức có uy tín (OECD, IMF, WB, WHO, Tổng cục Thống kê…), kinh điển gốc (ghi rõ thiên, chương, bài kệ).
- Trích dẫn ghi đủ: tác giả, năm, tên công trình, nơi công bố. Không chắc một chi tiết (năm, số trang, con số) thì **tra cứu trên web để xác minh**; không xác minh được thì bỏ chi tiết đó hoặc diễn đạt định tính. Tuyệt đối không bịa nguồn, không bịa con số.
- Đường dẫn `u` là tùy chọn, chỉ ghi khi chắc chắn nó tồn tại và ổn định (doi.org, arxiv.org, trang chính thức của cơ quan ban hành). Phải bắt đầu bằng `https://`.
- Trong thân bài, đánh dấu chỗ dựa vào nguồn bằng `[1]`, `[2]`… theo thứ tự trong `src`.
- Số liệu luôn kèm năm của số liệu. Luật, thuế suất, ngưỡng: ghi rõ số hiệu văn bản và thời điểm hiệu lực.

## Định dạng một bài

```json
{
  "id": "ai-01",
  "dom": "ai",
  "title": "Tên bài, tối đa 90 ký tự",
  "q": "Câu hỏi lớn của bài: 1–2 câu, gợi tò mò, chưa lộ đáp án.",
  "lv": 2,
  "secs": [
    { "h": "Vấn đề", "p": ["Đoạn 1…", "Đoạn 2…"] },
    { "h": "Lập luận và bằng chứng", "p": ["… [1]", "… [2]"] },
    { "h": "Phản biện và giới hạn", "p": ["…"] },
    { "h": "Vận dụng", "p": ["…"] }
  ],
  "keys": ["3–5 ý chốt, mỗi ý một câu trọn vẹn"],
  "terms": [{ "t": "Thuật ngữ (nguyên gốc)", "d": "Định nghĩa một câu" }],
  "src": [{ "c": "Tác giả (năm). Tên công trình. Nơi công bố.", "u": "https://doi.org/…" }],
  "quiz": [
    { "q": "Câu hỏi", "o": ["Lựa chọn 1", "Lựa chọn 2", "Lựa chọn 3", "Lựa chọn 4"], "a": 0, "why": "Vì sao đáp án đúng, và vì sao lựa chọn hay bị chọn nhầm lại sai." }
  ],
  "think": { "q": "Câu hỏi tự luận gắn với đời sống hoặc công việc của người học", "pts": ["Ý 1 một câu trả lời tốt cần có", "Ý 2", "Ý 3"] }
}
```

Quy tắc từng trường:

- `id`: `<mã lĩnh vực>-NN` (hai chữ số, tăng dần). `dom`: mã lĩnh vực. `lv`: độ khó 1 (dễ vào) – 3 (cần suy nghĩ nhiều); xếp bài từ dễ đến khó.
- `secs`: 4–6 phần, tổng **650–950 từ** (đọc kỹ 5–6 phút). Tên phần đặt theo nội dung, nhưng luôn phải có: nêu vấn đề, lập luận kèm bằng chứng, **phản biện hoặc giới hạn của bằng chứng**, và vận dụng thực tế. Trong đoạn văn chỉ dùng `**chữ đậm**` cho ý then chốt (ít thôi) và `[n]` cho chú thích nguồn. Không dùng markdown khác, không HTML.
- `keys`: 3–5 ý chốt người học phải nhớ được sau một tuần.
- `terms`: 3–6 thuật ngữ.
- `src`: 3–6 nguồn.
- `quiz`: đúng 6 câu, 4 lựa chọn, `a` là vị trí (0–3) của đáp án đúng. Câu hỏi kiểm tra **hiểu và vận dụng** (tình huống, suy luận, phân biệt hai khái niệm dễ lẫn), không hỏi vặt kiểu năm sinh, tên người. Các lựa chọn sai phải hợp lý với người chưa hiểu bài. Các lựa chọn dài xấp xỉ nhau. Không dùng «tất cả các ý trên», «cả A và B» (app xáo thứ tự lựa chọn). `why`: 1–3 câu.
- `think`: một câu hỏi tự luận buộc người học nối kiến thức với việc của chính họ; `pts` là 3–5 ý mà một câu trả lời tốt cần có (app dùng để người học tự chấm hoặc cho AI chấm).

## 13 lĩnh vực

| Mã | Lĩnh vực | Phạm vi |
|---|---|---|
| `cn` | Công nghệ | Hạ tầng số, bán dẫn, mạng, phần mềm, dữ liệu, năng lượng cho tính toán, quy luật phát triển công nghệ |
| `ai` | Trí tuệ nhân tạo | Mô hình ngôn ngữ lớn hoạt động thế nào, giới hạn, đánh giá, an toàn, tác động kinh tế và lao động |
| `tt` | Truyền thông | Lý thuyết truyền thông, thuật toán phân phối tin, tin giả, dư luận, báo chí, khủng hoảng truyền thông |
| `mk` | Marketing | Khoa học tăng trưởng thương hiệu, hành vi người tiêu dùng, định giá, đo lường hiệu quả |
| `tc` | Tài chính | Tiền tệ, lãi suất, lạm phát, ngân hàng, tài chính cá nhân và doanh nghiệp, rủi ro |
| `kd` | Kinh doanh | Chiến lược, mô hình kinh doanh, vận hành, tổ chức, ra quyết định quản trị |
| `dt` | Đầu tư | Lý thuyết danh mục, định giá, hành vi nhà đầu tư, chi phí, rủi ro và xác suất |
| `thue` | Thuế | Hệ thống thuế Việt Nam (TNCN, GTGT, TNDN, hộ kinh doanh, quản lý thuế) và nguyên lý thuế |
| `tl` | Tâm lý học và minh triết phương Đông | Tâm lý học hiện đại đối chiếu với tư tưởng Phật giáo, Đạo gia, Nho gia |
| `gt` | Giao tiếp | Thuyết phục, lắng nghe, đàm phán, phản hồi, giao tiếp trong xung đột và trong tổ chức |
| `at` | An toàn thông tin | Mật khẩu và xác thực, lừa đảo trực tuyến, mã hóa, quyền riêng tư, an toàn cho cá nhân và tổ chức nhỏ |
| `vh` | Văn hóa | Văn hóa Việt Nam và so sánh liên văn hóa, nhân học, ngôn ngữ, bản sắc, biến đổi văn hóa |
| `lt` | Lượng tử và nguyên tử | Cấu trúc nguyên tử, cơ học lượng tử, hạt nhân, công nghệ lượng tử (máy tính, cảm biến, mật mã) |

## Bổ sung từ v2

- **Thứ tự trong tệp là thứ tự học**: bài nền đứng trước, bài nâng cao đứng sau. Thêm bài thì chèn vào đúng chỗ; không đổi `id` bài cũ.
- **`vid` (tùy chọn)**: `{"id": "<11 ký tự YouTube>", "t": "tiêu đề", "ch": "tên kênh", "lang": "vi" | "en"}`. Chỉ lấy kênh đáng tin, 4–25 phút, đã kiểm bằng oembed (trả 200). Lấy `t` và `ch` từ chính oembed. Không có video đạt thì bỏ trống.
- **Sơ đồ**: sau khi thêm bài, ghi `id` bài vào `ls` của ý con phù hợp trong `data/maps/<lĩnh vực>.json`.
- **Con số**: chỉ ghi khi đã thấy trong nguồn mở được lúc soạn; không thì viết định tính.

## Phần dễ hiểu và vận dụng (v4, bài mới nên có đủ)
- `core`: cô đọng cả bài, 1–2 câu, tối đa 40 từ.
- `ex`: `{t, p[], map[]}`: một câu chuyện đời thường 90–160 từ mà em lớp 5 hiểu, đúng cơ chế của bài; `map` 2–4 cặp `[chi tiết trong chuyện, khái niệm trong bài]`, vế phải không trùng nhau (dùng cho trò ghép cặp).
- `use`: 3 tình huống `{w, d}` ở 3 lĩnh vực khác nhau, mỗi mục 25–55 từ, bắt đầu bằng hành động.
