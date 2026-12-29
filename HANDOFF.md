# HANDOFF · bàn giao nhanh cho phiên làm việc sau

Đọc [BRAIN.md](BRAIN.md) trước. Tệp này chỉ ghi trạng thái hiện tại và việc còn mở.

## Trạng thái (2026-12-29)

- Phiên bản đang phát: **v4** tại https://kietdes.github.io/TongHopTinTuc/ (Pages đã bật, nguồn «GitHub Actions», 2026-12-26).
- Kho: `KietDes/TongHopTinTuc`, nhánh `main`. GitHub Pages lấy nguồn từ **GitHub Actions** (quy trình `site.yml`).
- 130 bài học (13 lĩnh vực × 10), 120 bài có video, 13 sơ đồ hệ thống; mọi tệp qua `validate_lessons.py`.
- Người học đã bật đồng bộ; ghi chú lỗi nằm ở `trithuc.json` trong kho dữ liệu. 6 ghi chú đầu đã sửa ở v2.
- Bảng tin tự chạy theo lịch 4 lần mỗi ngày.
- Giọng đọc mp3 do quy trình «Lam giong doc bai hoc» làm, nằm trong bộ nhớ đệm của Actions (xem BRAIN, phiên 4).
- Khi trong ghi chú có mục «TỔNG HỢP 7 KHẢO SÁT»: đọc và chỉnh bài học theo đó.

## Chưa kiểm được với dịch vụ thật

| Phần | Vì sao | Cách kiểm |
|---|---|---|
| Đồng bộ GitHub | cần token của người dùng (không bao giờ dán token vào khung chat) | Trong app: ☁️ → «Dùng kết nối sẵn có» hoặc dán link kết nối; xem tệp `trithuc.json` xuất hiện trong kho dữ liệu |
| AI (hỏi đáp, chấm tự luận, soạn bài) | cần khóa AI của người dùng | ⚙️ → AI → thêm khóa, hoặc «Dùng khóa của app Tiếng Trung» |
| Nhắc học qua mail | cần token có quyền Workflows | ☁️ → Bật nhắc học qua mail |

## Việc nên làm tiếp (theo thứ tự giá trị)

1. Thêm bài vào các ý `ls: []` trong `data/maps/*.json` (đó là danh sách chủ đề còn thiếu của từng lĩnh vực). Soạn thêm theo `docs/SOAN-BAI.md`, ưu tiên lĩnh vực người dùng học nhiều.
2. Đối chiếu lại con số trong bài với toàn văn nguồn (xem mục 13 của BRAIN). Ưu tiên lĩnh vực `thue` vì luật đổi nhanh.
3. Theo dõi tab Actions vài ngày đầu: nguồn RSS nào hay hỏng thì thay trong `scripts/fetch_news.py`.

## Lưu ý không được quên

- Không ghi mã khóa 4 số vào bất kỳ đâu.
- Sửa bất kỳ tệp nào người dùng tải về (js, css, bài học) đều phải tăng `?v=N` trong `index.html`.
- Không đụng tới thư mục `..\TIẾNG TRUNG` (app khác, kho khác).
- Mọi tệp của dự án nằm trong thư mục dự án; chạy Python với `-I -B`.
