# Tiến độ SAPHIA QC Cloudflare

Cập nhật ngày **28/12/2026**. Mốc mã nguồn **V2 · 5671139 · 19/11/2026**.

| Mốc | Nội dung có trong mã nguồn |
| --- | --- |
| 24/10/2026 | Hoàn thiện bố cục in A4 cho báo cáo NVL/Công đoạn và báo cáo theo kỳ của May gia công. |
| 26/10/2026 | Tách các nhóm kiểm đã và chưa áp AQL, hỗ trợ gán bộ AQL theo mã nhóm. |
| 19/11/2026 | Hợp nhất NVL, Công đoạn và May gia công. Gộp Báo cáo tổng hợp và Truy xuất PO, đưa đánh giá ba phân hệ về cùng một màn hình. Tách bundle giao diện ra tệp JS tĩnh. |
| 19/11/2026 | Tinh gọn backend V2 còn 16 bảng D1 và 36 RPC. Danh mục tài liệu và hồ sơ chứng nhận vẫn có API riêng. |
| 28/12/2026 | Chuẩn bị snapshot mã nguồn và tài liệu bàn giao. Dữ liệu thử dùng tên nhân sự và xưởng mẫu. |

## Kết quả kiểm thử cục bộ

Ngày 28/12/2026, **8 bộ kiểm thử đạt, tổng cộng 241 kiểm tra**. Bộ kiểm thử chạy với Wrangler 4.160.1, D1 và R2 giả lập. Bài kiểm thử ma trận quyền dùng mã GAS đối chiếu qua `QC_GAS_DIR`.

## Phạm vi nghiệm thu còn lại

- Kiểm tra đăng nhập, lưu và mở lại phiếu cho cả ba phân hệ, cấp Số Lot BTP, truy xuất PO, đánh giá và in A4.
- Rà trạng thái bản đang chạy, binding D1/R2, sao lưu và di trú dữ liệu trước đợt phát hành Cloudflare tiếp theo. Bản bàn giao GitHub ghi nhận mốc mã nguồn. Trạng thái phát hành Cloudflare được kiểm tra riêng.
