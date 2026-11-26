EDUSTAR ENGLISH 3.0 — GÓI TRIỂN KHAI NETLIFY
================================================

1) NỘI DUNG
- public/index.html: ứng dụng học tiếng Anh (thư mục public được Netlify xuất bản).
- netlify/functions/tutor.mjs: API trung gian gọi Gemini; khóa API chỉ nằm phía máy chủ.
- netlify.toml: cấu hình thư mục xuất bản và Netlify Functions.
- _headers: một số HTTP security headers.

2) TRIỂN KHAI ĐÚNG ĐỂ CÓ CẢ AI
Khuyến nghị dùng Git (GitHub/GitLab) kết nối với Netlify hoặc Netlify CLI.
- Đưa toàn bộ thư mục EduStar_English_3_0 lên một repository.
- Netlify > Add new project > Import an existing project > chọn repository.
- Build command: để trống. Publish directory: public (netlify.toml đã khai báo).
- Sau khi deploy, vào Project configuration / Environment variables, thêm GEMINI_API_KEY với khóa API riêng của bạn.
- Có thể thêm GEMINI_MODEL=gemini-2.5-flash (không bắt buộc).
- Redeploy để áp dụng biến môi trường.
- Kiểm tra AI bằng cách mở chatbot và gửi câu hỏi. Nếu chưa đặt khóa, app sẽ báo chưa kết nối và chuyển sang trợ giúp cơ bản.

Nếu dùng Netlify CLI: cài Node.js và Netlify CLI, mở terminal tại thư mục này, chạy `netlify login`, `netlify link` (chọn site đang dùng), sau đó `netlify deploy --prod`. Lệnh này gửi cả static files và Functions.

LƯU Ý: Chỉ kéo riêng index.html hoặc thư mục public tĩnh lên Netlify Drop thì không đủ để đảm bảo Netlify Function AI được triển khai. Để có AI, hãy dùng Git import hoặc Netlify CLI và giữ nguyên thư mục netlify/functions.

3) BẢO MẬT / QUYỀN RIÊNG TƯ
- Tuyệt đối không đặt GEMINI_API_KEY trong index.html, mã JavaScript trình duyệt, Git public hoặc ảnh chụp màn hình.
- Hồ sơ và tiến trình hiện lưu trong localStorage của trình duyệt; không phải hệ thống tài khoản bảo mật, không đồng bộ qua thiết bị.
- Không nhập dữ liệu cá nhân nhạy cảm của trẻ vào chatbot.
- Khi public, mọi người có thể truy cập trang. Không có đăng nhập máy chủ hoặc phân quyền người dùng.

4) GIỚI HẠN CHỨC NĂNG CẦN HIỂU ĐÚNG
- AI chỉ hoạt động sau khi cấu hình GEMINI_API_KEY trên Netlify; API AI có thể phát sinh phí theo chính sách nhà cung cấp và hạn mức tài khoản.
- Luyện nói sử dụng khả năng nhận dạng giọng nói của trình duyệt/thiết bị; không phải hệ thống chấm IPA/âm vị chuyên nghiệp. Chrome/Edge thường hỗ trợ tốt hơn; một số trình duyệt yêu cầu Internet và quyền microphone.
- Bài khảo sát đầu vào là gợi ý định hướng, không phải bài thi CEFR chuẩn hóa/chứng chỉ.
- Học liệu hiện có các Units 1–6 và một số hoạt động; chưa thể coi là bộ giáo trình hoàn chỉnh từ Pre-A1 đến C2 hoặc được Bộ GD&ĐT thẩm định.
- Giao diện đang dùng CDN cho Tailwind, Font Awesome và Google Fonts; cần Internet để tải đầy đủ giao diện/font.

5) NGUỒN THAM KHẢO ĐƯỢC GẮN TRONG ỨNG DỤNG
- Bộ Giáo dục và Đào tạo: https://moet.gov.vn/
- Council of Europe – CEFR: https://www.coe.int/en/web/common-european-framework-reference-languages
- British Council LearnEnglish: https://learnenglish.britishcouncil.org/
- Cambridge English: https://www.cambridgeenglish.org/learning-english/

Phiên bản này đã được kiểm tra cú pháp JavaScript và cấu trúc gói. Vẫn cần kiểm thử thực tế trên Netlify, các thiết bị/trình duyệt, microphone và khóa API của chủ site trước buổi thi.
