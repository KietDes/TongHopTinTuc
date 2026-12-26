# HANDOFF · bàn giao nhanh cho phiên làm việc sau

Đọc [BRAIN.md](BRAIN.md) trước. Tệp này chỉ ghi trạng thái hiện tại và việc còn mở.

## Trạng thái (2026-12-26)

- Mã v1 đã ở trên `main`. **GitHub Pages CHƯA bật** (lúc kết thúc phiên 1): quy trình `site.yml` chạy xanh tới bước lấy tin rồi dừng ở `configure-pages`. Cách bật: kho → Settings → Pages → Source chọn «GitHub Actions», rồi tab Actions → «Lay tin va phat trang» → Run workflow. Sau đó trang ở https://kietdes.github.io/TongHopTinTuc/
- Kho: `KietDes/TongHopTinTuc`, nhánh `main`. GitHub Pages lấy nguồn từ **GitHub Actions** (quy trình `site.yml`).
- 91 bài học, 13 lĩnh vực, mọi tệp qua `validate_lessons.py`.
- Bảng tin tự chạy theo lịch 4 lần mỗi ngày.

## Chưa kiểm được với dịch vụ thật

| Phần | Vì sao | Cách kiểm |
|---|---|---|
| Đồng bộ GitHub | cần token của người dùng (không bao giờ dán token vào khung chat) | Trong app: ☁️ → «Dùng kết nối sẵn có» hoặc dán link kết nối; xem tệp `trithuc.json` xuất hiện trong kho dữ liệu |
| AI (hỏi đáp, chấm tự luận, soạn bài) | cần khóa AI của người dùng | ⚙️ → AI → thêm khóa, hoặc «Dùng khóa của app Tiếng Trung» |
| Nhắc học qua mail | cần token có quyền Workflows | ☁️ → Bật nhắc học qua mail |

## Việc nên làm tiếp (theo thứ tự giá trị)

1. Thêm bài: mỗi lĩnh vực mới có 7 bài (đủ khoảng 30 ngày). Soạn thêm theo `docs/SOAN-BAI.md`, ưu tiên lĩnh vực người dùng học nhiều.
2. Đối chiếu lại con số trong bài với toàn văn nguồn (xem mục 13 của BRAIN). Ưu tiên lĩnh vực `thue` vì luật đổi nhanh.
3. Theo dõi tab Actions vài ngày đầu: nguồn RSS nào hay hỏng thì thay trong `scripts/fetch_news.py`.

## Lưu ý không được quên

- Không ghi mã khóa 4 số vào bất kỳ đâu.
- Sửa bất kỳ tệp nào người dùng tải về (js, css, bài học) đều phải tăng `?v=N` trong `index.html`.
- Không đụng tới thư mục `..\TIẾNG TRUNG` (app khác, kho khác).
- Mọi tệp của dự án nằm trong thư mục dự án; chạy Python với `-I -B`.
