DỰ ÁN TÌM CHU TRÌNH EULER

1. Tổng quan.
   xây dựng một ứng dụng desktop bằng các công nghệ web app sau đó chuyển thành desktop app bằng electron. đây là một đề tài trong niên luận cơ sở ngành kỳ này của tôi, một ứng dụng có thể cho người dùng nhập vào đồ thị, đỉnh và cạnh của đồ thị vô hướng, tìm chu trình euler, đường đi euler và kiểm tra số miền liên thông của đồ thị vô hướng.

2. chức năng của ứng dụng:
   2.1 Chức năng chính.
   - tìm chu trình euler của đồ thị vô hướng bằng thuật toán Hierholzer, nếu có chu trình thì hiển thị ra chu trình, có đường đi euler thì hiện ra đường đi, nếu không thì hiện ra không có dưới ô kết quả.
   - có chức năng đếm các miền liên thông và liệt kê ra các miền đó dưới ô kết quả
   - có chức năng lưu đồ thị ở các định dạng như ảnh png, ảnh png, jpg và dạng json.
   - mở đồ thị đã lưu dạng json
   - hiển thị đồ thị đã lưu ở phần sidebar(chức năng này có thể làm sau hoặc có thể cân nhắc bỏ).
   - nhập đồ thị bằng tay hoặc bằng file text theo kiểu cung(đỉnh đỉnh).
   - có thể reset lại khu vực vẽ.
   - hiện ra mã giả của chương trình.
     2.2 Yêu cầu chức năng về thao tác

- nhấn đúp có thể tạo ra đỉnh, cung.
- đúp lần nữa có thể xóa đỉnh, cung, khi xóa phải có nút xác nhận.
- có thể nối cung từ đỉnh này sang đỉnh khác bằng cách click từng node.
  2.2 yêu cầu phi chức năng
- khung canvas vẽ đồ thị phải có giới hạn thu phòng tránh tình trạng thu hoặc phóng quá nhỏ khiến không tìm thấy đồ thị.
- khi đồ thì đụng vào cạnh của khung thì phải dừng lại chứ không được đi ra ngoài.

* lưu ý các ghi chú trên có thể thêm khi suy nghĩ được chức năng mới hoặc xóa đi.

3. công cụ

- tạm thời chỉ dùng html, css, js và các framework như bootstrap để làm giao diện, sau này khi cảm thấy cần thiết thì có thể sử dụng những framework khác
- dùng electron để đóng gói và chuyển ứng dụng thành desktop app
- sử dụng thư viện vẻ đồ thị cytoscape để vẽ.
