# Ý TƯỞNG VÀ YÊU CẦU THIẾT KẾ ĐÁP ỨNG CUỘC THI
## Sản phẩm: “Còi cổng công trình + Mô phỏng 3D cổng trường an toàn”

| Mục | Nội dung |
|---|---|
| Cuộc thi | Sáng kiến An toàn giao thông Việt Nam 2026 — Báo Dân trí |
| Chủ đề đăng ký | Chủ đề 3 — “Học đường — Học từ đường” |
| Tên sáng kiến | Còi cổng công trình — Bộ cảnh báo xe tải ra khỏi công trình trước cổng trường, kèm mô phỏng 3D giáo dục an toàn giao thông |
| Hạn nộp | Trước 15/12/2026, theo dấu bưu điện / thời gian email |
| Ngày viết file này | 11/12/2026 |
| Trạng thái | File tổng hợp ý tưởng + yêu cầu thiết kế; không thay thuyết minh nộp bài; còn ô trống số đo thật phải điền trước khi nộp |
| Sản phẩm chính | (1) Thiết bị còi thật ESP32 + PIR/HC-SR04; (2) Mô phỏng 3D học sinh đi bộ tương tác, không ESP32; (3) Game trẻ em 4 màn, 29 câu |
| Nguyên tắc xuyên suốt | Cần thiết trước, mới sau; vật liệu mua được ở Việt Nam; người dùng muốn dùng; không bịa số đo thật; không ghi tên trường cụ thể trong mô phỏng, biển chỉ ghi “CỔNG TRƯỜNG” |

> **Đọc trước — quy ước trung thực của file này:** Mọi con số ghi “đã đo / đã kiểm chứng” đều có nguồn file trong dự án. Mọi con số chưa đo đều ghi rõ “chưa có số thật / ô trống / ước lượng”. Từ “chưa ai làm / khá mới” chỉ có nghĩa chưa tìm thấy trong các tìm kiếm đã thực hiện ngày 02–04/12/2026, không phải khẳng định đầu tiên trên thế giới. “Kẹt hàng mấy tiếng” là lời người dân tại chỗ, chưa có số đếm xe/giờ thật; không suy ra “kẹt 3 tiếng” hay “ùn 2 km”.

---

## 1. Ý TƯỞNG

### 1.1. Vấn đề thực tế

Trước cổng trường là nơi đông người nhất trong ngày: học sinh đi bộ, học sinh đi xe đạp, phụ huynh đón con, bảo vệ trực cổng.
Đúng lúc đông nhất, xe tải và xe ben của công trình thi công ngay trước cổng cũng ra vào theo ca.
Cổng công trình là một **điểm mù hai chiều**:

- Tài xế xe tải từ trong công trình đi ra không thấy học sinh đang đi qua cổng, vì rào tôn, vật liệu và đống cát che khuất tầm nhìn.
- Học sinh đi ngoài đường không thấy xe tải sắp đi ra, vì xe còn ở sau rào và chỉ xuất hiện khi đã ra tới mép đường.
- Khi xe xuất hiện, khoảng cách còn lại quá ngắn để học sinh kịp dừng hoặc lùi lại an toàn.
- Hiện tại ở cổng công trình không có gì báo trước cho người đi bộ bên ngoài: không còi tự động, không đèn chớp, không biển sáng lên khi xe ra.

Hậu quả không phải giả thuyết, đã có vụ việc thật được báo chí ghi nhận và được trích trong thuyết minh:

- Ngày 15/11/2026, xe ben cán 2 chị em ở Thuận Giao; chị 17 tuổi tử vong tại chỗ, em 16 tuổi tử vong sau đó.
- Ngày 03/6, một nữ sinh tử vong vì chạy vào điểm mù của xe tải ở Ngọc Hồi.
- Khoảng 600 học sinh tiểu học Vạn Điểm mỗi ngày đi học giữa dòng xe tải của công trường.

Ba vụ việc trên là nguồn báo cáo vòng nghiên cứu ngày 02/12/2026; khi nộp bài phải giữ nguyên cách trích, không dựng lại cảnh tai nạn chi tiết, không dùng hình ảnh máu me trong video hay mô phỏng.

### 1.2. Tình huống thật mà sản phẩm nhắm tới

Tình huống thật do người dùng cung cấp ngày 02/12/2026: **công trình thi công cống mới bắt đầu gần đây ngay trước cổng trường**.
Làm rõ cùng ngày: thi công mới chỉ vừa bắt đầu và đã gây kẹt xe hàng mấy tiếng đồng hồ theo lời người dân tại chỗ.
Chưa có tên trường, địa chỉ trường, đoạn cống cụ thể, số đếm xe/giờ hay giờ tan học thật được cung cấp; hồ sơ không được tự điền các thông tin này.

Ba yếu tố làm tình huống nguy hiểm hơn ùn tắc thông thường:

1. **Đường hẹp lại, người và xe trộn vào nhau:** rào chắn và hố đào chiếm một phần lòng đường, học sinh đi bộ và xe tải phải dùng chung làn hẹp còn lại.
2. **Giờ xe tải trùng giờ học sinh:** xe công trình hoạt động mạnh đúng giờ học sinh đến trường và tan học.
3. **Tình huống mới, chưa ai kịp thích ứng:** chưa có biển báo cố định, chưa có người điều tiết thường xuyên, học sinh và phụ huynh chưa quen lộ trình thay đổi.

Hệ quả thiết kế rút ra từ tình huống thật:

- Giải pháp phải triển khai nhanh, tạm thời, di động được, vì thi công mới bắt đầu và sẽ thay đổi theo tiến độ.
- Giải pháp phải hoạt động ngay trong giờ cao điểm đông người, không chờ xây dựng cố định.
- Giải pháp không được bắt học sinh đeo, mang hoặc thao tác thêm thiết bị, vì học sinh không muốn dùng thì ý tưởng thất bại dù kỹ thuật đúng.
- Giải pháp không được phụ thuộc vào việc cấm xe tải theo giờ nếu chưa có thỏa thuận bằng văn bản.
- Vật liệu phải mua được ở Việt Nam trong 1–2 ngày, có tên sản phẩm, nơi bán và giá cụ thể; vật liệu chỉ có ở nước ngoài hoặc chưa chứng minh được trên mặt đường thật thì loại.

### 1.3. Ý tưởng cốt lõi

**Một bộ cảnh báo gắn cố định, tạm thời, ở cổng ra của công trình.**
Khi xe tải tiến ra trong khoảng khoảng 3 m, hai cảm biến cùng xác nhận và hệ thống tự động:

- Đèn chớp năng lượng mặt trời nháy đỏ, nhìn thấy từ xa;
- Còi kêu trong 15 giây;
- Biển “XE RA — DỪNG LẠI” phía ngoài cổng sáng lên / hiện rõ;
- Xe qua xong, xa hơn 3 m liên tục 10 giây, hệ thống tự tắt và sẵn sàng báo lượt tiếp theo;
- Bảo vệ có nút bấm tay để kích hoạt ngay khi cảm biến lỗi.

**Ai phải làm gì thêm? Không ai.**

- Học sinh không đeo, không mang, không bấm gì; chỉ nghe còi, thấy đèn thì dừng lại.
- Tài xế xe tải không thao tác gì.
- Bảo vệ không phải đứng canh cổng thường xuyên; chỉ bấm nút khi cảm biến lỗi.
- Đơn vị thi công chỉ cho treo tạm thiết bị, không phải cắt dây điện công trình, không lắp cố định vĩnh viễn.

Đó là khác biệt chính so với nhiều giải pháp cảnh báo khác: thiết bị làm việc thay con người, không bắt người dùng thay đổi hành vi mới.

### 1.4. Vì sao ý này cần thiết

- **Nhu cầu thật, không phải nhu cầu bịa:** cổng trường + thi công cống là tình huống đang xảy ra, học sinh phải đi qua mỗi ngày.
- **Nguy cơ đoán trước được:** xe tải ra vào theo ca, học sinh đến trường theo giờ; hai dòng này gặp nhau tại một điểm mù cố định là cổng công trình.
- **Thiếu một lớp báo trước:** hiện không có tín hiệu nào cho người đi bộ bên ngoài biết xe sắp ra; còi + đèn + biển lấp đúng khoảng trống đó.
- **Chi phí thấp theo số cổng, không theo số học sinh:** một cổng công trình chỉ cần một bộ 278.000–380.000đ; một trường có một cổng công trình thì một bộ là đủ.
- **Lắp nhanh:** treo hộp, đấu dây, nạp code trong dưới 1 giờ theo thiết kế; không xây dựng, không cắt dây điện công trình.
- **Thử được ngay có thời hạn:** thiết bị chỉ treo tạm, chỉ bật trong giờ thi công và giờ học sinh đến/về, tháo dỡ ngay khi hết thi công hoặc khi có yêu cầu; phường/công an có thể cho thử có thời hạn mà không cần phê duyệt cấp trên như phương án cấm xe.
- **Giáo dục đi kèm:** mô phỏng 3D và game trẻ em dạy học sinh nhận biết điểm mù, dừng khi còi kêu, đi đúng làn, qua đường đúng vạch — thiết bị bảo vệ ở cổng thật, mô phỏng dạy kỹ năng trước khi ra đường thật.

Trong vòng nghiên cứu 5, 8 bot đóng vai người dùng thật chấm độc lập, không bàn với nhau: học sinh đi xe đạp, học sinh đi bộ, phụ huynh, tài xế xe tải, bảo vệ trường, dân gần cổng, thợ thi công cống, phường/cảnh sát giao thông.
Ý “Còi cổng công trình” đạt **tổng điểm cao nhất 213/320**, không bot nào xếp chót; phường/cảnh sát giao thông đánh giá có thể cho thử có thời hạn ngay.
Phụ huynh trong vòng chấm nói sẵn sàng đóng góp vì “làm được ngay ngày mai” — đây là tín hiệu sẵn lòng dùng, không phải số liệu khảo sát thật ngoài đời.

### 1.5. Điểm mới — nói đúng mức “khá mới”

Không khẳng định nguyên lý chưa từng có trên thế giới.
Còi và cảm biến PIR báo trộm đã phổ biến; bằng sáng chế US20260341154A1 “Clear Path” (2026) và thiết bị BodyGuard i-Tag đã có ở nước ngoài theo tra cứu vòng nghiên cứu.
Điểm mới của sáng kiến nằm ở tổ hợp ứng dụng cụ thể:

- Bộ linh kiện rẻ mua được ở Việt Nam: ESP32 + HC-SR04 + PIR HC-SR501 + đèn chớp năng lượng mặt trời;
- Gắn ở cổng công trình trước cổng trường, **cảnh báo người đi bộ bên ngoài**, không cảnh báo tài xế trong cabin;
- Không bắt ai đeo tag, mang thiết bị hay cài ứng dụng;
- Logic lọc báo giả bằng hai cảm biến cùng thấy + hiện diện liên tục 0,5 giây, thay vì một cảm biến kêu ngay;
- Hộp in 3D đổi mặt cảm biến được cho cả HC-SR04 và PIR, treo tạm, tháo nhanh;
- Kèm mô phỏng 3D và game dạy đúng hành vi mà thiết bị yêu cầu ngoài đời: nghe còi — dừng ở ô vàng — tránh điểm mù — qua đường đúng vạch.

Kết luận trung thực: **khá mới trong bối cảnh trường học Việt Nam và cổng công trình tạm thời**, không phải phát minh nguyên lý đầu tiên thế giới.
Hồ sơ nộp bài phải giữ nguyên cách nói này; giám khảo hỏi “đã có ai làm chưa” thì trả lời bằng các tiền lệ đã tìm thấy và điểm khác ở trên.

### 1.6. Vì sao bỏ các ý khác — lịch sử quyết định

Quá trình chọn ý qua 5 vòng nghiên cứu, mỗi vòng đều bị người dùng bác bằng tiêu chí ngày càng chặt: chưa mới, người dùng không muốn dùng, tình huống thật phải cần thiết, vật liệu phải có thật và mua được ở Việt Nam.

| Vòng | Ý nổi bật | Kết quả | Lý do |
|---|---|---|---|
| Vòng 1, 30/11 | Biển QR “Học từ đường”, gương cầu lồi chủ động, khung đo quá khổ | Bỏ cả top 3 | Người dùng: “chưa mới, tìm cái khác cần thiết hơn” |
| Vòng 2, 30/11 | Vạch 10 m soi xe độ, sổ tay suýt tai nạn, phản quang ở chân | Bỏ | Phản quang ở chân bị bác vì người ta không thích đeo ở chân; sổ tay 14 ngày không còn kịp lịch |
| Vòng 3, 02/12 | Vùng chậm quanh trường, vạch vùng mù, chữ hiện ra khi mưa | Bỏ ý chữ mưa, còn lại để dự phòng | Sản phẩm thật Rainworks chỉ bán ở nước ngoài, không có người bán ở Việt Nam; chất thay thế trong nước chưa chứng minh được; người dùng: “chưa khả thi” |
| Vòng 4, 02/12 | Lẫy ga an toàn, cáp an toàn chéo, cọc canh lùi | Chọn lẫy ga rồi bỏ | Xem §1.7 |
| Vòng 5, 02/12 | Làn kép + Giờ vàng không xe tải; Còi cổng công trình | Chọn còi cổng làm ý chính 04/12 | Xem §1.8 |

Các ý đã bỏ vẫn giữ trong cây chức năng và bộ phân tầng, đánh dấu [BỎ], để không mất dấu quyết định và không vô tình nộp lại ý đã đạt giải hoặc đã bị bác.
Đặc biệt không nộp lại hộp khóa điện thoại “Safety Box” vì đã đạt giải Nhất Sáng kiến ATGT Dân trí 2025, và không nộp khóa mũ bảo hiểm vì đã có nhiều sản phẩm ở Việt Nam.

### 1.7. Vì sao bỏ “Lẫy ga an toàn” ngày 03/12/2026

Lẫy ga an toàn là ý hạng 1 vòng 4: chốt cảm ứng dưới tay ga, ESP32 + TTP223 + rơ-le, ngăn vặn ga nhầm.
Người dùng chọn ý này ngày 02/12, sau đó yêu cầu nghiên cứu lại thiết kế, thẩm định và cải tiến nhiều lần đến đúng thực tế chế tạo được.
Thẩm định thiết kế phát hiện bản v1 **không chế tạo được** với 8 lỗi chặn:

- Module LM2596 cháy ở điện áp 48–72 V của xe điện, vượt giới hạn 40 V;
- Logic rơ-le thường đóng gọi là “an toàn khi hỏng” thực chất là nguy hiểm khi hỏng;
- Chân ADC của ESP32 không đọc trực tiếp được tín hiệu Hall 0,8–4,2 V vì giới hạn 3,3 V và không có cầu chia áp;
- Cảm biến chạm TTP223 không đủ tin cậy làm cảm biến an toàn duy nhất;
- Mở rơ-le làm đầu vào tay ga lơ lửng, và đưa về 0 V cũng sai; mức nghỉ đúng khoảng 0,8 V;
- “Không cắt dây gốc” không làm được nếu không có dây nối riêng theo từng mẫu xe;
- Lỗi pháp lý: xe tay ga vặn là xe máy điện phải đăng ký, người lái từ 16 tuổi, phải có biển số; thay đổi đặc tính xe có thể bị phạt theo Nghị định 168/2024;
- Quy trình thử với trẻ em viết trong bản đầu không an toàn và không đúng đạo đức nghiên cứu.

Hội đồng thẩm định phiên 1 chấm bản v2 đạt 4,5/10, không tiêu chí nào đạt 7, pháp lý thấp nhất 3/10; kết luận không được mua lô 3 xe, không lắp lên xe thật, phải thành bản v3 và qua hai cổng đo xe thật + thử bàn.
Ngày 03/12/2026 người dùng quyết định: **“Bỏ lẫy ga, làm ý cổng trường.”**
Hệ quả: không đo xe thật ngày 03/12, không thử bàn ngày 04/12, không mua bộ thử 1 xe, hội đồng phiên 2 của lẫy ga bị hủy bởi quyết định mới.
Không khôi phục lẫy ga nếu người dùng không cho phép lại.

### 1.8. Vì sao bỏ “Làn kép + Giờ vàng không xe tải” ngày 04/12/2026

Ý này hạng 1 vòng 5 về điểm an toàn: làn côn di động tách làn đi bộ 1 m, gờ giảm tốc cao su tạm thời, cấm xe tải thi công trong hai khung giờ mẫu 06:45–07:15 và 16:30–17:15.
4/8 bot người dùng xếp ý này hạng 1; phụ huynh sẵn sàng đóng góp và thay phiên trực.
Nhưng ý này chỉ hoạt động khi có **thỏa thuận bằng văn bản** cấm xe tải theo giờ và có người trực thường xuyên.
Đến 04/12/2026 vẫn không có thỏa thuận đó, nên người dùng chốt: **“Còi cổng công trình” làm ý chính, “Làn kép + Giờ vàng” bỏ.**
Hai khung giờ trên chỉ là giờ mẫu, chưa đối chiếu giờ học thật của trường; không ghi vào hồ sơ như giờ thật.
Bài học giữ lại: ý an toàn nhất trên giấy vẫn thua ý triển khai được ngay nếu ý kia cần phê duyệt mà chưa có.

### 1.9. Đối tượng hưởng lợi và người vận hành

| Đối tượng | Lợi ích | Việc phải làm |
|---|---|---|
| Học sinh đi bộ / xe đạp | Được báo trước khi xe tải ra, biết dừng ở đâu | Nghe còi, thấy đèn thì dừng; học qua mô phỏng trước |
| Phụ huynh đón con | Giảm nguy cơ điểm mù tại cổng | Không phải trực cổng thường xuyên |
| Tài xế xe tải | Giảm nguy cơ va chạm khi ra cổng | Không thao tác thêm |
| Bảo vệ trường | Có nút bấm tay khi cảm biến lỗi, có log đối chiếu | Bấm nút khi cần, kiểm tra hộp định kỳ |
| Đơn vị thi công | Giảm rủi ro tai nạn tại cổng của mình | Cho treo tạm, cấp điện 5 V hoặc cho dùng sạc cũ |
| Phường / cảnh sát giao thông | Có giải pháp tạm thời, tháo được, ghi log được | Cho thử có thời hạn, giám sát khiếu nại ồn |
| Giáo viên | Có mô phỏng 3D và game dạy trong 1 tiết | Mở game trên máy lớp, hướng dẫn ngắn |
| Dân sát cổng | Biết khi nào xe ra | Chịu tiếng còi 15 giây mỗi lượt; đây là rủi ro ồn phải quản lý |


---

## 2. SẢN PHẨM ĐẦY ĐỦ TÍNH NĂNG

Sản phẩm nộp thi gồm ba phần bổ trợ nhau, không phần nào thay phần nào:

1. **Thiết bị còi thật** bảo vệ học sinh tại cổng công trình ngoài đời;
2. **Mô phỏng 3D** dạy học sinh hành vi an toàn bằng trải nghiệm, không cần phần cứng;
3. **Game trẻ em** dạy nhận biết đèn, biển báo và tình huống qua đường cho lứa tuổi nhỏ hơn.

Trạng thái ghi trong mục này là trạng thái thật tính đến 11/12/2026: xong, chưa kiểm chứng, hoặc chờ số thật.

### 2.1. Thiết bị còi thật — nguyên lý và tính năng

| Tính năng | Thiết kế | Trạng thái |
|---|---|---|
| Phát hiện xe ra | HC-SR04 đo khoảng cách + PIR xác nhận chuyển động; chỉ báo khi vật trong ≤3 m liên tục 0,5 giây và PIR thấy chuyển động trong 2 giây gần nhất | Code xong trong bộ dụng cụ; chưa có số thử thật A–E |
| Cảnh báo đèn | Đèn chớp năng lượng mặt trời nháy đỏ, đặt ngoài hộp trên cao, mục tiêu nhìn rõ ≥20 m | Thiết kế xong; chưa đo khoảng cách thật bài D |
| Cảnh báo còi | Còi chip 5 V kêu 15 giây mỗi lượt xe ra | Thiết kế xong; chưa đo nghe rõ bài D, chưa đo ồn với dân sát cổng |
| Biển báo | Biển “XE RA — DỪNG LẠI”, decal phản quang chữ đỏ nền vàng, dán ngoài cổng ngang tầm mắt | Thiết kế xong; chưa có ảnh lắp thật |
| Tự tắt và chống báo dồn | Xe xa hơn 3 m liên tục 10 giây mới cho báo lại | Code xong; chưa kiểm chứng lượt xe thật liên tiếp |
| Nút bấm tay | Bảo vệ bấm là báo ngay, không cần cảm biến | Code + sơ đồ xong; chưa quay cảnh bấm thật |
| Ghi log | Mọi lần kích hoạt ghi qua Serial: số lần, lý do, thời điểm; đối chiếu khiếu nại ồn | Code xong; chưa có log lắp thử tại cổng |
| Lọc người đi bộ lẻ | Người đi ngang nhanh qua cổng không làm còi kêu oan nhờ điều kiện hiện diện liên tục + hai cảm biến | Đây là proxy, phải đo bài B; chưa có số báo giả thật |
| Nguồn | Sạc 5 V 2 A, dùng lại sạc cũ 0đ hoặc mua mới 30–40k; đèn tự có pin mặt trời | Linh kiện đã mua 05/12 theo xác nhận người dùng; chưa có hóa đơn thật trong hồ sơ |
| Treo tạm, tháo nhanh | Hộp treo ở cổng ra, cao khoảng 1,2–1,5 m, mặt cảm biến hướng ra đường | Chưa lắp thử tại cổng thật, chưa xác nhận thư xin phép đã gửi |

Giới hạn phải nói thẳng trong mọi tài liệu: HC-SR04 **không đo được chiều rộng vật**.
Cụm “vật lớn >1 m” trong các bản trước chỉ là ước lượng bằng hiện diện liên tục + hai cảm biến cùng thấy.
Không được viết như thể thiết bị đo được xe tải dài bao nhiêu mét.

### 2.2. Linh kiện và chi phí

Giá tra ngày 04/12/2026; tổng cuối cùng phải ghi theo hóa đơn mua thật, hiện chưa có hóa đơn trong hồ sơ.

| Linh kiện | Số lượng | Giá tra 04/12/2026 | Ghi chú mua |
|---|---:|---:|---|
| ESP32 DevKit V1, 30 chân, WROOM-32 | 1 | 103.000–160.000đ | Chốt đúng 1 mẫu 30 chân rồi mới mua; đo board thật trước khi in hộp |
| Cảm biến siêu âm HC-SR04 | 1 | 25.000–32.000đ | ECHO ra 5 V, cấm nối thẳng vào ESP32 |
| Cảm biến chuyển động PIR HC-SR501 | 1 | 20.000–25.000đ | Ngõ ra đã là 3,3 V, nối thẳng được; chỉnh tầm khoảng 3–4 m |
| Còi chip chủ động 5 V | 1 | Khoảng 4.000đ | Lái qua transistor S8050, không lái trực tiếp bằng chân ESP32 |
| Module rơ-le 1 kênh 5 V có opto + transistor lái sẵn | 1 | 20.000–30.000đ | Đóng/cắt dây nguồn đèn chớp |
| Đèn chớp / đèn xoay năng lượng mặt trời | 1 | 38.000–168.000đ | Khoảng giá rộng; mẫu rẻ nhất mới đạt tổng thấp nhất |
| Nguồn 5 V 2 A | 1 | 0–40.000đ | Dùng lại sạc cũ thì 0đ |
| Nút bấm + S8050 + điện trở 1kΩ, 2kΩ | 1 bộ | 8.000–12.000đ | Cầu chia áp cho ECHO nằm trong bộ này |
| Dây Dupont + mạch nhỏ / PCB | 1 bộ | 15.000–25.000đ | |
| Hộp in 3D PETG + gioăng EPDM + gland PG7 + vít M3/M4, khoảng 91 g nhựa | 1 bộ | 30.000–45.000đ | Chưa in thử thật |
| Biển “XE RA — DỪNG LẠI” decal phản quang | 1 | 15.000–25.000đ | Chữ đỏ nền vàng |
| **Tổng 1 bộ** | | **278.000–380.000đ** | Rẻ nhất khoảng 278.000đ; tầm trung khoảng 350.000đ |

Con số “200.000–300.000đ” ở vòng nghiên cứu chỉ đúng với đèn rẻ nhất và sạc cũ; hồ sơ chính thức ghi đúng khoảng 278.000–380.000đ.
Người dùng xác nhận linh kiện đã mua trong khung 04–05/12, hàng dự kiến về 06–07/12; chưa xác nhận đã đo board và cảm biến thật.

### 2.3. Sơ đồ đấu nối GPIO — yêu cầu bắt buộc

| Nối | Chân / dây | Yêu cầu an toàn |
|---|---|---|
| HC-SR04 VCC / GND | 5 V / GND của ESP32 | |
| HC-SR04 TRIG | GPIO 5 | |
| HC-SR04 ECHO | Qua cầu chia áp 1kΩ nối tiếp + 2kΩ xuống GND, điểm giữa vào GPIO 18 | **Cấm nối thẳng:** ECHO ra 5 V, ESP32 chịu 3,3 V; nối thẳng có thể hỏng board |
| PIR HC-SR501 OUT | GPIO 19 | Ngõ ra PIR đã là 3,3 V; VCC 5 V, GND chung |
| Còi chip 5 V | Dương qua transistor S8050, cực B qua điện trở 1kΩ vào GPIO 21 | Không lái còi trực tiếp bằng chân ESP32 |
| Đèn chớp năng lượng mặt trời | Dây nguồn đèn qua tiếp điểm rơ-le; chân IN rơ-le vào GPIO 23 | Đèn tự có pin mặt trời, không nối nguồn đèn vào ESP32 |
| Nút bấm tay bảo vệ | GPIO 15, INPUT_PULLUP, đầu kia xuống GND | Bấm là báo ngay |
| LED báo trong hộp | LED đỏ 5 mm + điện trở 220Ω vào GPIO 2 | |
| Nguồn | Sạc 5 V 2 A vào cổng USB ESP32, dây qua gland PG7 đáy hộp | Kiểm tra nóng hộp, mùi khét, nước vào là dừng thử ngay |

Code đầy đủ nằm trong bộ dụng cụ `bo-dung-cu-coi-cong-cong-trinh.html` mục 3, nạp bằng Arduino IDE.
Chưa có file code `.ino` riêng trong thư mục dự án; khi nộp kèm code phải xuất file riêng và ghi rõ phiên bản.
ESP32 trong thiết bị thật chỉ làm nhiệm vụ cảm biến + cảnh báo; mô phỏng 3D không dùng ESP32, hai phần không được trộn lẫn khi trình bày.

### 2.4. Hộp in 3D và giá treo

| Hạng mục | Thiết kế | Trạng thái |
|---|---|---|
| Kích thước hộp | 90 × 60 × 44 mm, thành dày 3 mm, khoang trong 84 × 54 × 38 mm | Bản vẽ xong 03/12; chưa in thử thật |
| Nắp và gioăng | Nắp có rãnh gioăng EPDM, gờ trong hở 0,2 mm | Kiểm chứng hình học xong; chưa thử phun nước, IP54 chỉ là theo thiết kế |
| Mái che cảm biến | Mái nghiêng 30° trên cửa cảm biến | Đã sửa hướng mái sau kiểm chứng |
| Lỗ và khe | Gland PG7 đường kính 12,5 mm; 2 lỗ thoát nước đáy đường kính 3 mm; khe USB 13 × 8 mm; lỗ LED đường kính 5 mm | 23/23 điểm kiểm lỗ đạt ngày 03/12 |
| Mặt cảm biến đổi được | Mặt A: 2 lỗ D17 cho HC-SR04, tâm cách nhau 26 mm; Mặt B: 1 lỗ D24 cho PIR | In mặt + nắp trước, lắp thử board rồi mới in bản cuối |
| Giữ board | Board DevKit V1 không có lỗ bắt vít; giữ bằng 4 trụ đỡ + ray cạnh + 2 cột ép đầu mút xốp ở nắp | Không khoan board |
| File thiết kế | `coi-cong-cong-trinh.scad`, `hop-than.stl`, `nap.stl`, `gia-treo.stl`, bản vẽ kỹ thuật PDF 2 trang, README, `kiem-chung.md` | 3 STL kín, không chồng lấn; `gia-treo.stl` chứa 3 vật rời, phải tách trong slicer và chỉ in mặt cần |
| Vật liệu và in | PETG, infill 25–30%, khoảng 91 g nhựa, khoảng 6–8 giờ in | Ước lượng in, chưa in thật để đo thời gian và khối lượng thật |
| Vị trí lắp | Treo cổng ra công trình, mặt cảm biến hướng ra đường, cao khoảng 1,2–1,5 m; đèn ngoài hộp trên cao; biển ngoài cổng ngang tầm mắt | Chưa lắp thử tại cổng thật |

Điều kiện tiên quyết trước khi in bản cuối: đo board ESP32 và cảm biến thật bằng thước kẹp, đối chiếu hộp 90 × 60 × 44 mm.
Board ESP32 có biến thể 30 chân và 38 chân; lệch 1–2 mm là hộp không vừa board.
Không in bản cuối khi chưa đo.

### 2.5. Giao thức thử A–E và tiêu chí đạt

Khung thử gốc 07–09/12/2026; ngày 09/12 là ngày cuối khung đó và chưa có kết quả nào được báo.
Khung đo bù đến 11/12/2026; tính đến ngày viết file này vẫn chưa có số thật được gửi về.

| Bài | Cách thử | Mục tiêu | Trạng thái |
|---|---|---|---|
| A — Phát hiện đúng | 20 lượt xe mô hình dài ≥20 cm hoặc xe đạp có người dắt, đi từ trong cổng ra tốc độ đi bộ | ≥19/20 báo đúng | Chưa có số thật: __/20 |
| B — Báo giả | 20 lượt người đi ngang qua cổng, 10 đi bộ thường + 10 chạy nhanh, không vào/ra | ≤2/20 báo giả | Chưa có số thật: __/20 |
| C — Thời gian báo | Bấm giờ 10 lượt từ lúc đầu xe bắt đầu ra khỏi cổng đến điểm chốt định nghĩa, xem cảnh báo mâu thuẫn ở §5 | Trung bình và lâu nhất đều hướng tới <1 giây | Chưa có số thật: __ giây / __ giây |
| D — Nghe / nhìn | Lùi dần khỏi cổng, ghi khoảng cách xa nhất còn nghe rõ còi và còn nhìn rõ đèn | ≥20 m cả hai | Chưa có số thật: nghe __ m / nhìn __ m |
| E — Mưa / bụi | Xịt nước nhẹ lên mặt cảm biến + rắc bụi, lặp lại bài A 10 lượt | Ghi số thật __/10; sai nhiều thì chuyển PIR làm chính, siêu âm làm phụ | Chưa có số thật |

Quy tắc chỉnh ngưỡng: báo giả bài B lớn hơn 2/20 thì tăng thời gian giữ từ 0,5 giây lên 0,8 giây hoặc thu hẹp tầm PIR, rồi đo lại từ đầu; mỗi lần chỉ chỉnh một thứ.
Ngưỡng cuối phải chốt và ghi rõ: HOLD_MS = __ ms, tầm PIR = __ m.
Tiêu chí dừng thử ngay: còi kêu liên tục không tắt; đèn không sáng khi xe ra 3 lượt liên tiếp; hộp nóng, mùi khét, nước vào hộp; xe tải thật ra cổng mà bộ không báo.
An toàn thử: không cho xe tải thật chạy ra khi đang có học sinh ở cổng; lượt thử xe thật làm lúc không có học sinh qua lại, có người cảnh giới hai đầu.
Không quay mặt học sinh khi chưa có đồng ý bằng văn bản của phụ huynh.

### 2.6. Mô phỏng 3D cổng trường an toàn — tính năng

Mô phỏng là game 3D chơi ngay trên trình duyệt, không cần server, không cần mạch ESP32, không cần phần cứng.
Học sinh điều khiển nhân vật đi bộ bằng phím WASD/mũi tên hoặc nút bấm lớn trên màn cảm ứng, di chuyển đến từng điểm để tương tác.

| Tính năng | Mô tả | Trạng thái |
|---|---|---|
| Cảnh cổng trường | Cổng mái ngói đỏ 3 phần, cột trụ màu kem, cổng sắt trắng mở vào sân, sân bê tông rộng, tòa nhà kem phía sau, cây xanh hai bên, học sinh đạp xe trong sân | Dựng theo 4 ảnh tư liệu người dùng gửi 09/12; biển chỉ ghi “CỔNG TRƯỜNG”, không tên trường |
| Cảnh công trình | Rào tôn, hố đào/hố cống, cọc tiêu, đống cát, đường thu hẹp, làn đi bộ tạm, xe tải ra vào cổng công trình | Có trong game; hố cống đã cắt lỗ miệng hố ở vòng cải tiến 3 |
| Làn đi bộ an toàn | Làn xanh trên vỉa hè, đường chấm vàng và mũi tên chỉ đường theo từng giai đoạn | Có; mục tiêu đi đúng làn ≥90% quãng đường |
| NHÌN trái–phải–trái | Nút NHÌN to, vàng, nhấp nháy; phải đứng yên trong vạch đủ 1,6 giây mới cộng điểm và được qua đường | Luật đã chốt; điểm chỉ cộng khi xem hết, bước đi/rời vạch là hủy lượt |
| Qua đường đúng vạch | Đèn tín hiệu người đi bộ; đèn đỏ chặn cứng ở mép đường kèm thông báo | Có từ vòng cải tiến 1 |
| Điểm mù xe tải | Vùng tài xế không thấy tô đỏ mờ, vùng sau rào tôn tô vàng mờ, vùng an toàn tô xanh; viền nhấp nháy | Hình đỏ và luật phạt đã khớp chiều sau sửa dấu vòng 3, kiểm chứng Node 12/12 |
| Ô vàng chờ xe | Dừng trong ô vàng khi còi kêu + đèn chớp; ô nằm ngoài vùng điểm mù; đứng yên đủ 1,5 giây mới được điểm chờ xe | Đã sửa 2 lỗi chặn vòng 1 và lỗi lãi điểm vòng 4 |
| Còi + đèn trong game | Xe tải ra trong 3 m thì đèn chớp + còi + biển “XE RA — DỪNG LẠI”; ân hạn phủ hết pha cảnh báo + 1 giây đầu pha xe ra | Có; còi mô phỏng ngắn hơn còi thật 15 giây là có chủ ý, cấm sửa cho giống nhau |
| Cô giáo trực cổng | Nhân vật cô giáo cầm biển STOP, công nhân và máy xúc trong công trình, xe máy giao thông, nhà dân/quán/trạm xe buýt | Thêm ở lượt cải tiến lớn 09/12 |
| Điểm, sao, huy hiệu | Điểm số + bảng phân tích, thanh tiến trình 5 bước, danh sách nhiệm vụ an toàn, bản đồ mini, sao theo hành vi thật, kỷ lục lưu localStorage, pháo giấy khi về đích | Có; sao không thưởng tốc độ |
| Đố vui cuối cổng | 3 câu hỏi an toàn giao thông ở cổng trường kèm giải thích ngắn | Có |
| Điều khiển và camera | Tay cầm ảo, nút cảm ứng lớn, 3 góc nhìn camera, intro pan hạ dần, camera tự kéo xa khi xe nguy hiểm, nút “Xem cổng” trong bảng tạm dừng | Có; chưa kiểm chứng giữ nút D-pad lâu trên cảm ứng thật |
| Âm thanh | Nhạc nền, tiếng mưa, sấm sau chớp, còi lặp, âm nguy hiểm trầm riêng, thanh trượt âm lượng, nút tắt tiếng | Có; chưa kiểm chứng qua loa lớp học thật |
| Làm sai | Chỉ hiện bảng “Chưa an toàn — vì sao?” rồi chơi tiếp; không tai nạn, không máu me, không dọa trẻ | Luật cấm đổi |

Ba cấp độ:

1. **Cấp 1 — Đường vắng:** ít xe, học sinh làm quen làn xanh, NHÌN, vạch qua đường, ô vàng.
2. **Cấp 2 — Giờ cao điểm:** nhiều xe chạy, phải chờ đèn và chọn lúc qua đường.
3. **Cấp 3 — Mưa + kẹt xe:** mưa rơi vệt xiên, vũng nước, xe xếp hàng nhích, xe máy len lỏi và vượt ẩu, điểm mù rộng hơn, đường trơn.

Sáu mục tiêu học tập đo được của mô phỏng:

- M1: nhận biết điểm mù xe tải, chỉ đúng vùng tài xế không thấy trong ≥2/3 câu kiểm tra;
- M2: dừng khi còi kêu, ≥90% lượt gặp xe tải dừng đúng ô vàng;
- M3: đi đúng làn đi bộ, ≥90% quãng đường trong làn xanh;
- M4: qua đường đúng vạch sau khi NHÌN đủ 1,6 giây, 100% lượt;
- M5: nêu được đi bên phải + đội mũ, ≥70% học sinh đúng sau buổi chơi;
- M6: báo người lớn khi thấy hố đào/nắp hố mở, ≥70% nêu đúng hành động.

Chỉ số hứng thú phải đo bằng chơi thử thật, hiện chưa đo: chơi ≥5 phút/lượt; ≥50% chơi lại; ≥70% qua cấp 1 buổi đầu; khảo sát 5 mức trung bình ≥4/5; nhớ bài sau 1 tuần ≥70% đúng ≥2/3 câu.
Chưa có học sinh thật chơi thử, chưa chơi trọn một lượt tới màn hình nhận sao bằng kiểm chứng độc lập, chưa đo FPS máy yếu, chưa kiểm chứng màn ngang 844×390.

Thẩm định game + đồ họa 5 vòng bởi đội 5 chuyên gia chấm độc lập:

| Vòng | Điểm trung bình | P0 | P1 | Ghi chú |
|---|---:|---:|---:|---|
| 1 | 6,26/10 | 2 | 32 | Ô vàng trong vùng mù; nút phụ biến mất |
| 2 | 7,06/10 | 0 | 27 | Hết lỗi chặn; nhóm C/D chưa làm |
| 3 | 7,66/10 | 0 | 24 | Vùng nguy hiểm đảo ngược trước/sau; hố cống bị mặt đất che |
| 4 | 8,20/10 | 0 | 4 | Tín nhiệm chờ xe lãi điểm; lỗ hổng hàng rào |
| 5 | **9,29/10** | **0** | **2** | Đạt mục tiêu ≥8,6; game 8,9 và UX 8,5 còn dưới 9,0 |

Hai lỗi P1 còn lại sau vòng 5: độ khó cấp 3 đo độc lập 45,9–48,3% cửa sổ an toàn so với cấp 2 là 29,2% (số 33,5% trong code không tái tạo được); cụm điều khiển mobile vẫn 311 px.
22 lỗi P2 còn lại đã liệt kê đầy đủ mã và cách sửa trong biên bản vòng 5.

### 2.7. Game trẻ em “Bé vui học an toàn giao thông”

| Tính năng | Mô tả | Trạng thái |
|---|---|---|
| Màn 1 — Đèn tín hiệu | Đèn SVG đổi màu, câu hỏi hành vi theo màu đèn | Khung xong 09/12 |
| Màn 2 — Qua đường an toàn | 7 tình huống thật qua đường | Khung xong |
| Màn 3 — Nhận biết biển báo | 8 biển báo SVG đúng hình dạng và màu chuẩn | Khung xong |
| Màn 4 — Thử thách tổng hợp | Câu hỏi trộn cả ba nội dung | Khung xong |
| Câu hỏi và giải thích | 29 câu, phản hồi và giải thích ngay sau mỗi câu | Xong; chưa có số trẻ thật chơi |
| Sao và huy hiệu | Tối đa 12 sao + điểm, 5 huy hiệu | Xong |
| Hồ sơ từng bé | Tạo hồ sơ theo tên, lưu tiến trình, giữ kết quả tốt nhất, khởi động lại/xóa hồ sơ | Kiểm chứng bằng hồ sơ thử trong môi trường kiểm tra; dữ liệu thật trống theo thiết kế |
| Góc phụ huynh | Quy tắc kèm căn cứ Luật Trật tự, an toàn giao thông đường bộ 2024 và Nghị định 151/2024/NĐ-CP | Xong; khi nộp phải đối chiếu lại điều khoản trích dẫn |

Game trẻ em là phần bổ trợ giáo dục cho lứa tuổi nhỏ, không thay mô phỏng 3D và không thay thiết bị thật.
Chưa có file game riêng trong thư mục goal; game nằm ở artifact riêng, cần ghi rõ đường dẫn khi nộp kèm.

### 2.8. Tài liệu và gói sản phẩm đã có

| Nhóm | File / gói | Quy mô thật đã đếm |
|---|---|---|
| Bộ dụng cụ còi | `bo-dung-cu-coi-cong-cong-trinh.html` | 2 trang A4, 7 mục: linh kiện, GPIO, code, thử A–E, lịch, mẫu thư xin phép, hộp 3D |
| Thuyết minh bản thảo | `thuyet-minh-coi-cong-cong-trinh.md` + `.docx` | 7 trang PDF khi chuyển đổi, còn dư 3 trang cho hình + số đo; 17 ô trống §6 |
| Kịch bản video | `kich-ban-video-coi-cong-cong-trinh.md` | 7 cảnh, mục tiêu 4 phút 30 giây |
| Checklist nộp bài | `checklist-nop-bai-coi-cong-cong-trinh.md` | Hồ sơ bắt buộc, bằng chứng thiếu, việc 09–15/12 |
| Bản vẽ 3D | `.scad` + 3 STL + PDF bản vẽ + README + kiểm chứng | 23/23 điểm lỗ đạt; chưa in thật |
| Cây chức năng | `CAY-CHUC-NANG.md` | 10 nhánh, mỗi nhánh quản lý + điều hành |
| Mô hình phân công lớn | `MO-HINH-PHAN-CONG-LON.md` | 6 khối, 41 việc, 6 vai trò, 8 điểm kiểm tra |
| Bộ phân tầng | `phan-tang/` 11 file | 9.893 dòng, 0 dòng trống |
| Bản chi tiết V2 | `chi-tiet-v2/` 7 file | 6.568 dòng, 267 mục tick checklist |
| Tổ thẩm định | `TO-THAM-DINH.md` | 5 vai, 32 tiêu chí, ngưỡng 0 P0 + P1 ≤2 |
| Thẩm định game/đồ họa | Biên bản vòng 1–5 + bài chấm từng trục | Điểm 6,26 → 9,29/10 |
| Gói Google AI Studio | `goi-gg-studio/` | 42 file, 23.165 dòng; code export còn cảnh báo md5, xem §5 |
| Gói zip game | `goi-game-atgt.zip` | 3,0 MB, 37 file; code trong zip trùng md5 bản v6 |


---

## 3. YÊU CẦU THIẾT KẾ ĐÁP ỨNG CUỘC THI

### 3.1. Thể lệ cốt lõi phải đáp ứng

Cuộc thi Sáng kiến An toàn giao thông Việt Nam 2026 do Báo Dân trí tổ chức; trang thể lệ đã nghiên cứu 30/11/2026 và mở lại kiểm chứng trực tiếp 06/12/2026.
Trước khi nộp phải mở lại trang thể lệ một lần nữa, vì thể lệ có thể cập nhật sau ngày kiểm chứng.

| Hạng mục thể lệ | Yêu cầu | Sản phẩm này đáp ứng thế nào |
|---|---|---|
| Người dự thi | Công dân Việt Nam trong/ngoài nước hoặc người nước ngoài sống tại Việt Nam, từ 16 tuổi; ban tổ chức, giám khảo, ban thư ký không được dự thi | Nhóm phải tự xác nhận đủ tuổi và không thuộc diện cấm; file này không tự khẳng định thay nhóm |
| Sáng kiến đã đạt giải | Sáng kiến đã đạt giải tại cuộc thi khác không đủ điều kiện | Cam kết bản quyền phải ghi ý chưa đạt giải ở cuộc thi khác; không nộp lại ý đã đạt giải |
| Thời gian nhận bài | 17/09/2026 đến trước 15/12/2026, theo dấu bưu điện / thời gian email | Nộp email trước hạn 15/12, không để sát giờ cuối |
| Kênh nộp online | Email sangkienatgt@dantri.com.vn, tiêu đề `[Họ và Tên + Bài dự thi Sáng kiến ATGT 2026]` | Tiêu đề phải đúng mẫu, thay họ tên thật của người nộp |
| Dung lượng file | File nội dung dưới 5 MB; video dưới 25 MB hoặc gửi link YouTube | Xuất PDF cuối phải kiểm dung lượng; video mục tiêu 4 phút 30 giây, xuất 720p nếu vượt 25 MB |
| Nộp trực tiếp | Tòa soạn Báo Dân trí, số 2 Giảng Võ, phường Giảng Võ, TP. Hà Nội | Chỉ dùng khi nộp bản giấy; giữ biên nhận |
| Vòng sơ khảo | 16–22/12/2026, tối đa 30 bài mỗi chủ đề vào vòng sau | Hồ sơ phải tự đứng được khi giám khảo chỉ đọc giấy, không nghe trình bày |
| Bán kết | 23/12/2026–04/01/2027, có bình chọn online | Video và hình ảnh phải rõ, dễ chia sẻ, không lộ mặt học sinh chưa đồng ý |
| Chung kết | Tháng 01/2027, trình bày 6–8 phút | Chuẩn bị bản trình bày ngắn: vấn đề 1 phút, thiết bị 2 phút, số đo 2 phút, mô phỏng 1 phút, nhân rộng 1 phút |
| Giải thưởng | Tổng 255.000.000đ cho 3 chủ đề; mỗi hạng mục 1 Nhất 30 triệu, 1 Nhì 20 triệu, 2 Ba 10 triệu, 3 Khuyến khích 5 triệu, kèm giấy chứng nhận và cúp | Không ghi giải thưởng vào thuyết minh như thể đã đạt; chỉ là thông tin thể lệ |
| Liên hệ ban tổ chức | sangkienatgt@dantri.com.vn; Phạm Thị Việt Chinh 0339 729 886; Hoàng Thị Phượng 0904749232 | Chỉ liên hệ khi cần làm rõ thể lệ; số điện thoại chép đúng từ trang thể lệ đã kiểm chứng |

### 3.2. Ba chủ đề và lý do chọn chủ đề 3

| Chủ đề | Nội dung | Quan hệ với sản phẩm |
|---|---|---|
| 1 — “Đường đông vẫn thông” | Giảm ùn tắc, lưu thông thông suốt | Tình huống kẹt xe trước cổng có liên quan, nhưng sản phẩm không giải quyết ùn tắc toàn tuyến |
| 2 — “Đúng hàng — Đúng phương tiện” | Đúng làn, đúng loại phương tiện | Làn đi bộ trong mô phỏng có liên quan phụ |
| 3 — “Học đường — Học từ đường” | Giáo dục an toàn giao thông cho học sinh đi xe đạp điện, xe máy điện, xe gắn máy và học từ tình huống đường thật | **Chủ đề đăng ký:** thiết bị bảo vệ học sinh tại cổng trường thật + mô phỏng dạy học sinh học từ chính tình huống cổng trường + thi công cống |

Lý do chọn chủ đề 3 phải viết rõ trong thuyết minh: người hưởng lợi chính là học sinh, bài học rút ra từ đường thật trước cổng trường, và sản phẩm giáo dục đi kèm dạy đúng hành vi ngoài đời.
Không đăng ký hai chủ đề cùng một hồ sơ nếu thể lệ không cho phép; khi nộp chỉ chọn một chủ đề chính.

### 3.3. Hồ sơ bắt buộc và trạng thái từng món

| # | Món hồ sơ | Yêu cầu thiết kế / nội dung | Trạng thái 11/12/2026 |
|---:|---|---|---|
| 1 | Đơn đăng ký dự thi | Tải mẫu tại bit.ly/dangkySKATGT2026, điền đủ, ký | Chưa có file trong dự án |
| 2 | Bản cam kết bản quyền sở hữu trí tuệ | Cam kết ý tưởng/giải pháp chưa từng đạt giải tại cuộc thi khác, ký tên | Chưa có file; phải viết và ký |
| 3 | Bản thuyết minh Word/PDF ≤10 trang | Kèm hình minh họa, sơ đồ; mọi số đo kèm cỡ mẫu, ngày đo, điều kiện đo | Bản thảo 7 trang đã có; còn 17 ô trống §6; chưa xuất bản cuối |
| 4 | Demo sản phẩm | Thiết bị thật / sa bàn + video ≤5 phút, dưới 25 MB hoặc link YouTube; hoặc link prototype | Kịch bản video 4 phút 30 giây đã có; chưa quay |
| 5 | Hình ảnh minh họa | File ảnh dưới 5 MB: hộp thật, sa bàn cổng, mô phỏng 3D, sơ đồ đấu nối | Chưa có ảnh hộp thật; 4 ảnh tư liệu cổng trường chỉ dùng làm mẫu hình dáng, phải cân nhắc quyền dùng và tên trường khi công khai |
| 6 | Code và bản vẽ kèm theo | Code ESP32 đầy đủ, file `.scad`/STL, bản vẽ PDF, code mô phỏng 1 file HTML | Code còi nằm trong bộ dụng cụ HTML, chưa có `.ino` riêng; STL/SCAD đã có; code mô phỏng đã export nhưng còn cảnh báo md5 |
| 7 | Hóa đơn / chứng từ chi phí | Ghi tổng chi phí theo hóa đơn mua thật, thay khoảng giá tra | Chưa có hóa đơn trong hồ sơ |
| 8 | Thư xin phép thử có thời hạn | Gửi phường/công an + đơn vị thi công; chỉ treo tạm, tháo ngay khi yêu cầu | Mẫu thư đã có trong bộ dụng cụ; chưa xác nhận đã gửi |

Không nộp khi còn món bắt buộc chưa xong, trừ khi nhóm chủ động quyết nộp bản ghi rõ giai đoạn “thiết kế + demo mô hình, chưa thử tại cổng thật” và chấp nhận điểm thấp hơn ở tiêu chí bằng chứng.
Quyết định đó thuộc người dùng, không tự quyết thay.

### 3.4. Yêu cầu thiết kế thuyết minh ≤10 trang

Bản thảo hiện tại 7 trang, còn dư 3 trang cho hình và số đo; ngân sách trang phải giữ như sau:

| Phần | Nội dung bắt buộc | Ngân sách |
|---|---|---:|
| Mở đầu | Tên sáng kiến, chủ đề 3, nhóm thực hiện, tóm tắt 5–7 dòng | 0,5 trang |
| Vấn đề + tình huống thật | Điểm mù hai chiều, thi công cống mới, kẹt hàng mấy tiếng là lời kể, chưa có số đếm xe | 1 trang |
| Giải pháp + điểm mới | Nguyên lý còi/đèn/biển, ai không phải làm gì, điểm mới khá mới, tiền lệ nước ngoài | 1 trang |
| Thiết kế | Bảng linh kiện 278–380k, sơ đồ GPIO, cảnh báo ECHO 5 V, hộp 90×60×44 mm, logic code | 2 trang |
| Cách đo A–E | Giao thức 20+20+10 lượt, tiêu chí đạt, tiêu chí dừng thử, an toàn thử | 1 trang |
| Kết quả §6 | Bảng số thật, ngưỡng cuối, kết luận ĐẠT/CHƯA ĐẠT, log kích hoạt, đếm xe 30 phút | 1 trang |
| Chi phí + nhân rộng | Chi phí theo hóa đơn, lắp dưới 1 giờ, nhân rộng theo số cổng | 0,5 trang |
| Hạn chế nói thẳng | Proxy vật lớn, chưa in thử, ồn dân sát cổng, mưa/bụi, phạm vi chỉ cổng công trình | 0,5 trang |
| Mô phỏng + game | 3 cấp độ, 6 mục tiêu học tập, điểm thẩm định 9,29/10, trạng thái chưa chơi thử thật | 1 trang |
| Lộ trình + kết luận | Việc đã làm, việc còn lại, lời kêu gọi mỗi cổng công trình một chiếc còi | 0,5 trang |
| Hình + sơ đồ | Sơ đồ đấu nối, ảnh hộp/sa bàn, ảnh mô phỏng, bảng kết quả | 1 trang |
| **Tổng** | | **≤10 trang** |

Quy tắc viết thuyết minh:

- Mọi số trong thuyết minh, video và phiếu thử phải là cùng một bộ số thật; lệch một số là lỗi P0 khi thẩm định nội bộ.
- Số minh họa phải ghi rõ “minh họa”; số ước lượng phải ghi “ước lượng/proxy”; số đo thật phải ghi ngày đo và điều kiện đo.
- Không ghi tên trường, địa chỉ, đoạn cống, giờ tan học khi chưa được cung cấp và chưa quyết công khai.
- Không khẳng định “đầu tiên thế giới”, “chưa ai làm” tuyệt đối, “IP54 đã thử nước”, “đo được vật lớn >1 m”.
- Sau khi điền số thật phải kiểm lại số trang và dung lượng PDF dưới 5 MB trước khi gửi.

### 3.5. Yêu cầu thiết kế video demo ≤5 phút

Kịch bản mục tiêu 4 phút 30 giây, dư 30 giây đệm; quay dự kiến 11–12/12 sau khi có số thật.

| Cảnh | Thời lượng | Nội dung bắt buộc |
|---|---:|---|
| 1. Mở đầu — vấn đề | 35 giây | Sa bàn cổng trường + cổng công trình, rào tôn, xe tải mô hình, học sinh mô hình |
| 2. Điểm mù minh họa | 30 giây | Góc học sinh và góc tài xế; xe chỉ xuất hiện khi ra tới mép đường |
| 3. Giới thiệu thiết bị | 40 giây | Hộp thật trên tay, mặt cảm biến, đèn, còi, biển; chữ chi phí 278.000–380.000đ |
| 4. Cách hoạt động | 30 giây | Sơ đồ đấu nối, code logic lọc, cận cảm biến HC-SR04 + PIR |
| 5. Thử nghiệm xe mô hình | 70 giây | 2–3 lượt xe ra thấy đèn + nghe còi, 1 lượt người đi ngang còi không kêu, bảng số thật A–E |
| 6. Mưa/bụi + nút tay | 30 giây | Xịt nước nhẹ, lặp 1 lượt; tay bảo vệ bấm nút, còi kêu ngay |
| 7. Kết + kêu gọi | 35 giây | Toàn cảnh sa bàn, học sinh mô hình dừng khi đèn nháy, tên sáng kiến + chủ đề 3 |

Quy tắc quay: không quay mặt học sinh khi chưa có đồng ý bằng văn bản của phụ huynh; không quay xe tải thật ra khi học sinh đang ở cổng; mọi con số lời thoại lấy từ §6 thuyết minh; kiểm tra video ≤5 phút, dưới 25 MB hoặc gửi link YouTube; còi và lời thoại nghe rõ, chữ trên màn hình đọc được.

### 3.6. Yêu cầu thiết kế sản phẩm để chấm điểm cao

Tiêu chí chấm chi tiết của ban tổ chức phải đối chiếu lại trên trang thể lệ trước khi nộp; dưới đây là yêu cầu thiết kế nội bộ suy ra từ thể lệ, vòng thẩm định và tổ thẩm định của dự án, không mạo danh thang điểm chính thức.

| Nhóm tiêu chí | Yêu cầu thiết kế | Bằng chứng phải có trong hồ sơ |
|---|---|---|
| Cần thiết thực tế | Giải quyết điểm mù cổng công trình trước cổng trường, tình huống đang xảy ra | Mô tả tình huống thật, vụ việc thật đã công bố, không bịa số đếm xe |
| Tính mới | Tổ hợp linh kiện rẻ ở Việt Nam + cảnh báo người đi bộ + mô phỏng dạy hành vi | So sánh tiền lệ nước ngoài, nói đúng “khá mới” |
| Khả thi chế tạo | Linh kiện mua được 1–2 ngày, hộp in FDM phổ thông, lắp dưới 1 giờ | Bảng linh kiện + giá + hóa đơn, STL/SCAD, ảnh hộp thật |
| An toàn điện và vận hành | ECHO qua chia áp, còi qua transistor, dừng thử khi nóng/khét/nước vào | Sơ đồ GPIO, cảnh báo an toàn, tiêu chí dừng thử |
| Hiệu quả đo được | Bài A ≥19/20, B ≤2/20, C <1 giây, D ≥20 m, E ghi số thật | Bảng §6 điền đủ, phiếu thử từng lượt, log kích hoạt |
| Dễ dùng | Học sinh/tài xế không thao tác, bảo vệ chỉ bấm nút khi lỗi | Video cảnh xe ra + người đi ngang không báo giả |
| Chi phí và nhân rộng | 278–380k/bộ, nhân rộng theo số cổng, tháo tạm được | Hóa đơn thật, thời gian lắp thật, mẫu thư xin phép |
| Giáo dục | Mô phỏng 3 cấp độ, 6 mục tiêu học tập, game 29 câu | Ảnh/video mô phỏng, điểm thẩm định 9,29/10, kết quả chơi thử thật khi có |
| Trung thực | Hạn chế nói thẳng, proxy ghi rõ, ô trống không điền số ước đoán | Mục hạn chế trong thuyết minh, checklist trạng thái thật |
| Trình bày | Thuyết minh ≤10 trang, video ≤5 phút, hình rõ, số khớp nhau | PDF dưới 5 MB, video dưới 25 MB hoặc YouTube |

Ngưỡng thẩm định nội bộ trước khi nộp: 0 lỗi P0, P1 ≤2 và sửa xong mới giao; điểm trung bình ≥8/10 mới coi là đạt, ≥7 là đạt có điều kiện.
Lỗi P0 nội bộ gồm: ghi tên trường trong mô phỏng, cảnh tai nạn/máu me, ECHO 5 V nối thẳng ESP32, bịa số vào 17 ô trống, hộp không vừa board, thuyết minh quá 10 trang, video quá 5 phút.

### 3.7. Lịch 11–15/12/2026 và phân công

Ngày 11/12 là ngày cuối khung đo bù; hạn nộp 15/12 còn 4 ngày tính từ 11/12.

| Ngày | Việc | Ai làm | Đầu ra |
|---|---|---|---|
| 11/12 | Chốt kết quả thử A–E hoặc chốt phương án dự phòng; chốt định nghĩa bài C; đo board/cảm biến thật; xác nhận thư xin phép | Người dùng + nhóm thử; CLB ghi lại quyết định | Số thật hoặc quyết định dự phòng bằng văn bản |
| 11–12/12 | Lắp mạch, nạp code, in hộp bản cuối sau khi đo board, thử sa bàn, đếm xe tải 30 phút giờ cao điểm | Nhóm thử + thợ in 3D | Hộp thật, ảnh hộp, số đếm xe |
| 11–12/12 | Quay video 4 phút 30 giây theo kịch bản, chụp ảnh hộp + sa bàn + mô phỏng | Người dùng quay; CLB kiểm số khớp §6 | Video dưới 25 MB hoặc link YouTube, ảnh dưới 5 MB |
| 12–13/12 | Viết lại thuyết minh §6 theo số thật hoặc phương án dự phòng, kiểm ≤10 trang, xuất PDF | CLB viết; tổ thẩm định chấm | PDF cuối dưới 5 MB |
| 13–14/12 | Thẩm định cuốn chiếu, sửa tối đa 2 lượt, chốt hồ sơ ngày 14/12 | Tổ thẩm định 5 vai; người dùng quyết cuối | Biên bản chốt, hồ sơ đủ món |
| 15/12 | Gửi email nộp bài đúng tiêu đề, giữ biên nhận / ảnh chụp màn hình gửi | Người dùng gửi | Email đã gửi trước hạn |

Phân công theo vai trò, không bịa tên người thật:

- **Người dùng (quyết cuối):** 8 việc chỉ người dùng làm được — quyết tên trường có/không trong hồ sơ, đo/thử thật, đưa linh kiện, gửi thư xin phép, mời học sinh chơi thử, quay video, ký đơn + cam kết, gửi email nộp bài.
- **CLB / master điều phối:** viết và tổng hợp tài liệu, code mô phỏng, checklist, kiểm số khớp nhau, điều phối thẩm định.
- **Tổ thẩm định 5 vai:** tổng quan, chuyên môn an toàn giao thông, kỹ thuật, người dùng/học sinh, điều hành chốt; chỉ chấm và quyết, không viết lại thay người làm.
- **Nhóm thử / thợ:** lắp mạch, thử A–E, đếm xe, lắp sa bàn.
- **Thợ in 3D:** in mặt cảm biến + nắp trước, lắp thử board, in bản cuối sau khi đo thật.
- **Học sinh thử chơi:** chơi mô phỏng không hướng dẫn dài, trả lời khảo sát hứng thú; cần đồng ý phụ huynh nếu quay hình.

### 3.8. Yêu cầu kỹ thuật không được phá vỡ

1. Biển cổng trong mô phỏng chỉ ghi “CỔNG TRƯỜNG”; không ghi tên trường cụ thể nào.
2. Mô phỏng không dùng mạch ESP32; thiết bị thật mới dùng ESP32.
3. Đi bộ trong game 2,4 m/s, mưa 2,0 m/s, Shift chạy 4,4 m/s.
4. NHÌN đủ 1,6 giây đứng yên trong vạch mới cộng điểm và được qua đường.
5. Vùng điểm mù đúng chiều: trước đầu xe bị phạt, sau đuôi không bị phạt oan.
6. Ô vàng nằm ngoài vùng mù và phải đứng yên đủ 1,5 giây mới được điểm chờ xe.
7. Còi + đèn chớp khi xe tải ra; làm sai chỉ hiện “Chưa an toàn — vì sao?”, không tai nạn, không máu me.
8. Nút bấm ≥48×48 px, chữ ≥15 px, màn bắt đầu ≤60 từ, giao diện tiếng Việt.
9. ECHO HC-SR04 qua cầu chia áp 1kΩ + 2kΩ; cấm nối thẳng vào ESP32.
10. Không bịa số đo thật vào bất kỳ ô trống nào.


---

## 4. HƯỚNG PHÁT TRIỂN

### 4.1. Giai đoạn v1 — hiện tại, trước hạn nộp 15/12/2026

Mục tiêu v1: sản phẩm chơi được, đúng luật, đúng cảnh cổng trường + công trình; thiết bị thiết kế xong và sẵn sàng thử thật.
Đã đạt: mô phỏng thẩm định 9,29/10 sau 5 vòng; bộ dụng cụ còi, bản vẽ 3D, thuyết minh bản thảo 7 trang, kịch bản video, checklist, cây chức năng, mô hình phân công, bộ phân tầng 9.893 dòng, bản chi tiết V2 6.568 dòng.
Chưa đạt: số thử còi thật, đo board thật, in hộp bản cuối, thư xin phép xác nhận, video, ảnh hộp thật, đơn + cam kết, học sinh thật chơi thử.
Việc v1 còn lại nằm ở lịch 11–15/12 tại §3.7; không mở thêm tính năng lớn trong v1 nếu làm chậm hồ sơ nộp bài.

### 4.2. Giai đoạn v2 — chuẩn hóa đồ họa, gameplay và bằng chứng

Thời gian dự kiến: ngay sau khi nộp bài, hoặc song song phần không ảnh hưởng hồ sơ nếu còn người làm.
Mục tiêu: vòng thẩm định 6 đạt **≥9,5/10, cả 5 chuyên gia ≥9,0/10, 0 P0, P1 = 0**.

Việc v2 bắt buộc:

- Sửa hết 2 lỗi P1 + 22 lỗi P2 còn lại của vòng 5, danh sách đầy đủ trong biên bản vòng 5 mục 5.
- Độ khó cấp 3 đổi cấu trúc thật: đợt sóng kẹt xe đồng loạt hoặc làn xe chạy thật; đo lại công khai script + seed, mục tiêu cửa sổ an toàn ≤35%; sửa comment sai số trong code.
- Cụm điều khiển mobile gỡ 2 nút âm lượng khỏi hàng phụ, đưa về khoảng 255 px; sửa bình luận code ghi sai số nút.
- Chuẩn hóa code mô phỏng: 1 file HTML duy nhất, Three.js, không thêm thư viện, không chia file; tách rõ 3 lớp hiển thị / luật chơi / âm thanh; bỏ code chết; đặt tên biến nhất quán.
- Đồ họa đẹp hơn nữa nhưng giữ FPS máy yếu: nắng ấm + bóng mềm, trời gradient 3 tầng + mây 3D, cây nhiều tầng lá, cỏ/hoa 3D, đường có vá/nứt/hằn bánh xe, ngói bóng từng viên, cột vân đá, kính phản chiếu, xe có gương/biển số/đèn/ống xả; giới hạn vật castShadow vì vòng 5 cảnh báo khoảng 278 ống ngói castShadow là rủi ro FPS.
- Âm thanh phân biệt rõ: còi xe kẹt dời về 262 Hz hoặc 523 Hz để khác còi công trình 311 Hz; nghe thử bịt mắt 10 lần, đạt ≥9/10 mới coi là xong.
- Thiết bị thật: đo board, in hộp bản cuối, thử A–E đủ lượt, lắp thử tại cổng có phép, ghi log kích hoạt, đếm xe 30 phút giờ cao điểm.
- Chơi thử thật: 2–3 học sinh chơi không hướng dẫn dài; đo thời gian chơi, chơi lại, qua cấp 1, khảo sát 5 mức.
- Export lại code mô phỏng bản live mới nhất và đối chiếu md5 trước khi gửi bất kỳ gói nào ra ngoài, xử lý cảnh báo export v7 trùng md5 v6 tại §5.

Kiểm chứng v2: đội thẩm định chấm vòng 6 trên 1 snapshot duy nhất, ghi số dòng/byte/md5 trước khi chấm; kiểm từng mục bằng grep/dòng code + tính toán Node, không nghiệm thu bằng lời; kèm kiểm tra hồi quy điểm cuối để đợt sửa không sinh lỗi mới.

### 4.3. Giai đoạn v3 — môi trường game sống động + thiết bị thử thật tại cổng

Mục tiêu v3: từ một game một cảnh thành môi trường giáo dục an toàn giao thông sống động, giáo viên dùng được trong tiết học, thiết bị thật thử được tại nhiều cổng.

Tính năng v3 dự kiến, mỗi tính năng phải qua thẩm định riêng, không làm ồ ạt:

- **Nhiều nhân vật:** bạn cùng lớp đi bộ, cô giáo trực cổng cầm biển STOP, công nhân công trình, người đi xe đạp; mỗi nhân vật có hành vi riêng để học sinh quan sát làm đúng/sai.
- **Nhiều cảnh:** tan học buổi chiều, trời mưa, đường làng hẹp, ngã tư có đèn tín hiệu; mỗi cảnh dạy một quy tắc khác nhau, không lặp cảnh cổng trường.
- **Bảng xếp hạng + huy hiệu:** sao theo hành vi thật, không thưởng tốc độ; huy hiệu “Nhìn đủ 3 hướng”, “Chờ xe tải”, “Đi đúng làn”; bảng xếp hạng trong lớp chỉ ghi tên, không thu thập thông tin cá nhân.
- **Giáo viên theo dõi tiến trình:** màn tổng kết sau mỗi lượt gồm số lỗi, lỗi nào, giải thích tại sao; dữ liệu chỉ lưu trên máy lớp, không cần tài khoản.
- **Chơi theo nhóm:** 2 học sinh thay phiên một lượt, người xem được “nhắc bạn” 1 lần; hoặc cả lớp cùng đoán “đi tiếp hay dừng” khi xe tải sắp ra.
- **Âm thanh sống động:** còi công trình, còi xe, tiếng mưa, bước chân, nhạc nền nhẹ; nút tắt tiếng được nhớ sau tải lại, thanh trượt âm lượng đồng bộ.
- **Thiết bị v3:** hộp chống nước thử phun thật, nguồn dự phòng khi mất điện, ghi log xuất file, chỉnh ngưỡng bằng nút hoặc ứng dụng đơn giản, biển sáng LED thay decal tĩnh nếu chi phí vẫn trong tầm trường học.
- **Thử thật tại cổng:** lắp thử có phép trong giờ học sinh đến/về, ghi số lượt báo đúng/báo giả ngoài đời, khảo sát dân sát cổng về ồn, tháo dỡ và báo cáo sau thử.

Kiểm chứng v3: vòng thẩm định 7–10, mỗi vòng thẩm định → cải tiến → thẩm định lại; dừng khi cả 5 chuyên gia ≥9,5/10 hoặc hết 10 vòng thì báo người dùng quyết chấp nhận, sửa tiếp hay cắt phần lỗi.
Mỗi đợt tính năng tối đa 2 lượt sửa; sau lượt 2 vẫn chưa đạt thì cắt phần lỗi khỏi hồ sơ hoặc ghi rõ “chưa đạt, đang hoàn thiện”.

### 4.4. Mở rộng trường khác và nhân rộng

- Mỗi cổng công trình một bộ còi; trường khác chỉ cần đo lại vị trí treo, tầm cảm biến và giờ kêu cho phù hợp cổng của mình.
- Gói nhân rộng gồm: bộ dụng cụ HTML, code `.ino` riêng, file STL/SCAD, bản vẽ PDF, phiếu thử A–E, mẫu thư xin phép, mô phỏng 3D 1 file HTML, game trẻ em, hướng dẫn giáo viên 1 trang.
- Không nhân rộng bằng cách ghi tên trường mẫu vào mô phỏng; mô phỏng giữ biển “CỔNG TRƯỜNG” để trường nào cũng dùng được.
- Trước khi nhân rộng phải có số thử thật ít nhất một cổng: bài A–E, log kích hoạt, khiếu nại ồn, thời gian lắp thật, chi phí hóa đơn thật.
- Nếu nhiều cổng cùng thi công, ưu tiên cổng có học sinh đi bộ đông nhất và điểm mù che khuất nhất, không lắp dàn trải khi chưa đo hiệu quả cổng đầu tiên.
- Dữ liệu học sinh chơi game chỉ lưu trên máy lớp; không thu thập họ tên đầy đủ, địa chỉ, hình ảnh mặt học sinh khi chưa có đồng ý phụ huynh.

### 4.5. Lộ trình tổng hợp

| Giai đoạn | Mốc | Tiêu chí qua giai đoạn |
|---|---|---|
| v1 hiện tại | Nộp bài trước 15/12/2026 | Hồ sơ đủ món bắt buộc; số thật hoặc ghi rõ giai đoạn thiết kế + demo; thẩm định nội bộ 0 P0 |
| v2 chuẩn hóa | Vòng thẩm định 6 | ≥9,5/10, cả 5 chuyên gia ≥9,0, P1 = 0, chơi thử thật 2–3 học sinh |
| v3 sống động | Vòng thẩm định 7–10 + thử cổng thật | Cả 5 chuyên gia ≥9,5 hoặc hết 10 vòng báo người dùng quyết; có log thử cổng thật |
| Nhân rộng | Trường/cổng thứ hai | Có số thử cổng đầu tiên, gói nhân rộng đầy đủ, thư xin phép từng nơi |

---

## 5. RỦI RO + TRUNG THỰC

### 5.1. Mười bảy ô trống §6 — rủi ro lớn nhất trước hạn nộp

Thuyết minh bản thảo còn **17 ô trống cần số đo thật**, chủ yếu ở §6 và §9:

- Bài A phát hiện đúng: __/20, mục tiêu ≥19/20;
- Bài B báo giả: __/20, mục tiêu ≤2/20;
- Bài C thời gian báo trung bình / lâu nhất: __ giây / __ giây, mục tiêu <1 giây;
- Bài D nghe rõ còi / nhìn rõ đèn: __ m / __ m, mục tiêu ≥20 m;
- Bài E mưa/bụi: __/10;
- Ngưỡng cuối: HOLD_MS = __ ms, tầm PIR = __ m;
- Kết luận ĐẠT / CHƯA ĐẠT và đã sửa gì;
- Số lần kích hoạt log và số báo đúng nếu đã lắp thử;
- Số lượt xe tải thật ra/vào trong 30 phút giờ cao điểm;
- Trạng thái đo board/cảm biến thật;
- Trạng thái thư xin phép thử.

Khung thử gốc 07–09/12 đã hết mà chưa có kết quả nào được báo; khung đo bù đến 11/12.
Không điền số ước đoán vào các ô này, không viết như thể đã thử xong.
Nếu không thử được, phương án dự phòng đã đề xuất để người dùng chốt gồm hai điểm: (1) bài C đo đến lúc đèn sáng; (2) §6 chuyển sang số đo bàn và ghi rõ ngưỡng là ước lượng, không ghi như đã thử thật.
Chưa có quyết định của người dùng thì không tự sửa thuyết minh theo phương án dự phòng.

### 5.2. Chưa đo board, chưa in hộp bản cuối

Kích thước hộp và cảm biến lấy theo datasheet chuẩn, chưa đo linh kiện thật.
Board ESP32 DevKit V1 có biến thể 30 chân và 38 chân; mua nhầm mẫu hoặc đo lệch 1–2 mm là hộp không vừa board.
Hộp chưa in thử thật; IP54 chỉ là theo thiết kế, chưa thử phun nước.
File `gia-treo.stl` chứa 3 vật rời; in nguyên file mà không tách trong slicer sẽ in thừa mặt cảm biến.
Cách giảm rủi ro: chốt đúng một mẫu ESP32 30 chân, đo board + cảm biến bằng thước kẹp, in mặt cảm biến + nắp trước lắp thử, rồi mới in bản cuối.

### 5.3. Thư xin phép và pháp lý lắp thử

Mẫu thư xin phép thử có thời hạn đã có trong bộ dụng cụ, gửi phường/công an + đơn vị thi công.
Chưa xác nhận thư đã gửi hay đã có trả lời.
Nội dung cam kết trong thư: chỉ treo tạm, không lắp cố định vĩnh viễn, chỉ bật giờ thi công và giờ học sinh đến/về, còi chỉ kêu 15 giây mỗi lượt, ghi log đối chiếu khiếu nại, tháo dỡ ngay khi hết thi công hoặc khi có yêu cầu.
Không lắp tại cổng thật, không quay xe tải thật ra cổng khi chưa có phép và chưa bảo đảm an toàn học sinh.
Không quay mặt học sinh khi chưa có đồng ý bằng văn bản của phụ huynh.

### 5.4. Mâu thuẫn định nghĩa bài C

Hai nguồn trong dự án đang mâu thuẫn:

- Mô hình phân công ghi bài C đo độ trễ đến lúc **còi kêu**;
- Thuyết minh §5 và bộ phân tầng tầng 05 ghi đo đến lúc **đèn sáng**;
- File chi tiết V2 khối F chọn đo đến đèn sáng và ghi rõ điểm khác.

Nếu không chốt một định nghĩa duy nhất trước khi đo bù, số bài C không so được với ngưỡng <1 giây và video, thuyết minh, phiếu thử sẽ lệch nhau.
Đề xuất chốt: đo đến lúc đèn sáng, theo thuyết minh + khối F; người dùng hoặc tổ thẩm định chốt chính thức trước khi đo.
Sau khi chốt phải sửa đồng bộ mọi tài liệu còn ghi định nghĩa cũ.

### 5.5. File export mô phỏng v7 trùng md5 v6

Hệ thống ghi bản live v7 của mô phỏng, lượt nâng cấp đồ họa “đẹp hơn nữa”, đã lưu 22:34 ngày 09/12/2026.
Nhưng file export lấy ra có md5, số dòng và số byte **trùng hệt bản v6**: 3.406 dòng, 1.366.679 byte.
Nghĩa là file export chưa thể hiện được thay đổi đồ họa của v7, hoặc export lấy nhầm bản cũ.
Gói Google AI Studio và gói zip game đều đã ghi cảnh báo này; không được nói các gói đó “đã gồm nâng cấp đồ họa v7”.
Cách xử lý: mở bản live kiểm tra bằng mắt có nắng ấm, mây phồng, ngói bóng, kính phản chiếu không; export lại bản live mới nhất; đối chiếu md5 mới khác md5 v6 rồi mới gửi gói ra ngoài.

### 5.6. Rủi ro kỹ thuật và vận hành khác

| Rủi ro | Hậu quả | Cách giảm đã thiết kế |
|---|---|---|
| Báo giả nhiều | Dân sát cổng khó chịu, học sinh mất tin vào còi | Hai cảm biến cùng thấy + hiện diện 0,5 giây; bài B ≤2/20; chỉnh ngưỡng đo lại từ đầu |
| Không báo khi xe ra | Nguy hiểm trực tiếp, mất niềm tin | Nút bấm tay bảo vệ; dừng thử nếu 3 lượt liên tiếp không sáng đèn |
| Ồn với dân sát cổng | Khiếu nại, bị yêu cầu tháo | Còi 15 giây/lượt, giới hạn giờ kêu, ghi log đối chiếu; bot dân gần cổng chấm “không phiền” 2/10 |
| Mưa/bụi làm HC-SR04 sai | Báo giả hoặc không báo | Bài E thử mưa/bụi; dự phòng PIR làm chính, siêu âm làm phụ |
| ECHO 5 V hỏng ESP32 | Cháy board, mất thiết bị thử | Cầu chia áp 1kΩ + 2kΩ bắt buộc, cảnh báo in đậm trong bộ dụng cụ |
| Hộp nóng, nước vào | Hỏng mạch, nguy cơ chập | Gland PG7, lỗ thoát nước, mái che 30°; dừng thử khi nóng/khét/nước vào |
| Độ khó cấp 3 trong game dễ hơn cấp 2 | Học sinh học sai mức nguy hiểm | Đổi cấu trúc cấp 3, đo Node công khai script + seed, mục tiêu ≤35% |
| Cụm nút mobile 311 px | Che màn hình, trẻ khó bấm | Gỡ nút âm lượng khỏi hàng phụ, về khoảng 255 px, nút ≥48 px |
| FPS máy yếu sau nâng cấp đồ họa | Giật khi mưa + kẹt xe | Giới hạn castShadow, kiểm FPS máy trường thật |
| Audit chụp ảnh nền tảng timeout | Không có ảnh render kiểm chứng | Chấm bằng code + Node, ghi rõ chưa xác nhận bằng hình ảnh; chơi thử máy thật |

### 5.7. Rủi ro hồ sơ và trình bày

- Thuyết minh quá 10 trang sau khi chèn hình và số đo: phải kiểm số trang sau mỗi lần sửa.
- Video quá 5 phút hoặc quá 25 MB: giữ mục tiêu 4 phút 30 giây, xuất 720p nếu cần.
- Số trong video lệch số §6: kiểm khớp từng con số trước khi nộp.
- Ghi tên trường, địa chỉ, mặt học sinh khi chưa quyết công khai và chưa có đồng ý: mặc định không ghi, không quay.
- Khẳng định quá mức “đầu tiên”, “đã thử thật”, “IP54 đã đạt”: chỉ ghi đúng bằng chứng đã có.
- Nộp sát hạn 15/12: gửi sớm ngày 14/12 nếu hồ sơ đã chốt, giữ ảnh chụp màn hình email đã gửi.
- Thể lệ thay đổi sau ngày kiểm chứng 06/12: mở lại trang thể lệ trước khi gửi.

### 5.8. Danh sách việc chỉ người dùng làm được

1. Gửi kết quả thử bài A–E, hoặc xác nhận “chưa thử được” và chốt phương án dự phòng.
2. Chốt định nghĩa bài C: đèn sáng hay còi kêu.
3. Đo board ESP32 + cảm biến thật, xác nhận đúng mẫu DevKit V1 30 chân và khớp hộp 90×60×44 mm.
4. Xác nhận thư xin phép thử đã gửi chưa, gửi cho ai, ngày nào, trả lời ra sao.
5. Chơi thử mô phỏng trên máy/điện thoại thật; cho 2–3 học sinh chơi thử không hướng dẫn; gửi kết quả.
6. Quay video demo, chụp ảnh hộp thật + sa bàn, bảo đảm đồng ý quay hình nếu có học sinh.
7. Ký đơn đăng ký + cam kết bản quyền.
8. Gửi email nộp bài trước 15/12/2026 và giữ biên nhận.

Không việc nào trong danh sách trên được tự làm thay bằng số ước đoán hay chữ ký thay.

---

## 6. CHECKLIST CHỐT TRƯỚC KHI NỘP

- [ ] Đã chốt kết quả thử A–E thật, hoặc đã chốt phương án dự phòng bằng quyết định rõ ràng.
- [ ] Đã chốt định nghĩa bài C và sửa đồng bộ thuyết minh, phiếu thử, kịch bản video, chi tiết V2 khối F.
- [ ] Đã đo board + cảm biến thật, in hộp bản cuối vừa board, lắp mạch, nạp code.
- [ ] Đã xác nhận thư xin phép thử; nếu quay cổng thật thì đã có phép.
- [ ] Thuyết minh điền đủ 17 ô trống hoặc ghi rõ giai đoạn chưa thử thật; kiểm ≤10 trang; PDF dưới 5 MB.
- [ ] Video ≤5 phút, dưới 25 MB hoặc link YouTube; số trong video khớp §6; không mặt học sinh chưa đồng ý.
- [ ] Ảnh hộp thật + sa bàn + mô phỏng, mỗi file dưới 5 MB.
- [ ] Đơn đăng ký + cam kết bản quyền đã điền, ký.
- [ ] Hóa đơn linh kiện thật đã kèm, tổng chi phí ghi theo hóa đơn.
- [ ] Code `.ino` riêng đã xuất, ghi phiên bản; code mô phỏng export lại và md5 khác bản cũ nếu đã nâng cấp.
- [ ] Tổ thẩm định chấm chốt ngày 14/12: 0 P0, P1 ≤2 đã sửa, hoặc ghi rõ phần chưa đạt.
- [ ] Mở lại trang thể lệ kiểm chứng lần cuối trước khi gửi.
- [ ] Email đúng địa chỉ sangkienatgt@dantri.com.vn, đúng tiêu đề `[Họ và Tên + Bài dự thi Sáng kiến ATGT 2026]`, gửi trước 15/12/2026, giữ biên nhận.

---

## 7. TÀI LIỆU NGUỒN ĐÃ TỔNG HỢP VÀO FILE NÀY

File này tổng hợp từ các tài liệu đã có trong `~/workspace/goals/traffic-safety-project-with-esp32-and-iot/files/`, không viết lại số liệu từ trí nhớ:

- `coi-cong-cong-trinh/thuyet-minh-coi-cong-cong-trinh.md` — vấn đề, tình huống thật, linh kiện, GPIO, hộp 3D, thử A–E, 17 ô trống, hạn chế.
- `coi-cong-cong-trinh/checklist-nop-bai-coi-cong-cong-trinh.md` — hồ sơ bắt buộc, thể lệ, lịch 09–15/12, liên hệ ban tổ chức.
- `coi-cong-cong-trinh/kich-ban-video-coi-cong-cong-trinh.md` — 7 cảnh video 4 phút 30 giây, quy tắc quay.
- `coi-cong-cong-trinh/bo-dung-cu-coi-cong-cong-trinh.html` — bộ dụng cụ, code đầy đủ, mẫu thư xin phép.
- `coi-cong-cong-trinh/kiem-chung.md` + bản vẽ PDF + STL/SCAD — kiểm chứng hộp 23/23 điểm lỗ.
- `mo-phong-3d-ai-studio.md` — 6 mục tiêu học tập, kịch bản mô phỏng 3 cấp độ, prompt AI Studio, tiêu chí chấp nhận.
- `CAY-CHUC-NANG.md` — 10 nhánh chức năng, quản lý + điều hành, các ý đã bỏ.
- `MO-HINH-PHAN-CONG-LON.md` — 6 khối, 41 việc, 6 vai trò, 8 điểm kiểm tra, đường găng 09–15/12.
- `phan-tang/` — bộ phân tầng 9.893 dòng, 10 nhánh, 6 tầng mỗi nhánh.
- `chi-tiet-v2/` — bản chi tiết 6.568 dòng, 267 mục tick, phát hiện mâu thuẫn bài C.
- `TO-THAM-DINH.md` — tổ thẩm định 5 vai, 32 tiêu chí, ngưỡng P0/P1/P2.
- `THAM-DINH-GAME-DO-HOA-VONG-1.md` đến `VONG-5.md` — điểm 6,26 → 7,06 → 7,66 → 8,20 → 9,29/10, lỗi còn lại.
- `goi-gg-studio/HUONG-DAN-GG-STUDIO.md` + `GOI-DAY-DU.md` — gói gửi AI Studio và cảnh báo export v7 trùng md5 v6.
- Định hướng phát triển trong gói zip game — lộ trình v1 → v2 → v3, tiêu chí chuyên nghiệp, điều cấm đổi.

Khi số liệu trong các file nguồn thay đổi, phải cập nhật file này cùng lúc, đặc biệt: kết quả thử A–E, ngưỡng cuối, đo board, thư xin phép, hóa đơn, điểm thẩm định vòng 6 trở đi, md5 code mô phỏng mới nhất.
