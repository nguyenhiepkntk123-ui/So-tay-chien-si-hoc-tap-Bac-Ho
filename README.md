# Sổ Tay Bác Hồ Của Chiến Sĩ — Vang Mãi Lời Dặn

Ứng dụng web hiện đại (React + Vite + Tailwind CSS v4) hỗ trợ cán bộ, chiến sĩ học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh hằng ngày.

## Tính năng nổi bật

1. **Lời Bác Hôm Nay**: Tự động đổi lời dạy mỗi ngày, duyệt kho 8 lời dạy kèm lưu yêu thích, đọc giọng nói tiếng Việt (Web Speech API), điểm danh theo ngày tính chuỗi ngày rèn luyện (*streak*), và danh sách hành động mẫu tích điểm (+5đ/mục).
2. **Nghe Chuyện Kể (Voice AI)**: 6 câu chuyện cảm động về Bác lọc theo chuyên đề, trình phát có thanh tiến trình thực, tùy chỉnh tốc độ đọc (0.8x / 1.0x / 1.15x), chọn giọng đọc tiếng Việt và mở xem toàn văn + bài học rút ra.
3. **Đố Vui Tích Điểm**: 12 câu hỏi thuộc 3 chuyên đề lịch sử - đạo đức - kỷ luật quân đội, có cơ chế **chống cày điểm** (chỉ cộng +20đ lần đầu trả lời đúng), giải thích chi tiết và chế độ ôn tập lại.
4. **Nhật Ký Rèn Luyện**: Ghi lại việc tốt, bài học tâm đắc mỗi ngày (+15đ/ngày), tìm kiếm nhanh và xuất file `.md` lưu trữ.
5. **Thi Đua & Đổi Quà**: Bảng vinh danh tự động cập nhật thứ hạng cá nhân theo điểm thực tế, tùy chỉnh Hồ sơ quân nhân (Cấp bậc, Họ tên, Đơn vị), đổi phần thưởng có hộp thoại xác nhận và **Lịch sử đổi quà** kèm mã xác nhận gửi BCH Chi đoàn.
6. **Trợ Lý AI "Chiến Sĩ Học Lời Bác"**: An toàn tuyệt đối (React JSX chống XSS), hoạt động ngay lập tức với kho tri thức ngoại tuyến tích hợp sẵn và hỗ trợ kết nối **Google Gemini AI thật** qua API Key trong mục *Cài đặt AI* hoặc biến môi trường `VITE_GEMINI_API_KEY`.

## Chạy ở máy cục bộ

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

## Cấu hình Google Gemini AI (tùy chọn)

Sao chép `.env.example` thành `.env` và điền API Key của bạn:

```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

Hoặc nhập trực tiếp trong mục **Trợ Lý AI → Cài đặt AI** ngay trên giao diện ứng dụng.

## Triển khai lên Web (Deploy)

Dự án đã có sẵn cấu hình cho **Vercel** (`vercel.json`) và **Netlify** (`netlify.toml`):

- **Vercel**: Kết nối repo GitHub hoặc chạy `npx vercel --prod`.
- **Netlify**: Kéo thả thư mục `dist` sau khi chạy `npm run build`, hoặc kết nối repo Git (Build command: `npm run build`, Publish directory: `dist`).
- **Build production cục bộ**:
  ```bash
  npm run build
  npm run preview
  ```
