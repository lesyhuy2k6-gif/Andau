# ĂnĐâu · Những việc đáng làm tiếp cho trợ lý

**Ưu tiên tiếp theo là xác minh thực đơn theo chi nhánh và ngày cập nhật.** Biết tên món giúp người dùng chọn ăn gì. Muốn chốt được bữa ăn, họ còn cần biết quán nào có món, giá bao nhiêu và thông tin đó có từ lúc nào.

## Những gì đã có

- Trong **Hỏi AI**, thử “món gì có cá á” rồi “có cả thịt lợn và thịt bò thì sao”. Trợ lý chuyển sang món có cả hai loại thịt. **Tách thành hai món** giúp hai người ăn khác nhau.
- Thử “thay bò bằng gà”, “thêm trứng” và “thèm cá”. Câu thay thế giữ các nguyên liệu khác. Câu thêm nối nguyên liệu vào yêu cầu cũ. Câu cuối chuyển chủ đề.
- Với “nhà có trứng và cà chua, nấu gì trong 15 phút?”, mở **Cách nấu**, chọn số người, tích thứ đã có rồi sao chép danh sách còn thiếu.
- Bấm **Thích** và **Không hợp** trên vài món, chọn **Gợi ý theo gu vừa chọn**. Trợ lý học trong phiên. Bấm lại để sửa một lựa chọn, mở **Trò chuyện mới** để xóa các phiếu.
- Vào **Đọc thực đơn**, nhập tên và giá mỗi món một dòng, chọn **Đọc giá → Hỏi theo thực đơn này**. Với bún bò 45k và trà tắc 12k, hỏi “2 người 120k kèm nước” sẽ được 114k. Xem phép tính rồi chọn **Áp dụng vào phiếu** nếu đồng ý.

## Sáu ý tưởng cho các phiên bản sau

Mỗi hàng là một đề xuất, kèm một tình huống có thể dùng để nghiệm thu.

| Thứ tự | Điều người dùng cần | Cách làm và điều kiện kiểm tra |
| --- | --- | --- |
| 1 | “Quán chỉ còn một phần bún, đổi phần của mình thôi.” | Giữ nguyên lựa chọn của người còn lại, tìm món thay thế và cho xem chênh lệch trước khi đổi. Hai tô bún 45k và hai trà tắc 12k hết 114k. Đổi một tô bún thành cơm 40k thì còn 109k. |
| 2 | “Ở Hà Tĩnh, quán nào chắc có bún bò giò heo?” | Lưu tên quán, chi nhánh, dòng thực đơn, nguồn và ngày cập nhật. Chỉ gắn nhãn đã thấy trên menu khi có bằng chứng cho đúng món. Nếu chỉ có chữ “bún bò”, đưa nút gọi hỏi giò heo. |
| 3 | “Hôm nay còn 200 g thịt bò, 2 quả trứng, mai mới đi chợ.” | Tách số lượng, đơn vị và nguyên liệu, so với định lượng theo khẩu phần. Ghi rõ phần còn thiếu, xếp món dùng được đồ sẵn có trước. Không tự suy đoán độ tươi của đồ ăn. |
| 4 | “Bốn người, một người ăn chay và một người tránh tôm.” | Thu điều kiện riêng từng người, gợi ý món dùng chung hoặc chia phần, cho xem ai chưa có món. Kiểm tra riêng nước dùng, mắm và nguy cơ tiếp xúc chéo với quán. |
| 5 | “Mình muốn đổi món thứ hai, các món còn lại giữ nguyên.” | Cho ghim từng món khi tạo thực đơn vài ngày. Mỗi lần thay, tính lại đúng phần đi chợ và ngân sách thay đổi. Cho hoàn tác một bước. |
| 6 | “Tối ni có chi ngon, quán mô gần đây?” | Xây bộ câu thử phương ngữ, lỗi gõ, giọng nói và câu có nhiều yêu cầu. Khi cần hiểu câu lạ, mô hình ngôn ngữ có thể đề xuất các trường món, mốc, giá, đồ kiêng. Ứng dụng kiểm tra lại bằng dữ liệu có nguồn trước khi hiển thị kết quả. |

## Thứ tự triển khai đề xuất

1. **Làm trước trên trình duyệt** các mục 1 và 3. Tận dụng bộ đọc thực đơn và công thức hiện có, không cần chi phí gọi mô hình bên ngoài.
2. **Thử ở Hà Tĩnh** mục 2 với một nhóm quán có thực đơn được phép sử dụng. Đo tỷ lệ gợi ý chỉ ra đúng dòng thực đơn và đúng chi nhánh. Chỉ mở rộng khi có cách cập nhật dữ liệu cũ.
3. **Mở rộng sang nhóm và hội thoại tự nhiên** sau khi có bộ kiểm tra các câu hiểu sai. Nếu dùng mô hình trực tuyến, cần thông báo dữ liệu nào rời thiết bị, giữ khóa ở máy chủ, giới hạn chi phí và duy trì chế độ chạy tại chỗ khi mất mạng.

## Nguyên tắc đánh giá

- Một câu có “và” phải khớp đủ nguyên liệu trong cùng món hoặc nói rõ đang ghép nhiều món. Câu có “hoặc” cần cho thấy các lựa chọn khả dụng.
- Khi đổi chủ đề, bỏ nguyên liệu cũ nhưng giữ những điều cần tránh. Không dùng điểm yêu thích để vượt qua bộ lọc dị ứng.
- Nếu chưa có bằng chứng về giá, giờ mở cửa hoặc thực đơn cụ thể, nói rõ phần chưa biết và đề xuất cách kiểm tra.
- Mỗi lỗi người dùng báo nên có một ca kiểm thử lưu cả câu trước và câu sau, vị trí, bán kính và kết quả mong đợi. Chạy lại ở chế độ trực tuyến lẫn ngoại tuyến.
