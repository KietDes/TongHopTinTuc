# Tri Thức 50′

Mỗi ngày 50 phút bổ túc kiến thức nền, kèm bảng tin và xu hướng trong ngày.

**Mở app:** https://kietdes.github.io/TongHopTinTuc/

## Có gì trong app

- **Buổi học 50 phút** gồm 6 phần cố định: ôn lại, ba bài mới thuộc ba lĩnh vực khác nhau, một câu tự luận, chốt bài. Dừng giữa chừng thì lần sau học tiếp đúng chỗ.
- **130 bài, 13 lĩnh vực**, sắp từ nền đến nâng cao, mỗi lĩnh vực có sơ đồ hệ thống; phần lớn bài có video và nút nghe đọc ngay trong bài. Chủ đề: công nghệ, AI, truyền thông, marketing, tài chính, kinh doanh, đầu tư, thuế, tâm lý học (Phật, Đạo, Nho), giao tiếp, an toàn thông tin, văn hóa, lượng tử và nguyên tử. Mỗi bài mở bằng một vấn đề ít người nghĩ tới, có lập luận, phản biện, nguồn dẫn.
- **Ôn ngắt quãng (FSRS)**: mỗi câu hỏi quay lại đúng lúc sắp quên.
- **Bảng tin** và **Xu hướng**: tin nổi bật từ các báo lớn, tự cập nhật 4 lần mỗi ngày. Bấm 🔖 để giữ tin vào Kho lưu; tin không lưu thì trôi theo ngày.
- **Thời tiết** theo thành phố.
- **Bong bóng 💬**: hỏi AI về bài đang đọc, ghi sổ, ghi lỗi của app.
- **Đồng bộ** điện thoại và máy tính qua một kho GitHub riêng tư của bạn (tùy chọn).
- Giao diện sáng/tối, cài được lên màn hình chính.

## Dùng trên điện thoại

Mở đường dẫn trên bằng Safari (iPhone) hoặc Chrome (Android), rồi «Thêm vào Màn hình chính».

## Cho người phát triển

Web tĩnh, không có bước build. Toàn bộ kiến trúc, khuôn dữ liệu, quy trình phát hành nằm trong [BRAIN.md](BRAIN.md). Quy chuẩn soạn bài: [docs/SOAN-BAI.md](docs/SOAN-BAI.md).

```
python -I -B -m http.server 8766          # chạy thử tại http://localhost:8766
python -I -B scripts/validate_lessons.py  # kiểm tra bài học
python -I -B scripts/fetch_news.py        # lấy tin mới vào data/news.json
```

Nội dung bài học nhằm mục đích học tập, không phải lời khuyên tài chính, thuế, pháp lý hay y tế. Tin tức thuộc về các báo được dẫn nguồn; app chỉ hiện tiêu đề, mô tả ngắn và đường dẫn tới bài gốc.
