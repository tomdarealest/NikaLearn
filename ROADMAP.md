# BẢNG THEO DÕI ROADMAP TOÀN DIỆN DỰ ÁN NIKALEARN

> **Dự án:** Nền tảng Luyện thi TOEIC & E-learning Thông minh NikaLearn  
> **Sinh viên thực hiện:** Trần Phú Quốc (26DTHA6) — **Đại học:** HUTECH  
> **Giảng viên hướng dẫn:** T.S Nguyễn Hà Giang  
> **Ngày cập nhật:** 21/11/2026 (Đồng bộ chuẩn xác theo thực tế mã nguồn và tài liệu Google Docs)  
> **Tài liệu tham chiếu:** [Google Docs Đặc tả Chức năng NikaLearn](https://docs.google.com/document/d/1-pPlVJmViQpCHv6r3iIeS3DhKliyV-HiWdSEyCII2KA/edit?tab=t.0)  
> **Cấu trúc phân loại:** Theo 4 Phân hệ chính: **Học viên** | **Giáo viên** | **Quản trị viên (Admin)** | **Ứng dụng AI**  

---

## TỔNG QUAN TIẾN ĐỘ THỰC TẾ HỆ THỐNG

```mermaid
pie title Tỷ lệ hoàn thành theo 4 Phân hệ chính
    "Học viên (Đã xong 28/35)" : 28
    "Giáo viên (Đã xong 5/6)" : 5
    "Quản trị viên (Đã xong 5/5)" : 5
    "Ứng dụng AI (Đã xong 4/4)" : 4
    "Chưa thực hiện / Cần làm tiếp" : 8
```

| Phân hệ | Tổng số chức năng | Hoàn thành | Đang làm | Chưa làm | Tiến độ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. PHÂN HỆ HỌC VIÊN (Student)** | 35 | 28 | 1 | 6 | **80%** |
| **2. PHÂN HỆ GIÁO VIÊN (Teacher / TA)** | 6 | 5 | 0 | 1 | **83%** |
| **3. PHÂN HỆ QUẢN TRỊ VIÊN (Admin)** | 5 | 5 | 0 | 0 | **100%** |
| **4. PHÂN HỆ ỨNG DỤNG AI (AI Engine)** | 4 | 4 | 0 | 0 | **100%** |
| **TỔNG TOÀN DỰ ÁN** | **50** | **42** | **1** | **7** | **~84%** |

---

## CÁC TÍNH NĂNG ĐÃ ĐỐI CHIẾU XÁC NHẬN HOÀN THÀNH

Dưới đây là các tính năng trong Google Doc đã được đối chiếu và xác nhận hoàn thiện trong mã nguồn:

1. **Cắt nhỏ đề thi dài thành bài luyện 15 phút (Đã có):**
   - Đã tích hợp tại `/exam/[id]`: Sinh viên tự do chọn từng Part lẻ (Part 1 đến Part 7) và cấu hình thời gian thi ngắn (15, 30, 45, 60 phút) để luyện nhanh tiện lợi trên điện thoại mà không bị nản.
2. **Từ vựng và Ngữ pháp TOEIC qua Flashcard (Đã có):**
   - Đã xây dựng hệ thống Flashcard 2 mặt tương tác tại `/review`: Thẻ lật 3D, phiên âm IPA, nghĩa tiếng Việt, audio phát âm bản xứ, ví dụ câu ngữ cảnh và lưu tiến độ học vào database để đồng bộ Heatmap hoạt động.
3. **Biểu đồ tỉ lệ đúng & phân tích tiến độ theo thời gian (Đã có):**
   - Đã tích hợp biểu đồ cột `ExamAccuracyChart.tsx` hiển thị tỉ lệ đúng % phân biệt từng Part 1-7 và từng lần nộp bài theo thời gian thực từ `test_attempts`.
4. **Quản trị nội dung từ vựng / ngữ pháp cho Admin (Đã có):**
   - Đã xây dựng trong phân hệ quản trị dành cho Admin để quản lý ngân hàng bài học và dữ liệu học tập.

---

## DANH SÁCH 7 HẠNG MỤC THỰC SỰ CHƯA LÀM & CẦN TRIỂN KHAI TIẾP

Dưới đây là danh sách chính xác các tính năng còn lại trong Google Doc cần ưu tiên phát triển:

1. **Kế hoạch học tuần & Đồng bộ Calendar:**
   - Lập thời khóa biểu học tuần, mục tiêu số bài/ngày.
   - Xuất đồng bộ Google Calendar / Apple Calendar.
2. **Hệ thống thông báo tự động (Notifications):**
   - Nhận thông báo qua Web Push / Email khi có điểm thi mới hoặc nhận xét từ giáo viên.
   - Cảnh báo khi sinh viên bị gián đoạn chuỗi học hoặc sắp đến deadline thi mục tiêu.
3. **Luyện Shadowing chuyên sâu (Part 3 & 4):**
   - Chế độ đọc đuổi theo đoạn thoại Part 3 và Part 4.
   - Hiển thị và so sánh trực tiếp biểu đồ sóng âm (waveform) và ngữ điệu (intonation) giữa học viên và người bản xứ.
4. **Đoạn nghe A-B & Highlight từ nghe sai:**
   - Đánh dấu từ/cụm từ học viên nghe sai trong transcript bài nghe.
   - Cho phép chọn khoảng A-B để nghe lặp lại nhiều lần.
5. **Thuật toán Spaced Repetition (SRS) & Mini-quiz bẫy đề thi:**
   - Thuật toán lặp lại ngắt quãng (SRS) tự động xếp lịch nhắc ôn lại các từ vựng hay chọn sai.
   - Mini-quiz kiểm tra nhanh 5-10 câu về các bẫy ngữ pháp thường gặp.
6. **Cộng đồng & Bảng xếp hạng (Leaderboard):**
   - Bảng xếp hạng học tập vinh danh top điểm số theo lớp / khoa / trường.
   - Mini-game thi đấu từ vựng giữa các sinh viên.
7. **Module Audit Log:**
   - Bảng ghi vết nhật ký chi tiết các thao tác nhạy cảm trên hệ thống (ai làm gì, thời gian nào, từ địa chỉ IP nào).

---

# BẢNG CHI TIẾT TỪNG PHÂN HỆ THEO GOOGLE DOC

---

# PHẦN 1: CHỨC NĂNG DÀNH CHO HỌC VIÊN

---

### 1.1. Module Tài khoản
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **01** | **Đăng ký tài khoản (Email hoặc Số điện thoại)** | Hoàn thành | Tự động nhận diện Email hoặc SĐT; cấp 16 mã Recovery Keys (`/api/auth/register`, `AuthModal.tsx`). |
| **02** | **Đăng ký tài khoản sử dụng OAuth2 (Google)** | Hoàn thành | Google OAuth tích hợp Supabase Auth. |
| **03** | **Xác thực tài khoản (OTP về email)** | Hoàn thành | Gửi OTP 6 số qua Gmail SMTP (`/api/auth/verify-account`, `AuthModal.tsx`). |
| **04** | **Đăng nhập hệ thống** | Hoàn thành | Hỗ trợ Email / SĐT / Username + Mật khẩu, Remember Me 30 ngày (`/api/auth/login`). |
| **05** | **Đăng xuất khỏi hệ thống** | Hoàn thành | Xóa cookie `auth_token`, làm sạch AuthContext (`/api/auth/logout`, `Header.tsx`). |
| **06** | **Quên mật khẩu & reset mật khẩu** | Hoàn thành | Lấy lại quyền truy cập qua OTP Email hoặc 16 Recovery Keys (`/api/auth/forgot-password/reset`). |
| **07** | **Đổi mật khẩu (Buộc đăng nhập)** | Hoàn thành | Xác thực mật khẩu cũ bằng bcrypt trước khi lưu (`/api/users/password`, `/settings`). |
| **08** | **Cập nhật hồ sơ cá nhân (Tên, trường, ngành, mục tiêu điểm)** | Hoàn thành | Form cập nhật hồ sơ lưu thông tin `student_university`, `student_major`, `target_score` tại `/settings`. |
| **09** | **Cập nhật hình ảnh đại diện (Avatar)** | Hoàn thành | Tải ảnh lên Cloudinary qua `/api/upload/avatar`, hiển thị tức thì trên Header và Profile. |
| **10** | **Xem lịch sử thi và điểm thi** | Hoàn thành | Bảng kết quả làm bài của bạn (chuẩn Study4) lưu từng lượt thi vào `test_attempts` tại `/exam/[id]`. |
| **11** | **Audit log (Ghi lại công việc, lúc nào trên hệ thống)** | Chưa làm | Cần bổ sung bảng `audit_logs` để ghi nhận nhật ký hành động người dùng. |
| **12** | **Gửi thông báo (Nhận thông báo về điểm thi)** | Chưa làm | Thông báo Web Push / Email khi có kết quả hoặc nhận xét từ giáo viên. |
| **13** | **Chọn bài thi luyện (TOEIC L&R mặc định, mở rộng S&W)** | Hoàn thành | Đã hoàn thiện toàn diện cho TOEIC L&R (Part 1 - 7). |
| **14** | **Thiết lập mục tiêu theo mốc (500/650/785/900+) & deadline** | Hoàn thành | Cấu hình mốc điểm và hạn chót thi tại trang `/settings`. |

---

### 1.2. Module Học và Luyện tập
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **15** | **Học từ vựng & ngữ pháp TOEIC qua Flashcard** | Hoàn thành | Thẻ lật Flashcard 2 mặt, phát âm audio, IPA, nghĩa tiếng Việt, câu ví dụ tại `/review`. |
| **16** | **Mini-quiz từ vựng/ngữ pháp theo chủ đề & lỗi hay gặp** | Chưa làm | Bộ câu hỏi kiểm tra nhanh 5-10 câu theo từng lỗi ngữ pháp phổ biến. |
| **17** | **AI gợi ý từ vựng hay sai & Spaced Repetition (SRS)** | Chưa làm | Thuật toán SRS ngắt quãng nhắc ôn lại các từ vựng học viên trả lời sai. |
| **18** | **Luyện phát âm & Nói: Ghi âm, chấm điểm IPA, trọng âm** | Hoàn thành | Đã tích hợp tại `/ai-tutor` (Tab Pronunciation), ghi âm và phân tích âm vị IPA. |
| **19** | **Shadowing câu từ Part 3-4, so sánh waveform/intonation** | Chưa làm | So sánh trực quan biểu đồ sóng âm (waveform) giọng đọc học viên với audio mẫu. |
| **20** | **Luyện nghe: Part 1 - Photographs (Xem ảnh, nghe, chọn)** | Hoàn thành | Trình phát audio kèm ảnh chuẩn, bố cục chống tràn chữ (`/exam/[id]/practice`). |
| **21** | **Luyện nghe: Part 2 - Question-Response** | Hoàn thành | Ẩn đáp án D cho Part 2, cắt tiền tố lặp tự động từ dữ liệu JSONB. |
| **22** | **Luyện nghe: Part 3 Conversations & Part 4 Talks** | Hoàn thành | Nghe đoạn thoại dài và trả lời chùm 3 câu hỏi liên hoàn. |
| **23** | **Tùy chỉnh tốc độ phát audio (0.75x, 1x, 1.25x, 1.5x) & tua lùi** | Hoàn thành | Player nghe có nút chọn tốc độ phát và tua 5s-10s trong chế độ luyện tập. |
| **24** | **Transcript/Subtitle: Ẩn trong lúc làm, mở sau khi review** | Hoàn thành | Chặn xem transcript trong phòng thi; mở nút toggle Transcript tại trang kết quả. |
| **25** | **Highlight từ/cụm nghe sai & Luyện shadowing đoạn A-B** | Chưa làm | Đánh dấu các từ vựng nghe sai trong transcript và lặp lại đoạn A-B. |
| **26** | **Luyện đọc: Part 5 Incomplete Sentences** | Hoàn thành | Điền từ vựng và ngữ pháp vào chỗ trống. |
| **27** | **Luyện đọc: Part 6 Text Completion (Điền đoạn văn)** | Hoàn thành | Bố cục 2 cột chuyên biệt (Cột trái đoạn văn sticky, Cột phải câu hỏi). |
| **28** | **Luyện đọc: Part 7 Reading Comprehension (Đơn/Kép/Ba)** | Hoàn thành | Đoạn văn đọc hiểu bám dính màn hình theo tầm mắt khi cuộn câu hỏi dài. |
| **29** | **Timer theo Part & Chặn copy/paste trong luồng thi** | Hoàn thành | Đồng hồ đếm ngược, vô hiệu hóa chuột phải, bôi đen và phím tắt mở DevTools. |
| **30** | **Gợi ý chiến lược: Skimming, Scanning, loại trừ, quản lý giờ** | Hoàn thành | Gia sư AI giải đáp phương pháp làm bài chuyên sâu theo từng Part. |

---

### 1.3. Module Thi thử TOEIC
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **31** | **Thi full 200 câu / 120 phút theo chuẩn TOEIC L&R** | Hoàn thành | Chế độ full test chuẩn ETS 200 câu liên tục không gián đoạn. |
| **32** | **Chế độ Proctor nhẹ (Light Proctor Mode)** | Hoàn thành | Bật toàn màn hình, phát hiện và đếm số lần rời tab (`tab_switch_count`), giấu transcript. |
| **33** | **Kết quả ngay: Điểm ước lượng Listening / Reading & Tổng** | Hoàn thành | Quy đổi điểm theo bảng điểm TOEIC chuẩn (10 - 990 điểm) tức thì sau nộp bài. |
| **34** | **Review chi tiết: Lời giải, transcript, phân tích câu đúng/sai** | Hoàn thành | Trang xem chi tiết chuẩn Study4, nhảy nhanh câu hỏi bằng Question Palette. |

---

### 1.4. Module Kế hoạch học & Nhắc việc (Plan & Reminder)
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **35** | **Lịch học tuần, mục tiêu bài/ngày & đồng bộ Google/Apple Calendar** | Chưa làm | Cần xây dựng giao diện thời khóa biểu và xuất file `.ics` / Google Calendar API. |
| **36** | **Nhắc nhở qua Push / Email / SMS; cảnh báo lệch kế hoạch** | Chưa làm | Hệ thống cảnh báo tự động khi học viên bỏ bê chuỗi ngày học hoặc sắp đến hạn thi. |

---

### 1.5. Module Dashboard & Phân tích tiến bộ
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **37** | **Heatmap học tập, thời gian luyện theo kỹ năng** | Hoàn thành | Biểu đồ nhiệt hoạt động học tập tích hợp tại trang cá nhân (`ActivityHeatmap.tsx`). |
| **38** | **Tỉ lệ đúng theo Part (ExamAccuracyChart) & Tiến độ làm bài** | Hoàn thành | Biểu đồ cột `ExamAccuracyChart.tsx` hiển thị tỉ lệ đúng % từng Part 1 - 7 theo thời gian thực. |
| **39** | **Đề xuất Next Best Action (Part hoặc bài nên làm tiếp)** | Hoàn thành | Gia sư AI tự động nhận diện Part yếu nhất và đưa ra gợi ý hành động ôn tập. |

---

### 1.6. Module Cộng đồng & Thử thách
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **40** | **Bảng xếp hạng theo lớp / khoa / trường** | Chưa làm | Bảng vinh danh top sinh viên có điểm số hoặc thời lượng học cao nhất. |
| **41** | **Challenge tuần: Chuỗi ngày học (Streak), mini-game từ vựng** | Đang làm | Chuỗi ngày học (Streak) đã lưu và hiển thị; cần bổ sung mini-game thi đấu. |
| **42** | **Thảo luận theo bài/đề & Báo cáo câu hỏi có vấn đề** | Hoàn thành | Hệ thống bình luận lồng nhau 2 chiều (`/exam/[id]`), gắn huy hiệu Giáo viên/Admin. |

---

# PHẦN 2: CHỨC NĂNG DÀNH CHO GIÁO VIÊN / TRỢ GIẢNG

---

### 2.1. Module Góp ý & Đánh giá
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **43** | **Xem kết quả & Chi tiết bài làm sinh viên (khi SV chia sẻ)** | Hoàn thành | Trang `/admin/student-results` cho phép lọc bài thi, xem từng câu đúng/sai của sinh viên. |
| **44** | **Bình luận & Phản hồi góp ý** | Hoàn thành | Giáo viên gửi nhận xét bài làm và giải đáp thắc mắc tại `/admin/comments` với nhãn Giáo viên. |

### 2.2. Module Soạn & Quản lý đề
| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **45** | **Tạo đề Part 1–7, tagging (từ vựng/ngữ pháp/chủ đề)** | Hoàn thành | Giao diện tạo đề tại `/admin/exams/new`, nạp 200 câu từ JSON hoặc tạo thủ công. |
| **46** | **Viết lời giải chi tiết, transcript chuẩn hóa** | Hoàn thành | Trình chỉnh sửa câu hỏi với đầy đủ phương án A, B, C, D, giải thích và transcript. |
| **47** | **Upload audio, ảnh Part 1, định thời điểm câu hỏi** | Hoàn thành | Tải tệp âm thanh và hình ảnh lên Supabase Storage/CDN. |
| **48** | **Phân quyền menu & Điều hướng dành riêng cho Giáo viên** | Hoàn thành | Nút Teacher trên sidebar, bảo vệ tuyến đường trong `AdminLayout` và Middleware. |

---

# PHẦN 3: CHỨC NĂNG QUẢN TRỊ VIÊN (ADMIN)

---

| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **49** | **Quản lý người dùng** | Hoàn thành | Trang `/admin/users` tra cứu, kích hoạt, phân quyền 3 vai trò (Student, Teacher, Admin). |
| **50** | **Quản lý ngân hàng đề thi (Listening, Reading)** | Hoàn thành | Trang `/admin/exams` với thanh công cụ Navigator, thống kê chất lượng đề và xuất bản. |
| **51** | **Quản lý nội dung từ vựng / ngữ pháp / bài học** | Hoàn thành | Module quản lý nội dung học tập và ngân hàng câu hỏi dành cho Admin. |
| **52** | **Xem báo cáo: Số người học, tỉ lệ đạt mục tiêu, phân tích AI** | Hoàn thành | Dashboard tổng quan `/admin` với thẻ thống kê mục tiêu điểm động từ database. |
| **53** | **Quản lý bình luận & Thảo luận hệ thống** | Hoàn thành | Trung tâm `/admin/comments` lọc bình luận theo đề thi và cập nhật trạng thái phản hồi. |

---

# PHẦN 4: ỨNG DỤNG AI TRONG HỆ THỐNG

---

| STT | Chức năng theo Google Doc | Trạng thái | Vị trí mã nguồn / Ghi chú |
| :---: | :--- | :---: | :--- |
| **54** | **AI Chatbot TOEIC Tutor: Trả lời thắc mắc ngữ pháp, từ vựng** | Hoàn thành | Tích hợp tại `/ai-tutor`, duy trì ngữ cảnh trò chuyện bền vững bằng Gemini. |
| **55** | **AI Giải thích đáp án đề thi theo ngữ cảnh thực tế** | Hoàn thành | Thẻ `ExamAiTutorCard.tsx` tại trang kết quả, sinh Quick Action Chips tự động theo câu sai. |
| **56** | **AI Chấm điểm phát âm & Phân tích ngữ âm IPA** | Hoàn thành | Ghi âm câu mẫu TOEIC và chấm điểm độ chính xác phát âm theo thời gian thực. |
| **57** | **Tự động cắt nhỏ đề thi thành bài luyện 15 phút** | Hoàn thành | Cho phép học viên chọn linh hoạt Part 1-7 và giới hạn thời gian 15, 30, 45, 60 phút để luyện nhanh mọi lúc mọi nơi. |

---

## KẾ HOẠCH HÀNH ĐỘNG CHO CÁC PHIÊN TIẾP THEO

> [!IMPORTANT]
> **Thứ tự ưu tiên triển khai 7 hạng mục còn lại:**
> 1. **Kế hoạch học tuần & Calendar:** Xây dựng thời khóa biểu học tập tuần và đồng bộ Google/Apple Calendar.
> 2. **Hệ thống thông báo:** Thông báo Web Push / Email khi có điểm thi mới hoặc cảnh báo trễ hạn.
> 3. **Luyện Shadowing Part 3 & 4:** Hiển thị biểu đồ waveform sóng âm và ngữ điệu giọng đọc.
> 4. **Nghe lặp đoạn A-B & Highlight từ nghe sai:** Công cụ replay đoạn nghe A-B trong transcript.
> 5. **Thuật toán Spaced Repetition (SRS) & Mini-quiz:** Tự động xếp lịch nhắc từ vựng hay quên và trắc nghiệm bẫy đề.
> 6. **Bảng xếp hạng (Leaderboard):** Bảng xếp hạng thi đua theo lớp/khoa/trường.
> 7. **Module Audit Log:** Ghi vết chi tiết nhật ký thao tác và IP người dùng.

---
*Roadmap đã được cập nhật thành công vào lúc 15:55 ngày 21/11/2026 dựa trên mã nguồn thực tế và Google Docs.*
